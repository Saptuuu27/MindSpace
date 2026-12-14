export type DayKey = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export type NavTab =
  | 'schedules'
  | 'blocked-apps'
  | 'teams'
  | 'productivity'
  | 'timer';

export type BlockCategoryId =
  | 'social'
  | 'video'
  | 'chat'
  | 'news'
  | 'shopping';

export interface BlockedDomainItem {
  id: string;
  name: string;
  domain: string;
  category: BlockCategoryId | 'custom';
  enabled: boolean;
}

export interface BlockRule {
  id: string;
  projectName: string;
  teamId: string;
  activeDays: DayKey[];
  startTime: string; // HH:MM (24h)
  endTime: string;   // HH:MM (24h)
  strictLock: boolean;
  blockedCategories: BlockCategoryId[];
  blockedDomains: BlockedDomainItem[];
  lockIncognito: boolean;
  createdAt: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  email: string;
  status: 'Focusing' | 'On Break' | 'Available';
  weeklyHours: number;
}

export interface Team {
  id: string;
  name: string;
  description: string;
  memberCountLabel: number;
  members: TeamMember[];
}

export type DistractionSource = 'phone' | 'noise' | 'website' | 'tab-switch';

export interface DistractionAlert {
  id: string;
  timestamp: string;
  day: DayKey;
  source: DistractionSource;
  detail: string;
  ruleName: string;
  resolved: boolean;
}

export interface FocusSessionRecord {
  id: string;
  title: string;
  day: DayKey;
  dateISO: string;
  durationMinutes: number;
  mode: 'Pomodoro' | 'Deep Study' | 'Sprint' | 'Custom';
  teamId: string;
  distractionsCount: number;
  completed: boolean;
}

export interface TimerPreset {
  id: 'pomodoro' | 'deep' | 'sprint' | 'custom';
  label: string;
  focusMinutes: number;
  breakMinutes: number;
  description: string;
}

export type SoundscapeId = 'off' | 'rain' | 'library' | 'white' | 'focus-hum';

export interface MindSpaceState {
  rules: BlockRule[];
  globalDomains: BlockedDomainItem[];
  teams: Team[];
  sessions: FocusSessionRecord[];
  alerts: DistractionAlert[];
  dailyBaseHours: Record<DayKey, number>;
}
