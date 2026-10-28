import type { OpenAiCompatibleOptions } from './openai-compatible-chat.js';
import { runOpenAiToolLoop } from './openai-compatible-tool-loop.js';
import type {
  ModelImage,
  StructuredModel,
  StructuredModelRequest,
  StructuredModelResult,
} from './structured-model.js';

const IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Answers a dictation with any provider that speaks OpenAI's chat completions (OpenAI and
 * DeepSeek today), the way the Claude adapter does: the photos and text in one message,
 * read-only tools in a short loop, and the answer as JSON in the view's schema. The three parts
 * of the instructions go first and in the same order, which is all these providers need to cache
 * them.
 */
export class OpenAiCompatibleStructuredModel implements StructuredModel {
  constructor(private readonly options: OpenAiCompatibleOptions) {}

  generate(request: StructuredModelRequest): Promise<StructuredModelResult> {
    return runOpenAiToolLoop(this.options, {
      apiKey: request.apiKey,
      model: request.model,
      system: [request.system.base, request.system.shop, request.system.examples]
        .filter(Boolean)
        .join('\n\n'),
      tools: request.tools,
      outputSchema: request.outputSchema,
      messages: [
        {
          role: 'user',
          content: [
            ...request.message.images.flatMap(toImagePart),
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
function toImagePart(image: ModelImage) {
  if (!IMAGE_TYPES.includes(image.contentType)) {
    return [];
  }
  const data = Buffer.from(image.data).toString('base64');
  return [{ type: 'image_url', image_url: { url: `data:${image.contentType};base64,${data}` } }];
}
