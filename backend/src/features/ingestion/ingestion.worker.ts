import Redis from 'ioredis';
import { STREAM_KEY, CONSUMER_GROUP, CONSUMER_NAME } from '../../common/utils/redis';
import { IngestionService } from './ingestion.service';

/**
 * Redis Stream Consumer Worker
 * Reads inference log events from the stream and processes them
 */
export class IngestionWorker {
  private redis: Redis;
  private ingestionService: IngestionService;
  private running = false;

  constructor(redis: Redis, ingestionService: IngestionService) {
    this.redis = redis;
    this.ingestionService = ingestionService;
  }

  /**
   * Start the consumer worker
   */
  async start(): Promise<void> {
    this.running = true;

    // Create consumer group (ignore if already exists)
    try {
      await this.redis.xgroup('CREATE', STREAM_KEY, CONSUMER_GROUP, '0', 'MKSTREAM');
      console.log(`✅ Created consumer group "${CONSUMER_GROUP}" on stream "${STREAM_KEY}"`);
    } catch (error: any) {
      if (!error.message.includes('BUSYGROUP')) {
        throw error;
      }
      // Group already exists — fine
    }

    console.log('🔄 Ingestion worker started, listening for events...');

    // Process any pending messages first (from previous crashes)
    await this.processPending();

    // Main read loop
    while (this.running) {
      try {
        const results = await this.redis.xreadgroup(
          'GROUP', CONSUMER_GROUP, CONSUMER_NAME,
          'COUNT', '10',
          'BLOCK', '2000', // Block for 2 seconds max
          'STREAMS', STREAM_KEY, '>'
        ) as [string, [string, string[]][]][] | null;

        if (!results) continue;

        for (const [, messages] of results) {
          for (const [messageId, fields] of messages) {
            await this.processMessage(messageId, fields);
          }
        }
      } catch (error: any) {
        if (this.running) {
          console.error('⚠️ Ingestion worker error:', error.message);
          // Wait before retrying
          await new Promise((r) => setTimeout(r, 1000));
        }
      }
    }
  }

  /**
   * Process pending messages (unacknowledged from previous runs)
   */
  private async processPending(): Promise<void> {
    try {
      const results = await this.redis.xreadgroup(
        'GROUP', CONSUMER_GROUP, CONSUMER_NAME,
        'COUNT', '100',
        'STREAMS', STREAM_KEY, '0'
      ) as [string, [string, string[]][]][] | null;

      if (!results) return;

      for (const [, messages] of results) {
        for (const [messageId, fields] of messages) {
          if (fields.length > 0) {
            await this.processMessage(messageId, fields);
          }
        }
      }

      console.log('✅ Processed all pending messages');
    } catch (error) {
      console.error('⚠️ Error processing pending messages:', error);
    }
  }

  /**
   * Process a single message from the stream
   */
  private async processMessage(messageId: string, fields: string[]): Promise<void> {
    try {
      // Fields come as ['key1', 'value1', 'key2', 'value2', ...]
      const data: Record<string, string> = {};
      for (let i = 0; i < fields.length; i += 2) {
        data[fields[i]] = fields[i + 1];
      }

      if (data.payload) {
        const payload = JSON.parse(data.payload);
        await this.ingestionService.processLog(payload);
      }

      // Acknowledge the message
      await this.redis.xack(STREAM_KEY, CONSUMER_GROUP, messageId);
    } catch (error: any) {
      console.error(`⚠️ Failed to process message ${messageId}:`, error.message);
      // Don't ACK — message will be retried on next pending check
    }
  }

  /**
   * Stop the worker gracefully
   */
  stop(): void {
    this.running = false;
    console.log('⏹️ Ingestion worker stopping...');
  }
}
