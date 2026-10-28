import Anthropic from '@anthropic-ai/sdk';

import { CLAUDE_TIMEOUT_MS, runClaudeToolLoop } from './claude-tool-loop.js';
import type {
  StructuredModel,
  StructuredModelRequest,
  StructuredModelResult,
} from './structured-model.js';

type ImageMediaType = 'image/jpeg' | 'image/png' | 'image/webp';
const IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];

export interface ClaudeStructuredModelOptions {
  /** Tests pass a client that never leaves the machine. */
  createClient?: ((apiKey: string) => Anthropic) | undefined;
}

/**
 * Answers a dictation with Claude: the photos and text in one message, read-only tools in a short
 * loop, and the answer as structured output.
 */
export class ClaudeStructuredModel implements StructuredModel {
  private readonly createClient: (apiKey: string) => Anthropic;

  constructor(options: ClaudeStructuredModelOptions = {}) {
    this.createClient =
      options.createClient ??
      ((apiKey) => new Anthropic({ apiKey, timeout: CLAUDE_TIMEOUT_MS, maxRetries: 1 }));
  }

  generate(request: StructuredModelRequest): Promise<StructuredModelResult> {
    return runClaudeToolLoop(this.createClient(request.apiKey), {
      model: request.model,
      system: [
        request.system.base,
        request.system.shop,
        ...(request.system.examples ? [request.system.examples] : []),
      ],
      tools: request.tools,
      outputSchema: request.outputSchema,
      messages: [
        {
          role: 'user',
          content: [
            ...request.message.images.flatMap(toImageBlock),
            { type: 'text', text: request.message.text },
          ],
        },
      ],
      runTool: request.runTool,
      failure: request.failure,
    });
  }
}

/** The web only sends JPEG, PNG or WebP; anything else is left out rather than failing. */
function toImageBlock(image: StructuredModelRequest['message']['images'][number]) {
  if (!IMAGE_TYPES.includes(image.contentType)) {
    return [];
  }
  return [
    {
      type: 'image' as const,
      source: {
        type: 'base64' as const,
        media_type: image.contentType as ImageMediaType,
        data: Buffer.from(image.data).toString('base64'),
      },
    },
  ];
}
