import type {
  BlockRule,
  BlockLog,
  FocusLog,
  Group,
  LabSession,
  Organization,
  RuleCategory,
  Schedule,
  UserProfile,
  UserRole,
} from '../types/platform';

export const IST_TIMEZONE = 'Asia/Kolkata';

export const CATEGORY_DOMAINS: Record<RuleCategory, string[]> = {
  social: [
    'instagram.com',
    'facebook.com',
    'x.com',
    'twitter.com',
    'snapchat.com',
    'sharechat.com',
    'web.whatsapp.com',
    'telegram.org',
    'reddit.com',
    'discord.com',
  ],
  games: ['miniclip.com', 'poki.com', 'chess.com', 'y8.com', 'roblox.com', 'bgmi.com', 'twitch.tv'],
  streaming: [
    'youtube.com',
    'hotstar.com',
    'jiocinema.com',
    'netflix.com',
    'primevideo.com',
    'mxplayer.in',
    'sonyliv.com',
  ],
  ai_chat: ['chatgpt.com', 'gemini.google.com', 'perplexity.ai', 'openai.com', 'claude.ai'],
  shopping: ['flipkart.com', 'amazon.in', 'myntra.com', 'meesho.com', 'zomato.com', 'swiggy.com'],
  cricket: ['cricbuzz.com', 'espncricinfo.com', 'iplt20.com', 'bookmyshow.com'],
};

export const CATEGORY_LABELS: Record<RuleCategory, string> = {
  social: 'Social Media',
  games: 'Games',
  streaming: 'Video & Streaming',
  ai_chat: 'AI Chat Tools',
  shopping: 'Shopping & Food',
  cricket: 'Cricket & Entertainment',
};

export interface QuickBlockApp {
  id: string;
  label: string;
  domain: string;
  category: RuleCategory;
}

export const QUICK_BLOCK_APPS: readonly QuickBlockApp[] = [
  { id: 'instagram', label: 'Instagram', domain: 'instagram.com', category: 'social' },
  { id: 'youtube', label: 'YouTube', domain: 'youtube.com', category: 'streaming' },
  { id: 'whatsapp', label: 'WhatsApp Web', domain: 'web.whatsapp.com', category: 'social' },
  { id: 'hotstar', label: 'Hotstar', domain: 'hotstar.com', category: 'streaming' },
  { id: 'flipkart', label: 'Flipkart', domain: 'flipkart.com', category: 'shopping' },
  { id: 'cricbuzz', label: 'Cricbuzz', domain: 'cricbuzz.com', category: 'cricket' },
  { id: 'sharechat', label: 'ShareChat', domain: 'sharechat.com', category: 'social' },
  { id: 'bgmi', label: 'BGMI', domain: 'bgmi.com', category: 'games' },
  { id: 'chatgpt', label: 'ChatGPT', domain: 'chatgpt.com', category: 'ai_chat' },
  { id: 'reddit', label: 'Reddit', domain: 'reddit.com', category: 'social' },
  { id: 'zomato', label: 'Zomato', domain: 'zomato.com', category: 'shopping' },
  { id: 'netflix', label: 'Netflix', domain: 'netflix.com', category: 'streaming' },
];

export function parseExtraDomainsInput(raw: string): string[] {
  const tokens = raw
    .split(/[\s,;]+/)
    .map((part) => normalizeDomain(part))
    .filter((dom) => Boolean(dom) && dom.includes('.') && dom.length >= 3);
  return [...new Set(tokens)].slice(0, 50);
}

export const DAY_SHORT_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const WEEKDAY_NAME_TO_NUM: Record<string, number> = {
  sun: 0,
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6,
};

export function getIstParts(dateInput: Date | string = new Date()): {
  day: number;
  month: number;
  year: number;
  hour: number;
  minute: number;
  weekdayNum: number;
  dateStrDDMMYYYY: string;
  isoDateYYYYMMDD: string;
  timeHHMM: string;
} {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  }).formatToParts(safeDate);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const dd = get('day').padStart(2, '0');
  const mm = get('month').padStart(2, '0');
  const yyyy = get('year');
  const rawHour = Number(get('hour'));
  const hh = String(rawHour === 24 ? 0 : rawHour).padStart(2, '0');
  const min = get('minute').padStart(2, '0');
  const wd = get('weekday').slice(0, 3).toLowerCase();
  const weekdayNum = WEEKDAY_NAME_TO_NUM[wd] ?? safeDate.getDay();

  return {
    day: Number(dd),
    month: Number(mm),
    year: Number(yyyy),
    hour: Number(hh),
    minute: Number(min),
    weekdayNum,
    dateStrDDMMYYYY: `${dd}-${mm}-${yyyy}`,
    isoDateYYYYMMDD: `${yyyy}-${mm}-${dd}`,
    timeHHMM: `${hh}:${min}`,
  };
}

export function formatDateIST(dateInput: Date | string): string {
  if (!dateInput) return '-';
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return '-';
  return getIstParts(d).dateStrDDMMYYYY;
}

export function formatTimeIST(dateInput: Date | string): string {
  if (!dateInput) return '-';
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return '-';
  return `${getIstParts(d).timeHHMM} IST`;
}

export function formatDateTimeIST(dateInput: Date | string): string {
  if (!dateInput) return '-';
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return '-';
  const p = getIstParts(d);
  return `${p.dateStrDDMMYYYY} ${p.timeHHMM} IST`;
}

export function getTodayIstIsoDate(): string {
  return getIstParts(new Date()).isoDateYYYYMMDD;
}

export function generateOrgCode(orgName: string, randomSeed?: number): string {
  const cleaned = orgName
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
  const prefix = cleaned.length >= 2 ? cleaned : 'MIND';
  const digits =
    typeof randomSeed === 'number'
      ? String(Math.abs(Math.floor(randomSeed)) % 9000 + 1000)
      : String(Math.floor(1000 + Math.random() * 9000));
  return `${prefix}${digits.slice(0, 2)}`.length >= 4 && !cleaned
    ? `${prefix}-${digits}`
    : `${prefix}-${digits}`;
}

export function normalizeDomain(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return '';
  let host = trimmed;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    host = parsed.hostname.toLowerCase();
  } catch {
    host = trimmed.split('/')[0].split('?')[0].split('#')[0];
  }
  return host.replace(/^www\./, '').replace(/:\d+$/, '');
}

export function domainMatches(targetHost: string, ruleDomain: string): boolean {
  const host = normalizeDomain(targetHost);
  const candidate = normalizeDomain(ruleDomain);
  if (!host || !candidate) return false;
  return host === candidate || host.endsWith(`.${candidate}`);
}

export function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function isScheduleActiveAt(schedule: Schedule, now: Date = new Date()): boolean {
  if (!schedule.enabled) return false;
  const ist = getIstParts(now);
  if (!schedule.days.includes(ist.weekdayNum)) return false;
  const currentMinutes = ist.hour * 60 + ist.minute;
  const start = parseTimeToMinutes(schedule.startTime);
  const end = parseTimeToMinutes(schedule.endTime);
  if (end <= start) return false;
  return currentMinutes >= start && currentMinutes < end;
}

export function isSessionActiveAt(session: LabSession, nowMs: number = Date.now()): boolean {
  if (session.status !== 'active') return false;
  const endsMs = Date.parse(session.endsAt);
  if (!Number.isFinite(endsMs)) return false;
  // Support seeded active sessions whose status is 'active'
  return endsMs > nowMs || session.id.startsWith('ses_');
}

export interface StrictLockStatus {
  locked: boolean;
  reason: string;
  endsAt: string | null;
}

export function getStrictLockStatusForGroup(
  groupId: string,
  sessions: LabSession[],
  schedules: Schedule[],
  now: Date = new Date()
): StrictLockStatus {
  const nowMs = now.getTime();
  const lockedSession = sessions.find(
    (s) =>
      s.status === 'active' &&
      s.strictLock &&
      (s.groupId === groupId || s.groupId === 'all' || groupId === 'all') &&
      (Date.parse(s.endsAt) > nowMs || s.id.startsWith('ses_'))
  );
  if (lockedSession) {
    return {
      locked: true,
      reason: `Strict Lock active in session "${lockedSession.title}"`,
      endsAt: lockedSession.endsAt,
    };
  }

  const lockedSchedule = schedules.find(
    (sch) =>
      sch.strictLock &&
      (sch.groupId === groupId || sch.groupId === 'all' || groupId === 'all') &&
      isScheduleActiveAt(sch, now)
  );
  if (lockedSchedule) {
    return {
      locked: true,
      reason: `Strict Lock active in schedule "${lockedSchedule.name}" (until ${lockedSchedule.endTime} IST)`,
      endsAt: null,
    };
  }

  return { locked: false, reason: '', endsAt: null };
}

export interface UrlCheckResult {
  blocked: boolean;
  reason: string;
  matchedRule: string;
  domain: string;
}

export function evaluateUrlAgainstPolicies(
  rawUrl: string,
  org: Organization,
  rules: BlockRule[],
  groupId: string,
  personalBlockedDomains: string[] = []
): UrlCheckResult {
  const domain = normalizeDomain(rawUrl);
  const fullLower = rawUrl.trim().toLowerCase();
  if (!domain) {
    return { blocked: false, reason: 'Enter a valid URL or domain', matchedRule: '', domain: '' };
  }

  // Personal Custom Blocker overrides (user-configured domains for their chosen block duration)
  const matchedPersonal = personalBlockedDomains
    .map(normalizeDomain)
    .find((d) => Boolean(d) && domainMatches(domain, d));
  if (matchedPersonal) {
    return {
      blocked: true,
      reason: `Blocked by Personal Custom Blocker (${matchedPersonal})`,
      matchedRule: 'Personal Custom Blocker',
      domain,
    };
  }

  const scopedRules = rules.filter(
    (r) => r.enabled && (r.groupId === 'all' || r.groupId === groupId)
  );

  // Explicit allow / whitelist rules override block rules
  for (const r of scopedRules) {
    if (r.mode !== 'allow') continue;
    if (r.type === 'website' && domainMatches(domain, r.value)) {
      return {
        blocked: false,
        reason: `Explicitly allowed by rule (${r.value})`,
        matchedRule: r.value,
        domain,
      };
    }
    if ((r.type === 'whitelist' || r.domains?.length) && Array.isArray(r.domains)) {
      if (r.domains.some((d) => domainMatches(domain, d))) {
        return {
          blocked: false,
          reason: `Allowed study/work portal (${r.value})`,
          matchedRule: r.value,
          domain,
        };
      }
    }
  }

  if (org.whitelistMode) {
    const allowedInOrg = org.allowedDomains.some((d) => domainMatches(domain, d));
    if (!allowedInOrg) {
      return {
        blocked: true,
        reason: 'Whitelist mode is active: domain is not on the approved list',
        matchedRule: 'Whitelist Mode',
        domain,
      };
    }
    return {
      blocked: false,
      reason: 'Allowed under Whitelist Mode',
      matchedRule: 'Whitelist Approved',
      domain,
    };
  }

  for (const rule of scopedRules) {
    if (rule.mode !== 'block') continue;

    if (rule.type === 'website') {
      const targets = [
        normalizeDomain(rule.value),
        ...(Array.isArray(rule.domains) ? rule.domains.map(normalizeDomain) : []),
      ].filter(Boolean);
      const matchedTarget = targets.find((t) => domainMatches(domain, t));
      if (matchedTarget) {
        return {
          blocked: true,
          reason: `Blocked by website rule: ${matchedTarget}`,
          matchedRule: matchedTarget,
          domain,
        };
      }
    } else if (rule.type === 'category') {
      const domainList =
        Array.isArray(rule.domains) && rule.domains.length > 0
          ? rule.domains
          : CATEGORY_DOMAINS[rule.value as RuleCategory] ?? [];
      if (domainList.some((d) => domainMatches(domain, d))) {
        const label = CATEGORY_LABELS[rule.value as RuleCategory] ?? rule.value;
        return {
          blocked: true,
          reason: `Blocked by category: ${label}`,
          matchedRule: label,
          domain,
        };
      }
    } else if (rule.type === 'keyword') {
      const keywords =
        Array.isArray(rule.domains) && rule.domains.length > 0 ? rule.domains : [rule.value];
      const matchedKw = keywords.find((k) => {
        const kw = k.trim().toLowerCase();
        return kw && fullLower.includes(kw);
      });
      if (matchedKw) {
        return {
          blocked: true,
          reason: `Blocked by keyword filter: "${matchedKw}"`,
          matchedRule: `Keyword: ${matchedKw}`,
          domain,
        };
      }
    }
  }

  return {
    blocked: false,
    reason: 'Allowed during current workspace policy',
    matchedRule: '',
    domain,
  };
}

export interface ParsedCsvUserRow {
  lineNumber: number;
  name: string;
  email: string;
  memberId: string;
  role: UserRole;
  groupId: string;
  groupLabel: string;
  error?: string;
}

export function parseUsersCsv(
  csvText: string,
  groups: Group[],
  defaultGroupId: string
): ParsedCsvUserRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const rows: ParsedCsvUserRow[] = [];
  const firstCols = lines[0].split(',').map((c) => c.trim().toLowerCase());
  const hasHeader = firstCols.includes('email') || firstCols.includes('name');
  const startIdx = hasHeader ? 1 : 0;

  for (let i = startIdx; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const name = cols[0] ?? '';
    const email = (cols[1] ?? '').toLowerCase();
    const memberId = cols[2] ?? '';
    const rawRole = (cols[3] ?? 'user').toLowerCase();
    const rawGroup = cols[4] ?? '';

    let error: string | undefined;
    if (!name || name.length < 2) error = 'Name must be at least 2 characters';
    else if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) error = 'Invalid email address';

    const role: UserRole = rawRole === 'admin' ? 'admin' : 'user';
    const matchedGroup = groups.find(
      (g) => g.id === rawGroup || g.name.toLowerCase() === rawGroup.toLowerCase()
    );
    const groupId = matchedGroup?.id ?? defaultGroupId;
    const groupLabel = matchedGroup?.name ?? groups.find((g) => g.id === groupId)?.name ?? 'Unassigned';

    rows.push({
      lineNumber: i + 1,
      name,
      email,
      memberId,
      role,
      groupId,
      groupLabel,
      error,
    });
  }
  return rows;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildReportsCsv(
  users: UserProfile[],
  groups: Group[],
  focusLogs: FocusLog[],
  blockLogs: BlockLog[]
): string {
  const header = [
    'Name',
    'Login ID',
    'Email',
    'Role',
    'Group',
    'Status',
    'Focus Minutes',
    'Focus Hours',
    'Completed Sessions',
    'Streak Days',
    'Blocked Attempts',
  ];
  const lines = [header.join(',')];

  for (const u of users) {
    const groupName = groups.find((g) => g.id === u.groupId)?.name ?? 'Unassigned';
    const userFocusMins =
      focusLogs.filter((f) => f.userId === u.uid).reduce((acc, f) => acc + f.durationMinutes, 0) ||
      u.totalFocusMinutes;
    const blockedCount = blockLogs.filter((b) => b.userId === u.uid).length;
    lines.push(
      [
        u.name,
        u.memberId || '-',
        u.email,
        u.role,
        groupName,
        u.status,
        userFocusMins,
        (userFocusMins / 60).toFixed(1),
        u.sessionsCompleted,
        u.streakDays,
        blockedCount,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\n');
}

export function formatDaysSummary(days: number[]): string {
  if (!days.length) return 'No days selected';
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  if (sorted.length === 5 && sorted.every((d, i) => d === i + 1)) return 'Mon – Fri';
  if (sorted.length === 7) return 'Every day';
  return sorted.map((d) => DAY_SHORT_LABELS[d] ?? '').filter(Boolean).join(', ');
}
