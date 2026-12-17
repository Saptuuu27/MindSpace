import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Megaphone,
  RotateCcw,
  ScrollText,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Announcement,
  AnnouncementPriority,
  AuditLog,
  BlockLog,
  FocusLog,
  Group,
  LabSession,
  Organization,
  UnblockRequest,
  UserProfile,
} from '../../types/platform';
import { buildReportsCsv, formatDateIST, formatDateTimeIST } from '../../utils/platformLogic';

interface AdminUnblockRequestsProps {
  requests: UnblockRequest[];
  groups: Group[];
  onReview: (id: string, decision: 'approved' | 'denied', note: string, addAllowRule: boolean) => Promise<void>;
}

export const AdminUnblockRequestsSection: React.FC<AdminUnblockRequestsProps> = ({
  requests,
  groups,
  onReview,
}) => {
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'denied'>('pending');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const visible = requests.filter((r) => (filter === 'all' ? true : r.status === filter));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Unblock Requests</h1>
          <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4]">
            Review domain exception requests submitted by students or employees during focus windows.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-full bg-[#DDD5C1] dark:bg-[#191212]">
          {(['pending', 'approved', 'denied', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
                filter === tab
                  ? 'bg-[#6F0B0E] text-[#FAF5EB]'
                  : 'text-[#3C332D] dark:text-[#C7BBA4]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#9E937C] dark:border-[#493736] p-8 text-center text-sm text-[#594E45]">
          No {filter === 'all' ? '' : filter} unblock requests found.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((req) => {
            const grpName = groups.find((g) => g.id === req.groupId)?.name ?? 'All Groups';
            return (
              <article
                key={req.id}
                className="ms-glass-card rounded-3xl p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-bold">{req.domain}</span>
                      <span className="text-xs text-[#594E45] dark:text-[#BEB29D]">
                        · {req.userName} · {grpName} · {formatDateTimeIST(req.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-[#3C332D] dark:text-[#D5C9B4] mt-1.5">{req.reason}</p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold capitalize shrink-0 w-fit ${
                      req.status === 'pending'
                        ? 'bg-amber-200/80 text-amber-950'
                        : req.status === 'approved'
                        ? 'bg-emerald-700/15 text-emerald-800 dark:text-emerald-400'
                        : 'bg-[#6F0B0E]/15 text-[#6F0B0E] dark:text-[#F49F9F]'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>

                {req.status === 'pending' ? (
                  <div className="pt-3 border-t border-[#BFB49D] dark:border-[#3E2E2E] flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <input
                      type="text"
                      aria-label={`Review note for ${req.domain}`}
                      value={notes[req.id] ?? ''}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))}
                      placeholder="Optional admin note (e.g., Approved for assignment)"
                      className="flex-1 px-4 py-2 rounded-full border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onReview(req.id, 'approved', notes[req.id] || 'Approved by administrator', true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve & Allow</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onReview(req.id, 'denied', notes[req.id] || 'Denied during focus session', false)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#6F0B0E]/40 text-[#6F0B0E] dark:text-[#F49F9F] hover:bg-[#6F0B0E]/10 text-xs font-semibold"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Deny</span>
                      </button>
                    </div>
                  </div>
                ) : req.reviewNote ? (
                  <p className="text-xs text-[#594E45] dark:text-[#BEB29D]">
                    Review note: {req.reviewNote}
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface AdminReportsProps {
  users: UserProfile[];
  groups: Group[];
  sessions: LabSession[];
  focusLogs: FocusLog[];
  blockLogs: BlockLog[];
}

export const AdminReportsSection: React.FC<AdminReportsProps> = ({
  users,
  groups,
  sessions,
  focusLogs,
  blockLogs,
}) => {
  const mostBlocked = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of blockLogs) {
      map.set(b.domain, (map.get(b.domain) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [blockLogs]);

  const handleExportCsv = () => {
    const csv = buildReportsCsv(users, groups, focusLogs, blockLogs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mindspace-report-${formatDateIST(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Reports & Analytics</h1>
          <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4]">
            Focus time per user, most blocked websites, and session history across your organization.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] text-[#FAF5EB] text-xs font-semibold transition-colors w-fit"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>

      <section className="ms-glass-card rounded-3xl p-5">
        <h2 className="text-base font-display font-bold mb-4">Focus Time per User</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#BFB49D] dark:border-[#3E2E2E] text-[#594E45] dark:text-[#BEB29D]">
              <tr>
                <th className="py-2 pr-3">User</th>
                <th className="py-2 px-3">Group</th>
                <th className="py-2 px-3 text-right">Focus Hours</th>
                <th className="py-2 px-3 text-right">Sessions</th>
                <th className="py-2 px-3 text-right">Streak</th>
                <th className="py-2 pl-3 text-right">Blocked Hits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C6BBA4] dark:divide-[#3E2E2E]">
              {users.map((u) => {
                const grpName = groups.find((g) => g.id === u.groupId)?.name ?? 'Unassigned';
                const blocked = blockLogs.filter((b) => b.userId === u.uid).length;
                return (
                  <tr key={u.uid}>
                    <td className="py-2.5 pr-3 font-medium">{u.name}</td>
                    <td className="py-2.5 px-3 text-[#594E45] dark:text-[#BEB29D]">{grpName}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                      {(u.totalFocusMinutes / 60).toFixed(1)}h
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{u.sessionsCompleted}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{u.streakDays}d</td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums">{blocked}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="ms-glass-card rounded-3xl p-5">
          <h2 className="text-base font-display font-bold mb-4">Most Blocked Sites</h2>
          {mostBlocked.length === 0 ? (
            <p className="text-sm text-[#594E45] py-6 text-center">No blocked site events logged yet.</p>
          ) : (
            <div className="space-y-3">
              {mostBlocked.map(([domain, count]) => (
                <div key={domain} className="flex items-center justify-between text-xs py-1.5 border-b border-[#C6BBA4] dark:border-[#3E2E2E] last:border-b-0">
                  <span className="font-mono font-medium">{domain}</span>
                  <span className="font-mono tabular-nums font-semibold text-[#6F0B0E] dark:text-[#F49F9F]">{count} blocked</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="ms-glass-card rounded-3xl p-5">
          <h2 className="text-base font-display font-bold mb-4">Session History</h2>
          {sessions.length === 0 ? (
            <p className="text-sm text-[#594E45] py-6 text-center">No lab sessions recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {sessions.map((s) => {
                const grpName = s.groupId === 'all' ? 'All Groups' : groups.find((g) => g.id === s.groupId)?.name ?? s.groupId;
                return (
                  <div key={s.id} className="flex items-center justify-between text-xs py-1.5 border-b border-[#C6BBA4] dark:border-[#3E2E2E] last:border-b-0">
                    <div>
                      <p className="font-semibold">{s.title}</p>
                      <p className="text-[#594E45] dark:text-[#BEB29D]">
                        {grpName} · {s.durationMinutes} min · {formatDateTimeIST(s.startedAt)}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] uppercase text-[#594E45] dark:text-[#BEB29D]">{s.status}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

interface AdminAuditLogProps {
  auditLogs: AuditLog[];
}

export const AdminAuditLogSection: React.FC<AdminAuditLogProps> = ({ auditLogs }) => {
  const [queryText, setQueryText] = useState('');
  const filtered = auditLogs.filter((a) => {
    const q = queryText.trim().toLowerCase();
    return !q || a.action.toLowerCase().includes(q) || a.targetLabel.toLowerCase().includes(q) || a.details.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Audit Log</h1>
          <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4]">
            Immutable record of administrator rules, sessions, roster updates, and unblock reviews.
          </p>
        </div>
        <input
          type="search"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Filter audit trail..."
          className="px-4 py-2 rounded-full border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-xs w-full sm:w-64"
        />
      </div>

      <section className="ms-glass-card rounded-3xl divide-y divide-[#C6BBA4] dark:divide-[#3E2E2E]">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#594E45]">No audit entries match your filter.</div>
        ) : (
          filtered.map((entry) => (
            <div key={entry.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-3">
                <ScrollText className="w-4 h-4 text-[#6F0B0E] dark:text-[#F09E9E] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-mono font-semibold">
                    {entry.action} · <span className="font-sans font-medium">{entry.targetLabel}</span>
                  </p>
                  <p className="text-xs text-[#4D433B] dark:text-[#C7BBA4] mt-0.5">{entry.details}</p>
                  <p className="text-[11px] text-[#695D53] dark:text-[#9E917C] mt-0.5">By {entry.actorName}</p>
                </div>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-[#594E45] dark:text-[#BEB29D] shrink-0">
                {entry.createdAt ? formatDateTimeIST(entry.createdAt) : 'Just now'}
              </span>
            </div>
          ))
        )}
      </section>
    </div>
  );
};

interface AdminAnnouncementsProps {
  groups: Group[];
  announcements: Announcement[];
  onCreateAnnouncement: (groupId: string, title: string, message: string, priority: AnnouncementPriority) => Promise<void>;
  onRequestDeleteAnnouncement: (ann: Announcement) => void;
}

export const AdminAnnouncementsSection: React.FC<AdminAnnouncementsProps> = ({
  groups,
  announcements,
  onCreateAnnouncement,
  onRequestDeleteAnnouncement,
}) => {
  const [groupId, setGroupId] = useState('all');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<AnnouncementPriority>('normal');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 2 || message.trim().length < 2) {
      setError('Title and announcement message are required.');
      return;
    }
    await onCreateAnnouncement(groupId, title, message, priority);
    setTitle('');
    setMessage('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Announcements</h1>
        <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4]">
          Broadcast notices directly to a student computer lab or all groups.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="ms-glass-card rounded-3xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Megaphone className="w-4 h-4 text-[#6F0B0E] dark:text-[#F09E9E]" />
          <span>Post Announcement</span>
        </div>
        {error ? <p className="text-xs text-[#6F0B0E] dark:text-[#F49F9F]">{error}</p> : null}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label htmlFor="ann-title" className="block text-xs font-semibold mb-1">Headline</label>
            <input
              id="ann-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Lab Midterm Lock Schedule (IST)"
              className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm"
            />
          </div>
          <div>
            <label htmlFor="ann-group" className="block text-xs font-semibold mb-1">Target Group</label>
            <select
              id="ann-group"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm"
            >
              <option value="all">All Groups</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="ann-msg" className="block text-xs font-semibold mb-1">Message</label>
          <textarea
            id="ann-msg"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write instructions for students or employees..."
            className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="radio" checked={priority === 'normal'} onChange={() => setPriority('normal')} />
              <span>Normal</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="radio" checked={priority === 'important'} onChange={() => setPriority('important')} />
              <span>Important</span>
            </label>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] text-[#FAF5EB] text-xs font-semibold"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send Announcement</span>
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {announcements.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#9E937C] dark:border-[#493736] p-8 text-center text-sm text-[#594E45]">
            No announcements sent yet.
          </div>
        ) : (
          announcements.map((a) => {
            const grpName = a.groupId === 'all' ? 'All Groups' : groups.find((g) => g.id === a.groupId)?.name ?? a.groupId;
            return (
              <article
                key={a.id}
                className="ms-glass-card rounded-3xl p-5 flex items-start justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold">{a.title}</h3>
                    {a.priority === 'important' ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#6F0B0E] text-[#FAF5EB] text-[10px] font-semibold">
                        Important
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-[#4D433B] dark:text-[#C7BBA4] mt-1.5 leading-relaxed">{a.message}</p>
                  <p className="text-[11px] text-[#695D53] dark:text-[#9E917C] mt-2">
                    Target: {grpName} · Posted by {a.authorName} · {formatDateTimeIST(a.createdAt)}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Delete announcement ${a.title}`}
                  onClick={() => onRequestDeleteAnnouncement(a)}
                  className="p-2 rounded-full text-[#73675A] hover:text-[#6F0B0E]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};

interface AdminSettingsProps {
  organization: Organization;
  onUpdateSettings: (updates: Partial<Pick<Organization, 'name' | 'defaultPomodoroMinutes' | 'defaultBreakMinutes' | 'strictLockDefault' | 'blockedMessage'>>) => Promise<void>;
  onSeedDemoData: () => Promise<void>;
  onCopyOrgCode: () => void;
}

export const AdminSettingsSection: React.FC<AdminSettingsProps> = ({
  organization,
  onUpdateSettings,
  onSeedDemoData,
  onCopyOrgCode,
}) => {
  const [name, setName] = useState(organization.name);
  const [pomodoro, setPomodoro] = useState(organization.defaultPomodoroMinutes);
  const [brk, setBrk] = useState(organization.defaultBreakMinutes);
  const [strictDefault, setStrictDefault] = useState(organization.strictLockDefault);
  const [blockedMessage, setBlockedMessage] = useState(organization.blockedMessage);

  useEffect(() => {
    setName(organization.name);
    setPomodoro(organization.defaultPomodoroMinutes);
    setBrk(organization.defaultBreakMinutes);
    setStrictDefault(organization.strictLockDefault);
    setBlockedMessage(organization.blockedMessage);
  }, [organization]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateSettings({
      name: name.trim() || organization.name,
      defaultPomodoroMinutes: pomodoro,
      defaultBreakMinutes: brk,
      strictLockDefault: strictDefault,
      blockedMessage: blockedMessage.trim(),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Organization Settings</h1>
        <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4]">
          Configure defaults, org join code, Chrome extension deployment, and blocked-screen copy.
        </p>
      </div>

      <section className="ms-crimson-panel rounded-3xl p-6 text-[#FAF5EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#E8D7C8]">Unique Organization Join Code</p>
          <p className="font-mono text-2xl font-bold mt-0.5">{organization.orgCode}</p>
          <p className="text-xs text-[#E8D7C8] mt-1">
            {[organization.location, organization.timezone ?? 'Asia/Kolkata'].filter(Boolean).join(' · ')}
          </p>
        </div>
        <button
          type="button"
          onClick={onCopyOrgCode}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#E3E1DB] hover:bg-white text-[#181211] text-xs font-semibold w-fit"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>Copy Org Code</span>
        </button>
      </section>

      <form
        onSubmit={handleSave}
        className="ms-glass-card rounded-3xl p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="set-org-name" className="block text-xs font-semibold mb-1">Organization Name</label>
            <input
              id="set-org-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-pomo" className="block text-xs font-semibold mb-1">Default Pomodoro (min)</label>
            <input
              id="set-pomo"
              type="number"
              min={5}
              max={180}
              value={pomodoro}
              onChange={(e) => setPomodoro(Number(e.target.value) || 25)}
              className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] font-mono text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-brk" className="block text-xs font-semibold mb-1">Default Break (min)</label>
            <input
              id="set-brk"
              type="number"
              min={1}
              max={60}
              value={brk}
              onChange={(e) => setBrk(Number(e.target.value) || 5)}
              className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] font-mono text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="set-block-msg" className="block text-xs font-semibold mb-1">Blocked by MindSpace Page Message</label>
          <input
            id="set-block-msg"
            type="text"
            value={blockedMessage}
            onChange={(e) => setBlockedMessage(e.target.value)}
            className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={strictDefault}
            onChange={(e) => setStrictDefault(e.target.checked)}
            className="rounded border-[#9E947E] text-[#6F0B0E]"
          />
          <span>Enable Strict Lock by default on new lab sessions</span>
        </label>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] text-[#FAF5EB] text-xs font-semibold"
          >
            Save Settings
          </button>

          <button
            type="button"
            onClick={onSeedDemoData}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full border border-[#9E937C] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#271E1E] hover:bg-[#DFD9CA] text-xs font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset demo data</span>
          </button>
        </div>
      </form>
    </div>
  );
};
