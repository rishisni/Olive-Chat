import { PrismaClient } from '@prisma/client';
import { ListConversationsInput, UpdateConversationInput } from './conversation.dto';

export class ConversationService {
  constructor(private prisma: PrismaClient) {}

  /**
   * List conversations with pagination and optional status filter
   */
  async list(input: ListConversationsInput) {
    const { status, page, limit } = input;
    const skip = (page - 1) * limit;

    const where = status && status !== 'all' ? { status } : {};

    const [conversations, total] = await Promise.all([
      this.prisma.conversation.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
        include: {
          _count: { select: { messages: true } },
          messages: {
            take: 1,
            orderBy: { sequenceNumber: 'desc' },
            select: { content: true, role: true },
          },
        },
      }),
      this.prisma.conversation.count({ where }),
    ]);

    return {
      conversations: conversations.map((c) => ({
        id: c.id,
        title: c.title,
        status: c.status,
        provider: c.provider,
        model: c.model,
        messageCount: c._count.messages,
        lastMessage: c.messages[0] || null,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get a single conversation with all messages
   */
  async getById(id: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id },
      include: {
        messages: {
          orderBy: { sequenceNumber: 'asc' },
          select: {
            id: true,
            role: true,
            content: true,
            contentRedacted: true,
            sequenceNumber: true,
            isCancelled: true,
            createdAt: true,
            inferenceLog: {
              select: {
                id: true,
                latencyMs: true,
                promptTokens: true,
                completionTokens: true,
                totalTokens: true,
                tokensPerSecond: true,
                timeToFirstTokenMs: true,
                requestStatus: true,
                errorMessage: true,
                requestPreview: true,
                responsePreview: true,
                startedAt: true,
                completedAt: true,
              },
            },
          },
        },
      },
    });

    if (!conversation) {
      throw new Error('Conversation not found');
    }

    return {
      id: conversation.id,
      title: conversation.title,
      status: conversation.status,
      provider: conversation.provider,
      model: conversation.model,
      messages: conversation.messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        contentRedacted: m.contentRedacted,
        sequenceNumber: m.sequenceNumber,
        isCancelled: m.isCancelled,
        createdAt: m.createdAt.toISOString(),
        inferenceLog: m.inferenceLog
          ? {
              ...m.inferenceLog,
              startedAt: m.inferenceLog.startedAt.toISOString(),
              completedAt: m.inferenceLog.completedAt?.toISOString() ?? null,
            }
          : null,
      })),
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
    };
  }

  /**
   * Update a conversation (cancel, rename, etc.)
   */
  async update(id: string, input: UpdateConversationInput) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id },
    });

    if (!conversation) {
      throw new Error('Conversation not found');
    }

    const updated = await this.prisma.conversation.update({
      where: { id },
      data: {
        ...(input.status && { status: input.status }),
        ...(input.title && { title: input.title }),
      },
    });

    return {
      id: updated.id,
      title: updated.title,
      status: updated.status,
      provider: updated.provider,
      model: updated.model,
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  /**
   * Cancel a conversation
   */
  async cancel(id: string) {
    return this.update(id, { status: 'cancelled' });
  }

  /**
   * Resume a cancelled conversation (set back to active)
   */
  async resume(id: string) {
    return this.update(id, { status: 'active' });
  }

  /**
   * Delete a conversation and all its messages
   */
  async delete(id: string) {
    await this.prisma.conversation.delete({ where: { id } });
    return { success: true };
  }
}
