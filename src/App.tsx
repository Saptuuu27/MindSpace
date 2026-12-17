import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer } from './components/ToastContainer';
import { LandingPage } from './components/LandingPage';
import { PrivacyPage } from './components/PrivacyPage';
import { AdminAuthPage, UserAuthPage } from './components/AuthPages';
import { AdminDashboard } from './components/AdminDashboard';
import { UserDashboard } from './components/UserDashboard';
import { useMindSpaceWorkspace } from './hooks/useMindSpaceWorkspace';

function MindSpaceAppShell() {
  const ws = useMindSpaceWorkspace();

  const handleCopyOrgCode = () => {
    const code = ws.dataset?.organization.orgCode;
    if (!code) return;
    void navigator.clipboard?.writeText(code);
    ws.pushToast('success', 'Organization code copied', code);
  };

  if (!ws.authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center ms-parchment-bg text-[#1A1312] dark:text-[#F2EAD9]">
        <div className="flex items-center gap-3 text-sm font-medium">
          <ShieldCheck className="w-5 h-5 text-[#6F0B0E] dark:text-[#F09E9E] animate-pulse" />
          <span>Initializing MindSpace workspace...</span>
        </div>
      </div>
    );
  }

  // Protected role-based routing guards
  let content: React.ReactNode;
  if (ws.route === 'admin-dashboard' && ws.currentUser?.role === 'admin' && ws.dataset) {
    content = (
      <AdminDashboard
        theme={ws.theme}
        onToggleTheme={ws.toggleTheme}
        isSandbox={ws.isSandbox}
        currentUser={ws.currentUser}
        dataset={ws.dataset}
        onSwitchSandboxRole={ws.switchSandboxRole}
        onBackHome={() => ws.navigate('landing')}
        onLogout={ws.logout}
        onCopyOrgCode={handleCopyOrgCode}
        onCreateGroup={ws.createGroup}
        onUpdateGroup={ws.updateGroup}
        onDeleteGroup={ws.deleteGroup}
        onAssignUserToGroup={ws.assignUserToGroup}
        onAddSingleUser={ws.addSingleUser}
        onBulkImportUsers={ws.bulkImportUsers}
        onToggleUserStatus={ws.toggleUserStatus}
        onResetPassword={ws.resetUserPassword}
        onCreateRule={ws.createRule}
        onUpdateRule={ws.updateRule}
        onDeleteRule={ws.deleteRule}
        onCreateSchedule={ws.createSchedule}
        onToggleSchedule={ws.toggleSchedule}
        onDeleteSchedule={ws.deleteSchedule}
        onStartSession={ws.startLabSession}
        onEndSession={ws.endLabSession}
        onToggleWhitelistMode={ws.toggleWhitelistMode}
        onUpdateAllowedDomains={ws.updateWhitelistDomains}
        onReviewUnblockRequest={ws.reviewUnblockRequest}
        onCreateAnnouncement={ws.createAnnouncement}
        onDeleteAnnouncement={ws.deleteAnnouncement}
        onUpdateOrgSettings={ws.updateOrgSettings}
        onSeedDemoData={ws.seedMoreDemoData}
      />
    );
  } else if (ws.route === 'user-dashboard' && ws.currentUser && ws.dataset) {
    content = (
      <UserDashboard
        theme={ws.theme}
        onToggleTheme={ws.toggleTheme}
        isSandbox={ws.isSandbox}
        currentUser={ws.currentUser}
        dataset={ws.dataset}
        onSwitchSandboxRole={ws.switchSandboxRole}
        onBackHome={() => ws.navigate('landing')}
        onLogout={ws.logout}
        onLogPomodoroSession={ws.logPomodoroSession}
        onSubmitUnblockRequest={ws.submitUnblockRequest}
        onTestUrlAttempt={ws.testAndLogUrlAttempt}
      />
    );
  } else if (ws.route === 'privacy') {
    content = (
      <PrivacyPage
        theme={ws.theme}
        onToggleTheme={ws.toggleTheme}
        onNavigate={ws.navigate}
      />
    );
  } else if (ws.route === 'admin-auth') {
    content = (
      <AdminAuthPage
        theme={ws.theme}
        onToggleTheme={ws.toggleTheme}
        onNavigate={ws.navigate}
        authBusy={ws.authBusy}
        pendingGoogleOrgSetup={ws.pendingGoogleOrgSetup}
        onSignIn={ws.signInAdmin}
        onSignUp={ws.signUpAdmin}
        onGoogleSignIn={ws.signInAdminWithGoogle}
        onCompleteGoogleOrg={ws.completeGoogleOrgCreation}
        onForgotPassword={ws.sendAdminPasswordReset}
        onEnterDemo={ws.enterDemoSandbox}
      />
    );
  } else if (ws.route === 'user-auth') {
    content = (
      <UserAuthPage
        theme={ws.theme}
        onToggleTheme={ws.toggleTheme}
        onNavigate={ws.navigate}
        authBusy={ws.authBusy}
        onSignInMember={ws.signInMember}
        onEnterDemo={ws.enterDemoSandbox}
      />
    );
  } else {
    content = (
      <LandingPage
        theme={ws.theme}
        onToggleTheme={ws.toggleTheme}
        onNavigate={ws.navigate}
        onEnterDemo={ws.enterDemoSandbox}
        activeUser={ws.currentUser ? { name: ws.currentUser.name, role: ws.currentUser.role } : null}
      />
    );
  }

  return (
    <>
      {content}
      <ToastContainer toasts={ws.toasts} onDismiss={ws.dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MindSpaceAppShell />
    </ErrorBoundary>
  );
}
