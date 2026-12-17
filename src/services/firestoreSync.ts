import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { seedOrgFromIndiaJsonToFirestore } from './seedService';
import type {
  Announcement,
  AuditLog,
  BlockLog,
  BlockRule,
  FocusLog,
  Group,
  LabSession,
  Organization,
  Schedule,
  UnblockRequest,
  UserProfile,
} from '../types/platform';

function toIso(val: unknown): string {
  if (!val) return '';
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (
    typeof val === 'object' &&
    val !== null &&
    'toDate' in val &&
    typeof (val as { toDate: () => Date }).toDate === 'function'
  ) {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid),
      orgId: String(d.orgId),
      orgCode: String(d.orgCode),
      groupId: String(d.groupId ?? ''),
      name: String(d.name),
      title: d.title ? String(d.title) : undefined,
      memberId: String(d.memberId ?? ''),
      email: String(d.email),
      role: d.role === 'admin' ? 'admin' : 'user',
      status: d.status === 'deactivated' ? 'deactivated' : 'active',
      online: Boolean(d.online),
      streakDays: Number(d.streakDays ?? 0),
      totalFocusMinutes: Number(d.totalFocusMinutes ?? 0),
      sessionsCompleted: Number(d.sessionsCompleted ?? 0),
      lastFocusDate: String(d.lastFocusDate ?? ''),
      createdAt: toIso(d.createdAt),
      updatedAt: toIso(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchOrganization(orgId: string): Promise<Organization | null> {
  const path = `organizations/${orgId}`;
  try {
    const snap = await getDoc(doc(db, 'organizations', orgId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: snap.id,
      name: String(d.name),
      orgCode: String(d.orgCode),
      adminUid: String(d.adminUid),
      orgType: d.orgType === 'office' ? 'office' : d.orgType === 'college' ? 'college' : undefined,
      location: d.location ? String(d.location) : undefined,
      timezone: d.timezone ? String(d.timezone) : 'Asia/Kolkata',
      whitelistMode: Boolean(d.whitelistMode),
      allowedDomains: Array.isArray(d.allowedDomains) ? d.allowedDomains.map(String) : [],
      defaultPomodoroMinutes: Number(d.defaultPomodoroMinutes ?? 25),
      defaultBreakMinutes: Number(d.defaultBreakMinutes ?? 5),
      strictLockDefault: Boolean(d.strictLockDefault),
      blockedMessage: String(d.blockedMessage ?? 'Blocked by MindSpace.'),
      seeded: Boolean(d.seeded),
      createdAt: toIso(d.createdAt),
      updatedAt: toIso(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function bootstrapOrganizationInFirestore(params: {
  uid: string;
  adminName: string;
  adminEmail: string;
  orgName: string;
  orgCode: string;
  seedStarterData: boolean;
}): Promise<{ orgId: string; orgCode: string }> {
  const orgId = makeDocId('org');
  const orgCode = params.orgCode.toUpperCase();
  const batch = writeBatch(db);

  batch.set(doc(db, 'organizations', orgId), {
    name: params.orgName.trim().slice(0, 80),
    orgCode,
    adminUid: params.uid,
    orgType: 'college',
    location: 'Kolkata, West Bengal',
    timezone: 'Asia/Kolkata',
    whitelistMode: false,
    allowedDomains: ['nptel.ac.in', 'swayam.gov.in', 'github.com', 'stackoverflow.com'],
    defaultPomodoroMinutes: 25,
    defaultBreakMinutes: 5,
    strictLockDefault: true,
    blockedMessage: 'Blocked by MindSpace during your active IST focus schedule.',
    seeded: params.seedStarterData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'orgCodes', orgCode), {
    orgId,
    name: params.orgName.trim().slice(0, 80),
    adminUid: params.uid,
    createdAt: serverTimestamp(),
  });

  batch.set(doc(db, 'users', params.uid), {
    uid: params.uid,
    orgId,
    orgCode,
    groupId: '',
    name: params.adminName.trim().slice(0, 80) || 'Workspace Admin',
    memberId: 'ADM-001',
    email: params.adminEmail.trim().toLowerCase().slice(0, 160),
    role: 'admin',
    status: 'active',
    online: true,
    streakDays: 0,
    totalFocusMinutes: 0,
    sessionsCompleted: 0,
    lastFocusDate: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `organizations/${orgId}`);
  }

  if (params.seedStarterData) {
    await seedStarterTemplateDocs(orgId, params.uid, params.adminName);
  }

  return { orgId, orgCode };
}

export async function seedStarterTemplateDocs(
  orgId: string,
  adminUid: string,
  adminName: string
): Promise<void> {
  try {
    await seedOrgFromIndiaJsonToFirestore(orgId, {
      actorUid: adminUid,
      actorName: adminName,
      forceReset: true,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'groups');
  }
}

export interface WorkspaceSnapshotCallbacks {
  onOrganization: (org: Organization) => void;
  onGroups: (items: Group[]) => void;
  onUsers: (items: UserProfile[]) => void;
  onRules: (items: BlockRule[]) => void;
  onSchedules: (items: Schedule[]) => void;
  onSessions: (items: LabSession[]) => void;
  onBlockLogs: (items: BlockLog[]) => void;
  onUnblockRequests: (items: UnblockRequest[]) => void;
  onAuditLogs: (items: AuditLog[]) => void;
  onAnnouncements: (items: Announcement[]) => void;
  onFocusLogs: (items: FocusLog[]) => void;
}

export function subscribeToOrgWorkspace(
  profile: UserProfile,
  cb: WorkspaceSnapshotCallbacks
): () => void {
  const unsubs: Unsubscribe[] = [];
  const { orgId, uid, role } = profile;

  unsubs.push(
    onSnapshot(
      doc(db, 'organizations', orgId),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        cb.onOrganization({
          id: snap.id,
          name: String(d.name),
          orgCode: String(d.orgCode),
          adminUid: String(d.adminUid),
          orgType: d.orgType === 'office' ? 'office' : d.orgType === 'college' ? 'college' : undefined,
          location: d.location ? String(d.location) : undefined,
          timezone: d.timezone ? String(d.timezone) : 'Asia/Kolkata',
          whitelistMode: Boolean(d.whitelistMode),
          allowedDomains: Array.isArray(d.allowedDomains) ? d.allowedDomains.map(String) : [],
          defaultPomodoroMinutes: Number(d.defaultPomodoroMinutes ?? 25),
          defaultBreakMinutes: Number(d.defaultBreakMinutes ?? 5),
          strictLockDefault: Boolean(d.strictLockDefault),
          blockedMessage: String(d.blockedMessage ?? 'Blocked by MindSpace.'),
          seeded: Boolean(d.seeded),
          createdAt: toIso(d.createdAt),
          updatedAt: toIso(d.updatedAt),
        });
      },
      (err) => handleFirestoreError(err, OperationType.GET, `organizations/${orgId}`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'groups'), where('orgId', '==', orgId), limit(100)),
      (snap) => {
        cb.onGroups(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              orgId: String(d.orgId),
              name: String(d.name),
              location: String(d.location ?? ''),
              description: String(d.description ?? ''),
              kind: d.kind === 'team' ? 'team' : d.kind === 'lab' ? 'lab' : undefined,
              capacity: typeof d.capacity === 'number' ? d.capacity : undefined,
              createdBy: String(d.createdBy),
              createdAt: toIso(d.createdAt),
              updatedAt: toIso(d.updatedAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'groups')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'rules'), where('orgId', '==', orgId), limit(100)),
      (snap) => {
        cb.onRules(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              orgId: String(d.orgId),
              groupId: String(d.groupId),
              type: d.type,
              value: String(d.value),
              domains: Array.isArray(d.domains) ? d.domains.map(String) : undefined,
              mode: d.mode,
              enabled: Boolean(d.enabled),
              createdBy: String(d.createdBy),
              createdAt: toIso(d.createdAt),
              updatedAt: toIso(d.updatedAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'rules')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'schedules'), where('orgId', '==', orgId), limit(100)),
      (snap) => {
        cb.onSchedules(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              orgId: String(d.orgId),
              groupId: String(d.groupId),
              name: String(d.name),
              days: Array.isArray(d.days) ? d.days.map(Number) : [],
              startTime: String(d.startTime),
              endTime: String(d.endTime),
              timezone: d.timezone ? String(d.timezone) : 'Asia/Kolkata',
              strictLock: Boolean(d.strictLock),
              enabled: Boolean(d.enabled),
              createdBy: String(d.createdBy),
              createdAt: toIso(d.createdAt),
              updatedAt: toIso(d.updatedAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'schedules')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'sessions'), where('orgId', '==', orgId), limit(100)),
      (snap) => {
        cb.onSessions(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              orgId: String(d.orgId),
              groupId: String(d.groupId),
              title: String(d.title),
              durationMinutes: Number(d.durationMinutes),
              strictLock: Boolean(d.strictLock),
              status: d.status,
              startedBy: String(d.startedBy),
              startedAt: toIso(d.startedAt),
              endsAt: toIso(d.endsAt),
              endedAt: toIso(d.endedAt),
              updatedAt: toIso(d.updatedAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'sessions')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'announcements'), where('orgId', '==', orgId), limit(100)),
      (snap) => {
        cb.onAnnouncements(
          snap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                orgId: String(d.orgId),
                groupId: String(d.groupId),
                title: String(d.title),
                message: String(d.message),
                priority: d.priority === 'important' ? 'important' : 'normal',
                authorId: String(d.authorId),
                authorName: String(d.authorName),
                createdAt: toIso(d.createdAt),
              } as Announcement;
            })
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'announcements')
    )
  );

  const blockLogsQuery =
    role === 'admin'
      ? query(collection(db, 'blockLogs'), where('orgId', '==', orgId), limit(100))
      : query(collection(db, 'blockLogs'), where('orgId', '==', orgId), where('userId', '==', uid), limit(100));

  unsubs.push(
    onSnapshot(
      blockLogsQuery,
      (snap) => {
        cb.onBlockLogs(
          snap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                orgId: String(d.orgId),
                groupId: String(d.groupId ?? ''),
                userId: String(d.userId),
                userName: String(d.userName),
                sessionId: d.sessionId ? String(d.sessionId) : undefined,
                url: String(d.url),
                domain: String(d.domain),
                ruleLabel: String(d.ruleLabel),
                source: d.source === 'extension' ? 'extension' : 'web',
                createdAt: toIso(d.createdAt),
              } as BlockLog;
            })
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'blockLogs')
    )
  );

  const unblockReqQuery =
    role === 'admin'
      ? query(collection(db, 'unblockRequests'), where('orgId', '==', orgId), limit(100))
      : query(collection(db, 'unblockRequests'), where('orgId', '==', orgId), where('userId', '==', uid), limit(100));

  unsubs.push(
    onSnapshot(
      unblockReqQuery,
      (snap) => {
        cb.onUnblockRequests(
          snap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                orgId: String(d.orgId),
                groupId: String(d.groupId ?? ''),
                userId: String(d.userId),
                userName: String(d.userName),
                domain: String(d.domain),
                reason: String(d.reason),
                status: d.status,
                reviewedBy: String(d.reviewedBy ?? ''),
                reviewNote: String(d.reviewNote ?? ''),
                createdAt: toIso(d.createdAt),
                updatedAt: toIso(d.updatedAt),
              } as UnblockRequest;
            })
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'unblockRequests')
    )
  );

  const focusLogsQuery =
    role === 'admin'
      ? query(collection(db, 'focusLogs'), where('orgId', '==', orgId), limit(100))
      : query(collection(db, 'focusLogs'), where('orgId', '==', orgId), where('userId', '==', uid), limit(100));

  unsubs.push(
    onSnapshot(
      focusLogsQuery,
      (snap) => {
        cb.onFocusLogs(
          snap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                orgId: String(d.orgId),
                groupId: String(d.groupId ?? ''),
                userId: String(d.userId),
                userName: String(d.userName),
                durationMinutes: Number(d.durationMinutes),
                mode: d.mode,
                strictLocked: Boolean(d.strictLocked),
                completed: Boolean(d.completed),
                createdAt: toIso(d.createdAt),
              } as FocusLog;
            })
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'focusLogs')
    )
  );

  if (role === 'admin') {
    unsubs.push(
      onSnapshot(
        query(collection(db, 'users'), where('orgId', '==', orgId), limit(100)),
        (snap) => {
          cb.onUsers(
            snap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                uid: String(d.uid),
                orgId: String(d.orgId),
                orgCode: String(d.orgCode),
                groupId: String(d.groupId ?? ''),
                name: String(d.name),
                title: d.title ? String(d.title) : undefined,
                memberId: String(d.memberId ?? ''),
                email: String(d.email),
                role: d.role === 'admin' ? 'admin' : 'user',
                status: d.status === 'deactivated' ? 'deactivated' : 'active',
                online: Boolean(d.online),
                streakDays: Number(d.streakDays ?? 0),
                totalFocusMinutes: Number(d.totalFocusMinutes ?? 0),
                sessionsCompleted: Number(d.sessionsCompleted ?? 0),
                lastFocusDate: String(d.lastFocusDate ?? ''),
                createdAt: toIso(d.createdAt),
                updatedAt: toIso(d.updatedAt),
              } as UserProfile;
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'auditLogs'), where('orgId', '==', orgId), limit(100)),
        (snap) => {
          cb.onAuditLogs(
            snap.docs
              .map((docSnap) => {
                const d = docSnap.data();
                return {
                  id: docSnap.id,
                  orgId: String(d.orgId),
                  actorId: String(d.actorId),
                  actorName: String(d.actorName),
                  action: String(d.action),
                  targetType: String(d.targetType),
                  targetLabel: String(d.targetLabel),
                  details: String(d.details ?? ''),
                  createdAt: toIso(d.createdAt),
                } as AuditLog;
              })
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'auditLogs')
      )
    );
  } else {
    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid),
        (docSnap) => {
          if (!docSnap.exists()) return;
          const d = docSnap.data();
          cb.onUsers([
            {
              uid: String(d.uid),
              orgId: String(d.orgId),
              orgCode: String(d.orgCode),
              groupId: String(d.groupId ?? ''),
              name: String(d.name),
              title: d.title ? String(d.title) : undefined,
              memberId: String(d.memberId ?? ''),
              email: String(d.email),
              role: d.role === 'admin' ? 'admin' : 'user',
              status: d.status === 'deactivated' ? 'deactivated' : 'active',
              online: Boolean(d.online),
              streakDays: Number(d.streakDays ?? 0),
              totalFocusMinutes: Number(d.totalFocusMinutes ?? 0),
              sessionsCompleted: Number(d.sessionsCompleted ?? 0),
              lastFocusDate: String(d.lastFocusDate ?? ''),
              createdAt: toIso(d.createdAt),
              updatedAt: toIso(d.updatedAt),
            },
          ]);
        },
        (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
      )
    );
  }

  return () => {
    for (const unsub of unsubs) unsub();
  };
}

export async function fsSetDoc(colName: string, id: string, data: Record<string, unknown>): Promise<void> {
  try {
    await setDoc(doc(db, colName, id), data);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `${colName}/${id}`);
  }
}

export async function fsUpdateDoc(colName: string, id: string, data: Record<string, unknown>): Promise<void> {
  try {
    await updateDoc(doc(db, colName, id), data);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${colName}/${id}`);
  }
}

export async function fsDeleteDoc(colName: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${colName}/${id}`);
  }
}
