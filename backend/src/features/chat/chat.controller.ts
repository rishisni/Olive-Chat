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
    try {
      // Validate input
      const input = SendMessageDTO.parse(req.body);

      // Set up SSE
      const sse = new SSEStream(res);

      // Get streaming response from the chat service
      const {
        conversationId,
        assistantMessageId,
        nextSeq,
        stream,
        abort,
      } = await this.chatService.sendMessage(input);

      // Send metadata first
      sse.sendMeta({ conversationId, messageId: assistantMessageId });

      // Handle client disconnect → cancel the stream
      req.on('close', () => {
        abort();
      });

      // Stream tokens to client
      let fullContent = '';
      let cancelled = false;

      try {
        for await (const chunk of stream) {
          if (sse.isClosed) {
            cancelled = true;
            break;
          }
          if (chunk.content) {
            fullContent += chunk.content;
            sse.sendToken(chunk.content);
          }
        }
      } catch (error: any) {
        sse.sendError(error.message || 'Streaming error');
        // Save partial response as cancelled
        if (fullContent) {
          await this.chatService.saveAssistantMessage(
            conversationId,
            assistantMessageId,
            fullContent,
            nextSeq,
            true
          );
        }
        return;
      }

      // Save the assistant message
      await this.chatService.saveAssistantMessage(
        conversationId,
        assistantMessageId,
        fullContent,
        nextSeq,
        cancelled
      );

      // Signal done
      sse.sendDone();
    } catch (error: any) {
      if (!res.headersSent) {
        res.status(400).json({ success: false, error: error.message });
      }
    }
  };
}
