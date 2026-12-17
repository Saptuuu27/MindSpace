import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  FolderPlus,
  KeyRound,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  UserX,
} from 'lucide-react';
import type { Group, UserProfile, UserRole } from '../../types/platform';
import { parseUsersCsv, type ParsedCsvUserRow } from '../../utils/platformLogic';

interface AdminGroupsSectionProps {
  groups: Group[];
  users: UserProfile[];
  onCreateGroup: (name: string, location: string, description: string) => Promise<void>;
  onUpdateGroup: (id: string, name: string, location: string, description: string) => Promise<void>;
  onRequestDeleteGroup: (group: Group) => void;
  onAssignUserToGroup: (uid: string, groupId: string) => Promise<void>;
}

export const AdminGroupsSection: React.FC<AdminGroupsSectionProps> = ({
  groups,
  users,
  onCreateGroup,
  onUpdateGroup,
  onRequestDeleteGroup,
  onAssignUserToGroup,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [selectedGroupForAssign, setSelectedGroupForAssign] = useState<string>(groups[0]?.id ?? '');

  useEffect(() => {
    if (groups.length > 0 && !groups.some((g) => g.id === selectedGroupForAssign)) {
      setSelectedGroupForAssign(groups[0].id);
    }
  }, [groups, selectedGroupForAssign]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Group or lab name must be at least 2 characters.');
      return;
    }
    if (editingId) {
      await onUpdateGroup(editingId, name, location, description);
      setEditingId(null);
    } else {
      await onCreateGroup(name, location, description);
    }
    setName('');
    setLocation('');
    setDescription('');
  };

  const startEdit = (g: Group) => {
    setEditingId(g.id);
    setName(g.name);
    setLocation(g.location);
    setDescription(g.description);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Groups & Computer Labs</h1>
        <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4]">
          Organize student computer labs or office departments and assign members to enforce group-level rules.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 ms-glass-card rounded-3xl p-5 space-y-4 h-fit"
        >
          <div className="flex items-center gap-2 text-sm font-semibold">
            <FolderPlus className="w-4 h-4 text-[#6F0B0E] dark:text-[#F09E9E]" />
            <span>{editingId ? 'Edit Group / Lab' : 'Create Group / Lab'}</span>
          </div>

          {error ? <p className="text-xs text-[#6F0B0E] dark:text-[#F49F9F]">{error}</p> : null}

          <div>
            <label htmlFor="grp-name" className="block text-xs font-semibold mb-1">
              Group Name
            </label>
            <input
              id="grp-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., CSE 3rd Year – Lab 2"
              className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm"
            />
          </div>

          <div>
            <label htmlFor="grp-location" className="block text-xs font-semibold mb-1">
              Room / Department
            </label>
            <input
              id="grp-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Salt Lake Block B · Lab 204"
              className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm"
            />
          </div>

          <div>
            <label htmlFor="grp-desc" className="block text-xs font-semibold mb-1">
              Description
            </label>
            <textarea
              id="grp-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Purpose and focus policy notes"
              className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm"
            />
          </div>

          <div className="flex gap-2">
            {editingId ? (
              <button
                type="button"
                onClick={() => { setEditingId(null); setName(''); setLocation(''); setDescription(''); }}
                className="px-4 py-2 rounded-full border border-[#9E937C] dark:border-[#493736] text-xs font-semibold"
              >
                Cancel
              </button>
            ) : null}
            <button
              type="submit"
              className="flex-1 py-2.5 px-5 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] text-[#FAF5EB] text-xs font-semibold transition-colors"
            >
              {editingId ? 'Save Changes' : 'Create Group'}
            </button>
          </div>
        </form>

        <div className="lg:col-span-8 space-y-4">
          {groups.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#9E937C] dark:border-[#493736] p-8 text-center text-sm text-[#594E45]">
              No groups created yet. Use the form on the left to add your first computer lab or team.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {groups.map((grp) => {
                const count = users.filter((u) => u.groupId === grp.id).length;
                return (
                  <article
                    key={grp.id}
                    className="ms-glass-card rounded-3xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-base font-display font-bold">{grp.name}</h2>
                        <span className="font-mono text-xs tabular-nums text-[#594E45] dark:text-[#BEB29D] shrink-0">
                          {count} members
                        </span>
                      </div>
                      {grp.location ? (
                        <p className="text-xs text-[#594E45] dark:text-[#BEB29D] mt-1">{grp.location}</p>
                      ) : null}
                      <p className="text-xs text-[#4D433B] dark:text-[#C7BBA4] mt-2 leading-relaxed">
                        {grp.description || 'No description provided.'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#BFB49D] dark:border-[#3E2E2E]">
                      <button
                        type="button"
                        onClick={() => setSelectedGroupForAssign(grp.id)}
                        className="text-xs font-semibold text-[#6F0B0E] dark:text-[#F09E9E] hover:underline"
                      >
                        Assign members
                      </button>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Edit ${grp.name}`}
                          onClick={() => startEdit(grp)}
                          className="p-2 rounded-full text-[#594E45] hover:text-[#1A1312] dark:hover:text-white hover:bg-[#DFD8C7] dark:hover:bg-[#312424]"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${grp.name}`}
                          onClick={() => onRequestDeleteGroup(grp)}
                          className="p-2 rounded-full text-[#594E45] hover:text-[#6F0B0E] hover:bg-[#6F0B0E]/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {groups.length > 0 && users.length > 0 ? (
            <section className="ms-glass-card rounded-3xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <h3 className="text-sm font-semibold">Assign Users to Groups</h3>
                <select
                  aria-label="Highlight group"
                  value={selectedGroupForAssign}
                  onChange={(e) => setSelectedGroupForAssign(e.target.value)}
                  className="px-3.5 py-1.5 rounded-full border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-xs"
                >
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      Filter view: {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="divide-y divide-[#C6BBA4] dark:divide-[#3E2E2E]">
                {users.map((u) => (
                  <div key={u.uid} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium">
                        {u.name} <span className="text-xs font-mono text-[#594E45] dark:text-[#BEB29D]">· {u.memberId || u.role}</span>
                      </p>
                      <p className="text-xs text-[#594E45] dark:text-[#BEB29D]">{u.email}</p>
                    </div>
                    <select
                      aria-label={`Assign group for ${u.name}`}
                      value={u.groupId}
                      onChange={(e) => onAssignUserToGroup(u.uid, e.target.value)}
                      className="px-3.5 py-1.5 rounded-full border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-xs font-medium"
                    >
                      <option value="">Unassigned</option>
                      {groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
};

interface AdminUsersSectionProps {
  users: UserProfile[];
  groups: Group[];
  orgCode: string;
  onAddSingleUser: (params: {
    name: string;
    email: string;
    memberId: string;
    password: string;
    role: UserRole;
    groupId: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onBulkImportUsers: (rows: ParsedCsvUserRow[], defaultPassword: string) => Promise<{ imported: number; skipped: number }>;
  onToggleUserStatus: (uid: string) => Promise<void>;
  onResetPassword: (user: UserProfile) => Promise<void>;
}

export const AdminUsersSection: React.FC<AdminUsersSectionProps> = ({
  users,
  groups,
  orgCode,
  onAddSingleUser,
  onBulkImportUsers,
  onToggleUserStatus,
  onResetPassword,
}) => {
  const [tab, setTab] = useState<'single' | 'csv'>('single');
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [memberId, setMemberId] = useState('');
  const [password, setPassword] = useState('Demo@1234');
  const [role, setRole] = useState<UserRole>('user');
  const [groupId, setGroupId] = useState(groups[0]?.id ?? '');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [csvText, setCsvText] = useState(
    'name,email,memberId,role,group\nPriyanshu Chatterjee,priyanshu@kitm.example.in,CSE22-041,user,CSE 3rd Year – Lab 1 (Section A)\nAnwesha Sengupta,anwesha@kitm.example.in,CSE22-042,user,CSE 2nd Year – Lab 2 (Section B)'
  );
  const [csvPassword, setCsvPassword] = useState('Demo@1234');
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (groups.length > 0 && groupId && !groups.some((g) => g.id === groupId)) {
      setGroupId(groups[0].id);
    } else if (!groupId && groups.length > 0) {
      setGroupId(groups[0].id);
    }
  }, [groups, groupId]);

  const parsedCsv = useMemo(
    () => parseUsersCsv(csvText, groups, groups[0]?.id ?? ''),
    [csvText, groups]
  );

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesGroup = groupFilter === 'all' || u.groupId === groupFilter;
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.memberId.toLowerCase().includes(q);
      return matchesGroup && matchesQuery;
    });
  }, [groupFilter, search, users]);

  const handleAddSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (name.trim().length < 2) {
      setFormError('Full name is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Valid email address is required.');
      return;
    }
    if (password.length < 6) {
      setFormError('Initial password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    const res = await onAddSingleUser({ name, email, memberId, password, role, groupId });
    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.error ?? 'Failed to add user.');
      return;
    }
    setName('');
    setEmail('');
    setMemberId('');
  };

  const handleCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCsvText(reader.result);
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    const sample = 'name,email,memberId,role,group\nArjun Banerjee,arjun.banerjee@kitm.example.in,CSE22-055,user,CSE 3rd Year – Lab 1 (Section A)\n';
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mindspace-users-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRunBulkImport = async () => {
    if (csvPassword.length < 6) return;
    setImporting(true);
    await onBulkImportUsers(parsedCsv, csvPassword);
    setImporting(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Users & Roster</h1>
          <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4]">
            Accounts are created strictly by admins. Members sign in using Org Code <span className="font-mono font-semibold text-[#1A1312] dark:text-white">{orgCode}</span>.
          </p>
        </div>
      </div>

      <section className="ms-glass-card rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#BFB49D] dark:border-[#3E2E2E] pb-4 mb-5">
          <div className="inline-flex p-1 rounded-full bg-[#DDD5C1] dark:bg-[#191212]">
            <button
              type="button"
              onClick={() => setTab('single')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                tab === 'single'
                  ? 'bg-[#6F0B0E] text-[#FAF5EB]'
                  : 'text-[#3C332D] dark:text-[#C7BBA4]'
              }`}
            >
              Add Single User
            </button>
            <button
              type="button"
              onClick={() => setTab('csv')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                tab === 'csv'
                  ? 'bg-[#6F0B0E] text-[#FAF5EB]'
                  : 'text-[#3C332D] dark:text-[#C7BBA4]'
              }`}
            >
              Bulk Import CSV
            </button>
          </div>

          {tab === 'csv' ? (
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6F0B0E] dark:text-[#F09E9E] hover:underline"
            >
              <Download className="w-3.5 h-3.5" />
              Download CSV Template
            </button>
          ) : null}
        </div>

        {tab === 'single' ? (
          <form onSubmit={handleAddSingle} className="space-y-4">
            {formError ? <p className="text-xs text-[#6F0B0E] dark:text-[#F49F9F]">{formError}</p> : null}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label htmlFor="u-name" className="block text-xs font-semibold mb-1">Full Name</label>
                <input
                  id="u-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Student or employee name"
                  className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm"
                />
              </div>
              <div>
                <label htmlFor="u-email" className="block text-xs font-semibold mb-1">Email</label>
                <input
                  id="u-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.edu.in"
                  className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm"
                />
              </div>
              <div>
                <label htmlFor="u-memberid" className="block text-xs font-semibold mb-1">Student / Employee ID</label>
                <input
                  id="u-memberid"
                  type="text"
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value)}
                  placeholder="e.g., CSE22-061"
                  className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] font-mono text-sm"
                />
              </div>
              <div>
                <label htmlFor="u-pass" className="block text-xs font-semibold mb-1">Initial Password</label>
                <input
                  id="u-pass"
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] font-mono text-sm"
                />
              </div>
              <div>
                <label htmlFor="u-group" className="block text-xs font-semibold mb-1">Assign Group / Lab</label>
                <select
                  id="u-group"
                  value={groupId}
                  onChange={(e) => setGroupId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm"
                >
                  <option value="">Unassigned</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="u-role" className="block text-xs font-semibold mb-1">Role</label>
                <select
                  id="u-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm"
                >
                  <option value="user">Student / Employee</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] disabled:opacity-60 text-[#FAF5EB] text-xs font-semibold transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>{submitting ? 'Provisioning...' : 'Create User Account'}</span>
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#9E937C] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#271E1E] text-xs font-semibold cursor-pointer w-fit">
                <Upload className="w-4 h-4" />
                <span>Upload .CSV file</span>
                <input type="file" accept=".csv,text/csv" onChange={handleCsvFile} className="sr-only" />
              </label>
              <div className="flex items-center gap-2">
                <label htmlFor="csv-default-pass" className="text-xs font-medium">Default password:</label>
                <input
                  id="csv-default-pass"
                  type="text"
                  value={csvPassword}
                  onChange={(e) => setCsvPassword(e.target.value)}
                  className="px-3 py-1.5 rounded-full border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] font-mono text-xs w-36"
                />
              </div>
            </div>

            <textarea
              aria-label="CSV user data"
              rows={4}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] font-mono text-xs"
            />

            {parsedCsv.length > 0 ? (
              <div className="overflow-x-auto rounded-2xl border border-[#BFB49D] dark:border-[#3E2E2E]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#DFD7C4] dark:bg-[#191212] text-[#4F443C] dark:text-[#BEB29D]">
                    <tr>
                      <th className="px-3 py-2">Name</th>
                      <th className="px-3 py-2">Email</th>
                      <th className="px-3 py-2">ID</th>
                      <th className="px-3 py-2">Group</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#C6BBA4] dark:divide-[#3E2E2E]">
                    {parsedCsv.map((r) => (
                      <tr key={r.lineNumber}>
                        <td className="px-3 py-2 font-medium">{r.name || '-'}</td>
                        <td className="px-3 py-2 font-mono">{r.email || '-'}</td>
                        <td className="px-3 py-2 font-mono">{r.memberId || '-'}</td>
                        <td className="px-3 py-2">{r.groupLabel}</td>
                        <td className="px-3 py-2">
                          {r.error ? (
                            <span className="text-[#6F0B0E] dark:text-[#F49F9F] font-medium">{r.error}</span>
                          ) : (
                            <span className="text-emerald-800 dark:text-emerald-400 font-medium">Ready</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            <button
              type="button"
              disabled={importing || parsedCsv.filter((r) => !r.error).length === 0}
              onClick={handleRunBulkImport}
              className="px-6 py-2.5 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] disabled:opacity-60 text-[#FAF5EB] text-xs font-semibold transition-colors"
            >
              {importing
                ? 'Importing users...'
                : `Import ${parsedCsv.filter((r) => !r.error).length} Valid Users`}
            </button>
          </div>
        )}
      </section>

      <section className="ms-glass-card rounded-3xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#73675A] absolute left-3.5 top-2.5" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or ID..."
              className="w-full pl-9 pr-3.5 py-2 rounded-full border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-xs"
            />
          </div>
          <select
            aria-label="Filter roster by group"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="px-3.5 py-2 rounded-full border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-xs"
          >
            <option value="all">All groups ({users.length})</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#BFB49D] dark:border-[#3E2E2E] text-[#594E45] dark:text-[#BEB29D]">
              <tr>
                <th className="py-2.5 pr-3">Member</th>
                <th className="py-2.5 px-3">ID / Role</th>
                <th className="py-2.5 px-3">Group</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Focus</th>
                <th className="py-2.5 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C6BBA4] dark:divide-[#3E2E2E]">
              {filteredUsers.map((u) => {
                const grpName = groups.find((g) => g.id === u.groupId)?.name ?? 'Unassigned';
                return (
                  <tr key={u.uid} className="hover:bg-[#E7E1D3]/60 dark:hover:bg-[#2C2121]/50">
                    <td className="py-3 pr-3">
                      <p className="font-semibold">{u.name}</p>
                      <p className="text-[#594E45] dark:text-[#BEB29D]">{u.email}</p>
                    </td>
                    <td className="py-3 px-3 font-mono">
                      {u.memberId || '-'} · {u.role}
                    </td>
                    <td className="py-3 px-3">{grpName}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full font-medium ${
                          u.status === 'active'
                            ? 'bg-emerald-700/15 text-emerald-800 dark:text-emerald-400'
                            : 'bg-[#C8C3B6] dark:bg-[#312424] text-[#4D433B] dark:text-[#BEB29D]'
                        }`}
                      >
                        {u.status === 'active' ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {(u.totalFocusMinutes / 60).toFixed(1)}h
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onResetPassword(u)}
                          title="Reset Password"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#B5AA92] dark:border-[#493736] hover:bg-[#DFD8C7] dark:hover:bg-[#312424] text-[11px] font-medium"
                        >
                          <KeyRound className="w-3 h-3" />
                          <span>Reset</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleUserStatus(u.uid)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-medium ${
                            u.status === 'active'
                              ? 'border border-[#6F0B0E]/40 text-[#6F0B0E] dark:text-[#F49F9F] hover:bg-[#6F0B0E]/10'
                              : 'border border-emerald-700/40 text-emerald-800 dark:text-emerald-400 hover:bg-emerald-700/10'
                          }`}
                        >
                          {u.status === 'active' ? <UserX className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                          <span>{u.status === 'active' ? 'Deactivate' : 'Activate'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
