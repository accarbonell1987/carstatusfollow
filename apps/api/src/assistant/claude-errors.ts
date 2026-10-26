import Anthropic from '@anthropic-ai/sdk';

import {
  AiKeyNoCreditError,
  AiKeyNotInWorkspaceError,
  AiKeyRejectedError,
  AiRequestInvalidError,
  AiUnavailableError,
  type AppError,
} from '../errors.js';

/**
 * The shop learns whether its key, the server's request or Claude is the problem; Anthropic's
 * own message and request id go to the log.
 */
export function toClaudeError(error: unknown): AppError {
  if (
    error instanceof Anthropic.AuthenticationError ||
    error instanceof Anthropic.PermissionDeniedError
  ) {
    return new AiKeyRejectedError();
  }
  if (error instanceof Anthropic.BadRequestError) {
    console.error(
      `Claude rejected the request (request id ${error.requestID ?? 'none'}):`,
      error.message
    );
    // Anthropic answers a key without credit or outside a workspace with a 400 too, and only
    // says so in the message.
    if (/credit balance/i.test(error.message)) {
      return new AiKeyNoCreditError();
    }
    if (/not scoped to a workspace|anthropic-workspace-id/i.test(error.message)) {
      return new AiKeyNotInWorkspaceError();
    }
    return new AiRequestInvalidError();
  }
  console.error('Claude request failed:', error);
  return new AiUnavailableError();
}

/** The structured output, as the one text block Claude answers with. */
export function parseJsonAnswer(
  content: Anthropic.Beta.BetaContentBlock[],
  failed: () => Error
): unknown {
  const text = content.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('');
  try {
    return JSON.parse(text);
  } catch {
    throw failed();
  }
}
