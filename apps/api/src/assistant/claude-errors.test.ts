import Anthropic from '@anthropic-ai/sdk';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { toClaudeError } from './claude-errors.js';

/** The error the SDK throws for an HTTP answer, built the way the SDK builds it. */
function apiError(status: number, message: string) {
  return Anthropic.APIError.generate(
    status,
    { type: 'error', error: { type: 'invalid_request_error', message } },
    undefined,
    new Headers({ 'request-id': 'req_test_1' })
  );
}

describe('toClaudeError', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('tells the shop its key has no credit', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const error = toClaudeError(
      apiError(400, 'Your credit balance is too low to access the Anthropic API.')
    );

    expect(error).toMatchObject({ code: 'AI_KEY_NO_CREDIT', statusCode: 422 });
  });

  it('tells the shop its key is not scoped to a workspace, and still logs why', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const error = toClaudeError(
      apiError(
        400,
        'This API key is not scoped to a workspace, so this request must include the anthropic-workspace-id header with the ID of the workspace to use.'
      )
    );

    expect(error).toMatchObject({ code: 'AI_KEY_NOT_IN_WORKSPACE', statusCode: 422 });
    const logged = log.mock.calls.flat().map(String).join(' ');
    expect(logged).toContain('not scoped to a workspace');
    expect(logged).toContain('req_test_1');
  });

  it('blames the request, not the wording, for any other rejection', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const error = toClaudeError(apiError(400, 'model: unknown model'));

    expect(error).toMatchObject({ code: 'AI_REQUEST_INVALID', statusCode: 502 });
  });

  it("logs Anthropic's message and request id for a rejected request", () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    toClaudeError(apiError(400, 'model: unknown model'));

    const logged = log.mock.calls.flat().map(String).join(' ');
    expect(logged).toContain('model: unknown model');
    expect(logged).toContain('req_test_1');
  });

  it('keeps a wrong key and an unreachable Claude apart', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(toClaudeError(apiError(401, 'invalid x-api-key'))).toMatchObject({
      code: 'AI_KEY_REJECTED',
    });
    expect(toClaudeError(apiError(529, 'Overloaded'))).toMatchObject({ code: 'AI_UNAVAILABLE' });
  });
});
