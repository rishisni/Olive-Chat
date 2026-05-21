import { NavLink, Outlet } from 'react-router-dom';
import { MessageSquare, List, BarChart3, Leaf } from 'lucide-react';

const navItems = [
  { to: '/chat', icon: MessageSquare, label: 'Chat' },
  { to: '/conversations', icon: List, label: 'Conversations' },
  { to: '/dashboard', icon: BarChart3, label: 'Dashboard' },
];

export default function Layout() {
  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 border-r flex flex-col"
        style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-primary)' }}>
        
        {/* Logo */}
        <div className="p-5 border-b flex items-center gap-3"
          style={{ borderColor: 'var(--border-primary)' }}>
          <div className="w-9 h-9 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, var(--olive-600), var(--olive-400))' }}>
            <Leaf size={20} color="#fff" />
          </div>
          <div>
            <h1 className="text-lg font-bold gradient-text">Ollive</h1>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>LLM Observability</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive ? 'shadow-sm' : 'hover:opacity-90'
                }`
              }
              style={({ isActive }) => ({
                background: isActive ? 'var(--bg-hover)' : 'transparent',
                color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                borderLeft: isActive ? '3px solid var(--accent)' : '3px solid transparent',
              })}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t text-xs" style={{ borderColor: 'var(--border-primary)', color: 'var(--text-muted)' }}>
          <p>Built for Ollive AI</p>
          <p className="mt-1 opacity-60">v1.0.0</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto" style={{ background: 'var(--bg-primary)' }}>
        <Outlet />
      </main>
    </div>
  );
}
