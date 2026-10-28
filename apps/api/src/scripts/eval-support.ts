/** What the eval scripts share: the same flags, the same cases file and the same report file. */
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

import {
  LANGUAGE_PROVIDER_NAMES,
  LANGUAGE_PROVIDERS,
  isLanguageProvider,
  languageModelOf,
  type LanguageProvider,
} from '../domain/language-model.js';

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

export interface EvalOptions {
  cases: string;
  out: string;
  provider: LanguageProvider;
  /** Any of the provider's models, listed or not: a candidate is evaluated before it is listed. */
  model: string;
}

/**
 * `--cases`, `--provider`, `--model` and `--out`, with the defaults of the script that asks. The
 * model defaults to the provider's own default.
 */
export function evalOptions(defaults: { cases: string; out: string }): EvalOptions {
  const { values } = parseArgs({
    options: {
      cases: { type: 'string', default: defaults.cases },
      provider: { type: 'string', default: 'claude' },
      model: { type: 'string' },
      out: { type: 'string', default: defaults.out },
    },
  });
  const { provider } = values;
  if (!isLanguageProvider(provider)) {
    throw new Error(`--provider is one of ${LANGUAGE_PROVIDERS.join(', ')}`);
  }
  return {
    cases: values.cases,
    out: values.out,
    provider,
    model: values.model ?? languageModelOf(provider, null).id,
  };
}

const API_KEY_VARIABLES: Record<LanguageProvider, string> = {
  claude: 'ANTHROPIC_API_KEY',
  openai: 'OPENAI_API_KEY',
  deepseek: 'DEEPSEEK_API_KEY',
};

/** Every case is a paid call on this key, so a run without one stops before the first. */
export function requireApiKey(provider: LanguageProvider): string {
  const variable = API_KEY_VARIABLES[provider];
  const apiKey = process.env[variable];
  if (!apiKey) {
    throw new Error(
      `Set ${variable}: every case is a call to ${LANGUAGE_PROVIDER_NAMES[provider]}`
    );
  }
  return apiKey;
}

export async function writeReport(path: string, report: unknown): Promise<void> {
  await writeFile(path, JSON.stringify(report, null, 2) + '\n');
}
