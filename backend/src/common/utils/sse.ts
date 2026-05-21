import { Response } from 'express';

/**
 * SSE (Server-Sent Events) helper for streaming LLM responses
 */
export class SSEStream {
  private res: Response;
  private closed = false;

  constructor(res: Response) {
    this.res = res;

    // Set SSE headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no', // Disable nginx buffering
    });

    // Handle client disconnect
    res.on('close', () => {
      this.closed = true;
    });
  }

  /**
   * Send a token/chunk to the client
   */
  sendToken(token: string): void {
    if (this.closed) return;
    this.res.write(`data: ${JSON.stringify({ type: 'token', content: token })}\n\n`);
  }

  /**
   * Send metadata (e.g., conversation ID, message ID)
   */
  sendMeta(meta: Record<string, unknown>): void {
    if (this.closed) return;
    this.res.write(`data: ${JSON.stringify({ type: 'meta', ...meta })}\n\n`);
  }

  /**
   * Send an error event
   */
  sendError(error: string): void {
    if (this.closed) return;
    this.res.write(`data: ${JSON.stringify({ type: 'error', error })}\n\n`);
    this.end();
  }

  /**
   * Signal completion
   */
  sendDone(): void {
    if (this.closed) return;
    this.res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
    this.end();
  }

  /**
   * End the SSE connection
   */
  end(): void {
    if (!this.closed) {
      this.closed = true;
      this.res.end();
    }
  }

  get isClosed(): boolean {
    return this.closed;
  }
}
