import React from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Moon, ShieldCheck, Sun } from 'lucide-react';
import type { AppRoute } from '../types/platform';

interface PrivacyPageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigate: (route: AppRoute) => void;
}

export const PrivacyPage: React.FC<PrivacyPageProps> = ({ theme, onToggleTheme, onNavigate }) => {
  return (
    <div className="min-h-screen ms-parchment-bg text-[#1A1312] dark:text-[#F2EAD9]">
      <header className="border-b border-[#AFA58F] dark:border-[#3A2C2B] bg-[#C8C3B6]/92 dark:bg-[#1E1717]/92 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#2A201D] dark:text-[#E7DEC9] hover:text-[#6F0B0E] dark:hover:text-[#F09E9E]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to MindSpace</span>
          </button>
          <button
            type="button"
            aria-label="Toggle light or dark theme"
            onClick={onToggleTheme}
            className="w-9 h-9 rounded-full border border-[#9E947E] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#2A2020] flex items-center justify-center text-[#1A1312] dark:text-[#F2EAD9]"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-center gap-2.5 text-[#6F0B0E] dark:text-[#F09E9E] mb-3">
          <ShieldCheck className="w-5 h-5" />
          <span className="text-xs font-semibold uppercase tracking-wide">Privacy & Transparency</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-[#15100F] dark:text-[#F7F1E5]">
          What MindSpace monitors — and what it never collects
        </h1>
        <p className="mt-4 text-base text-[#493E36] dark:text-[#C7BBA4] leading-relaxed">
          MindSpace is designed for transparent classroom labs and focused office teams. Monitoring operates strictly around distraction rules and scheduled focus sessions configured by your organization administrator.
        </p>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="ms-glass-card rounded-3xl p-6">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-400 mb-4">
              <Eye className="w-5 h-5" />
              <h2 className="text-lg font-semibold text-[#1A1312] dark:text-[#F2EAD9]">What IS monitored</h2>
            </div>
            <ul className="space-y-3 text-sm text-[#4D433B] dark:text-[#C7BBA4] leading-relaxed">
              <li>• <strong className="text-[#1A1312] dark:text-white">Blocked navigation attempts:</strong> Only when a URL matches an active organization rule or whitelist denial, the domain, matched rule label, and timestamp are logged to <code className="font-mono text-xs">blockLogs</code>.</li>
              <li>• <strong className="text-[#1A1312] dark:text-white">Focus timer completions:</strong> Pomodoro session durations and streaks you submit are saved to <code className="font-mono text-xs">focusLogs</code> for personal and team reports.</li>
              <li>• <strong className="text-[#1A1312] dark:text-white">Unblock requests:</strong> Domains and written reasons you voluntarily send to your admin.</li>
              <li>• <strong className="text-[#1A1312] dark:text-white">Active session presence:</strong> Online workstation status during scheduled lab hours.</li>
            </ul>
          </section>

          <section className="ms-glass-card rounded-3xl p-6">
            <div className="flex items-center gap-2 text-[#6F0B0E] dark:text-[#F09E9E] mb-4">
              <EyeOff className="w-5 h-5" />
              <h2 className="text-lg font-semibold text-[#1A1312] dark:text-[#F2EAD9]">What is NEVER collected</h2>
            </div>
            <ul className="space-y-3 text-sm text-[#4D433B] dark:text-[#C7BBA4] leading-relaxed">
              <li>• <strong className="text-[#1A1312] dark:text-white">No keystroke or form logging:</strong> MindSpace never captures typed messages, passwords, documents, or search queries.</li>
              <li>• <strong className="text-[#1A1312] dark:text-white">No screen recording or webcam/audio capture:</strong> Browser extensions inspect only top-level navigation rules via Chrome <code className="font-mono text-xs">declarativeNetRequest</code>.</li>
              <li>• <strong className="text-[#1A1312] dark:text-white">No allowed-site browsing history:</strong> Allowed websites you visit during focus or outside scheduled windows are never logged.</li>
              <li>• <strong className="text-[#1A1312] dark:text-white">Strict tenant isolation:</strong> Firestore security rules ensure data stays exclusively inside your organization’s tenant boundary.</li>
            </ul>
          </section>
        </div>

        <div className="mt-8 ms-crimson-panel rounded-3xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[#FAF5EB]">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#F4D9C7] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold">Role-based security & audit accountability</h3>
              <p className="text-xs text-[#E8D7C8] mt-1">
                Every administrator rule edit, session start, and unblock decision is recorded in an immutable audit log visible inside your organization.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('user-auth')}
            className="px-5 py-2.5 rounded-full bg-[#E5E3DD] hover:bg-white text-[#1A1312] text-xs font-semibold shrink-0 transition-colors"
          >
            Student / Employee Login
          </button>
        </div>
      </main>
    </div>
  );
};
