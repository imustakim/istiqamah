import React from 'react';
import { BarChart3, CheckSquare, Compass, LayoutGrid } from 'lucide-react';
import { AppState } from '../types';

interface MobileNavProps {
  activeView: AppState['activeView'];
  onViewChange: (view: AppState['activeView']) => void;
}

const MOBILE_TABS: ReadonlyArray<{
  id: AppState['activeView'];
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'today', label: 'Today', icon: CheckSquare },
  { id: 'matrix', label: 'Journal', icon: LayoutGrid },
  { id: 'salah', label: 'Salah', icon: Compass },
  { id: 'analytics', label: 'Reflection', icon: BarChart3 }
];

export const MobileNav: React.FC<MobileNavProps> = ({ activeView, onViewChange }) => {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-canvas/95 backdrop-blur-md border-t border-rule pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]"
    >
      <div className="grid grid-cols-4">
        {MOBILE_TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onViewChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative touch-manipulation flex flex-col items-center justify-center gap-1 min-h-[54px] py-2 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                isActive ? 'text-accent' : 'text-ink-faint hover:text-ink-muted'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-5 h-[2px] bg-accent rounded-full"
                />
              )}
              <Icon className="w-[18px] h-[18px]" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
