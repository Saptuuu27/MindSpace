import { FormEvent, useEffect, useState } from 'react';
import { Check, ChevronDown, Lock, LockOpen, Plus } from 'lucide-react';
import {
  BlockCategoryId,
  BlockedDomainItem,
  BlockRule,
  DayKey,
  Team,
} from '../types/mindspace';
import {
  BLOCK_CATEGORIES,
  DAYS_ORDER,
  DAY_FULL_NAMES,
  DAY_SHORT_LETTERS,
  DEFAULT_ADDITIONAL_DOMAINS,
} from '../data/seedData';
import {
  formatActiveDaysSummary,
  normalizeDomainInput,
  RuleValidationResult,
  validateBlockRule,
} from '../utils/mindspaceLogic';

interface BlockRuleEditorProps {
  teams: Team[];
  editingRule: BlockRule | null;
  preselectedDay: DayKey | null;
  onSaveRule: (ruleData: Omit<BlockRule, 'id' | 'createdAt'>, existingId?: string) => void;
  onCancelEdit: () => void;
  onResetToNew: () => void;
}

const ACTIVE_DAY_TILE_STYLES: Record<DayKey, string> = {
  Mon: 'bg-gradient-to-br from-[#8B7EF8] to-[#6366F1] text-[#111317]',
  Tue: 'bg-gradient-to-br from-[#56CCF2] to-[#2F80ED] text-[#111317]',
  Wed: 'bg-gradient-to-br from-[#4DD0E1] to-[#3B82F6] text-[#111317]',
  Thu: 'bg-gradient-to-br from-[#38BDF8] to-[#60A5FA] text-[#111317]',
  Fri: 'bg-gradient-to-br from-[#7DD3FC] to-[#818CF8] text-[#111317]',
  Sat: 'bg-gradient-to-br from-[#A78BFA] to-[#6366F1] text-[#111317]',
  Sun: 'bg-gradient-to-br from-[#67E8F9] to-[#3B82F6] text-[#111317]',
};

export function BlockRuleEditor({
  teams,
  editingRule,
  preselectedDay,
  onSaveRule,
  onCancelEdit,
  onResetToNew,
}: BlockRuleEditorProps) {
  const [projectName, setProjectName] = useState('');
  const [teamId, setTeamId] = useState(teams[0]?.id ?? 'team-support-ops');
  const [activeDays, setActiveDays] = useState<DayKey[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('12:30');
  const [strictLock, setStrictLock] = useState(true);
  const [blockedCategories, setBlockedCategories] = useState<BlockCategoryId[]>([
    'social',
    'video',
    'chat',
  ]);
  const [blockedDomains, setBlockedDomains] = useState<BlockedDomainItem[]>(() =>
    DEFAULT_ADDITIONAL_DOMAINS.map((d) => ({ ...d }))
  );
  const [lockIncognito, setLockIncognito] = useState(true);

  const [showAddApp, setShowAddApp] = useState(false);
  const [newAppInput, setNewAppInput] = useState('');
  const [addAppError, setAddAppError] = useState('');
  const [validation, setValidation] = useState<RuleValidationResult['errors']>({});
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (editingRule) {
      setProjectName(editingRule.projectName);
      setTeamId(editingRule.teamId);
      setActiveDays([...editingRule.activeDays]);
      setStartTime(editingRule.startTime);
      setEndTime(editingRule.endTime);
      setStrictLock(editingRule.strictLock);
      setBlockedCategories([...editingRule.blockedCategories]);
      setBlockedDomains(editingRule.blockedDomains.map((d) => ({ ...d })));
      setLockIncognito(editingRule.lockIncognito);
      setValidation({});
      setSavedNotice('');
    }
  }, [editingRule]);

  useEffect(() => {
    if (preselectedDay && !editingRule) {
      setActiveDays((prev) => (prev.includes(preselectedDay) ? prev : [...prev, preselectedDay]));
      setSavedNotice('');
    }
  }, [preselectedDay, editingRule]);

  const resetForm = () => {
    setProjectName('');
    setTeamId(teams[0]?.id ?? 'team-support-ops');
    setActiveDays(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    setStartTime('09:00');
    setEndTime('12:30');
    setStrictLock(true);
    setBlockedCategories(['social', 'video', 'chat']);
    setBlockedDomains(DEFAULT_ADDITIONAL_DOMAINS.map((d) => ({ ...d })));
    setLockIncognito(true);
    setValidation({});
    setShowAddApp(false);
    setNewAppInput('');
    setAddAppError('');
    onResetToNew();
  };

  const toggleDay = (day: DayKey) => {
    setActiveDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
    setValidation((prev) => ({ ...prev, activeDays: undefined }));
  };

  const toggleCategory = (catId: BlockCategoryId) => {
    setBlockedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const toggleDomain = (domainId: string) => {
    setBlockedDomains((prev) =>
      prev.map((d) => (d.id === domainId ? { ...d, enabled: !d.enabled } : d))
    );
  };

  const handleAddApp = () => {
    const parsed = normalizeDomainInput(newAppInput);
    if (!parsed) {
      setAddAppError('Enter an app name or domain (e.g., tiktok.com).');
      return;
    }
    const exists = blockedDomains.some(
      (d) =>
        d.domain.toLowerCase() === parsed.domain.toLowerCase() ||
        d.name.toLowerCase() === parsed.name.toLowerCase()
    );
    if (exists) {
      setAddAppError(`${parsed.name} is already in this block rule.`);
      return;
    }
    setBlockedDomains((prev) => [
      ...prev,
      {
        id: `dom-${Date.now()}`,
        name: parsed.name,
        domain: parsed.domain,
        category: 'custom',
        enabled: true,
      },
    ]);
    setNewAppInput('');
    setAddAppError('');
    setShowAddApp(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateBlockRule({
      projectName,
      activeDays,
      startTime,
      endTime,
    });
    if (!result.valid) {
      setValidation(result.errors);
      setSavedNotice('');
      return;
    }

    onSaveRule(
      {
        projectName: projectName.trim(),
        teamId,
        activeDays: DAYS_ORDER.filter((d) => activeDays.includes(d)),
        startTime,
        endTime,
        strictLock,
        blockedCategories,
        blockedDomains,
        lockIncognito,
      },
      editingRule?.id
    );

    const savedTitle = projectName.trim();
    setValidation({});
    setSavedNotice(
      editingRule
        ? `Updated "${savedTitle}" in your weekly schedule.`
        : `Scheduled "${savedTitle}" across ${formatActiveDaysSummary(activeDays)}.`
    );

    if (!editingRule) {
      setProjectName('');
    }
  };

  const handleCancel = () => {
    setSavedNotice('');
    if (editingRule) {
      onCancelEdit();
    }
    resetForm();
  };

  return (
    <section aria-labelledby="schedule-rules-heading" className="max-w-[920px] mx-auto px-3.5 sm:px-6 pt-6 sm:pt-8 pb-8 sm:pb-10">
      {/* Page Hero Heading matching PDF */}
      <div className="text-center mb-5 sm:mb-6">
        <h1
          id="schedule-rules-heading"
          className="font-display text-3xl sm:text-5xl font-bold text-[#111317] tracking-tight"
          style={{ textWrap: 'balance' }}
        >
          Schedule &amp; Block rules
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#36332D] max-w-xl mx-auto px-2">
          Enforce distraction-free sprints and audit focus windows across study groups and workspace teams.
        </p>
      </div>

      {/* Top Create Rule Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <button
          type="button"
          onClick={resetForm}
          className="glass-frost-control inline-flex items-center gap-2 hover:bg-white/95 text-[#111317] text-sm font-semibold px-5 py-2.5 min-h-[44px] rounded-full transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#750D12]"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          <span>Create block rule</span>
        </button>

        {editingRule && (
          <p className="text-xs sm:text-sm font-medium text-[#750D12]">
            Editing rule: <span className="font-bold">{editingRule.projectName}</span>
          </p>
        )}
      </div>

      {/* Deep Burgundy Glass Rule Builder Card matching PDF */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="glass-crimson rounded-2xl sm:rounded-3xl text-white px-4 sm:px-14 py-6 sm:py-10"
      >
        {/* Top-Right Strict Lock Toggle Pill */}
        <div className="flex items-center justify-end mb-4">
          <button
            type="button"
            role="switch"
            aria-checked={strictLock}
            onClick={() => setStrictLock((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-4 py-2 min-h-[38px] rounded-full text-xs font-semibold transition-all duration-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              strictLock
                ? 'glass-frost-control text-[#111317] hover:bg-white'
                : 'bg-white/10 backdrop-blur-md text-white/90 border border-white/25 hover:bg-white/15'
            }`}
          >
            {strictLock ? (
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <LockOpen className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>Strict Lock {strictLock ? 'On' : 'Off'}</span>
          </button>
        </div>

        {/* Project Name Field */}
        <div className="mb-5 sm:mb-6">
          <label
            htmlFor="rule-project-name"
            className="block text-[15px] font-medium text-white mb-2"
          >
            Project Name :
          </label>
          <input
            id="rule-project-name"
            type="text"
            value={projectName}
            onChange={(e) => {
              setProjectName(e.target.value);
              if (validation.projectName) {
                setValidation((prev) => ({ ...prev, projectName: undefined }));
              }
            }}
            placeholder="e.g., Morning Study Sprint, Thesis Deep Work"
            aria-invalid={Boolean(validation.projectName)}
            aria-describedby={validation.projectName ? 'project-name-error' : undefined}
            className="glass-frost-control w-full h-12 px-4 rounded-xl text-[#111317] placeholder:text-[#55606E] text-sm font-medium focus:bg-white focus:outline-2 focus:outline-offset-2 focus:outline-white transition-all duration-200"
          />
          {validation.projectName && (
            <p id="project-name-error" role="alert" className="mt-1.5 text-xs font-medium text-[#FFD4D4]">
              {validation.projectName}
            </p>
          )}
        </div>

        {/* Assign to Team Select */}
        <div className="mb-6 sm:mb-7">
          <label
            htmlFor="rule-assign-team"
            className="block text-[15px] font-medium text-white mb-2"
          >
            Assign to team :
          </label>
          <div className="relative">
            <select
              id="rule-assign-team"
              value={teamId}
              onChange={(e) => setTeamId(e.target.value)}
              className="glass-frost-control w-full h-12 pl-4 pr-10 rounded-xl text-[#111317] text-xs sm:text-sm font-semibold uppercase tracking-wide appearance-none focus:bg-white focus:outline-2 focus:outline-offset-2 focus:outline-white cursor-pointer transition-all duration-200"
            >
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name.toUpperCase()} : {team.memberCountLabel} {team.memberCountLabel === 1 ? 'MEMBER' : 'MEMBERS'}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-5 h-5 text-[#111317] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Blocking Window Section */}
        <div className="mb-7 sm:mb-8">
          <h2 className="font-sans text-base font-semibold text-white mb-3">
            Blocking window
          </h2>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="font-semibold tracking-wider text-white/90 uppercase">
                Active Days
              </span>
              <span className="font-mono tabular-nums text-white/85">
                {formatActiveDaysSummary(activeDays)} · {startTime} - {endTime}
              </span>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] sm:flex items-center gap-2 text-xs">
              <label htmlFor="rule-start-time" className="sr-only">
                Start time
              </label>
              <input
                id="rule-start-time"
                type="time"
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  setValidation((prev) => ({ ...prev, timeWindow: undefined }));
                }}
                className="glass-frost-control h-10 sm:h-9 text-[#111317] rounded-xl px-3 font-mono tabular-nums text-xs font-semibold focus:bg-white focus:outline-2 focus:outline-white transition-colors"
              />
              <span className="text-white/85 font-semibold text-center" aria-hidden="true">–</span>
              <label htmlFor="rule-end-time" className="sr-only">
                End time
              </label>
              <input
                id="rule-end-time"
                type="time"
                value={endTime}
                onChange={(e) => {
                  setEndTime(e.target.value);
                  setValidation((prev) => ({ ...prev, timeWindow: undefined }));
                }}
                className="glass-frost-control h-10 sm:h-9 text-[#111317] rounded-xl px-3 font-mono tabular-nums text-xs font-semibold focus:bg-white focus:outline-2 focus:outline-white transition-colors"
              />
            </div>
          </div>

          <div
            className="grid grid-cols-7 gap-2 sm:flex sm:items-center sm:gap-3 max-w-[420px]"
            role="group"
            aria-label="Select active days"
          >
            {DAYS_ORDER.map((day) => {
              const isSelected = activeDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${DAY_FULL_NAMES[day]} (${isSelected ? 'active' : 'inactive'})`}
                  onClick={() => toggleDay(day)}
                  className={`h-11 sm:w-11 sm:h-11 rounded-lg font-bold text-sm sm:text-base flex items-center justify-center shadow-sm transition-all duration-150 hover:-translate-y-0.5 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    isSelected
                      ? `${ACTIVE_DAY_TILE_STYLES[day]} ring-1 ring-white/40`
                      : 'bg-white/95 text-[#111317] hover:bg-white'
                  }`}
                >
                  {DAY_SHORT_LETTERS[day]}
                </button>
              );
            })}
          </div>

          {validation.activeDays && (
            <p role="alert" className="mt-2 text-xs font-medium text-[#FFD4D4]">
              {validation.activeDays}
            </p>
          )}
          {validation.timeWindow && (
            <p role="alert" className="mt-2 text-xs font-medium text-[#FFD4D4]">
              {validation.timeWindow}
            </p>
          )}
        </div>

        {/* Blocked Apps & Domains Category Toggles */}
        <div className="mb-7 sm:mb-8">
          <h2 className="font-sans text-base font-semibold text-white mb-3.5">
            Blocked apps &amp; domains
          </h2>
          <div className="flex flex-wrap gap-2.5 sm:gap-3">
            {BLOCK_CATEGORIES.map((cat) => {
              const selected = blockedCategories.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleCategory(cat.id)}
                  className={`inline-flex items-center gap-2.5 px-4 py-2 min-h-[42px] rounded-full text-xs sm:text-sm font-medium transition-all duration-200 whitespace-nowrap active:scale-[0.97] hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    selected
                      ? 'glass-frost-control text-[#111317]'
                      : 'bg-white/15 backdrop-blur-md text-white/90 border border-white/20 hover:bg-white/22'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      selected
                        ? 'bg-[#111317] text-white'
                        : 'border border-white/55 bg-transparent'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Additional Blocked Domains with Dotted Leader Lines & Switches */}
        <div className="mb-7">
          <h2 className="font-sans text-base font-semibold text-white mb-4">
            Additional blocked domains
          </h2>

          <ul className="space-y-3">
            {blockedDomains.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-2 py-0.5 rounded-lg transition-colors hover:bg-white/[0.04] px-1 -mx-1"
              >
                <span className="text-sm font-medium text-white whitespace-nowrap">
                  {item.name}
                </span>

                {/* Dotted leader line with arrowhead matching PDF */}
                <span
                  aria-hidden="true"
                  className="flex-1 flex items-center mx-2 min-w-[24px]"
                >
                  <span className="w-full border-b-2 border-dotted border-white/70" />
                  <span className="w-0 h-0 border-y-[4px] border-y-transparent border-l-[6px] border-l-white/85 shrink-0" />
                </span>

                <button
                  type="button"
                  role="switch"
                  aria-checked={item.enabled}
                  aria-label={`Block ${item.name}`}
                  onClick={() => toggleDomain(item.id)}
                  className={`relative inline-flex items-center w-12 h-6 rounded-full transition-colors duration-200 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    item.enabled ? 'bg-[#0D0F12]' : 'bg-white/15 border border-white/30'
                  }`}
                >
                  <span
                    className={`inline-block w-4 h-4 rounded-full transition-transform duration-200 ${
                      item.enabled
                        ? 'translate-x-6.5 bg-[#9E1C22] ring-2 ring-[#D3DAE2]'
                        : 'translate-x-1 bg-white/70'
                    }`}
                  />
                </button>
              </li>
            ))}
          </ul>

          {/* + Add apps button & inline drawer */}
          <div className="mt-5">
            {!showAddApp ? (
              <button
                type="button"
                onClick={() => setShowAddApp(true)}
                className="glass-frost-control inline-flex items-center gap-1.5 hover:bg-white text-[#111317] text-xs font-semibold px-4 py-2 min-h-[38px] rounded-full transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                <span>Add apps</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 bg-black/25 backdrop-blur-md p-3 rounded-xl border border-white/20">
                <label htmlFor="new-blocked-app" className="sr-only">
                  App or domain name
                </label>
                <input
                  id="new-blocked-app"
                  type="text"
                  value={newAppInput}
                  onChange={(e) => {
                    setNewAppInput(e.target.value);
                    setAddAppError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddApp();
                    }
                  }}
                  placeholder="Enter app or domain (e.g., tiktok.com)"
                  className="flex-1 min-w-[180px] h-10 px-3 rounded-lg bg-[#D3DAE2] text-[#111317] placeholder:text-[#55606E] text-xs font-medium focus:bg-white focus:outline-2 focus:outline-white"
                />
                <button
                  type="button"
                  onClick={handleAddApp}
                  className="h-10 px-4 rounded-lg bg-[#D3DAE2] hover:bg-white text-[#111317] text-xs font-semibold transition-colors"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddApp(false);
                    setNewAppInput('');
                    setAddAppError('');
                  }}
                  className="h-10 px-3 rounded-lg text-white/85 hover:text-white text-xs font-medium"
                >
                  Cancel
                </button>
                {addAppError && (
                  <p role="alert" className="w-full text-xs text-[#FFD4D4]">
                    {addAppError}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Incognito & Extensions Lock Checkbox */}
        <label className="flex items-start gap-3 cursor-pointer mb-7 select-none">
          <input
            type="checkbox"
            checked={lockIncognito}
            onChange={(e) => setLockIncognito(e.target.checked)}
            className="mt-0.5 w-4.5 h-4.5 rounded accent-[#111317] cursor-pointer shrink-0"
          />
          <span className="text-xs sm:text-sm text-white/95 leading-snug">
            Incognito &amp; browser extensions are automatically locked during this window.
          </span>
        </label>

        {/* Feedback Banner + Footer Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/15">
          <div className="min-h-[20px]">
            {savedNotice && (
              <p role="status" className="text-xs sm:text-sm font-medium text-[#D3F5DC]">
                {savedNotice}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 sm:gap-4">
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2.5 min-h-[44px] text-sm font-medium text-white/90 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-white rounded-full"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="glass-frost-control flex-1 sm:flex-initial px-7 py-2.5 min-h-[44px] rounded-full hover:bg-white text-[#111317] text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {editingRule ? 'Update schedule' : 'Save & schedule'}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
