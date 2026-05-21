import { useState, useRef, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Send, Square, Sparkles, ChevronDown, Plus } from 'lucide-react';
import type { RootState } from '../../store';
import {
  setConversationId,
  addMessage,
  appendToLastMessage,
  finishStreaming,
  setIsStreaming,
  setProvider,
  setModel,
  clearChat,
} from './chatSlice';
import type { Message } from './chatSlice';
import { useGetProvidersQuery } from './chatApi';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export default function ChatPage() {
  const dispatch = useDispatch();
  const {
    currentConversationId,
    messages,
    isStreaming,
    selectedProvider,
    selectedModel,
  } = useSelector((state: RootState) => state.chat);

  const { data: providers } = useGetProvidersQuery();
  const [input, setInput] = useState('');
  const [showProviderDropdown, setShowProviderDropdown] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = useCallback(async () => {
    if (!input.trim() || isStreaming) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input.trim(),
    };

    dispatch(addMessage(userMessage));
    setInput('');
    dispatch(setIsStreaming(true));

    // Add placeholder assistant message
    const assistantId = crypto.randomUUID();
    dispatch(addMessage({
      id: assistantId,
      role: 'assistant',
      content: '',
      isStreaming: true,
    }));

    // SSE streaming request
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch(`${API_BASE}/chat/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: currentConversationId || undefined,
          message: userMessage.content,
          provider: selectedProvider,
          model: selectedModel || undefined,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error('No response body');

      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.type === 'meta') {
                dispatch(setConversationId(data.conversationId));
              } else if (data.type === 'token') {
                dispatch(appendToLastMessage(data.content));
              } else if (data.type === 'done') {
                dispatch(finishStreaming());
              } else if (data.type === 'error') {
                dispatch(appendToLastMessage(`\n\n⚠️ Error: ${data.error}`));
                dispatch(finishStreaming());
              }
            } catch {
              // Skip malformed JSON
            }
          }
        }
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        dispatch(appendToLastMessage(`\n\n⚠️ Error: ${err.message}`));
      }
    } finally {
      dispatch(finishStreaming());
      abortRef.current = null;
    }
  }, [input, isStreaming, currentConversationId, selectedProvider, selectedModel, dispatch]);

  const handleCancel = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      dispatch(finishStreaming());
    }
  };

  const handleNewChat = () => {
    if (abortRef.current) abortRef.current.abort();
    dispatch(clearChat());
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const availableProviders = providers?.available || [];
  const allProviders = providers?.all || [];
  const models = providers?.models || {};

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b"
        style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-primary)' }}>
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
            {currentConversationId ? 'Conversation' : 'New Chat'}
          </h2>
          {currentConversationId && (
            <span className="text-xs px-2 py-1 rounded-full"
              style={{ background: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}>
              {currentConversationId.slice(0, 8)}...
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Provider Selector */}
          <div className="relative">
            <button
              onClick={() => setShowProviderDropdown(!showProviderDropdown)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors"
              style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)', border: '1px solid var(--border-primary)' }}>
              <Sparkles size={14} style={{ color: 'var(--accent)' }} />
              {selectedProvider}
              <ChevronDown size={14} />
            </button>

            {showProviderDropdown && (
              <div className="absolute right-0 mt-2 w-56 rounded-lg shadow-xl z-50 overflow-hidden"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)' }}>
                {allProviders.map((p: string) => {
                  const isAvailable = availableProviders.includes(p);
                  return (
                    <button
                      key={p}
                      disabled={!isAvailable}
                      onClick={() => {
                        dispatch(setProvider(p));
                        setShowProviderDropdown(false);
                      }}
                      className="w-full text-left px-4 py-3 text-sm flex items-center justify-between transition-colors"
                      style={{
                        color: isAvailable ? 'var(--text-primary)' : 'var(--text-muted)',
                        opacity: isAvailable ? 1 : 0.5,
                        background: selectedProvider === p ? 'var(--bg-hover)' : 'transparent',
                      }}
                      onMouseEnter={(e) => isAvailable && (e.currentTarget.style.background = 'var(--bg-hover)')}
                      onMouseLeave={(e) => isAvailable && selectedProvider !== p && (e.currentTarget.style.background = 'transparent')}
                    >
                      <span className="capitalize">{p}</span>
                      {!isAvailable && (
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>No API key</span>
                      )}
                      {selectedProvider === p && (
                        <span className="text-xs" style={{ color: 'var(--accent)' }}>✓</span>
                      )}
                    </button>
                  );
                })}

                {/* Model submenu */}
                {models[selectedProvider] && (
                  <div className="border-t" style={{ borderColor: 'var(--border-primary)' }}>
                    <p className="px-4 py-2 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Models</p>
                    {models[selectedProvider]?.map((m: string) => (
                      <button
                        key={m}
                        onClick={() => {
                          dispatch(setModel(m));
                          setShowProviderDropdown(false);
                        }}
                        className="w-full text-left px-4 py-2 text-xs transition-colors"
                        style={{
                          color: selectedModel === m ? 'var(--accent)' : 'var(--text-secondary)',
                          background: selectedModel === m ? 'var(--bg-hover)' : 'transparent',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-hover)')}
                        onMouseLeave={(e) => selectedModel !== m && (e.currentTarget.style.background = 'transparent')}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            onClick={handleNewChat}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors"
            style={{ background: 'var(--accent)', color: '#fff' }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--olive-600)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--accent)')}>
            <Plus size={14} /> New
          </button>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full animate-fade-in">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: 'linear-gradient(135deg, var(--olive-700), var(--olive-500))' }}>
              <Sparkles size={28} color="#fff" />
            </div>
            <h3 className="text-xl font-semibold mb-2 gradient-text">Start a conversation</h3>
            <p className="text-sm text-center max-w-md" style={{ color: 'var(--text-muted)' }}>
              Ask anything. Your messages are logged with latency, token usage, and metadata for observability.
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
            <div
              className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user' ? 'rounded-br-md' : 'rounded-bl-md'
              }`}
              style={{
                background: msg.role === 'user'
                  ? 'linear-gradient(135deg, var(--olive-700), var(--olive-600))'
                  : 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: msg.role === 'assistant' ? '1px solid var(--border-primary)' : 'none',
              }}
            >
              <div className="whitespace-pre-wrap">{msg.content}</div>
              {msg.isStreaming && (
                <span className="inline-block w-2 h-4 ml-1 rounded-sm" 
                  style={{ background: 'var(--accent)', animation: 'pulse-dot 1s infinite' }} />
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="px-6 py-4 border-t" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-primary)' }}>
        <div className="flex items-end gap-3 max-w-4xl mx-auto">
          <div className="flex-1 relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              rows={1}
              className="w-full resize-none rounded-xl px-4 py-3 text-sm outline-none transition-all focus:ring-2 focus:ring-[var(--accent)]"
              style={{
                background: 'var(--bg-tertiary)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-primary)',
              }}
              onInput={(e) => {
                const target = e.target as HTMLTextAreaElement;
                target.style.height = 'auto';
                target.style.height = Math.min(target.scrollHeight, 120) + 'px';
              }}
            />
          </div>

          {isStreaming ? (
            <button
              onClick={handleCancel}
              className="flex items-center justify-center w-10 h-10 rounded-xl transition-colors"
              style={{ background: 'var(--error)', color: '#fff' }}
              title="Cancel generation"
            >
              <Square size={16} />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!input.trim()}
              className="flex items-center justify-center w-10 h-10 rounded-xl transition-all"
              style={{
                background: input.trim() ? 'var(--accent)' : 'var(--bg-tertiary)',
                color: input.trim() ? '#fff' : 'var(--text-muted)',
                cursor: input.trim() ? 'pointer' : 'not-allowed',
              }}
            >
              <Send size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
