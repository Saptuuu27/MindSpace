import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  KeyRound,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
} from 'lucide-react';
import { generateOrgCode } from '../utils/platformLogic';
import { DEMO_PASSWORD } from '../data/demoSeed';
import type { AppRoute, UserRole } from '../types/platform';

interface AdminAuthPageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigate: (route: AppRoute) => void;
  authBusy: boolean;
  pendingGoogleOrgSetup: { uid: string; email: string; name: string } | null;
  onSignIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string; needsProviderEnable?: boolean }>;
  onSignUp: (params: {
    orgName: string;
    adminName: string;
    email: string;
    password: string;
    seedStarterData: boolean;
  }) => Promise<{ ok: boolean; error?: string; needsProviderEnable?: boolean; orgCode?: string }>;
  onGoogleSignIn: () => Promise<{ ok: boolean; error?: string }>;
  onCompleteGoogleOrg: (orgName: string, seedStarterData: boolean) => Promise<{ ok: boolean; error?: string }>;
  onForgotPassword: (email: string) => Promise<{ ok: boolean; error?: string }>;
  onEnterDemo: (role: UserRole) => void;
}

export const AdminAuthPage: React.FC<AdminAuthPageProps> = ({
  theme,
  onToggleTheme,
  onNavigate,
  authBusy,
  pendingGoogleOrgSetup,
  onSignIn,
  onSignUp,
  onGoogleSignIn,
  onCompleteGoogleOrg,
  onForgotPassword,
  onEnterDemo,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [orgName, setOrgName] = useState('');
  const [adminName, setAdminName] = useState('');
  const [seedStarter, setSeedStarter] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [needsProviderEnable, setNeedsProviderEnable] = useState(false);

  const previewOrgCode = orgName.trim().length >= 2 ? generateOrgCode(orgName, 4821) : 'ORG-4821';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setNeedsProviderEnable(false);

    if (pendingGoogleOrgSetup) {
      if (orgName.trim().length < 2) {
        setError('Enter an organization name (at least 2 characters).');
        return;
      }
      const res = await onCompleteGoogleOrg(orgName, seedStarter);
      if (!res.ok) setError(res.error ?? 'Could not complete organization setup.');
      return;
    }

    if (mode === 'forgot') {
      if (!email.trim() || !email.includes('@')) {
        setError('Enter a valid administrator email address.');
        return;
      }
      const res = await onForgotPassword(email);
      if (res.ok) setInfo('Password reset link sent. Check your inbox.');
      else setError(res.error ?? 'Failed to send reset link.');
      return;
    }

    if (!email.trim()) {
      setError('Enter your administrator email or demo Admin ID (e.g., usr_a1 or usr_a4).');
      return;
    }
    if (mode === 'signup' && !email.includes('@')) {
      setError('Enter a valid administrator email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'signin') {
      const res = await onSignIn(email, password);
      if (!res.ok) {
        setError(res.error ?? 'Sign-in failed.');
        setNeedsProviderEnable(Boolean(res.needsProviderEnable));
      }
    } else {
      if (orgName.trim().length < 2) {
        setError('Organization name must be at least 2 characters.');
        return;
      }
      if (adminName.trim().length < 2) {
        setError('Administrator full name is required.');
        return;
      }
      const res = await onSignUp({
        orgName,
        adminName,
        email,
        password,
        seedStarterData: seedStarter,
      });
      if (!res.ok) {
        setError(res.error ?? 'Sign-up failed.');
        setNeedsProviderEnable(Boolean(res.needsProviderEnable));
      }
    }
  };

  return (
    <div className="min-h-screen ms-parchment-bg text-[#1A1312] dark:text-[#F2EAD9] flex flex-col">
      <header className="border-b border-[#AFA58F] dark:border-[#3A2C2B] bg-[#C8C3B6]/92 dark:bg-[#1E1717]/92 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#2A201D] dark:text-[#E7DEC9] hover:text-[#6F0B0E]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>MindSpace Home</span>
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('user-auth')}
              className="text-xs font-medium text-[#493E36] dark:text-[#C7BBA4] hover:text-[#6F0B0E]"
            >
              Student / Employee Login
            </button>
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={onToggleTheme}
              className="w-9 h-9 rounded-full border border-[#9E947E] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#2A2020] flex items-center justify-center"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md ms-glass-card rounded-3xl p-7">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck className="w-5 h-5 text-[#6F0B0E] dark:text-[#F09E9E]" />
            <span className="text-xs font-semibold text-[#6F0B0E] dark:text-[#F09E9E]">Administrator Console</span>
          </div>

          {pendingGoogleOrgSetup ? (
            <>
              <h1 className="text-2xl font-display font-bold">Finish Organization Setup</h1>
              <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4] mt-1 mb-5">
                Signed in as {pendingGoogleOrgSetup.email}. Name your school lab or office to generate your unique org code.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-display font-bold">
                {mode === 'signin'
                  ? 'Admin Sign In'
                  : mode === 'signup'
                  ? 'Create Organization'
                  : 'Reset Admin Password'}
              </h1>
              <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4] mt-1 mb-5">
                {mode === 'signin'
                  ? 'Sign in to manage lab groups, block rules, schedules, and focus reports.'
                  : mode === 'signup'
                  ? 'Register your organization and automatically generate a unique join code.'
                  : 'Enter your administrator email to receive a Firebase password reset link.'}
              </p>

              <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[#DDD5C1] dark:bg-[#191212] border border-[#BEB39B] dark:border-[#3E2E2E] mb-6">
                <button
                  type="button"
                  onClick={() => { setMode('signin'); setError(''); setInfo(''); }}
                  className={`py-2 text-xs font-semibold rounded-full transition-colors ${
                    mode === 'signin'
                      ? 'bg-[#6F0B0E] text-[#FAF5EB] shadow-xs'
                      : 'text-[#3C332D] dark:text-[#C7BBA4]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('signup'); setError(''); setInfo(''); }}
                  className={`py-2 text-xs font-semibold rounded-full transition-colors ${
                    mode === 'signup'
                      ? 'bg-[#6F0B0E] text-[#FAF5EB] shadow-xs'
                      : 'text-[#3C332D] dark:text-[#C7BBA4]'
                  }`}
                >
                  Sign Up Org
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('forgot'); setError(''); setInfo(''); }}
                  className={`py-2 text-xs font-semibold rounded-full transition-colors ${
                    mode === 'forgot'
                      ? 'bg-[#6F0B0E] text-[#FAF5EB] shadow-xs'
                      : 'text-[#3C332D] dark:text-[#C7BBA4]'
                  }`}
                >
                  Forgot
                </button>
              </div>
            </>
          )}

          {error ? (
            <div className="mb-4 rounded-2xl border border-[#6F0B0E]/30 bg-[#6F0B0E]/10 dark:bg-[#6F0B0E]/30 p-3.5 text-xs text-[#6F0B0E] dark:text-[#F6B5B5] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">{error}</p>
                {needsProviderEnable ? (
                  <p className="mt-1.5 text-[11px] opacity-90">
                    Firebase Console → Authentication → Sign-in method → Enable Email/Password.
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {info ? (
            <div className="mb-4 rounded-2xl border border-emerald-700/30 bg-emerald-700/10 p-3.5 text-xs text-emerald-800 dark:text-emerald-300">
              {info}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            {(mode === 'signup' || pendingGoogleOrgSetup) && (
              <>
                <div>
                  <label htmlFor="admin-org-name" className="block text-xs font-semibold mb-1.5">
                    Organization / Lab Name
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-[#73675A] absolute left-3.5 top-3" />
                    <input
                      id="admin-org-name"
                      type="text"
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="e.g., Kolkata Institute of Technology"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#6F0B0E]"
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#5B5148] dark:text-[#BEB29D]">
                    Generated Org Code format: <span className="font-mono font-semibold text-[#1A1312] dark:text-[#F2EAD9]">{previewOrgCode}</span>
                  </p>
                </div>

                {!pendingGoogleOrgSetup && (
                  <div>
                    <label htmlFor="admin-full-name" className="block text-xs font-semibold mb-1.5">
                      Administrator Full Name
                    </label>
                    <input
                      id="admin-full-name"
                      type="text"
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder="e.g., Dr. Subhajit Banerjee"
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#6F0B0E]"
                    />
                  </div>
                )}
              </>
            )}

            {!pendingGoogleOrgSetup && (
              <div>
                <label htmlFor="admin-email" className="block text-xs font-semibold mb-1.5">
                  {mode === 'signin' ? 'Admin Email or Demo ID' : 'Admin Email'}
                </label>
                <input
                  id="admin-email"
                  type={mode === 'signin' ? 'text' : 'email'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={mode === 'signin' ? 'usr_a1 or banerjee.usr_a1@kitm.example.in' : 'admin@college.edu.in'}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#6F0B0E]"
                />
              </div>
            )}

            {!pendingGoogleOrgSetup && mode !== 'forgot' && (
              <div>
                <label htmlFor="admin-password" className="block text-xs font-semibold mb-1.5">
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Demo@1234 or assigned password"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#6F0B0E]"
                />
              </div>
            )}

            {(mode === 'signup' || pendingGoogleOrgSetup) && (
              <label className="flex items-start gap-2.5 text-xs text-[#4D433B] dark:text-[#C7BBA4] cursor-pointer">
                <input
                  type="checkbox"
                  checked={seedStarter}
                  onChange={(e) => setSeedStarter(e.target.checked)}
                  className="mt-0.5 rounded border-[#9E947E] text-[#6F0B0E] focus:ring-[#6F0B0E]"
                />
                <span>Populate starter lab groups, sample block rules, and morning focus schedule</span>
              </label>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-2.5 px-5 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] disabled:opacity-60 text-[#FAF5EB] text-sm font-semibold transition-colors shadow-sm"
            >
              {authBusy
                ? 'Authenticating...'
                : pendingGoogleOrgSetup
                ? 'Create Organization'
                : mode === 'signin'
                ? 'Sign In to Admin Console'
                : mode === 'signup'
                ? 'Create Organization & Sign Up'
                : 'Send Password Reset Email'}
            </button>
          </form>

          {!pendingGoogleOrgSetup && (
            <>
              <div className="my-5 flex items-center gap-3 text-xs text-[#695D53] dark:text-[#9E917C]">
                <div className="h-px flex-1 bg-[#BDB29A] dark:bg-[#3E2E2E]" />
                <span>or</span>
                <div className="h-px flex-1 bg-[#BDB29A] dark:bg-[#3E2E2E]" />
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={onGoogleSignIn}
                  className="w-full py-2.5 px-4 rounded-full border border-[#9E937C] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] hover:bg-[#DFD9CA] dark:hover:bg-[#2E2222] text-sm font-medium transition-colors"
                >
                  Continue with Google (Admin)
                </button>

                <div className="ms-crimson-panel rounded-2xl p-4 text-xs text-[#F5EFE3] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">Indian Seed Demo Accounts</span>
                    <span className="font-mono text-[11px] text-[#E8D7C8]">Pass: {DEMO_PASSWORD}</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEmail('usr_a1');
                        setPassword(DEMO_PASSWORD);
                        void onSignIn('usr_a1', DEMO_PASSWORD);
                      }}
                      className="w-full py-2 px-3.5 rounded-full bg-[#E5E3DD] hover:bg-white text-[#1A1312] text-xs font-semibold transition-colors text-left flex items-center justify-between"
                    >
                      <span>College Admin: usr_a1 (Kolkata)</span>
                      <span className="font-mono text-[11px]">KGIT24</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmail('usr_a4');
                        setPassword(DEMO_PASSWORD);
                        void onSignIn('usr_a4', DEMO_PASSWORD);
                      }}
                      className="w-full py-2 px-3.5 rounded-full bg-[#E5E3DD] hover:bg-white text-[#1A1312] text-xs font-semibold transition-colors text-left flex items-center justify-between"
                    >
                      <span>Office Admin: usr_a4 (NovaTech)</span>
                      <span className="font-mono text-[11px]">NOVA24</span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

interface UserAuthPageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigate: (route: AppRoute) => void;
  authBusy: boolean;
  onSignInMember: (orgCode: string, emailOrId: string, password: string) => Promise<{ ok: boolean; error?: string; needsProviderEnable?: boolean }>;
  onEnterDemo: (role: UserRole) => void;
}

export const UserAuthPage: React.FC<UserAuthPageProps> = ({
  theme,
  onToggleTheme,
  onNavigate,
  authBusy,
  onSignInMember,
  onEnterDemo,
}) => {
  const [orgCode, setOrgCode] = useState('');
  const [emailOrId, setEmailOrId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = await onSignInMember(orgCode, emailOrId, password);
    if (!res.ok) setError(res.error ?? 'Unable to sign in.');
  };

  return (
    <div className="min-h-screen ms-parchment-bg text-[#1A1312] dark:text-[#F2EAD9] flex flex-col">
      <header className="border-b border-[#AFA58F] dark:border-[#3A2C2B] bg-[#C8C3B6]/92 dark:bg-[#1E1717]/92 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#2A201D] dark:text-[#E7DEC9] hover:text-[#6F0B0E]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>MindSpace Home</span>
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('admin-auth')}
              className="text-xs font-medium text-[#493E36] dark:text-[#C7BBA4] hover:text-[#6F0B0E]"
            >
              Admin Login
            </button>
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={onToggleTheme}
              className="w-9 h-9 rounded-full border border-[#9E947E] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#2A2020] flex items-center justify-center"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md ms-glass-card rounded-3xl p-7">
          <div className="flex items-center gap-2 mb-2">
            <UserCheck className="w-5 h-5 text-[#6F0B0E] dark:text-[#F09E9E]" />
            <span className="text-xs font-semibold text-[#6F0B0E] dark:text-[#F09E9E]">Student & Employee Portal</span>
          </div>
          <h1 className="text-2xl font-display font-bold">Student / Employee Login</h1>
          <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4] mt-1 mb-5">
            Accounts are provisioned exclusively by your organization administrator. Enter your org code and assigned credentials.
          </p>

          {error ? (
            <div className="mb-4 rounded-2xl border border-[#6F0B0E]/30 bg-[#6F0B0E]/10 dark:bg-[#6F0B0E]/30 p-3.5 text-xs text-[#6F0B0E] dark:text-[#F6B5B5] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="user-org-code" className="block text-xs font-semibold mb-1.5">
                Organization Code
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#73675A] absolute left-3.5 top-3" />
                <input
                  id="user-org-code"
                  type="text"
                  value={orgCode}
                  onChange={(e) => setOrgCode(e.target.value.toUpperCase())}
                  placeholder="e.g., KGIT24"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] font-mono text-sm uppercase focus:outline-hidden focus:ring-2 focus:ring-[#6F0B0E]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="user-email-id" className="block text-xs font-semibold mb-1.5">
                Email or Student / Employee ID
              </label>
              <input
                id="user-email-id"
                type="text"
                value={emailOrId}
                onChange={(e) => setEmailOrId(e.target.value)}
                placeholder="CSE22-031 or rohit.cse22031@kitm.example.in"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#6F0B0E]"
              />
            </div>

            <div>
              <label htmlFor="user-password" className="block text-xs font-semibold mb-1.5">
                Password
              </label>
              <input
                id="user-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Demo@1234 or assigned password"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#B5AA92] dark:border-[#493736] bg-[#EAE6DC] dark:bg-[#191212] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#6F0B0E]"
              />
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-2.5 px-5 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] disabled:opacity-60 text-[#FAF5EB] text-sm font-semibold transition-colors shadow-sm"
            >
              {authBusy ? 'Verifying...' : 'Sign In to Focus Portal'}
            </button>
          </form>

          <div className="mt-5 ms-crimson-panel rounded-2xl p-4 text-xs text-[#F5EFE3]">
            <p className="font-semibold mb-1">Student Demo Credentials (Kolkata)</p>
            <p className="font-mono text-[11px] text-[#E8D7C8]">Org Code: KGIT24 · ID: CSE22-031 (usr_003) · Pass: {DEMO_PASSWORD}</p>
            <button
              type="button"
              onClick={() => {
                setOrgCode('KGIT24');
                setEmailOrId('CSE22-031');
                setPassword(DEMO_PASSWORD);
                void onSignInMember('KGIT24', 'CSE22-031', DEMO_PASSWORD);
              }}
              className="mt-3 w-full py-2 px-4 rounded-full bg-[#E5E3DD] hover:bg-white text-[#1A1312] text-xs font-semibold transition-colors"
            >
              Sign In as Rohit Chatterjee (CSE22-031)
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
