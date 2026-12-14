import { FormEvent, useState } from 'react';
import { Plus, Timer } from 'lucide-react';
import {
  DayKey,
  DistractionAlert,
  FocusSessionRecord,
} from '../types/mindspace';
import { DAYS_ORDER, DAY_FULL_NAMES } from '../data/seedData';
import { computeFocusIntegrity } from '../utils/mindspaceLogic';
import { ProductivityChart } from './ProductivityChart';

interface ProductivityViewProps {
  dailyHours: Record<DayKey, number>;
  sessions: FocusSessionRecord[];
  alerts: DistractionAlert[];
  onLogManualSession: (title: string, day: DayKey, minutes: number) => void;
  onStartWorkspaceTimer: () => void;
}

export function ProductivityView({
  dailyHours,
  sessions,
  alerts,
  onLogManualSession,
  onStartWorkspaceTimer,
}: ProductivityViewProps) {
  const [logFilter, setLogFilter] = useState<'all' | 'sessions' | 'alerts'>('all');
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualDay, setManualDay] = useState<DayKey>('Mon');
  const [manualMinutes, setManualMinutes] = useState(45);
  const [manualError, setManualError] = useState('');

  const totalWeeklyHours = DAYS_ORDER.reduce((sum, d) => sum + (dailyHours[d] ?? 0), 0);
  const focusIntegrity = computeFocusIntegrity(sessions, alerts);

  const distractionBreakdown = {
    phone: alerts.filter((a) => a.source === 'phone').length,
    noise: alerts.filter((a) => a.source === 'noise').length,
    website: alerts.filter((a) => a.source === 'website').length,
    tabSwitch: alerts.filter((a) => a.source === 'tab-switch').length,
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) {
      setManualError('Enter a study or work session title.');
      return;
    }
    if (manualMinutes < 5 || manualMinutes > 300) {
      setManualError('Duration must be between 5 and 300 minutes.');
      return;
    }
    onLogManualSession(manualTitle.trim(), manualDay, manualMinutes);
    setManualTitle('');
    setManualError('');
    setShowManualForm(false);
  };

  return (
    <div className="max-w-[1160px] mx-auto px-3.5 sm:px-8 py-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
        <div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#111317] tracking-tight">
            See the focus you gave back
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#36332D] max-w-2xl">
            Monitor daily focus hours, completed structured sessions, and blocked distraction patterns across your week.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setShowManualForm((prev) => !prev)}
            className="glass-frost-control flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-full hover:bg-white text-[#111317] text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Log study hours</span>
          </button>
          <button
            type="button"
            onClick={onStartWorkspaceTimer}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 py-2.5 min-h-[44px] rounded-full bg-[#750D12] hover:bg-[#5A080C] text-white text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] shadow-sm"
          >
            <Timer className="w-4 h-4" aria-hidden="true" />
            <span>Start focus session</span>
          </button>
        </div>
      </div>

      {/* Optional Manual Session Log Drawer */}
      {showManualForm && (
        <form
          onSubmit={handleManualSubmit}
          noValidate
          className="mb-7 glass-crimson rounded-2xl sm:rounded-3xl text-white p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
        >
          <div className="sm:col-span-5">
            <label htmlFor="manual-session-title" className="block text-xs font-medium text-white/90 mb-1.5">
              Session topic
            </label>
            <input
              id="manual-session-title"
              type="text"
              value={manualTitle}
              onChange={(e) => {
                setManualTitle(e.target.value);
                setManualError('');
              }}
              placeholder="e.g., Microeconomics Chapter 6 Review"
              className="glass-frost-control w-full h-11 px-3.5 rounded-xl text-[#111317] text-sm font-medium placeholder:text-[#55606E] focus:bg-white"
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="manual-session-day" className="block text-xs font-medium text-white/90 mb-1.5">
              Day of week
            </label>
            <select
              id="manual-session-day"
              value={manualDay}
              onChange={(e) => setManualDay(e.target.value as DayKey)}
              className="glass-frost-control w-full h-11 px-3 rounded-xl text-[#111317] text-sm font-semibold"
            >
              {DAYS_ORDER.map((d) => (
                <option key={d} value={d}>
                  {DAY_FULL_NAMES[d]}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="manual-session-mins" className="block text-xs font-medium text-white/90 mb-1.5">
              Minutes
            </label>
            <input
              id="manual-session-mins"
              type="number"
              min={5}
              max={300}
              value={manualMinutes}
              onChange={(e) => setManualMinutes(Number(e.target.value) || 0)}
              className="glass-frost-control w-full h-11 px-3 rounded-xl text-[#111317] font-mono tabular-nums text-sm font-semibold"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="glass-frost-control w-full h-11 rounded-full hover:bg-white text-[#111317] text-sm font-bold transition-all active:scale-[0.98]"
            >
              Add log
            </button>
          </div>
          {manualError && (
            <p role="alert" className="sm:col-span-12 text-xs text-[#FFD4D4]">
              {manualError}
            </p>
          )}
        </form>
      )}

      {/* 4-column Glass KPI Strip (tabular-nums) */}
      <div className="glass-sand rounded-2xl sm:rounded-3xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-black/10 mb-8 sm:mb-10 overflow-hidden">
        <div className="py-4 sm:py-5 px-4 sm:px-6">
          <p className="text-xs font-medium text-[#4A463E]">Weekly focus hours</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#750D12] mt-1">
            {totalWeeklyHours.toFixed(1)}h
          </p>
        </div>
        <div className="py-4 sm:py-5 px-4 sm:px-6">
          <p className="text-xs font-medium text-[#4A463E]">Completed sessions</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#111317] mt-1">
            {sessions.length}
          </p>
        </div>
        <div className="py-4 sm:py-5 px-4 sm:px-6">
          <p className="text-xs font-medium text-[#4A463E]">Distractions intercepted</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#111317] mt-1">
            {alerts.length}
          </p>
        </div>
        <div className="py-4 sm:py-5 px-4 sm:px-6">
          <p className="text-xs font-medium text-[#4A463E]">Focus integrity</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#14213D] mt-1">
            {focusIntegrity}%
          </p>
        </div>
      </div>

      {/* Main Bar Chart */}
      <div className="mb-10">
        <ProductivityChart dailyHours={dailyHours} showFullWeekDefault={false} />
      </div>

      {/* Bottom Split: Session & Alert Log + Interruption Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        <section
          aria-labelledby="activity-log-heading"
          className="lg:col-span-8 glass-sand rounded-2xl sm:rounded-3xl p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h2 id="activity-log-heading" className="font-display text-2xl font-bold text-[#111317]">
              Focus &amp; distraction audit log
            </h2>
            <div className="inline-flex rounded-xl bg-black/[0.06] border border-white/55 p-1 text-xs" role="group" aria-label="Filter activity log">
              {(['all', 'sessions', 'alerts'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setLogFilter(tab)}
                  className={`px-3 py-1.5 rounded-lg font-semibold capitalize transition-all duration-150 ${
                    logFilter === tab
                      ? 'bg-[#750D12] text-white shadow-xs'
                      : 'text-[#2D2A24] hover:text-[#111317]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <ul className="divide-y divide-black/10 text-sm">
            {(logFilter === 'all' || logFilter === 'sessions') &&
              sessions.map((s) => (
                <li key={s.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-bold text-[#111317] truncate">{s.title}</p>
                    <p className="text-xs text-[#524E45] mt-0.5">
                      {DAY_FULL_NAMES[s.day]} · {s.mode} · {s.distractionsCount}{' '}
                      {s.distractionsCount === 1 ? 'distraction' : 'distractions'}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-bold text-[#750D12] whitespace-nowrap">
                    +{s.durationMinutes} min
                  </span>
                </li>
              ))}

            {(logFilter === 'all' || logFilter === 'alerts') &&
              alerts.map((a) => (
                <li key={a.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#14213D]">{a.detail}</p>
                    <p className="text-xs text-[#524E45] mt-0.5">
                      {DAY_FULL_NAMES[a.day]} · {a.timestamp} · {a.ruleName}
                    </p>
                  </div>
                  <span className="font-mono text-xs uppercase font-semibold text-[#750D12] whitespace-nowrap">
                    {a.source}
                  </span>
                </li>
              ))}
          </ul>
        </section>

        <section
          aria-labelledby="interruption-breakdown-heading"
          className="lg:col-span-4 glass-sand rounded-2xl sm:rounded-3xl p-5 sm:p-6"
        >
          <h2 id="interruption-breakdown-heading" className="font-display text-xl font-bold text-[#111317] mb-4">
            Interruption sources
          </h2>
          <dl className="space-y-4 text-sm">
            {[
              { label: 'Blocked websites & feeds', count: distractionBreakdown.website },
              { label: 'Mobile phone alerts', count: distractionBreakdown.phone },
              { label: 'Ambient room noise', count: distractionBreakdown.noise },
              { label: 'Tab-switch departures', count: distractionBreakdown.tabSwitch },
            ].map((row) => {
              const pct = alerts.length > 0 ? Math.round((row.count / alerts.length) * 100) : 0;
              return (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-xs font-semibold text-[#24221E] mb-1.5">
                    <dt>{row.label}</dt>
                    <dd className="font-mono tabular-nums">
                      {row.count} ({pct}%)
                    </dd>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-black/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#8C151B] to-[#6B0B10] rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </dl>
        </section>
      </div>
    </div>
  );
}
