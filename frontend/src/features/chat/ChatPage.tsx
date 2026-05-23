import { useState, useRef, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Send, Square, Sparkles, Plus, Cpu, Clock, Zap, User } from 'lucide-react';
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
import PageShell from '../../common/components/PageShell';
import ModelSelector from '../../common/components/ModelSelector';
import { theme } from '../../theme/theme';
import { cn } from '../../theme/cn';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const STARTER_PROMPTS = [
  { title: 'Code & latency', prompt: 'Write a high-performance HTTP server in Go with request tracing and structured logging.' },
  { title: 'PII check', prompt: 'Hello, please review this user contact details. Email is john.doe@example.com and phone number is +1-555-0199.' },
  { title: 'Short answer', prompt: 'Explain quantum computing, cryptography, and neural networks in 3 bullet points.' },
  { title: 'Compare models', prompt: 'Compare Gemini, GPT, and Claude for software engineering.' },
];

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
  const bodyScrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [selectorKey, setSelectorKey] = useState(0);

  const [streamStats, setStreamStats] = useState({
    startTime: null as number | null,
    tokensCount: 0,
    latency: 0,
    tps: 0,
  });

  const statsIntervalRef = useRef<number | null>(null);
  const isEmpty = messages.length === 0;

  useEffect(() => {
    if (isEmpty) return;
    const scroller = bodyScrollRef.current;
    if (!scroller) return;
    requestAnimationFrame(() => {
      scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' });
    });
  }, [messages, isEmpty]);

  useEffect(() => {
    if (isStreaming && streamStats.startTime) {
      statsIntervalRef.current = window.setInterval(() => {
        setStreamStats((prev) => {
          if (!prev.startTime) return prev;
          const elapsed = (Date.now() - prev.startTime) / 1000;
          return {
            ...prev,
            latency: elapsed,
            tps: prev.tokensCount > 0 ? Math.round(prev.tokensCount / elapsed) : 0,
          };
        });
      }, 100);
    } else if (statsIntervalRef.current) {
      clearInterval(statsIntervalRef.current);
    }
    return () => {
      if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);
    };
  }, [isStreaming, streamStats.startTime]);

  const handleSend = useCallback(async (textToSend?: string) => {
    const activeText = (textToSend || input).trim();
    if (!activeText || isStreaming) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: activeText,
    };

    dispatch(addMessage(userMessage));
    if (!textToSend) setInput('');
    dispatch(setIsStreaming(true));

    const now = Date.now();
    setStreamStats({ startTime: now, tokensCount: 0, latency: 0, tps: 0 });

    dispatch(addMessage({
      id: crypto.randomUUID(),
      role: 'assistant',
      content: '',
      isStreaming: true,
    }));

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

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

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
                setStreamStats((prev) => {
                  const elapsed = prev.startTime ? (Date.now() - prev.startTime) / 1000 : 0;
                  const count = prev.tokensCount + 1;
                  return {
                    ...prev,
                    tokensCount: count,
                    latency: elapsed,
                    tps: elapsed > 0 ? Math.round(count / elapsed) : 0,
                  };
                });
                dispatch(appendToLastMessage(data.content));
              } else if (data.type === 'done') {
                dispatch(finishStreaming());
              } else if (data.type === 'error') {
                dispatch(appendToLastMessage(`\n\n⚠️ ${data.error}`));
                dispatch(finishStreaming());
              }
            } catch {
              /* skip */
            }
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== 'AbortError') {
        dispatch(appendToLastMessage(`\n\n⚠️ ${err.message}`));
      }
    } finally {
      dispatch(finishStreaming());
      abortRef.current = null;
    }
  }, [input, isStreaming, currentConversationId, selectedProvider, selectedModel, dispatch]);

  const handleCancel = () => {
    abortRef.current?.abort();
    dispatch(finishStreaming());
  };

  const handleNewChat = () => {
    abortRef.current?.abort();
    dispatch(clearChat());
    setSelectorKey((k) => k + 1);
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
  const header = (
    <header className={theme.page.header}>
      <h2 className={theme.page.headerTitle}>
        {currentConversationId ? 'Conversation' : 'New chat'}
      </h2>

      <div className={theme.page.headerActions}>
        <ModelSelector
          key={selectorKey}
          providers={allProviders}
          availableProviders={availableProviders}
          models={models}
          selectedProvider={selectedProvider}
          selectedModel={selectedModel}
          onProviderChange={(p) => dispatch(setProvider(p))}
          onModelChange={(m) => dispatch(setModel(m))}
        />

        <button type="button" onClick={handleNewChat} className={theme.button.primary}>
          <Plus className="size-4 shrink-0" />
          <span className="hidden sm:inline">New Chat</span>
        </button>
      </div>
    </header>
  );

  const footer = (
    <footer className={theme.page.footer}>
      <div className={theme.page.footerInner}>
        <div className={theme.input.shell}>
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message…"
            rows={1}
            className={theme.input.textarea}
            onInput={(e) => {
              const t = e.target as HTMLTextAreaElement;
              t.style.height = 'auto';
              t.style.height = `${Math.min(t.scrollHeight, 128)}px`;
            }}
          />
          <span className={theme.input.hint}>Enter</span>
        </div>

        {isStreaming ? (
          <button type="button" onClick={handleCancel} className={theme.button.stop} title="Stop">
            <Square className="size-4 fill-current" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!input.trim()}
            className={input.trim() ? theme.button.send : theme.button.sendDisabled}
          >
            <Send className="size-4" />
          </button>
        )}
      </div>
    </footer>
  );

  return (
    <PageShell header={header} footer={footer} bodyScrollRef={bodyScrollRef}>
      {isEmpty ? (
        <div className={theme.page.bodyEmptyCenter}>
          <div className={theme.chat.emptyWrap}>
            <div className={theme.chat.emptyIcon}>
              <Sparkles className="size-7 text-accent-400" />
            </div>
            <h3 className={theme.chat.emptyTitle}>How can I help?</h3>
            <p className={theme.chat.emptySubtitle}>
              Send a message. Metrics show below each reply.
            </p>
            <div className={theme.chat.emptyChips}>
              {STARTER_PROMPTS.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => {
                    setInput(item.prompt);
                    textareaRef.current?.focus();
                  }}
                  className={theme.chat.chip}
                >
                  {item.title}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className={cn(theme.page.messageList, 'py-2')}>
          {messages.map((msg) => {
            const log = msg.inferenceLog;

            if (msg.role === 'user') {
              return (
                <div key={msg.id} className={theme.chat.msgRowUser}>
                  <div className={theme.chat.msgBubbleUser}>{msg.content}</div>
                  <div className={theme.chat.avatarUser}>
                    <User className="size-4 text-slate-400" />
                  </div>
                </div>
              );
            }

            return (
              <div key={msg.id} className={theme.chat.msgRowAssistant}>
                <div className={theme.chat.avatarAssistant}>
                  <Cpu className={cn('size-4 text-accent-400', msg.isStreaming && 'animate-pulse')} />
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className={theme.chat.msgBubbleAssistant}>
                    <div
                      className={cn(
                        msg.isStreaming && !msg.content && 'typing-cursor',
                      )}
                    >
                      {msg.content || (msg.isStreaming ? '' : '…')}
                    </div>
                  </div>
                  <div className={theme.chat.metricsRow}>
                    <span className={theme.badge.provider}>
                      {selectedProvider} · {selectedModel || 'default'}
                    </span>
                    {msg.isStreaming && streamStats.startTime ? (
                      <>
                        <span className={theme.badge.metric}>
                          <Clock className="size-3" />
                          {streamStats.latency.toFixed(1)}s
                        </span>
                        {streamStats.tps > 0 && (
                          <span className={theme.badge.metricFuchsia}>
                            <Zap className="size-3" />
                            {streamStats.tps} tok/s
                          </span>
                        )}
                        <span className="text-[10px] font-medium text-accent-400">Streaming…</span>
                      </>
                    ) : log ? (
                      <>
                        {log.latencyMs != null && (
                          <span className={theme.badge.metric}>
                            <Clock className="size-3" />
                            {(log.latencyMs / 1000).toFixed(2)}s
                          </span>
                        )}
                        {log.tokensPerSecond != null && (
                          <span className={theme.badge.metricFuchsia}>
                            <Zap className="size-3" />
                            {Math.round(log.tokensPerSecond)} tok/s
                          </span>
                        )}
                        <span className="text-[10px] font-medium text-emerald-400">Logged</span>
                      </>
                    ) : (
                      <span className="text-[10px] text-slate-500">Saved</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
