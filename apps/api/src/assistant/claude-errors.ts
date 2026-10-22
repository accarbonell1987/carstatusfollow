import Anthropic from '@anthropic-ai/sdk';

import { AiKeyRejectedError, AiUnavailableError, type AppError } from '../errors.js';

/**
 * The shop learns whether its key is the problem or Claude is; details go to the log. `failed`
 * names what Claude could not do (a draft, a summary).
 */
export function toClaudeError(error: unknown, failed: (reason: string) => AppError): AppError {
  if (
    error instanceof Anthropic.AuthenticationError ||
    error instanceof Anthropic.PermissionDeniedError
  ) {
    return new AiKeyRejectedError();
  }
  console.error('Claude request failed:', error);
  if (error instanceof Anthropic.BadRequestError) {
    // A key without credit, or a request Claude cannot take: nothing a retry fixes.
    return failed('Claude rejected the request');
  }
  return new AiUnavailableError();
}

/** The structured output, as the one text block Claude answers with. */
export function parseJsonAnswer(
  content: Anthropic.Beta.BetaContentBlock[],
  failed: () => AppError
): unknown {
  const text = content.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('');
  try {
    return JSON.parse(text);
  } catch {
    throw failed();
  }
}
