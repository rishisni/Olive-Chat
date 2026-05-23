import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  MessageSquare,
  Play,
  XCircle,
  Trash2,
  Clock,
  Layers,
  Database,
  Terminal,
  ChevronRight,
  User,
  Cpu,
  AlertTriangle,
  FileCode,
} from 'lucide-react';
import {
  useListConversationsQuery,
  useCancelConversationMutation,
  useResumeConversationMutation,
  useDeleteConversationMutation,
  useGetConversationQuery,
} from '../chat/chatApi';
import { setConversationId, setMessages, setProvider, setModel } from '../chat/chatSlice';
import { theme as t } from '../../theme/theme';
import { cn } from '../../theme/cn';

export default function ConversationsPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'chat' | 'redacted' | 'json'>('chat');
  const [resumeTargetId, setResumeTargetId] = useState<string | null>(null);

  const { data, isLoading } = useListConversationsQuery({ status: statusFilter });
  const { data: selectedConversation, isLoading: detailsLoading } = useGetConversationQuery(selectedId!, {
    skip: !selectedId,
  });

  const [cancelConversation] = useCancelConversationMutation();
  const [resumeConversation] = useResumeConversationMutation();
  const [deleteConversation] = useDeleteConversationMutation();

  const conversations = data?.conversations || [];

  // Auto-select first conversation if available and none selected
  useEffect(() => {
    if (conversations.length > 0 && !selectedId) {
      setSelectedId(conversations[0].id);
    }
  }, [conversations, selectedId]);

  // Effect to watch selectedConversation and handle deferred resume loading
  useEffect(() => {
    if (resumeTargetId && selectedConversation && selectedConversation.id === resumeTargetId) {
      dispatch(setConversationId(resumeTargetId));
      dispatch(setProvider(selectedConversation.provider));
      dispatch(setModel(selectedConversation.model));
      dispatch(
        setMessages(
          selectedConversation.messages.map((m) => ({
            id: m.id,
            role: m.role as 'user' | 'assistant',
            content: m.content,
            inferenceLog: m.inferenceLog,
          }))
        )
      );
      setResumeTargetId(null);
      navigate('/chat');
    }
  }, [resumeTargetId, selectedConversation, dispatch, navigate]);

  const handleOpenInChat = async (id: string, status: string) => {
    try {
      if (status === 'cancelled') {
        await resumeConversation(id).unwrap();
      }
      setResumeTargetId(id);
      setSelectedId(id);
    } catch (err) {
      console.error('Failed to open conversation in chat', err);
    }
  };

  const statusThemes: Record<string, { led: string; text: string; bg: string; border: string }> = {
    active: {
      led: 'bg-accent-500 shadow-glow-violet',
      text: 'text-accent-400',
      bg: 'bg-accent-500/5',
      border: 'border-accent-500/10',
    },
    cancelled: {
      led: 'bg-amber-500 shadow-amber-500/50',
      text: 'text-amber-400',
      bg: 'bg-amber-500/5',
      border: 'border-amber-500/10',
    },
    completed: {
      led: 'bg-zinc-500 shadow-zinc-500/50',
      text: 'text-zinc-400',
      bg: 'bg-zinc-500/5',
      border: 'border-zinc-500/10',
    },
  };

  return (
    <div className={t.page.shell}>
      <header className={cn(t.page.header, 'md:flex-row md:items-center')}>
        <div className="min-w-0">
          <h2 className={cn(t.typography.pageTitle, 'flex items-center gap-2')}>
            <Layers size={16} className="shrink-0 text-accent-400" />
            History
          </h2>
          <p className={t.typography.pageSubtitle}>Past chats with latency and token stats.</p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-white/5 bg-space-850 p-1">
          {['all', 'active', 'cancelled', 'completed'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={cn(
                t.button.filter,
                statusFilter === s ? t.button.filterActive : t.button.filterInactive,
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </header>

      <div className={cn(t.page.body, 'flex-row')}>
        {/* Left Side: List Panel */}
        <div className="flex h-full min-h-0 w-full shrink-0 flex-col overflow-y-auto border-white/5 bg-space-900/30 p-4 md:w-[42%] md:border-r">
          <div className="space-y-3">
          {isLoading && (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-24 rounded-xl shimmer" />
              ))}
            </div>
          )}

          {!isLoading && conversations.length === 0 && (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <MessageSquare size={36} className="text-slate-600 mb-3" />
              <p className="text-xs text-slate-500">No traces found</p>
            </div>
          )}

          {conversations.map((conv) => {
            const isSelected = selectedId === conv.id;
            const statusStyle = statusThemes[conv.status] || statusThemes.completed;

            return (
              <div
                key={conv.id}
                onClick={() => setSelectedId(conv.id)}
                className={cn(
                  t.card.glassHover,
                  'relative cursor-pointer overflow-hidden p-4',
                  isSelected && 'border-accent-500/40 bg-space-850 shadow-lg',
                )}
              >
                {isSelected && (
                  <div className="absolute top-0 left-0 h-full w-1 bg-accent-500" />
                )}

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex items-center gap-2">
                      <span className={cn('relative flex size-2 rounded-full', statusStyle.led)}>
                        {conv.status === 'active' && (
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                        )}
                      </span>
                      <h3 className="text-xs font-bold text-white truncate">
                        {conv.title || 'Inference Session'}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500 font-mono">
                      <span className="capitalize text-slate-400">{conv.provider}</span>
                      <span>•</span>
                      <span className="truncate max-w-[100px]">{conv.model}</span>
                      <span>•</span>
                      <span>{conv.messageCount} msg</span>
                    </div>

                    {conv.lastMessage && (
                      <p className="mt-2 text-[11px] text-slate-400 line-clamp-1 font-light">
                        {conv.lastMessage.role === 'assistant' ? '🤖 ' : '👤 '}
                        {conv.lastMessage.content}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-end justify-between h-14">
                    <span className="text-[9px] text-slate-600 font-mono flex items-center gap-1">
                      <Clock size={10} />
                      {new Date(conv.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                    <ChevronRight size={14} className={`text-slate-600 transition-transform duration-200 ${isSelected ? 'translate-x-1 text-accent-400' : ''}`} />
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        </div>

        <div className="hidden min-h-0 min-w-0 flex-1 flex-col overflow-hidden md:flex">
          {selectedId ? (
            detailsLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center space-y-3">
                <div className="w-8 h-8 rounded-full border-2 border-purple-500/20 border-t-purple-500 animate-spin" />
                <span className="text-xs text-slate-500">Loading…</span>
              </div>
            ) : selectedConversation ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Inspector Header */}
                <div className="p-5 border-b border-white/[0.05] bg-space-900/40 flex items-center justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${statusThemes[selectedConversation.status].bg} ${statusThemes[selectedConversation.status].text} ${statusThemes[selectedConversation.status].border} border`}>
                        {selectedConversation.status}
                      </span>
                      <h3 className="text-sm font-bold text-white truncate font-display">
                        {selectedConversation.title || 'Untitled Session'}
                      </h3>
                    </div>
                    <p className="text-[10px] font-mono text-slate-600 truncate">
                      {selectedConversation.id.slice(0, 12)}…
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {selectedConversation.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => cancelConversation(selectedConversation.id)}
                        className="p-2 rounded-lg bg-space-850 hover:bg-space-800 text-slate-400 hover:text-rose-400 border border-white/[0.05] transition-all cursor-pointer"
                        title="Cancel conversation"
                      >
                        <XCircle size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenInChat(selectedConversation.id, selectedConversation.status)}
                      className={t.button.primaryCompact}
                      title={selectedConversation.status === 'cancelled' ? 'Resume in Chat' : 'Open in Chat'}
                    >
                      <Play size={12} className="fill-current" />
                      <span>{selectedConversation.status === 'cancelled' ? 'Resume' : 'Open'}</span>
                    </button>
                    <button
                      onClick={() => {
                        deleteConversation(selectedConversation.id);
                        setSelectedId(null);
                      }}
                      className="p-2 rounded-lg bg-space-850 hover:bg-space-800 text-slate-400 hover:text-rose-400 border border-white/[0.05] transition-all cursor-pointer"
                      title="Delete Session Log"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Inspector Navigation Tabs */}
                <div className="flex border-b border-white/[0.05] bg-space-900/40 px-4">
                  <button
                    onClick={() => setInspectorTab('chat')}
                    className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
                      inspectorTab === 'chat'
                        ? 'border-accent-500 text-accent-400'
                        : 'border-transparent text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <MessageSquare size={13} />
                    <span>Messages</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectorTab('redacted')}
                    className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
                      inspectorTab === 'redacted'
                        ? 'border-accent-500 text-accent-400'
                        : 'border-transparent text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Database size={13} />
                    <span>PII Redacted</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectorTab('json')}
                    className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
                      inspectorTab === 'json'
                        ? 'border-accent-500 text-accent-400'
                        : 'border-transparent text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <FileCode size={13} />
                    <span>Raw JSON</span>
                  </button>
                </div>

                {/* Inspector Body Canvas */}
                <div className="flex-1 overflow-y-auto p-5 scroll-premium">
                  {inspectorTab === 'chat' ? (
                    <div className="space-y-6">
                      {selectedConversation.messages.map((m) => {
                        const isUser = m.role === 'user';
                        const metrics = m.inferenceLog;

                        return (
                          <div key={m.id} className="flex gap-3">
                            {/* Avatar Indicator */}
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 border border-white/[0.05] ${
                              isUser ? 'bg-space-850' : 'bg-accent-500/10'
                            }`}>
                              {isUser ? (
                                <User size={13} className="text-slate-400" />
                              ) : (
                                <Cpu size={13} className="text-accent-400" />
                              )}
                            </div>

                            <div className="flex-1 min-w-0 space-y-1.5">
                              {/* Metadata Info Row */}
                              <div className="flex items-center gap-2 text-[10px]">
                                <span className="font-semibold text-white">
                                  {isUser ? 'You' : 'Assistant'}
                                </span>
                                <span className="text-slate-500 font-mono">
                                  {new Date(m.createdAt).toLocaleTimeString()}
                                </span>
                                
                                {/* Telemetry tags */}
                                {!isUser && metrics && (
                                  <>
                                    <span className="text-slate-600 font-mono">•</span>
                                    <span className={cn(
                                      'font-mono uppercase',
                                      metrics.requestStatus === 'success' && 'text-emerald-400',
                                      metrics.requestStatus === 'cancelled' && 'text-amber-400',
                                      metrics.requestStatus === 'error' && 'text-rose-400',
                                    )}>
                                      {metrics.requestStatus}
                                    </span>
                                    {metrics.latencyMs && (
                                      <span className="text-accent-400 font-mono">
                                        {(metrics.latencyMs / 1000).toFixed(2)}s Latency
                                      </span>
                                    )}
                                    {metrics.totalTokens && (
                                      <span className="text-fuchsia-400 font-mono">
                                        {metrics.totalTokens} Tokens
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>

                              <div className="space-y-2">
                                <div className="p-4 rounded-xl border border-white/[0.05] bg-space-900/60 text-xs leading-relaxed text-slate-300 whitespace-pre-wrap select-text">
                                  {m.content}
                                </div>
                                {m.isCancelled && (
                                  <span className="inline-flex items-center rounded border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-400">
                                    Stream cancelled
                                  </span>
                                )}
                              </div>

                              {/* Nested Detailed Telemetry Panel */}
                              {!isUser && metrics && (
                                <div className="p-3 rounded-lg border border-white/[0.05] bg-space-850 flex flex-wrap gap-x-6 gap-y-2 text-[10px] font-mono text-slate-400">
                                  <div>
                                    <span className="text-slate-500">Tokens Rate:</span>{' '}
                                    <span className="text-accent-400 font-semibold">{metrics.tokensPerSecond ? Math.round(metrics.tokensPerSecond) : 0} tok/s</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500">Prompt Tokens:</span>{' '}
                                    <span className="text-white font-semibold">{metrics.promptTokens}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500">Completion Tokens:</span>{' '}
                                    <span className="text-white font-semibold">{metrics.completionTokens}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500">Payload ID:</span>{' '}
                                    <span className="text-slate-500">{metrics.id.slice(0, 8)}…</span>
                                  </div>
                                  {metrics.errorMessage && (
                                    <div className="w-full mt-1.5 flex items-start gap-1 p-2 rounded bg-rose-500/5 border border-rose-500/10 text-rose-400">
                                      <AlertTriangle size={11} className="flex-shrink-0 mt-0.5" />
                                      <span>{metrics.errorMessage}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : inspectorTab === 'redacted' ? (
                    <div className="space-y-6">
                      <p className="text-xs text-slate-500">
                        Redacted storage from <span className="font-mono text-accent-400">content_redacted</span> and
                        inference previews. Raw text stays in Messages.
                      </p>
                      {selectedConversation.messages.map((m) => (
                        <div key={m.id} className="rounded-xl border border-white/[0.05] bg-space-900/60 p-4 space-y-3">
                          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase text-slate-400">
                            <span>{m.role}</span>
                            <span className="text-slate-600">seq {m.sequenceNumber}</span>
                          </div>
                          <div>
                            <p className="mb-1 text-[10px] font-mono text-slate-500">contentRedacted</p>
                            <p className="text-xs text-emerald-300/90 whitespace-pre-wrap font-mono">
                              {m.contentRedacted || '(empty)'}
                            </p>
                          </div>
                          {m.inferenceLog && (
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div>
                                <p className="mb-1 text-[10px] font-mono text-slate-500">requestPreview</p>
                                <p className="text-xs text-slate-300 whitespace-pre-wrap font-mono">
                                  {m.inferenceLog.requestPreview || '—'}
                                </p>
                              </div>
                              <div>
                                <p className="mb-1 text-[10px] font-mono text-slate-500">responsePreview</p>
                                <p className="text-xs text-slate-300 whitespace-pre-wrap font-mono">
                                  {m.inferenceLog.responsePreview || '—'}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-white/[0.05] bg-space-900/60 p-4 overflow-x-auto relative">
                      <div className="absolute top-3 right-3 text-[10px] text-slate-600 font-mono flex items-center gap-1.5 bg-space-950 px-2 py-0.5 rounded border border-white/[0.05] select-none">
                        <Terminal size={10} /> observability-json
                      </div>
                      <pre className="text-[11px] font-mono text-accent-400 leading-relaxed select-text">
                        {JSON.stringify(selectedConversation, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            ) : null
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
              <Database size={40} className="text-slate-600 mb-3 animate-pulse" />
              <h3 className="text-sm font-semibold text-white font-display">Select a trace</h3>
              <p className="text-xs text-slate-500 mt-1">
                Pick one from the list to view messages and stats.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
