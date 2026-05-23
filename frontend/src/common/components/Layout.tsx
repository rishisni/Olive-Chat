import { NavLink, Outlet } from 'react-router-dom';
import { MessageSquare, Activity, BarChart3, Orbit, Server } from 'lucide-react';
import { theme } from '../../theme/theme';

const navItems = [
  { to: '/chat', icon: MessageSquare, label: 'Chat' },
  { to: '/conversations', icon: Activity, label: 'History' },
  { to: '/dashboard', icon: BarChart3, label: 'Metrics' },
] as const;

/** Two-column grid: sidebar column stays put while only the main pane scrolls. */
export default function Layout() {
  return (
    <div className={theme.shell.root}>
      <aside className={theme.sidebar.aside} aria-label="Main navigation">
        <div className={theme.sidebar.accentLine} />

        <div className={theme.sidebar.middle}>
          <div className={theme.sidebar.brand}>
            <div className={theme.sidebar.logoWrap}>
              <div className="absolute inset-0 bg-gradient-to-br from-accent-400 to-fuchsia-600 opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
              <div className={theme.sidebar.logoInner}>
                <Orbit className="size-5 text-accent-400 animate-spin-slow" />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className={theme.sidebar.brandTitle}>Ollive</h1>
                <span className={theme.sidebar.brandBadge}>v1.0</span>
              </div>
              <p className={theme.sidebar.brandSubtitle}>LLM observability</p>
            </div>
          </div>

          <nav className={theme.sidebar.nav}>
            <p className={theme.sidebar.navLabel}>Menu</p>
            {navItems.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => (isActive ? theme.nav.active : theme.nav.inactive)}
              >
                {({ isActive }) => (
                  <>
                    <span className={theme.nav.iconRow}>
                      <Icon className="size-4 shrink-0" />
                      <span className="truncate">{label}</span>
                    </span>
                    {isActive && <span className={theme.nav.activeDot} />}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className={theme.sidebar.footer}>
          <div className={theme.sidebar.statusCard}>
            <span className="flex min-w-0 items-center gap-2 text-[11px] font-semibold text-slate-300">
              <span className="relative flex size-2 shrink-0">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              <Server className="size-3 shrink-0 text-slate-500" />
              <span className="truncate">API</span>
            </span>
            <span className={theme.sidebar.statusOnline}>Online</span>
          </div>
        </div>
      </aside>

      <div className={theme.shell.mainColumn}>
        <div className={theme.shell.mainGlow} />
        <main className={theme.main}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
