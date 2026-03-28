import React from 'react';
import { Sidebar, ViewType } from './Sidebar';
import { useAuth } from '../../context/AuthContext';
import DarkModeToggle from '../DarkModeToggle';
import CarbonWidget from '../CarbonWidget';

interface AppShellProps {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
  children: React.ReactNode;
  mainRef?: React.RefObject<HTMLElement | null>;
}

export function AppShell({ currentView, onNavigate, children, mainRef }: AppShellProps) {
  const { logout } = useAuth();
  return (
    <div className="flex h-screen overflow-hidden bg-brand-bg dark:bg-gray-900 transition-colors duration-200">
      <Sidebar currentView={currentView} onNavigate={onNavigate} />
      <div className="flex-1 flex flex-col overflow-hidden bg-brand-bg dark:bg-gray-900 transition-colors duration-200">
        {/* Top bar */}
        <header className="flex items-center justify-end gap-3 px-6 py-3 bg-brand-bg dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 transition-colors duration-200">
          <CarbonWidget />
          <DarkModeToggle />
          <button
            onClick={logout}
            className="flex items-center gap-1.5 text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-red-500 transition-colors"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Sign Out
          </button>
        </header>
        {/* Page content */}
        <main ref={mainRef} className="flex-1 overflow-y-auto p-6 bg-brand-bg dark:bg-gray-900 transition-colors duration-200">
          {children}
        </main>
      </div>
    </div>
  );
}
