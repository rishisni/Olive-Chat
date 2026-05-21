import Anthropic from '@anthropic-ai/sdk';
import {
  BaseProvider,
  ChatMessage,
  StreamChunk,
  StreamResult,
  ProviderUsage,
} from './base.provider';

export class AnthropicProvider implements BaseProvider {
  readonly name = 'anthropic';
  readonly defaultModel = 'claude-sonnet-4-20250514';
  readonly availableModels = ['claude-sonnet-4-20250514', 'claude-haiku-4-20250514'];

  private client: Anthropic;
  private lastUsage: ProviderUsage | null = null;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async streamChat(
    messages: ChatMessage[],
    model?: string,
    signal?: AbortSignal
  ): Promise<StreamResult> {
    const modelName = model || this.defaultModel;

    // Separate system message from conversation
    const systemMessage = messages.find((m) => m.role === 'system');
    const chatMessages = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      }));

    let aborted = false;
    let streamRef: any = null;

    const abort = () => {
      aborted = true;
      if (streamRef) {
        streamRef.controller?.abort();
      }
    };

    const self = this;

    async function* generate(): AsyncGenerator<StreamChunk> {
      try {
        const stream = self.client.messages.stream({
          model: modelName,
          max_tokens: 4096,
          system: systemMessage?.content || undefined,
          messages: chatMessages,
        });

        streamRef = stream;

        for await (const event of stream) {
          if (aborted || signal?.aborted) break;

          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            yield { content: event.delta.text };
          }

          if (event.type === 'message_stop') {
            yield { content: '', finishReason: 'stop' };
          }
        }

        // Get usage from final message
        const finalMessage = await stream.finalMessage();
        if (finalMessage.usage) {
          self.lastUsage = {
            promptTokens: finalMessage.usage.input_tokens,
            completionTokens: finalMessage.usage.output_tokens,
            totalTokens: finalMessage.usage.input_tokens + finalMessage.usage.output_tokens,
          };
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
