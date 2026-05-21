/**
 * Base provider interface — all LLM providers implement this
 * Easy to add new providers: just implement this interface
 */

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface StreamChunk {
  content: string;
  finishReason?: string | null;
}

export interface ProviderUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export interface StreamResult {
  stream: AsyncGenerator<StreamChunk>;
  abort: () => void;
}

export interface BaseProvider {
  /** Provider identifier */
  readonly name: string;

  /** Default model for this provider */
  readonly defaultModel: string;

  /** Available models */
  readonly availableModels: string[];

  /**
   * Stream a chat completion
   * Returns an async generator of chunks + an abort function
   */
  streamChat(
    messages: ChatMessage[],
    model?: string,
    signal?: AbortSignal
  ): Promise<StreamResult>;

  /**
   * Get token usage from the last completed call
   * Some providers only return this after the stream is fully consumed
   */
  getLastUsage(): ProviderUsage | null;
}
