import { PrismaClient } from '@prisma/client';

/**
 * Dashboard Service — aggregates inference logs for analytics
 */
export class DashboardService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Get overall stats
   */
  async getStats() {
    const [
      totalConversations,
      activeConversations,
      totalMessages,
      totalLogs,
      errorCount,
    ] = await Promise.all([
      this.prisma.conversation.count(),
      this.prisma.conversation.count({ where: { status: 'active' } }),
      this.prisma.message.count(),
      this.prisma.inferenceLog.count(),
      this.prisma.inferenceLog.count({ where: { requestStatus: 'error' } }),
    ]);

    // Average latency
    const latencyResult = await this.prisma.inferenceLog.aggregate({
      _avg: { latencyMs: true, tokensPerSecond: true },
      _sum: { totalTokens: true },
      where: { requestStatus: 'success' },
    });

    return {
      totalConversations,
      activeConversations,
      totalMessages,
      totalInferences: totalLogs,
      totalErrors: errorCount,
      errorRate: totalLogs > 0 ? ((errorCount / totalLogs) * 100).toFixed(2) + '%' : '0%',
      avgLatencyMs: Math.round(latencyResult._avg.latencyMs || 0),
      avgTokensPerSecond: Math.round(latencyResult._avg.tokensPerSecond || 0),
      totalTokensUsed: latencyResult._sum.totalTokens || 0,
    };
  }

  /**
   * Latency over time (grouped by hour, filterable by provider)
   */
  async getLatencyTimeseries(provider?: string, hours = 24) {
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    const where: any = {
      startedAt: { gte: since },
      requestStatus: 'success',
    };
    if (provider && provider !== 'all') {
      where.provider = provider;
    }

    const logs = await this.prisma.inferenceLog.findMany({
      where,
      select: {
        latencyMs: true,
        timeToFirstTokenMs: true,
        provider: true,
        startedAt: true,
      },
      orderBy: { startedAt: 'asc' },
    });

    // Group by hour
    const buckets = new Map<string, { latencies: number[]; ttfts: number[]; provider: string }>();

    for (const log of logs) {
      const hour = new Date(log.startedAt);
      hour.setMinutes(0, 0, 0);
      const key = `${hour.toISOString()}_${log.provider}`;

      if (!buckets.has(key)) {
        buckets.set(key, { latencies: [], ttfts: [], provider: log.provider });
      }
      const bucket = buckets.get(key)!;
      if (log.latencyMs) bucket.latencies.push(log.latencyMs);
      if (log.timeToFirstTokenMs) bucket.ttfts.push(log.timeToFirstTokenMs);
    }

    return Array.from(buckets.entries()).map(([key, bucket]) => {
      const timestamp = key.split('_')[0];
      const sorted = [...bucket.latencies].sort((a, b) => a - b);
      return {
        timestamp,
        provider: bucket.provider,
        avgLatency: Math.round(avg(bucket.latencies)),
        p50Latency: Math.round(percentile(sorted, 50)),
        p95Latency: Math.round(percentile(sorted, 95)),
        p99Latency: Math.round(percentile(sorted, 99)),
        avgTTFT: Math.round(avg(bucket.ttfts)),
        count: bucket.latencies.length,
      };
    });
  }

  /**
   * Throughput over time (requests per minute)
   */
  async getThroughputTimeseries(provider?: string, hours = 24) {
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    const where: any = { startedAt: { gte: since } };
    if (provider && provider !== 'all') {
      where.provider = provider;
    }

    const logs = await this.prisma.inferenceLog.findMany({
      where,
      select: { provider: true, startedAt: true, requestStatus: true },
      orderBy: { startedAt: 'asc' },
    });

    // Group by 5-minute intervals
    const buckets = new Map<string, { total: number; success: number; error: number; provider: string }>();

    for (const log of logs) {
      const interval = new Date(log.startedAt);
      interval.setMinutes(Math.floor(interval.getMinutes() / 5) * 5, 0, 0);
      const key = `${interval.toISOString()}_${log.provider}`;

      if (!buckets.has(key)) {
        buckets.set(key, { total: 0, success: 0, error: 0, provider: log.provider });
      }
      const bucket = buckets.get(key)!;
      bucket.total++;
      if (log.requestStatus === 'success') bucket.success++;
      if (log.requestStatus === 'error') bucket.error++;
    }

    return Array.from(buckets.entries()).map(([key, bucket]) => ({
      timestamp: key.split('_')[0],
      provider: bucket.provider,
      total: bucket.total,
      success: bucket.success,
      errors: bucket.error,
      rpm: Math.round(bucket.total / 5), // requests per minute
    }));
  }

  /**
   * Error breakdown by provider and type
   */
  async getErrorBreakdown(hours = 24) {
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    const errors = await this.prisma.inferenceLog.findMany({
      where: {
        requestStatus: 'error',
        startedAt: { gte: since },
      },
      select: {
        provider: true,
        model: true,
        errorMessage: true,
        startedAt: true,
      },
      orderBy: { startedAt: 'desc' },
      take: 100,
    });

    // Group by provider
    const byProvider = new Map<string, number>();
    for (const e of errors) {
      byProvider.set(e.provider, (byProvider.get(e.provider) || 0) + 1);
    }

    return {
      totalErrors: errors.length,
      byProvider: Object.fromEntries(byProvider),
      recentErrors: errors.slice(0, 20).map((e) => ({
        provider: e.provider,
        model: e.model,
        error: e.errorMessage || 'Unknown error',
        timestamp: e.startedAt.toISOString(),
      })),
    };
  }
}

// --- Utility functions ---

function avg(arr: number[]): number {
  return arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, idx)];
}
