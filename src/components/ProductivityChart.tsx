import { useState } from 'react';
import { motion } from 'motion/react';
import { DayKey } from '../types/mindspace';
import { DAYS_ORDER, DAY_FULL_NAMES } from '../data/seedData';

interface ProductivityChartProps {
  dailyHours: Record<DayKey, number>;
  showFullWeekDefault?: boolean;
}

export function ProductivityChart({
  dailyHours,
  showFullWeekDefault = false,
}: ProductivityChartProps) {
  const [showFullWeek, setShowFullWeek] = useState(showFullWeekDefault);
  const [activeDay, setActiveDay] = useState<DayKey | null>(null);

  const visibleDays: DayKey[] = showFullWeek
    ? DAYS_ORDER
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

  const maxObserved = Math.max(...visibleDays.map((d) => dailyHours[d] ?? 0), 10);
  const yAxisMax = Math.ceil(maxObserved / 2) * 2;
  const ticks: number[] = [];
  const step = yAxisMax <= 10 ? 2 : Math.ceil(yAxisMax / 5);
  for (let v = 0; v <= yAxisMax; v += step) {
    ticks.push(v);
  }
  if (ticks[ticks.length - 1] !== yAxisMax) {
    ticks.push(yAxisMax);
  }

  return (
    <div className="glass-sand rounded-3xl p-5 sm:p-8 w-full max-w-[820px] mx-auto">
      {/* Header & Legend matching PDF */}
      <div className="flex flex-col items-center text-center mb-6">
        <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#111317]">
          Productivity tracker
        </h3>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-4">
          <div className="inline-flex items-center gap-2 text-sm font-medium text-[#111317]">
            <span
              className="w-3 h-3 rounded-full bg-[#750D12] inline-block"
              aria-hidden="true"
            />
            <span>Hours worked</span>
          </div>

          <div
            className="inline-flex items-center rounded-xl bg-black/[0.06] backdrop-blur-sm border border-white/55 p-1 text-xs"
            role="group"
            aria-label="Chart day range"
          >
            <button
              type="button"
              onClick={() => setShowFullWeek(false)}
              aria-pressed={!showFullWeek}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all duration-200 ${
                !showFullWeek
                  ? 'bg-[#750D12] text-white shadow-xs'
                  : 'text-[#2D2A24] hover:text-[#111317]'
              }`}
            >
              Mon – Fri
            </button>
            <button
              type="button"
              onClick={() => setShowFullWeek(true)}
              aria-pressed={showFullWeek}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all duration-200 ${
                showFullWeek
                  ? 'bg-[#750D12] text-white shadow-xs'
                  : 'text-[#2D2A24] hover:text-[#111317]'
              }`}
            >
              Full Week
            </button>
          </div>
        </div>
      </div>

      {/* Bar Chart Area */}
      <div className="relative pl-14 sm:pl-20 pr-1 sm:pr-6 pt-4 pb-2">
        {/* Y-Axis rotated title */}
        <span
          aria-hidden="true"
          className="absolute left-2.5 sm:left-4 top-[130px] sm:top-[160px] -translate-x-1/2 -translate-y-1/2 -rotate-90 text-xs font-medium text-[#3A3730] whitespace-nowrap"
        >
          Hours worked
        </span>

        {/* Grid + Bars */}
        <div className="relative h-[240px] sm:h-[310px] flex flex-col justify-between">
          {/* Horizontal gridlines */}
          {ticks
            .slice()
            .reverse()
            .map((tick) => (
              <div
                key={tick}
                className="relative flex items-center w-full"
                style={{ height: 0 }}
              >
                <span className="w-8 -ml-9 sm:-ml-10 pr-2 text-right font-mono tabular-nums text-xs text-[#3A3730]">
                  {tick}
                </span>
                <div className="flex-1 border-b border-[#B9B19F]/80" />
              </div>
            ))}

          {/* Animated Bars overlay */}
          <div
            className="absolute inset-0 flex items-end justify-around gap-2 sm:gap-5 px-1 sm:px-5 pt-0"
            data-testid="productivity-bar-chart"
          >
            {visibleDays.map((day, idx) => {
              const value = dailyHours[day] ?? 0;
              const pct = yAxisMax > 0 ? Math.min(100, (value / yAxisMax) * 100) : 0;
              const isHighlighted = activeDay === day;

              return (
                <div
                  key={day}
                  className="relative flex-1 h-full flex flex-col justify-end items-center group"
                  onMouseEnter={() => setActiveDay(day)}
                  onMouseLeave={() => setActiveDay(null)}
                >
                  {/* Hover / tap value callout */}
                  <div
                    className={`mb-1.5 px-2 py-0.5 rounded-md bg-[#14213D]/95 backdrop-blur-sm text-white font-mono tabular-nums text-[11px] font-semibold transition-all duration-150 pointer-events-none shadow-sm ${
                      isHighlighted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
                    }`}
                  >
                    {value.toFixed(1)}h
                  </div>

                  {/* Animated Bar */}
                  <motion.button
                    type="button"
                    aria-label={`${DAY_FULL_NAMES[day]}: ${value.toFixed(1)} hours worked`}
                    onClick={() =>
                      setActiveDay((prev) => (prev === day ? null : day))
                    }
                    onFocus={() => setActiveDay(day)}
                    onBlur={() => setActiveDay(null)}
                    initial={{ scaleY: 0, opacity: 0.6 }}
                    animate={{ scaleY: 1, opacity: 1 }}
                    transition={{
                      duration: 0.42,
                      delay: idx * 0.045,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{
                      height: `${Math.max(pct, value > 0 ? 4 : 0)}%`,
                      transformOrigin: 'bottom',
                    }}
                    className="w-full max-w-[90px] bg-gradient-to-b from-[#8A141A] to-[#6B0B10] hover:from-[#9C1A20] hover:to-[#5A080C] rounded-t-[10px] shadow-[0_6px_16px_-6px_rgba(117,13,18,0.45),inset_0_1px_0_rgba(255,255,255,0.25)] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14213D]"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* X-Axis day labels */}
        <div className="flex items-center justify-around gap-2 sm:gap-5 px-1 sm:px-5 mt-3">
          {visibleDays.map((day) => (
            <span
              key={day}
              className="flex-1 text-center text-xs sm:text-sm font-medium text-[#24221E] truncate"
            >
              <span className="hidden sm:inline">{DAY_FULL_NAMES[day]}</span>
              <span className="sm:hidden">{day}</span>
            </span>
          ))}
        </div>

        <p className="text-center text-xs font-medium text-[#4A463E] mt-2">
          Days
        </p>
      </div>
    </div>
  );
}
