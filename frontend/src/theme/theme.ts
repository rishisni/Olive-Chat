/**
 * Ollive Design System — single source of truth.
 * Import `theme` in components; import `tailwindExtend` in tailwind.config.ts.
 */

/* ─────────────────────────────────────────────────────────────────────────────
 * RAW TOKENS (hex / px) — use for charts, inline styles, tailwind config
 * ───────────────────────────────────────────────────────────────────────────── */
export const colors = {
  background: {
    app: '#030014',
    sidebar: '#09090b',
    main: '#020204',
    elevated: '#07070b',
    card: '#0c0c12',
    input: '#11111a',
    activeNav: '#1e1b4b',
  },
  accent: {
    400: '#a78bfa',
    500: '#8b5cf6',
    600: '#7c3aed',
    700: '#6d28d9',
  },
  fuchsia: {
    400: '#e879f9',
    500: '#d946ef',
    600: '#c026d3',
  },
  status: {
    success: '#10b981',
    successMuted: 'rgba(16, 185, 129, 0.1)',
    error: '#f43f5e',
    warning: '#f59e0b',
  },
  text: {
    primary: '#f8fafc',
    secondary: '#94a3b8',
    muted: '#64748b',
    dimmed: '#475569',
  },
  border: {
    default: 'rgba(255, 255, 255, 0.05)',
    subtle: 'rgba(255, 255, 255, 0.08)',
    accent: 'rgba(139, 92, 246, 0.25)',
  },
  provider: {
    gemini: '#3b82f6',
    openai: '#a78bfa',
    anthropic: '#f97316',
  },
} as const;

export const spacing = {
  sidebarWidth: '16rem', // 256px / w-64
  sidebarWidthLg: '18rem', // 288px / w-72
  headerHeight: '4rem', // 64px
  headerHeightSm: '3.5rem', // 56px
  contentMaxWidth: '56rem', // max-w-4xl
  pagePaddingX: '1.5rem',
  pagePaddingXMd: '2rem',
} as const;

export const fontFamily = {
  sans: ['Inter', 'Plus Jakarta Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
  display: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
  mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
} as const;

export const shadows = {
  glowViolet: '0 0 25px -5px rgba(139, 92, 246, 0.4)',
  glowFuchsia: '0 0 25px -5px rgba(217, 70, 239, 0.4)',
  glowEmerald: '0 0 25px -5px rgba(16, 185, 129, 0.4)',
  card: '0 8px 32px 0 rgba(0, 0, 0, 0.4)',
} as const;

export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
} as const;

/* Tailwind theme.extend — keep in sync with tokens above */
export const tailwindExtend = {
  fontFamily: {
    sans: fontFamily.sans,
    display: fontFamily.display,
    mono: fontFamily.mono,
  },
  colors: {
    space: {
      950: colors.background.main,
      900: colors.background.elevated,
      850: colors.background.card,
      800: colors.background.input,
      700: '#1b1b2a',
    },
    accent: {
      400: colors.accent[400],
      500: colors.accent[500],
      600: colors.accent[600],
      700: colors.accent[700],
    },
  },
  boxShadow: {
    'glow-violet': shadows.glowViolet,
    'glow-fuchsia': shadows.glowFuchsia,
    'glow-emerald': shadows.glowEmerald,
  },
  animation: {
    'fade-in': 'fadeIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
    'spin-slow': 'spin 12s linear infinite',
  },
  keyframes: {
    fadeIn: {
      from: { opacity: '0', transform: 'translateY(8px)' },
      to: { opacity: '1', transform: 'translateY(0)' },
    },
  },
} as const;

/* ─────────────────────────────────────────────────────────────────────────────
 * TAILWIND CLASS TOKENS — use in JSX via theme.layout.*, theme.chat.*, etc.
 * ───────────────────────────────────────────────────────────────────────────── */
export const theme = {
  /** App shell */
  shell: {
    root:
      'grid h-dvh w-full grid-cols-[16rem_minmax(0,1fr)] overflow-hidden bg-space-950 text-slate-100 lg:grid-cols-[18rem_minmax(0,1fr)]',
    mainColumn: 'relative flex min-h-0 min-w-0 flex-col overflow-hidden',
    mainGlow:
      'pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_40%,rgba(139,92,246,0.12),transparent_70%)]',
  },

  /** Sidebar — first grid column; never scrolls with main content */
  sidebar: {
    aside:
      'relative z-50 flex h-full min-h-0 flex-col justify-between border-r border-white/10 bg-space-900 shadow-2xl',
    middle: 'flex min-h-0 flex-1 flex-col overflow-hidden',
    accentLine: 'absolute top-0 right-0 h-32 w-px bg-gradient-to-b from-accent-500/30 to-transparent',
    brand: 'flex items-center gap-3 border-b border-white/5 p-4 sm:p-6',
    logoWrap:
      'group relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-tr from-accent-600 to-fuchsia-500 p-px shadow-lg shadow-accent-600/20',
    logoInner: 'relative z-10 flex size-full items-center justify-center rounded-[11px] bg-space-950',
    brandTitle: 'text-base font-extrabold leading-none tracking-tight text-white',
    brandBadge:
      'rounded border border-accent-500/25 bg-accent-500/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-accent-400',
    brandSubtitle: 'mt-1 text-[10px] font-medium tracking-wide text-slate-400',
    nav: 'min-h-0 flex-1 space-y-1 overflow-y-auto p-3 sm:p-4',
    navLabel: 'mb-2.5 px-3 text-[9px] font-bold uppercase tracking-widest text-slate-500',
    footer: 'shrink-0 border-t border-white/5 bg-space-950/45 p-3 sm:p-4',
    statusCard: 'flex items-center justify-between rounded-xl border border-white/[0.04] bg-space-850 p-3',
    statusOnline:
      'rounded border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest text-emerald-400',
  },

  /** Nav links (pair with NavLink isActive) */
  nav: {
    active:
      'flex w-full items-center justify-between rounded-xl border-l-2 border-accent-500 bg-accent-600/10 px-3.5 py-2.5 text-xs font-semibold text-accent-400 shadow-[inset_0_1px_1px_rgba(255,255,255,0.02)] transition-all duration-300',
    inactive:
      'flex w-full items-center justify-between rounded-xl border-l-2 border-transparent px-3.5 py-2.5 text-xs font-semibold text-slate-400 transition-all duration-300 hover:bg-white/5 hover:text-white',
    iconRow: 'flex min-w-0 items-center gap-3',
    activeDot: 'size-1.5 shrink-0 animate-pulse rounded-full bg-accent-400 shadow-glow-violet',
  },

  /** Main content column */
  main: 'relative z-10 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden',

  /** Standard page chrome (chat, dashboard, history) */
  page: {
    shell: 'flex h-full min-h-0 w-full flex-col overflow-hidden',
    header:
      'relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-3 overflow-visible border-b border-white/5 bg-space-900/40 px-4 py-3 backdrop-blur-md sm:h-16 sm:flex-nowrap sm:px-6 md:px-8',
    headerTitle: 'text-sm font-semibold text-white',
    headerActions: 'flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto',
    /** Fills space between header & footer; centers children when empty */
    body: 'flex min-h-0 flex-1 flex-col overflow-hidden',
    bodyScroll:
      'flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-6 md:px-8',
    bodyScrollInner: 'mx-auto flex w-full max-w-4xl flex-col',
    bodyEmptyCenter: 'flex min-h-[50vh] flex-col items-center justify-center py-12 sm:min-h-[60vh]',
    content: 'mx-auto w-full max-w-4xl',
    messageList: 'mx-auto flex w-full max-w-4xl flex-col gap-4 sm:gap-6',
    footer:
      'relative z-20 shrink-0 border-t border-white/5 bg-space-900/50 p-4 backdrop-blur-md md:p-6',
    footerInner: 'mx-auto flex w-full max-w-4xl items-end gap-2 sm:gap-3',
  },

  /** Chat-specific */
  chat: {
    emptyWrap: 'flex w-full max-w-lg flex-col items-center text-center animate-fade-in',
    emptyIcon:
      'mb-5 flex size-14 items-center justify-center rounded-2xl border border-accent-500/30 bg-gradient-to-br from-accent-600/30 to-fuchsia-600/20 shadow-glow-violet',
    emptyTitle: 'font-display text-xl font-bold tracking-tight text-white sm:text-2xl',
    emptySubtitle: 'mt-2 max-w-sm text-sm leading-relaxed text-slate-400',
    emptyChips: 'mt-8 flex flex-wrap items-center justify-center gap-2',
    chip:
      'cursor-pointer rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-400 transition-all hover:border-accent-500/40 hover:text-accent-400 sm:px-4',
    msgRowUser: 'flex w-full items-start justify-end gap-2 sm:gap-3 animate-fade-in',
    msgRowAssistant: 'flex w-full items-start gap-2 sm:gap-3 animate-fade-in',
    msgBubbleUser: 'msg-user max-w-[min(100%,32rem)] whitespace-pre-wrap select-text',
    msgBubbleAssistant: 'msg-assistant whitespace-pre-wrap select-text',
    avatarUser:
      'flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/5 bg-space-850 shadow-inner',
    avatarAssistant:
      'flex size-8 shrink-0 items-center justify-center rounded-lg border border-accent-500/20 bg-accent-500/10 shadow-md',
    metricsRow: 'flex flex-wrap items-center gap-2',
  },

  /** Buttons & inputs */
  button: {
    primary: 'btn-primary shrink-0',
    primaryCompact: 'btn-primary shrink-0 !px-3 !py-1.5',
    send: 'btn-icon-send shrink-0',
    sendDisabled:
      'flex size-11 shrink-0 cursor-not-allowed items-center justify-center rounded-xl border border-white/5 bg-space-850 text-slate-600 sm:size-12',
    stop:
      'flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-400 transition-all active:scale-95 hover:bg-rose-500/20 sm:size-12',
    ghost:
      'flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/5 bg-space-900 px-3 py-2 text-xs font-semibold text-slate-300 shadow-md transition-all hover:border-accent-500/35 hover:bg-space-850 hover:text-white sm:px-4',
    filter:
      'rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition-all cursor-pointer sm:px-3',
    filterActive: 'bg-space-800 text-white shadow-sm',
    filterInactive: 'text-slate-500 hover:text-slate-300',
  },

  input: {
    shell: 'input-shell min-w-0 flex-1',
    textarea:
      'max-h-32 min-h-[44px] w-full min-w-0 resize-none scroll-none border-none bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500 sm:min-h-[48px] sm:py-3.5',
    hint: 'mr-2 shrink-0 rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-400 select-none sm:mr-3',
  },

  badge: {
    pill: 'badge-pill',
    provider: 'badge-pill border-accent-500/20 bg-accent-500/10 text-accent-400',
    metric: 'badge-pill normal-case border-white/[0.08] bg-white/[0.04] text-slate-400',
    metricFuchsia: 'badge-pill normal-case border-white/[0.08] bg-white/[0.04] text-fuchsia-400',
    ok: 'rounded border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-400',
    noKey: 'rounded border border-rose-500/20 bg-rose-500/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-rose-400',
  },

  dropdown: {
    panelFixed:
      'fixed z-[210] overflow-hidden rounded-xl border border-white/10 bg-space-900 shadow-2xl',
    panelTitle:
      'border-b border-white/5 bg-space-950/60 px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-slate-500',
    item: 'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold capitalize transition-colors',
    itemEnabled: 'cursor-pointer text-slate-300 hover:bg-accent-500/10 hover:text-accent-400',
    itemDisabled: 'cursor-not-allowed text-slate-500 opacity-40',
    subItem:
      'w-full cursor-pointer rounded-lg py-1.5 pr-3 pl-8 text-left text-[11px] transition-colors',
    modelItem:
      'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors',
    subItemActive: 'font-bold text-accent-400',
    subItemIdle: 'text-slate-500 hover:text-slate-300',
  },

  providerDot: {
    gemini: 'size-2 shrink-0 rounded-full bg-blue-400',
    openai: 'size-2 shrink-0 rounded-full bg-accent-400 shadow-glow-violet',
    anthropic: 'size-2 shrink-0 rounded-full bg-orange-400',
    default: 'size-2 shrink-0 rounded-full bg-slate-500',
  },

  card: {
    glass: 'glass-card',
    glassHover: 'glass-card-hover',
  },

  typography: {
    pageTitle: 'text-sm font-bold text-white',
    pageSubtitle: 'mt-0.5 text-xs text-slate-500',
    label: 'text-[9px] font-bold uppercase tracking-widest text-slate-500',
  },
} as const;

export type Theme = typeof theme;

/** Provider dot class by id */
export function providerDotClass(provider: string): string {
  const key = provider.toLowerCase() as keyof typeof theme.providerDot;
  if (key in theme.providerDot && key !== 'default') {
    return theme.providerDot[key];
  }
  return theme.providerDot.default;
}
