import { FormEvent, useState } from 'react';
import { Globe, Plus, Search, ShieldCheck, ShieldOff, Trash2 } from 'lucide-react';
import { BlockedDomainItem, BlockRule } from '../types/mindspace';
import { BLOCK_CATEGORIES } from '../data/seedData';
import { checkUrlBlocked, normalizeDomainInput } from '../utils/mindspaceLogic';

interface BlockedAppsViewProps {
  rules: BlockRule[];
  globalDomains: BlockedDomainItem[];
  onToggleGlobalDomain: (id: string) => void;
  onAddGlobalDomain: (name: string, domain: string) => void;
  onDeleteGlobalDomain: (id: string) => void;
}

export function BlockedAppsView({
  rules,
  globalDomains,
  onToggleGlobalDomain,
  onAddGlobalDomain,
  onDeleteGlobalDomain,
}: BlockedAppsViewProps) {
  const [newInput, setNewInput] = useState('');
  const [addError, setAddError] = useState('');
  const [testQuery, setTestQuery] = useState('');
  const [filterCat, setFilterCat] = useState<string>('all');

  const checkResult = testQuery.trim()
    ? checkUrlBlocked(testQuery, rules, globalDomains)
    : null;

  const filteredDomains =
    filterCat === 'all'
      ? globalDomains
      : globalDomains.filter((d) => d.category === filterCat);

  const enabledCount = globalDomains.filter((d) => d.enabled).length;

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const parsed = normalizeDomainInput(newInput);
    if (!parsed) {
      setAddError('Enter an app or website domain such as tiktok.com or Discord.');
      return;
    }
    const exists = globalDomains.some(
      (d) =>
        d.domain.toLowerCase() === parsed.domain.toLowerCase() ||
        d.name.toLowerCase() === parsed.name.toLowerCase()
    );
    if (exists) {
      setAddError(`${parsed.name} is already on your global block list.`);
      return;
    }
    onAddGlobalDomain(parsed.name, parsed.domain);
    setNewInput('');
    setAddError('');
  };

  return (
    <div className="max-w-[1140px] mx-auto px-3.5 sm:px-8 py-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
        <div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#111317] tracking-tight">
            Blocked apps &amp; domains
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#36332D] max-w-2xl">
            Manage always-blocked websites, mobile distractions, and verify how active focus rules filter any URL.
          </p>
        </div>
        <div className="text-sm font-medium text-[#36332D] font-mono tabular-nums">
          {enabledCount} / {globalDomains.length} active blocks
        </div>
      </div>

      {/* Live URL / App Block Tester */}
      <section
        aria-labelledby="url-tester-heading"
        className="glass-crimson rounded-2xl sm:rounded-3xl text-white p-5 sm:p-8 mb-7"
      >
        <h2 id="url-tester-heading" className="font-display text-2xl font-bold text-white mb-2">
          Live distraction checker
        </h2>
        <p className="text-xs sm:text-sm text-white/80 mb-4">
          Test any website URL or app name against your global block list and scheduled focus rules.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <label htmlFor="block-checker-input" className="sr-only">
              Enter website or app to check
            </label>
            <input
              id="block-checker-input"
              type="text"
              value={testQuery}
              onChange={(e) => setTestQuery(e.target.value)}
              placeholder="Try instagram.com, youtube.com, reddit.com, or wikipedia.org"
              className="glass-frost-control w-full h-12 pl-10 pr-4 rounded-xl text-[#111317] placeholder:text-[#55606E] text-sm font-medium focus:bg-white focus:outline-2 focus:outline-white transition-colors"
            />
          </div>
          {testQuery && (
            <button
              type="button"
              onClick={() => setTestQuery('')}
              className="px-5 h-12 rounded-xl bg-white/12 backdrop-blur-sm hover:bg-white/20 text-white text-sm font-semibold border border-white/20 transition-colors"
            >
              Clear
            </button>
          )}
        </div>

        {checkResult && (
          <div
            role="status"
            data-testid="url-check-result"
            className={`mt-4 px-4 py-3.5 rounded-xl flex items-start gap-3 ${
              checkResult.blocked
                ? 'bg-black/25 backdrop-blur-md border border-white/20 text-white'
                : 'bg-[#E6EFE8]/95 text-[#153B20]'
            }`}
          >
            {checkResult.blocked ? (
              <ShieldOff className="w-5 h-5 text-[#FFB4B4] shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-[#1B5E2E] shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="text-sm">
              <p className="font-bold">
                {checkResult.blocked
                  ? `Blocked: ${checkResult.normalizedQuery}`
                  : `Allowed: ${checkResult.normalizedQuery}`}
              </p>
              <p className={`text-xs mt-0.5 ${checkResult.blocked ? 'text-white/80' : 'text-[#245934]'}`}>
                {checkResult.blocked
                  ? `Matched by ${checkResult.matchedBy.join(' · ')}`
                  : 'Not blocked by any active schedule rule or global block entry.'}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Main List & Add Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        <section
          aria-labelledby="global-list-heading"
          className="lg:col-span-8 glass-sand rounded-2xl sm:rounded-3xl p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h2 id="global-list-heading" className="font-display text-2xl font-bold text-[#111317]">
              Global block list
            </h2>

            <div className="flex flex-wrap items-center gap-1 bg-black/[0.06] border border-white/55 p-1 rounded-xl" role="group" aria-label="Filter blocked apps by category">
              <button
                type="button"
                onClick={() => setFilterCat('all')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 ${
                  filterCat === 'all' ? 'bg-[#750D12] text-white shadow-xs' : 'text-[#2D2A24] hover:text-[#111317]'
                }`}
              >
                All
              </button>
              {BLOCK_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFilterCat(c.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 ${
                    filterCat === c.id ? 'bg-[#750D12] text-white shadow-xs' : 'text-[#2D2A24] hover:text-[#111317]'
                  }`}
                >
                  {c.label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          {filteredDomains.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#524E45]">
              No apps or domains in this category yet.
            </p>
          ) : (
            <ul className="divide-y divide-black/10">
              {filteredDomains.map((item) => (
                <li
                  key={item.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#111317] truncate">{item.name}</p>
                    <p className="text-xs font-mono text-[#524E45] truncate">
                      {item.domain} · {item.enabled ? 'Blocked' : 'Allowed'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.enabled}
                      aria-label={`Toggle global block for ${item.name}`}
                      onClick={() => onToggleGlobalDomain(item.id)}
                      className={`relative inline-flex items-center w-11 h-6 rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#750D12] ${
                        item.enabled ? 'bg-[#750D12]' : 'bg-[#B9B19F]'
                      }`}
                    >
                      <span
                        className={`inline-block w-4 h-4 rounded-full bg-white transition-transform duration-200 ${
                          item.enabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteGlobalDomain(item.id)}
                      aria-label={`Remove ${item.name} from block list`}
                      className="p-2.5 rounded-xl text-[#524E45] hover:text-[#750D12] hover:bg-black/5 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Right Column: Add Custom Domain & Category Guide */}
        <div className="lg:col-span-4 space-y-6">
          <section
            aria-labelledby="add-custom-domain-heading"
            className="glass-sand rounded-2xl sm:rounded-3xl p-5 sm:p-6"
          >
            <h2 id="add-custom-domain-heading" className="font-display text-xl font-bold text-[#111317] mb-2">
              Add app or website
            </h2>
            <p className="text-xs text-[#4A463E] mb-4">
              Add distracting websites, messaging apps, or gaming portals to enforce during focus sessions.
            </p>
            <form onSubmit={handleAdd} noValidate className="space-y-3">
              <div>
                <label htmlFor="global-domain-input" className="sr-only">
                  App or domain name
                </label>
                <input
                  id="global-domain-input"
                  type="text"
                  value={newInput}
                  onChange={(e) => {
                    setNewInput(e.target.value);
                    setAddError('');
                  }}
                  placeholder="e.g., x.com, twitch.tv, TikTok"
                  className="w-full h-11 px-3.5 rounded-xl bg-white/80 backdrop-blur-sm border border-white/80 text-[#111317] text-sm placeholder:text-[#6B655B] focus:bg-white focus:outline-2 focus:outline-[#750D12] transition-colors"
                />
                {addError && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#750D12]">
                    {addError}
                  </p>
                )}
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-[#750D12] hover:bg-[#5A080C] text-white text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-sm"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add to block list</span>
              </button>
            </form>
          </section>

          <section
            aria-labelledby="category-presets-heading"
            className="glass-sand rounded-2xl sm:rounded-3xl p-5 sm:p-6"
          >
            <div className="flex items-center gap-2 mb-3">
              <Globe className="w-4 h-4 text-[#750D12]" aria-hidden="true" />
              <h2 id="category-presets-heading" className="font-display text-lg font-bold text-[#111317]">
                Category coverage
              </h2>
            </div>
            <ul className="space-y-3 text-xs">
              {BLOCK_CATEGORIES.map((cat) => (
                <li key={cat.id} className="border-b border-black/10 pb-2.5 last:border-b-0 last:pb-0">
                  <p className="font-bold text-[#111317]">{cat.label}</p>
                  <p className="font-mono text-[11px] text-[#524E45] mt-0.5">
                    {cat.examples.join(', ')}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
