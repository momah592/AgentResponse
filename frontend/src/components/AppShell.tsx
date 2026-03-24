import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

type ViewType = 'dashboard' | 'upload' | 'history' | 'guardrails' | 'analytics';

interface AppShellProps {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: ViewType; label: string; icon: React.ReactNode }[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: (
      <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <rect x="3" y="3" width="7" height="7" rx="1" strokeWidth="2"/>
        <rect x="14" y="3" width="7" height="7" rx="1" strokeWidth="2"/>
        <rect x="3" y="14" width="7" height="7" rx="1" strokeWidth="2"/>
        <rect x="14" y="14" width="7" height="7" rx="1" strokeWidth="2"/>
      </svg>
    ),
  },
  {
    id: 'upload',
    label: 'Upload',
    icon: (
      <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1M12 12V4m0 0L8 8m4-4l4 4" />
      </svg>
    ),
  },
  {
    id: 'analytics',
    label: 'Analytics',
    icon: (
      <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
          d="M3 18l4-8 4 4 4-6 4 6" />
        <path strokeLinecap="round" strokeWidth="2" d="M3 18h18" />
      </svg>
    ),
  },
  {
    id: 'history',
    label: 'History',
    icon: (
      <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    id: 'guardrails',
    label: 'Guardrails',
    icon: (
      <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
          d="M12 3l7 4v5c0 4.418-3.134 8.187-7 9-3.866-.813-7-4.582-7-9V7l7-4z" />
      </svg>
    ),
  },
];

const AppShell: React.FC<AppShellProps> = ({ currentView, onNavigate, children }) => {
  const { logout, user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  const initials = user?.username
    ? user.username.slice(0, 2).toUpperCase()
    : '?';

  return (
    <div className="min-h-screen bg-brand-bg flex">
      {/* Sidebar */}
      <aside
        className="bg-white border-r border-gray-100 flex flex-col fixed top-0 left-0 h-full z-20 transition-all duration-200"
        style={{ width: collapsed ? 64 : 256 }}
      >
        {/* Logo */}
        <div className="h-16 flex items-center px-5 border-b border-gray-100 overflow-hidden">
          {!collapsed && (
            <span className="text-brand-blue font-bold text-lg tracking-tight whitespace-nowrap">
              AgentResponse
            </span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 px-3 space-y-0.5 overflow-hidden">
          {NAV_ITEMS.map((item) => {
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                  isActive
                    ? 'bg-nav-active-bg text-brand-blue border-l-2 border-brand-blue -ml-px pl-[10px]'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700 border-l-2 border-transparent -ml-px pl-[10px]'
                }`}
              >
                <span className={`flex-shrink-0 ${isActive ? 'text-brand-blue' : 'text-gray-400'}`}>
                  {item.icon}
                </span>
                {!collapsed && <span className="whitespace-nowrap">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* User + collapse */}
        <div className="border-t border-gray-100">
          {!collapsed && (
            <div className="flex items-center gap-3 px-4 py-3 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-brand-blue flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xs font-bold">{initials}</span>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">
                  {user?.username ?? 'Unknown User'}
                </p>
                <p className="text-xs text-gray-400 truncate">
                  {user?.email ?? ''}
                </p>
              </div>
            </div>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="w-full flex items-center justify-center py-2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg
              width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"
              className={`transition-transform duration-200 ${collapsed ? 'rotate-180' : ''}`}
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        </div>
      </aside>

      {/* Main */}
      <div
        className="flex-1 flex flex-col min-h-screen transition-all duration-200"
        style={{ marginLeft: collapsed ? 64 : 256 }}
      >
        {/* Top bar */}
        <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-end px-6 sticky top-0 z-10">
          <button
            onClick={logout}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 transition-colors"
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Sign Out
          </button>
        </header>

        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AppShell;