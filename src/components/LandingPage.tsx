import React from 'react';
import {
  ArrowRight,
  BarChart3,
  Chrome,
  Clock,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react';
import type { AppRoute, UserRole } from '../types/platform';

interface LandingPageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigate: (route: AppRoute) => void;
  onEnterDemo: (role: UserRole) => void;
  activeUser?: { name: string; role: UserRole } | null;
}

const PRODUCTIVITY_BARS = [
  { day: 'Monday', hours: 5 },
  { day: 'Tuesday', hours: 6 },
  { day: 'Wednesday', hours: 2 },
  { day: 'Thursday', hours: 7 },
  { day: 'Friday', hours: 5 },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  theme,
  onToggleTheme,
  onNavigate,
  onEnterDemo,
  activeUser,
}) => {
  return (
    <div className="min-h-screen flex flex-col ms-parchment-bg text-[#1A1312] dark:text-[#F2EAD9]">
      {/* Top Stone Header */}
      <header className="sticky top-0 z-30 border-b border-[#AFA58F] dark:border-[#3A2C2B] bg-[#C8C3B6]/92 dark:bg-[#1E1717]/92 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-lg font-bold tracking-tight text-[#1A1312] dark:text-[#F4EDE0] whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <span className="w-7 h-7 rounded-lg bg-[#6F0B0E] text-[#FAF5EB] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span className="font-display text-xl">MindSpace</span>
          </button>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-[#2E2623] dark:text-[#D5C9B4]">
            <a href="#how-it-works" className="hover:text-[#6F0B0E] dark:hover:text-[#F4A6A6] transition-colors whitespace-nowrap shrink-0">
              How it works
            </a>
            <a href="#features" className="hover:text-[#6F0B0E] dark:hover:text-[#F4A6A6] transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#extension" className="hover:text-[#6F0B0E] dark:hover:text-[#F4A6A6] transition-colors whitespace-nowrap shrink-0">
              Extension
            </a>
            <button
              type="button"
              onClick={() => onNavigate('privacy')}
              className="hover:text-[#6F0B0E] dark:hover:text-[#F4A6A6] transition-colors whitespace-nowrap shrink-0"
            >
              Privacy
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              aria-label="Toggle light or dark theme"
              onClick={onToggleTheme}
              className="w-9 h-9 rounded-full border border-[#9E947E] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#2A2020] text-[#1A1312] dark:text-[#F2EAD9] hover:bg-[#DFD9CA] dark:hover:bg-[#362828] flex items-center justify-center transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() =>
                activeUser
                  ? onNavigate(activeUser.role === 'admin' ? 'admin-dashboard' : 'user-dashboard')
                  : onNavigate('admin-auth')
              }
              className="px-4 py-2 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] text-[#FAF5EB] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 shadow-sm"
            >
              {activeUser
                ? activeUser.role === 'admin'
                  ? 'Return to Admin Portal'
                  : 'Return to Student Portal'
                : 'Admin Login'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Clean Editorial Hero Section */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 pt-16 pb-14 sm:pt-24 sm:pb-20 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6F0B0E] dark:text-[#E59D9D] mb-3">
            Office &amp; Student Computer Lab Management
          </p>
          <h1
            className="font-display font-bold tracking-tight text-[#15100F] dark:text-[#F7F1E5] text-balance leading-[1.06]"
            style={{ fontSize: 'clamp(2.4rem, 4.5vw, 3.85rem)' }}
          >
            Enforce focus windows across every lab workstation.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-[#3D342E] dark:text-[#CFC3AD] leading-relaxed max-w-2xl mx-auto">
            MindSpace gives IT managers and instructors a unified console to lock distracting sites, run timed Strict Lock lab sessions, review student unblock requests, and track Pomodoro productivity in real time.
          </p>

          {/* Required Primary & Secondary Auth Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => onNavigate('admin-auth')}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] text-[#FAF5EB] font-semibold text-sm transition-all shadow-md whitespace-nowrap shrink-0"
            >
              <span>Admin Login</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('user-auth')}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full border border-[#9B9079] dark:border-[#4D3B3A] bg-[#EAE6DC] dark:bg-[#271E1E] hover:bg-[#DFD9CA] dark:hover:bg-[#332626] text-[#1A1312] dark:text-[#F2EAD9] font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
            >
              <span>Student / Employee Login</span>
            </button>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[#4F443C] dark:text-[#BBAE99]">
            <span>Explore populated workspace:</span>
            <button
              type="button"
              onClick={() => onEnterDemo('admin')}
              className="font-semibold text-[#6F0B0E] dark:text-[#F2A3A3] hover:underline"
            >
              Try Admin Demo
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onEnterDemo('user')}
              className="font-semibold text-[#2E2623] dark:text-[#E8DEC9] hover:underline"
            >
              Try Student / Employee Demo
            </button>
          </div>
        </section>

        {/* How It Works (3 Steps) */}
        <section
          id="how-it-works"
          className="border-y border-[#B5AA92]/70 dark:border-[#3A2C2B] bg-[#DDD4C0]/60 dark:bg-[#1B1414]/70 py-16"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-10">
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#15100F] dark:text-[#F7F1E5]">
                How MindSpace works
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#493E36] dark:text-[#C5B8A1]">
                Deploy distraction controls across a classroom, computer lab, or corporate department in three structured steps.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <article className="ms-glass-card rounded-3xl p-6 transition-transform hover:-translate-y-0.5">
                <p className="text-xs font-mono font-semibold text-[#6F0B0E] dark:text-[#F09E9E] mb-2">
                  01. Create Organization & Labs
                </p>
                <h3 className="text-lg font-semibold text-[#1A1312] dark:text-[#F2EAD9] mb-2">
                  Provision groups & accounts
                </h3>
                <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4] leading-relaxed">
                  Register your school or office to receive a unique organization code. Create lab groups and onboard students or employees individually or via CSV import.
                </p>
              </article>

              <article className="ms-glass-card rounded-3xl p-6 transition-transform hover:-translate-y-0.5">
                <p className="text-xs font-mono font-semibold text-[#6F0B0E] dark:text-[#F09E9E] mb-2">
                  02. Set Rules, Schedules & Locks
                </p>
                <h3 className="text-lg font-semibold text-[#1A1312] dark:text-[#F2EAD9] mb-2">
                  Lock distractions or enable whitelist
                </h3>
                <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4] leading-relaxed">
                  Block specific domains, categories, or URL keywords per group, apply Mon–Fri focus windows, or start timed Strict Lock lab sessions.
                </p>
              </article>

              <article className="ms-glass-card rounded-3xl p-6 transition-transform hover:-translate-y-0.5">
                <p className="text-xs font-mono font-semibold text-[#6F0B0E] dark:text-[#F09E9E] mb-2">
                  03. Enforce & Audit Progress
                </p>
                <h3 className="text-lg font-semibold text-[#1A1312] dark:text-[#F2EAD9] mb-2">
                  Sync Chrome Extension & reports
                </h3>
                <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4] leading-relaxed">
                  The Manifest V3 browser extension enforces rules offline, logs blocked attempts, routes unblock requests to admins, and tracks Pomodoro streaks.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* See the focus you gave back — Productivity Tracker Chart (Directly from PDF Design) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-3xl font-display font-bold text-[#15100F] dark:text-[#F7F1E5]">
                See the focus you gave back
              </h2>
              <p className="mt-1.5 text-sm text-[#493E36] dark:text-[#C5B8A1]">
                Real-time Pomodoro & lab hours logged across your student labs and office teams.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('admin-auth')}
              className="px-6 py-2.5 rounded-full bg-[#EFECE4] dark:bg-[#271E1E] border border-[#9E937C] dark:border-[#4D3B3A] text-xs font-semibold text-[#1A1312] dark:text-[#F2EAD9] hover:bg-[#E4DFD2] transition-colors w-fit"
            >
              Open Admin Console
            </button>
          </div>

          <div className="ms-glass-card rounded-3xl p-6 sm:p-8 max-w-3xl mx-auto">
            <div className="text-center mb-6">
              <h3 className="font-display text-xl font-bold text-[#1A1312] dark:text-[#F4EDE0]">
                Productivity tracker
              </h3>
              <p className="mt-1.5 inline-flex items-center gap-2 text-xs text-[#4D433B] dark:text-[#C5B8A1]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#6F0B0E]" />
                Hours worked (focused lab sprints)
              </p>
            </div>

            <div className="grid grid-cols-5 gap-3 sm:gap-6 items-end h-52 border-b border-[#9F947D]/60 dark:border-[#4A3635] pb-2 px-2 sm:px-6">
              {PRODUCTIVITY_BARS.map((bar) => (
                <div key={bar.day} className="h-full flex flex-col justify-end items-center">
                  <div
                    style={{ height: `${Math.round((bar.hours / 8) * 100)}%` }}
                    className="w-full max-w-[68px] rounded-t-xl bg-[#6F0B0E] dark:bg-[#8E1519] shadow-xs transition-all"
                    title={`${bar.day}: ${bar.hours} hours worked`}
                  />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-5 gap-3 sm:gap-6 pt-3 text-center px-2 sm:px-6">
              {PRODUCTIVITY_BARS.map((bar) => (
                <div key={bar.day}>
                  <p className="text-xs font-medium text-[#1A1312] dark:text-[#F2EAD9]">{bar.day}</p>
                  <p className="text-[11px] font-mono tabular-nums text-[#5D5247] dark:text-[#BEB29D]">
                    {bar.hours}h
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Bento Grid */}
        <section id="features" className="pb-16 max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#15100F] dark:text-[#F7F1E5]">
              Built for institutional focus governance
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#493E36] dark:text-[#C5B8A1]">
              Multi-tenant Firestore isolation keeps every organization’s rules, schedules, and student reports strictly separated.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="md:col-span-2 ms-glass-card rounded-3xl p-6">
              <div className="flex items-center gap-2.5 text-[#6F0B0E] dark:text-[#F09E9E] mb-3">
                <Lock className="w-5 h-5" />
                <h3 className="text-lg font-semibold text-[#1A1312] dark:text-[#F2EAD9]">
                  Strict Lock Lab Sessions & Whitelist Mode
                </h3>
              </div>
              <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4] leading-relaxed">
                Start a timed lab session for any student lab or office team. When Strict Lock is active, rules and active timers cannot be edited or cancelled early until the session window ends. Flip Whitelist Mode to allow only approved course or documentation portals.
              </p>
            </div>

            <div className="ms-glass-card rounded-3xl p-6">
              <div className="flex items-center gap-2.5 text-[#6F0B0E] dark:text-[#F09E9E] mb-3">
                <Users className="w-5 h-5" />
                <h3 className="text-lg font-semibold text-[#1A1312] dark:text-[#F2EAD9]">
                  Admin-Provisioned Roster
                </h3>
              </div>
              <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4] leading-relaxed">
                Users are created strictly by administrators with single add, CSV bulk import, deactivation controls, and password resets.
              </p>
            </div>

            <div className="ms-glass-card rounded-3xl p-6">
              <div className="flex items-center gap-2.5 text-[#6F0B0E] dark:text-[#F09E9E] mb-3">
                <Clock className="w-5 h-5" />
                <h3 className="text-lg font-semibold text-[#1A1312] dark:text-[#F2EAD9]">
                  Pomodoro & Unblock Workflow
                </h3>
              </div>
              <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4] leading-relaxed">
                Students log Pomodoro sprints directly to Firestore, track daily streaks, and submit domain unblock requests with reasons for instant admin review.
              </p>
            </div>

            <div className="md:col-span-2 ms-glass-card rounded-3xl p-6">
              <div className="flex items-center gap-2.5 text-[#6F0B0E] dark:text-[#F09E9E] mb-3">
                <BarChart3 className="w-5 h-5" />
                <h3 className="text-lg font-semibold text-[#1A1312] dark:text-[#F2EAD9]">
                  Compliance Reports, Audit Trail & CSV Export
                </h3>
              </div>
              <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4] leading-relaxed">
                Monitor live online workstations, most frequently blocked domains, focus time per user, session history, and an immutable audit log of every administrative rule change—ready for one-click CSV export.
              </p>
            </div>
          </div>
        </section>

        {/* Chrome Extension Section */}
        <section
          id="extension"
          className="border-t border-[#B5AA92]/70 dark:border-[#3A2C2B] bg-[#DDD4C0]/65 dark:bg-[#1B1414]/80 py-14"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#6F0B0E] dark:text-[#F09E9E] mb-2">
                <Chrome className="w-4 h-4" />
                <span>Manifest V3 Browser Enforcement</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#15100F] dark:text-[#F7F1E5]">
                Offline-resilient Chrome Extension included
              </h2>
              <p className="mt-2 text-sm text-[#493E36] dark:text-[#C7BBA4] leading-relaxed">
                Load the included <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#E7E1D3] dark:bg-[#2E2323]">chrome-extension/</code> package in Chrome. Students sign in with their Org Code and credentials, sync group rules via Firestore REST, enforce blocks with <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#E7E1D3] dark:bg-[#2E2323]">declarativeNetRequest</code>, see a branded “Blocked by MindSpace” page, and cache rules offline.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('admin-auth')}
                className="px-6 py-2.5 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] text-[#FAF5EB] text-sm font-semibold transition-colors shadow-sm"
              >
                Start a Workspace
              </button>
              <button
                type="button"
                onClick={() => onNavigate('privacy')}
                className="px-6 py-2.5 rounded-full border border-[#9B9079] dark:border-[#4D3B3A] bg-[#EAE6DC] dark:bg-[#271E1E] text-sm font-semibold text-[#1A1312] dark:text-[#F2EAD9] hover:bg-[#DFD9CA] dark:hover:bg-[#332626] transition-colors"
              >
                View Privacy Policy
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#AFA58F] dark:border-[#3A2C2B] bg-[#C8C3B6] dark:bg-[#181212] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#3C332D] dark:text-[#BEB29D]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#6F0B0E] dark:text-[#F09E9E]" />
            <span>MindSpace · Focus & Website-Blocking Platform for Offices & Labs</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('privacy')}
              className="font-semibold text-[#1A1312] dark:text-[#F2EAD9] hover:text-[#6F0B0E] dark:hover:text-[#F09E9E] transition-colors"
            >
              Privacy & Monitoring Policy
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin-auth')}
              className="hover:text-[#6F0B0E] dark:hover:text-white transition-colors"
            >
              Admin Login
            </button>
            <button
              type="button"
              onClick={() => onNavigate('user-auth')}
              className="hover:text-[#6F0B0E] dark:hover:text-white transition-colors"
            >
              Student / Employee Login
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
