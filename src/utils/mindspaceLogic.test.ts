import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkUrlBlocked,
  computeDailyProductivityHours,
  computeFocusIntegrity,
  formatActiveDaysSummary,
  formatTimerSeconds,
  getNextTimerPhase,
  getScheduleByDay,
  normalizeDomainInput,
  validateBlockRule,
} from './mindspaceLogic';
import { INITIAL_STATE } from '../data/seedData';

test('validateBlockRule rejects empty name, no active days, or reversed times', () => {
  const emptyName = validateBlockRule({
    projectName: '   ',
    activeDays: ['Mon'],
    startTime: '09:00',
    endTime: '11:00',
  });
  assert.equal(emptyName.valid, false);
  assert.ok(emptyName.errors.projectName);

  const noDays = validateBlockRule({
    projectName: 'Focus Block',
    activeDays: [],
    startTime: '09:00',
    endTime: '11:00',
  });
  assert.equal(noDays.valid, false);
  assert.ok(noDays.errors.activeDays);

  const badWindow = validateBlockRule({
    projectName: 'Focus Block',
    activeDays: ['Mon'],
    startTime: '14:00',
    endTime: '12:00',
  });
  assert.equal(badWindow.valid, false);
  assert.ok(badWindow.errors.timeWindow);

  const good = validateBlockRule({
    projectName: 'Deep Work',
    activeDays: ['Mon', 'Wed'],
    startTime: '09:00',
    endTime: '11:30',
  });
  assert.equal(good.valid, true);
});

test('formatActiveDaysSummary formats contiguous ranges and discrete days cleanly', () => {
  assert.equal(formatActiveDaysSummary(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']), 'Mon - Fri');
  assert.equal(formatActiveDaysSummary(['Mon', 'Wed', 'Fri']), 'Mon, Wed, Fri');
  assert.equal(formatActiveDaysSummary(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']), 'Every day');
  assert.equal(formatActiveDaysSummary([]), 'No days selected');
});

test('getScheduleByDay groups and sorts rules chronologically across Mon-Sun', () => {
  const schedule = getScheduleByDay(INITIAL_STATE.rules);
  assert.equal(schedule.Mon.length, 2);
  assert.equal(schedule.Mon[0].projectName, 'Morning Studio');
  assert.equal(schedule.Mon[1].projectName, 'Afternoon Gate');
  assert.equal(schedule.Sat.length, 0);
  assert.equal(schedule.Sun.length, 0);
});

test('normalizeDomainInput handles bare app names and full URLs', () => {
  assert.deepEqual(normalizeDomainInput('https://www.TikTok.com/explore'), {
    name: 'TikTok',
    domain: 'tiktok.com',
  });
  assert.deepEqual(normalizeDomainInput('Discord'), {
    name: 'Discord',
    domain: 'discord.com',
  });
  assert.equal(normalizeDomainInput('   '), null);
});

test('checkUrlBlocked detects blocked sites across global domains and active rules', () => {
  const blocked = checkUrlBlocked(
    'https://www.instagram.com/reels/',
    INITIAL_STATE.rules,
    INITIAL_STATE.globalDomains
  );
  assert.equal(blocked.blocked, true);
  assert.ok(blocked.matchedBy.length >= 1);

  const allowed = checkUrlBlocked(
    'developer.mozilla.org',
    INITIAL_STATE.rules,
    INITIAL_STATE.globalDomains
  );
  assert.equal(allowed.blocked, false);
  assert.equal(allowed.matchedBy.length, 0);
});

test('timer formatting and phase transitions work deterministically', () => {
  assert.equal(formatTimerSeconds(1500), '25:00');
  assert.equal(formatTimerSeconds(65), '01:05');
  assert.equal(formatTimerSeconds(-5), '00:00');

  assert.deepEqual(getNextTimerPhase('focus', 25, 5), { phase: 'break', seconds: 300 });
  assert.deepEqual(getNextTimerPhase('break', 25, 5), { phase: 'focus', seconds: 1500 });
});

test('computeDailyProductivityHours adds new completed sessions on top of base hours', () => {
  const seedIds = new Set(INITIAL_STATE.sessions.map((s) => s.id));
  const updated = computeDailyProductivityHours(
    INITIAL_STATE.dailyBaseHours,
    [
      ...INITIAL_STATE.sessions,
      {
        id: 'new-sess',
        title: 'Algorithms Practice',
        day: 'Wed',
        dateISO: '2026-12-14T10:00:00Z',
        durationMinutes: 90,
        mode: 'Deep Study',
        teamId: 'team-personal',
        distractionsCount: 0,
        completed: true,
      },
    ],
    seedIds
  );

  assert.equal(updated.Wed, 3.5);
  assert.equal(updated.Mon, 5);
  assert.ok(computeFocusIntegrity(INITIAL_STATE.sessions, INITIAL_STATE.alerts) <= 100);
});
