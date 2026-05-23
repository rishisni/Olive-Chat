import { useState } from 'react';
import {
  Activity,
  Zap,
  AlertTriangle,
  MessageSquare,
  Clock,
  Hash,
  TrendingUp,
  BarChart2,
  List,
} from 'lucide-react';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Line,
  BarChart,
  Bar,
} from 'recharts';
import {
  useGetStatsQuery,
  useGetLatencyQuery,
  useGetThroughputQuery,
  useGetErrorsQuery,
} from './dashboardApi';
import PageShell from '../../common/components/PageShell';
import { theme as t, colors } from '../../theme/theme';
import { cn } from '../../theme/cn';

const PROVIDER_COLORS: Record<string, string> = {
  gemini: colors.provider.gemini,
  openai: colors.provider.openai,
  anthropic: colors.provider.anthropic,
};

const PIE_COLORS = ['#8b5cf6', '#3b82f6', '#f97316', '#f43f5e', '#fbbf24'];

// Custom Tooltip component for Recharts
const ChartTooltip = ({ active, payload, label, unit = '' }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl border border-white/10 bg-space-900 p-3.5 shadow-2xl backdrop-blur-md">
        <p className="text-[10px] font-mono text-slate-500 mb-1.5">
          {new Date(label).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </p>
        <div className="space-y-1">
          {payload.map((item: any, idx: number) => (
            <div key={idx} className="flex items-center gap-3 justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: item.color || item.fill }} />
                <span className="text-xs text-slate-400">{item.name}:</span>
              </div>
              <span className="text-xs font-mono font-bold text-white">
                {typeof item.value === 'number' ? item.value.toFixed(1) : item.value}
                {unit}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const [timeRange, setTimeRange] = useState(24);

  const { data: stats, isLoading: statsLoading } = useGetStatsQuery();
  const { data: latencyData } = useGetLatencyQuery({ hours: timeRange });
  const { data: throughputData } = useGetThroughputQuery({ hours: timeRange });
  const { data: errorData } = useGetErrorsQuery({ hours: timeRange });

  const statCards = stats
    ? [
        { label: 'Conversations', value: stats.totalConversations, icon: MessageSquare, color: 'text-accent-400', bg: 'bg-accent-500/5 border-accent-500/10' },
        { label: 'Active', value: stats.activeConversations, icon: Activity, color: 'text-fuchsia-400', bg: 'bg-fuchsia-500/5 border-fuchsia-500/10' },
        { label: 'Avg Latency', value: `${stats.avgLatencyMs}ms`, icon: Clock, color: 'text-accent-400', bg: 'bg-accent-500/5 border-accent-500/10' },
        { label: 'Inferences', value: stats.totalInferences, icon: Zap, color: 'text-fuchsia-400', bg: 'bg-fuchsia-500/5 border-fuchsia-500/10' },
        { label: 'Error rate', value: stats.errorRate, icon: AlertTriangle, color: 'text-rose-400', bg: 'bg-rose-500/5 border-rose-500/10' },
        { label: 'Total tokens', value: stats.totalTokensUsed.toLocaleString(), icon: Hash, color: 'text-accent-400', bg: 'bg-accent-500/5 border-accent-500/10' },
        { label: 'Avg speed', value: `${stats.avgTokensPerSecond} t/s`, icon: TrendingUp, color: 'text-accent-400', bg: 'bg-accent-500/5 border-accent-500/10' },
        { label: 'Messages', value: stats.totalMessages, icon: List, color: 'text-slate-400', bg: 'bg-white/5 border-white/[0.06]' },
      ]
    : [];

  const errorPieData = errorData?.byProvider
    ? Object.entries(errorData.byProvider).map(([name, value]) => ({ name, value }))
    : [];

  const header = (
    <header className={cn(t.page.header, 'sm:flex-nowrap')}>
      <div className="min-w-0">
        <h2 className={cn(t.typography.pageTitle, 'flex items-center gap-2')}>
          <BarChart2 size={16} className="shrink-0 text-accent-400" />
          Metrics
        </h2>
        <p className={t.typography.pageSubtitle}>Latency, throughput, and errors across providers.</p>
      </div>
      <div className="flex items-center gap-1 rounded-lg border border-white/5 bg-space-850 p-1">
        {[1, 6, 12, 24, 48].map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => setTimeRange(h)}
            className={cn(
              t.button.filter,
              'text-[10px] font-bold',
              timeRange === h ? t.button.filterActive : t.button.filterInactive,
            )}
          >
            {h}h
          </button>
        ))}
      </div>
    </header>
  );

  return (
    <PageShell header={header}>
      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 sm:space-y-8">

        {/* Stats Grid Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statsLoading
            ? Array(8).fill(0).map((_, i) => (
                <div key={i} className="h-24 rounded-xl shimmer" />
              ))
            : statCards.map((card, i) => (
                <div
                  key={i}
                  className="glass-card-hover flex flex-col justify-between p-4 animate-fade-in"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                      {card.label}
                    </span>
                    <div className={`p-1.5 rounded-lg border ${card.bg}`}>
                      <card.icon size={13} className={card.color} />
                    </div>
                  </div>
                  <div>
                    <p className="text-xl font-bold font-display text-white tracking-tight">
                      {card.value}
                    </p>
                  </div>
                </div>
              ))}
        </div>

        {/* Chart Row 1: Area Latency and Gradient Bar Throughput */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Latency Area Chart */}
          <div className="glass-card p-5 rounded-2xl flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 left-0 w-24 h-24 bg-accent-500/5 blur-2xl rounded-full pointer-events-none" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-400" />
              Latency (ms)
            </h3>
            <div style={{ height: 260 }}>
              {latencyData && latencyData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={latencyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="latencyGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(63, 63, 70, 0.25)" />
                    <XAxis
                      dataKey="timestamp"
                      tick={{ fontSize: 9, fill: '#64748b', fontFamily: 'monospace' }}
                      tickFormatter={(v) => new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    />
                    <YAxis tick={{ fontSize: 9, fill: colors.text.muted, fontFamily: 'monospace' }} unit="ms" />
                    <Tooltip content={<ChartTooltip unit="ms" />} />
                    <Legend wrapperStyle={{ fontSize: 10, paddingTop: 10, color: '#94a3b8' }} />
                    <Area
                      type="monotone"
                      dataKey="avgLatency"
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#latencyGrad)"
                      name="Average"
                    />
                    <Line
                      type="monotone"
                      dataKey="p95Latency"
                      stroke="#fbbf24" // Amber
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      dot={false}
                      name="p95"
                    />
                    <Line
                      type="monotone"
                      dataKey="p99Latency"
                      stroke="#f43f5e" // Rose
                      strokeWidth={1.5}
                      strokeDasharray="2 2"
                      dot={false}
                      name="p99"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-xs text-slate-500 space-y-1">
                  <Clock size={20} className="opacity-40 animate-pulse" />
                  <span>No data yet — send a chat message.</span>
                </div>
              )}
            </div>
          </div>

          {/* Throughput Bar Chart */}
          <div className="glass-card p-5 rounded-2xl flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 left-0 w-24 h-24 bg-accent-500/5 blur-2xl rounded-full pointer-events-none" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-400" />
              Throughput
            </h3>
            <div style={{ height: 260 }}>
              {throughputData && throughputData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={throughputData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(63, 63, 70, 0.25)" />
                    <XAxis
                      dataKey="timestamp"
                      tick={{ fontSize: 9, fill: '#64748b', fontFamily: 'monospace' }}
                      tickFormatter={(v) => new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    />
                    <YAxis tick={{ fontSize: 9, fill: colors.text.muted, fontFamily: 'monospace' }} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 10, paddingTop: 10 }} />
                    <Bar dataKey="success" fill="#8b5cf6" name="Success Logs" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="errors" fill="#f43f5e" name="Failed Logs" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-xs text-slate-500 space-y-1">
                  <Activity size={20} className="opacity-40 animate-pulse" />
                  <span>No throughput data yet.</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Chart Row 2: Pie and Recents */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Errors Pie Chart */}
          <div className="glass-card p-5 rounded-2xl flex flex-col justify-between">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
              Errors by provider
            </h3>
            <div style={{ height: 220 }} className="flex items-center justify-center">
              {errorPieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={errorPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      dataKey="value"
                      label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {errorPieData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-xs text-accent-400 space-y-1">
                  <Activity size={18} className="text-accent-400 animate-pulse" />
                  <span className="font-medium text-[10px]">No errors</span>
                  <span className="text-[11px] text-slate-500">All providers healthy.</span>
                </div>
              )}
            </div>
          </div>

          {/* Recent Errors Log */}
          <div className={cn(t.card.glass, 'flex flex-col justify-between p-5 lg:col-span-2')}>
            <h3 className="mb-4 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              Recent errors
            </h3>
            <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1 scroll-premium flex-1">
              {errorData?.recentErrors && errorData.recentErrors.length > 0 ? (
                errorData.recentErrors.map((err, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-space-900/60 border border-white/[0.05] flex items-start gap-3 hover:border-rose-500/20 transition-colors duration-200"
                  >
                    <AlertTriangle size={14} className="text-rose-400 flex-shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1 text-[10px] font-mono">
                        <span
                          className="font-bold capitalize"
                          style={{ color: PROVIDER_COLORS[err.provider] || '#f1f5f9' }}
                        >
                          {err.provider}
                        </span>
                        <span className="text-slate-500">•</span>
                        <span className="text-slate-400">{err.model}</span>
                        <span className="text-slate-500">•</span>
                        <span className="text-slate-500">
                          {new Date(err.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[11px] text-rose-400 font-mono select-text whitespace-pre-wrap overflow-x-auto">
                        {err.error}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center h-full py-10 text-xs text-accent-400 space-y-1">
                  <Activity size={20} className="animate-pulse" />
                  <span className="font-medium text-[10px]">No recent errors</span>
                  <span className="text-[11px] text-slate-500">Everything looks good.</span>
                </div>
              )}
            </div>
          </div>

        </div>

      </div>
    </PageShell>
  );
}
