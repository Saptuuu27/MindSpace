import {
  BellRing,
  CheckCircle2,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  SkipForward,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BlockRule,
  DistractionAlert,
  DistractionSource,
  SoundscapeId,
  Team,
  TimerPreset,
} from '../types/mindspace';
import { TIMER_PRESETS } from '../data/seedData';
import { formatTimerSeconds } from '../utils/mindspaceLogic';

interface FocusTimerViewProps {
  rules: BlockRule[];
  teams: Team[];
  alerts: DistractionAlert[];
  presetId: TimerPreset['id'];
  focusMinutes: number;
  breakMinutes: number;
  phase: 'focus' | 'break';
  secondsLeft: number;
  isRunning: boolean;
  cyclesCompleted: number;
  sessionGoal: string;
  selectedRuleId: string;
  sessionDistractions: number;
  autoTabGuard: boolean;
  soundscape: SoundscapeId;
  soundVolume: number;
  activeAlertBanner: DistractionAlert | null;
  lastLoggedNotice: string;
  onSelectPreset: (preset: TimerPreset) => void;
  onChangeCustomMinutes: (focus: number, brk: number) => void;
  onChangeSessionGoal: (goal: string) => void;
  onChangeSelectedRule: (ruleId: string) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onSkipPhase: () => void;
  onCompleteAndLog: () => void;
  onToggleAutoTabGuard: () => void;
  onSelectSoundscape: (id: SoundscapeId) => void;
  onChangeSoundVolume: (vol: number) => void;
  onTriggerDistraction: (source: DistractionSource, detail: string) => void;
  onDismissAlertBanner: () => void;
}

const SOUNDSCAPES: { id: SoundscapeId; label: string; hint: string }[] = [
  { id: 'off', label: 'Silence', hint: 'Audio off' },
  { id: 'library', label: 'Library Warmth', hint: 'Brown noise' },
  { id: 'rain', label: 'Steady Rain', hint: 'Pink noise' },
  { id: 'white', label: 'Noise Mask', hint: 'White noise' },
  { id: 'focus-hum', label: 'Focus Drone', hint: '174 Hz tone' },
];

export function FocusTimerView({
  rules,
  teams,
  alerts,
  presetId,
  focusMinutes,
  breakMinutes,
  phase,
  secondsLeft,
  isRunning,
  cyclesCompleted,
  sessionGoal,
  selectedRuleId,
  sessionDistractions,
  autoTabGuard,
  soundscape,
  soundVolume,
  activeAlertBanner,
  lastLoggedNotice,
  onSelectPreset,
  onChangeCustomMinutes,
  onChangeSessionGoal,
  onChangeSelectedRule,
  onToggleRun,
  onReset,
  onSkipPhase,
  onCompleteAndLog,
  onToggleAutoTabGuard,
  onSelectSoundscape,
  onChangeSoundVolume,
  onTriggerDistraction,
  onDismissAlertBanner,
}: FocusTimerViewProps) {
  const totalPhaseSeconds = (phase === 'focus' ? focusMinutes : breakMinutes) * 60;
  const progress =
    totalPhaseSeconds > 0
      ? Math.max(0, Math.min(1, 1 - secondsLeft / totalPhaseSeconds))
      : 0;
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progress);

  const selectedRule = rules.find((r) => r.id === selectedRuleId) ?? rules[0];
  const selectedTeam = teams.find((t) => t.id === selectedRule?.teamId);

  return (
    <div className="max-w-[1200px] mx-auto px-3.5 sm:px-8 py-6 sm:py-8">
      <div className="mb-6">
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#111317] tracking-tight">
          Focus studio &amp; Study timer
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#36332D] max-w-2xl">
          Follow structured work sessions with short breaks, mask ambient room noise, and catch phone or tab distractions before they break momentum.
        </p>
      </div>

      {/* Live Distraction Alert Banner */}
      {activeAlertBanner && (
        <div
          role="alert"
          className="mb-6 bg-[#14213D]/92 backdrop-blur-md text-white px-4 sm:px-5 py-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 border border-white/20 shadow-lg"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#F6B8B8] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold">
                Distraction Alert · {activeAlertBanner.ruleName}
              </p>
              <p className="text-xs sm:text-sm text-white/85 mt-0.5">
                {activeAlertBanner.detail}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissAlertBanner}
            className="glass-frost-control px-4 py-2 min-h-[40px] rounded-full hover:bg-white text-[#111317] text-xs font-bold whitespace-nowrap transition-all duration-150 active:scale-95"
          >
            Return to focus
          </button>
        </div>
      )}

      {lastLoggedNotice && (
        <div
          role="status"
          className="mb-6 bg-[#E6EFE8]/85 backdrop-blur-md border border-[#9EC5A8] text-[#153B20] px-5 py-3.5 rounded-2xl flex items-center gap-3 text-sm font-medium shadow-xs"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{lastLoggedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left 7 cols: Deep Burgundy Glass Study Timer Console */}
        <section
          aria-label="Study timer controls"
          className="lg:col-span-7 glass-crimson rounded-2xl sm:rounded-3xl text-white p-5 sm:p-10"
        >
          {/* Preset selector */}
          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6"
            role="group"
            aria-label="Timer session presets"
          >
            {TIMER_PRESETS.map((preset) => {
              const active = presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectPreset(preset)}
                  className={`px-3 py-2.5 min-h-[54px] rounded-xl text-left transition-all duration-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-white ${
                    active
                      ? 'glass-frost-control text-[#111317] shadow-sm'
                      : 'bg-white/10 backdrop-blur-sm border border-white/15 text-white/90 hover:bg-white/18'
                  }`}
                >
                  <p className="text-xs font-bold whitespace-nowrap">{preset.label}</p>
                  <p
                    className={`font-mono tabular-nums text-[11px] mt-0.5 ${
                      active ? 'text-[#3A434E]' : 'text-white/75'
                    }`}
                  >
                    {preset.id === 'custom'
                      ? `${focusMinutes}/${breakMinutes} min`
                      : `${preset.focusMinutes}/${preset.breakMinutes} min`}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Custom duration inputs */}
          {presetId === 'custom' && (
            <div className="grid grid-cols-2 gap-4 mb-6 bg-black/20 backdrop-blur-sm p-4 rounded-2xl border border-white/15">
              <div>
                <label htmlFor="custom-focus-min" className="block text-xs font-medium text-white/90 mb-1.5">
                  Focus minutes (5–120)
                </label>
                <input
                  id="custom-focus-min"
                  type="number"
                  min={5}
                  max={120}
                  value={focusMinutes}
                  onChange={(e) =>
                    onChangeCustomMinutes(
                      Math.max(5, Math.min(120, Number(e.target.value) || 25)),
                      breakMinutes
                    )
                  }
                  className="glass-frost-control w-full h-11 px-3 rounded-xl text-[#111317] font-mono tabular-nums text-sm font-semibold"
                />
              </div>
              <div>
                <label htmlFor="custom-break-min" className="block text-xs font-medium text-white/90 mb-1.5">
                  Break minutes (1–30)
                </label>
                <input
                  id="custom-break-min"
                  type="number"
                  min={1}
                  max={30}
                  value={breakMinutes}
                  onChange={(e) =>
                    onChangeCustomMinutes(
                      focusMinutes,
                      Math.max(1, Math.min(30, Number(e.target.value) || 5))
                    )
                  }
                  className="glass-frost-control w-full h-11 px-3 rounded-xl text-[#111317] font-mono tabular-nums text-sm font-semibold"
                />
              </div>
            </div>
          )}

          {/* Session Goal & Linked Rule */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-7">
            <div>
              <label htmlFor="timer-session-goal" className="block text-xs font-medium text-white/90 mb-1.5">
                Current study / work goal
              </label>
              <input
                id="timer-session-goal"
                type="text"
                value={sessionGoal}
                onChange={(e) => onChangeSessionGoal(e.target.value)}
                placeholder="e.g., Organic Chemistry Ch. 4"
                className="glass-frost-control w-full h-11 px-3.5 rounded-xl text-[#111317] placeholder:text-[#55606E] text-sm font-medium focus:bg-white focus:outline-2 focus:outline-white transition-colors"
              />
            </div>

            <div>
              <label htmlFor="timer-linked-rule" className="block text-xs font-medium text-white/90 mb-1.5">
                Active block rule
              </label>
              <select
                id="timer-linked-rule"
                value={selectedRuleId}
                onChange={(e) => onChangeSelectedRule(e.target.value)}
                className="glass-frost-control w-full h-11 px-3.5 rounded-xl text-[#111317] text-sm font-semibold focus:bg-white focus:outline-2 focus:outline-white cursor-pointer transition-colors"
              >
                {rules.map((rule) => (
                  <option key={rule.id} value={rule.id}>
                    {rule.projectName} ({rule.strictLock ? 'Strict Lock' : 'Standard'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Circular Progress Countdown Display */}
          <div className="flex flex-col items-center justify-center my-5 sm:my-6">
            <div className="relative w-[220px] h-[220px] sm:w-[240px] sm:h-[240px] flex items-center justify-center rounded-full bg-black/15 backdrop-blur-sm border border-white/10 shadow-inner">
              <svg
                className="w-full h-full -rotate-90"
                viewBox="0 0 240 240"
                aria-hidden="true"
              >
                <circle
                  cx="120"
                  cy="120"
                  r={radius}
                  fill="none"
                  stroke="rgba(211, 218, 226, 0.2)"
                  strokeWidth="10"
                />
                <circle
                  cx="120"
                  cy="120"
                  r={radius}
                  fill="none"
                  stroke="#E5EBF2"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  className="transition-[stroke-dashoffset] duration-300"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xs font-semibold uppercase tracking-widest text-white/80">
                  {phase === 'focus' ? 'Focus Session' : 'Short Break'}
                </span>
                <span
                  data-testid="timer-countdown"
                  className="font-mono tabular-nums text-4xl sm:text-5xl font-bold tracking-tight text-white mt-1"
                >
                  {formatTimerSeconds(secondsLeft)}
                </span>
                <span className="text-xs text-white/75 mt-2">
                  Cycle {cyclesCompleted + 1} · {sessionDistractions}{' '}
                  {sessionDistractions === 1 ? 'alert' : 'alerts'}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Timer Actions */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            <button
              type="button"
              onClick={onToggleRun}
              className="glass-frost-control inline-flex items-center gap-2 px-7 py-3 min-h-[46px] rounded-full hover:bg-white text-[#111317] text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>Pause session</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>{phase === 'focus' ? 'Start session' : 'Start break'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onSkipPhase}
              className="inline-flex items-center gap-1.5 px-4 py-3 min-h-[46px] rounded-full bg-white/12 backdrop-blur-sm hover:bg-white/20 text-white text-xs sm:text-sm font-semibold transition-all duration-200 active:scale-[0.97] border border-white/20"
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" />
              <span>{phase === 'focus' ? 'Take break' : 'Back to focus'}</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              aria-label="Reset timer"
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/12 backdrop-blur-sm hover:bg-white/20 text-white border border-white/20 transition-all duration-200 active:scale-95"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Complete & Log Strip */}
          <div className="mt-7 pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-white/85">
              <span>Rule: {selectedRule?.projectName ?? 'General Focus'}</span>
              {selectedTeam && (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{selectedTeam.name}</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={onCompleteAndLog}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-white/15 backdrop-blur-sm hover:bg-white/25 text-white text-xs font-semibold transition-all duration-200 active:scale-95 border border-white/15"
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Complete &amp; log session</span>
            </button>
          </div>
        </section>

        {/* Right 5 cols: Noise Shield & Distraction Guard */}
        <div className="lg:col-span-5 space-y-6">
          {/* Ambient Noise Shield */}
          <section
            aria-labelledby="noise-shield-heading"
            className="glass-sand rounded-2xl sm:rounded-3xl p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Headphones className="w-4 h-4 text-[#750D12]" aria-hidden="true" />
                <h2
                  id="noise-shield-heading"
                  className="font-display text-xl font-bold text-[#111317]"
                >
                  Ambient noise shield
                </h2>
              </div>
              <span className="text-xs font-medium text-[#524E45]">
                {soundscape === 'off' ? 'Muted' : 'Active'}
              </span>
            </div>
            <p className="text-xs text-[#4A463E] mb-4">
              Mask hallway chatter and sudden room noises using locally synthesized acoustic noise.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4" role="group" aria-label="Ambient soundscape">
              {SOUNDSCAPES.map((s) => {
                const active = soundscape === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectSoundscape(s.id)}
                    className={`px-3 py-2.5 min-h-[52px] rounded-xl text-left border transition-all duration-200 active:scale-[0.97] ${
                      active
                        ? 'bg-[#750D12] text-white border-[#750D12] shadow-sm'
                        : 'bg-white/45 backdrop-blur-sm text-[#111317] border-white/70 hover:bg-white/75'
                    }`}
                  >
                    <p className="text-xs font-semibold whitespace-nowrap">{s.label}</p>
                    <p className={`text-[11px] ${active ? 'text-white/75' : 'text-[#524E45]'}`}>
                      {s.hint}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 pt-2">
              {soundscape === 'off' ? (
                <VolumeX className="w-4 h-4 text-[#524E45] shrink-0" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#750D12] shrink-0" aria-hidden="true" />
              )}
              <label htmlFor="ambient-volume" className="text-xs font-medium text-[#36332D] shrink-0">
                Volume
              </label>
              <input
                id="ambient-volume"
                type="range"
                min={0}
                max={100}
                value={Math.round(soundVolume * 100)}
                onChange={(e) => onChangeSoundVolume(Number(e.target.value) / 100)}
                className="flex-1 accent-[#750D12]"
              />
              <span className="font-mono tabular-nums text-xs text-[#36332D] w-9 text-right">
                {Math.round(soundVolume * 100)}%
              </span>
            </div>
          </section>

          {/* Distraction Guard & Interruption Alerts */}
          <section
            aria-labelledby="distraction-guard-heading"
            className="glass-sand rounded-2xl sm:rounded-3xl p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <BellRing className="w-4 h-4 text-[#750D12]" aria-hidden="true" />
                <h2
                  id="distraction-guard-heading"
                  className="font-display text-xl font-bold text-[#111317]"
                >
                  Distraction alerts
                </h2>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoTabGuard}
                aria-label="Automatic tab switch distraction detection"
                onClick={onToggleAutoTabGuard}
                className={`relative inline-flex items-center w-11 h-6 rounded-full transition-colors duration-200 ${
                  autoTabGuard ? 'bg-[#750D12]' : 'bg-[#B9B19F]'
                }`}
              >
                <span
                  className={`inline-block w-4 h-4 rounded-full bg-white transition-transform duration-200 ${
                    autoTabGuard ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <p className="text-xs text-[#4A463E] mb-4">
              Automatically alerts you when leaving this tab during an active focus block, or log mobile phone and noise interruptions below.
            </p>

            <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2 mb-5">
              <button
                type="button"
                onClick={() =>
                  onTriggerDistraction(
                    'phone',
                    'Mobile phone pickup detected during study window — place phone face-down.'
                  )
                }
                className="glass-frost-control inline-flex items-center justify-center sm:justify-start gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl hover:bg-white text-[#111317] text-xs font-semibold transition-all duration-150 active:scale-[0.97]"
              >
                <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Log phone alert</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onTriggerDistraction(
                    'noise',
                    'Unexpected background noise spike logged — consider enabling Library Warmth.'
                  )
                }
                className="glass-frost-control inline-flex items-center justify-center sm:justify-start gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl hover:bg-white text-[#111317] text-xs font-semibold transition-all duration-150 active:scale-[0.97]"
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Log noise alert</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onTriggerDistraction(
                    'website',
                    'Blocked attempt to visit instagram.com during active lock window.'
                  )
                }
                className="glass-frost-control inline-flex items-center justify-center sm:justify-start gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl hover:bg-white text-[#111317] text-xs font-semibold transition-all duration-150 active:scale-[0.97]"
              >
                <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Test site block</span>
              </button>
            </div>

            {/* Recent Alert Feed */}
            <div className="border-t border-black/10 pt-4">
              <p className="text-xs font-semibold text-[#36332D] mb-2.5">
                Recent distraction alerts ({alerts.length})
              </p>
              {alerts.length === 0 ? (
                <p className="text-xs text-[#5A554B]">
                  No interruptions recorded yet. Keep your focus streak going.
                </p>
              ) : (
                <ul className="divide-y divide-black/10 text-xs">
                  {alerts.slice(0, 4).map((al) => (
                    <li key={al.id} className="py-2.5 flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-[#111317]">{al.detail}</p>
                        <p className="text-[11px] text-[#5A554B] mt-0.5">
                          {al.day} · {al.timestamp} · {al.ruleName}
                        </p>
                      </div>
                      <span className="font-mono text-[11px] uppercase text-[#750D12] font-semibold shrink-0">
                        {al.source}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
