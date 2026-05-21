import Redis from 'ioredis';
import { STREAM_KEY } from '../../common/utils/redis';
import { InferenceLogPayload } from '../dto/inference-log.dto';

/**
 * Redis Stream Logger — emits inference log events to Redis Stream
 * Non-blocking, fire-and-forget with error logging
 */
export class RedisLogger {
  private redis: Redis;

  constructor(redis: Redis) {
    this.redis = redis;
  }

  /**
   * Emit an inference log event to the Redis Stream
   * Returns immediately — does not block the calling code
   */
  async emit(log: InferenceLogPayload): Promise<void> {
    try {
      await this.redis.xadd(
        STREAM_KEY,
        '*', // Auto-generate stream ID
        'payload',
        JSON.stringify(log)
      );
    } catch (error) {
      // Log but don't throw — logging should never break the chat flow
      console.error('⚠️ Failed to emit inference log to Redis:', error);
    }
  }
}
