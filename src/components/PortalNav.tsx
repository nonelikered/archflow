import React from 'react';
import type { PortalView } from '../types/archflow';
import { BrandLogo } from './BrandLogo';

interface PortalNavProps {
  mode: 'projects' | 'dashboard' | 'subview';
  activeView: PortalView;
  username?: string;
  onNavigate: (view: PortalView) => void;
  onSignOut: () => void;
}

export function PortalNav({
  mode,
  activeView,
  username,
  onNavigate,
  onSignOut,
}: PortalNavProps) {
  const handleLogoClick = () => {
    if (mode === 'projects') onNavigate('landing');
    else if (mode === 'dashboard') onNavigate('projects');
    else onNavigate('dashboard');
  };

  return (
    <header className="bg-[#06090f]/95 border-b border-slate-800/80 px-6 py-4">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-6">
        <BrandLogo onClick={handleLogoClick} />

        {mode === 'projects' && (
          <div className="flex items-center gap-4 sm:gap-5 shrink-0">
            <span className="text-xs text-slate-400 whitespace-nowrap hidden sm:inline">
              Logged in as <strong className="text-[#e5b53a] font-semibold">{username || 'admin'}</strong>
            </span>
            <button
              type="button"
              onClick={onSignOut}
              className="border border-slate-700 hover:border-[#e5b53a] text-slate-200 hover:text-[#e5b53a] text-[11px] font-semibold tracking-[0.14em] uppercase px-4 py-2 rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        )}

        {mode === 'dashboard' && (
          <>
            <nav aria-label="Portal navigation" className="hidden md:flex items-center gap-7">
              {(
                [
                  { id: 'dashboard', label: 'Dashboard' },
                  { id: 'projects', label: 'Projects' },
                  { id: 'documents', label: 'Documents' },
                  { id: 'timeline', label: 'Timeline' },
                  { id: 'revisions', label: 'Revisions' },
                ] as const
              ).map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className={`text-[11px] font-semibold tracking-[0.14em] uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 ${
                      isActive
                        ? 'text-[#e5b53a] border-[#e5b53a]'
                        : 'text-slate-400 border-transparent hover:text-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onSignOut}
                className="border border-slate-700 hover:border-[#e5b53a] text-slate-200 hover:text-[#e5b53a] text-[11px] font-semibold tracking-[0.14em] uppercase px-4 py-2 rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </>
        )}

        {mode === 'subview' && (
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="border border-[#e5b53a]/40 hover:border-[#e5b53a] text-slate-200 hover:text-[#e5b53a] text-[11px] font-semibold tracking-[0.14em] uppercase px-4 py-2 rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            ← Back to Dashboard
          </button>
        )}
      </div>

      {mode === 'dashboard' && (
        <nav aria-label="Mobile portal navigation" className="max-w-6xl mx-auto flex md:hidden flex-wrap items-center gap-x-4 gap-y-2 mt-3 pt-3 border-t border-slate-800/80">
          {(
            [
              { id: 'dashboard', label: 'Dashboard' },
              { id: 'projects', label: 'Projects' },
              { id: 'documents', label: 'Documents' },
              { id: 'timeline', label: 'Timeline' },
              { id: 'revisions', label: 'Revisions' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`text-[11px] font-semibold tracking-[0.1em] uppercase whitespace-nowrap shrink-0 pb-1 border-b-2 ${
                activeView === item.id
                  ? 'text-[#e5b53a] border-[#e5b53a]'
                  : 'text-slate-400 border-transparent'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
