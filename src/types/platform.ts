export type UserRole = 'admin' | 'user';
export type UserStatus = 'active' | 'deactivated';
export type RuleType = 'website' | 'category' | 'keyword' | 'whitelist';
export type RuleCategory =
  | 'social'
  | 'games'
  | 'streaming'
  | 'ai_chat'
  | 'shopping'
  | 'cricket';
export type RuleMode = 'block' | 'allow';
export type SessionStatus = 'active' | 'scheduled' | 'completed' | 'ended';
export type RequestStatus = 'pending' | 'approved' | 'denied';
export type FocusMode = 'pomodoro' | 'deep_study' | 'sprint' | 'custom';
export type AnnouncementPriority = 'normal' | 'important';
export type OrgType = 'college' | 'office';

export interface PersonalBlockerState {
  domains: string[];
  durationMinutes: number;
  strictLock: boolean;
  active: boolean;
  startedAt: string;
  endsAt: string;
}

export interface Organization {
  id: string;
  name: string;
  orgCode: string;
  adminUid: string;
  orgType?: OrgType;
  location?: string;
  timezone?: string;
  whitelistMode: boolean;
  allowedDomains: string[];
  defaultPomodoroMinutes: number;
  defaultBreakMinutes: number;
  strictLockDefault: boolean;
  blockedMessage: string;
  seeded: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  orgId: string;
  orgCode: string;
  groupId: string;
  name: string;
  title?: string;
  memberId: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  online: boolean;
  streakDays: number;
  totalFocusMinutes: number;
  sessionsCompleted: number;
  lastFocusDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface Group {
  id: string;
  orgId: string;
  name: string;
  location: string;
  description: string;
  kind?: 'lab' | 'team';
  capacity?: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface BlockRule {
  id: string;
  orgId: string;
  groupId: string; // 'all' or groupId
  type: RuleType;
  value: string;
  domains?: string[];
  mode: RuleMode;
  enabled: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Schedule {
  id: string;
  orgId: string;
  groupId: string; // 'all' or groupId
  name: string;
  days: number[]; // 0 = Sun ... 6 = Sat
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  timezone?: string;
  strictLock: boolean;
  enabled: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface LabSession {
  id: string;
  orgId: string;
  groupId: string;
  title: string;
  durationMinutes: number;
  strictLock: boolean;
  status: SessionStatus;
  startedBy: string;
  startedAt: string;
  endsAt: string;
  endedAt: string;
  updatedAt: string;
}

export interface BlockLog {
  id: string;
  orgId: string;
  groupId: string;
  userId: string;
  userName: string;
  sessionId?: string;
  url: string;
  domain: string;
  ruleLabel: string;
  source: 'extension' | 'web';
  createdAt: string;
}

export interface UnblockRequest {
  id: string;
  orgId: string;
  groupId: string;
  userId: string;
  userName: string;
  domain: string;
  reason: string;
  status: RequestStatus;
  reviewedBy: string;
  reviewNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  orgId: string;
  actorId: string;
  actorName: string;
  action: string;
  targetType: string;
  targetLabel: string;
  details: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  orgId: string;
  groupId: string; // 'all' or groupId
  title: string;
  message: string;
  priority: AnnouncementPriority;
  authorId: string;
  authorName: string;
  createdAt: string;
}

export interface FocusLog {
  id: string;
  orgId: string;
  groupId: string;
  userId: string;
  userName: string;
  durationMinutes: number;
  mode: FocusMode;
  strictLocked: boolean;
  completed: boolean;
  createdAt: string;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export type AppRoute =
  | 'landing'
  | 'privacy'
  | 'admin-auth'
  | 'user-auth'
  | 'admin-dashboard'
  | 'user-dashboard';

export type AdminSection =
  | 'overview'
  | 'groups'
  | 'users'
  | 'rules'
  | 'schedules'
  | 'sessions'
  | 'whitelist'
  | 'unblock-requests'
  | 'reports'
  | 'audit-log'
  | 'announcements'
  | 'settings';
