import { FormEvent, useState } from 'react';
import { Trash2, UserPlus, Users } from 'lucide-react';
import { BlockRule, Team } from '../types/mindspace';

interface TeamsViewProps {
  teams: Team[];
  rules: BlockRule[];
  onAddTeam: (name: string, description: string) => void;
  onAddMember: (teamId: string, name: string, role: string, email: string) => void;
  onRemoveMember: (teamId: string, memberId: string) => void;
}

export function TeamsView({
  teams,
  rules,
  onAddTeam,
  onAddMember,
  onRemoveMember,
}: TeamsViewProps) {
  const [selectedTeamId, setSelectedTeamId] = useState(teams[0]?.id ?? '');
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberError, setMemberError] = useState('');

  const [showNewTeam, setShowNewTeam] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamDesc, setTeamDesc] = useState('');
  const [teamError, setTeamError] = useState('');

  const selectedTeam = teams.find((t) => t.id === selectedTeamId) ?? teams[0];
  const assignedRules = selectedTeam
    ? rules.filter((r) => r.teamId === selectedTeam.id)
    : [];

  const handleAddMember = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedTeam) return;
    if (!memberName.trim() || !memberRole.trim()) {
      setMemberError('Enter both a member name and role.');
      return;
    }
    const cleanEmail =
      memberEmail.trim() ||
      `${memberName.trim().toLowerCase().replace(/\s+/g, '.')}@mindspace.io`;
    onAddMember(selectedTeam.id, memberName.trim(), memberRole.trim(), cleanEmail);
    setMemberName('');
    setMemberRole('');
    setMemberEmail('');
    setMemberError('');
  };

  const handleAddTeam = (e: FormEvent) => {
    e.preventDefault();
    if (!teamName.trim()) {
      setTeamError('Enter a team or study group name.');
      return;
    }
    onAddTeam(
      teamName.trim(),
      teamDesc.trim() || 'Shared focus schedules and distraction-free study sessions.'
    );
    setTeamName('');
    setTeamDesc('');
    setTeamError('');
    setShowNewTeam(false);
  };

  return (
    <div className="max-w-[1160px] mx-auto px-3.5 sm:px-8 py-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
        <div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#111317] tracking-tight">
            Teams &amp; study groups
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#36332D] max-w-2xl">
            Coordinate distraction-free sprints across work teams, university study cohorts, or your personal workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewTeam((prev) => !prev)}
          className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#750D12] hover:bg-[#5A080C] text-white text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] shadow-sm"
        >
          <Users className="w-4 h-4" aria-hidden="true" />
          <span>{showNewTeam ? 'Close form' : 'Create team'}</span>
        </button>
      </div>

      {/* Create New Team Inline Panel */}
      {showNewTeam && (
        <form
          onSubmit={handleAddTeam}
          noValidate
          className="mb-7 glass-crimson rounded-2xl sm:rounded-3xl text-white p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
        >
          <div className="md:col-span-4">
            <label htmlFor="new-team-name" className="block text-xs font-medium text-white/90 mb-1.5">
              Team / Study group name
            </label>
            <input
              id="new-team-name"
              type="text"
              value={teamName}
              onChange={(e) => {
                setTeamName(e.target.value);
                setTeamError('');
              }}
              placeholder="e.g., Architecture Studio"
              className="glass-frost-control w-full h-11 px-3.5 rounded-xl text-[#111317] text-sm font-medium placeholder:text-[#55606E] focus:bg-white"
            />
          </div>
          <div className="md:col-span-5">
            <label htmlFor="new-team-desc" className="block text-xs font-medium text-white/90 mb-1.5">
              Focus goal / description
            </label>
            <input
              id="new-team-desc"
              type="text"
              value={teamDesc}
              onChange={(e) => setTeamDesc(e.target.value)}
              placeholder="Morning deep work blocks without chat interruptions"
              className="glass-frost-control w-full h-11 px-3.5 rounded-xl text-[#111317] text-sm font-medium placeholder:text-[#55606E] focus:bg-white"
            />
          </div>
          <div className="md:col-span-3">
            <button
              type="submit"
              className="glass-frost-control w-full h-11 rounded-full hover:bg-white text-[#111317] text-sm font-bold transition-all duration-150 active:scale-[0.98]"
            >
              Save team
            </button>
          </div>
          {teamError && (
            <p role="alert" className="md:col-span-12 text-xs text-[#FFD4D4]">
              {teamError}
            </p>
          )}
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left 4 cols: Teams selector */}
        <aside aria-label="Workspace teams" className="lg:col-span-4 space-y-3">
          {teams.map((team) => {
            const isSelected = selectedTeam?.id === team.id;
            const ruleCount = rules.filter((r) => r.teamId === team.id).length;
            return (
              <button
                key={team.id}
                type="button"
                onClick={() => setSelectedTeamId(team.id)}
                aria-pressed={isSelected}
                className={`w-full text-left p-5 rounded-2xl transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] ${
                  isSelected
                    ? 'glass-crimson text-white'
                    : 'glass-sand text-[#111317] hover:bg-white/60'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-lg font-bold">{team.name}</h2>
                  <span
                    className={`font-mono tabular-nums text-xs ${
                      isSelected ? 'text-white/80' : 'text-[#524E45]'
                    }`}
                  >
                    {team.memberCountLabel} {team.memberCountLabel === 1 ? 'member' : 'members'}
                  </span>
                </div>
                <p
                  className={`text-xs mt-1.5 leading-relaxed ${
                    isSelected ? 'text-white/85' : 'text-[#4A463E]'
                  }`}
                >
                  {team.description}
                </p>
                <p
                  className={`text-[11px] mt-3 font-medium ${
                    isSelected ? 'text-[#D3DAE2]' : 'text-[#750D12]'
                  }`}
                >
                  {ruleCount} assigned {ruleCount === 1 ? 'block rule' : 'block rules'}
                </p>
              </button>
            );
          })}
        </aside>

        {/* Right 8 cols: Selected Team Roster & Add Member */}
        {selectedTeam && (
          <section
            aria-labelledby="selected-team-heading"
            className="lg:col-span-8 glass-sand rounded-2xl sm:rounded-3xl p-5 sm:p-8"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-3 pb-5 border-b border-black/10">
              <div>
                <h2
                  id="selected-team-heading"
                  className="font-display text-2xl sm:text-3xl font-bold text-[#111317]"
                >
                  {selectedTeam.name}
                </h2>
                <p className="text-xs sm:text-sm text-[#4A463E] mt-1">
                  {selectedTeam.memberCountLabel} total members ·{' '}
                  {assignedRules.length > 0
                    ? `Active rules: ${assignedRules.map((r) => r.projectName).join(', ')}`
                    : 'No block rules assigned yet'}
                </p>
              </div>
            </div>

            {/* Mobile Roster List (< sm) — Zero horizontal table scroll */}
            <ul className="sm:hidden divide-y divide-black/10 my-3">
              {selectedTeam.members.map((member) => (
                <li key={member.id} className="py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#111317] truncate">{member.name}</p>
                    <p className="text-xs text-[#4A463E] mt-0.5">
                      {member.role} · {member.status}
                    </p>
                    <p className="text-[11px] text-[#5A554B] truncate mt-0.5">{member.email}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono tabular-nums text-xs font-bold text-[#750D12]">
                      {member.weeklyHours.toFixed(1)}h
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveMember(selectedTeam.id, member.id)}
                      aria-label={`Remove ${member.name} from ${selectedTeam.name}`}
                      className="p-2 rounded-lg text-[#524E45] hover:text-[#750D12] hover:bg-black/5"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            {/* Desktop Roster Table (sm+) */}
            <div className="hidden sm:block overflow-x-auto my-5">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-black/10 text-xs font-semibold text-[#524E45]">
                    <th className="py-2.5 pr-4">Member</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Weekly Focus</th>
                    <th className="py-2.5 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10 text-sm">
                  {selectedTeam.members.map((member) => (
                    <tr key={member.id} className="hover:bg-white/35 transition-colors">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-[#111317]">{member.name}</p>
                        <p className="text-xs text-[#5A554B]">{member.email}</p>
                      </td>
                      <td className="py-3 px-3 text-xs sm:text-sm text-[#36332D]">
                        {member.role}
                      </td>
                      <td className="py-3 px-3 text-xs font-semibold text-[#14213D]">
                        {member.status}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs sm:text-sm font-semibold text-[#750D12]">
                        {member.weeklyHours.toFixed(1)}h
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => onRemoveMember(selectedTeam.id, member.id)}
                          aria-label={`Remove ${member.name} from ${selectedTeam.name}`}
                          className="p-2 rounded-lg text-[#524E45] hover:text-[#750D12] hover:bg-black/5 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Add Member Form */}
            <form
              onSubmit={handleAddMember}
              noValidate
              className="pt-5 border-t border-black/10"
            >
              <h3 className="text-sm font-bold text-[#111317] mb-3 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#750D12]" aria-hidden="true" />
                <span>Add member to {selectedTeam.name}</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="add-member-name" className="sr-only">
                    Member full name
                  </label>
                  <input
                    id="add-member-name"
                    type="text"
                    value={memberName}
                    onChange={(e) => {
                      setMemberName(e.target.value);
                      setMemberError('');
                    }}
                    placeholder="Full name"
                    className="w-full h-11 px-3.5 rounded-xl bg-white/80 border border-white/80 text-sm text-[#111317] focus:bg-white focus:outline-2 focus:outline-[#750D12]"
                  />
                </div>
                <div>
                  <label htmlFor="add-member-role" className="sr-only">
                    Member role
                  </label>
                  <input
                    id="add-member-role"
                    type="text"
                    value={memberRole}
                    onChange={(e) => {
                      setMemberRole(e.target.value);
                      setMemberError('');
                    }}
                    placeholder="Role (e.g., CS Student)"
                    className="w-full h-11 px-3.5 rounded-xl bg-white/80 border border-white/80 text-sm text-[#111317] focus:bg-white focus:outline-2 focus:outline-[#750D12]"
                  />
                </div>
                <div>
                  <label htmlFor="add-member-email" className="sr-only">
                    Member email (optional)
                  </label>
                  <input
                    id="add-member-email"
                    type="email"
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="Email (optional)"
                    className="w-full h-11 px-3.5 rounded-xl bg-white/80 border border-white/80 text-sm text-[#111317] focus:bg-white focus:outline-2 focus:outline-[#750D12]"
                  />
                </div>
              </div>
              {memberError && (
                <p role="alert" className="mt-2 text-xs font-medium text-[#750D12]">
                  {memberError}
                </p>
              )}
              <div className="mt-3 flex justify-end">
                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-2.5 min-h-[44px] rounded-full bg-[#750D12] hover:bg-[#5A080C] text-white text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] shadow-sm"
                >
                  Add member
                </button>
              </div>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
