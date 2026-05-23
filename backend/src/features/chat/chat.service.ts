import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { OlliveClient, ChatMessage } from '../../sdk';
import { PIIRedactor } from '../../common/utils/pii-redactor';
import { SendMessageInput } from './chat.dto';
import { ProviderName } from '../../config';

const CONTEXT_WINDOW_SIZE = 20;

export class ChatService {
  constructor(
    private prisma: PrismaClient,
    private olliveSdk: OlliveClient,
    private piiRedactor: PIIRedactor
  ) {}

  /**
   * Send a message and get a streaming response
   */
  async sendMessage(input: SendMessageInput) {
    const { message, provider, model } = input;
    let { conversationId } = input;

    // Create new conversation if none provided
    if (!conversationId) {
      const conversation = await this.prisma.conversation.create({
        data: {
          id: uuidv4(),
          title: message.substring(0, 80),
          status: 'active',
          provider,
          model: model || this.getDefaultModel(provider),
        },
      });
      conversationId = conversation.id;
    } else {
      // Verify conversation exists and is active
      const conversation = await this.prisma.conversation.findUnique({
        where: { id: conversationId },
      });

      if (!conversation) {
        throw new Error('Conversation not found');
      }
      if (conversation.status === 'cancelled') {
        throw new Error('Conversation has been cancelled. Resume it from History first.');
      }

      if (conversation.status === 'completed') {
        await this.prisma.conversation.update({
          where: { id: conversationId },
          data: { status: 'active' },
        });
      }
    }

    // Get next sequence number
    const lastMessage = await this.prisma.message.findFirst({
      where: { conversationId },
      orderBy: { sequenceNumber: 'desc' },
    });
    const nextSeq = (lastMessage?.sequenceNumber || 0) + 1;

    // Save user message
    const userMessage = await this.prisma.message.create({
      data: {
        id: uuidv4(),
        conversationId,
        role: 'user',
        content: message,
        contentRedacted: this.piiRedactor.redact(message),
        sequenceNumber: nextSeq,
      },
    });

    // Build context window (last N messages)
    const contextMessages = await this.prisma.message.findMany({
      where: { conversationId, isCancelled: false, content: { not: '' } },
      orderBy: { sequenceNumber: 'asc' },
      take: CONTEXT_WINDOW_SIZE,
      select: { role: true, content: true },
    });

    const chatMessages: ChatMessage[] = [
      {
        role: 'system',
        content: 'You are a helpful, concise, and friendly AI assistant.',
      },
      ...contextMessages.map((m) => ({
        role: m.role as 'user' | 'assistant' | 'system',
        content: m.content,
      })),
    ];

    // Create assistant message placeholder (exists before inference log is ingested)
    const assistantMessageId = uuidv4();
    await this.prisma.message.create({
      data: {
        id: assistantMessageId,
        conversationId,
        role: 'assistant',
        content: '',
        contentRedacted: '',
        sequenceNumber: nextSeq + 1,
      },
    });

    // Start streaming with SDK (captures all metadata automatically)
    const result = await this.olliveSdk.chatStream({
      conversationId,
      messageId: assistantMessageId,
      messages: chatMessages,
      provider: provider as ProviderName,
      model,
    });

    // Return the stream + metadata for the controller to handle
    return {
      conversationId,
      userMessageId: userMessage.id,
      assistantMessageId,
      nextSeq: nextSeq + 1,
      stream: result.stream,
      abort: result.abort,
    };
  }

  /**
   * Update the assistant placeholder after streaming completes, errors, or is cancelled.
   */
  async saveAssistantMessage(
    conversationId: string,
    messageId: string,
    content: string,
    _sequenceNumber: number,
    isCancelled = false,
  ): Promise<void> {
    await this.prisma.message.update({
      where: { id: messageId },
      data: {
        content,
        contentRedacted: this.piiRedactor.redact(content),
        isCancelled,
      },
    });

    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: {
        updatedAt: new Date(),
        ...(!isCancelled && content.length > 0 ? { status: 'completed' } : { status: 'active' }),
      },
    });
  }

  private getDefaultModel(provider: string): string {
    const defaults: Record<string, string> = {
      gemini: 'gemini-2.0-flash',
      openai: 'gpt-4.1-nano',
      anthropic: 'claude-sonnet-4-20250514',
    };
    return defaults[provider] || 'unknown';
  }
}
