import { z } from 'zod';

/**
 * DTO for inference log events pushed to Redis Stream
 */
export const InferenceLogDTO = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  messageId: z.string().uuid().optional(),
  provider: z.string(),
  model: z.string(),
  requestStatus: z.enum(['success', 'error', 'cancelled']),
  errorMessage: z.string().optional(),
  promptTokens: z.number().int().optional(),
  completionTokens: z.number().int().optional(),
  totalTokens: z.number().int().optional(),
  latencyMs: z.number().optional(),
  timeToFirstTokenMs: z.number().optional(),
  tokensPerSecond: z.number().optional(),
  requestPreview: z.string().optional(),
  responsePreview: z.string().optional(),
  rawMetadata: z.record(z.unknown()).optional(),
  startedAt: z.string().datetime(),
  completedAt: z.string().datetime().optional(),
});

export type InferenceLogPayload = z.infer<typeof InferenceLogDTO>;
