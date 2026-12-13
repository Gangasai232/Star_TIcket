import { CalendarDays, LogOut, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import type { User } from '../types';

export type ActiveTab = 'events' | 'bookings' | 'admin';

interface NavbarProps {
  user: User;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onLogout: () => void;
}

export function Navbar({ user, activeTab, onTabChange, onLogout }: NavbarProps) {
  const navBtnClass = (tab: ActiveTab) =>
    `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all ${
      activeTab === tab
        ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/25'
        : 'text-slate-300 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090a12]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onTabChange('events')}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-slate-950 shadow-lg shadow-amber-500/20">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <span className="font-display block text-lg font-bold tracking-tight text-white">
              Star Ticket
            </span>
            <span className="block text-[11px] uppercase tracking-[0.2em] text-amber-300/80">
              Live Access
            </span>
          </div>
        </button>

        <nav className="flex items-center gap-2" aria-label="Primary navigation">
          <button type="button" onClick={() => onTabChange('events')} className={navBtnClass('events')}>
            <CalendarDays className="h-4 w-4" />
            Explore Events
          </button>
          <button type="button" onClick={() => onTabChange('bookings')} className={navBtnClass('bookings')}>
            <Ticket className="h-4 w-4" />
            My Bookings
          </button>
          {user.role === 'admin' && (
            <button type="button" onClick={() => onTabChange('admin')} className={navBtnClass('admin')}>
              <ShieldCheck className="h-4 w-4" />
              Admin Studio
            </button>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 sm:flex">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tr from-violet-500 to-amber-400 text-xs font-bold text-slate-950">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="text-xs">
              <p className="font-semibold text-white">{user.name}</p>
              <p className="text-[10px] uppercase tracking-wider text-amber-300">{user.role}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
