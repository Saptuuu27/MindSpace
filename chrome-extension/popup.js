const loginView = document.getElementById('login-view');
const statusView = document.getElementById('status-view');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const statusError = document.getElementById('status-error');
const cacheBadge = document.getElementById('cache-badge');

function renderState(offlineCache) {
  if (!offlineCache?.userProfile) {
    loginView.classList.remove('hidden');
    statusView.classList.add('hidden');
    cacheBadge.textContent = 'Signed Out';
    return;
  }

  loginView.classList.add('hidden');
  statusView.classList.remove('hidden');

  const { userProfile, organization, rules = [], cachedAt, offline } = offlineCache;
  document.getElementById('org-label').textContent = `${organization?.name || 'Org'} · ${userProfile.orgCode}`;
  document.getElementById('user-name').textContent = userProfile.name;

  const groupId = userProfile.groupId || 'all';
  const activeCount = rules.filter((r) => r.enabled && (r.groupId === 'all' || r.groupId === groupId)).length;
  document.getElementById('rules-count').textContent = String(activeCount);
  document.getElementById('policy-mode').textContent = organization?.whitelistMode ? 'Whitelist' : 'Blocklist';

  cacheBadge.textContent = offline ? 'Offline Cache Active' : 'Synced';
  document.getElementById('sync-status').textContent = cachedAt
    ? `Last synced: ${new Date(cachedAt).toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })} IST`
    : 'Cached locally';
}

async function loadInitial() {
  const { offlineCache } = await chrome.storage.local.get('offlineCache');
  renderState(offlineCache);
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.classList.add('hidden');
  const orgCode = document.getElementById('org-code').value;
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  const btn = document.getElementById('login-btn');
  btn.disabled = true;
  btn.textContent = 'Signing in...';

  const res = await chrome.runtime.sendMessage({
    type: 'LOGIN',
    payload: { orgCode, email, password },
  });

  btn.disabled = false;
  btn.textContent = 'Connect & Sync Rules';

  if (!res?.ok) {
    loginError.textContent = res?.error || 'Could not authenticate.';
    loginError.classList.remove('hidden');
    return;
  }
  renderState(res.cache);
});

document.getElementById('sync-btn').addEventListener('click', async () => {
  statusError.classList.add('hidden');
  const res = await chrome.runtime.sendMessage({ type: 'SYNC_NOW' });
  if (res?.cache) renderState(res.cache);
  if (!res?.ok && res?.reason) {
    statusError.textContent = res.reason;
    statusError.classList.remove('hidden');
  }
});

document.getElementById('logout-btn').addEventListener('click', async () => {
  statusError.classList.add('hidden');
  const res = await chrome.runtime.sendMessage({ type: 'LOGOUT' });
  if (!res?.ok) {
    statusError.textContent = res?.error || 'Sign out blocked.';
    statusError.classList.remove('hidden');
    return;
  }
  renderState(null);
});

void loadInitial();
