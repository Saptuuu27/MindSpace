import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import {
  doc,
  getDoc,
  initializeFirestore,
  serverTimestamp,
  Timestamp,
  writeBatch,
  type WriteBatch,
} from 'firebase/firestore';
import {
  buildOrgDatasetFromSeed,
  DEMO_PASSWORD,
  INDIA_SEED_DATA,
} from '../src/data/demoSeed';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

interface FirebaseAppletConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseConfig(): FirebaseAppletConfig {
  const envApiKey = process.env.VITE_FIREBASE_API_KEY ?? process.env.FIREBASE_API_KEY ?? '';
  const envProjectId = process.env.VITE_FIREBASE_PROJECT_ID ?? process.env.FIREBASE_PROJECT_ID ?? '';
  const envAppId = process.env.VITE_FIREBASE_APP_ID ?? process.env.FIREBASE_APP_ID ?? '';
  const envAuthDomain = process.env.VITE_FIREBASE_AUTH_DOMAIN ?? process.env.FIREBASE_AUTH_DOMAIN ?? '';
  const envDbId =
    process.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID ?? process.env.FIREBASE_FIRESTORE_DATABASE_ID ?? '';

  if (envApiKey && envProjectId && envAppId) {
    return {
      apiKey: envApiKey,
      projectId: envProjectId,
      appId: envAppId,
      authDomain: envAuthDomain || `${envProjectId}.firebaseapp.com`,
      firestoreDatabaseId: envDbId || undefined,
    };
  }

  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (!fs.existsSync(cfgPath)) {
    throw new Error(
      'Missing Firebase env vars. Set VITE_FIREBASE_API_KEY, VITE_FIREBASE_PROJECT_ID, and VITE_FIREBASE_APP_ID in .env.local.'
    );
  }
  const raw = fs.readFileSync(cfgPath, 'utf-8');
  return JSON.parse(raw) as FirebaseAppletConfig;
}

async function runSeed() {
  const forceReset = process.argv.includes('--reset');
  const config = loadFirebaseConfig();
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = config.firestoreDatabaseId
    ? initializeFirestore(app, {}, config.firestoreDatabaseId)
    : initializeFirestore(app, {});

  console.log('MindSpace India Seed Dataset Summary:');
  console.log(
    `- Organizations: ${INDIA_SEED_DATA.organizations.length} (${INDIA_SEED_DATA.organizations.map((o) => o.orgCode).join(', ')})`
  );
  console.log(`- Groups: ${INDIA_SEED_DATA.groups.length}`);
  console.log(`- Users: ${INDIA_SEED_DATA.users.length}`);
  console.log(`- Rules: ${INDIA_SEED_DATA.rules.length}`);
  console.log(`- Schedules: ${INDIA_SEED_DATA.schedules.length}`);
  console.log(`- Sessions: ${INDIA_SEED_DATA.sessions.length}`);
  console.log(`- Block Logs: ${INDIA_SEED_DATA.blockLogs.length}`);
  console.log(`- Unblock Requests: ${INDIA_SEED_DATA.unblockRequests.length}`);
  console.log(`- Announcements: ${INDIA_SEED_DATA.announcements.length}`);
  console.log(`- Audit Logs: ${INDIA_SEED_DATA.auditLogs.length}`);

  const seedEmail = process.env.MINDSPACE_SEED_EMAIL;
  const seedPassword = process.env.MINDSPACE_SEED_PASSWORD ?? DEMO_PASSWORD;

  let actorUid = 'usr_a1';
  if (seedEmail) {
    try {
      const cred = await signInWithEmailAndPassword(auth, seedEmail, seedPassword);
      actorUid = cred.user.uid;
      console.log(`Authenticated as ${seedEmail} (${actorUid}).`);
    } catch (err) {
      console.warn('Could not sign in with MINDSPACE_SEED_EMAIL:', err instanceof Error ? err.message : err);
    }
  } else {
    console.log(
      'Tip: Provide MINDSPACE_SEED_EMAIL & MINDSPACE_SEED_PASSWORD to push directly with authenticated admin privileges, or use "Reset demo data" in Admin Settings.'
    );
  }

  for (const rawOrg of INDIA_SEED_DATA.organizations) {
    const orgRef = doc(db, 'organizations', rawOrg.id);
    try {
      const snap = await getDoc(orgRef);
      if (!forceReset && snap.exists() && snap.data().seeded === true) {
        console.log(`Skipping ${rawOrg.orgCode} (${rawOrg.id}): already seeded.`);
        continue;
      }
    } catch (err) {
      console.log(
        `Skipping direct Firestore write for ${rawOrg.orgCode} (${err instanceof Error ? err.message : 'auth required'}). App first-run & "Reset demo data" will seed automatically upon admin login.`
      );
      return;
    }

    const ds = buildOrgDatasetFromSeed(rawOrg.id);
    const ops: Array<(b: WriteBatch) => void> = [];

    ops.push((b) =>
      b.set(orgRef, {
        name: ds.organization.name,
        orgCode: ds.organization.orgCode,
        adminUid: actorUid,
        orgType: ds.organization.orgType ?? 'college',
        location: ds.organization.location ?? 'Kolkata, West Bengal',
        timezone: ds.organization.timezone ?? 'Asia/Kolkata',
        whitelistMode: ds.organization.whitelistMode,
        allowedDomains: ds.organization.allowedDomains,
        defaultPomodoroMinutes: ds.organization.defaultPomodoroMinutes,
        defaultBreakMinutes: ds.organization.defaultBreakMinutes,
        strictLockDefault: ds.organization.strictLockDefault,
        blockedMessage: ds.organization.blockedMessage,
        seeded: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    ops.push((b) =>
      b.set(doc(db, 'orgCodes', ds.organization.orgCode), {
        orgId: ds.organization.id,
        name: ds.organization.name,
        adminUid: actorUid,
        createdAt: serverTimestamp(),
      })
    );

    for (const grp of ds.groups) {
      ops.push((b) =>
        b.set(doc(db, 'groups', grp.id), {
          orgId: grp.orgId,
          name: grp.name,
          location: grp.location,
          description: grp.description,
          kind: grp.kind ?? 'lab',
          capacity: grp.capacity ?? 30,
          createdBy: actorUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }

    for (const rule of ds.rules) {
      ops.push((b) =>
        b.set(doc(db, 'rules', rule.id), {
          orgId: rule.orgId,
          groupId: rule.groupId,
          type: rule.type,
          value: rule.value,
          domains: rule.domains ?? [],
          mode: rule.mode,
          enabled: rule.enabled,
          createdBy: actorUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }

    for (const sch of ds.schedules) {
      ops.push((b) =>
        b.set(doc(db, 'schedules', sch.id), {
          orgId: sch.orgId,
          groupId: sch.groupId,
          name: sch.name,
          days: sch.days,
          startTime: sch.startTime,
          endTime: sch.endTime,
          timezone: sch.timezone ?? 'Asia/Kolkata',
          strictLock: sch.strictLock,
          enabled: sch.enabled,
          createdBy: actorUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }

    for (const sess of ds.sessions) {
      const endsMs = Date.parse(sess.endsAt);
      const endsTs = Number.isFinite(endsMs) ? Timestamp.fromMillis(endsMs) : Timestamp.now();
      ops.push((b) =>
        b.set(doc(db, 'sessions', sess.id), {
          orgId: sess.orgId,
          groupId: sess.groupId,
          title: sess.title,
          durationMinutes: sess.durationMinutes,
          strictLock: sess.strictLock,
          status: sess.status === 'completed' ? 'ended' : sess.status,
          startedBy: actorUid,
          startedAt: serverTimestamp(),
          endsAt: endsTs,
          endedAt: sess.status === 'completed' ? endsTs : '',
          updatedAt: serverTimestamp(),
        })
      );
    }

    try {
      for (let i = 0; i < ops.length; i += 350) {
        const batch = writeBatch(db);
        for (const fn of ops.slice(i, i + 350)) fn(batch);
        await batch.commit();
      }
      console.log(`Seeded ${rawOrg.orgCode} (${rawOrg.name}) into Firestore.`);
    } catch (err) {
      console.warn(
        `Could not write ${rawOrg.orgCode} without authenticated org admin permissions:`,
        err instanceof Error ? err.message : err
      );
    }
  }
}

runSeed().catch((err) => {
  console.error('Seed script error:', err);
  process.exitCode = 1;
});
