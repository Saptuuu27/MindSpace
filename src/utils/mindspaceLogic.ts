import {
  BlockCategoryId,
  BlockedDomainItem,
  BlockRule,
  DayKey,
  DistractionAlert,
  FocusSessionRecord,
  MindSpaceState,
} from '../types/mindspace';
import { BLOCK_CATEGORIES, DAYS_ORDER } from '../data/seedData';

export const STORAGE_KEY = 'mindspace_workspace_v1';

export interface RuleValidationResult {
  valid: boolean;
  errors: {
    projectName?: string;
    activeDays?: string;
    timeWindow?: string;
  };
}

export function timeToMinutes(hhmm: string): number {
  const parts = hhmm.split(':');
  if (parts.length !== 2) return NaN;
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return NaN;
  return hours * 60 + minutes;
}

export function validateBlockRule(input: {
  projectName: string;
  activeDays: DayKey[];
  startTime: string;
  endTime: string;
}): RuleValidationResult {
  const errors: RuleValidationResult['errors'] = {};
  const trimmed = input.projectName.trim();

  if (!trimmed) {
    errors.projectName = 'Enter a project or focus session name.';
  } else if (trimmed.length < 2) {
    errors.projectName = 'Project name must be at least 2 characters.';
  }

  if (!input.activeDays || input.activeDays.length === 0) {
    errors.activeDays = 'Select at least one active day.';
  }

  const startMins = timeToMinutes(input.startTime);
  const endMins = timeToMinutes(input.endTime);
  if (Number.isNaN(startMins) || Number.isNaN(endMins) || endMins <= startMins) {
    errors.timeWindow = 'End time must be later than start time.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function formatActiveDaysSummary(days: DayKey[]): string {
  if (days.length === 0) return 'No days selected';
  const ordered = DAYS_ORDER.filter((d) => days.includes(d));
  if (ordered.length === 7) return 'Every day';

  const indices = ordered.map((d) => DAYS_ORDER.indexOf(d));
  const isContiguous = indices.every((val, i) => i === 0 || val === indices[i - 1] + 1);
  if (isContiguous && ordered.length >= 2) {
    return `${ordered[0]} - ${ordered[ordered.length - 1]}`;
  }
  return ordered.join(', ');
}

export function getScheduleByDay(rules: BlockRule[]): Record<DayKey, BlockRule[]> {
  const map: Record<DayKey, BlockRule[]> = {
    Mon: [],
    Tue: [],
    Wed: [],
    Thu: [],
    Fri: [],
    Sat: [],
    Sun: [],
  };

  for (const rule of rules) {
    for (const day of rule.activeDays) {
      if (map[day]) {
        map[day].push(rule);
      }
    }
  }

  for (const day of DAYS_ORDER) {
    map[day].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }

  return map;
}

export function normalizeDomainInput(raw: string): { name: string; domain: string } | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;

  const withoutProtocol = cleaned
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .split('/')[0]
    .trim();

  if (!withoutProtocol) return null;

  const hasDot = withoutProtocol.includes('.');
  const domain = hasDot
    ? withoutProtocol.toLowerCase()
    : `${withoutProtocol.toLowerCase().replace(/\s+/g, '')}.com`;

  const displayName = hasDot
    ? withoutProtocol.split('.')[0].charAt(0).toUpperCase() +
      withoutProtocol.split('.')[0].slice(1)
    : cleaned.charAt(0).toUpperCase() + cleaned.slice(1);

  return { name: displayName, domain };
}

export interface DomainCheckResult {
  blocked: boolean;
  matchedBy: string[];
  normalizedQuery: string;
}

export function checkUrlBlocked(
  query: string,
  rules: BlockRule[],
  globalDomains: BlockedDomainItem[],
  activeCategoryIds?: BlockCategoryId[]
): DomainCheckResult {
  const normalized = query
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0];

  if (!normalized) {
    return { blocked: false, matchedBy: [], normalizedQuery: '' };
  }

  const matchedBy = new Set<string>();

  for (const dom of globalDomains) {
    if (!dom.enabled) continue;
    const domHost = dom.domain.toLowerCase();
    const domName = dom.name.toLowerCase();
    if (
      normalized === domHost ||
      normalized.endsWith(`.${domHost}`) ||
      domHost.includes(normalized) ||
      normalized === domName
    ) {
      matchedBy.add(`Global Block List (${dom.name})`);
    }
  }

  for (const rule of rules) {
    // Check explicit domains on the rule
    for (const dom of rule.blockedDomains) {
      if (!dom.enabled) continue;
      const domHost = dom.domain.toLowerCase();
      const domName = dom.name.toLowerCase();
      if (
        normalized === domHost ||
        normalized.endsWith(`.${domHost}`) ||
        normalized === domName
      ) {
        matchedBy.add(`Rule: ${rule.projectName}`);
      }
    }

    // Check category examples on the rule
    for (const catId of rule.blockedCategories) {
      const cat = BLOCK_CATEGORIES.find((c) => c.id === catId);
      if (!cat) continue;
      if (cat.examples.some((ex) => normalized === ex || normalized.endsWith(`.${ex}`))) {
        matchedBy.add(`Rule: ${rule.projectName} (${cat.label})`);
      }
    }
  }

  if (activeCategoryIds) {
    for (const catId of activeCategoryIds) {
      const cat = BLOCK_CATEGORIES.find((c) => c.id === catId);
      if (cat && cat.examples.some((ex) => normalized === ex || normalized.endsWith(`.${ex}`))) {
        matchedBy.add(`Category: ${cat.label}`);
      }
    }
  }

  const list = Array.from(matchedBy);
  return {
    blocked: list.length > 0,
    matchedBy: list,
    normalizedQuery: normalized,
  };
}

export function formatTimerSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getNextTimerPhase(
  currentPhase: 'focus' | 'break',
  focusMinutes: number,
  breakMinutes: number
): { phase: 'focus' | 'break'; seconds: number } {
  if (currentPhase === 'focus') {
    return { phase: 'break', seconds: Math.max(1, breakMinutes) * 60 };
  }
  return { phase: 'focus', seconds: Math.max(1, focusMinutes) * 60 };
}

export function getCurrentDayKey(date = new Date()): DayKey {
  const jsDay = date.getDay(); // 0 = Sun, 1 = Mon...
  const map: DayKey[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return map[jsDay] ?? 'Mon';
}

export function computeDailyProductivityHours(
  dailyBaseHours: Record<DayKey, number>,
  sessions: FocusSessionRecord[],
  seedSessionIds: Set<string>
): Record<DayKey, number> {
  const totals: Record<DayKey, number> = { ...dailyBaseHours };
  for (const session of sessions) {
    if (seedSessionIds.has(session.id) || !session.completed) continue;
    const addedHours = session.durationMinutes / 60;
    totals[session.day] = Number((totals[session.day] + addedHours).toFixed(2));
  }
  return totals;
}

export function computeFocusIntegrity(
  sessions: FocusSessionRecord[],
  alerts: DistractionAlert[]
): number {
  const totalMinutes = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  if (totalMinutes <= 0) return 100;
  const unresolvedPenalty = alerts.filter((a) => !a.resolved).length * 4;
  const totalAlertPenalty = alerts.length * 2;
  const score = Math.max(60, Math.min(100, Math.round(100 - totalAlertPenalty - unresolvedPenalty)));
  return score;
}

export function loadPersistedState(fallback: MindSpaceState): MindSpaceState {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<MindSpaceState>;
    if (!parsed || !Array.isArray(parsed.rules) || !Array.isArray(parsed.teams)) {
      return fallback;
    }
    return {
      rules: parsed.rules,
      globalDomains: Array.isArray(parsed.globalDomains) ? parsed.globalDomains : fallback.globalDomains,
      teams: parsed.teams,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : fallback.sessions,
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : fallback.alerts,
      dailyBaseHours: parsed.dailyBaseHours ?? fallback.dailyBaseHours,
    };
  } catch {
    return fallback;
  }
}

export function savePersistedState(state: MindSpaceState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
