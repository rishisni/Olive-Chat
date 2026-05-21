import { config, ProviderName } from '../../config';
import { BaseProvider } from './base.provider';
import { GeminiProvider } from './gemini.provider';
import { OpenAIProvider } from './openai.provider';
import { AnthropicProvider } from './anthropic.provider';

/**
 * Provider Factory — maps provider name string to provider instance
 * Single place to add new providers
 */
export class ProviderFactory {
  private providers: Map<string, BaseProvider> = new Map();

  constructor() {
    // Register available providers based on API keys
    if (config.geminiApiKey) {
      this.providers.set('gemini', new GeminiProvider(config.geminiApiKey));
    }
    if (config.openaiApiKey) {
      this.providers.set('openai', new OpenAIProvider(config.openaiApiKey));
    }
    if (config.anthropicApiKey) {
      this.providers.set('anthropic', new AnthropicProvider(config.anthropicApiKey));
    }
  }

  /**
   * Get a provider instance by name
   * @throws if provider is not available (no API key configured)
   */
  getProvider(name: ProviderName): BaseProvider {
    const provider = this.providers.get(name);
    if (!provider) {
      throw new Error(
        `Provider "${name}" is not available. Please configure the API key in .env`
      );
    }
    return provider;
  }

  /**
   * List all available (configured) provider names
   */
  getAvailableProviders(): string[] {
    return Array.from(this.providers.keys());
  }

  /**
   * Check if a provider is available
   */
  isAvailable(name: string): boolean {
    return this.providers.has(name);
  }

  /**
   * Get the default provider (first available)
   */
  getDefaultProvider(): BaseProvider {
    const first = this.providers.values().next();
    if (first.done) {
      throw new Error('No LLM providers configured. Add at least one API key to .env');
    }
    return first.value;
  }
}

// Singleton
export const providerFactory = new ProviderFactory();
