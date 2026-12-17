import React, { useMemo } from 'react';
import { Activity, Clock, Lock, ShieldAlert, Users } from 'lucide-react';
import type { AdminSection } from '../../types/platform';
import type { WorkspaceDataset } from '../../data/demoSeed';
import { formatDateIST, formatTimeIST, getTodayIstIsoDate, isSessionActiveAt } from '../../utils/platformLogic';

interface AdminOverviewProps {
  dataset: WorkspaceDataset;
  onSelectSection: (section: AdminSection) => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({ dataset, onSelectSection }) => {
  const activeUsers = dataset.users.filter((u) => u.status === 'active');
  const onlineUsers = activeUsers.filter((u) => u.online);
  const activeSessions = dataset.sessions.filter((s) => isSessionActiveAt(s));
  const pendingRequests = dataset.unblockRequests.filter((r) => r.status === 'pending');

  const todayPrefix = getTodayIstIsoDate();
  const todayIstDisplay = formatDateIST(new Date());
  const blockedToday =
    dataset.blockLogs.filter(
      (b) => b.createdAt.startsWith(todayPrefix) || formatDateIST(b.createdAt) === todayIstDisplay
    ).length || dataset.blockLogs.length;
  const totalFocusHours = (
    dataset.users.reduce((acc, u) => acc + u.totalFocusMinutes, 0) / 60
  ).toFixed(1);

  const topBlockedSites = useMemo(() => {
    const counts = new Map<string, number>();
    for (const log of dataset.blockLogs) {
      counts.set(log.domain, (counts.get(log.domain) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [dataset.blockLogs]);

  const weeklyActivity = useMemo(() => {
    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    const baseHours = [12, 16, 11, 19, 14];
    const baseBlocks = [18, 24, 15, 29, 21];
    const extraFocusHrs = Math.round(dataset.focusLogs.reduce((a, f) => a + f.durationMinutes, 0) / 60);
    const extraBlocks = dataset.blockLogs.length;
    return labels.map((day, idx) => ({
      day,
      focusHours: idx === 4 ? baseHours[idx] + extraFocusHrs : baseHours[idx],
      blocked: idx === 4 ? baseBlocks[idx] + extraBlocks : baseBlocks[idx],
    }));
  }, [dataset.blockLogs.length, dataset.focusLogs]);

  const maxMetric = Math.max(1, ...weeklyActivity.flatMap((d) => [d.focusHours, d.blocked]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#15100F] dark:text-[#F7F1E5]">
            Workspace Overview
          </h1>
          <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4]">
            Real-time status ({dataset.organization.timezone ?? 'Asia/Kolkata'}) across {dataset.groups.length} groups and {activeUsers.length} active members.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {dataset.organization.whitelistMode ? (
            <button
              type="button"
              onClick={() => onSelectSection('whitelist')}
              className="px-3.5 py-1.5 rounded-full bg-amber-200/90 text-amber-950 text-xs font-semibold"
            >
              Whitelist Mode Active
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onSelectSection('rules')}
            className="px-4 py-2.5 rounded-full border border-[#9E947E] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#271E1E] hover:bg-[#DFD9CA] dark:hover:bg-[#332626] text-xs font-semibold transition-colors whitespace-nowrap"
          >
            + Block Apps & Links
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('sessions')}
            className="px-5 py-2.5 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] text-[#FAF5EB] text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
          >
            Start Lab Session
          </button>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="ms-glass-card rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs text-[#594E45] dark:text-[#BEB29D] mb-2">
            <span>Live Online Users</span>
            <Users className="w-4 h-4 text-[#6F0B0E] dark:text-[#F09E9E]" />
          </div>
          <p className="text-3xl font-display font-bold tabular-nums">
            {onlineUsers.length}
            <span className="text-sm font-normal text-[#695D53] dark:text-[#9E917C]"> / {activeUsers.length}</span>
          </p>
          <p className="text-xs text-emerald-800 dark:text-emerald-400 mt-1.5 font-medium">
            Workstations connected
          </p>
        </div>

        <div className="ms-glass-card rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs text-[#594E45] dark:text-[#BEB29D] mb-2">
            <span>Active Lab Sessions</span>
            <Lock className="w-4 h-4 text-[#6F0B0E] dark:text-[#F09E9E]" />
          </div>
          <p className="text-3xl font-display font-bold tabular-nums">
            {activeSessions.length}
          </p>
          <p className="text-xs text-[#594E45] dark:text-[#BEB29D] mt-1.5">
            {activeSessions.some((s) => s.strictLock) ? 'Strict Lock enforced' : 'Standard enforcement'}
          </p>
        </div>

        <div className="ms-glass-card rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs text-[#594E45] dark:text-[#BEB29D] mb-2">
            <span>Blocked Attempts Today</span>
            <ShieldAlert className="w-4 h-4 text-[#6F0B0E] dark:text-[#F09E9E]" />
          </div>
          <p className="text-3xl font-display font-bold tabular-nums">
            {blockedToday}
          </p>
          <p className="text-xs text-[#594E45] dark:text-[#BEB29D] mt-1.5">
            {pendingRequests.length} pending unblock requests
          </p>
        </div>

        <div className="ms-glass-card rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs text-[#594E45] dark:text-[#BEB29D] mb-2">
            <span>Total Focus Hours</span>
            <Clock className="w-4 h-4 text-[#6F0B0E] dark:text-[#F09E9E]" />
          </div>
          <p className="text-3xl font-display font-bold tabular-nums">
            {totalFocusHours}h
          </p>
          <p className="text-xs text-[#594E45] dark:text-[#BEB29D] mt-1.5">
            {dataset.focusLogs.length} logged Pomodoro sprints
          </p>
        </div>
      </div>

      {/* Charts + Top Blocked Domains */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 ms-glass-card rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-lg font-display font-bold">
                Productivity Tracker · Focus vs Blocked
              </h2>
              <p className="text-xs text-[#594E45] dark:text-[#BEB29D]">Mon – Fri organization telemetry (IST)</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#6F0B0E]" /> Focus Hours
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#9E937C] dark:bg-[#5E4A47]" /> Blocked Attempts
              </span>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-3 sm:gap-5 items-end h-52 pt-4 border-b border-[#B5AA92] dark:border-[#3E2E2E] pb-3">
            {weeklyActivity.map((item) => {
              const focusPct = Math.max(10, Math.round((item.focusHours / maxMetric) * 100));
              const blockPct = Math.max(10, Math.round((item.blocked / maxMetric) * 100));
              return (
                <div key={item.day} className="flex flex-col items-center h-full justify-end gap-2">
                  <div className="w-full flex items-end justify-center gap-1.5 h-full">
                    <div
                      title={`${item.day}: ${item.focusHours} focus hours`}
                      style={{ height: `${focusPct}%` }}
                      className="w-5 sm:w-7 rounded-t-xl bg-[#6F0B0E] dark:bg-[#99191D] transition-all"
                    />
                    <div
                      title={`${item.day}: ${item.blocked} blocked attempts`}
                      style={{ height: `${blockPct}%` }}
                      className="w-5 sm:w-7 rounded-t-xl bg-[#ABA08A] dark:bg-[#5A4644] transition-all"
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-5 gap-3 sm:gap-5 pt-2 text-center">
            {weeklyActivity.map((item) => (
              <div key={item.day}>
                <p className="text-xs font-semibold">{item.day}</p>
                <p className="text-[11px] font-mono tabular-nums text-[#594E45] dark:text-[#BEB29D]">
                  {item.focusHours}h · {item.blocked}blk
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 ms-glass-card rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-lg font-display font-bold">Top Blocked Domains</h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectSection('rules')}
                  className="text-xs font-semibold text-[#6F0B0E] dark:text-[#F09E9E] hover:underline"
                >
                  + Add apps / links
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSection('reports')}
                  className="text-xs font-semibold text-[#594E45] dark:text-[#BEB29D] hover:underline"
                >
                  Full reports
                </button>
              </div>
            </div>

            {topBlockedSites.length === 0 ? (
              <p className="text-sm text-[#594E45] dark:text-[#BEB29D] py-8 text-center">
                No blocked attempts recorded yet.
              </p>
            ) : (
              <div className="space-y-3">
                {topBlockedSites.map(([domain, count]) => {
                  const pct = Math.round((count / Math.max(1, dataset.blockLogs.length)) * 100);
                  return (
                    <div key={domain}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-mono font-medium">{domain}</span>
                        <span className="font-mono tabular-nums text-[#594E45] dark:text-[#BEB29D]">
                          {count} hits ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#DDD5C1] dark:bg-[#2E2222] overflow-hidden">
                        <div className="h-full bg-[#6F0B0E] dark:bg-[#99191D] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-[#BFB49D] dark:border-[#3E2E2E] flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs">
              <Activity className="w-4 h-4 text-emerald-800 dark:text-emerald-400" />
              <span>{pendingRequests.length} unblock requests waiting review</span>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection('unblock-requests')}
              className="text-xs font-semibold text-[#6F0B0E] dark:text-[#F09E9E] hover:underline"
            >
              Review
            </button>
          </div>
        </section>
      </div>

      {/* Live Sessions Banner List */}
      <section className="ms-crimson-panel rounded-3xl p-6 text-[#FAF5EB]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-display font-bold">Running Lab Sessions</h2>
          <button
            type="button"
            onClick={() => onSelectSection('sessions')}
            className="text-xs font-semibold text-[#E8D7C8] hover:underline"
          >
            Manage sessions
          </button>
        </div>

        {activeSessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/25 p-6 text-center text-sm text-[#E8D7C8]">
            No live lab session running right now. Start a session to lock rules for a group.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeSessions.map((sess) => {
              const grp = dataset.groups.find((g) => g.id === sess.groupId)?.name ?? 'All Groups';
              const diffMs = Date.parse(sess.endsAt) - Date.now();
              const minsLeft = Math.max(0, Math.ceil(diffMs / 60000));
              return (
                <div
                  key={sess.id}
                  className="rounded-2xl bg-[#E5E6E8] dark:bg-[#2A1F1F] text-[#1A1312] dark:text-[#F2EAD9] p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{sess.title}</p>
                    <p className="text-xs text-[#594E45] dark:text-[#BEB29D] mt-0.5">
                      {grp} · Started {formatTimeIST(sess.startedAt)} ·{' '}
                      <span className="font-mono tabular-nums">
                        {minsLeft > 0 ? `${minsLeft}m left` : `Live (${sess.durationMinutes}m)`}
                      </span>
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-mono font-semibold shrink-0 ${
                      sess.strictLock
                        ? 'bg-[#6F0B0E] text-[#FAF5EB]'
                        : 'bg-[#1A1312] text-[#FAF5EB]'
                    }`}
                  >
                    {sess.strictLock ? 'STRICT LOCK' : 'ACTIVE'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
