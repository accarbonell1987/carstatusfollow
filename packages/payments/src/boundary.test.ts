import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * The portability guard.
 *
 * §13 asks whether this module could be dropped into a course platform or a booking system
 * without a line changing. That question has exactly one mechanical answer: whether anything
 * from the application leaked in. A reviewer will not catch the import that breaks it on the
 * day someone is in a hurry, so a test does.
 */
const SOURCE_ROOT = join(dirname(fileURLToPath(import.meta.url)));

/** Import specifiers that would end this module's portability. */
const FORBIDDEN = [
  { pattern: /from\s+['"]@app\//, reason: 'an application workspace' },
  { pattern: /from\s+['"].*\/apps\//, reason: 'the apps directory' },
  { pattern: /from\s+['"]@internal\//, reason: 'an internal reference app' },
  // Reaching outside the package by relative path is the same leak wearing a disguise.
  { pattern: /from\s+['"](?:\.\.\/){3,}/, reason: 'a path outside this package' },
];

/**
 * Domain words that have no business here.
 *
 * The module's unit of work is an intent to move money, identified by an opaque reference.
 * If "order" or "product" appears in an identifier, some other domain has started to seep in.
 */
const FOREIGN_DOMAIN = /\b(order|cart|product|customer|shipping|catalogue|catalog)\b/i;

async function* walk(directory: string): AsyncGenerator<string> {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);

    if (entry.isDirectory()) {
      if (entry.name === 'generated') {
        continue;
      }
      yield* walk(path);
      continue;
    }

    if (entry.name.endsWith('.ts')) {
      yield path;
    }
  }
}

async function sourceFiles(): Promise<readonly { path: string; content: string }[]> {
  const files: { path: string; content: string }[] = [];

  for await (const path of walk(SOURCE_ROOT)) {
    files.push({ path: relative(SOURCE_ROOT, path), content: await readFile(path, 'utf8') });
  }

  return files;
}

describe('packages/payments imports nothing from the application', () => {
  it.each(FORBIDDEN)('never imports from $reason', async ({ pattern, reason }) => {
    const files = await sourceFiles();
    const offenders = files
      .filter((file) => pattern.test(file.content))
      .map((file) => file.path);

    expect(offenders, `${offenders.join(', ')} imports from ${reason}`).toEqual([]);
  });

  it('scans a non-trivial number of files, so a broken walk cannot pass silently', async () => {
    const files = await sourceFiles();

    expect(files.length).toBeGreaterThan(10);
  });
});

describe('no foreign domain vocabulary in production code', () => {
  it('never names an order, a cart, a product or a customer outside comments', async () => {
    const files = await sourceFiles();
    const offenders: string[] = [];

    for (const file of files) {
      if (file.path.endsWith('.test.ts')) {
        continue;
      }

      file.content.split('\n').forEach((line, index) => {
        const trimmed = line.trimStart();

        // Comments may mention other domains while explaining why they are absent.
        if (trimmed.startsWith('*') || trimmed.startsWith('//') || trimmed.startsWith('/*')) {
          return;
        }

        if (FOREIGN_DOMAIN.test(line)) {
          offenders.push(`${file.path}:${String(index + 1)}`);
        }
      });
    }

    expect(offenders, `foreign domain vocabulary at ${offenders.join(', ')}`).toEqual([]);
  });
});
