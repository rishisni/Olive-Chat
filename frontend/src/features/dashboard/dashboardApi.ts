import { apiSlice } from '../../store/api';

interface DashboardStats {
  totalConversations: number;
  activeConversations: number;
  totalMessages: number;
  totalInferences: number;
  totalErrors: number;
  errorRate: string;
  avgLatencyMs: number;
  avgTokensPerSecond: number;
  totalTokensUsed: number;
}

interface LatencyPoint {
  timestamp: string;
  provider: string;
  avgLatency: number;
  p50Latency: number;
  p95Latency: number;
  p99Latency: number;
  avgTTFT: number;
  count: number;
}

interface ThroughputPoint {
  timestamp: string;
  provider: string;
  total: number;
  success: number;
  errors: number;
  rpm: number;
}

interface ErrorBreakdown {
  totalErrors: number;
  byProvider: Record<string, number>;
  recentErrors: Array<{
    provider: string;
    model: string;
    error: string;
    timestamp: string;
  }>;
}

export const dashboardApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getStats: builder.query<DashboardStats, void>({
      query: () => '/dashboard/stats',
      transformResponse: (res: any) => res.data,
      providesTags: ['Dashboard'],
    }),

    getLatency: builder.query<LatencyPoint[], { provider?: string; hours?: number }>({
      query: ({ provider = 'all', hours = 24 }) =>
        `/dashboard/latency?provider=${provider}&hours=${hours}`,
      transformResponse: (res: any) => res.data,
    }),

    getThroughput: builder.query<ThroughputPoint[], { provider?: string; hours?: number }>({
      query: ({ provider = 'all', hours = 24 }) =>
        `/dashboard/throughput?provider=${provider}&hours=${hours}`,
      transformResponse: (res: any) => res.data,
    }),

    getErrors: builder.query<ErrorBreakdown, { hours?: number }>({
      query: ({ hours = 24 }) => `/dashboard/errors?hours=${hours}`,
      transformResponse: (res: any) => res.data,
    }),
  }),
});

export const {
  useGetStatsQuery,
  useGetLatencyQuery,
  useGetThroughputQuery,
  useGetErrorsQuery,
} = dashboardApi;
