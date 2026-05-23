import { Request, Response } from 'express';
import { SendMessageDTO } from './chat.dto';
import { ChatService } from './chat.service';
import { SSEStream } from '../../common/utils/sse';

export class ChatController {
  constructor(private chatService: ChatService) {}

  /**
   * POST /api/chat/message
   * Streams the LLM response via SSE
   */
  sendMessage = async (req: Request, res: Response): Promise<void> => {
    let conversationId = '';
    let assistantMessageId = '';
    let nextSeq = 0;

    try {
      const input = SendMessageDTO.parse(req.body);
      const sse = new SSEStream(res);

      const result = await this.chatService.sendMessage(input);
      conversationId = result.conversationId;
      assistantMessageId = result.assistantMessageId;
      nextSeq = result.nextSeq;
      const { stream, abort } = result;

      sse.sendMeta({ conversationId, messageId: assistantMessageId });

      req.on('close', () => {
        abort();
      });

      let fullContent = '';
      let cancelled = false;

      try {
        for await (const chunk of stream) {
          if (sse.isClosed || req.aborted) {
            cancelled = true;
            abort();
            break;
          }
          if (chunk.content) {
            fullContent += chunk.content;
            sse.sendToken(chunk.content);
          }
        }
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Streaming error';
        sse.sendError(message);
        await this.chatService.saveAssistantMessage(
          conversationId,
          assistantMessageId,
          fullContent || `⚠️ ${message}`,
          nextSeq,
          false,
        );
        return;
      }

      await this.chatService.saveAssistantMessage(
        conversationId,
        assistantMessageId,
        fullContent,
        nextSeq,
        cancelled,
      );

      if (!sse.isClosed) {
        sse.sendDone();
      }
    } catch (error: unknown) {
      if (!res.headersSent) {
        const message = error instanceof Error ? error.message : 'Request failed';
        res.status(400).json({ success: false, error: message });
      }
    }
  };
}
