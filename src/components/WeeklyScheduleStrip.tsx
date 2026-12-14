import { useRef } from 'react';
import { ArrowLeft, ArrowRight, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { BlockRule, DayKey } from '../types/mindspace';
import { DAYS_ORDER, DAY_FULL_NAMES } from '../data/seedData';
import { getScheduleByDay } from '../utils/mindspaceLogic';

interface WeeklyScheduleStripProps {
  rules: BlockRule[];
  onToggleStrictLock: (ruleId: string) => void;
  onEditRule: (rule: BlockRule) => void;
  onDeleteRule: (ruleId: string) => void;
  onLaunchRuleInTimer: (rule: BlockRule) => void;
  onScheduleDay: (day: DayKey) => void;
}

export function WeeklyScheduleStrip({
  rules,
  onToggleStrictLock,
  onEditRule,
  onDeleteRule,
  onLaunchRuleInTimer,
  onScheduleDay,
}: WeeklyScheduleStripProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const byDay = getScheduleByDay(rules);

  const scrollStrip = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const offset = direction === 'right' ? 280 : -280;
    scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <section aria-labelledby="weekly-schedule-heading" className="w-full py-6">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="weekly-schedule-heading"
          className="font-display text-2xl sm:text-4xl font-bold text-[#111317] tracking-tight"
        >
          Monday - Sunday · LOCAL TIME
        </h2>
        <p className="text-xs sm:text-sm text-[#4A463E]">
          {rules.length} active {rules.length === 1 ? 'schedule' : 'schedules'} · Toggle Strict Lock or start any block in Focus Timer
        </p>
      </div>

      {/* Full-bleed deep burgundy glass strip matching the PDF */}
      <div className="glass-crimson border-x-0 py-7 sm:py-8 px-4 sm:px-8">
        <div className="max-w-[1360px] mx-auto">
          <div
            ref={scrollRef}
            className="schedule-scroll flex gap-4 sm:gap-5 overflow-x-auto pb-4 snap-x snap-mandatory"
          >
            {DAYS_ORDER.map((day) => {
              const dayRules = byDay[day];
              const isScheduled = dayRules.length > 0;
              return (
                <article
                  key={day}
                  aria-label={`${DAY_FULL_NAMES[day]} schedule`}
                  className="glass-frost-card snap-center sm:snap-start shrink-0 w-[235px] sm:w-[208px] min-h-[256px] rounded-[34px] text-[#111317] px-4 py-5 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1"
                >
                  <div>
                    <h3 className="text-center font-sans text-base font-bold text-[#111317] mb-3">
                      {DAY_FULL_NAMES[day]}
                    </h3>

                    {isScheduled ? (
                      <div className="space-y-4">
                        {dayRules.map((rule) => (
                          <div
                            key={`${day}-${rule.id}`}
                            className="border-t border-[#9FAAB7]/50 pt-3 first:border-t-0 first:pt-0"
                          >
                            <p className="text-center font-mono tabular-nums text-[11px] font-medium text-[#3B4450]">
                              {rule.startTime} - {rule.endTime}
                            </p>
                            <p
                              className="text-center text-sm font-bold text-[#111317] mt-0.5 truncate"
                              title={rule.projectName}
                            >
                              {rule.projectName}
                            </p>

                            {/* STRICT LOCK toggle pill matching PDF */}
                            <div className="mt-2 bg-white/85 backdrop-blur-sm border border-white/80 rounded-full px-3 py-1.5 flex items-center justify-between gap-2 shadow-2xs">
                              <span className="text-[10px] font-bold tracking-wider text-[#111317]">
                                STRICT LOCK
                              </span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={rule.strictLock}
                                aria-label={`Strict lock for ${rule.projectName} on ${DAY_FULL_NAMES[day]}`}
                                onClick={() => onToggleStrictLock(rule.id)}
                                className={`relative inline-flex items-center w-9 h-5 rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#750D12] ${
                                  rule.strictLock
                                    ? 'bg-[#111317]'
                                    : 'bg-white border border-[#111317]'
                                }`}
                              >
                                <span
                                  className={`inline-block w-3.5 h-3.5 rounded-full transition-transform duration-200 ${
                                    rule.strictLock
                                      ? 'translate-x-4.5 bg-white'
                                      : 'translate-x-0.5 bg-[#111317]'
                                  }`}
                                />
                              </button>
                            </div>

                            {/* Subtle interactive actions */}
                            <div className="mt-2 flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onLaunchRuleInTimer(rule)}
                                aria-label={`Start focus timer for ${rule.projectName}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold text-[#750D12] hover:bg-[#750D12]/12 transition-colors active:scale-95"
                              >
                                <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                                <span>Focus</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditRule(rule)}
                                aria-label={`Edit ${rule.projectName}`}
                                className="inline-flex items-center justify-center p-1.5 rounded-full text-[#3B4450] hover:bg-black/8 hover:text-[#111317] transition-colors"
                              >
                                <Pencil className="w-3 h-3" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteRule(rule.id)}
                                aria-label={`Delete ${rule.projectName}`}
                                className="inline-flex items-center justify-center p-1.5 rounded-full text-[#3B4450] hover:bg-[#750D12]/12 hover:text-[#750D12] transition-colors"
                              >
                                <Trash2 className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-10 gap-4">
                        <span className="inline-block bg-[#0B0D10] text-white text-[11px] font-bold tracking-widest uppercase px-4 py-2 rounded-full shadow-xs">
                          UNSCHEDULED
                        </span>
                        <button
                          type="button"
                          onClick={() => onScheduleDay(day)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#750D12] hover:bg-[#750D12]/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#750D12] rounded-full px-3 py-1.5 min-h-[36px]"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Add block</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Horizontal Scroll Controls inside Burgundy Band */}
          <div className="flex items-center justify-between sm:justify-end gap-2 mt-2">
            <span className="sm:hidden text-[11px] text-white/75">
              Swipe across days
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollStrip('left')}
                aria-label="Scroll schedule left"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/10 backdrop-blur-sm border border-white/15 text-white/90 hover:text-white hover:bg-white/20 transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
              >
                <ArrowLeft className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollStrip('right')}
                aria-label="Scroll schedule right"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/10 backdrop-blur-sm border border-white/15 text-white/90 hover:text-white hover:bg-white/20 transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
              >
                <ArrowRight className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
