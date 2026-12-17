const params = new URLSearchParams(window.location.search);
const blockedDomain = params.get('domain') || 'Restricted site';
const matchedRule = params.get('rule') || 'Workspace policy';

document.getElementById('blocked-domain').textContent = blockedDomain;
document.getElementById('matched-rule').textContent = matchedRule;

async function init() {
  const { offlineCache } = await chrome.storage.local.get('offlineCache');
  if (offlineCache?.organization) {
    document.getElementById('org-message').textContent =
      offlineCache.organization.blockedMessage ||
      'This site is restricted during your active MindSpace focus schedule.';
    document.getElementById('workspace-info').textContent =
      `${offlineCache.organization.name} (${offlineCache.organization.orgCode})`;
  }

  // Log blocked attempt to Firestore (queued offline automatically if disconnected)
  await chrome.runtime.sendMessage({
    type: 'LOG_BLOCKED_ATTEMPT',
    payload: {
      url: `https://${blockedDomain}`,
      domain: blockedDomain,
      ruleLabel: matchedRule,
    },
  });
}

document.getElementById('unblock-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const reason = document.getElementById('reason').value.trim();
  const feedback = document.getElementById('req-feedback');
  feedback.classList.remove('hidden');

  if (reason.length < 4) {
    feedback.style.color = '#dc2626';
    feedback.textContent = 'Please provide a brief reason (at least 4 characters).';
    return;
  }

  const res = await chrome.runtime.sendMessage({
    type: 'SUBMIT_UNBLOCK_REQUEST',
    payload: { domain: blockedDomain, reason },
  });

  if (res?.ok) {
    feedback.style.color = '#059669';
    feedback.textContent = 'Unblock request sent to your administrator.';
    document.getElementById('reason').value = '';
  } else {
    feedback.style.color = '#dc2626';
    feedback.textContent = res?.error || 'Could not submit request while offline.';
  }
});

void init();
