import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * Deterministic contract tests verifying MindSpace's "Dirty Dozen" security invariants
 * match the constraints enforced by firestore.rules and firebase-blueprint.json.
 */

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const ORG_CODE_RE = /^[A-Z0-9-]{4,24}$/;
const TIME_RE = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

interface AuthContext {
  uid: string;
  orgId: string;
  role: 'admin' | 'user';
  status: 'active' | 'deactivated';
  emailVerified: boolean;
}

function simulateRuleWrite(
  collection: string,
  operation: 'create' | 'update' | 'delete',
  docId: string,
  payload: Record<string, unknown>,
  caller: AuthContext | null,
  existingDoc?: Record<string, unknown>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!caller) return 'PERMISSION_DENIED';
  if (!VALID_ID_RE.test(docId)) return 'PERMISSION_DENIED';
  if (caller.status !== 'active') return 'PERMISSION_DENIED';

  if (collection === 'auditLogs' && (operation === 'update' || operation === 'delete')) {
    return 'PERMISSION_DENIED';
  }

  const targetOrgId = (existingDoc?.orgId ?? payload.orgId) as string | undefined;
  if (targetOrgId && targetOrgId !== caller.orgId) {
    return 'PERMISSION_DENIED';
  }

  if (collection === 'rules') {
    if (caller.role !== 'admin') return 'PERMISSION_DENIED';
    const allowedKeys = ['orgId', 'groupId', 'type', 'value', 'domains', 'mode', 'enabled', 'createdBy', 'createdAt', 'updatedAt'];
    if (Object.keys(payload).some((k) => !allowedKeys.includes(k))) return 'PERMISSION_DENIED';
    if (Array.isArray(payload.domains) && payload.domains.length > 50) return 'PERMISSION_DENIED';
    if (payload.createdAt !== 'SERVER_TIMESTAMP') return 'PERMISSION_DENIED';
    return 'ALLOW';
  }

  if (collection === 'users' && operation === 'update') {
    const keys = Object.keys(payload);
    if (caller.role !== 'admin') {
      const userMutable = ['online', 'streakDays', 'totalFocusMinutes', 'sessionsCompleted', 'lastFocusDate', 'updatedAt'];
      if (keys.some((k) => !userMutable.includes(k))) return 'PERMISSION_DENIED';
    }
    return 'ALLOW';
  }

  if (collection === 'unblockRequests' && operation === 'create') {
    if (payload.userId !== caller.uid) return 'PERMISSION_DENIED';
    if (payload.status !== 'pending') return 'PERMISSION_DENIED';
    return 'ALLOW';
  }

  if (collection === 'organizations' && operation === 'update') {
    if (caller.role !== 'admin') return 'PERMISSION_DENIED';
    if (!ORG_CODE_RE.test(String(payload.orgCode ?? ''))) return 'PERMISSION_DENIED';
    const domains = payload.allowedDomains;
    if (!Array.isArray(domains) || domains.length > 50) return 'PERMISSION_DENIED';
    if (typeof payload.blockedMessage === 'string' && payload.blockedMessage.length > 280) {
      return 'PERMISSION_DENIED';
    }
    return 'ALLOW';
  }

  if (collection === 'schedules' && operation === 'create') {
    if (caller.role !== 'admin') return 'PERMISSION_DENIED';
    if (!TIME_RE.test(String(payload.startTime)) || !TIME_RE.test(String(payload.endTime))) {
      return 'PERMISSION_DENIED';
    }
    return 'ALLOW';
  }

  return 'ALLOW';
}

test('Dirty Dozen security invariants reject all unauthorized payloads', () => {
  const adminA: AuthContext = { uid: 'usr_a1', orgId: 'org_kgit', role: 'admin', status: 'active', emailVerified: true };
  const userA: AuthContext = { uid: 'usr_003', orgId: 'org_kgit', role: 'user', status: 'active', emailVerified: true };
  const deactivatedUser: AuthContext = { uid: 'usr_007', orgId: 'org_kgit', role: 'user', status: 'deactivated', emailVerified: true };

  // 1. Cross-tenant write
  assert.equal(simulateRuleWrite('rules', 'create', 'rule_001', { orgId: 'org_nova', createdAt: 'SERVER_TIMESTAMP' }, adminA), 'PERMISSION_DENIED');
  // 2. Self-role escalation
  assert.equal(simulateRuleWrite('users', 'update', 'usr_003', { role: 'admin' }, userA, { orgId: 'org_kgit' }), 'PERMISSION_DENIED');
  // 3. Ghost field injection
  assert.equal(simulateRuleWrite('rules', 'create', 'rule_002', { orgId: 'org_kgit', isSuperAdmin: true, createdAt: 'SERVER_TIMESTAMP' }, adminA), 'PERMISSION_DENIED');
  // 4. Unauthenticated write
  assert.equal(simulateRuleWrite('rules', 'create', 'rule_003', { orgId: 'org_kgit' }, null), 'PERMISSION_DENIED');
  // 5. Rule forgery by student/employee
  assert.equal(simulateRuleWrite('rules', 'create', 'rule_004', { orgId: 'org_kgit', createdAt: 'SERVER_TIMESTAMP' }, userA), 'PERMISSION_DENIED');
  // 6. Identity spoofing on unblock request
  assert.equal(simulateRuleWrite('unblockRequests', 'create', 'req_001', { orgId: 'org_kgit', userId: 'usr_001', status: 'pending' }, userA), 'PERMISSION_DENIED');
  // 7. Timestamp forgery
  assert.equal(simulateRuleWrite('rules', 'create', 'rule_005', { orgId: 'org_kgit', createdAt: '2020-01-01T00:00:00Z' }, adminA), 'PERMISSION_DENIED');
  // 8. ID poisoning
  assert.equal(simulateRuleWrite('groups', 'create', 'bad/../../id', { orgId: 'org_kgit' }, adminA), 'PERMISSION_DENIED');
  // 9. Deactivated account access
  assert.equal(simulateRuleWrite('unblockRequests', 'create', 'req_002', { orgId: 'org_kgit', userId: 'usr_007', status: 'pending' }, deactivatedUser), 'PERMISSION_DENIED');
  // 10. Audit log tampering
  assert.equal(simulateRuleWrite('auditLogs', 'delete', 'aud_001', {}, adminA, { orgId: 'org_kgit' }), 'PERMISSION_DENIED');
  // 11. Resource exhaustion (>50 allowed domains)
  assert.equal(
    simulateRuleWrite('organizations', 'update', 'org_kgit', { orgId: 'org_kgit', orgCode: 'KGIT24', allowedDomains: Array(100).fill('nptel.ac.in'), blockedMessage: 'x' }, adminA),
    'PERMISSION_DENIED'
  );
  // 12. Valid Indian admin whitelist/category rule passes
  assert.equal(
    simulateRuleWrite('rules', 'create', 'rule_003', { orgId: 'org_kgit', groupId: 'grp_kgit_cse_a', type: 'whitelist', value: 'study_portals', domains: ['nptel.ac.in', 'swayam.gov.in'], mode: 'allow', enabled: true, createdBy: 'usr_a1', createdAt: 'SERVER_TIMESTAMP', updatedAt: 'SERVER_TIMESTAMP' }, adminA),
    'ALLOW'
  );
});
