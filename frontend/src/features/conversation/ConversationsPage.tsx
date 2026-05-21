import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  MessageSquare,
  Play,
  XCircle,
  Trash2,
  Clock,
  Filter,
} from 'lucide-react';
import {
  useListConversationsQuery,
  useCancelConversationMutation,
  useResumeConversationMutation,
  useDeleteConversationMutation,
  useGetConversationQuery,
} from '../chat/chatApi';
import { setConversationId, setMessages, setProvider } from '../chat/chatSlice';

export default function ConversationsPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data, isLoading } = useListConversationsQuery({ status: statusFilter });
  const { data: selectedConversation } = useGetConversationQuery(selectedId!, { skip: !selectedId });
  const [cancelConversation] = useCancelConversationMutation();
  const [resumeConversation] = useResumeConversationMutation();
  const [deleteConversation] = useDeleteConversationMutation();

  const conversations = data?.conversations || [];

  const handleResume = async (id: string, provider: string) => {
    await resumeConversation(id);
    // Load conversation into chat
    if (selectedConversation) {
      dispatch(setConversationId(id));
      dispatch(setProvider(provider));
      dispatch(setMessages(
        selectedConversation.messages.map((m) => ({
          id: m.id,
          role: m.role as 'user' | 'assistant',
          content: m.content,
        }))
      ));
    }
    navigate('/chat');
  };

  const statusColors: Record<string, string> = {
    active: 'var(--success)',
    cancelled: 'var(--error)',
    completed: 'var(--text-muted)',
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <header className="px-6 py-4 border-b flex items-center justify-between"
        style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-primary)' }}>
        <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
          Conversations
        </h2>

        {/* Filter */}
        <div className="flex items-center gap-2">
          <Filter size={14} style={{ color: 'var(--text-muted)' }} />
          {['all', 'active', 'cancelled', 'completed'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors"
              style={{
                background: statusFilter === s ? 'var(--bg-hover)' : 'transparent',
                color: statusFilter === s ? 'var(--accent)' : 'var(--text-muted)',
                border: statusFilter === s ? '1px solid var(--border-primary)' : '1px solid transparent',
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </header>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-6">
        {isLoading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 rounded-xl shimmer" />
            ))}
          </div>
        )}

        {!isLoading && conversations.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full animate-fade-in">
            <MessageSquare size={48} style={{ color: 'var(--text-muted)' }} className="mb-4" />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No conversations yet</p>
          </div>
        )}

        <div className="space-y-3 max-w-4xl">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              className="glass-card p-4 cursor-pointer transition-all duration-200 hover:scale-[1.01] animate-fade-in"
              style={{ borderColor: selectedId === conv.id ? 'var(--accent)' : undefined }}
              onClick={() => setSelectedId(selectedId === conv.id ? null : conv.id)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                      {conv.title || 'Untitled conversation'}
                    </h3>
                    <span
                      className="px-2 py-0.5 rounded-full text-xs font-medium capitalize"
                      style={{
                        background: `${statusColors[conv.status]}20`,
                        color: statusColors[conv.status],
                      }}
                    >
                      {conv.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                    <span className="capitalize">{conv.provider}</span>
                    <span>•</span>
                    <span>{conv.model}</span>
                    <span>•</span>
                    <span>{conv.messageCount} messages</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock size={10} />
                      {new Date(conv.updatedAt).toLocaleDateString()}
                    </span>
                  </div>

                  {conv.lastMessage && (
                    <p className="mt-2 text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                      {conv.lastMessage.role === 'assistant' ? '🤖 ' : '👤 '}
                      {conv.lastMessage.content.substring(0, 100)}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 ml-3" onClick={(e) => e.stopPropagation()}>
                  {conv.status === 'active' && (
                    <button
                      onClick={() => cancelConversation(conv.id)}
                      className="p-2 rounded-lg transition-colors"
                      style={{ color: 'var(--text-muted)' }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--error)')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                      title="Cancel conversation"
                    >
                      <XCircle size={16} />
                    </button>
                  )}
                  {(conv.status === 'cancelled' || conv.status === 'active') && (
                    <button
                      onClick={() => handleResume(conv.id, conv.provider)}
                      className="p-2 rounded-lg transition-colors"
                      style={{ color: 'var(--text-muted)' }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--success)')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                      title="Resume conversation"
                    >
                      <Play size={16} />
                    </button>
                  )}
                  <button
                    onClick={() => deleteConversation(conv.id)}
                    className="p-2 rounded-lg transition-colors"
                    style={{ color: 'var(--text-muted)' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--error)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                    title="Delete conversation"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        {data?.pagination && data.pagination.totalPages > 1 && (
          <div className="flex justify-center mt-6 gap-2">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.total} total)
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
