import {
  BarChart3,
  CalendarClock,
  LayoutGrid,
  Timer,
  Users,
} from 'lucide-react';
import { NavTab } from '../types/mindspace';
import { formatTimerSeconds } from '../utils/mindspaceLogic';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  timerRunning: boolean;
  timerPhase: 'focus' | 'break';
  timerSecondsLeft: number;
}

const NAV_LINKS: {
  id: NavTab;
  label: string;
  mobileLabel: string;
  icon: typeof CalendarClock;
}[] = [
  { id: 'schedules', label: 'Block schedules', mobileLabel: 'Schedules', icon: CalendarClock },
  { id: 'blocked-apps', label: 'Blocked apps', mobileLabel: 'Apps', icon: LayoutGrid },
  { id: 'teams', label: 'Teams & members', mobileLabel: 'Teams', icon: Users },
  { id: 'productivity', label: 'Productivity tracker', mobileLabel: 'Tracker', icon: BarChart3 },
];

export function Navbar({
  activeTab,
  onSelectTab,
  timerRunning,
  timerPhase,
  timerSecondsLeft,
}: NavbarProps) {
  return (
    <>
      <header className="sticky top-0 z-40 glass-topbar text-[#14213D]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 h-14 lg:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('schedules')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#750D12] rounded-md"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="shrink-0 drop-shadow-xs"
            >
              <path
                d="M16 3L5.5 7.2V15.4C5.5 22.1 9.9 27.6 16 29.5C22.1 27.6 26.5 22.1 26.5 15.4V7.2L16 3Z"
                fill="#1E3557"
                stroke="#14213D"
                strokeWidth="1.5"
              />
              <path
                d="M16 8.5C12.9 8.5 10.6 10.7 10.6 13.7C10.6 15.6 11.6 17.2 13.1 18.1V20.5H18.9V18.1C20.4 17.2 21.4 15.6 21.4 13.7C21.4 10.7 19.1 8.5 16 8.5Z"
                fill="#D3DAE2"
              />
              <path
                d="M13.5 22.3H18.5"
                stroke="#D3DAE2"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#14213D]">
              MindSpace
            </span>
          </button>

          {/* Zone 2: 4 clean navigation links (desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7"
          >
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative flex items-center gap-2 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-200 border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#750D12] ${
                    isActive
                      ? 'text-[#111317] border-[#750D12] font-semibold'
                      : 'text-[#2C3642] border-transparent hover:text-[#111317] hover:border-[#750D12]/40'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 ${
                      isActive ? 'text-[#750D12]' : 'text-[#1F2A37]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action (Focus Timer) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onSelectTab('timer')}
              aria-current={activeTab === 'timer' ? 'page' : undefined}
              className={`inline-flex items-center gap-2 px-3.5 sm:px-4.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-200 active:scale-[0.97] shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14213D] ${
                activeTab === 'timer'
                  ? 'bg-[#5A080C] text-white ring-2 ring-[#14213D]/30'
                  : 'bg-[#750D12] text-white hover:bg-[#5A080C] hover:-translate-y-0.5 hover:shadow-md'
              }`}
            >
              <Timer className="w-4 h-4 shrink-0" aria-hidden="true" />
              {timerRunning ? (
                <span className="font-mono tabular-nums">
                  {timerPhase === 'focus' ? 'Focus' : 'Break'} · {formatTimerSeconds(timerSecondsLeft)}
                </span>
              ) : (
                <span>Focus timer</span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Frosted Glass Tab Dock (< lg, compact 58px height to stay <= 15% total sticky chrome) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 glass-mobile-dock"
      >
        <div className="grid grid-cols-5 h-[58px] max-w-lg mx-auto px-1">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-xl transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#750D12] ${
                  isActive
                    ? 'text-[#750D12] font-bold'
                    : 'text-[#2C3642] hover:text-[#111317]'
                }`}
              >
                <Icon className="w-4.5 h-4.5 shrink-0" aria-hidden="true" />
                <span className="text-[10px] leading-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onSelectTab('timer')}
            aria-current={activeTab === 'timer' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-xl transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#750D12] ${
              activeTab === 'timer'
                ? 'text-[#750D12] font-bold'
                : 'text-[#2C3642] hover:text-[#111317]'
            }`}
          >
            <Timer className="w-4.5 h-4.5 shrink-0" aria-hidden="true" />
            <span className="text-[10px] leading-tight whitespace-nowrap">
              {timerRunning ? formatTimerSeconds(timerSecondsLeft) : 'Timer'}
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}
