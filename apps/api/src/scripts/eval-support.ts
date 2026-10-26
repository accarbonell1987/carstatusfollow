/** What the eval scripts share: the same flags, the same cases file and the same report file. */
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

import { ASSISTANT_MODEL } from '../domain/assistant.js';

/** One value per non-blank line; a line that is not JSON or that `parse` rejects names itself. */
export function parseJsonl<T>(text: string, parse: (value: unknown) => T): T[] {
  return text.split('\n').flatMap((line, index) => {
    if (line.trim() === '') {
      return [];
    }
    try {
      return [parse(JSON.parse(line))];
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`Cases file, line ${String(index + 1)}: ${reason}`);
    }
  });
}

export async function readCases<T>(path: string, parse: (value: unknown) => T): Promise<T[]> {
  return parseJsonl(await readFile(path, 'utf8'), parse);
}

/** `--cases`, `--model` and `--out`, with the defaults of the script that asks. */
export function evalOptions(defaults: { cases: string; out: string }) {
  const { values } = parseArgs({
    options: {
      cases: { type: 'string', default: defaults.cases },
      model: { type: 'string', default: ASSISTANT_MODEL },
      out: { type: 'string', default: defaults.out },
    },
  });
  return values;
}

/** Every case is a paid call on this key, so a run without one stops before the first. */
export function requireApiKey(): string {
  const apiKey = process.env['ANTHROPIC_API_KEY'];
  if (!apiKey) {
    throw new Error('Set ANTHROPIC_API_KEY: every case is a call to Claude');
  }
  return apiKey;
}

export async function writeReport(path: string, report: unknown): Promise<void> {
  await writeFile(path, JSON.stringify(report, null, 2) + '\n');
}
