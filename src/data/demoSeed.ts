import rawSeedJson from './mindspace_india_seed_data.json';
import type {
  Announcement,
  AuditLog,
  BlockLog,
  BlockRule,
  FocusLog,
  Group,
  LabSession,
  Organization,
  OrgType,
  Schedule,
  SessionStatus,
  UnblockRequest,
  UserProfile,
} from '../types/platform';

export const DEMO_PASSWORD = 'Demo@1234';
export const DEFAULT_SEED_ORG_ID = 'org_kgit';

export interface WorkspaceDataset {
  organization: Organization;
  groups: Group[];
  users: UserProfile[];
  rules: BlockRule[];
  schedules: Schedule[];
  sessions: LabSession[];
  blockLogs: BlockLog[];
  unblockRequests: UnblockRequest[];
  auditLogs: AuditLog[];
  announcements: Announcement[];
  focusLogs: FocusLog[];
}

interface RawSeedOrg {
  id: string;
  name: string;
  type: OrgType;
  location: string;
  orgCode: string;
  timezone: string;
}

interface RawSeedGroup {
  id: string;
  orgId: string;
  name: string;
  kind: 'lab' | 'team';
  capacity: number;
}

interface RawSeedUser {
  id: string;
  orgId: string;
  groupId: string | null;
  name: string;
  title: string;
  role: 'admin' | 'user';
  loginId?: string;
  email: string;
  status: 'active' | 'inactive';
}

interface RawSeedRule {
  id: string;
  orgId: string;
  groupId: string;
  type: 'category' | 'whitelist' | 'keyword';
  category: string;
  domains: string[];
  action: 'block' | 'allow';
  active: boolean;
}

interface RawSeedSchedule {
  id: string;
  groupId: string;
  orgId: string;
  label: string;
  days: string[];
  start: string;
  end: string;
  timezone: string;
  strictLock: boolean;
}

interface RawSeedSession {
  id: string;
  groupId: string;
  orgId: string;
  title: string;
  startsAt: string;
  durationMin: number;
  status: SessionStatus;
  lockedRules: boolean;
}

interface RawSeedBlockLog {
  id: string;
  orgId: string;
  userId: string;
  userName: string;
  groupId: string;
  sessionId: string;
  domain: string;
  timestamp: string;
  action: string;
}

interface RawSeedUnblockRequest {
  id: string;
  userId: string;
  userName: string;
  orgId: string;
  groupId: string;
  domain: string;
  reason: string;
  status: 'pending' | 'approved' | 'denied';
  requestedAt: string;
}

interface RawSeedAnnouncement {
  id: string;
  orgId: string;
  groupId: string;
  message: string;
  postedBy: string;
  postedAt: string;
}

interface RawSeedAuditLog {
  id: string;
  orgId: string;
  adminId: string;
  action: string;
  timestamp: string;
}

interface RawIndiaSeedFile {
  organizations: RawSeedOrg[];
  groups: RawSeedGroup[];
  users: RawSeedUser[];
  rules: RawSeedRule[];
  schedules: RawSeedSchedule[];
  sessions: RawSeedSession[];
  blockLogs: RawSeedBlockLog[];
  unblockRequests: RawSeedUnblockRequest[];
  announcements: RawSeedAnnouncement[];
  auditLogs: RawSeedAuditLog[];
}

export const INDIA_SEED_DATA = rawSeedJson as RawIndiaSeedFile;

const DAY_NAME_TO_NUM: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const SEED_BASE_ISO = '2026-12-14T09:00:00+05:30';

export const ALL_INDIA_ORGS = INDIA_SEED_DATA.organizations;

function findAdminForOrg(orgId: string): RawSeedUser | undefined {
  return INDIA_SEED_DATA.users.find((u) => u.orgId === orgId && u.role === 'admin');
}

function deterministicUserFocusStats(u: RawSeedUser, index: number, blockedCount: number): {
  streakDays: number;
  sessionsCompleted: number;
  totalFocusMinutes: number;
  online: boolean;
  lastFocusDate: string;
} {
  if (u.status === 'inactive') {
    return {
      streakDays: 0,
      sessionsCompleted: 2,
      totalFocusMinutes: 50,
      online: false,
      lastFocusDate: '2026-12-14',
    };
  }
  if (u.role === 'admin') {
    return {
      streakDays: 12,
      sessionsCompleted: 18,
      totalFocusMinutes: 540,
      online: true,
      lastFocusDate: '2026-12-17',
    };
  }
  const baseSessions = 6 + ((index * 3 + blockedCount) % 10);
  return {
    streakDays: 3 + ((index + 2) % 9),
    sessionsCompleted: baseSessions,
    totalFocusMinutes: baseSessions * 25 + ((index % 3) * 25),
    online: index % 4 !== 3,
    lastFocusDate: '2026-12-17',
  };
}

export function buildOrgDatasetFromSeed(orgId: string = DEFAULT_SEED_ORG_ID): WorkspaceDataset {
  const rawOrg =
    INDIA_SEED_DATA.organizations.find((o) => o.id === orgId) ?? INDIA_SEED_DATA.organizations[0];
  const adminUser = findAdminForOrg(rawOrg.id);
  const adminUid = adminUser?.id ?? 'usr_a1';

  const rawRules = INDIA_SEED_DATA.rules.filter((r) => r.orgId === rawOrg.id);
  const whitelistDomains = Array.from(
    new Set(
      rawRules
        .filter((r) => r.type === 'whitelist' || r.action === 'allow')
        .flatMap((r) => r.domains)
    )
  ).slice(0, 50);

  const organization: Organization = {
    id: rawOrg.id,
    name: rawOrg.name,
    orgCode: rawOrg.orgCode,
    adminUid,
    orgType: rawOrg.type,
    location: rawOrg.location,
    timezone: rawOrg.timezone,
    whitelistMode: false,
    allowedDomains: whitelistDomains,
    defaultPomodoroMinutes: 25,
    defaultBreakMinutes: 5,
    strictLockDefault: true,
    blockedMessage: `Blocked by MindSpace (${rawOrg.orgCode}) during active IST focus hours.`,
    seeded: true,
    createdAt: SEED_BASE_ISO,
    updatedAt: '2026-12-17T10:00:00+05:30',
  };

  const groups: Group[] = INDIA_SEED_DATA.groups
    .filter((g) => g.orgId === rawOrg.id)
    .map((g) => ({
      id: g.id,
      orgId: g.orgId,
      name: g.name,
      location: `${rawOrg.location} · ${g.kind === 'lab' ? `Computer Lab (${g.capacity} seats)` : `Team (${g.capacity} seats)`}`,
      description:
        g.kind === 'lab'
          ? `Student computer lab with capacity for ${g.capacity} workstations (${rawOrg.timezone}).`
          : `Workspace team with capacity for ${g.capacity} members (${rawOrg.timezone}).`,
      kind: g.kind,
      capacity: g.capacity,
      createdBy: adminUid,
      createdAt: SEED_BASE_ISO,
      updatedAt: SEED_BASE_ISO,
    }));

  const rawOrgBlockLogs = INDIA_SEED_DATA.blockLogs.filter((b) => b.orgId === rawOrg.id);

  const users: UserProfile[] = INDIA_SEED_DATA.users
    .filter((u) => u.orgId === rawOrg.id)
    .map((u, idx) => {
      const blockedByUser = rawOrgBlockLogs.filter((b) => b.userId === u.id).length;
      const stats = deterministicUserFocusStats(u, idx, blockedByUser);
      return {
        uid: u.id,
        orgId: rawOrg.id,
        orgCode: rawOrg.orgCode,
        groupId: u.groupId ?? '',
        name: u.name,
        title: u.title,
        memberId: u.loginId ?? u.id.toUpperCase(),
        email: u.email,
        role: u.role,
        status: u.status === 'inactive' ? 'deactivated' : 'active',
        online: stats.online,
        streakDays: stats.streakDays,
        totalFocusMinutes: stats.totalFocusMinutes,
        sessionsCompleted: stats.sessionsCompleted,
        lastFocusDate: stats.lastFocusDate,
        createdAt: SEED_BASE_ISO,
        updatedAt: '2026-12-17T09:00:00+05:30',
      };
    });

  const rules: BlockRule[] = rawRules.map((r) => ({
    id: r.id,
    orgId: r.orgId,
    groupId: r.groupId,
    type: r.type,
    value: r.category,
    domains: [...r.domains],
    mode: r.action,
    enabled: r.active,
    createdBy: adminUid,
    createdAt: SEED_BASE_ISO,
    updatedAt: SEED_BASE_ISO,
  }));

  const schedules: Schedule[] = INDIA_SEED_DATA.schedules
    .filter((s) => s.orgId === rawOrg.id)
    .map((s) => ({
      id: s.id,
      orgId: s.orgId,
      groupId: s.groupId,
      name: s.label,
      days: s.days.map((d) => DAY_NAME_TO_NUM[d] ?? 1),
      startTime: s.start,
      endTime: s.end,
      timezone: s.timezone,
      strictLock: s.strictLock,
      enabled: true,
      createdBy: adminUid,
      createdAt: SEED_BASE_ISO,
      updatedAt: SEED_BASE_ISO,
    }));

  const sessions: LabSession[] = INDIA_SEED_DATA.sessions
    .filter((s) => s.orgId === rawOrg.id)
    .map((s) => {
      const startMs = Date.parse(s.startsAt);
      const endsAt = new Date(startMs + s.durationMin * 60000).toISOString();
      return {
        id: s.id,
        orgId: s.orgId,
        groupId: s.groupId,
        title: s.title,
        durationMinutes: s.durationMin,
        strictLock: s.lockedRules,
        status: s.status,
        startedBy: adminUid,
        startedAt: s.startsAt,
        endsAt,
        endedAt: s.status === 'completed' ? endsAt : '',
        updatedAt: s.startsAt,
      };
    });

  const blockLogs: BlockLog[] = rawOrgBlockLogs
    .map((b) => {
      const matchingRule = rules.find(
        (r) => r.groupId === b.groupId && r.domains?.some((d) => d === b.domain)
      );
      return {
        id: b.id,
        orgId: b.orgId,
        groupId: b.groupId,
        userId: b.userId,
        userName: b.userName,
        sessionId: b.sessionId,
        url: `https://${b.domain}`,
        domain: b.domain,
        ruleLabel: matchingRule?.value ?? b.domain,
        source: 'extension' as const,
        createdAt: b.timestamp,
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const unblockRequests: UnblockRequest[] = INDIA_SEED_DATA.unblockRequests
    .filter((r) => r.orgId === rawOrg.id)
    .map((r) => ({
      id: r.id,
      orgId: r.orgId,
      groupId: r.groupId,
      userId: r.userId,
      userName: r.userName,
      domain: r.domain,
      reason: r.reason,
      status: r.status,
      reviewedBy: r.status === 'pending' ? '' : adminUid,
      reviewNote:
        r.status === 'approved'
          ? 'Approved for course/work task'
          : r.status === 'denied'
          ? 'Denied during active lab policy window'
          : '',
      createdAt: r.requestedAt,
      updatedAt: r.requestedAt,
    }));

  const announcements: Announcement[] = INDIA_SEED_DATA.announcements
    .filter((a) => a.orgId === rawOrg.id)
    .map((a) => {
      const poster = users.find((u) => u.uid === a.postedBy);
      const grp = groups.find((g) => g.id === a.groupId);
      return {
        id: a.id,
        orgId: a.orgId,
        groupId: a.groupId,
        title: grp ? `${grp.name} · Notice` : 'Workspace Announcement',
        message: a.message,
        priority: 'important',
        authorId: a.postedBy,
        authorName: poster?.name ?? adminUser?.name ?? 'Administrator',
        createdAt: a.postedAt,
      };
    });

  const auditLogs: AuditLog[] = INDIA_SEED_DATA.auditLogs
    .filter((l) => l.orgId === rawOrg.id)
    .map((l) => {
      const actor = users.find((u) => u.uid === l.adminId);
      return {
        id: l.id,
        orgId: l.orgId,
        actorId: l.adminId,
        actorName: actor?.name ?? adminUser?.name ?? 'Administrator',
        action: l.action.toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 48),
        targetType: 'policy',
        targetLabel: rawOrg.orgCode,
        details: l.action,
        createdAt: l.timestamp,
      };
    });

  const memberUsers = users.filter((u) => u.role === 'user' && u.status === 'active');
  const focusLogs: FocusLog[] = memberUsers.slice(0, 4).map((u, idx) => ({
    id: `fl_${rawOrg.id}_${idx + 1}`,
    orgId: rawOrg.id,
    groupId: u.groupId || 'all',
    userId: u.uid,
    userName: u.name,
    durationMinutes: 25,
    mode: idx % 2 === 0 ? 'pomodoro' : 'deep_study',
    strictLocked: true,
    completed: true,
    createdAt: `2026-12-16T1${idx}:30:00+05:30`,
  }));

  return {
    organization,
    groups,
    users,
    rules,
    schedules,
    sessions,
    blockLogs,
    unblockRequests,
    auditLogs,
    announcements,
    focusLogs,
  };
}

export function createDemoWorkspaceDataset(orgId: string = DEFAULT_SEED_ORG_ID): WorkspaceDataset {
  return buildOrgDatasetFromSeed(orgId);
}

export function findSeedUserByLogin(params: {
  role: 'admin' | 'user';
  orgCode?: string;
  identifier: string;
  password: string;
}): { user: UserProfile; orgId: string } | { error: string } | null {
  if (params.password !== DEMO_PASSWORD) {
    return null;
  }

  const ident = params.identifier.trim().toLowerCase();
  const orgCodeFilter = params.orgCode?.trim().toUpperCase();

  let targetOrgIds = INDIA_SEED_DATA.organizations.map((o) => o.id);
  if (orgCodeFilter) {
    const orgMatch = INDIA_SEED_DATA.organizations.find(
      (o) => o.orgCode.toUpperCase() === orgCodeFilter
    );
    if (!orgMatch) return null;
    targetOrgIds = [orgMatch.id];
  }

  const matchedRaw = INDIA_SEED_DATA.users.find((u) => {
    if (!targetOrgIds.includes(u.orgId)) return false;
    if (params.role === 'admin' && u.role !== 'admin') return false;
    return (
      u.id.toLowerCase() === ident ||
      u.email.toLowerCase() === ident ||
      (u.loginId ? u.loginId.toLowerCase() === ident : false)
    );
  });

  if (!matchedRaw) return null;
  if (matchedRaw.status === 'inactive') {
    return { error: 'This account is inactive. Contact your administrator.' };
  }

  const ds = buildOrgDatasetFromSeed(matchedRaw.orgId);
  const mappedUser = ds.users.find((u) => u.uid === matchedRaw.id);
  if (!mappedUser) return null;

  return { user: mappedUser, orgId: matchedRaw.orgId };
}
