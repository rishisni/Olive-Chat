import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  BaseProvider,
  ChatMessage,
  StreamChunk,
  StreamResult,
  ProviderUsage,
} from './base.provider';

export class GeminiProvider implements BaseProvider {
  readonly name = 'gemini';
  readonly defaultModel = 'gemini-2.0-flash';
  readonly availableModels = ['gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-1.5-pro'];

  private client: GoogleGenerativeAI;
  private lastUsage: ProviderUsage | null = null;

  constructor(apiKey: string) {
    this.client = new GoogleGenerativeAI(apiKey);
  }

  async streamChat(
    messages: ChatMessage[],
    model?: string,
    signal?: AbortSignal
  ): Promise<StreamResult> {
    const modelName = model || this.defaultModel;
    const genModel = this.client.getGenerativeModel({ model: modelName });

    // Convert messages to Gemini format
    const history = messages.slice(0, -1).map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    const lastMessage = messages[messages.length - 1];

    const chat = genModel.startChat({
      history: history.length > 0 ? history : undefined,
    });

    let aborted = false;
    const abort = () => { aborted = true; };

    const self = this;

    async function* generate(): AsyncGenerator<StreamChunk> {
      try {
        const result = await chat.sendMessageStream(lastMessage.content);

        for await (const chunk of result.stream) {
          if (aborted || signal?.aborted) break;
          const text = chunk.text();
          if (text) {
            yield { content: text };
          }
        }

        // Get usage from the response
        const response = await result.response;
        const usage = response.usageMetadata;
        if (usage) {
          self.lastUsage = {
            promptTokens: usage.promptTokenCount,
            completionTokens: usage.candidatesTokenCount,
            totalTokens: usage.totalTokenCount,
          };
        }

        if (!aborted && !signal?.aborted) {
          yield { content: '', finishReason: 'stop' };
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
