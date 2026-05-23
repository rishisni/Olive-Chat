import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';
import { theme, providerDotClass } from '../../theme/theme';
import { cn } from '../../theme/cn';

type ModelSelectorProps = {
  providers: string[];
  availableProviders: string[];
  models: Record<string, string[]>;
  selectedProvider: string;
  selectedModel: string;
  onProviderChange: (provider: string) => void;
  onModelChange: (model: string) => void;
};

export default function ModelSelector({
  providers,
  availableProviders,
  models,
  selectedProvider,
  selectedModel,
  onProviderChange,
  onModelChange,
}: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelPos, setPanelPos] = useState({ top: 0, left: 0, width: 280 });

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 16);
    const sidebarWidth = window.innerWidth >= 1024 ? 288 : 256;
    let left = rect.left;
    left = Math.max(sidebarWidth + 8, Math.min(left, window.innerWidth - width - 8));
    setPanelPos({
      top: rect.bottom + 8,
      left,
      width,
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const onResize = () => updatePosition();
    const onScroll = () => updatePosition();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  const modelLabel = selectedModel
    ? `${selectedProvider} · ${selectedModel}`
    : `${selectedProvider} · default`;

  const providerModels = models[selectedProvider] ?? [];

  const dropdown = open
    ? createPortal(
        <div
          ref={panelRef}
          role="listbox"
          className={cn(theme.dropdown.panelFixed, 'animate-fade-in')}
          style={{
            top: panelPos.top,
            left: panelPos.left,
            width: panelPos.width,
          }}
        >
            <p className={theme.dropdown.panelTitle}>Provider</p>
            <div className="max-h-40 overflow-y-auto p-1">
              {providers.map((p) => {
                const ok = availableProviders.includes(p);
                const isSelected = selectedProvider === p;
                return (
                  <button
                    key={p}
                    type="button"
                    disabled={!ok}
                    onClick={() => {
                      onProviderChange(p);
                    }}
                    className={cn(
                      theme.dropdown.item,
                      ok ? theme.dropdown.itemEnabled : theme.dropdown.itemDisabled,
                      isSelected && 'bg-accent-500/10 text-accent-400',
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className={providerDotClass(p)} />
                      <span className="truncate capitalize">{p}</span>
                    </span>
                    <span className={ok ? theme.badge.ok : theme.badge.noKey}>
                      {ok ? 'OK' : 'No key'}
                    </span>
                  </button>
                );
              })}
            </div>

            {providerModels.length > 0 && (
              <>
                <p className={cn(theme.dropdown.panelTitle, 'border-t border-white/5')}>
                  Model
                </p>
                <div className="max-h-48 overflow-y-auto p-1">
                  {providerModels.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        onModelChange(m);
                        setOpen(false);
                      }}
                      className={cn(
                        theme.dropdown.modelItem,
                        selectedModel === m
                          ? theme.dropdown.subItemActive
                          : theme.dropdown.subItemIdle,
                      )}
                    >
                      <span className="truncate">{m}</span>
                      {selectedModel === m && (
                        <span className="text-[10px] font-bold text-accent-400">✓</span>
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
        </div>,
        document.body,
      )
    : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(theme.button.ghost, 'max-w-[min(100%,14rem)] sm:max-w-xs')}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className={providerDotClass(selectedProvider)} />
        <span className="min-w-0 truncate capitalize">{modelLabel}</span>
        <ChevronDown
          className={cn('size-3.5 shrink-0 opacity-60 transition-transform', open && 'rotate-180')}
        />
      </button>
      {dropdown}
    </>
  );
}
