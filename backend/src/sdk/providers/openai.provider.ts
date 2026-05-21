import OpenAI from 'openai';
import {
  BaseProvider,
  ChatMessage,
  StreamChunk,
  StreamResult,
  ProviderUsage,
} from './base.provider';

export class OpenAIProvider implements BaseProvider {
  readonly name = 'openai';
  readonly defaultModel = 'gpt-4.1-nano';
  readonly availableModels = ['gpt-4.1-nano', 'gpt-4.1-mini', 'gpt-4.1', 'gpt-4o', 'gpt-4o-mini'];

  private client: OpenAI;
  private lastUsage: ProviderUsage | null = null;

  constructor(apiKey: string) {
    this.client = new OpenAI({ apiKey });
  }

  async streamChat(
    messages: ChatMessage[],
    model?: string,
    signal?: AbortSignal
  ): Promise<StreamResult> {
    const modelName = model || this.defaultModel;

    let aborted = false;
    let streamRef: any = null;

    const abort = () => {
      aborted = true;
      if (streamRef?.controller) {
        streamRef.controller.abort();
      }
    };

    const self = this;

    async function* generate(): AsyncGenerator<StreamChunk> {
      try {
        const stream = await self.client.chat.completions.create({
          model: modelName,
          messages: messages.map((m) => ({ role: m.role, content: m.content })),
          stream: true,
          stream_options: { include_usage: true },
        });

        streamRef = stream;

        for await (const chunk of stream) {
          if (aborted || signal?.aborted) break;

          const delta = chunk.choices[0]?.delta;
          if (delta?.content) {
            yield { content: delta.content };
          }

          // Usage comes in the final chunk
          if (chunk.usage) {
            self.lastUsage = {
              promptTokens: chunk.usage.prompt_tokens,
              completionTokens: chunk.usage.completion_tokens,
              totalTokens: chunk.usage.total_tokens,
            };
          }

          const finishReason = chunk.choices[0]?.finish_reason;
          if (finishReason) {
            yield { content: '', finishReason };
          }
        }
      } catch (error: any) {
        if (aborted || signal?.aborted) return;
        throw error;
      }
    }

    return { stream: generate(), abort };
  }

  getLastUsage(): ProviderUsage | null {
    return this.lastUsage;
  }
}
