import {
  BlockCategoryId,
  BlockedDomainItem,
  DayKey,
  MindSpaceState,
  TimerPreset,
} from '../types/mindspace';

export const DAYS_ORDER: DayKey[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const DAY_FULL_NAMES: Record<DayKey, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};

export const DAY_SHORT_LETTERS: Record<DayKey, string> = {
  Mon: 'M',
  Tue: 'T',
  Wed: 'W',
  Thu: 'T',
  Fri: 'F',
  Sat: 'S',
  Sun: 'S',
};

export const BLOCK_CATEGORIES: {
  id: BlockCategoryId;
  label: string;
  examples: string[];
}[] = [
  { id: 'social', label: 'Social feeds', examples: ['instagram.com', 'x.com', 'tiktok.com', 'facebook.com'] },
  { id: 'video', label: 'Videos & Streaming', examples: ['youtube.com', 'netflix.com', 'twitch.tv'] },
  { id: 'chat', label: 'Personal Chat', examples: ['web.whatsapp.com', 'discord.com', 'telegram.org'] },
  { id: 'news', label: 'News & forums', examples: ['reddit.com', 'news.ycombinator.com', 'bbc.com'] },
  { id: 'shopping', label: 'Shopping', examples: ['amazon.com', 'ebay.com', 'etsy.com'] },
];

export const DEFAULT_ADDITIONAL_DOMAINS: BlockedDomainItem[] = [
  { id: 'dom-instagram', name: 'Instagram', domain: 'instagram.com', category: 'social', enabled: true },
  { id: 'dom-youtube', name: 'YouTube', domain: 'youtube.com', category: 'video', enabled: true },
  { id: 'dom-whatsapp', name: 'WhatsApp', domain: 'web.whatsapp.com', category: 'chat', enabled: true },
  { id: 'dom-games', name: 'Games', domain: 'store.steampowered.com', category: 'custom', enabled: true },
  { id: 'dom-email', name: 'Email', domain: 'mail.google.com', category: 'chat', enabled: true },
];

export const TIMER_PRESETS: TimerPreset[] = [
  {
    id: 'pomodoro',
    label: 'Pomodoro',
    focusMinutes: 25,
    breakMinutes: 5,
    description: '25 min study · 5 min break for steady retention',
  },
  {
    id: 'deep',
    label: 'Deep Study',
    focusMinutes: 50,
    breakMinutes: 10,
    description: '50 min deep work · 10 min recovery break',
  },
  {
    id: 'sprint',
    label: 'Exam Sprint',
    focusMinutes: 45,
    breakMinutes: 15,
    description: '45 min intensive sprint · 15 min recharge',
  },
  {
    id: 'custom',
    label: 'Custom',
    focusMinutes: 30,
    breakMinutes: 5,
    description: 'Tailor focus and break intervals to your task',
  },
];

export const INITIAL_STATE: MindSpaceState = {
  rules: [
    {
      id: 'rule-morning-studio',
      projectName: 'Morning Studio',
      teamId: 'team-support-ops',
      activeDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      startTime: '08:30',
      endTime: '12:00',
      strictLock: true,
      blockedCategories: ['social', 'video', 'chat'],
      blockedDomains: DEFAULT_ADDITIONAL_DOMAINS.map((d) => ({ ...d })),
      lockIncognito: true,
      createdAt: '2026-12-08T08:00:00Z',
    },
    {
      id: 'rule-afternoon-gate',
      projectName: 'Afternoon Gate',
      teamId: 'team-support-ops',
      activeDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      startTime: '13:30',
      endTime: '16:00',
      strictLock: false,
      blockedCategories: ['social', 'video'],
      blockedDomains: DEFAULT_ADDITIONAL_DOMAINS.map((d) => ({
        ...d,
        enabled: d.id !== 'dom-email',
      })),
      lockIncognito: true,
      createdAt: '2026-12-08T08:15:00Z',
    },
  ],
  globalDomains: [
    ...DEFAULT_ADDITIONAL_DOMAINS.map((d) => ({ ...d })),
    { id: 'dom-reddit', name: 'Reddit', domain: 'reddit.com', category: 'news', enabled: false },
    { id: 'dom-netflix', name: 'Netflix', domain: 'netflix.com', category: 'video', enabled: true },
    { id: 'dom-amazon', name: 'Amazon', domain: 'amazon.com', category: 'shopping', enabled: false },
  ],
  teams: [
    {
      id: 'team-support-ops',
      name: 'Support Ops',
      description: 'Customer resolution sprints with morning strict lock and afternoon review gates.',
      memberCountLabel: 18,
      members: [
        { id: 'm1', name: 'Aarav Mehta', role: 'Ops Lead', email: 'aarav@mindspace.io', status: 'Focusing', weeklyHours: 24.5 },
        { id: 'm2', name: 'Elena Rostova', role: 'Escalation Specialist', email: 'elena@mindspace.io', status: 'Focusing', weeklyHours: 22.0 },
        { id: 'm3', name: 'Marcus Chen', role: 'QA Analyst', email: 'marcus@mindspace.io', status: 'On Break', weeklyHours: 19.5 },
        { id: 'm4', name: 'Sofia Alvarez', role: 'Knowledge Manager', email: 'sofia@mindspace.io', status: 'Available', weeklyHours: 21.0 },
      ],
    },
    {
      id: 'team-study-cohort',
      name: 'CS Finals Study Group',
      description: 'Structured 50/10 exam prep blocks with phone-away alerts and social feed locks.',
      memberCountLabel: 6,
      members: [
        { id: 'm5', name: 'Rohan Kapoor', role: 'Algorithms Track', email: 'rohan@uni.edu', status: 'Focusing', weeklyHours: 27.0 },
        { id: 'm6', name: 'Hannah Brooks', role: 'Systems Track', email: 'hannah@uni.edu', status: 'Focusing', weeklyHours: 25.5 },
        { id: 'm7', name: 'Liam O’Connor', role: 'ML Track', email: 'liam@uni.edu', status: 'On Break', weeklyHours: 18.0 },
      ],
    },
    {
      id: 'team-product-design',
      name: 'Product Design',
      description: 'Protected critique-free studio mornings for deep interface craftsmanship.',
      memberCountLabel: 9,
      members: [
        { id: 'm8', name: 'Clara Lindqvist', role: 'Principal Designer', email: 'clara@mindspace.io', status: 'Focusing', weeklyHours: 23.0 },
        { id: 'm9', name: 'Devon Brooks', role: 'Design Systems', email: 'devon@mindspace.io', status: 'Available', weeklyHours: 20.5 },
      ],
    },
    {
      id: 'team-personal',
      name: 'Personal Workspace',
      description: 'Solo study and deep work space tailored for individual focus rituals.',
      memberCountLabel: 1,
      members: [
        { id: 'm10', name: 'You (Workspace Owner)', role: 'Focused Learner', email: 'owner@mindspace.local', status: 'Focusing', weeklyHours: 25.0 },
      ],
    },
  ],
  // Base hours matching the PDF bar chart: Mon 5, Tue 6, Wed 2, Thu 7, Fri 5
  dailyBaseHours: {
    Mon: 5,
    Tue: 6,
    Wed: 2,
    Thu: 7,
    Fri: 5,
    Sat: 0,
    Sun: 0,
  },
  sessions: [
    {
      id: 'sess-1',
      title: 'Distributed Systems Reading & Notes',
      day: 'Thu',
      dateISO: '2026-12-10T10:30:00Z',
      durationMinutes: 50,
      mode: 'Deep Study',
      teamId: 'team-study-cohort',
      distractionsCount: 0,
      completed: true,
    },
    {
      id: 'sess-2',
      title: 'Morning Studio Ticket Audit',
      day: 'Fri',
      dateISO: '2026-12-11T09:15:00Z',
      durationMinutes: 45,
      mode: 'Sprint',
      teamId: 'team-support-ops',
      distractionsCount: 1,
      completed: true,
    },
    {
      id: 'sess-3',
      title: 'Linear Algebra Problem Set 7',
      day: 'Tue',
      dateISO: '2026-12-08T14:00:00Z',
      durationMinutes: 25,
      mode: 'Pomodoro',
      teamId: 'team-personal',
      distractionsCount: 0,
      completed: true,
    },
  ],
  alerts: [
    {
      id: 'alert-1',
      timestamp: '09:42 AM',
      day: 'Fri',
      source: 'website',
      detail: 'Blocked attempt to open youtube.com during Morning Studio',
      ruleName: 'Morning Studio',
      resolved: true,
    },
    {
      id: 'alert-2',
      timestamp: '10:18 AM',
      day: 'Thu',
      source: 'phone',
      detail: 'Mobile phone pickup alert triggered — focus resumed in 14s',
      ruleName: 'Morning Studio',
      resolved: true,
    },
    {
      id: 'alert-3',
      timestamp: '02:05 PM',
      day: 'Wed',
      source: 'noise',
      detail: 'Ambient noise spike detected — Library Brown Noise shield enabled',
      ruleName: 'Afternoon Gate',
      resolved: true,
    },
  ],
};
