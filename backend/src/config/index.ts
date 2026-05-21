import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'path';

// Load from project root first (keeps root .env as single source of truth)
dotenv.config({ path: path.join(__dirname, '../../../.env') });
// Fallback to local backend/ folder .env
dotenv.config({ path: path.join(__dirname, '../../.env') });

const configSchema = z.object({
  port: z.coerce.number().default(4000),
  nodeEnv: z.enum(['development', 'production', 'test']).default('development'),
  corsOrigin: z.string().default('http://localhost:5173'),

  // Database
  databaseUrl: z.string().min(1, 'DATABASE_URL is required'),

  // Redis
  redisUrl: z.string().default('redis://localhost:6379'),

  // LLM Provider Keys (all optional — at least one needed at runtime)
  geminiApiKey: z.string().optional(),
  openaiApiKey: z.string().optional(),
  anthropicApiKey: z.string().optional(),
});

const parsed = configSchema.safeParse({
  port: process.env.PORT,
  nodeEnv: process.env.NODE_ENV,
  corsOrigin: process.env.CORS_ORIGIN,
  databaseUrl: process.env.DATABASE_URL,
  redisUrl: process.env.REDIS_URL,
  geminiApiKey: process.env.GEMINI_API_KEY,
  openaiApiKey: process.env.OPENAI_API_KEY,
  anthropicApiKey: process.env.ANTHROPIC_API_KEY,
});

if (!parsed.success) {
  console.error('❌ Invalid environment configuration:');
  console.error(parsed.error.format());
  process.exit(1);
}

export const config = parsed.data;

// Derived: which providers are available
export const availableProviders = [
  ...(config.geminiApiKey ? ['gemini'] : []),
  ...(config.openaiApiKey ? ['openai'] : []),
  ...(config.anthropicApiKey ? ['anthropic'] : []),
] as const;

export const allProviders = ['gemini', 'openai', 'anthropic'] as const;

export type ProviderName = (typeof allProviders)[number];
