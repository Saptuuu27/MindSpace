import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
  type WriteBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  buildOrgDatasetFromSeed,
  DEFAULT_SEED_ORG_ID,
  INDIA_SEED_DATA,
  type WorkspaceDataset,
} from '../data/demoSeed';

const SANDBOX_STORAGE_KEY = 'mindspace_india_sandbox_v1';
const sessionSeedChecks = new Set<string>();

function readSandboxStore(): Record<string, WorkspaceDataset> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SANDBOX_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, WorkspaceDataset>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeSandboxStore(store: Record<string, WorkspaceDataset>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota/storage errors in restricted browsers
  }
}

export function loadIndiaSandboxOrg(orgId: string = DEFAULT_SEED_ORG_ID): WorkspaceDataset {
  const store = readSandboxStore();
  if (store[orgId] && store[orgId].organization?.id === orgId) {
    return store[orgId];
  }
  const fresh = buildOrgDatasetFromSeed(orgId);
  store[fresh.organization.id] = fresh;
  writeSandboxStore(store);
  return fresh;
}

export function saveIndiaSandboxOrg(dataset: WorkspaceDataset): void {
  const store = readSandboxStore();
  store[dataset.organization.id] = dataset;
  writeSandboxStore(store);
}

export function resetIndiaSandboxOrg(orgId: string = DEFAULT_SEED_ORG_ID): WorkspaceDataset {
  const fresh = buildOrgDatasetFromSeed(orgId);
  const store = readSandboxStore();
  store[fresh.organization.id] = fresh;
  writeSandboxStore(store);
  return fresh;
}

function toTimestampOrNow(iso: string): Timestamp {
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? Timestamp.fromMillis(ms) : Timestamp.now();
}

async function commitOpsInChunks(
  ops: Array<(batch: WriteBatch) => void>,
  chunkSize = 350
): Promise<void> {
  for (let i = 0; i < ops.length; i += chunkSize) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + chunkSize);
    for (const op of slice) op(batch);
    await batch.commit();
  }
}

export async function seedOrgFromIndiaJsonToFirestore(
  targetOrgId: string,
  options: {
    actorUid: string;
    actorName: string;
    sourceOrgId?: string;
    forceReset?: boolean;
  }
): Promise<{ seeded: boolean; skippedReason?: string; counts?: Record<string, number> }> {
  const orgRef = doc(db, 'organizations', targetOrgId);
  const orgSnap = await getDoc(orgRef);

  if (!options.forceReset && orgSnap.exists() && orgSnap.data().seeded === true) {
    return { seeded: false, skippedReason: 'already_seeded' };
  }

  const matchedSeedOrg = INDIA_SEED_DATA.organizations.find((o) => o.id === targetOrgId);
  const sourceOrgId = options.sourceOrgId ?? matchedSeedOrg?.id ?? DEFAULT_SEED_ORG_ID;
  const ds = buildOrgDatasetFromSeed(sourceOrgId);
  const prefix = targetOrgId === sourceOrgId ? '' : `${targetOrgId}_`;
  const mapGroupId = (gid: string) => (!gid || gid === 'all' ? gid : `${prefix}${gid}`);

  const deleteOps: Array<(batch: WriteBatch) => void> = [];
  if (options.forceReset) {
    const mutableCollections = ['groups', 'rules', 'schedules', 'sessions', 'unblockRequests', 'announcements'] as const;
    for (const colName of mutableCollections) {
      const snap = await getDocs(
        query(collection(db, colName), where('orgId', '==', targetOrgId), limit(100))
      );
      for (const docSnap of snap.docs) {
        if (colName === 'sessions' && docSnap.data().status === 'active') {
          continue;
        }
        deleteOps.push((b) => b.delete(docSnap.ref));
      }
    }
    if (deleteOps.length > 0) {
      await commitOpsInChunks(deleteOps);
    }
  }

  const writeOps: Array<(batch: WriteBatch) => void> = [];

  for (const grp of ds.groups) {
    const gid = `${prefix}${grp.id}`;
    writeOps.push((b) =>
      b.set(doc(db, 'groups', gid), {
        orgId: targetOrgId,
        name: grp.name.slice(0, 80),
        location: grp.location.slice(0, 80),
        description: grp.description.slice(0, 240),
        kind: grp.kind ?? 'lab',
        capacity: grp.capacity ?? 30,
        createdBy: options.actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  }

  for (const rule of ds.rules) {
    const rid = `${prefix}${rule.id}`;
    writeOps.push((b) =>
      b.set(doc(db, 'rules', rid), {
        orgId: targetOrgId,
        groupId: mapGroupId(rule.groupId),
        type: rule.type,
        value: rule.value.slice(0, 120),
        domains: (rule.domains ?? []).slice(0, 50),
        mode: rule.mode,
        enabled: rule.enabled,
        createdBy: options.actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  }

  for (const sch of ds.schedules) {
    const sid = `${prefix}${sch.id}`;
    writeOps.push((b) =>
      b.set(doc(db, 'schedules', sid), {
        orgId: targetOrgId,
        groupId: mapGroupId(sch.groupId),
        name: sch.name.slice(0, 80),
        days: sch.days.length > 0 ? sch.days : [1, 2, 3, 4, 5],
        startTime: sch.startTime,
        endTime: sch.endTime,
        timezone: sch.timezone ?? 'Asia/Kolkata',
        strictLock: sch.strictLock,
        enabled: sch.enabled,
        createdBy: options.actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  }

  for (const sess of ds.sessions) {
    const sessId = `${prefix}${sess.id}_${Date.now()}`;
    const startDate = new Date();
    const endsDate =
      sess.status === 'active'
        ? new Date(startDate.getTime() + sess.durationMinutes * 60000)
        : toTimestampOrNow(sess.endsAt).toDate();
    writeOps.push((b) =>
      b.set(doc(db, 'sessions', sessId), {
        orgId: targetOrgId,
        groupId: mapGroupId(sess.groupId),
        title: sess.title.slice(0, 100),
        durationMinutes: sess.durationMinutes,
        strictLock: sess.strictLock,
        status: sess.status === 'completed' ? 'ended' : sess.status,
        startedBy: options.actorUid,
        startedAt: serverTimestamp(),
        endsAt: Timestamp.fromDate(endsDate),
        endedAt: sess.status === 'completed' ? Timestamp.fromDate(endsDate) : '',
        updatedAt: serverTimestamp(),
      })
    );
  }

  for (const ann of ds.announcements) {
    const aid = `${prefix}${ann.id}`;
    writeOps.push((b) =>
      b.set(doc(db, 'announcements', aid), {
        orgId: targetOrgId,
        groupId: mapGroupId(ann.groupId),
        title: ann.title.slice(0, 100),
        message: ann.message.slice(0, 500),
        priority: ann.priority,
        authorId: options.actorUid,
        authorName: (options.actorName || ann.authorName).slice(0, 80),
        createdAt: serverTimestamp(),
      })
    );
  }

  for (const bLog of ds.blockLogs) {
    const blId = `${prefix}${bLog.id}_${Date.now()}`;
    writeOps.push((b) =>
      b.set(doc(db, 'blockLogs', blId), {
        orgId: targetOrgId,
        groupId: mapGroupId(bLog.groupId),
        userId: options.actorUid,
        userName: bLog.userName.slice(0, 80),
        sessionId: bLog.sessionId ?? '',
        url: bLog.url.slice(0, 300),
        domain: bLog.domain.slice(0, 120),
        ruleLabel: bLog.ruleLabel.slice(0, 120),
        source: bLog.source,
        createdAt: serverTimestamp(),
      })
    );
  }

  writeOps.push((b) =>
    b.set(doc(db, 'auditLogs', `aud_seed_${Date.now()}`), {
      orgId: targetOrgId,
      actorId: options.actorUid,
      actorName: (options.actorName || 'Admin').slice(0, 80),
      action: options.forceReset ? 'DEMO_DATA_RESET' : 'INDIA_SEED_INITIALIZED',
      targetType: 'organization',
      targetLabel: ds.organization.orgCode,
      details: `Loaded Indian seed data from ${ds.organization.name} (${ds.groups.length} groups, ${ds.rules.length} rules, ${ds.schedules.length} schedules).`.slice(0, 280),
      createdAt: serverTimestamp(),
    })
  );

  if (orgSnap.exists()) {
    writeOps.push((b) =>
      b.update(orgRef, {
        allowedDomains: ds.organization.allowedDomains,
        blockedMessage: ds.organization.blockedMessage,
        seeded: true,
        updatedAt: serverTimestamp(),
      })
    );
  }

  await commitOpsInChunks(writeOps);

  return {
    seeded: true,
    counts: {
      groups: ds.groups.length,
      rules: ds.rules.length,
      schedules: ds.schedules.length,
      sessions: ds.sessions.length,
      announcements: ds.announcements.length,
      blockLogs: ds.blockLogs.length,
    },
  };
}

export async function ensureOrgSeededOnFirstRun(
  orgId: string,
  actorUid: string,
  actorName: string
): Promise<boolean> {
  if (sessionSeedChecks.has(orgId)) return false;
  sessionSeedChecks.add(orgId);
  try {
    const res = await seedOrgFromIndiaJsonToFirestore(orgId, {
      actorUid,
      actorName,
      forceReset: false,
    });
    return res.seeded;
  } catch (err) {
    console.warn('First-run seed check skipped:', err);
    return false;
  }
}
