import { z } from 'zod';

// --- Request DTOs ---

export const SendMessageDTO = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().min(1, 'Message cannot be empty').max(50000),
  provider: z.enum(['gemini', 'openai', 'anthropic']),
  model: z.string().optional(),
});
export type SendMessageInput = z.infer<typeof SendMessageDTO>;

// --- Response DTOs ---

export const MessageResponseDTO = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string(),
  sequenceNumber: z.number().int(),
  createdAt: z.string().datetime(),
});
export type MessageResponse = z.infer<typeof MessageResponseDTO>;
