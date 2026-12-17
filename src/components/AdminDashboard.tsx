import React, { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Copy,
  FolderKanban,
  GlobeLock,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  PlayCircle,
  ScrollText,
  Settings,
  ShieldBan,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import type { WorkspaceDataset } from '../data/demoSeed';
import type {
  AdminSection,
  Announcement,
  AnnouncementPriority,
  BlockRule,
  Group,
  Organization,
  RuleMode,
  RuleType,
  Schedule,
  UserProfile,
  UserRole,
} from '../types/platform';
import type { ParsedCsvUserRow } from '../utils/platformLogic';
import { ConfirmDialog } from './ConfirmDialog';
import { AdminOverview } from './admin/AdminOverview';
import { AdminGroupsSection, AdminUsersSection } from './admin/AdminGroupsAndUsers';
import {
  AdminBlockRulesSection,
  AdminLabSessionSection,
  AdminSchedulesSection,
  AdminWhitelistSection,
} from './admin/AdminPolicyViews';
import {
  AdminAnnouncementsSection,
  AdminAuditLogSection,
  AdminReportsSection,
  AdminSettingsSection,
  AdminUnblockRequestsSection,
} from './admin/AdminGovernanceViews';

interface AdminDashboardProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isSandbox: boolean;
  currentUser: UserProfile;
  dataset: WorkspaceDataset;
  onSwitchSandboxRole: (role: UserRole) => void;
  onBackHome: () => void;
  onLogout: () => void;
  onCopyOrgCode: () => void;
  onCreateGroup: (name: string, location: string, description: string) => Promise<void>;
  onUpdateGroup: (id: string, name: string, location: string, description: string) => Promise<void>;
  onDeleteGroup: (id: string) => Promise<void>;
  onAssignUserToGroup: (uid: string, groupId: string) => Promise<void>;
  onAddSingleUser: (params: { name: string; email: string; memberId: string; password: string; role: UserRole; groupId: string }) => Promise<{ ok: boolean; error?: string }>;
  onBulkImportUsers: (rows: ParsedCsvUserRow[], defaultPassword: string) => Promise<{ imported: number; skipped: number }>;
  onToggleUserStatus: (uid: string) => Promise<void>;
  onResetPassword: (user: UserProfile) => Promise<void>;
  onCreateRule: (params: { groupId: string; type: RuleType; value: string; domains?: string[]; mode: RuleMode }) => Promise<void>;
  onUpdateRule: (id: string, updates: Partial<Pick<BlockRule, 'groupId' | 'type' | 'value' | 'domains' | 'mode' | 'enabled'>>) => Promise<void>;
  onDeleteRule: (id: string) => Promise<void>;
  onCreateSchedule: (params: { groupId: string; name: string; days: number[]; startTime: string; endTime: string; strictLock: boolean }) => Promise<void>;
  onToggleSchedule: (id: string) => Promise<void>;
  onDeleteSchedule: (id: string) => Promise<void>;
  onStartSession: (params: { groupId: string; title: string; durationMinutes: number; strictLock: boolean }) => Promise<void>;
  onEndSession: (id: string) => Promise<void>;
  onToggleWhitelistMode: (enabled: boolean) => Promise<void>;
  onUpdateAllowedDomains: (domains: string[]) => Promise<void>;
  onReviewUnblockRequest: (id: string, decision: 'approved' | 'denied', note: string, addAllowRule: boolean) => Promise<void>;
  onCreateAnnouncement: (groupId: string, title: string, message: string, priority: AnnouncementPriority) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
  onUpdateOrgSettings: (updates: Partial<Pick<Organization, 'name' | 'defaultPomodoroMinutes' | 'defaultBreakMinutes' | 'strictLockDefault' | 'blockedMessage'>>) => Promise<void>;
  onSeedDemoData: () => Promise<void>;
}

const SIDEBAR_ITEMS: { id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'groups', label: 'Groups / Labs', icon: FolderKanban },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'rules', label: 'Block Rules', icon: ShieldBan },
  { id: 'schedules', label: 'Schedules', icon: CalendarClock },
  { id: 'sessions', label: 'Lab Session', icon: PlayCircle },
  { id: 'whitelist', label: 'Whitelist Mode', icon: GlobeLock },
  { id: 'unblock-requests', label: 'Unblock Requests', icon: CheckCircle2 },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'audit-log', label: 'Audit Log', icon: ScrollText },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = (props) => {
  const [section, setSection] = useState<AdminSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<
    | { kind: 'group'; item: Group }
    | { kind: 'rule'; item: BlockRule }
    | { kind: 'schedule'; item: Schedule }
    | { kind: 'announcement'; item: Announcement }
    | null
  >(null);

  const pendingReqCount = props.dataset.unblockRequests.filter((r) => r.status === 'pending').length;

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === 'group') await props.onDeleteGroup(pendingDelete.item.id);
    else if (pendingDelete.kind === 'rule') await props.onDeleteRule(pendingDelete.item.id);
    else if (pendingDelete.kind === 'schedule') await props.onDeleteSchedule(pendingDelete.item.id);
    else if (pendingDelete.kind === 'announcement') await props.onDeleteAnnouncement(pendingDelete.item.id);
    setPendingDelete(null);
  };

  const selectSection = (next: AdminSection) => {
    setSection(next);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex ms-parchment-bg text-[#1A1312] dark:text-[#F2EAD9]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-[#AFA58F] dark:border-[#3A2C2B] bg-[#C8C3B6]/85 dark:bg-[#1B1414]/92 backdrop-blur-md shrink-0">
        <div className="h-16 px-5 border-b border-[#AFA58F] dark:border-[#3A2C2B] flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-lg bg-[#6F0B0E] text-[#FAF5EB] flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </span>
          <span className="font-display font-bold text-xl tracking-tight">MindSpace</span>
        </div>

        <nav aria-label="Admin sidebar" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectSection(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-full text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#6F0B0E] text-[#FAF5EB] shadow-xs'
                    : 'text-[#2D2421] dark:text-[#D5C9B4] hover:bg-[#DFD9C9] dark:hover:bg-[#2A1F1F]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'unblock-requests' && pendingReqCount > 0 ? (
                  <span
                    className={`font-mono tabular-nums text-[11px] px-2 py-0.5 rounded-full ${
                      active ? 'bg-[#EAE6DC] text-[#6F0B0E]' : 'bg-[#6F0B0E] text-[#FAF5EB]'
                    }`}
                  >
                    {pendingReqCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#AFA58F] dark:border-[#3A2C2B] space-y-2.5">
          {props.isSandbox ? (
            <button
              type="button"
              onClick={() => props.onSwitchSandboxRole('user')}
              className="w-full py-2 px-3 rounded-full border border-[#9E937C] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#271E1E] hover:bg-[#DFD9CA] dark:hover:bg-[#332626] text-xs font-semibold transition-colors"
            >
              Switch to Student View
            </button>
          ) : null}
          <button
            type="button"
            onClick={props.onLogout}
            className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-full text-xs font-semibold text-[#6F0B0E] dark:text-[#F49F9F] hover:bg-[#6F0B0E]/10 dark:hover:bg-[#6F0B0E]/30 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#1A0E0E]/65 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-[#D8D0BE] dark:bg-[#1B1414] border-r border-[#AFA58F] dark:border-[#3A2C2B] flex flex-col z-10">
            <div className="h-14 px-4 border-b border-[#AFA58F] dark:border-[#3A2C2B] flex items-center justify-between">
              <span className="font-display font-bold text-lg">MindSpace Admin</span>
              <button
                type="button"
                aria-label="Close sidebar menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#C8C3B6] dark:hover:bg-[#2B2020]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSection(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-full text-xs font-semibold ${
                      active ? 'bg-[#6F0B0E] text-[#FAF5EB]' : 'text-[#2D2421] dark:text-[#D5C9B4]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-[#AFA58F] dark:border-[#3A2C2B] space-y-2">
              {props.isSandbox ? (
                <button
                  type="button"
                  onClick={() => props.onSwitchSandboxRole('user')}
                  className="w-full py-2 px-3 rounded-full border border-[#9E937C] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#271E1E] text-xs font-semibold"
                >
                  Switch to Student View
                </button>
              ) : null}
              <button
                type="button"
                onClick={props.onLogout}
                className="w-full py-2 px-3 rounded-full text-xs font-semibold text-[#6F0B0E] dark:text-[#F49F9F]"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-6 border-b border-[#AFA58F] dark:border-[#3A2C2B] bg-[#C8C3B6] dark:bg-[#1E1717] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-full border border-[#9E947E] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#2A2020]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={props.onBackHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#9E947E] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#271E1E] hover:bg-[#DFD9CA] dark:hover:bg-[#332626] text-xs font-semibold text-[#1A1312] dark:text-[#F2EAD9] shrink-0 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <div className="min-w-0">
              <p className="text-xs text-[#4F443C] dark:text-[#BEB29D] truncate">
                {props.dataset.organization.name} · Admin
              </p>
              <p className="text-sm font-semibold truncate">{props.currentUser.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={props.onCopyOrgCode}
              title="Copy organization code"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#9E947E] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#271E1E] font-mono text-xs font-semibold hover:bg-[#DFD9CA] dark:hover:bg-[#332626]"
            >
              <span>{props.dataset.organization.orgCode}</span>
              <Copy className="w-3.5 h-3.5 text-[#6F0B0E] dark:text-[#F09E9E]" />
            </button>
            <button
              type="button"
              aria-label="Toggle light or dark theme"
              onClick={props.onToggleTheme}
              className="w-9 h-9 rounded-full border border-[#9E947E] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#2A2020] flex items-center justify-center hover:bg-[#DFD9CA] dark:hover:bg-[#362828]"
            >
              {props.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">
          {section === 'overview' && (
            <AdminOverview dataset={props.dataset} onSelectSection={selectSection} />
          )}
          {section === 'groups' && (
            <AdminGroupsSection
              groups={props.dataset.groups}
              users={props.dataset.users}
              onCreateGroup={props.onCreateGroup}
              onUpdateGroup={props.onUpdateGroup}
              onRequestDeleteGroup={(item) => setPendingDelete({ kind: 'group', item })}
              onAssignUserToGroup={props.onAssignUserToGroup}
            />
          )}
          {section === 'users' && (
            <AdminUsersSection
              users={props.dataset.users}
              groups={props.dataset.groups}
              orgCode={props.dataset.organization.orgCode}
              onAddSingleUser={props.onAddSingleUser}
              onBulkImportUsers={props.onBulkImportUsers}
              onToggleUserStatus={props.onToggleUserStatus}
              onResetPassword={props.onResetPassword}
            />
          )}
          {section === 'rules' && (
            <AdminBlockRulesSection
              groups={props.dataset.groups}
              rules={props.dataset.rules}
              sessions={props.dataset.sessions}
              schedules={props.dataset.schedules}
              onCreateRule={props.onCreateRule}
              onUpdateRule={props.onUpdateRule}
              onRequestDeleteRule={(item) => setPendingDelete({ kind: 'rule', item })}
            />
          )}
          {section === 'schedules' && (
            <AdminSchedulesSection
              groups={props.dataset.groups}
              schedules={props.dataset.schedules}
              sessions={props.dataset.sessions}
              onCreateSchedule={props.onCreateSchedule}
              onCreateRule={props.onCreateRule}
              onToggleSchedule={props.onToggleSchedule}
              onRequestDeleteSchedule={(item) => setPendingDelete({ kind: 'schedule', item })}
            />
          )}
          {section === 'sessions' && (
            <AdminLabSessionSection
              groups={props.dataset.groups}
              sessions={props.dataset.sessions}
              onStartSession={props.onStartSession}
              onEndSession={props.onEndSession}
            />
          )}
          {section === 'whitelist' && (
            <AdminWhitelistSection
              organization={props.dataset.organization}
              onToggleWhitelistMode={props.onToggleWhitelistMode}
              onUpdateAllowedDomains={props.onUpdateAllowedDomains}
            />
          )}
          {section === 'unblock-requests' && (
            <AdminUnblockRequestsSection
              requests={props.dataset.unblockRequests}
              groups={props.dataset.groups}
              onReview={props.onReviewUnblockRequest}
            />
          )}
          {section === 'reports' && (
            <AdminReportsSection
              users={props.dataset.users}
              groups={props.dataset.groups}
              sessions={props.dataset.sessions}
              focusLogs={props.dataset.focusLogs}
              blockLogs={props.dataset.blockLogs}
            />
          )}
          {section === 'audit-log' && (
            <AdminAuditLogSection auditLogs={props.dataset.auditLogs} />
          )}
          {section === 'announcements' && (
            <AdminAnnouncementsSection
              groups={props.dataset.groups}
              announcements={props.dataset.announcements}
              onCreateAnnouncement={props.onCreateAnnouncement}
              onRequestDeleteAnnouncement={(item) => setPendingDelete({ kind: 'announcement', item })}
            />
          )}
          {section === 'settings' && (
            <AdminSettingsSection
              organization={props.dataset.organization}
              onUpdateSettings={props.onUpdateOrgSettings}
              onSeedDemoData={props.onSeedDemoData}
              onCopyOrgCode={props.onCopyOrgCode}
            />
          )}
        </main>
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={
          pendingDelete?.kind === 'group'
            ? `Delete group "${pendingDelete.item.name}"?`
            : pendingDelete?.kind === 'rule'
            ? `Delete rule "${pendingDelete.item.value}"?`
            : pendingDelete?.kind === 'schedule'
            ? `Delete schedule "${pendingDelete.item.name}"?`
            : pendingDelete?.kind === 'announcement'
            ? `Delete announcement "${pendingDelete.item.title}"?`
            : 'Confirm delete'
        }
        description="This action permanently removes the item from your organization workspace and records an entry in the audit log."
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};
