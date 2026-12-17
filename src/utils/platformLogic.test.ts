import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReportsCsv,
  evaluateUrlAgainstPolicies,
  formatDateIST,
  formatDateTimeIST,
  formatTimeIST,
  generateOrgCode,
  getStrictLockStatusForGroup,
  isScheduleActiveAt,
  normalizeDomain,
  parseExtraDomainsInput,
  parseUsersCsv,
} from './platformLogic';
import {
  buildOrgDatasetFromSeed,
  DEMO_PASSWORD,
  findSeedUserByLogin,
  INDIA_SEED_DATA,
} from '../data/demoSeed';
import type { BlockRule, Group, LabSession, Organization, Schedule, UserProfile } from '../types/platform';

const mockOrg: Organization = {
  id: 'org_kgit',
  name: 'Kolkata Institute of Technology & Management',
  orgCode: 'KGIT24',
  adminUid: 'usr_a1',
  orgType: 'college',
  location: 'Salt Lake, Kolkata, West Bengal',
  timezone: 'Asia/Kolkata',
  whitelistMode: false,
  allowedDomains: ['nptel.ac.in', 'swayam.gov.in'],
  defaultPomodoroMinutes: 25,
  defaultBreakMinutes: 5,
  strictLockDefault: true,
  blockedMessage: 'Blocked during active IST lab window.',
  seeded: true,
  createdAt: '2026-12-14T09:00:00+05:30',
  updatedAt: '2026-12-17T10:00:00+05:30',
};

const mockRules: BlockRule[] = [
  { id: 'r1', orgId: 'org_kgit', groupId: 'g1', type: 'website', value: 'hotstar.com', mode: 'block', enabled: true, createdBy: 'usr_a1', createdAt: '', updatedAt: '' },
  { id: 'r2', orgId: 'org_kgit', groupId: 'all', type: 'category', value: 'social', mode: 'block', enabled: true, createdBy: 'usr_a1', createdAt: '', updatedAt: '' },
  { id: 'r3', orgId: 'org_kgit', groupId: 'g1', type: 'keyword', value: 'cricbuzz', mode: 'block', enabled: true, createdBy: 'usr_a1', createdAt: '', updatedAt: '' },
  { id: 'r4', orgId: 'org_kgit', groupId: 'g1', type: 'website', value: 'nptel.ac.in', mode: 'allow', enabled: true, createdBy: 'usr_a1', createdAt: '', updatedAt: '' },
  {
    id: 'r5',
    orgId: 'org_kgit',
    groupId: 'g1',
    type: 'category',
    value: 'shopping',
    domains: ['flipkart.com', 'zomato.com'],
    mode: 'block',
    enabled: true,
    createdBy: 'usr_a1',
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'r6',
    orgId: 'org_kgit',
    groupId: 'g1',
    type: 'whitelist',
    value: 'study_portals',
    domains: ['swayam.gov.in', 'docs.python.org'],
    mode: 'allow',
    enabled: true,
    createdBy: 'usr_a1',
    createdAt: '',
    updatedAt: '',
  },
];

test('generateOrgCode creates uppercase code with prefix and 4 digits', () => {
  const code = generateOrgCode('Kolkata Engineering', 4821);
  assert.match(code, /^[A-Z0-9]+-\d{4}$/);
  assert.equal(code, 'KOLKAT-5821');
});

test('normalizeDomain strips protocol, www, path, and port', () => {
  assert.equal(normalizeDomain('https://www.Hotstar.com/in/sports'), 'hotstar.com');
  assert.equal(normalizeDomain('http://flipkart.com:8080/offers'), 'flipkart.com');
});

test('IST date and time formatters use DD-MM-YYYY and Asia/Kolkata', () => {
  // 2026-12-14T04:00:00Z == 2026-12-14 09:30 IST -> 14-12-2026
  const sample = '2026-12-14T04:00:00Z';
  assert.equal(formatDateIST(sample), '14-12-2026');
  assert.equal(formatTimeIST(sample), '09:30 IST');
  assert.equal(formatDateTimeIST(sample), '14-12-2026 09:30 IST');
});

test('evaluateUrlAgainstPolicies checks websites, Indian categories, domains arrays, whitelist rules, and whitelist mode', () => {
  assert.equal(evaluateUrlAgainstPolicies('https://www.hotstar.com/in', mockOrg, mockRules, 'g1').blocked, true);
  assert.equal(evaluateUrlAgainstPolicies('https://sharechat.com/feed', mockOrg, mockRules, 'g1').blocked, true);
  assert.equal(evaluateUrlAgainstPolicies('https://www.flipkart.com/big-billion', mockOrg, mockRules, 'g1').blocked, true);
  assert.equal(evaluateUrlAgainstPolicies('https://example.com/cricbuzz-live', mockOrg, mockRules, 'g1').blocked, true);
  assert.equal(evaluateUrlAgainstPolicies('https://nptel.ac.in/courses/106', mockOrg, mockRules, 'g1').blocked, false);
  assert.equal(evaluateUrlAgainstPolicies('https://swayam.gov.in/explorer', mockOrg, mockRules, 'g1').blocked, false);

  const wlOrg = { ...mockOrg, whitelistMode: true };
  assert.equal(evaluateUrlAgainstPolicies('https://nptel.ac.in/noc', wlOrg, mockRules, 'g1').blocked, false);
  assert.equal(evaluateUrlAgainstPolicies('https://wikipedia.org', wlOrg, mockRules, 'g1').blocked, true);

  // Multi-domain website rule & Personal Custom Blocker
  const extraAppsRule: BlockRule = {
    id: 'r_extra',
    orgId: 'org_kgit',
    groupId: 'g1',
    type: 'website',
    value: 'instagram.com',
    domains: ['instagram.com', 'youtube.com', 'twitch.tv'],
    mode: 'block',
    enabled: true,
    createdBy: 'usr_a1',
    createdAt: '',
    updatedAt: '',
  };
  assert.equal(evaluateUrlAgainstPolicies('https://www.twitch.tv/stream', mockOrg, [extraAppsRule], 'g1').blocked, true);
  assert.equal(evaluateUrlAgainstPolicies('https://open.spotify.com', mockOrg, mockRules, 'g1').blocked, false);
  const personalRes = evaluateUrlAgainstPolicies('https://open.spotify.com', mockOrg, mockRules, 'g1', ['spotify.com']);
  assert.equal(personalRes.blocked, true);
  assert.equal(personalRes.matchedRule, 'Personal Custom Blocker');
});

test('parseExtraDomainsInput cleans, splits, and deduplicates multiple apps and domains', () => {
  const parsed = parseExtraDomainsInput('https://www.Instagram.com/reels, youtube.com\ntwitch.tv  instagram.com invalid');
  assert.deepEqual(parsed, ['instagram.com', 'youtube.com', 'twitch.tv']);
});

test('getStrictLockStatusForGroup detects active strict lock sessions and IST schedules', () => {
  const future = new Date(Date.now() + 30 * 60000).toISOString();
  const sessions: LabSession[] = [
    {
      id: 's1',
      orgId: 'org_kgit',
      groupId: 'g1',
      title: 'Operating Systems Lab',
      durationMinutes: 60,
      strictLock: true,
      status: 'active',
      startedBy: 'usr_a1',
      startedAt: new Date().toISOString(),
      endsAt: future,
      endedAt: '',
      updatedAt: new Date().toISOString(),
    },
  ];
  assert.equal(getStrictLockStatusForGroup('g1', sessions, []).locked, true);
  assert.equal(getStrictLockStatusForGroup('g2', sessions, []).locked, false);

  // Monday 10:00 IST == 04:30 UTC
  const monday10amIst = new Date('2026-12-14T04:30:00Z');
  const sch: Schedule = {
    id: 'sch1',
    orgId: 'org_kgit',
    groupId: 'g2',
    name: 'Morning Lab Practical',
    days: [1, 2, 3, 4, 5],
    startTime: '09:00',
    endTime: '11:00',
    strictLock: true,
    enabled: true,
    createdBy: 'usr_a1',
    createdAt: '',
    updatedAt: '',
  };
  assert.equal(isScheduleActiveAt(sch, monday10amIst), true);
  assert.equal(getStrictLockStatusForGroup('g2', [], [sch], monday10amIst).locked, true);
});

test('parseUsersCsv parses valid rows, resolves groups, and flags bad emails', () => {
  const groups: Group[] = [
    {
      id: 'grp_kgit_cse_a',
      orgId: 'org_kgit',
      name: 'CSE 3rd Year – Lab 1 (Section A)',
      location: 'Salt Lake, Kolkata',
      description: '',
      createdBy: 'usr_a1',
      createdAt: '',
      updatedAt: '',
    },
  ];
  const csv = `name,email,memberId,role,group\nRohit Chatterjee,rohit.cse22031@kitm.example.in,CSE22-031,user,CSE 3rd Year – Lab 1 (Section A)\nBad Row,not-an-email,CSE22-099,user,`;
  const parsed = parseUsersCsv(csv, groups, 'grp_kgit_cse_a');
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].error, undefined);
  assert.equal(parsed[0].groupId, 'grp_kgit_cse_a');
  assert.ok(parsed[1].error);
});

test('buildReportsCsv outputs escaped CSV header and user rows', () => {
  const groups: Group[] = [
    {
      id: 'grp_kgit_cse_a',
      orgId: 'org_kgit',
      name: 'CSE 3rd Year – Lab 1 (Section A)',
      location: 'Kolkata',
      description: '',
      createdBy: 'usr_a1',
      createdAt: '',
      updatedAt: '',
    },
  ];
  const users: UserProfile[] = [
    {
      uid: 'usr_003',
      orgId: 'org_kgit',
      orgCode: 'KGIT24',
      groupId: 'grp_kgit_cse_a',
      name: 'Chatterjee, Rohit',
      memberId: 'CSE22-031',
      email: 'rohit.cse22031@kitm.example.in',
      role: 'user',
      status: 'active',
      online: true,
      streakDays: 5,
      totalFocusMinutes: 150,
      sessionsCompleted: 6,
      lastFocusDate: '2026-12-17',
      createdAt: '',
      updatedAt: '',
    },
  ];
  const csv = buildReportsCsv(users, groups, [], []);
  assert.ok(csv.includes('"Chatterjee, Rohit"'));
  assert.ok(csv.includes('2.5'));
});

test('INDIA_SEED_DATA matches exact counts and resolves required demo logins', () => {
  assert.equal(INDIA_SEED_DATA.organizations.length, 6);
  assert.equal(INDIA_SEED_DATA.groups.length, 12);
  assert.equal(INDIA_SEED_DATA.users.length, 52);
  assert.equal(INDIA_SEED_DATA.rules.length, 88);
  assert.equal(INDIA_SEED_DATA.schedules.length, 12);
  assert.equal(INDIA_SEED_DATA.sessions.length, 8);
  assert.equal(INDIA_SEED_DATA.blockLogs.length, 40);
  assert.equal(INDIA_SEED_DATA.unblockRequests.length, 6);
  assert.equal(INDIA_SEED_DATA.announcements.length, 4);
  assert.equal(INDIA_SEED_DATA.auditLogs.length, 6);

  const kgit = buildOrgDatasetFromSeed('org_kgit');
  assert.equal(kgit.organization.orgCode, 'KGIT24');
  assert.equal(kgit.organization.timezone, 'Asia/Kolkata');

  // Admin usr_a1 (Kolkata college)
  const admin1 = findSeedUserByLogin({ role: 'admin', identifier: 'usr_a1', password: DEMO_PASSWORD });
  assert.ok(admin1 && 'user' in admin1);
  assert.equal(admin1.user.uid, 'usr_a1');
  assert.equal(admin1.user.orgCode, 'KGIT24');

  // Student usr_003 (loginId CSE22-031, KGIT24)
  const stu = findSeedUserByLogin({
    role: 'user',
    orgCode: 'KGIT24',
    identifier: 'CSE22-031',
    password: DEMO_PASSWORD,
  });
  assert.ok(stu && 'user' in stu);
  assert.equal(stu.user.uid, 'usr_003');
  assert.equal(stu.user.name, 'Rohit Chatterjee');

  // Office admin usr_a4 (NovaTech, NOVA24)
  const admin4 = findSeedUserByLogin({
    role: 'admin',
    orgCode: 'NOVA24',
    identifier: 'usr_a4',
    password: DEMO_PASSWORD,
  });
  assert.ok(admin4 && 'user' in admin4);
  assert.equal(admin4.user.uid, 'usr_a4');
  assert.equal(admin4.user.orgCode, 'NOVA24');
});
