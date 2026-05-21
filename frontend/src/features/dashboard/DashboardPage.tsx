import { useState } from 'react';
import {
  Activity,
  Zap,
  AlertTriangle,
  MessageSquare,
  Clock,
  Hash,
  TrendingUp,
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  useGetStatsQuery,
  useGetLatencyQuery,
  useGetThroughputQuery,
  useGetErrorsQuery,
} from './dashboardApi';

const PROVIDER_COLORS: Record<string, string> = {
  gemini: '#4285F4',
  openai: '#10a37f',
  anthropic: '#d4a574',
};

const PIE_COLORS = ['#87a55b', '#4285F4', '#d4a574', '#ef4444', '#f59e0b'];

export default function DashboardPage() {
  const [timeRange, setTimeRange] = useState(24);

  const { data: stats, isLoading: statsLoading } = useGetStatsQuery();
  const { data: latencyData } = useGetLatencyQuery({ hours: timeRange });
  const { data: throughputData } = useGetThroughputQuery({ hours: timeRange });
  const { data: errorData } = useGetErrorsQuery({ hours: timeRange });

  const statCards = stats
    ? [
        { label: 'Total Conversations', value: stats.totalConversations, icon: MessageSquare, color: 'var(--accent)' },
        { label: 'Active', value: stats.activeConversations, icon: Activity, color: 'var(--success)' },
        { label: 'Avg Latency', value: `${stats.avgLatencyMs}ms`, icon: Clock, color: '#4285F4' },
        { label: 'Total Inferences', value: stats.totalInferences, icon: Zap, color: '#f59e0b' },
        { label: 'Error Rate', value: stats.errorRate, icon: AlertTriangle, color: 'var(--error)' },
        { label: 'Tokens Used', value: stats.totalTokensUsed.toLocaleString(), icon: Hash, color: '#d4a574' },
        { label: 'Avg Tokens/s', value: stats.avgTokensPerSecond, icon: TrendingUp, color: 'var(--olive-400)' },
        { label: 'Total Messages', value: stats.totalMessages, icon: MessageSquare, color: 'var(--text-muted)' },
      ]
    : [];

  const errorPieData = errorData?.byProvider
    ? Object.entries(errorData.byProvider).map(([name, value]) => ({ name, value }))
    : [];

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold gradient-text">Dashboard</h2>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              Inference observability and analytics
            </p>
          </div>

          <div className="flex items-center gap-2">
            {[1, 6, 12, 24, 48].map((h) => (
              <button
                key={h}
                onClick={() => setTimeRange(h)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
                style={{
                  background: timeRange === h ? 'var(--accent)' : 'var(--bg-tertiary)',
                  color: timeRange === h ? '#fff' : 'var(--text-muted)',
                }}
              >
                {h}h
              </button>
            ))}
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statsLoading
            ? Array(8).fill(0).map((_, i) => (
                <div key={i} className="h-24 rounded-xl shimmer" />
              ))
            : statCards.map((card, i) => (
                <div key={i} className="glass-card p-4 animate-fade-in" style={{ animationDelay: `${i * 50}ms` }}>
                  <div className="flex items-center justify-between mb-2">
                    <card.icon size={16} style={{ color: card.color }} />
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{card.label}</span>
                  </div>
                  <p className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                    {card.value}
                  </p>
                </div>
              ))}
        </div>

        {/* Charts Row 1: Latency + Throughput */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Latency Chart */}
          <div className="glass-card p-5">
            <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              Latency Over Time
            </h3>
            <div style={{ height: 280 }}>
              {latencyData && latencyData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={latencyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-primary)" />
                    <XAxis
                      dataKey="timestamp"
                      tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
                      tickFormatter={(v) => new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    />
                    <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} unit="ms" />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-primary)',
                        borderRadius: 8,
                        fontSize: 12,
                        color: 'var(--text-primary)',
                      }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="avgLatency" stroke="var(--accent)" name="Avg" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="p95Latency" stroke="#f59e0b" name="P95" strokeWidth={1.5} dot={false} strokeDasharray="4 4" />
                    <Line type="monotone" dataKey="p99Latency" stroke="var(--error)" name="P99" strokeWidth={1} dot={false} strokeDasharray="2 2" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-sm" style={{ color: 'var(--text-muted)' }}>
                  No latency data yet. Start chatting!
                </div>
              )}
            </div>
          </div>

          {/* Throughput Chart */}
          <div className="glass-card p-5">
            <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              Throughput
            </h3>
            <div style={{ height: 280 }}>
              {throughputData && throughputData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={throughputData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-primary)" />
                    <XAxis
                      dataKey="timestamp"
                      tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
                      tickFormatter={(v) => new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    />
                    <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-primary)',
                        borderRadius: 8,
                        fontSize: 12,
                        color: 'var(--text-primary)',
                      }}
                    />
                    <Legend />
                    <Bar dataKey="success" fill="var(--accent)" name="Success" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="errors" fill="var(--error)" name="Errors" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-sm" style={{ color: 'var(--text-muted)' }}>
                  No throughput data yet
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Charts Row 2: Errors */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Error Pie */}
          <div className="glass-card p-5">
            <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              Errors by Provider
            </h3>
            <div style={{ height: 220 }}>
              {errorPieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={errorPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      dataKey="value"
                      label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {errorPieData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-sm" style={{ color: 'var(--success)' }}>
                  ✓ No errors
                </div>
              )}
            </div>
          </div>

          {/* Recent Errors */}
          <div className="glass-card p-5 lg:col-span-2">
            <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              Recent Errors
            </h3>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {errorData?.recentErrors && errorData.recentErrors.length > 0 ? (
                errorData.recentErrors.map((err, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-lg text-xs"
                    style={{ background: 'var(--bg-tertiary)' }}>
                    <AlertTriangle size={14} style={{ color: 'var(--error)', flexShrink: 0, marginTop: 2 }} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium capitalize" style={{ color: PROVIDER_COLORS[err.provider] || 'var(--text-primary)' }}>
                          {err.provider}
                        </span>
                        <span style={{ color: 'var(--text-muted)' }}>{err.model}</span>
                        <span style={{ color: 'var(--text-muted)' }}>
                          {new Date(err.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="truncate" style={{ color: 'var(--error)' }}>{err.error}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex items-center justify-center h-32 text-sm" style={{ color: 'var(--success)' }}>
                  ✓ No recent errors
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
