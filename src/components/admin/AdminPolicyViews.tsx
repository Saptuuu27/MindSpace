import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  Edit3,
  GlobeLock,
  Lock,
  Play,
  Plus,
  ShieldBan,
  Square,
  Trash2,
} from 'lucide-react';
import type {
  BlockRule,
  Group,
  LabSession,
  Organization,
  RuleCategory,
  RuleMode,
  RuleType,
  Schedule,
} from '../../types/platform';
import {
  CATEGORY_LABELS,
  DAY_SHORT_LABELS,
  QUICK_BLOCK_APPS,
  formatDaysSummary,
  formatTimeIST,
  getStrictLockStatusForGroup,
  isSessionActiveAt,
  normalizeDomain,
  parseExtraDomainsInput,
} from '../../utils/platformLogic';

import { Check, ChevronRight } from 'lucide-react';

interface StarterAppRow {
  id: string;
  label: string;
  domain: string;
}

const PDF_STARTER_DOMAINS: readonly StarterAppRow[] = [
  { id: 'instagram', label: 'Instagram', domain: 'instagram.com' },
  { id: 'youtube', label: 'YouTube', domain: 'youtube.com' },
  { id: 'whatsapp', label: 'WhatsApp', domain: 'web.whatsapp.com' },
  { id: 'games', label: 'Games', domain: 'bgmi.com' },
  { id: 'hotstar', label: 'Hotstar', domain: 'hotstar.com' },
  { id: 'flipkart', label: 'Flipkart', domain: 'flipkart.com' },
  { id: 'cricbuzz', label: 'Cricbuzz', domain: 'cricbuzz.com' },
  { id: 'chatgpt', label: 'ChatGPT', domain: 'chatgpt.com' },
];

interface PdfCategoryPill {
  id: string;
  label: string;
  category?: RuleCategory;
  domains?: string[];
}

const PDF_CATEGORY_PILLS: readonly PdfCategoryPill[] = [
  { id: 'social', label: 'Social feeds', category: 'social' },
  { id: 'streaming', label: 'Videos & Streaming', category: 'streaming' },
  {
    id: 'personal_chat',
    label: 'Personal Chat',
    domains: ['web.whatsapp.com', 'telegram.org', 'discord.com'],
  },
  {
    id: 'news_forums',
    label: 'News & Forums',
    domains: ['reddit.com', 'quora.com', 'inshorts.com'],
  },
  { id: 'shopping', label: 'Shopping & Food', category: 'shopping' },
  { id: 'cricket', label: 'Cricket & Sports', category: 'cricket' },
  { id: 'games', label: 'Games', category: 'games' },
  { id: 'ai_chat', label: 'AI Chat', category: 'ai_chat' },
];

interface PdfAdditionalAppsBuilderProps {
  selectedCategoryIds: string[];
  onToggleCategoryId: (id: string) => void;
  enabledDomains: string[];
  customRows: StarterAppRow[];
  onToggleDomain: (domain: string) => void;
  onAddLinks: (rawInput: string) => string[];
  onRemoveCustomDomain: (domain: string) => void;
  linkInput: string;
  onLinkInputChange: (val: string) => void;
  showCategories?: boolean;
  actionWord?: 'block' | 'allow';
}

const PdfAdditionalAppsBuilder: React.FC<PdfAdditionalAppsBuilderProps> = ({
  selectedCategoryIds,
  onToggleCategoryId,
  enabledDomains,
  customRows,
  onToggleDomain,
  onAddLinks,
  onRemoveCustomDomain,
  linkInput,
  onLinkInputChange,
  showCategories = true,
  actionWord = 'block',
}) => {
  const [localError, setLocalError] = useState('');

  // Merge PDF starter rows + custom added rows, keeping domain lookup deduplicated
  const allRows: Array<StarterAppRow & { isCustom?: boolean }> = [
    ...PDF_STARTER_DOMAINS.map((r) => ({ ...r, isCustom: false })),
    ...customRows
      .filter((c) => !PDF_STARTER_DOMAINS.some((s) => s.domain === c.domain))
      .map((c) => ({ ...c, isCustom: true })),
  ];

  // Also include extra items from QUICK_BLOCK_APPS not in starter if toggled directly
  const extraQuickCount = QUICK_BLOCK_APPS.filter(
    (q) => enabledDomains.includes(q.domain) && !allRows.some((r) => r.domain === q.domain)
  ).length;

  const handleAddClick = () => {
    setLocalError('');
    const added = onAddLinks(linkInput);
    if (added.length === 0) {
      setLocalError('Paste a valid website link or domain (e.g., https://twitch.tv, spotify.com).');
    }
  };

  return (
    <div className="space-y-5 pt-2 border-t border-white/15">
      {showCategories ? (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[#EFE4D4]">
            Blocked apps &amp; domains
          </p>
          <div className="flex flex-wrap gap-2.5">
            {PDF_CATEGORY_PILLS.map((pill) => {
              const selected = selectedCategoryIds.includes(pill.id);
              return (
                <button
                  key={pill.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onToggleCategoryId(pill.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-[#EAE7E1] text-[#181211] shadow-sm ring-2 ring-white/50'
                      : 'bg-[#D7D9DC]/90 hover:bg-[#EAE7E1] text-[#1F1817]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full inline-flex items-center justify-center shrink-0 transition-colors ${
                      selected
                        ? 'bg-[#181211] text-white'
                        : 'bg-black/15 text-transparent border border-black/25'
                    }`}
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                  <span>{pill.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#EFE4D4]">
            Additional blocked domains
          </p>
          <span className="text-[11px] font-mono text-[#E8D7C8]">
            {enabledDomains.length + extraQuickCount} active
          </span>
        </div>

        {/* Dotted-leader toggle rows matching MindSpace Design PDF */}
        <div className="space-y-2">
          {allRows.map((row) => {
            const isOn = enabledDomains.includes(row.domain);
            return (
              <div
                key={row.domain}
                className="flex items-center gap-2 text-xs sm:text-sm text-[#FAF5EB]"
              >
                <div className="flex items-center gap-1.5 shrink-0 min-w-[98px] sm:min-w-[125px]">
                  <span className="font-medium">{row.label}</span>
                  {row.isCustom ? (
                    <button
                      type="button"
                      aria-label={`Remove custom app ${row.domain}`}
                      onClick={() => onRemoveCustomDomain(row.domain)}
                      className="text-[11px] text-[#FFD2D2] hover:text-white px-1 rounded"
                      title="Remove custom link"
                    >
                      ×
                    </button>
                  ) : null}
                </div>

                {/* Dotted leader line + tiny arrow */}
                <div className="flex-1 flex items-center min-w-[24px]" aria-hidden="true">
                  <div className="w-full border-b-2 border-dotted border-white/70" />
                  <ChevronRight className="w-3.5 h-3.5 -ml-1 text-white/80 shrink-0" />
                </div>

                <span className="hidden md:inline font-mono text-[11px] text-[#E8D7C8]/80 shrink-0">
                  {row.domain}
                </span>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  aria-label={`Toggle ${row.label} (${row.domain})`}
                  onClick={() => onToggleDomain(row.domain)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                    isOn
                      ? 'bg-[#110C0C] border-white/40'
                      : 'bg-black/30 border-white/20'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                      isOn ? 'translate-x-5.5 bg-[#E8E4DC]' : 'translate-x-1 bg-[#B6ABA2]'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>

        {/* + Add apps & URL/Link bar */}
        <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            aria-label="Add more apps or website links to block"
            value={linkInput}
            onChange={(e) => {
              onLinkInputChange(e.target.value);
              if (localError) setLocalError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddClick();
              }
            }}
            placeholder={`Paste URL, link, or app domain to ${actionWord} (e.g. https://twitch.tv, spotify.com)`}
            className="flex-1 px-4 py-2 rounded-full bg-[#D7D9DC] text-[#1A1414] placeholder:text-[#5B5550] text-xs sm:text-sm"
          />
          <button
            type="button"
            onClick={handleAddClick}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#E3E1DB] hover:bg-white text-[#181211] text-xs font-semibold whitespace-nowrap shrink-0 shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add apps</span>
          </button>
        </div>
        {localError ? <p className="text-xs text-[#FFD2D2]">{localError}</p> : null}
      </div>
    </div>
  );
};

interface AdminBlockRulesProps {
  groups: Group[];
  rules: BlockRule[];
  sessions: LabSession[];
  schedules: Schedule[];
  onCreateRule: (params: { groupId: string; type: RuleType; value: string; domains?: string[]; mode: RuleMode }) => Promise<void>;
  onUpdateRule: (id: string, updates: Partial<Pick<BlockRule, 'groupId' | 'type' | 'value' | 'domains' | 'mode' | 'enabled'>>) => Promise<void>;
  onRequestDeleteRule: (rule: BlockRule) => void;
}

export const AdminBlockRulesSection: React.FC<AdminBlockRulesProps> = ({
  groups,
  rules,
  sessions,
  schedules,
  onCreateRule,
  onUpdateRule,
  onRequestDeleteRule,
}) => {
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [groupId, setGroupId] = useState('all');
  const [type, setType] = useState<RuleType>('website');
  const [value, setValue] = useState('');
  const [categoryVal, setCategoryVal] = useState<RuleCategory>('social');
  const [mode, setMode] = useState<RuleMode>('block');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [extraDomains, setExtraDomains] = useState<string[]>([]);
  const [customRows, setCustomRows] = useState<StarterAppRow[]>([]);
  const [extraAppInput, setExtraAppInput] = useState('');
  const [lockIncognito, setLockIncognito] = useState(true);
  const [error, setError] = useState('');

  const handleToggleCategoryId = (id: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleDomain = (domain: string) => {
    setExtraDomains((prev) =>
      prev.includes(domain) ? prev.filter((d) => d !== domain) : [...prev, domain].slice(0, 50)
    );
  };

  const handleAddLinks = (rawInput: string): string[] => {
    setError('');
    const parsed = parseExtraDomainsInput(rawInput);
    if (parsed.length === 0) return [];
    setCustomRows((prev) => {
      const next = [...prev];
      parsed.forEach((dom) => {
        if (!PDF_STARTER_DOMAINS.some((s) => s.domain === dom) && !next.some((r) => r.domain === dom)) {
          const pretty = dom.split('.')[0] || dom;
          next.push({
            id: `custom_${dom}`,
            label: pretty.charAt(0).toUpperCase() + pretty.slice(1),
            domain: dom,
          });
        }
      });
      return next;
    });
    setExtraDomains((prev) => [...new Set([...prev, ...parsed])].slice(0, 50));
    setExtraAppInput('');
    return parsed;
  };

  const handleRemoveExtraDomain = (domain: string) => {
    setExtraDomains((prev) => prev.filter((d) => d !== domain));
    setCustomRows((prev) => prev.filter((r) => r.domain !== domain));
  };

  const handleResetBuilder = () => {
    setEditingRuleId(null);
    setValue('');
    setSelectedCategoryIds([]);
    setExtraDomains([]);
    setCustomRows([]);
    setExtraAppInput('');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const pendingParsed = extraAppInput.trim() ? parseExtraDomainsInput(extraAppInput) : [];
    const mergedExtras = [...new Set([...extraDomains, ...pendingParsed])].slice(0, 50);

    if (editingRuleId) {
      let finalVal = type === 'category' ? categoryVal : value.trim();
      if (!finalVal && (type === 'website' || type === 'whitelist') && mergedExtras.length > 0) {
        finalVal = mergedExtras[0];
      }
      if (!finalVal) {
        setError(
          type === 'website' || type === 'whitelist'
            ? 'Enter a domain or toggle apps/links below (e.g., hotstar.com).'
            : 'Enter a URL keyword.'
        );
        return;
      }
      const domainPayload =
        type === 'website' || type === 'whitelist'
          ? [...new Set([normalizeDomain(finalVal), ...mergedExtras].filter(Boolean))].slice(0, 50)
          : type === 'category' && mergedExtras.length > 0
          ? mergedExtras
          : undefined;

      await onUpdateRule(editingRuleId, {
        groupId,
        type,
        value: finalVal,
        domains: domainPayload,
        mode,
      });
      handleResetBuilder();
      return;
    }

    const chosenPills = PDF_CATEGORY_PILLS.filter((pill) => selectedCategoryIds.includes(pill.id));
    const hasPrimaryVal = type === 'keyword' ? Boolean(value.trim()) : Boolean(value.trim());

    if (!hasPrimaryVal && mergedExtras.length === 0 && chosenPills.length === 0) {
      setError(
        type === 'keyword'
          ? 'Enter a URL keyword or select blocked apps/categories below.'
          : 'Enter a website link, toggle apps below, or choose Blocked apps & domains.'
      );
      return;
    }

    // 1. Save domain / keyword / primary rule if primary value OR domain switches are set
    if (type === 'keyword' && value.trim()) {
      await onCreateRule({
        groupId,
        type: 'keyword',
        value: value.trim(),
        mode,
      });
    } else if (type === 'category' && !chosenPills.length && mergedExtras.length === 0) {
      await onCreateRule({
        groupId,
        type: 'category',
        value: categoryVal,
        mode,
      });
    } else if (value.trim() || mergedExtras.length > 0) {
      const targetRuleType: RuleType = type === 'whitelist' ? 'whitelist' : 'website';
      const primaryDom = value.trim() ? normalizeDomain(value.trim()) : mergedExtras[0];
      const domainPayload = [...new Set([primaryDom, ...mergedExtras].filter(Boolean))].slice(0, 50);
      await onCreateRule({
        groupId,
        type: targetRuleType,
        value: primaryDom,
        domains: domainPayload,
        mode,
      });
    }

    // 2. Save any selected Blocked apps & domains pills
    for (const pill of chosenPills) {
      if (pill.category) {
        await onCreateRule({
          groupId,
          type: 'category',
          value: pill.category,
          mode,
        });
      } else if (pill.domains && pill.domains.length > 0) {
        await onCreateRule({
          groupId,
          type: 'website',
          value: pill.domains[0],
          domains: pill.domains,
          mode,
        });
      }
    }

    handleResetBuilder();
  };

  const beginEdit = (r: BlockRule) => {
    setEditingRuleId(r.id);
    setGroupId(r.groupId);
    setType(r.type);
    setMode(r.mode);
    setSelectedCategoryIds([]);
    if (r.type === 'category') setCategoryVal(r.value as RuleCategory);
    else setValue(r.value);
    const ruleDomains = Array.isArray(r.domains) ? r.domains : [];
    setExtraDomains(ruleDomains);
    setCustomRows(
      ruleDomains
        .filter((dom) => !PDF_STARTER_DOMAINS.some((s) => s.domain === dom))
        .map((dom) => ({
          id: `custom_${dom}`,
          label: (dom.split('.')[0] || dom).replace(/^./, (c) => c.toUpperCase()),
          domain: dom,
        }))
    );
    setExtraAppInput('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Schedule &amp; Block Rules</h1>
        <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4]">
          Add website links, extra apps, categories, or keywords to block/allow and assign them to any lab group.
        </p>
      </div>

      {/* Crimson Rule Builder Panel matching MindSpace Design PDF */}
      <form
        onSubmit={handleSubmit}
        className="ms-crimson-panel rounded-3xl p-6 text-[#FAF5EB] space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-display font-bold">
            {editingRuleId ? 'Edit Block / Allow Rule' : '+ Create block rule'}
          </h2>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E3E1DB] text-[#181211] text-[11px] font-semibold">
            <Lock className="w-3 h-3" /> Policy Guard
          </span>
        </div>
        {error ? <p className="text-xs text-[#FFD2D2] font-medium">{error}</p> : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="rule-type" className="block text-xs font-medium text-[#EFE4D4] mb-1">Rule Type</label>
            <select
              id="rule-type"
              value={type}
              onChange={(e) => {
                const nextType = e.target.value as RuleType;
                setType(nextType);
                if (nextType === 'whitelist') setMode('allow');
              }}
              className="w-full px-3.5 py-2 rounded-full bg-[#D7D9DC] text-[#1A1414] text-sm font-medium"
            >
              <option value="website">Website / App Link</option>
              <option value="category">Category</option>
              <option value="keyword">URL Keyword</option>
              <option value="whitelist">Study / Work Whitelist</option>
            </select>
          </div>

          <div>
            <label htmlFor="rule-val" className="block text-xs font-medium text-[#EFE4D4] mb-1">
              {type === 'website' || type === 'whitelist' ? 'Primary Link / Domain' : type === 'category' ? 'Category' : 'Keyword'}
            </label>
            {type === 'category' ? (
              <select
                id="rule-val"
                value={categoryVal}
                onChange={(e) => setCategoryVal(e.target.value as RuleCategory)}
                className="w-full px-3.5 py-2 rounded-full bg-[#D7D9DC] text-[#1A1414] text-sm font-medium"
              >
                <option value="social">Social Media</option>
                <option value="games">Games</option>
                <option value="streaming">Video &amp; Streaming</option>
                <option value="shopping">Shopping &amp; Food</option>
                <option value="cricket">Cricket &amp; Entertainment</option>
                <option value="ai_chat">AI Chat Tools</option>
              </select>
            ) : (
              <input
                id="rule-val"
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={
                  type === 'website'
                    ? 'e.g., https://hotstar.com'
                    : type === 'whitelist'
                    ? 'e.g., nptel.ac.in'
                    : 'e.g., ipl live'
                }
                className="w-full px-3.5 py-2 rounded-full bg-[#D7D9DC] text-[#1A1414] placeholder:text-[#5B5550] text-sm"
              />
            )}
          </div>

          <div>
            <label htmlFor="rule-group" className="block text-xs font-medium text-[#EFE4D4] mb-1">Assign to team / group</label>
            <select
              id="rule-group"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-full bg-[#D7D9DC] text-[#1A1414] text-sm font-medium"
            >
              <option value="all">All Groups</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rule-mode" className="block text-xs font-medium text-[#EFE4D4] mb-1">Action</label>
            <select
              id="rule-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as RuleMode)}
              className="w-full px-3.5 py-2 rounded-full bg-[#D7D9DC] text-[#1A1414] text-sm font-medium"
            >
              <option value="block">Block</option>
              <option value="allow">Allow (Exception)</option>
            </select>
          </div>
        </div>

        <PdfAdditionalAppsBuilder
          selectedCategoryIds={selectedCategoryIds}
          onToggleCategoryId={handleToggleCategoryId}
          enabledDomains={extraDomains}
          customRows={customRows}
          onToggleDomain={handleToggleDomain}
          onAddLinks={handleAddLinks}
          onRemoveCustomDomain={handleRemoveExtraDomain}
          linkInput={extraAppInput}
          onLinkInputChange={setExtraAppInput}
          showCategories={!editingRuleId}
          actionWord={mode}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-white/15">
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer text-[#EFE4D4]">
            <input
              type="checkbox"
              checked={lockIncognito}
              onChange={(e) => setLockIncognito(e.target.checked)}
              className="rounded border-white/40 text-[#181211]"
            />
            <span>Incognito &amp; browser extensions are automatically locked during this window.</span>
          </label>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleResetBuilder}
              className="px-4 py-2 text-xs font-semibold text-[#EFE4D4] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#E3E1DB] hover:bg-white text-[#181211] text-xs font-semibold transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>{editingRuleId ? 'Update Rule' : 'Save Block Rule'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Rules List */}
      <section className="ms-glass-card rounded-3xl overflow-hidden">
        {rules.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#594E45]">
            No block rules configured yet. Add a website, category, or keyword rule above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#DFD7C4] dark:bg-[#191212] border-b border-[#BFB49D] dark:border-[#3E2E2E] text-[#594E45] dark:text-[#BEB29D]">
                <tr>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Assigned Group</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C6BBA4] dark:divide-[#3E2E2E]">
                {rules.map((r) => {
                  const grpName = r.groupId === 'all' ? 'All Groups' : groups.find((g) => g.id === r.groupId)?.name ?? r.groupId;
                  const lock = getStrictLockStatusForGroup(r.groupId, sessions, schedules);
                  const displayVal = r.type === 'category' ? CATEGORY_LABELS[r.value as RuleCategory] ?? r.value : r.value;
                  return (
                    <tr key={r.id} className="hover:bg-[#E7E1D3]/60 dark:hover:bg-[#2C2121]/50">
                      <td className="px-4 py-3">
                        <span className="font-mono font-semibold">{displayVal}</span>
                        {Array.isArray(r.domains) && r.domains.length > 0 ? (
                          <p className="font-mono text-[11px] font-normal text-[#594E45] dark:text-[#BEB29D] mt-0.5">
                            {r.domains.slice(0, 4).join(', ')}
                            {r.domains.length > 4 ? ` +${r.domains.length - 4}` : ''}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 capitalize text-[#4D433B] dark:text-[#C7BBA4]">{r.type}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-semibold ${
                            r.mode === 'block'
                              ? 'bg-[#6F0B0E]/12 text-[#6F0B0E] dark:bg-[#6F0B0E]/40 dark:text-[#F6B5B5]'
                              : 'bg-emerald-700/15 text-emerald-800 dark:text-emerald-400'
                          }`}
                        >
                          {r.mode === 'block' ? 'Block' : 'Allow'}
                        </span>
                      </td>
                      <td className="px-4 py-3">{grpName}</td>
                      <td className="px-4 py-3">
                        {lock.locked ? (
                          <span className="inline-flex items-center gap-1 text-[#6F0B0E] dark:text-[#F49F9F] font-semibold">
                            <Lock className="w-3 h-3" /> Locked
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onUpdateRule(r.id, { enabled: !r.enabled })}
                            className={`font-semibold ${
                              r.enabled ? 'text-emerald-800 dark:text-emerald-400' : 'text-[#73675A]'
                            }`}
                          >
                            {r.enabled ? 'Enabled' : 'Paused'}
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={lock.locked}
                            aria-label={`Edit rule ${r.value}`}
                            onClick={() => beginEdit(r)}
                            className="p-1.5 rounded-full text-[#594E45] hover:text-[#1A1312] dark:hover:text-white disabled:opacity-40"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={lock.locked}
                            aria-label={`Delete rule ${r.value}`}
                            onClick={() => onRequestDeleteRule(r)}
                            className="p-1.5 rounded-full text-[#594E45] hover:text-[#6F0B0E] disabled:opacity-40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

interface AdminSchedulesProps {
  groups: Group[];
  schedules: Schedule[];
  sessions: LabSession[];
  onCreateSchedule: (params: {
    groupId: string;
    name: string;
    days: number[];
    startTime: string;
    endTime: string;
    strictLock: boolean;
  }) => Promise<void>;
  onCreateRule: (params: { groupId: string; type: RuleType; value: string; domains?: string[]; mode: RuleMode }) => Promise<void>;
  onToggleSchedule: (id: string) => Promise<void>;
  onRequestDeleteSchedule: (sch: Schedule) => void;
}

const PDF_DAY_COLORS: Record<number, string> = {
  1: 'bg-[#6366F1] text-white',
  2: 'bg-[#38BDF8] text-[#0B1726]',
  3: 'bg-[#3B82F6] text-white',
  4: 'bg-[#22D3EE] text-[#0B1726]',
  5: 'bg-[#A855F7] text-white',
  6: 'bg-[#F8FAFC] text-[#1A1414]',
  0: 'bg-[#F8FAFC] text-[#1A1414]',
};

export const AdminSchedulesSection: React.FC<AdminSchedulesProps> = ({
  groups,
  schedules,
  sessions,
  onCreateSchedule,
  onCreateRule,
  onToggleSchedule,
  onRequestDeleteSchedule,
}) => {
  const [name, setName] = useState('');
  const [groupId, setGroupId] = useState(groups[0]?.id ?? 'all');
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [strictLock, setStrictLock] = useState(true);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [enabledDomains, setEnabledDomains] = useState<string[]>([]);
  const [customRows, setCustomRows] = useState<StarterAppRow[]>([]);
  const [linkInput, setLinkInput] = useState('');
  const [lockIncognito, setLockIncognito] = useState(true);
  const [error, setError] = useState('');

  const toggleDay = (d: number) => {
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort((a, b) => a - b)));
  };

  const handleToggleCategoryId = (id: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleDomain = (domain: string) => {
    setEnabledDomains((prev) =>
      prev.includes(domain) ? prev.filter((d) => d !== domain) : [...prev, domain].slice(0, 50)
    );
  };

  const handleAddLinks = (rawInput: string): string[] => {
    setError('');
    const parsed = parseExtraDomainsInput(rawInput);
    if (parsed.length === 0) return [];
    setCustomRows((prev) => {
      const next = [...prev];
      parsed.forEach((dom) => {
        if (!PDF_STARTER_DOMAINS.some((s) => s.domain === dom) && !next.some((r) => r.domain === dom)) {
          const pretty = dom.split('.')[0] || dom;
          next.push({
            id: `sch_custom_${dom}`,
            label: pretty.charAt(0).toUpperCase() + pretty.slice(1),
            domain: dom,
          });
        }
      });
      return next;
    });
    setEnabledDomains((prev) => [...new Set([...prev, ...parsed])].slice(0, 50));
    setLinkInput('');
    return parsed;
  };

  const handleRemoveCustomDomain = (domain: string) => {
    setEnabledDomains((prev) => prev.filter((d) => d !== domain));
    setCustomRows((prev) => prev.filter((r) => r.domain !== domain));
  };

  const handleResetForm = () => {
    setName('');
    setSelectedCategoryIds([]);
    setEnabledDomains([]);
    setCustomRows([]);
    setLinkInput('');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Schedule / Project name must be at least 2 characters.');
      return;
    }
    if (days.length === 0) {
      setError('Select at least one active day.');
      return;
    }
    if (endTime <= startTime) {
      setError('End time must be after start time.');
      return;
    }

    const pendingParsed = linkInput.trim() ? parseExtraDomainsInput(linkInput) : [];
    const mergedDomains = [...new Set([...enabledDomains, ...pendingParsed])].slice(0, 50);

    await onCreateSchedule({ groupId, name, days, startTime, endTime, strictLock });

    // Also create block rules for any toggled Blocked apps & domains or Additional blocked domains
    if (mergedDomains.length > 0) {
      await onCreateRule({
        groupId,
        type: 'website',
        value: mergedDomains[0],
        domains: mergedDomains,
        mode: 'block',
      });
    }

    const chosenPills = PDF_CATEGORY_PILLS.filter((pill) => selectedCategoryIds.includes(pill.id));
    for (const pill of chosenPills) {
      if (pill.category) {
        await onCreateRule({
          groupId,
          type: 'category',
          value: pill.category,
          mode: 'block',
        });
      } else if (pill.domains && pill.domains.length > 0) {
        await onCreateRule({
          groupId,
          type: 'website',
          value: pill.domains[0],
          domains: pill.domains,
          mode: 'block',
        });
      }
    }

    handleResetForm();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Schedule &amp; Block rules</h1>
        <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4]">
          Pick active days, IST (Asia/Kolkata) time windows, and blocked apps or links for each workspace lab group.
        </p>
      </div>

      {/* Crimson Schedule & Block Rules Card matching MindSpace PDF */}
      <form
        onSubmit={handleSubmit}
        className="ms-crimson-panel rounded-3xl p-6 text-[#FAF5EB] space-y-5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CalendarClock className="w-4 h-4 text-[#F4D9C7]" />
            <span>Create block schedule</span>
          </div>
          <button
            type="button"
            aria-pressed={strictLock}
            onClick={() => setStrictLock((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors ${
              strictLock
                ? 'bg-[#E3E1DB] text-[#181211]'
                : 'bg-white/15 text-[#FAF5EB] hover:bg-white/25'
            }`}
          >
            <Lock className="w-3 h-3" /> {strictLock ? 'Strict Lock' : 'Strict Lock: OFF'}
          </button>
        </div>
        {error ? <p className="text-xs text-[#FFD2D2]">{error}</p> : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="sch-name" className="block text-xs font-medium text-[#EFE4D4] mb-1">Project / Schedule Name</label>
            <input
              id="sch-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Morning Lab Practical"
              className="w-full px-3.5 py-2 rounded-full bg-[#D7D9DC] text-[#1A1414] placeholder:text-[#5B5550] text-sm"
            />
          </div>
          <div>
            <label htmlFor="sch-group" className="block text-xs font-medium text-[#EFE4D4] mb-1">Assign to team</label>
            <select
              id="sch-group"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-full bg-[#D7D9DC] text-[#1A1414] text-sm font-medium"
            >
              <option value="all">All Groups</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sch-start" className="block text-xs font-medium text-[#EFE4D4] mb-1">Start Time (IST)</label>
            <input
              id="sch-start"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3.5 py-2 rounded-full bg-[#D7D9DC] text-[#1A1414] font-mono text-sm"
            />
          </div>
          <div>
            <label htmlFor="sch-end" className="block text-xs font-medium text-[#EFE4D4] mb-1">End Time (IST)</label>
            <input
              id="sch-end"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-3.5 py-2 rounded-full bg-[#D7D9DC] text-[#1A1414] font-mono text-sm"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#EFE4D4]">
            <span className="font-semibold">Blocking window</span>
            <span className="font-mono text-[11px] text-[#E8D7C8]">
              {formatDaysSummary(days)} · {startTime} – {endTime} IST
            </span>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Select days of week">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => {
              const active = days.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleDay(d)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    active
                      ? `${PDF_DAY_COLORS[d]} shadow-xs scale-105`
                      : 'bg-white/15 text-[#E8D7C8] hover:bg-white/25'
                  }`}
                >
                  {DAY_SHORT_LABELS[d]}
                </button>
              );
            })}
          </div>
        </div>

        <PdfAdditionalAppsBuilder
          selectedCategoryIds={selectedCategoryIds}
          onToggleCategoryId={handleToggleCategoryId}
          enabledDomains={enabledDomains}
          customRows={customRows}
          onToggleDomain={handleToggleDomain}
          onAddLinks={handleAddLinks}
          onRemoveCustomDomain={handleRemoveCustomDomain}
          linkInput={linkInput}
          onLinkInputChange={setLinkInput}
          showCategories
          actionWord="block"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-white/15">
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer text-[#EFE4D4]">
            <input
              type="checkbox"
              checked={lockIncognito}
              onChange={(e) => setLockIncognito(e.target.checked)}
              className="rounded border-white/40 text-[#181211]"
            />
            <span>Incognito &amp; browser extensions are automatically locked during this window.</span>
          </label>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleResetForm}
              className="px-4 py-2 text-xs font-semibold text-[#EFE4D4] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[#E3E1DB] hover:bg-white text-[#181211] text-xs font-semibold transition-colors"
            >
              Save &amp; schedule
            </button>
          </div>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {schedules.length === 0 ? (
          <div className="md:col-span-2 rounded-3xl border border-dashed border-[#9E937C] dark:border-[#493736] p-8 text-center text-sm text-[#594E45]">
            No focus schedules created yet.
          </div>
        ) : (
          schedules.map((sch) => {
            const grpName = sch.groupId === 'all' ? 'All Groups' : groups.find((g) => g.id === sch.groupId)?.name ?? sch.groupId;
            const lock = getStrictLockStatusForGroup(sch.groupId, sessions, [sch]);
            return (
              <article
                key={sch.id}
                className="ms-glass-card rounded-3xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-display font-bold">{sch.name}</h3>
                    {sch.strictLock ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#6F0B0E] text-[#FAF5EB] font-mono text-[11px] font-semibold">
                        <Lock className="w-3 h-3" /> STRICT LOCK
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-[#594E45] dark:text-[#BEB29D] mt-1">
                    {grpName} · {formatDaysSummary(sch.days)}
                  </p>
                  <p className="font-mono text-sm font-semibold tabular-nums mt-2">
                    {sch.startTime} – {sch.endTime} IST
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#BFB49D] dark:border-[#3E2E2E]">
                  <button
                    type="button"
                    disabled={lock.locked && sch.enabled}
                    onClick={() => onToggleSchedule(sch.id)}
                    className={`text-xs font-semibold ${
                      sch.enabled ? 'text-emerald-800 dark:text-emerald-400' : 'text-[#73675A]'
                    }`}
                  >
                    {sch.enabled ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    disabled={lock.locked}
                    aria-label={`Delete schedule ${sch.name}`}
                    onClick={() => onRequestDeleteSchedule(sch)}
                    className="p-1.5 rounded-full text-[#594E45] hover:text-[#6F0B0E] disabled:opacity-40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};

interface AdminLabSessionProps {
  groups: Group[];
  sessions: LabSession[];
  onStartSession: (params: { groupId: string; title: string; durationMinutes: number; strictLock: boolean }) => Promise<void>;
  onEndSession: (sessionId: string) => Promise<void>;
}

export const AdminLabSessionSection: React.FC<AdminLabSessionProps> = ({
  groups,
  sessions,
  onStartSession,
  onEndSession,
}) => {
  const [groupId, setGroupId] = useState(groups[0]?.id ?? 'all');
  const [title, setTitle] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [strictLock, setStrictLock] = useState(true);
  const [error, setError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 2) {
      setError('Session title is required.');
      return;
    }
    await onStartSession({ groupId, title, durationMinutes, strictLock });
    setTitle('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Lab Sessions & Strict Lock</h1>
        <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4]">
          Launch an immediate timed focus session for a lab group. When Strict Lock is ON, rules and the session cannot be edited or ended until the countdown expires.
        </p>
      </div>

      <form
        onSubmit={handleStart}
        className="ms-crimson-panel rounded-3xl p-6 text-[#FAF5EB] space-y-4"
      >
        <h2 className="text-base font-display font-bold">Start New Lab Session</h2>
        {error ? <p className="text-xs text-[#FFD2D2]">{error}</p> : null}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="sess-title" className="block text-xs font-medium text-[#EFE4D4] mb-1">Session Title</label>
            <input
              id="sess-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Data Structures Lab – Morning"
              className="w-full px-3.5 py-2 rounded-full bg-[#D7D9DC] text-[#1A1414] placeholder:text-[#5B5550] text-sm"
            />
          </div>
          <div>
            <label htmlFor="sess-group" className="block text-xs font-medium text-[#EFE4D4] mb-1">Group / Lab</label>
            <select
              id="sess-group"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-full bg-[#D7D9DC] text-[#1A1414] text-sm font-medium"
            >
              <option value="all">All Groups</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sess-dur" className="block text-xs font-medium text-[#EFE4D4] mb-1">Custom Duration (minutes)</label>
            <input
              id="sess-dur"
              type="number"
              min={1}
              max={480}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Math.max(1, Math.min(480, Number(e.target.value) || 25)))}
              className="w-full px-3.5 py-2 rounded-full bg-[#D7D9DC] text-[#1A1414] font-mono text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#E8D7C8]">Quick durations:</span>
          {[15, 30, 45, 60, 90, 120].map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => setDurationMinutes(mins)}
              className={`px-3 py-1 rounded-full font-mono text-xs font-semibold transition-colors ${
                durationMinutes === mins
                  ? 'bg-[#E3E1DB] text-[#181211]'
                  : 'bg-white/15 hover:bg-white/25 text-[#FAF5EB]'
              }`}
            >
              {mins}m
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer text-[#EFE4D4]">
            <input
              type="checkbox"
              checked={strictLock}
              onChange={(e) => setStrictLock(e.target.checked)}
              className="rounded border-white/40 text-[#181211]"
            />
            <span>Strict Lock (locks rules & prevents early cancellation)</span>
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#E3E1DB] hover:bg-white text-[#181211] text-xs font-semibold transition-colors"
          >
            <Play className="w-4 h-4" />
            <span>Start session</span>
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {sessions.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#9E937C] dark:border-[#493736] p-8 text-center text-sm text-[#594E45]">
            No lab sessions recorded yet.
          </div>
        ) : (
          sessions.map((sess) => {
            const active = isSessionActiveAt(sess, nowMs);
            const remainingSec = Math.max(0, Math.floor((Date.parse(sess.endsAt) - nowMs) / 1000));
            const mm = String(Math.floor(remainingSec / 60)).padStart(2, '0');
            const ss = String(remainingSec % 60).padStart(2, '0');
            const grpName = sess.groupId === 'all' ? 'All Groups' : groups.find((g) => g.id === sess.groupId)?.name ?? sess.groupId;
            const endBlockedByLock = active && sess.strictLock;

            return (
              <div
                key={sess.id}
                className="ms-glass-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-display font-bold">{sess.title}</h3>
                    {sess.strictLock ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#6F0B0E] text-[#FAF5EB] font-mono text-[11px] font-semibold">
                        <Lock className="w-3 h-3" /> STRICT LOCK
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-[#594E45] dark:text-[#BEB29D] mt-1">
                    {grpName} · {sess.durationMinutes} min · Started {formatTimeIST(sess.startedAt)} ·{' '}
                    {active ? (remainingSec > 0 ? `Remaining: ${mm}:${ss}` : 'Live (Seeded Active)') : 'Ended'}
                  </p>
                </div>

                {sess.status === 'active' ? (
                  <button
                    type="button"
                    disabled={endBlockedByLock}
                    onClick={() => onEndSession(sess.id)}
                    className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold transition-colors ${
                      endBlockedByLock
                        ? 'bg-[#D6CEBA] dark:bg-[#2F2323] text-[#594E45] dark:text-[#9E917C] cursor-not-allowed'
                        : 'bg-[#6F0B0E] hover:bg-[#57080A] text-[#FAF5EB]'
                    }`}
                  >
                    {endBlockedByLock ? <Lock className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                    <span>
                      {endBlockedByLock
                        ? remainingSec > 0
                          ? `Locked (${mm}:${ss})`
                          : 'Strict Locked'
                        : 'End session'}
                    </span>
                  </button>
                ) : (
                  <span className="text-xs font-mono text-[#594E45] dark:text-[#BEB29D]">Completed</span>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

interface AdminWhitelistProps {
  organization: Organization;
  onToggleWhitelistMode: (enabled: boolean) => Promise<void>;
  onUpdateAllowedDomains: (domains: string[]) => Promise<void>;
}

export const AdminWhitelistSection: React.FC<AdminWhitelistProps> = ({
  organization,
  onToggleWhitelistMode,
  onUpdateAllowedDomains,
}) => {
  const [domainInput, setDomainInput] = useState('');
  const [error, setError] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const norm = normalizeDomain(domainInput);
    if (!norm || !norm.includes('.')) {
      setError('Enter a valid domain such as nptel.ac.in.');
      return;
    }
    if (organization.allowedDomains.includes(norm)) {
      setError('Domain is already on the approved list.');
      return;
    }
    await onUpdateAllowedDomains([...organization.allowedDomains, norm]);
    setDomainInput('');
  };

  const handleRemove = async (domain: string) => {
    await onUpdateAllowedDomains(organization.allowedDomains.filter((d) => d !== domain));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Whitelist Mode</h1>
        <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4]">
          When enabled, students and employees can ONLY open websites listed below; all other web navigation is blocked.
        </p>
      </div>

      <section className="ms-crimson-panel rounded-3xl p-6 text-[#FAF5EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-[#E3E1DB] text-[#6F0B0E] flex items-center justify-center shrink-0">
            <GlobeLock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-display font-bold">Whitelist-Only Enforcement</h2>
            <p className="text-xs text-[#E8D7C8] mt-1">
              {organization.whitelistMode
                ? 'Active: Only approved sites work across connected browsers.'
                : 'Off: Standard block rules and categories apply.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={organization.whitelistMode}
          onClick={() => onToggleWhitelistMode(!organization.whitelistMode)}
          className={`px-6 py-2.5 rounded-full text-xs font-semibold transition-colors ${
            organization.whitelistMode
              ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
              : 'bg-[#E3E1DB] hover:bg-white text-[#181211]'
          }`}
        >
          {organization.whitelistMode ? 'Whitelist Mode: ON' : 'Whitelist Mode: OFF'}
        </button>
      </section>

      <section className="ms-glass-card rounded-3xl p-6 space-y-4">
        <h2 className="text-sm font-semibold">Approved Domains ({organization.allowedDomains.length} / 50)</h2>
        {error ? <p className="text-xs text-[#6F0B0E] dark:text-[#F49F9F]">{error}</p> : null}

        <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            aria-label="Add allowed domain"
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            placeholder="e.g., swayam.gov.in"
            className="flex-1 px-4 py-2 rounded-full border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-6 py-2 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] text-[#FAF5EB] text-xs font-semibold"
          >
            <ShieldBan className="w-4 h-4" />
            <span>Add Allowed Site</span>
          </button>
        </form>

        <div className="divide-y divide-[#C6BBA4] dark:divide-[#3E2E2E]">
          {organization.allowedDomains.length === 0 ? (
            <p className="text-sm text-[#594E45] py-4">No approved domains added yet.</p>
          ) : (
            organization.allowedDomains.map((domain) => (
              <div key={domain} className="py-2.5 flex items-center justify-between gap-3">
                <span className="font-mono text-sm">{domain}</span>
                <button
                  type="button"
                  aria-label={`Remove ${domain}`}
                  onClick={() => handleRemove(domain)}
                  className="text-xs font-semibold text-[#6F0B0E] dark:text-[#F49F9F] hover:underline"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
