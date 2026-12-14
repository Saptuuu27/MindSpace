import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BlockRule,
  DayKey,
  DistractionAlert,
  DistractionSource,
  MindSpaceState,
  NavTab,
  SoundscapeId,
  TimerPreset,
} from './types/mindspace';
import { INITIAL_STATE, TIMER_PRESETS } from './data/seedData';
import {
  computeDailyProductivityHours,
  getCurrentDayKey,
  getNextTimerPhase,
  loadPersistedState,
  savePersistedState,
} from './utils/mindspaceLogic';
import { soundEngine } from './utils/soundEngine';
import { Navbar } from './components/Navbar';
import { BlockRuleEditor } from './components/BlockRuleEditor';
import { WeeklyScheduleStrip } from './components/WeeklyScheduleStrip';
import { ProductivityChart } from './components/ProductivityChart';
import { FocusTimerView } from './components/FocusTimerView';
import { BlockedAppsView } from './components/BlockedAppsView';
import { TeamsView } from './components/TeamsView';
import { ProductivityView } from './components/ProductivityView';

const SEED_SESSION_IDS = new Set(INITIAL_STATE.sessions.map((s) => s.id));

export default function App() {
  const [state, setState] = useState<MindSpaceState>(() =>
    loadPersistedState(INITIAL_STATE)
  );
  const [activeTab, setActiveTab] = useState<NavTab>('schedules');
  const [editingRule, setEditingRule] = useState<BlockRule | null>(null);
  const [preselectedDay, setPreselectedDay] = useState<DayKey | null>(null);

  // Study Timer State (lives at root so sessions continue ticking across tabs)
  const [presetId, setPresetId] = useState<TimerPreset['id']>('pomodoro');
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [timerPhase, setTimerPhase] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [cyclesCompleted, setCyclesCompleted] = useState(0);
  const [sessionGoal, setSessionGoal] = useState('Morning Studio Deep Focus');
  const [selectedRuleId, setSelectedRuleId] = useState<string>(
    () => state.rules[0]?.id ?? ''
  );
  const [sessionDistractions, setSessionDistractions] = useState(0);
  const [autoTabGuard, setAutoTabGuard] = useState(true);
  const [soundscape, setSoundscape] = useState<SoundscapeId>('off');
  const [soundVolume, setSoundVolume] = useState(0.45);
  const [activeAlertBanner, setActiveAlertBanner] = useState<DistractionAlert | null>(null);
  const [lastLoggedNotice, setLastLoggedNotice] = useState('');

  const editorAnchorRef = useRef<HTMLDivElement | null>(null);

  // Persist workspace state to localStorage
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Clean up Web Audio on unmount
  useEffect(() => {
    return () => {
      soundEngine.stopAmbient();
    };
  }, []);

  // Compute daily productivity hours combining seed baseline + newly logged sessions
  const dailyHours = useMemo(
    () =>
      computeDailyProductivityHours(
        state.dailyBaseHours,
        state.sessions,
        SEED_SESSION_IDS
      ),
    [state.dailyBaseHours, state.sessions]
  );

  // Helper to log a focus session
  const recordCompletedSession = (minutes: number, customTitle?: string, customDay?: DayKey) => {
    const activeRule = state.rules.find((r) => r.id === selectedRuleId) ?? state.rules[0];
    const modeMap: Record<TimerPreset['id'], 'Pomodoro' | 'Deep Study' | 'Sprint' | 'Custom'> = {
      pomodoro: 'Pomodoro',
      deep: 'Deep Study',
      sprint: 'Sprint',
      custom: 'Custom',
    };
    const day = customDay ?? getCurrentDayKey();
    const title = (customTitle ?? sessionGoal).trim() || 'Focused Study Session';

    const newSession = {
      id: `sess-${Date.now()}`,
      title,
      day,
      dateISO: new Date().toISOString(),
      durationMinutes: Math.max(1, Math.round(minutes)),
      mode: modeMap[presetId],
      teamId: activeRule?.teamId ?? state.teams[0]?.id ?? 'team-personal',
      distractionsCount: sessionDistractions,
      completed: true,
    };

    setState((prev) => ({
      ...prev,
      sessions: [newSession, ...prev.sessions],
    }));
    setLastLoggedNotice(
      `Logged ${newSession.durationMinutes} min for "${newSession.title}" into Productivity Tracker.`
    );
    setSessionDistractions(0);
  };

  // Helper to trigger a distraction alert
  const triggerDistraction = (source: DistractionSource, detail: string) => {
    const activeRule = state.rules.find((r) => r.id === selectedRuleId) ?? state.rules[0];
    const now = new Date();
    const timeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newAlert: DistractionAlert = {
      id: `alert-${Date.now()}`,
      timestamp: timeLabel,
      day: getCurrentDayKey(now),
      source,
      detail,
      ruleName: activeRule?.projectName ?? 'Focus Session',
      resolved: false,
    };

    setState((prev) => ({
      ...prev,
      alerts: [newAlert, ...prev.alerts],
    }));
    setSessionDistractions((c) => c + 1);
    setActiveAlertBanner(newAlert);
    soundEngine.playAlertChime('distraction');
  };

  // Real browser tab-switch distraction guard when timer is actively running in focus phase
  useEffect(() => {
    if (!timerRunning || timerPhase !== 'focus' || !autoTabGuard) return;

    const handleVisibility = () => {
      if (document.hidden) {
        triggerDistraction(
          'tab-switch',
          'Left MindSpace workspace tab during active focus block — return to keep your streak.'
        );
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [timerRunning, timerPhase, autoTabGuard, selectedRuleId, state.rules]);

  // Countdown tick loop
  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        // Phase completed
        soundEngine.playAlertChime('complete');
        if (timerPhase === 'focus') {
          recordCompletedSession(focusMinutes);
          setCyclesCompleted((c) => c + 1);
        }
        const next = getNextTimerPhase(timerPhase, focusMinutes, breakMinutes);
        setTimerPhase(next.phase);
        return next.seconds;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timerRunning, timerPhase, focusMinutes, breakMinutes, sessionGoal, selectedRuleId, presetId]);

  // Rule CRUD handlers
  const handleSaveRule = (
    ruleData: Omit<BlockRule, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    setState((prev) => {
      if (existingId) {
        return {
          ...prev,
          rules: prev.rules.map((r) =>
            r.id === existingId ? { ...r, ...ruleData } : r
          ),
        };
      }
      const created: BlockRule = {
        ...ruleData,
        id: `rule-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        rules: [...prev.rules, created],
      };
    });
    setEditingRule(null);
    setPreselectedDay(null);
  };

  const handleToggleRuleStrictLock = (ruleId: string) => {
    setState((prev) => ({
      ...prev,
      rules: prev.rules.map((r) =>
        r.id === ruleId ? { ...r, strictLock: !r.strictLock } : r
      ),
    }));
  };

  const handleDeleteRule = (ruleId: string) => {
    setState((prev) => ({
      ...prev,
      rules: prev.rules.filter((r) => r.id !== ruleId),
    }));
    if (editingRule?.id === ruleId) {
      setEditingRule(null);
    }
  };

  const handleEditRule = (rule: BlockRule) => {
    setEditingRule(rule);
    setPreselectedDay(null);
    setActiveTab('schedules');
    editorAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleScheduleDay = (day: DayKey) => {
    setEditingRule(null);
    setPreselectedDay(day);
    editorAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleLaunchRuleInTimer = (rule: BlockRule) => {
    setSelectedRuleId(rule.id);
    setSessionGoal(rule.projectName);
    setActiveTab('timer');
    window.scrollTo(0, 0);
  };

  // Global Domains handlers
  const handleToggleGlobalDomain = (id: string) => {
    setState((prev) => ({
      ...prev,
      globalDomains: prev.globalDomains.map((d) =>
        d.id === id ? { ...d, enabled: !d.enabled } : d
      ),
    }));
  };

  const handleAddGlobalDomain = (name: string, domain: string) => {
    setState((prev) => ({
      ...prev,
      globalDomains: [
        {
          id: `gdom-${Date.now()}`,
          name,
          domain,
          category: 'custom',
          enabled: true,
        },
        ...prev.globalDomains,
      ],
    }));
  };

  const handleDeleteGlobalDomain = (id: string) => {
    setState((prev) => ({
      ...prev,
      globalDomains: prev.globalDomains.filter((d) => d.id !== id),
    }));
  };

  // Teams handlers
  const handleAddTeam = (name: string, description: string) => {
    setState((prev) => ({
      ...prev,
      teams: [
        ...prev.teams,
        {
          id: `team-${Date.now()}`,
          name,
          description,
          memberCountLabel: 1,
          members: [
            {
              id: `mem-${Date.now()}`,
              name: 'You (Team Lead)',
              role: 'Owner',
              email: 'owner@mindspace.io',
              status: 'Available',
              weeklyHours: 0,
            },
          ],
        },
      ],
    }));
  };

  const handleAddMember = (teamId: string, name: string, role: string, email: string) => {
    setState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) =>
        t.id === teamId
          ? {
              ...t,
              memberCountLabel: t.memberCountLabel + 1,
              members: [
                ...t.members,
                {
                  id: `mem-${Date.now()}`,
                  name,
                  role,
                  email,
                  status: 'Available',
                  weeklyHours: 0,
                },
              ],
            }
          : t
      ),
    }));
  };

  const handleRemoveMember = (teamId: string, memberId: string) => {
    setState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) =>
        t.id === teamId
          ? {
              ...t,
              memberCountLabel: Math.max(0, t.memberCountLabel - 1),
              members: t.members.filter((m) => m.id !== memberId),
            }
          : t
      ),
    }));
  };

  // Timer handlers
  const handleSelectPreset = (preset: TimerPreset) => {
    setPresetId(preset.id);
    if (preset.id !== 'custom') {
      setFocusMinutes(preset.focusMinutes);
      setBreakMinutes(preset.breakMinutes);
      setTimerRunning(false);
      setTimerPhase('focus');
      setSecondsLeft(preset.focusMinutes * 60);
    }
  };

  const handleChangeCustomMinutes = (focus: number, brk: number) => {
    setFocusMinutes(focus);
    setBreakMinutes(brk);
    setTimerRunning(false);
    setSecondsLeft((timerPhase === 'focus' ? focus : brk) * 60);
  };

  const handleResetTimer = () => {
    setTimerRunning(false);
    setSecondsLeft((timerPhase === 'focus' ? focusMinutes : breakMinutes) * 60);
  };

  const handleSkipPhase = () => {
    setTimerRunning(false);
    const next = getNextTimerPhase(timerPhase, focusMinutes, breakMinutes);
    setTimerPhase(next.phase);
    setSecondsLeft(next.seconds);
  };

  const handleCompleteAndLog = () => {
    const totalSec = focusMinutes * 60;
    const elapsedMinutes = Math.max(
      Math.round((totalSec - secondsLeft) / 60),
      focusMinutes
    );
    setTimerRunning(false);
    recordCompletedSession(elapsedMinutes);
    setCyclesCompleted((c) => c + 1);
    setTimerPhase('break');
    setSecondsLeft(breakMinutes * 60);
  };

  const handleSelectSoundscape = (id: SoundscapeId) => {
    setSoundscape(id);
    soundEngine.startAmbient(id, soundVolume);
  };

  const handleChangeSoundVolume = (vol: number) => {
    setSoundVolume(vol);
    soundEngine.setVolume(vol);
  };

  const handleDismissAlertBanner = () => {
    if (activeAlertBanner) {
      const targetId = activeAlertBanner.id;
      setState((prev) => ({
        ...prev,
        alerts: prev.alerts.map((a) =>
          a.id === targetId ? { ...a, resolved: true } : a
        ),
      }));
    }
    setActiveAlertBanner(null);
  };

  return (
    <div className="min-h-screen flex flex-col text-[#111317] pb-[64px] lg:pb-0">
      <Navbar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
        timerRunning={timerRunning}
        timerPhase={timerPhase}
        timerSecondsLeft={secondsLeft}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'schedules' && (
              <div>
                <div ref={editorAnchorRef}>
                  <BlockRuleEditor
                    teams={state.teams}
                    editingRule={editingRule}
                    preselectedDay={preselectedDay}
                    onSaveRule={handleSaveRule}
                    onCancelEdit={() => {
                      setEditingRule(null);
                      setPreselectedDay(null);
                    }}
                    onResetToNew={() => {
                      setEditingRule(null);
                      setPreselectedDay(null);
                    }}
                  />
                </div>

                <WeeklyScheduleStrip
                  rules={state.rules}
                  onToggleStrictLock={handleToggleRuleStrictLock}
                  onEditRule={handleEditRule}
                  onDeleteRule={handleDeleteRule}
                  onLaunchRuleInTimer={handleLaunchRuleInTimer}
                  onScheduleDay={handleScheduleDay}
                />

                {/* Bottom Productivity Tracker Preview & CTA matching PDF */}
                <section
                  aria-labelledby="focus-gave-back-heading"
                  className="max-w-[1160px] mx-auto px-3.5 sm:px-8 pt-10 pb-14 sm:pb-16"
                >
                  <h2
                    id="focus-gave-back-heading"
                    className="font-display text-3xl sm:text-4xl font-bold text-[#111317] mb-8 sm:mb-10"
                  >
                    See the focus you gave back
                  </h2>

                  <ProductivityChart dailyHours={dailyHours} showFullWeekDefault={false} />

                  <div className="mt-10 sm:mt-12 flex flex-col items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('timer');
                        window.scrollTo({ top: 0, behavior: 'instant' });
                      }}
                      className="glass-sand px-8 py-3.5 min-h-[48px] rounded-full hover:bg-white/90 text-[#111317] text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#750D12]"
                    >
                      Start a free workspace
                    </button>
                    <p className="text-xs text-[#524E45] text-center">
                      Launches your live study timer, noise shield, and distraction guard.
                    </p>
                  </div>
                </section>
              </div>
            )}

            {activeTab === 'timer' && (
              <FocusTimerView
                rules={state.rules}
                teams={state.teams}
                alerts={state.alerts}
                presetId={presetId}
                focusMinutes={focusMinutes}
                breakMinutes={breakMinutes}
                phase={timerPhase}
                secondsLeft={secondsLeft}
                isRunning={timerRunning}
                cyclesCompleted={cyclesCompleted}
                sessionGoal={sessionGoal}
                selectedRuleId={selectedRuleId}
                sessionDistractions={sessionDistractions}
                autoTabGuard={autoTabGuard}
                soundscape={soundscape}
                soundVolume={soundVolume}
                activeAlertBanner={activeAlertBanner}
                lastLoggedNotice={lastLoggedNotice}
                onSelectPreset={handleSelectPreset}
                onChangeCustomMinutes={handleChangeCustomMinutes}
                onChangeSessionGoal={setSessionGoal}
                onChangeSelectedRule={setSelectedRuleId}
                onToggleRun={() => setTimerRunning((r) => !r)}
                onReset={handleResetTimer}
                onSkipPhase={handleSkipPhase}
                onCompleteAndLog={handleCompleteAndLog}
                onToggleAutoTabGuard={() => setAutoTabGuard((prev) => !prev)}
                onSelectSoundscape={handleSelectSoundscape}
                onChangeSoundVolume={handleChangeSoundVolume}
                onTriggerDistraction={triggerDistraction}
                onDismissAlertBanner={handleDismissAlertBanner}
              />
            )}

            {activeTab === 'blocked-apps' && (
              <BlockedAppsView
                rules={state.rules}
                globalDomains={state.globalDomains}
                onToggleGlobalDomain={handleToggleGlobalDomain}
                onAddGlobalDomain={handleAddGlobalDomain}
                onDeleteGlobalDomain={handleDeleteGlobalDomain}
              />
            )}

            {activeTab === 'teams' && (
              <TeamsView
                teams={state.teams}
                rules={state.rules}
                onAddTeam={handleAddTeam}
                onAddMember={handleAddMember}
                onRemoveMember={handleRemoveMember}
              />
            )}

            {activeTab === 'productivity' && (
              <ProductivityView
                dailyHours={dailyHours}
                sessions={state.sessions}
                alerts={state.alerts}
                onLogManualSession={(title, day, minutes) =>
                  recordCompletedSession(minutes, title, day)
                }
                onStartWorkspaceTimer={() => {
                  setActiveTab('timer');
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-white/40 bg-[#DAD3C3]/65 backdrop-blur-md py-6 px-4 sm:px-8">
        <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[#4A463E]">
          <span>MindSpace · Distraction-free smart study &amp; work environment</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('schedules');
                window.scrollTo({ top: 0, behavior: 'instant' });
              }}
              className="hover:text-[#111317] transition-colors"
            >
              Block schedules
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('timer');
                window.scrollTo({ top: 0, behavior: 'instant' });
              }}
              className="hover:text-[#111317] transition-colors"
            >
              Focus timer
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('productivity');
                window.scrollTo({ top: 0, behavior: 'instant' });
              }}
              className="hover:text-[#111317] transition-colors"
            >
              Productivity tracker
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
