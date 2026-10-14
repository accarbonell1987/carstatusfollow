import type { ErrorHandler } from 'hono';

import { AppError } from '../errors.js';

/** Turns thrown errors into the { success: false, error } envelope @core/core expects. */
export const errorHandler: ErrorHandler = (error, c) => {
  if (error instanceof AppError) {
    return c.json(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
      },
      error.statusCode as Parameters<typeof c.json>[1]
    );
  }

  console.error('Unhandled error:', error);
  return c.json(
    { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
    500
  );
};
