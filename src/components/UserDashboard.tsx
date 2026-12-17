import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Globe,
  Lock,
  LogOut,
  Megaphone,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { WorkspaceDataset } from '../data/demoSeed';
import type { FocusMode, PersonalBlockerState, RuleCategory, UserProfile, UserRole } from '../types/platform';
import {
  CATEGORY_LABELS,
  QUICK_BLOCK_APPS,
  formatDateIST,
  formatDateTimeIST,
  getStrictLockStatusForGroup,
  isScheduleActiveAt,
  isSessionActiveAt,
  parseExtraDomainsInput,
} from '../utils/platformLogic';

interface UserDashboardProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isSandbox: boolean;
  currentUser: UserProfile;
  dataset: WorkspaceDataset;
  onSwitchSandboxRole: (role: UserRole) => void;
  onBackHome: () => void;
  onLogout: () => void;
  onLogPomodoroSession: (durationMinutes: number, mode: FocusMode, strictLocked: boolean) => Promise<void>;
  onSubmitUnblockRequest: (domain: string, reason: string) => Promise<void>;
  onTestUrlAttempt: (
    url: string,
    personalBlockedDomains?: string[]
  ) => Promise<{ blocked: boolean; reason: string; domain: string } | null>;
}

const MODE_PRESETS: Record<FocusMode, { label: string; minutes: number }> = {
  pomodoro: { label: 'Pomodoro (25m)', minutes: 25 },
  deep_study: { label: 'Deep Study (50m)', minutes: 50 },
  sprint: { label: 'Sprint (15m)', minutes: 15 },
  custom: { label: 'Custom', minutes: 35 },
};

const DEFAULT_PERSONAL_BLOCKER: PersonalBlockerState = {
  domains: ['instagram.com', 'youtube.com'],
  durationMinutes: 45,
  strictLock: false,
  active: false,
  startedAt: '',
  endsAt: '',
};

function loadPersonalBlocker(uid: string): PersonalBlockerState {
  try {
    const raw = localStorage.getItem(`mindspace_personal_blocker_${uid}`);
    if (!raw) return DEFAULT_PERSONAL_BLOCKER;
    const parsed = JSON.parse(raw) as Partial<PersonalBlockerState>;
    const endsMs = parsed.endsAt ? Date.parse(parsed.endsAt) : 0;
    const stillActive = Boolean(parsed.active && endsMs > Date.now());
    return {
      domains: Array.isArray(parsed.domains) ? parsed.domains.map(String) : DEFAULT_PERSONAL_BLOCKER.domains,
      durationMinutes: Math.max(1, Math.min(480, Number(parsed.durationMinutes) || 45)),
      strictLock: Boolean(parsed.strictLock),
      active: stillActive,
      startedAt: stillActive && parsed.startedAt ? parsed.startedAt : '',
      endsAt: stillActive && parsed.endsAt ? parsed.endsAt : '',
    };
  } catch {
    return DEFAULT_PERSONAL_BLOCKER;
  }
}

export const UserDashboard: React.FC<UserDashboardProps> = ({
  theme,
  onToggleTheme,
  isSandbox,
  currentUser,
  dataset,
  onSwitchSandboxRole,
  onBackHome,
  onLogout,
  onLogPomodoroSession,
  onSubmitUnblockRequest,
  onTestUrlAttempt,
}) => {
  const userGroup = dataset.groups.find((g) => g.id === currentUser.groupId);
  const groupId = currentUser.groupId || 'all';

  const activeSession = dataset.sessions.find(
    (s) => isSessionActiveAt(s) && (s.groupId === groupId || s.groupId === 'all')
  );
  const activeSchedules = dataset.schedules.filter(
    (sch) => (sch.groupId === groupId || sch.groupId === 'all') && isScheduleActiveAt(sch)
  );
  const strictStatus = getStrictLockStatusForGroup(groupId, dataset.sessions, dataset.schedules);
  const activeRules = dataset.rules.filter(
    (r) => r.enabled && (r.groupId === 'all' || r.groupId === groupId)
  );
  const relevantAnnouncements = dataset.announcements.filter(
    (a) => a.groupId === 'all' || a.groupId === groupId
  );
  const myRequests = dataset.unblockRequests.filter((r) => r.userId === currentUser.uid);
  const myFocusLogs = dataset.focusLogs.filter((f) => f.userId === currentUser.uid);
  const myBlockedCount = dataset.blockLogs.filter((b) => b.userId === currentUser.uid).length;

  const [focusMode, setFocusMode] = useState<FocusMode>('pomodoro');
  const [customMinutes, setCustomMinutes] = useState<number>(35);
  const [personalStrictLock, setPersonalStrictLock] = useState<boolean>(dataset.organization.strictLockDefault);
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(MODE_PRESETS.pomodoro.minutes * 60);

  const activeModeMinutes = focusMode === 'custom' ? customMinutes : MODE_PRESETS[focusMode].minutes;
  const timerLocked = running && (strictStatus.locked || personalStrictLock);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          void onLogPomodoroSession(activeModeMinutes, focusMode, strictStatus.locked || personalStrictLock);
          return activeModeMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeModeMinutes, focusMode, onLogPomodoroSession, personalStrictLock, running, strictStatus.locked]);

  const handleSelectMode = (nextMode: FocusMode) => {
    if (timerLocked) return;
    setRunning(false);
    setFocusMode(nextMode);
    const nextMins = nextMode === 'custom' ? customMinutes : MODE_PRESETS[nextMode].minutes;
    setSecondsLeft(nextMins * 60);
  };

  const handleCustomMinutesChange = (rawMins: number) => {
    const clamped = Math.max(1, Math.min(240, Math.floor(rawMins) || 1));
    setCustomMinutes(clamped);
    if (!running && !timerLocked) {
      setFocusMode('custom');
      setSecondsLeft(clamped * 60);
    }
  };

  const handleReset = () => {
    if (timerLocked) return;
    setRunning(false);
    setSecondsLeft(activeModeMinutes * 60);
  };

  const handleCompleteNow = async () => {
    if (timerLocked) return;
    setRunning(false);
    await onLogPomodoroSession(activeModeMinutes, focusMode, strictStatus.locked || personalStrictLock);
    setSecondsLeft(activeModeMinutes * 60);
  };

  // Personal Custom Blocker (Extra Apps & Domains + Custom Block Duration)
  const [blockerState, setBlockerState] = useState<PersonalBlockerState>(() => loadPersonalBlocker(currentUser.uid));
  const [customAppInput, setCustomAppInput] = useState('');
  const [blockerError, setBlockerError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setBlockerState(loadPersonalBlocker(currentUser.uid));
  }, [currentUser.uid]);

  useEffect(() => {
    try {
      localStorage.setItem(`mindspace_personal_blocker_${currentUser.uid}`, JSON.stringify(blockerState));
    } catch {
      // Ignore storage quota issues
    }
  }, [blockerState, currentUser.uid]);

  useEffect(() => {
    if (!blockerState.active) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (blockerState.endsAt && Date.parse(blockerState.endsAt) <= now) {
        setBlockerState((prev) => ({ ...prev, active: false, startedAt: '', endsAt: '' }));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [blockerState.active, blockerState.endsAt]);

  const blockerRemainingSec = blockerState.active && blockerState.endsAt
    ? Math.max(0, Math.floor((Date.parse(blockerState.endsAt) - nowMs) / 1000))
    : 0;
  const blockerIsActive = blockerState.active && blockerRemainingSec > 0;
  const blockerLocked = blockerIsActive && (blockerState.strictLock || strictStatus.locked);
  const activePersonalDomains = blockerIsActive ? blockerState.domains : [];

  const handleTogglePersonalApp = (domain: string) => {
    if (blockerLocked) return;
    setBlockerError('');
    setBlockerState((prev) => ({
      ...prev,
      domains: prev.domains.includes(domain)
        ? prev.domains.filter((d) => d !== domain)
        : [...prev.domains, domain].slice(0, 50),
    }));
  };

  const handleAddPersonalDomains = () => {
    if (blockerLocked) return;
    setBlockerError('');
    const parsed = parseExtraDomainsInput(customAppInput);
    if (parsed.length === 0) {
      setBlockerError('Enter valid domain(s) such as spotify.com, twitch.tv.');
      return;
    }
    setBlockerState((prev) => ({
      ...prev,
      domains: [...new Set([...prev.domains, ...parsed])].slice(0, 50),
    }));
    setCustomAppInput('');
  };

  const handleStartPersonalBlocker = () => {
    setBlockerError('');
    const pendingParsed = customAppInput.trim() ? parseExtraDomainsInput(customAppInput) : [];
    const finalDomains = [...new Set([...blockerState.domains, ...pendingParsed])].slice(0, 50);
    if (finalDomains.length === 0) {
      setBlockerError('Select or add at least one app or domain before starting your custom block.');
      return;
    }
    const mins = Math.max(1, Math.min(480, Number(blockerState.durationMinutes) || 30));
    const startMs = Date.now();
    const endsIso = new Date(startMs + mins * 60000).toISOString();
    setNowMs(startMs);
    setCustomAppInput('');
    setBlockerState((prev) => ({
      ...prev,
      domains: finalDomains,
      durationMinutes: mins,
      active: true,
      startedAt: new Date(startMs).toISOString(),
      endsAt: endsIso,
    }));
  };

  const handleStopPersonalBlocker = () => {
    if (blockerLocked) return;
    setBlockerState((prev) => ({ ...prev, active: false, startedAt: '', endsAt: '' }));
  };

  const [reqDomain, setReqDomain] = useState('');
  const [reqReason, setReqReason] = useState('');
  const [reqError, setReqError] = useState('');

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqError('');
    if (reqDomain.trim().length < 3) {
      setReqError('Enter a valid website domain.');
      return;
    }
    if (reqReason.trim().length < 4) {
      setReqError('Please explain why this site is needed for your lab or work.');
      return;
    }
    await onSubmitUnblockRequest(reqDomain, reqReason);
    setReqDomain('');
    setReqReason('');
  };

  const [testUrl, setTestUrl] = useState('https://hotstar.com');
  const [testResult, setTestResult] = useState<{ blocked: boolean; reason: string; domain: string } | null>(null);

  const handleCheckUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onTestUrlAttempt(testUrl, activePersonalDomains);
    if (res) setTestResult(res);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const focusHours = useMemo(() => (currentUser.totalFocusMinutes / 60).toFixed(1), [currentUser.totalFocusMinutes]);

  return (
    <div className="min-h-screen ms-parchment-bg text-[#1A1312] dark:text-[#F2EAD9]">
      <header className="border-b border-[#AFA58F] dark:border-[#3A2C2B] bg-[#C8C3B6] dark:bg-[#1E1717]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#9E947E] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#271E1E] hover:bg-[#DFD9CA] dark:hover:bg-[#332626] text-xs font-semibold text-[#1A1312] dark:text-[#F2EAD9] shrink-0 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <span className="w-7 h-7 rounded-lg bg-[#6F0B0E] text-[#FAF5EB] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="font-display font-bold text-base truncate">
                MindSpace<span className="hidden sm:inline"> · {dataset.organization.name}</span>
              </p>
              <p className="text-xs text-[#4F443C] dark:text-[#BEB29D] truncate">
                {currentUser.name}
                <span className="hidden sm:inline"> · {userGroup?.name ?? 'General Workspace'}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isSandbox ? (
              <button
                type="button"
                onClick={() => onSwitchSandboxRole('admin')}
                className="px-3.5 py-1.5 rounded-full border border-[#9E937C] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#271E1E] text-xs font-semibold hover:bg-[#DFD9CA] dark:hover:bg-[#332626]"
              >
                Admin View
              </button>
            ) : null}
            <button
              type="button"
              aria-label="Toggle light or dark theme"
              onClick={onToggleTheme}
              className="w-9 h-9 rounded-full border border-[#9E947E] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#2A2020] flex items-center justify-center"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-[#6F0B0E] dark:text-[#F49F9F] hover:bg-[#6F0B0E]/10"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Session Status Banner (Crimson Featured Card when Strict Lock active) */}
        <section
          className={`rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            strictStatus.locked
              ? 'ms-crimson-panel text-[#FAF5EB]'
              : 'ms-glass-card'
          }`}
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-xs font-semibold uppercase tracking-wide ${
                  strictStatus.locked ? 'text-[#E8D7C8]' : 'text-[#5D5247] dark:text-[#BEB29D]'
                }`}
              >
                Current Session Status
              </span>
              {strictStatus.locked ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E3E1DB] text-[#181211] font-mono text-[11px] font-semibold">
                  <Lock className="w-3 h-3" /> STRICT LOCK
                </span>
              ) : null}
              {dataset.organization.whitelistMode ? (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-200/90 text-amber-950 text-[11px] font-semibold">
                  Whitelist Mode
                </span>
              ) : null}
            </div>
            <h1 className="text-2xl font-display font-bold">
              {activeSession
                ? activeSession.title
                : activeSchedules.length > 0
                ? `${activeSchedules[0].name} (${activeSchedules[0].startTime}–${activeSchedules[0].endTime} IST)`
                : 'Self-Directed Focus Window'}
            </h1>
            <p className={`text-xs ${strictStatus.locked ? 'text-[#EFE4D4]/90' : 'text-[#4D433B] dark:text-[#C7BBA4]'}`}>
              {strictStatus.locked
                ? strictStatus.reason
                : 'Standard focus policies apply (IST · Asia/Kolkata). Use the Pomodoro timer below to log study sprints.'}
            </p>
          </div>

          <div className={`font-mono text-xs shrink-0 ${strictStatus.locked ? 'text-[#EFE4D4]' : 'text-[#4D433B] dark:text-[#C7BBA4]'}`}>
            Org Code: <strong>{dataset.organization.orgCode}</strong>
          </div>
        </section>

        {/* Personal Stats & Streak */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="ms-glass-card rounded-3xl p-4">
            <div className="flex items-center justify-between text-xs text-[#594E45] dark:text-[#BEB29D]">
              <span>Focus Streak</span>
              <Flame className="w-4 h-4 text-[#6F0B0E] dark:text-[#F09E9E]" />
            </div>
            <p className="text-2xl font-display font-bold tabular-nums mt-1">{currentUser.streakDays} days</p>
          </div>
          <div className="ms-glass-card rounded-3xl p-4">
            <p className="text-xs text-[#594E45] dark:text-[#BEB29D]">Total Focus Time</p>
            <p className="text-2xl font-display font-bold tabular-nums mt-1">{focusHours}h</p>
          </div>
          <div className="ms-glass-card rounded-3xl p-4">
            <p className="text-xs text-[#594E45] dark:text-[#BEB29D]">Pomodoros Logged</p>
            <p className="text-2xl font-display font-bold tabular-nums mt-1">{currentUser.sessionsCompleted}</p>
          </div>
          <div className="ms-glass-card rounded-3xl p-4">
            <p className="text-xs text-[#594E45] dark:text-[#BEB29D]">Distractions Blocked</p>
            <p className="text-2xl font-display font-bold tabular-nums mt-1">{myBlockedCount}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Focus Timer (Pomodoro) */}
          <section className="lg:col-span-6 ms-glass-card rounded-3xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-display font-bold">Pomodoro Focus Timer</h2>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={strictStatus.locked || personalStrictLock}
                  disabled={strictStatus.locked || running}
                  onChange={(e) => setPersonalStrictLock(e.target.checked)}
                  className="rounded border-[#9E947E] text-[#6F0B0E]"
                />
                <span>Strict Lock</span>
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(MODE_PRESETS) as FocusMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={timerLocked}
                  onClick={() => handleSelectMode(m)}
                  className={`py-2 px-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    focusMode === m
                      ? 'bg-[#6F0B0E] text-[#FAF5EB]'
                      : 'bg-[#E2DCCB] dark:bg-[#2B2020] text-[#2A201D] dark:text-[#E7DEC9] disabled:opacity-50'
                  }`}
                >
                  {m === 'custom' ? `Custom (${customMinutes}m)` : MODE_PRESETS[m].label}
                </button>
              ))}
            </div>

            {focusMode === 'custom' ? (
              <div className="rounded-2xl border border-[#BFB49D] dark:border-[#3E2E2E] bg-[#EAE6DC]/80 dark:bg-[#191212] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="custom-focus-mins" className="text-xs font-semibold">
                    Custom Focus Duration (1–240 min)
                  </label>
                  <input
                    id="custom-focus-mins"
                    type="number"
                    min={1}
                    max={240}
                    disabled={timerLocked || running}
                    value={customMinutes}
                    onChange={(e) => handleCustomMinutesChange(Number(e.target.value))}
                    className="w-24 px-3 py-1.5 rounded-full border border-[#B5AA92] dark:border-[#493736] bg-white dark:bg-[#261B1B] font-mono text-xs text-center disabled:opacity-50"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[10, 20, 35, 45, 60, 90, 120].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      disabled={timerLocked || running}
                      onClick={() => handleCustomMinutesChange(mins)}
                      className={`px-2.5 py-1 rounded-full font-mono text-[11px] font-semibold transition-colors ${
                        customMinutes === mins
                          ? 'bg-[#6F0B0E] text-[#FAF5EB]'
                          : 'bg-[#DFD7C4] dark:bg-[#2A1F1F] hover:bg-[#D2C8B2] disabled:opacity-50'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="py-8 rounded-3xl bg-[#6F0B0E] text-[#FAF5EB] text-center shadow-inner">
              <p className="font-mono text-5xl sm:text-6xl font-bold tabular-nums tracking-tight">
                {mm}:{ss}
              </p>
              <p className="text-xs text-[#E8D7C8] mt-2">
                {timerLocked
                  ? 'Strict Lock active: Pause & Reset disabled until timer completes.'
                  : running
                  ? 'Focusing — completion saves automatically to Firestore'
                  : 'Ready to start focus sprint'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {!running ? (
                <button
                  type="button"
                  onClick={() => setRunning(true)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] text-[#FAF5EB] text-xs font-semibold"
                >
                  <Play className="w-4 h-4" />
                  <span>Start</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={timerLocked}
                  onClick={() => setRunning(false)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-[#9E937C] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#271E1E] disabled:opacity-40 text-xs font-semibold"
                >
                  <Pause className="w-4 h-4" />
                  <span>Pause</span>
                </button>
              )}

              <button
                type="button"
                disabled={timerLocked}
                onClick={handleReset}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#9E937C] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#271E1E] disabled:opacity-40 text-xs font-semibold"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                disabled={timerLocked}
                onClick={handleCompleteNow}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-800 hover:bg-emerald-900 disabled:opacity-40 text-white text-xs font-semibold"
              >
                <span>Complete & Log</span>
              </button>
            </div>

            {myFocusLogs.length > 0 ? (
              <div className="pt-3 border-t border-[#BFB49D] dark:border-[#3E2E2E]">
                <p className="text-xs font-semibold mb-2">
                  Recent Saved Focus Logs ({myFocusLogs.length})
                </p>
                <div className="space-y-1.5">
                  {myFocusLogs.slice(0, 3).map((fl) => (
                    <div key={fl.id} className="flex items-center justify-between text-xs text-[#594E45] dark:text-[#BEB29D]">
                      <span className="capitalize">{fl.mode.replace('_', ' ')} · {fl.durationMinutes} min</span>
                      <span className="font-mono tabular-nums">{formatDateIST(fl.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          {/* Active Rules + Policy Tester */}
          <section className="lg:col-span-6 ms-glass-card rounded-3xl p-6 space-y-5">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-[#6F0B0E] dark:text-[#F09E9E]" />
              <h2 className="text-xl font-display font-bold">Active Group Rules</h2>
            </div>

            {dataset.organization.whitelistMode ? (
              <div className="rounded-2xl bg-amber-100/80 dark:bg-amber-950/40 border border-amber-700/30 p-4 text-xs">
                <p className="font-semibold text-amber-950 dark:text-amber-300 mb-2">
                  Whitelist Mode Active — Only these domains are permitted:
                </p>
                <div className="flex flex-wrap gap-2 font-mono">
                  {dataset.organization.allowedDomains.map((d) => (
                    <span key={d} className="px-2.5 py-1 rounded-full bg-white/90 dark:bg-[#231A1A] border border-amber-700/20">
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {blockerIsActive ? (
              <div className="rounded-2xl bg-[#6F0B0E] text-[#FAF5EB] px-4 py-3 text-xs flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    Personal Custom Blocker Active · {blockerState.domains.length} domains blocked
                  </p>
                  <p className="text-[11px] text-[#E8D7C8] truncate max-w-xs sm:max-w-md">
                    {blockerState.domains.join(', ')}
                  </p>
                </div>
                <span className="font-mono font-bold tabular-nums shrink-0">
                  {String(Math.floor(blockerRemainingSec / 60)).padStart(2, '0')}:
                  {String(blockerRemainingSec % 60).padStart(2, '0')}
                </span>
              </div>
            ) : null}

            <div className="divide-y divide-[#C6BBA4] dark:divide-[#3E2E2E] max-h-80 overflow-y-auto pr-1">
              {activeRules.length === 0 ? (
                <p className="text-sm text-[#594E45] dark:text-[#BEB29D] py-4">No block rules assigned to your group.</p>
              ) : (
                activeRules.map((r) => (
                  <div key={r.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div>
                        <span className="font-mono font-semibold">
                          {r.type === 'category' ? CATEGORY_LABELS[r.value as RuleCategory] ?? r.value : r.value}
                        </span>
                        <span className="text-[#594E45] dark:text-[#BEB29D] ml-2 capitalize">({r.type})</span>
                      </div>
                      {r.domains && r.domains.length > 0 ? (
                        <p className="font-mono text-[11px] text-[#594E45] dark:text-[#BEB29D] mt-1 truncate">
                          {r.domains.join(', ')}
                        </p>
                      ) : null}
                    </div>
                    <span
                      className={`font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${
                        r.mode === 'block'
                          ? 'bg-[#6F0B0E]/12 text-[#6F0B0E] dark:bg-[#6F0B0E]/40 dark:text-[#F6B5B5]'
                          : 'bg-emerald-700/15 text-emerald-800 dark:text-emerald-400'
                      }`}
                    >
                      {r.mode === 'block' ? 'Blocked' : 'Allowed'}
                    </span>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleCheckUrl} className="pt-4 border-t border-[#BFB49D] dark:border-[#3E2E2E] space-y-2.5">
              <label htmlFor="check-url" className="block text-xs font-semibold">
                Test URL Against Active Policy & Custom Blocker
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Globe className="w-4 h-4 text-[#73675A] absolute left-3.5 top-2.5" />
                  <input
                    id="check-url"
                    type="text"
                    value={testUrl}
                    onChange={(e) => setTestUrl(e.target.value)}
                    placeholder="https://hotstar.com"
                    className="w-full pl-9 pr-3 py-2 rounded-full border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] text-[#FAF5EB] text-xs font-semibold shrink-0"
                >
                  Check URL
                </button>
              </div>
              {testResult ? (
                <p
                  className={`text-xs font-semibold ${
                    testResult.blocked ? 'text-[#6F0B0E] dark:text-[#F49F9F]' : 'text-emerald-800 dark:text-emerald-400'
                  }`}
                >
                  {testResult.blocked ? `Blocked by MindSpace (${testResult.reason})` : `Allowed (${testResult.reason})`}
                </p>
              ) : null}
            </form>
          </section>
        </div>

        {/* Personal Custom Blocker & Extra Apps Section */}
        <section className="ms-crimson-panel rounded-3xl p-6 text-[#FAF5EB] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <ShieldBan className="w-5 h-5 text-[#F4D9C7]" />
                <h2 className="text-xl font-display font-bold">Personal Custom Blocker & Extra Apps</h2>
              </div>
              <p className="text-xs text-[#E8D7C8] mt-1">
                Pick extra apps or add custom domains and set your own block duration for distraction-free study or deep work.
              </p>
            </div>
            {blockerIsActive ? (
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#E3E1DB] text-[#181211] font-mono text-xs font-bold tabular-nums w-fit">
                {blockerLocked ? <Lock className="w-3.5 h-3.5" /> : null}
                <span>
                  ACTIVE · {String(Math.floor(blockerRemainingSec / 60)).padStart(2, '0')}:
                  {String(blockerRemainingSec % 60).padStart(2, '0')}
                </span>
              </span>
            ) : null}
          </div>

          {blockerError ? <p className="text-xs text-[#FFD2D2] font-medium">{blockerError}</p> : null}

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs text-[#EFE4D4]">
              <span className="font-semibold">Quick-Add Popular Apps & Sites</span>
              <span className="font-mono text-[11px]">{blockerState.domains.length} / 50 selected</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_BLOCK_APPS.map((app) => {
                const selected = blockerState.domains.includes(app.domain);
                return (
                  <button
                    key={app.id}
                    type="button"
                    disabled={blockerLocked}
                    aria-pressed={selected}
                    onClick={() => handleTogglePersonalApp(app.domain)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'bg-[#E3E1DB] text-[#181211] shadow-xs'
                        : 'bg-white/12 hover:bg-white/22 text-[#FAF5EB]'
                    } disabled:opacity-50`}
                  >
                    {selected ? `✓ ${app.label}` : `+ ${app.label}`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-6 space-y-1.5">
              <label htmlFor="personal-extra-domains" className="block text-xs font-medium text-[#EFE4D4]">
                Add Extra Custom Domains / Apps
              </label>
              <div className="flex gap-2">
                <input
                  id="personal-extra-domains"
                  type="text"
                  disabled={blockerLocked}
                  value={customAppInput}
                  onChange={(e) => setCustomAppInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPersonalDomains();
                    }
                  }}
                  placeholder="e.g., spotify.com, twitch.tv, chess.com"
                  className="flex-1 px-3.5 py-2 rounded-full bg-[#D7D9DC] text-[#1A1414] placeholder:text-[#5B5550] text-xs sm:text-sm disabled:opacity-60"
                />
                <button
                  type="button"
                  disabled={blockerLocked}
                  onClick={handleAddPersonalDomains}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/18 hover:bg-white/28 disabled:opacity-50 text-[#FAF5EB] text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add App</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-3 space-y-1.5">
              <label htmlFor="personal-block-duration" className="block text-xs font-medium text-[#EFE4D4]">
                Custom Block Duration (min)
              </label>
              <input
                id="personal-block-duration"
                type="number"
                min={1}
                max={480}
                disabled={blockerLocked}
                value={blockerState.durationMinutes}
                onChange={(e) =>
                  setBlockerState((prev) => ({
                    ...prev,
                    durationMinutes: Math.max(1, Math.min(480, Number(e.target.value) || 30)),
                  }))
                }
                className="w-full px-3.5 py-2 rounded-full bg-[#D7D9DC] text-[#1A1414] font-mono text-sm disabled:opacity-60"
              />
            </div>

            <div className="lg:col-span-3 flex flex-wrap items-center gap-1.5">
              {[15, 30, 45, 60, 120].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={blockerLocked}
                  onClick={() => setBlockerState((prev) => ({ ...prev, durationMinutes: mins }))}
                  className={`px-3 py-2 rounded-full font-mono text-xs font-semibold transition-colors ${
                    blockerState.durationMinutes === mins
                      ? 'bg-[#E3E1DB] text-[#181211]'
                      : 'bg-white/15 hover:bg-white/25 text-[#FAF5EB]'
                  } disabled:opacity-50`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          {blockerState.domains.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {blockerState.domains.map((dom) => (
                <button
                  key={dom}
                  type="button"
                  disabled={blockerLocked}
                  aria-label={`Remove ${dom} from custom blocker`}
                  onClick={() => handleTogglePersonalApp(dom)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/25 hover:bg-black/40 disabled:opacity-60 text-[#FAF5EB] font-mono text-xs"
                >
                  <span>{dom}</span>
                  {!blockerLocked ? <span aria-hidden="true">×</span> : null}
                </button>
              ))}
            </div>
          ) : null}

          <div className="pt-2 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer text-[#EFE4D4]">
              <input
                type="checkbox"
                disabled={blockerLocked}
                checked={blockerState.strictLock}
                onChange={(e) => setBlockerState((prev) => ({ ...prev, strictLock: e.target.checked }))}
                className="rounded border-white/40 text-[#181211]"
              />
              <span>Strict Lock custom block (cannot stop or remove sites until countdown finishes)</span>
            </label>

            <div className="flex items-center gap-2">
              {blockerIsActive ? (
                <>
                  <button
                    type="button"
                    disabled={blockerLocked}
                    onClick={handleStopPersonalBlocker}
                    className="px-5 py-2.5 rounded-full bg-black/30 hover:bg-black/45 disabled:opacity-45 text-[#FAF5EB] text-xs font-semibold"
                  >
                    {blockerLocked ? 'Locked Until Timer Ends' : 'Stop Custom Block'}
                  </button>
                  <button
                    type="button"
                    disabled={blockerLocked}
                    onClick={handleStartPersonalBlocker}
                    className="px-5 py-2.5 rounded-full bg-[#E3E1DB] hover:bg-white disabled:opacity-45 text-[#181211] text-xs font-semibold"
                  >
                    Update Duration ({blockerState.durationMinutes}m)
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleStartPersonalBlocker}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#E3E1DB] hover:bg-white text-[#181211] text-xs font-semibold shadow-xs"
                >
                  <ShieldBan className="w-4 h-4" />
                  <span>Start Custom Block ({blockerState.durationMinutes}m)</span>
                </button>
              )}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Request Unblock Form */}
          <section className="lg:col-span-6 ms-glass-card rounded-3xl p-6 space-y-4">
            <h2 className="text-xl font-display font-bold">Request Site Unblock</h2>
            <p className="text-xs text-[#4D433B] dark:text-[#C7BBA4]">
              Need an academic reference or work portal unblocked during a session? Send a request to your admin.
            </p>
            {reqError ? <p className="text-xs text-[#6F0B0E] dark:text-[#F49F9F]">{reqError}</p> : null}

            <form onSubmit={handleRequestSubmit} className="space-y-3">
              <div>
                <label htmlFor="req-domain" className="block text-xs font-semibold mb-1">Website / Domain</label>
                <input
                  id="req-domain"
                  type="text"
                  value={reqDomain}
                  onChange={(e) => setReqDomain(e.target.value)}
                  placeholder="e.g., nptel.ac.in"
                  className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm"
                />
              </div>
              <div>
                <label htmlFor="req-reason" className="block text-xs font-semibold mb-1">Reason</label>
                <textarea
                  id="req-reason"
                  rows={2}
                  value={reqReason}
                  onChange={(e) => setReqReason(e.target.value)}
                  placeholder="Explain why you need access..."
                  className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] text-[#FAF5EB] text-xs font-semibold"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Request</span>
              </button>
            </form>

            {myRequests.length > 0 ? (
              <div className="pt-3 border-t border-[#BFB49D] dark:border-[#3E2E2E] space-y-2">
                <p className="text-xs font-semibold">Your Requests</p>
                {myRequests.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 text-xs py-1">
                    <div>
                      <span className="font-mono font-medium">{r.domain}</span>
                      <span className="text-[11px] text-[#695D53] dark:text-[#9E917C] ml-2">
                        {formatDateTimeIST(r.createdAt)}
                      </span>
                    </div>
                    <span
                      className={`font-semibold capitalize shrink-0 ${
                        r.status === 'approved'
                          ? 'text-emerald-800 dark:text-emerald-400'
                          : r.status === 'denied'
                          ? 'text-[#6F0B0E] dark:text-[#F49F9F]'
                          : 'text-amber-800 dark:text-amber-400'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          {/* Announcements */}
          <section className="lg:col-span-6 ms-glass-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#6F0B0E] dark:text-[#F09E9E]" />
              <h2 className="text-xl font-display font-bold">Lab Announcements</h2>
            </div>

            {relevantAnnouncements.length === 0 ? (
              <p className="text-sm text-[#594E45] dark:text-[#BEB29D] py-8 text-center">
                No announcements posted for your group yet.
              </p>
            ) : (
              <div className="space-y-3">
                {relevantAnnouncements.map((a) => (
                  <article
                    key={a.id}
                    className="rounded-2xl border border-[#BFB49D] dark:border-[#3E2E2E] bg-[#EAE6DC]/80 dark:bg-[#191212] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold">{a.title}</h3>
                      {a.priority === 'important' ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#6F0B0E] text-[#FAF5EB] text-[10px] font-semibold">
                          Important
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-[#4D433B] dark:text-[#C7BBA4] mt-1.5 leading-relaxed">{a.message}</p>
                    <p className="text-[11px] text-[#695D53] dark:text-[#9E917C] mt-2">
                      Posted by {a.authorName} · {formatDateTimeIST(a.createdAt)}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};
