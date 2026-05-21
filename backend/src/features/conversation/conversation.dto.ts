import { z } from 'zod';

export const ListConversationsDTO = z.object({
  status: z.enum(['active', 'cancelled', 'completed', 'all']).optional().default('all'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type ListConversationsInput = z.infer<typeof ListConversationsDTO>;

export const UpdateConversationDTO = z.object({
  status: z.enum(['active', 'cancelled', 'completed']).optional(),
  title: z.string().min(1).max(200).optional(),
});
export type UpdateConversationInput = z.infer<typeof UpdateConversationDTO>;
