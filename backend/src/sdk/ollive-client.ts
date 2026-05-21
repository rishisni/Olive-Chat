import { v4 as uuidv4 } from 'uuid';
import Redis from 'ioredis';
import { ProviderFactory } from './providers/provider.factory';
import { ChatMessage, StreamChunk } from './providers/base.provider';
import { RedisLogger } from './logger/redis-logger';
import { InferenceLogPayload } from './dto/inference-log.dto';
import { ProviderName } from '../config';

export interface OlliveClientOptions {
  redis: Redis;
  providerFactory: ProviderFactory;
}

export interface ChatStreamOptions {
  conversationId: string;
  messageId?: string;
  messages: ChatMessage[];
  provider: ProviderName;
  model?: string;
  signal?: AbortSignal;
}

export interface ChatStreamResult {
  stream: AsyncGenerator<StreamChunk>;
  abort: () => void;
}

/**
 * OlliveClient — the core SDK that wraps LLM calls with logging
 *
 * Usage:
 *   const result = await client.chatStream({ conversationId, messages, provider });
 *   for await (const chunk of result.stream) { ... }
 *   // After stream completes, inference log is automatically emitted to Redis
 */
export class OlliveClient {
  private logger: RedisLogger;
  private providerFactory: ProviderFactory;

  constructor(options: OlliveClientOptions) {
    this.logger = new RedisLogger(options.redis);
    this.providerFactory = options.providerFactory;
  }

  /**
   * Stream a chat completion with automatic inference logging
   */
  async chatStream(options: ChatStreamOptions): Promise<ChatStreamResult> {
    const { conversationId, messages, provider, model, signal } = options;
    const messageId = options.messageId || uuidv4();

    const providerInstance = this.providerFactory.getProvider(provider);
    const actualModel = model || providerInstance.defaultModel;

    const startedAt = new Date();
    let firstTokenAt: Date | null = null;
    let completionText = '';
    let chunkCount = 0;
    let cancelled = false;
    let error: Error | null = null;

    // Get the provider stream
    const result = await providerInstance.streamChat(messages, actualModel, signal);
    const providerAbort = result.abort;

    const abort = () => {
      cancelled = true;
      providerAbort();
    };

    const self = this;

    // Wrap the provider stream to capture metrics
    async function* wrappedStream(): AsyncGenerator<StreamChunk> {
      try {
        for await (const chunk of result.stream) {
          if (cancelled || signal?.aborted) {
            cancelled = true;
            break;
          }

          // Track first token timing
          if (!firstTokenAt && chunk.content) {
            firstTokenAt = new Date();
          }

          if (chunk.content) {
            completionText += chunk.content;
            chunkCount++;
          }

          yield chunk;
        }
      } catch (err: any) {
        error = err;
        throw err;
      } finally {
        // Always emit the inference log, even on error/cancel
        const completedAt = new Date();
        const latencyMs = completedAt.getTime() - startedAt.getTime();
        const timeToFirstTokenMs = firstTokenAt
          ? firstTokenAt.getTime() - startedAt.getTime()
          : undefined;

        const usage = providerInstance.getLastUsage();
        const completionTokens = usage?.completionTokens || chunkCount;
        const tokensPerSecond = latencyMs > 0
          ? (completionTokens / (latencyMs / 1000))
          : undefined;

        const requestPreview = messages.length > 0
          ? messages[messages.length - 1].content.substring(0, 200)
          : '';

        const responsePreview = completionText.substring(0, 200);

        const log: InferenceLogPayload = {
          id: uuidv4(),
          conversationId,
          messageId,
          provider,
          model: actualModel,
          requestStatus: error ? 'error' : cancelled ? 'cancelled' : 'success',
          errorMessage: error?.message,
          promptTokens: usage?.promptTokens,
          completionTokens: usage?.completionTokens || chunkCount,
          totalTokens: usage?.totalTokens,
          latencyMs,
          timeToFirstTokenMs,
          tokensPerSecond,
          requestPreview,
          responsePreview,
          rawMetadata: {
            chunkCount,
            modelUsed: actualModel,
          },
          startedAt: startedAt.toISOString(),
          completedAt: completedAt.toISOString(),
        };

        // Fire-and-forget — don't await in the generator
        self.logger.emit(log).catch((err) => {
          console.error('⚠️ Failed to emit log:', err);
        });
      }
    }

    return {
      stream: wrappedStream(),
      abort,
    };
  }

  /**
   * Get available providers
   */
  getAvailableProviders(): string[] {
    return this.providerFactory.getAvailableProviders();
  }
}
