import { AppError } from '../errors.js';

// The chat model could not answer (provider down, cut short, unusable answer): nothing is kept.
export class AiChatFailedError extends AppError {
  constructor(reason: string) {
    super(502, 'AI_CHAT_FAILED', `The assistant could not answer: ${reason}`);
  }
}

// A proposal is answered once: confirmed, dismissed or failed, it cannot be answered again.
export class ActionNotPendingError extends AppError {
  constructor() {
    super(409, 'ACTION_NOT_PENDING', 'That proposal was already answered');
  }
}
