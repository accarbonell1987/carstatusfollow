#!/usr/bin/env node
/**
 * Generator smoke test.
 *
 * Generates one app per template and runs the real gate against it: install,
 * architecture compliance, type-check, lint.
 *
 * This exists because reading the templates does not catch what breaks them.
 * Four separate bugs shipped invisible to code review and only surfaced in a
 * generated app: a package scope pointing at nonexistent packages, missing
 * eslint/prettier configs, an ignore list that skipped *.config.cjs, and a
 * generated next-env.d.ts our own rules reject.
 *
 * The generated apps are always removed, and pnpm-lock.yaml is restored to the
 * bytes it had before the run — this check never leaves a diff behind.
 *
 * Usage:
 *   pnpm verify:generator
 *
 * Exit codes:
 *   0 — every template generates an app that passes the gate.
 *   1 — a template is broken.
 */

import { execFileSync } from 'node:child_process';
import { copyFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LOCKFILE = join(ROOT, 'pnpm-lock.yaml');
const LOCKFILE_BACKUP = join(ROOT, 'pnpm-lock.yaml.generator-check-backup');

/** One entry per template. `architecture` marks the ones the webapp gate covers. */
const CASES = [
  { template: 'webapp', name: 'generator-check-web', architecture: true },
  { template: 'api', name: 'generator-check-api', architecture: false },
];

function run(command, args) {
  execFileSync(command, args, { cwd: ROOT, stdio: 'inherit' });
}

function step(message) {
  console.log(`\n[36m▸ ${message}[0m`);
}

async function cleanup() {
  for (const { name } of CASES) {
    await rm(join(ROOT, 'apps', name), { recursive: true, force: true });
  }
  if (existsSync(LOCKFILE_BACKUP)) {
    await copyFile(LOCKFILE_BACKUP, LOCKFILE);
    await rm(LOCKFILE_BACKUP, { force: true });
  }
}

async function main() {
  // A previous run may have died before its cleanup.
  await cleanup();
  await copyFile(LOCKFILE, LOCKFILE_BACKUP);

  step('Building the CLI');
  run('pnpm', ['--filter', '@core/cli', 'build']);

  const { generateWebapp } = await import('../packages/cli/dist/generators/webapp.generator.js');
  const { generateApi } = await import('../packages/cli/dist/generators/api.generator.js');
  const generators = { webapp: generateWebapp, api: generateApi };

  for (const { template, name } of CASES) {
    step(`Generating ${template} → apps/${name}`);
    const result = await generators[template]({ name });
    if (!result.success) {
      throw new Error(`Generator failed for "${template}": ${result.error ?? 'unknown error'}`);
    }
    console.log(`  ${result.createdFiles?.length ?? 0} files`);
    for (const warning of result.warnings ?? []) {
      console.log(`  warning: ${warning}`);
    }
  }

  step('Installing the generated workspaces');
  run('pnpm', ['install', '--no-frozen-lockfile']);

  for (const { template, name, architecture } of CASES) {
    if (architecture) {
      step(`Architecture compliance — ${template}`);
      run('node', ['scripts/check-webapp-architecture.mjs', '--app', `apps/${name}`]);
    }

    step(`Type-check — ${template}`);
    run('pnpm', ['--filter', `@app/${name}`, 'type-check']);

    step(`Lint — ${template}`);
    run('pnpm', ['--filter', `@app/${name}`, 'lint']);
  }

  console.log('\n[32m✔ Every template generates an app that passes the gate.[0m');
}

try {
  await main();
} catch (error) {
  console.error(`\n[31m✖ Generator smoke test failed.[0m\n${String(error.message ?? error)}`);
  process.exitCode = 1;
} finally {
  await cleanup();
}
