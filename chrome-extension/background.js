import { CATEGORY_DOMAINS, FIREBASE_CONFIG } from './firebase-config.js';

const AUTH_BASE = 'https://identitytoolkit.googleapis.com/v1';
const TOKEN_BASE = 'https://securetoken.googleapis.com/v1';
const FS_BASE = `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/${FIREBASE_CONFIG.firestoreDatabaseId}/documents`;

function decodeValue(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decodeValue);
  if ('mapValue' in v) {
    const out = {};
    for (const [k, val] of Object.entries(v.mapValue.fields || {})) {
      out[k] = decodeValue(val);
    }
    return out;
  }
  return null;
}

function decodeDoc(doc) {
  if (!doc || !doc.fields) return null;
  const out = { id: doc.name.split('/').pop() };
  for (const [k, val] of Object.entries(doc.fields)) {
    out[k] = decodeValue(val);
  }
  return out;
}

function encodeValue(val) {
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  if (Array.isArray(val)) return { arrayValue: { values: val.map(encodeValue) } };
  return { stringValue: String(val ?? '') };
}

async function getValidSession() {
  const { authSession } = await chrome.storage.local.get('authSession');
  if (!authSession) return null;
  if (Date.now() < authSession.expiresAt - 60000) return authSession;

  const res = await fetch(`${TOKEN_BASE}/token?key=${FIREBASE_CONFIG.apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: authSession.refreshToken,
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  const updated = {
    ...authSession,
    idToken: data.id_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + Number(data.expires_in) * 1000,
  };
  await chrome.storage.local.set({ authSession: updated });
  return updated;
}

async function fsGetDoc(path, idToken) {
  const res = await fetch(`${FS_BASE}/${path}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok) throw new Error(`Firestore GET ${path} failed (${res.status})`);
  return decodeDoc(await res.json());
}

async function fsQueryByOrg(collectionId, orgId, idToken) {
  const res = await fetch(`${FS_BASE}:runQuery`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'orgId' },
            op: 'EQUAL',
            value: { stringValue: orgId },
          },
        },
        limit: 100,
      },
    }),
  });
  if (!res.ok) throw new Error(`Firestore query ${collectionId} failed (${res.status})`);
  const rows = await res.json();
  return rows.map((r) => decodeDoc(r.document)).filter(Boolean);
}

function normalizeDomain(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split(':')[0];
}

const WEEKDAY_MAP = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

function getIstScheduleClock(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const get = (type) => parts.find((p) => p.type === type)?.value || '';
  const wd = WEEKDAY_MAP[get('weekday').slice(0, 3).toLowerCase()] ?? now.getDay();
  const hRaw = Number(get('hour'));
  const hh = hRaw === 24 ? 0 : hRaw;
  const mm = Number(get('minute'));
  return { weekday: wd, minutes: hh * 60 + mm };
}

function isScheduleActiveNow(schedule) {
  if (!schedule.enabled) return false;
  const ist = getIstScheduleClock(new Date());
  if (!Array.isArray(schedule.days) || !schedule.days.includes(ist.weekday)) return false;
  const [sh, sm] = String(schedule.startTime || '00:00').split(':').map(Number);
  const [eh, em] = String(schedule.endTime || '00:00').split(':').map(Number);
  const start = sh * 60 + sm;
  const end = eh * 60 + em;
  return end > start && ist.minutes >= start && ist.minutes < end;
}

function isSessionActiveNow(session) {
  return session.status === 'active' && Date.parse(session.endsAt) > Date.now();
}

export function computeStrictLock(groupId, sessions, schedules) {
  const activeLockedSession = sessions.find(
    (s) => isSessionActiveNow(s) && s.strictLock && (s.groupId === groupId || s.groupId === 'all')
  );
  if (activeLockedSession) {
    return { locked: true, reason: `Strict Lock: ${activeLockedSession.title}` };
  }
  const activeLockedSchedule = schedules.find(
    (sch) => sch.strictLock && (sch.groupId === groupId || sch.groupId === 'all') && isScheduleActiveNow(sch)
  );
  if (activeLockedSchedule) {
    return { locked: true, reason: `Strict Lock: ${activeLockedSchedule.name}` };
  }
  return { locked: false, reason: '' };
}

async function applyDeclarativeRules(cache) {
  if (!cache || !cache.userProfile || !cache.organization) {
    const existing = await chrome.declarativeNetRequest.getDynamicRules();
    if (existing.length > 0) {
      await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: existing.map((r) => r.id),
      });
    }
    return;
  }

  const { organization, userProfile, rules } = cache;
  const groupId = userProfile.groupId || 'all';
  const scopedRules = (rules || []).filter(
    (r) => r.enabled && (r.groupId === 'all' || r.groupId === groupId)
  );

  const dynamicRules = [];
  let nextId = 1;

  // Always allow Chrome extension & Firebase auth/Firestore calls
  const systemAllowDomains = ['googleapis.com', 'firebaseapp.com', 'gstatic.com'];
  for (const sysDom of systemAllowDomains) {
    dynamicRules.push({
      id: nextId++,
      priority: 200,
      action: { type: 'allow' },
      condition: { requestDomains: [sysDom], resourceTypes: ['main_frame', 'xmlhttprequest'] },
    });
  }

  if (organization.whitelistMode) {
    const allowed = new Set(
      (organization.allowedDomains || []).map(normalizeDomain).filter(Boolean)
    );
    for (const r of scopedRules) {
      if (r.mode === 'allow') {
        if (r.type === 'website') {
          const d = normalizeDomain(r.value);
          if (d) allowed.add(d);
        }
        if ((r.type === 'whitelist' || Array.isArray(r.domains)) && Array.isArray(r.domains)) {
          for (const dom of r.domains) {
            const d = normalizeDomain(dom);
            if (d) allowed.add(d);
          }
        }
      }
    }

    for (const dom of allowed) {
      dynamicRules.push({
        id: nextId++,
        priority: 100,
        action: { type: 'allow' },
        condition: { requestDomains: [dom], resourceTypes: ['main_frame'] },
      });
    }

    dynamicRules.push({
      id: nextId++,
      priority: 1,
      action: {
        type: 'redirect',
        redirect: { extensionPath: '/blocked.html?mode=whitelist&rule=Whitelist%20Mode' },
      },
      condition: { urlFilter: 'http', resourceTypes: ['main_frame'] },
    });
  } else {
    for (const rule of scopedRules) {
      if (rule.mode === 'allow') {
        if (rule.type === 'website') {
          const dom = normalizeDomain(rule.value);
          if (dom) {
            dynamicRules.push({
              id: nextId++,
              priority: 100,
              action: { type: 'allow' },
              condition: { requestDomains: [dom], resourceTypes: ['main_frame'] },
            });
          }
        } else if ((rule.type === 'whitelist' || Array.isArray(rule.domains)) && Array.isArray(rule.domains)) {
          const doms = rule.domains.map(normalizeDomain).filter(Boolean);
          if (doms.length > 0) {
            dynamicRules.push({
              id: nextId++,
              priority: 100,
              action: { type: 'allow' },
              condition: { requestDomains: doms, resourceTypes: ['main_frame'] },
            });
          }
        }
        continue;
      }

      if (rule.mode !== 'block') continue;

      if (rule.type === 'website') {
        const targets = [
          ...new Set(
            [rule.value, ...(Array.isArray(rule.domains) ? rule.domains : [])]
              .map(normalizeDomain)
              .filter(Boolean)
          ),
        ];
        if (targets.length > 0) {
          dynamicRules.push({
            id: nextId++,
            priority: 10,
            action: {
              type: 'redirect',
              redirect: {
                extensionPath: `/blocked.html?domain=${encodeURIComponent(targets[0])}&rule=${encodeURIComponent(targets.join(', '))}`,
              },
            },
            condition: { requestDomains: targets, resourceTypes: ['main_frame'] },
          });
        }
      } else if (rule.type === 'category') {
        const domains =
          Array.isArray(rule.domains) && rule.domains.length > 0
            ? rule.domains.map(normalizeDomain).filter(Boolean)
            : CATEGORY_DOMAINS[rule.value] || [];
        if (domains.length > 0) {
          dynamicRules.push({
            id: nextId++,
            priority: 10,
            action: {
              type: 'redirect',
              redirect: {
                extensionPath: `/blocked.html?domain=${encodeURIComponent(rule.value)}&rule=${encodeURIComponent('Category: ' + rule.value)}`,
              },
            },
            condition: { requestDomains: domains, resourceTypes: ['main_frame'] },
          });
        }
      } else if (rule.type === 'keyword') {
        const keywords =
          Array.isArray(rule.domains) && rule.domains.length > 0
            ? rule.domains
            : [rule.value];
        for (const rawKw of keywords) {
          const kw = String(rawKw || '').trim().toLowerCase();
          if (kw) {
            dynamicRules.push({
              id: nextId++,
              priority: 10,
              action: {
                type: 'redirect',
                redirect: {
                  extensionPath: `/blocked.html?domain=${encodeURIComponent(kw)}&rule=${encodeURIComponent('Keyword: ' + kw)}`,
                },
              },
              condition: { urlFilter: `*${kw}*`, resourceTypes: ['main_frame'] },
            });
          }
        }
      }
    }
  }

  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: existing.map((r) => r.id),
    addRules: dynamicRules,
  });
}

async function writeBlockLogToFirestore(logItem, session) {
  const docId = `ext_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const docPath = `projects/${FIREBASE_CONFIG.projectId}/databases/${FIREBASE_CONFIG.firestoreDatabaseId}/documents/blockLogs/${docId}`;
  const res = await fetch(`${FS_BASE}:commit`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      writes: [
        {
          update: {
            name: docPath,
            fields: {
              orgId: encodeValue(logItem.orgId),
              groupId: encodeValue(logItem.groupId || ''),
              userId: encodeValue(logItem.userId),
              userName: encodeValue(logItem.userName),
              url: encodeValue(logItem.url.slice(0, 300)),
              domain: encodeValue(logItem.domain.slice(0, 120)),
              ruleLabel: encodeValue(logItem.ruleLabel.slice(0, 120)),
              source: encodeValue('extension'),
            },
          },
          updateTransforms: [
            { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ],
    }),
  });
  if (!res.ok) throw new Error(`blockLogs commit failed (${res.status})`);
}

async function flushPendingBlockLogs(session) {
  const { pendingBlockLogs = [] } = await chrome.storage.local.get('pendingBlockLogs');
  if (pendingBlockLogs.length === 0) return;
  const remaining = [];
  for (const item of pendingBlockLogs) {
    try {
      await writeBlockLogToFirestore(item, session);
    } catch {
      remaining.push(item);
    }
  }
  await chrome.storage.local.set({ pendingBlockLogs: remaining });
}

export async function syncWorkspaceRules() {
  const session = await getValidSession();
  if (!session) return { ok: false, offline: false, reason: 'Not signed in' };

  try {
    const userProfile = await fsGetDoc(`users/${session.uid}`, session.idToken);
    if (!userProfile || userProfile.status === 'deactivated') {
      await chrome.storage.local.remove(['authSession', 'offlineCache']);
      await applyDeclarativeRules(null);
      return { ok: false, offline: false, reason: 'Account deactivated' };
    }

    const [organization, rules, schedules, sessions] = await Promise.all([
      fsGetDoc(`organizations/${userProfile.orgId}`, session.idToken),
      fsQueryByOrg('rules', userProfile.orgId, session.idToken),
      fsQueryByOrg('schedules', userProfile.orgId, session.idToken),
      fsQueryByOrg('sessions', userProfile.orgId, session.idToken),
    ]);

    const cache = {
      cachedAt: new Date().toISOString(),
      offline: false,
      userProfile,
      organization,
      rules,
      schedules,
      sessions,
    };

    await chrome.storage.local.set({ offlineCache: cache });
    await applyDeclarativeRules(cache);
    await flushPendingBlockLogs(session);
    return { ok: true, offline: false, cache };
  } catch (err) {
    // Offline fallback: enforce cached rules from chrome.storage.local
    const { offlineCache } = await chrome.storage.local.get('offlineCache');
    if (offlineCache) {
      await applyDeclarativeRules(offlineCache);
      return { ok: true, offline: true, cache: offlineCache, warning: err.message };
    }
    return { ok: false, offline: true, reason: err.message };
  }
}

async function loginExtensionMember({ orgCode, email, password }) {
  if (!FIREBASE_CONFIG.apiKey || String(FIREBASE_CONFIG.apiKey).startsWith('YOUR_')) {
    throw new Error('Extension Firebase config not generated yet. Run `npm run sync:ext` from your project root.');
  }
  const res = await fetch(`${AUTH_BASE}/accounts:signInWithPassword?key=${FIREBASE_CONFIG.apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), password, returnSecureToken: true }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || 'Sign-in failed');
  }

  const profile = await fsGetDoc(`users/${data.localId}`, data.idToken);
  if (!profile) throw new Error('User profile not found in Firestore.');
  if (String(profile.orgCode).toUpperCase() !== orgCode.trim().toUpperCase()) {
    throw new Error('Organization code does not match your account.');
  }
  if (profile.status === 'deactivated') {
    throw new Error('Your account has been deactivated by an administrator.');
  }

  const authSession = {
    uid: data.localId,
    email: data.email,
    orgCode: profile.orgCode,
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    expiresAt: Date.now() + Number(data.expiresIn) * 1000,
  };
  await chrome.storage.local.set({ authSession });
  return syncWorkspaceRules();
}

async function logBlockedEvent(payload) {
  const { offlineCache } = await chrome.storage.local.get('offlineCache');
  const session = await getValidSession();
  if (!offlineCache?.userProfile) return;

  const item = {
    orgId: offlineCache.userProfile.orgId,
    groupId: offlineCache.userProfile.groupId || 'all',
    userId: offlineCache.userProfile.uid,
    userName: offlineCache.userProfile.name,
    url: payload.url || payload.domain || 'blocked-site',
    domain: normalizeDomain(payload.domain || payload.url || 'blocked-site') || 'blocked-site',
    ruleLabel: payload.ruleLabel || 'MindSpace Rule',
  };

  if (session) {
    try {
      await writeBlockLogToFirestore(item, session);
      return;
    } catch {
      // queue offline below
    }
  }
  const { pendingBlockLogs = [] } = await chrome.storage.local.get('pendingBlockLogs');
  pendingBlockLogs.push(item);
  await chrome.storage.local.set({ pendingBlockLogs: pendingBlockLogs.slice(-100) });
}

async function submitUnblockRequestFromExtension({ domain, reason }) {
  const session = await getValidSession();
  const { offlineCache } = await chrome.storage.local.get('offlineCache');
  if (!session || !offlineCache?.userProfile) {
    throw new Error('You must be signed in and online to submit an unblock request.');
  }
  const u = offlineCache.userProfile;
  const reqId = `extreq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const docPath = `projects/${FIREBASE_CONFIG.projectId}/databases/${FIREBASE_CONFIG.firestoreDatabaseId}/documents/unblockRequests/${reqId}`;

  const res = await fetch(`${FS_BASE}:commit`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      writes: [
        {
          update: {
            name: docPath,
            fields: {
              orgId: encodeValue(u.orgId),
              groupId: encodeValue(u.groupId || 'all'),
              userId: encodeValue(u.uid),
              userName: encodeValue(u.name),
              domain: encodeValue(normalizeDomain(domain)),
              reason: encodeValue(reason.trim().slice(0, 320)),
              status: encodeValue('pending'),
              reviewedBy: encodeValue(''),
              reviewNote: encodeValue(''),
            },
          },
          updateTransforms: [
            { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ],
    }),
  });
  if (!res.ok) throw new Error('Could not submit unblock request.');
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('mindspace-sync', { periodInMinutes: 1 });
  void syncWorkspaceRules();
});

chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create('mindspace-sync', { periodInMinutes: 1 });
  void syncWorkspaceRules();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'mindspace-sync') {
    void syncWorkspaceRules();
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === 'LOGIN') {
    loginExtensionMember(msg.payload)
      .then((res) => sendResponse({ ok: true, ...res }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }
  if (msg.type === 'SYNC_NOW') {
    syncWorkspaceRules()
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }
  if (msg.type === 'LOGOUT') {
    chrome.storage.local.get('offlineCache').then(async ({ offlineCache }) => {
      if (offlineCache) {
        const lock = computeStrictLock(
          offlineCache.userProfile?.groupId || 'all',
          offlineCache.sessions || [],
          offlineCache.schedules || []
        );
        if (lock.locked) {
          sendResponse({ ok: false, error: `${lock.reason} — sign-out is disabled until window ends.` });
          return;
        }
      }
      await chrome.storage.local.remove(['authSession', 'offlineCache']);
      await applyDeclarativeRules(null);
      sendResponse({ ok: true });
    });
    return true;
  }
  if (msg.type === 'LOG_BLOCKED_ATTEMPT') {
    logBlockedEvent(msg.payload)
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (msg.type === 'SUBMIT_UNBLOCK_REQUEST') {
    submitUnblockRequestFromExtension(msg.payload)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }
});
