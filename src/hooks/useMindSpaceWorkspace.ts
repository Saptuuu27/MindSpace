import { useCallback, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, serverTimestamp, Timestamp, updateDoc } from 'firebase/firestore';
import {
  auth,
  createSecondaryUserAuthAccount,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
} from '../firebase';
import {
  DEFAULT_SEED_ORG_ID,
  findSeedUserByLogin,
  type WorkspaceDataset,
} from '../data/demoSeed';
import {
  bootstrapOrganizationInFirestore,
  fetchOrganization,
  fetchUserProfile,
  fsDeleteDoc,
  fsSetDoc,
  fsUpdateDoc,
  makeDocId,
  subscribeToOrgWorkspace,
} from '../services/firestoreSync';
import {
  ensureOrgSeededOnFirstRun,
  loadIndiaSandboxOrg,
  resetIndiaSandboxOrg,
  saveIndiaSandboxOrg,
  seedOrgFromIndiaJsonToFirestore,
} from '../services/seedService';
import {
  evaluateUrlAgainstPolicies,
  generateOrgCode,
  getStrictLockStatusForGroup,
  getTodayIstIsoDate,
  normalizeDomain,
  type ParsedCsvUserRow,
} from '../utils/platformLogic';
import type {
  Announcement,
  AnnouncementPriority,
  AppRoute,
  AuditLog,
  BlockLog,
  BlockRule,
  FocusLog,
  FocusMode,
  Group,
  LabSession,
  Organization,
  RuleMode,
  RuleType,
  Schedule,
  ToastItem,
  UnblockRequest,
  UserProfile,
  UserRole,
} from '../types/platform';

export function useMindSpaceWorkspace() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('mindspace_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage failure
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('mindspace_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const [route, setRoute] = useState<AppRoute>('landing');
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [isSandbox, setIsSandbox] = useState(false);
  const [pendingGoogleOrgSetup, setPendingGoogleOrgSetup] = useState<{
    uid: string;
    email: string;
    name: string;
  } | null>(null);

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [dataset, setDataset] = useState<WorkspaceDataset | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((type: ToastItem['type'], title: string, description?: string) => {
    const id = makeDocId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Firebase Auth listener + live Firestore subscription
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      return;
    }

    let unsubWorkspace: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (unsubWorkspace) {
        unsubWorkspace();
        unsubWorkspace = null;
      }

      if (!fbUser) {
        setAuthReady(true);
        if (!isSandbox) {
          setCurrentUser(null);
          setDataset(null);
        }
        return;
      }

      setIsSandbox(false);
      try {
        const profile = await fetchUserProfile(fbUser.uid);
        if (!profile) {
          // Signed in via Google for the first time without org setup yet
          setPendingGoogleOrgSetup({
            uid: fbUser.uid,
            email: fbUser.email ?? '',
            name: fbUser.displayName ?? 'Workspace Admin',
          });
          setCurrentUser(null);
          setDataset(null);
          setRoute('admin-auth');
          setAuthReady(true);
          return;
        }

        if (profile.status === 'deactivated') {
          await signOut(auth);
          setCurrentUser(null);
          setDataset(null);
          pushToast('error', 'Account deactivated', 'Your administrator has deactivated this workspace account.');
          setAuthReady(true);
          return;
        }

        const org = await fetchOrganization(profile.orgId);
        if (!org) {
          setAuthReady(true);
          return;
        }

        setPendingGoogleOrgSetup(null);
        setCurrentUser(profile);
        setDataset({
          organization: org,
          groups: [],
          users: [profile],
          rules: [],
          schedules: [],
          sessions: [],
          blockLogs: [],
          unblockRequests: [],
          auditLogs: [],
          announcements: [],
          focusLogs: [],
        });

        setRoute(profile.role === 'admin' ? 'admin-dashboard' : 'user-dashboard');

        if (!org.seeded && profile.role === 'admin') {
          void ensureOrgSeededOnFirstRun(org.id, profile.uid, profile.name);
        }

        unsubWorkspace = subscribeToOrgWorkspace(profile, {
          onOrganization: (nextOrg) =>
            setDataset((prev) => (prev ? { ...prev, organization: nextOrg } : prev)),
          onGroups: (groups) =>
            setDataset((prev) => (prev ? { ...prev, groups } : prev)),
          onUsers: (users) => {
            setDataset((prev) => (prev ? { ...prev, users } : prev));
            const me = users.find((u) => u.uid === profile.uid);
            if (me) setCurrentUser(me);
          },
          onRules: (rules) =>
            setDataset((prev) => (prev ? { ...prev, rules } : prev)),
          onSchedules: (schedules) =>
            setDataset((prev) => (prev ? { ...prev, schedules } : prev)),
          onSessions: (sessions) =>
            setDataset((prev) => (prev ? { ...prev, sessions } : prev)),
          onBlockLogs: (blockLogs) =>
            setDataset((prev) => (prev ? { ...prev, blockLogs } : prev)),
          onUnblockRequests: (unblockRequests) =>
            setDataset((prev) => (prev ? { ...prev, unblockRequests } : prev)),
          onAuditLogs: (auditLogs) =>
            setDataset((prev) => (prev ? { ...prev, auditLogs } : prev)),
          onAnnouncements: (announcements) =>
            setDataset((prev) => (prev ? { ...prev, announcements } : prev)),
          onFocusLogs: (focusLogs) =>
            setDataset((prev) => (prev ? { ...prev, focusLogs } : prev)),
        });
      } catch (err) {
        console.error('Auth initialization error:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => {
      unsubAuth();
      if (unsubWorkspace) unsubWorkspace();
    };
  }, [isSandbox, pushToast]);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    if (isSandbox && dataset) {
      saveIndiaSandboxOrg(dataset);
    }
  }, [dataset, isSandbox]);

  // Enter Interactive Demo Sandbox (Admin or Student)
  const enterDemoSandbox = useCallback(
    (role: UserRole, customUserUid?: string, orgId: string = DEFAULT_SEED_ORG_ID) => {
      const seeded = loadIndiaSandboxOrg(orgId);
      const targetUser =
        role === 'admin'
          ? seeded.users.find((u) => (customUserUid ? u.uid === customUserUid : u.role === 'admin'))!
          : seeded.users.find((u) =>
              customUserUid
                ? u.uid === customUserUid
                : u.uid === 'usr_003'
            ) ?? seeded.users.find((u) => u.role === 'user' && u.status === 'active')!;
      setIsSandbox(true);
      setDataset(seeded);
      setCurrentUser(targetUser);
      setRoute(role === 'admin' ? 'admin-dashboard' : 'user-dashboard');
      window.scrollTo({ top: 0, behavior: 'instant' });
      pushToast(
        'info',
        role === 'admin' ? 'Admin Demo Sandbox Active' : 'Student / Employee Demo Active',
        `Signed in as ${targetUser.name} (${seeded.organization.orgCode})`
      );
    },
    [pushToast]
  );

  const switchSandboxRole = useCallback(
    (role: UserRole) => {
      if (!isSandbox || !dataset) return;
      const target =
        role === 'admin'
          ? dataset.users.find((u) => u.role === 'admin')
          : dataset.users.find((u) => u.uid === 'usr_003' && u.status === 'active') ??
            dataset.users.find((u) => u.role === 'user' && u.status === 'active');
      if (!target) return;
      setCurrentUser(target);
      setRoute(role === 'admin' ? 'admin-dashboard' : 'user-dashboard');
      window.scrollTo({ top: 0, behavior: 'instant' });
      pushToast('info', `Switched to ${role === 'admin' ? 'Admin' : 'Student / Employee'} view`, target.name);
    },
    [dataset, isSandbox, pushToast]
  );

  // Firebase Auth & Indian Seed Admin login
  const signInAdmin = useCallback(
    async (emailOrId: string, password: string): Promise<{ ok: boolean; error?: string; needsProviderEnable?: boolean }> => {
      const seedMatch = findSeedUserByLogin({
        role: 'admin',
        identifier: emailOrId,
        password,
      });
      if (seedMatch) {
        if ('error' in seedMatch) {
          return { ok: false, error: seedMatch.error };
        }
        enterDemoSandbox('admin', seedMatch.user.uid, seedMatch.orgId);
        return { ok: true };
      }

      if (!emailOrId.includes('@')) {
        return {
          ok: false,
          error: 'Enter a valid admin email address or demo admin ID (usr_a1 or usr_a4 with password Demo@1234).',
        };
      }

      if (!isFirebaseConfigured || !auth) {
        return {
          ok: false,
          error: 'Firebase env vars are not configured. Set VITE_FIREBASE_* in .env.local or sign in with usr_a1 / usr_a4.',
        };
      }

      setAuthBusy(true);
      try {
        const cred = await signInWithEmailAndPassword(auth, emailOrId.trim(), password);
        const profile = await fetchUserProfile(cred.user.uid);
        if (!profile || profile.role !== 'admin') {
          await signOut(auth);
          return { ok: false, error: 'This account does not have Administrator permissions. Use Student / Employee Login.' };
        }
        if (profile.status === 'deactivated') {
          await signOut(auth);
          return { ok: false, error: 'This administrator account has been deactivated.' };
        }
        pushToast('success', 'Signed in', `Welcome back, ${profile.name}`);
        return { ok: true };
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code ?? '';
        if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
          return {
            ok: false,
            needsProviderEnable: true,
            error: 'Email/Password sign-in is not yet enabled in Firebase Authentication Console. Enable it in Firebase Console or sign in with Google / Demo credentials.',
          };
        }
        const msg = err instanceof Error ? err.message : 'Unable to sign in.';
        return { ok: false, error: msg };
      } finally {
        setAuthBusy(false);
      }
    },
    [enterDemoSandbox, pushToast]
  );

  const signUpAdmin = useCallback(
    async (params: {
      orgName: string;
      adminName: string;
      email: string;
      password: string;
      seedStarterData: boolean;
    }): Promise<{ ok: boolean; error?: string; needsProviderEnable?: boolean; orgCode?: string }> => {
      if (!isFirebaseConfigured || !auth) {
        return {
          ok: false,
          error: 'Firebase env vars are not configured. Set VITE_FIREBASE_* in .env.local to register live organizations.',
        };
      }
      setAuthBusy(true);
      try {
        const orgCode = generateOrgCode(params.orgName);
        const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
        await updateProfile(cred.user, { displayName: params.adminName.trim() });
        await bootstrapOrganizationInFirestore({
          uid: cred.user.uid,
          adminName: params.adminName,
          adminEmail: params.email,
          orgName: params.orgName,
          orgCode,
          seedStarterData: params.seedStarterData,
        });
        pushToast('success', 'Organization created', `Org Code: ${orgCode}`);
        return { ok: true, orgCode };
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code ?? '';
        if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
          return {
            ok: false,
            needsProviderEnable: true,
            error: 'Email/Password provider is not enabled yet in Firebase Console. Use Google Sign-In below or enable Email/Password in Firebase Authentication.',
          };
        }
        const msg = err instanceof Error ? err.message : 'Unable to create organization.';
        return { ok: false, error: msg };
      } finally {
        setAuthBusy(false);
      }
    },
    [pushToast]
  );

  const signInAdminWithGoogle = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!isFirebaseConfigured || !auth) {
      return {
        ok: false,
        error: 'Firebase env vars are not configured. Set VITE_FIREBASE_* in .env.local.',
      };
    }
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      return { ok: false, error: msg };
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const completeGoogleOrgCreation = useCallback(
    async (orgName: string, seedStarterData: boolean): Promise<{ ok: boolean; error?: string }> => {
      if (!pendingGoogleOrgSetup) return { ok: false, error: 'No pending Google account found.' };
      setAuthBusy(true);
      try {
        const orgCode = generateOrgCode(orgName);
        await bootstrapOrganizationInFirestore({
          uid: pendingGoogleOrgSetup.uid,
          adminName: pendingGoogleOrgSetup.name,
          adminEmail: pendingGoogleOrgSetup.email,
          orgName,
          orgCode,
          seedStarterData,
        });
        const profile = await fetchUserProfile(pendingGoogleOrgSetup.uid);
        const org = profile ? await fetchOrganization(profile.orgId) : null;
        if (profile && org) {
          setPendingGoogleOrgSetup(null);
          setCurrentUser(profile);
          setDataset({
            organization: org,
            groups: [],
            users: [profile],
            rules: [],
            schedules: [],
            sessions: [],
            blockLogs: [],
            unblockRequests: [],
            auditLogs: [],
            announcements: [],
            focusLogs: [],
          });
          setRoute('admin-dashboard');
          pushToast('success', 'Organization created', `Org Code: ${orgCode}`);
        }
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Failed to create organization.' };
      } finally {
        setAuthBusy(false);
      }
    },
    [pendingGoogleOrgSetup, pushToast]
  );

  const sendAdminPasswordReset = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      if (!isFirebaseConfigured || !auth) {
        return {
          ok: false,
          error: 'Firebase env vars are not configured. Set VITE_FIREBASE_* in .env.local.',
        };
      }
      setAuthBusy(true);
      try {
        await sendPasswordResetEmail(auth, email.trim());
        pushToast('success', 'Password reset email sent', `Check ${email.trim()} for reset instructions.`);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Failed to send reset email.' };
      } finally {
        setAuthBusy(false);
      }
    },
    [pushToast]
  );

  const signInMember = useCallback(
    async (
      orgCodeInput: string,
      emailOrIdInput: string,
      password: string
    ): Promise<{ ok: boolean; error?: string; needsProviderEnable?: boolean }> => {
      const orgCode = orgCodeInput.trim().toUpperCase();
      const ident = emailOrIdInput.trim();
      if (!orgCode || !ident || !password) {
        return { ok: false, error: 'Organization code, email/ID, and password are required.' };
      }

      // Check Indian seed demo logins (e.g., KGIT24 + CSE22-031 / usr_003 + Demo@1234)
      const seedMatch = findSeedUserByLogin({
        role: 'user',
        orgCode,
        identifier: ident,
        password,
      });
      if (seedMatch) {
        if ('error' in seedMatch) {
          return { ok: false, error: seedMatch.error };
        }
        enterDemoSandbox(seedMatch.user.role, seedMatch.user.uid, seedMatch.orgId);
        return { ok: true };
      }

      if (!ident.includes('@')) {
        return {
          ok: false,
          error: 'For live Firebase organizations, sign in with your provisioned organization email (or use demo Org Code KGIT24, ID CSE22-031, password Demo@1234).',
        };
      }

      if (!isFirebaseConfigured || !auth) {
        return {
          ok: false,
          error: 'Firebase env vars are not configured. Use Org Code KGIT24, ID CSE22-031, password Demo@1234.',
        };
      }

      setAuthBusy(true);
      try {
        const cred = await signInWithEmailAndPassword(auth, ident.toLowerCase(), password);
        const profile = await fetchUserProfile(cred.user.uid);
        if (!profile) {
          await signOut(auth);
          return { ok: false, error: 'No workspace profile found for this account.' };
        }
        if (profile.orgCode.toUpperCase() !== orgCode) {
          await signOut(auth);
          return { ok: false, error: 'Organization code does not match your provisioned workspace.' };
        }
        if (profile.status === 'deactivated') {
          await signOut(auth);
          return { ok: false, error: 'Your account has been deactivated by your administrator.' };
        }
        pushToast('success', 'Signed in', `Welcome, ${profile.name}`);
        return { ok: true };
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code ?? '';
        if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
          return {
            ok: false,
            needsProviderEnable: true,
            error: 'Email/Password sign-in is not yet enabled in Firebase Console. Try Demo Sandbox or enable Email/Password provider.',
          };
        }
        return { ok: false, error: err instanceof Error ? err.message : 'Invalid organization code or credentials.' };
      } finally {
        setAuthBusy(false);
      }
    },
    [enterDemoSandbox, pushToast]
  );

  const logout = useCallback(async () => {
    if (!isSandbox && isFirebaseConfigured && auth?.currentUser) {
      await signOut(auth);
    }
    setIsSandbox(false);
    setPendingGoogleOrgSetup(null);
    setCurrentUser(null);
    setDataset(null);
    setRoute('landing');
    window.scrollTo({ top: 0, behavior: 'instant' });
    pushToast('info', 'Signed out');
  }, [isSandbox, pushToast]);

  // Helper to record an Audit Log entry
  const appendAuditLog = useCallback(
    async (action: string, targetType: string, targetLabel: string, details: string) => {
      if (!dataset || !currentUser) return;
      const entry: AuditLog = {
        id: makeDocId('aud'),
        orgId: dataset.organization.id,
        actorId: currentUser.uid,
        actorName: currentUser.name,
        action,
        targetType,
        targetLabel: targetLabel.slice(0, 120),
        details: details.slice(0, 280),
        createdAt: new Date().toISOString(),
      };
      if (isSandbox) {
        setDataset((prev) => (prev ? { ...prev, auditLogs: [entry, ...prev.auditLogs] } : prev));
        return;
      }
      await fsSetDoc('auditLogs', entry.id, {
        orgId: entry.orgId,
        actorId: entry.actorId,
        actorName: entry.actorName,
        action: entry.action,
        targetType: entry.targetType,
        targetLabel: entry.targetLabel,
        details: entry.details,
        createdAt: serverTimestamp(),
      });
    },
    [currentUser, dataset, isSandbox]
  );

  // Groups CRUD
  const createGroup = useCallback(
    async (name: string, location: string, description: string) => {
      if (!dataset || !currentUser) return;
      const id = makeDocId('grp');
      const now = new Date().toISOString();
      const group: Group = {
        id,
        orgId: dataset.organization.id,
        name: name.trim().slice(0, 80),
        location: location.trim().slice(0, 80),
        description: description.trim().slice(0, 240),
        createdBy: currentUser.uid,
        createdAt: now,
        updatedAt: now,
      };
      if (isSandbox) {
        setDataset((prev) => (prev ? { ...prev, groups: [...prev.groups, group] } : prev));
      } else {
        await fsSetDoc('groups', id, {
          orgId: group.orgId,
          name: group.name,
          location: group.location,
          description: group.description,
          createdBy: group.createdBy,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await appendAuditLog('GROUP_CREATED', 'group', group.name, `Created group in ${group.location || 'workspace'}.`);
      pushToast('success', 'Group created', group.name);
    },
    [appendAuditLog, currentUser, dataset, isSandbox, pushToast]
  );

  const updateGroup = useCallback(
    async (id: string, name: string, location: string, description: string) => {
      if (!dataset) return;
      const cleanName = name.trim().slice(0, 80);
      const cleanLoc = location.trim().slice(0, 80);
      const cleanDesc = description.trim().slice(0, 240);
      if (isSandbox) {
        setDataset((prev) =>
          prev
            ? {
                ...prev,
                groups: prev.groups.map((g) =>
                  g.id === id ? { ...g, name: cleanName, location: cleanLoc, description: cleanDesc, updatedAt: new Date().toISOString() } : g
                ),
              }
            : prev
        );
      } else {
        await fsUpdateDoc('groups', id, {
          name: cleanName,
          location: cleanLoc,
          description: cleanDesc,
          updatedAt: serverTimestamp(),
        });
      }
      await appendAuditLog('GROUP_UPDATED', 'group', cleanName, 'Updated group metadata.');
      pushToast('success', 'Group updated', cleanName);
    },
    [appendAuditLog, dataset, isSandbox, pushToast]
  );

  const deleteGroup = useCallback(
    async (id: string) => {
      if (!dataset) return;
      const target = dataset.groups.find((g) => g.id === id);
      if (isSandbox) {
        setDataset((prev) =>
          prev
            ? {
                ...prev,
                groups: prev.groups.filter((g) => g.id !== id),
                users: prev.users.map((u) => (u.groupId === id ? { ...u, groupId: '' } : u)),
              }
            : prev
        );
      } else {
        await fsDeleteDoc('groups', id);
      }
      await appendAuditLog('GROUP_DELETED', 'group', target?.name ?? id, 'Removed group/lab.');
      pushToast('info', 'Group deleted', target?.name);
    },
    [appendAuditLog, dataset, isSandbox, pushToast]
  );

  const assignUserToGroup = useCallback(
    async (uid: string, groupId: string) => {
      if (!dataset) return;
      const user = dataset.users.find((u) => u.uid === uid);
      const groupName = dataset.groups.find((g) => g.id === groupId)?.name ?? 'Unassigned';
      if (isSandbox) {
        setDataset((prev) =>
          prev
            ? {
                ...prev,
                users: prev.users.map((u) => (u.uid === uid ? { ...u, groupId, updatedAt: new Date().toISOString() } : u)),
              }
            : prev
        );
      } else {
        await fsUpdateDoc('users', uid, { groupId, updatedAt: serverTimestamp() });
      }
      await appendAuditLog('USER_GROUP_ASSIGNED', 'user', user?.name ?? uid, `Assigned to ${groupName}.`);
      pushToast('success', 'Group updated', `${user?.name ?? 'User'} → ${groupName}`);
    },
    [appendAuditLog, dataset, isSandbox, pushToast]
  );

  // Users CRUD (Add single, Bulk CSV, Deactivate/Reactivate, Reset Password)
  const addSingleUser = useCallback(
    async (params: {
      name: string;
      email: string;
      memberId: string;
      password: string;
      role: UserRole;
      groupId: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!dataset) return { ok: false, error: 'No organization loaded.' };
      const email = params.email.trim().toLowerCase();
      if (dataset.users.some((u) => u.email.toLowerCase() === email)) {
        return { ok: false, error: 'A user with that email already exists in this workspace.' };
      }

      const now = new Date().toISOString();
      if (isSandbox) {
        const uid = makeDocId('usr');
        const user: UserProfile = {
          uid,
          orgId: dataset.organization.id,
          orgCode: dataset.organization.orgCode,
          groupId: params.groupId,
          name: params.name.trim().slice(0, 80),
          memberId: params.memberId.trim().slice(0, 40),
          email,
          role: params.role,
          status: 'active',
          online: false,
          streakDays: 0,
          totalFocusMinutes: 0,
          sessionsCompleted: 0,
          lastFocusDate: '',
          createdAt: now,
          updatedAt: now,
        };
        setDataset((prev) => (prev ? { ...prev, users: [...prev.users, user] } : prev));
        await appendAuditLog('USER_CREATED', 'user', user.name, `Provisioned ${user.role} (${user.email}).`);
        pushToast('success', 'User added', `${user.name} (${user.email})`);
        return { ok: true };
      }

      try {
        const createdUid = await createSecondaryUserAuthAccount(email, params.password, params.name);
        await fsSetDoc('users', createdUid, {
          uid: createdUid,
          orgId: dataset.organization.id,
          orgCode: dataset.organization.orgCode,
          groupId: params.groupId,
          name: params.name.trim().slice(0, 80),
          memberId: params.memberId.trim().slice(0, 40),
          email: email.slice(0, 160),
          role: params.role,
          status: 'active',
          online: false,
          streakDays: 0,
          totalFocusMinutes: 0,
          sessionsCompleted: 0,
          lastFocusDate: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await appendAuditLog('USER_CREATED', 'user', params.name.trim(), `Provisioned ${params.role} (${email}).`);
        pushToast('success', 'User provisioned', `${params.name.trim()} can now sign in with Org Code ${dataset.organization.orgCode}.`);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Failed to create Firebase user.' };
      }
    },
    [appendAuditLog, dataset, isSandbox, pushToast]
  );

  const bulkImportUsers = useCallback(
    async (rows: ParsedCsvUserRow[], defaultPassword: string): Promise<{ imported: number; skipped: number }> => {
      if (!dataset) return { imported: 0, skipped: rows.length };
      let imported = 0;
      let skipped = 0;
      for (const row of rows) {
        if (row.error) {
          skipped++;
          continue;
        }
        const res = await addSingleUser({
          name: row.name,
          email: row.email,
          memberId: row.memberId,
          password: defaultPassword,
          role: row.role,
          groupId: row.groupId,
        });
        if (res.ok) imported++;
        else skipped++;
      }
      if (imported > 0) {
        await appendAuditLog('USERS_BULK_IMPORTED', 'user', `${imported} members`, `Bulk CSV import (${imported} added, ${skipped} skipped).`);
      }
      return { imported, skipped };
    },
    [addSingleUser, appendAuditLog, dataset]
  );

  const toggleUserStatus = useCallback(
    async (uid: string) => {
      if (!dataset || !currentUser) return;
      if (uid === currentUser.uid) {
        pushToast('error', 'Action blocked', 'You cannot deactivate your own active administrator account.');
        return;
      }
      const target = dataset.users.find((u) => u.uid === uid);
      if (!target) return;
      const nextStatus = target.status === 'active' ? 'deactivated' : 'active';
      if (isSandbox) {
        setDataset((prev) =>
          prev
            ? {
                ...prev,
                users: prev.users.map((u) =>
                  u.uid === uid ? { ...u, status: nextStatus, online: nextStatus === 'active' ? u.online : false, updatedAt: new Date().toISOString() } : u
                ),
              }
            : prev
        );
      } else {
        await fsUpdateDoc('users', uid, {
          status: nextStatus,
          online: nextStatus === 'active' ? target.online : false,
          updatedAt: serverTimestamp(),
        });
      }
      await appendAuditLog(
        nextStatus === 'deactivated' ? 'USER_DEACTIVATED' : 'USER_REACTIVATED',
        'user',
        target.name,
        `Changed account status to ${nextStatus}.`
      );
      pushToast('info', `User ${nextStatus}`, target.name);
    },
    [appendAuditLog, currentUser, dataset, isSandbox, pushToast]
  );

  const resetUserPassword = useCallback(
    async (user: UserProfile) => {
      if (!isSandbox) {
        try {
          await sendPasswordResetEmail(auth, user.email);
        } catch (err) {
          pushToast('error', 'Reset failed', err instanceof Error ? err.message : 'Unable to send password reset email.');
          return;
        }
      }
      await appendAuditLog('USER_PASSWORD_RESET', 'user', user.name, `Issued password reset email to ${user.email}.`);
      pushToast('success', 'Password reset sent', `Reset instructions prepared for ${user.email}`);
    },
    [appendAuditLog, isSandbox, pushToast]
  );

  // Block Rules CRUD (respecting Strict Lock)
  const createRule = useCallback(
    async (params: { groupId: string; type: RuleType; value: string; domains?: string[]; mode: RuleMode }) => {
      if (!dataset || !currentUser) return;
      const cleanVal = params.type === 'website' ? normalizeDomain(params.value) : params.value.trim().toLowerCase();
      if (!cleanVal) {
        pushToast('error', 'Invalid rule value', 'Enter a valid domain, category, or keyword.');
        return;
      }
      const cleanDomains = Array.isArray(params.domains)
        ? [
            ...new Set(
              params.domains
                .map((item) => (params.type === 'keyword' ? item.trim().toLowerCase() : normalizeDomain(item)))
                .filter(Boolean)
            ),
          ].slice(0, 50)
        : undefined;

      const id = makeDocId('rule');
      const now = new Date().toISOString();
      const rule: BlockRule = {
        id,
        orgId: dataset.organization.id,
        groupId: params.groupId,
        type: params.type,
        value: cleanVal.slice(0, 120),
        ...(cleanDomains && cleanDomains.length > 0 ? { domains: cleanDomains } : {}),
        mode: params.mode,
        enabled: true,
        createdBy: currentUser.uid,
        createdAt: now,
        updatedAt: now,
      };
      if (isSandbox) {
        setDataset((prev) => (prev ? { ...prev, rules: [rule, ...prev.rules] } : prev));
      } else {
        const fsPayload: Record<string, unknown> = {
          orgId: rule.orgId,
          groupId: rule.groupId,
          type: rule.type,
          value: rule.value,
          mode: rule.mode,
          enabled: true,
          createdBy: rule.createdBy,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (cleanDomains && cleanDomains.length > 0) {
          fsPayload.domains = cleanDomains;
        }
        await fsSetDoc('rules', id, fsPayload);
      }
      const auditCount = cleanDomains && cleanDomains.length > 1 ? ` (${cleanDomains.length} domains)` : '';
      await appendAuditLog('RULE_CREATED', 'rule', rule.value, `Added ${rule.mode} rule (${rule.type})${auditCount} for ${rule.groupId}.`);
      pushToast('success', 'Block rule saved', `${rule.mode.toUpperCase()}: ${rule.value}${auditCount}`);
    },
    [appendAuditLog, currentUser, dataset, isSandbox, pushToast]
  );

  const updateRule = useCallback(
    async (ruleId: string, updates: Partial<Pick<BlockRule, 'groupId' | 'type' | 'value' | 'domains' | 'mode' | 'enabled'>>) => {
      if (!dataset) return;
      const existing = dataset.rules.find((r) => r.id === ruleId);
      if (!existing) return;
      const lock = getStrictLockStatusForGroup(existing.groupId, dataset.sessions, dataset.schedules);
      if (lock.locked) {
        pushToast('error', 'Strict Lock active', lock.reason);
        return;
      }
      const targetType = updates.type ?? existing.type;
      const nextValue =
        updates.value !== undefined
          ? targetType === 'website' || targetType === 'whitelist'
            ? normalizeDomain(updates.value)
            : updates.value.trim().toLowerCase()
          : existing.value;

      const nextDomains =
        updates.domains !== undefined
          ? [
              ...new Set(
                updates.domains
                  .map((item) => (targetType === 'keyword' ? item.trim().toLowerCase() : normalizeDomain(item)))
                  .filter(Boolean)
              ),
            ].slice(0, 50)
          : existing.domains;

      if (isSandbox) {
        setDataset((prev) =>
          prev
            ? {
                ...prev,
                rules: prev.rules.map((r) =>
                  r.id === ruleId
                    ? {
                        ...r,
                        ...updates,
                        value: nextValue,
                        ...(nextDomains !== undefined ? { domains: nextDomains } : {}),
                        updatedAt: new Date().toISOString(),
                      }
                    : r
                ),
              }
            : prev
        );
      } else {
        const fsPayload: Record<string, unknown> = {
          ...updates,
          value: nextValue,
          updatedAt: serverTimestamp(),
        };
        if (nextDomains !== undefined) {
          fsPayload.domains = nextDomains;
        }
        await fsUpdateDoc('rules', ruleId, fsPayload);
      }
      await appendAuditLog('RULE_UPDATED', 'rule', nextValue, 'Updated rule configuration.');
      pushToast('success', 'Rule updated', nextValue);
    },
    [appendAuditLog, dataset, isSandbox, pushToast]
  );

  const deleteRule = useCallback(
    async (ruleId: string) => {
      if (!dataset) return;
      const existing = dataset.rules.find((r) => r.id === ruleId);
      if (!existing) return;
      const lock = getStrictLockStatusForGroup(existing.groupId, dataset.sessions, dataset.schedules);
      if (lock.locked) {
        pushToast('error', 'Strict Lock active', lock.reason);
        return;
      }
      if (isSandbox) {
        setDataset((prev) => (prev ? { ...prev, rules: prev.rules.filter((r) => r.id !== ruleId) } : prev));
      } else {
        await fsDeleteDoc('rules', ruleId);
      }
      await appendAuditLog('RULE_DELETED', 'rule', existing.value, 'Removed rule.');
      pushToast('info', 'Rule deleted', existing.value);
    },
    [appendAuditLog, dataset, isSandbox, pushToast]
  );

  // Schedules CRUD
  const createSchedule = useCallback(
    async (params: {
      groupId: string;
      name: string;
      days: number[];
      startTime: string;
      endTime: string;
      strictLock: boolean;
    }) => {
      if (!dataset || !currentUser) return;
      const id = makeDocId('sch');
      const now = new Date().toISOString();
      const sch: Schedule = {
        id,
        orgId: dataset.organization.id,
        groupId: params.groupId,
        name: params.name.trim().slice(0, 80),
        days: [...new Set(params.days)].sort((a, b) => a - b),
        startTime: params.startTime,
        endTime: params.endTime,
        timezone: dataset.organization.timezone ?? 'Asia/Kolkata',
        strictLock: params.strictLock,
        enabled: true,
        createdBy: currentUser.uid,
        createdAt: now,
        updatedAt: now,
      };
      if (isSandbox) {
        setDataset((prev) => (prev ? { ...prev, schedules: [...prev.schedules, sch] } : prev));
      } else {
        await fsSetDoc('schedules', id, {
          orgId: sch.orgId,
          groupId: sch.groupId,
          name: sch.name,
          days: sch.days,
          startTime: sch.startTime,
          endTime: sch.endTime,
          timezone: sch.timezone,
          strictLock: sch.strictLock,
          enabled: true,
          createdBy: sch.createdBy,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await appendAuditLog('SCHEDULE_CREATED', 'schedule', sch.name, `${sch.startTime}–${sch.endTime} IST (${sch.strictLock ? 'Strict Lock' : 'Standard'}).`);
      pushToast('success', 'Schedule created', sch.name);
    },
    [appendAuditLog, currentUser, dataset, isSandbox, pushToast]
  );

  const toggleSchedule = useCallback(
    async (scheduleId: string) => {
      if (!dataset) return;
      const sch = dataset.schedules.find((s) => s.id === scheduleId);
      if (!sch) return;
      const lock = getStrictLockStatusForGroup(sch.groupId, dataset.sessions, [sch]);
      if (lock.locked && sch.enabled) {
        pushToast('error', 'Strict Lock active', 'Cannot disable an active Strict Lock schedule before its end time.');
        return;
      }
      const nextEnabled = !sch.enabled;
      if (isSandbox) {
        setDataset((prev) =>
          prev
            ? {
                ...prev,
                schedules: prev.schedules.map((s) =>
                  s.id === scheduleId ? { ...s, enabled: nextEnabled, updatedAt: new Date().toISOString() } : s
                ),
              }
            : prev
        );
      } else {
        await fsUpdateDoc('schedules', scheduleId, { enabled: nextEnabled, updatedAt: serverTimestamp() });
      }
      await appendAuditLog('SCHEDULE_TOGGLED', 'schedule', sch.name, `${nextEnabled ? 'Enabled' : 'Paused'} schedule.`);
      pushToast('info', `Schedule ${nextEnabled ? 'enabled' : 'paused'}`, sch.name);
    },
    [appendAuditLog, dataset, isSandbox, pushToast]
  );

  const deleteSchedule = useCallback(
    async (scheduleId: string) => {
      if (!dataset) return;
      const sch = dataset.schedules.find((s) => s.id === scheduleId);
      if (!sch) return;
      const lock = getStrictLockStatusForGroup(sch.groupId, dataset.sessions, [sch]);
      if (lock.locked) {
        pushToast('error', 'Strict Lock active', 'Cannot delete a Strict Lock schedule while its window is active.');
        return;
      }
      if (isSandbox) {
        setDataset((prev) => (prev ? { ...prev, schedules: prev.schedules.filter((s) => s.id !== scheduleId) } : prev));
      } else {
        await fsDeleteDoc('schedules', scheduleId);
      }
      await appendAuditLog('SCHEDULE_DELETED', 'schedule', sch.name, 'Removed schedule.');
      pushToast('info', 'Schedule deleted', sch.name);
    },
    [appendAuditLog, dataset, isSandbox, pushToast]
  );

  // Lab Sessions
  const startLabSession = useCallback(
    async (params: { groupId: string; title: string; durationMinutes: number; strictLock: boolean }) => {
      if (!dataset || !currentUser) return;
      const id = makeDocId('sess');
      const nowDate = new Date();
      const endsDate = new Date(nowDate.getTime() + params.durationMinutes * 60000);
      const sess: LabSession = {
        id,
        orgId: dataset.organization.id,
        groupId: params.groupId,
        title: params.title.trim().slice(0, 100),
        durationMinutes: params.durationMinutes,
        strictLock: params.strictLock,
        status: 'active',
        startedBy: currentUser.uid,
        startedAt: nowDate.toISOString(),
        endsAt: endsDate.toISOString(),
        endedAt: '',
        updatedAt: nowDate.toISOString(),
      };
      if (isSandbox) {
        setDataset((prev) => (prev ? { ...prev, sessions: [sess, ...prev.sessions] } : prev));
      } else {
        await fsSetDoc('sessions', id, {
          orgId: sess.orgId,
          groupId: sess.groupId,
          title: sess.title,
          durationMinutes: sess.durationMinutes,
          strictLock: sess.strictLock,
          status: 'active',
          startedBy: sess.startedBy,
          startedAt: serverTimestamp(),
          endsAt: Timestamp.fromDate(endsDate),
          endedAt: '',
          updatedAt: serverTimestamp(),
        });
      }
      await appendAuditLog('SESSION_STARTED', 'session', sess.title, `Started ${sess.durationMinutes}m session (${sess.strictLock ? 'Strict Lock ON' : 'Standard'}).`);
      pushToast('success', 'Lab session started', `${sess.title} (${sess.durationMinutes} min)`);
    },
    [appendAuditLog, currentUser, dataset, isSandbox, pushToast]
  );

  const endLabSession = useCallback(
    async (sessionId: string) => {
      if (!dataset) return;
      const sess = dataset.sessions.find((s) => s.id === sessionId);
      if (!sess) return;
      if (sess.strictLock && Date.parse(sess.endsAt) > Date.now()) {
        pushToast('error', 'Strict Lock active', 'This session is locked until its countdown ends.');
        return;
      }
      const nowIso = new Date().toISOString();
      if (isSandbox) {
        setDataset((prev) =>
          prev
            ? {
                ...prev,
                sessions: prev.sessions.map((s) =>
                  s.id === sessionId ? { ...s, status: 'ended', endedAt: nowIso, updatedAt: nowIso } : s
                ),
              }
            : prev
        );
      } else {
        await fsUpdateDoc('sessions', sessionId, {
          status: 'ended',
          endedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await appendAuditLog('SESSION_ENDED', 'session', sess.title, 'Ended lab focus session.');
      pushToast('info', 'Session ended', sess.title);
    },
    [appendAuditLog, dataset, isSandbox, pushToast]
  );

  // Whitelist Mode & Organization Settings
  const toggleWhitelistMode = useCallback(
    async (enabled: boolean) => {
      if (!dataset) return;
      if (isSandbox) {
        setDataset((prev) =>
          prev ? { ...prev, organization: { ...prev.organization, whitelistMode: enabled, updatedAt: new Date().toISOString() } } : prev
        );
      } else {
        await fsUpdateDoc('organizations', dataset.organization.id, {
          whitelistMode: enabled,
          updatedAt: serverTimestamp(),
        });
      }
      await appendAuditLog('WHITELIST_TOGGLED', 'organization', dataset.organization.name, `Turned Whitelist Mode ${enabled ? 'ON' : 'OFF'}.`);
      pushToast('success', `Whitelist Mode ${enabled ? 'Enabled' : 'Disabled'}`, enabled ? 'Only approved domains are accessible.' : 'Standard block rules are in effect.');
    },
    [appendAuditLog, dataset, isSandbox, pushToast]
  );

  const updateWhitelistDomains = useCallback(
    async (domains: string[]) => {
      if (!dataset) return;
      const clean = [...new Set(domains.map(normalizeDomain).filter(Boolean))].slice(0, 50);
      if (isSandbox) {
        setDataset((prev) =>
          prev ? { ...prev, organization: { ...prev.organization, allowedDomains: clean, updatedAt: new Date().toISOString() } } : prev
        );
      } else {
        await fsUpdateDoc('organizations', dataset.organization.id, {
          allowedDomains: clean,
          updatedAt: serverTimestamp(),
        });
      }
      await appendAuditLog('WHITELIST_UPDATED', 'organization', `${clean.length} domains`, 'Updated approved whitelist domains.');
      pushToast('success', 'Allowed domains updated', `${clean.length} domains active`);
    },
    [appendAuditLog, dataset, isSandbox, pushToast]
  );

  const updateOrgSettings = useCallback(
    async (updates: Partial<Pick<Organization, 'name' | 'defaultPomodoroMinutes' | 'defaultBreakMinutes' | 'strictLockDefault' | 'blockedMessage'>>) => {
      if (!dataset) return;
      if (isSandbox) {
        setDataset((prev) =>
          prev ? { ...prev, organization: { ...prev.organization, ...updates, updatedAt: new Date().toISOString() } } : prev
        );
      } else {
        await fsUpdateDoc('organizations', dataset.organization.id, {
          ...updates,
          updatedAt: serverTimestamp(),
        });
      }
      await appendAuditLog('SETTINGS_UPDATED', 'organization', updates.name ?? dataset.organization.name, 'Updated workspace settings.');
      pushToast('success', 'Settings saved');
    },
    [appendAuditLog, dataset, isSandbox, pushToast]
  );

  const seedMoreDemoData = useCallback(async () => {
    if (!dataset || !currentUser) return;
    if (isSandbox) {
      const restored = resetIndiaSandboxOrg(dataset.organization.id);
      setDataset(restored);
      pushToast('success', 'Demo data reset', `Restored ${restored.organization.orgCode} seed dataset.`);
      return;
    }
    await seedOrgFromIndiaJsonToFirestore(dataset.organization.id, {
      actorUid: currentUser.uid,
      actorName: currentUser.name,
      forceReset: true,
    });
    pushToast('success', 'Demo data reset', 'Restored Indian seed dataset in Firestore.');
  }, [currentUser, dataset, isSandbox, pushToast]);

  // Unblock Requests (Submit by User + Approve/Deny by Admin)
  const submitUnblockRequest = useCallback(
    async (domainInput: string, reason: string) => {
      if (!dataset || !currentUser) return;
      const domain = normalizeDomain(domainInput);
      if (!domain) {
        pushToast('error', 'Invalid domain', 'Enter a valid domain such as nptel.ac.in.');
        return;
      }
      const id = makeDocId('req');
      const now = new Date().toISOString();
      const req: UnblockRequest = {
        id,
        orgId: dataset.organization.id,
        groupId: currentUser.groupId || 'all',
        userId: currentUser.uid,
        userName: currentUser.name,
        domain: domain.slice(0, 140),
        reason: reason.trim().slice(0, 320),
        status: 'pending',
        reviewedBy: '',
        reviewNote: '',
        createdAt: now,
        updatedAt: now,
      };
      if (isSandbox) {
        setDataset((prev) => (prev ? { ...prev, unblockRequests: [req, ...prev.unblockRequests] } : prev));
      } else {
        await fsSetDoc('unblockRequests', id, {
          orgId: req.orgId,
          groupId: req.groupId,
          userId: req.userId,
          userName: req.userName,
          domain: req.domain,
          reason: req.reason,
          status: 'pending',
          reviewedBy: '',
          reviewNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      pushToast('success', 'Unblock request submitted', `${domain} sent to your administrator.`);
    },
    [currentUser, dataset, isSandbox, pushToast]
  );

  const reviewUnblockRequest = useCallback(
    async (requestId: string, decision: 'approved' | 'denied', reviewNote: string, addAllowRule: boolean) => {
      if (!dataset || !currentUser) return;
      const req = dataset.unblockRequests.find((r) => r.id === requestId);
      if (!req) return;
      const now = new Date().toISOString();
      if (isSandbox) {
        setDataset((prev) =>
          prev
            ? {
                ...prev,
                unblockRequests: prev.unblockRequests.map((r) =>
                  r.id === requestId
                    ? { ...r, status: decision, reviewedBy: currentUser.uid, reviewNote, updatedAt: now }
                    : r
                ),
              }
            : prev
        );
      } else {
        await fsUpdateDoc('unblockRequests', requestId, {
          status: decision,
          reviewedBy: currentUser.uid,
          reviewNote: reviewNote.trim().slice(0, 240),
          updatedAt: serverTimestamp(),
        });
      }

      if (decision === 'approved' && addAllowRule) {
        if (dataset.organization.whitelistMode && !dataset.organization.allowedDomains.includes(req.domain)) {
          await updateWhitelistDomains([...dataset.organization.allowedDomains, req.domain]);
        } else {
          await createRule({
            groupId: req.groupId || 'all',
            type: 'website',
            value: req.domain,
            mode: 'allow',
          });
        }
      }

      await appendAuditLog(
        decision === 'approved' ? 'UNBLOCK_APPROVED' : 'UNBLOCK_DENIED',
        'unblockRequest',
        req.domain,
        `${decision === 'approved' ? 'Approved' : 'Denied'} request from ${req.userName}.`
      );
      pushToast('success', `Request ${decision}`, req.domain);
    },
    [appendAuditLog, createRule, currentUser, dataset, isSandbox, pushToast, updateWhitelistDomains]
  );

  // Announcements
  const createAnnouncement = useCallback(
    async (groupId: string, title: string, message: string, priority: AnnouncementPriority) => {
      if (!dataset || !currentUser) return;
      const id = makeDocId('ann');
      const ann: Announcement = {
        id,
        orgId: dataset.organization.id,
        groupId,
        title: title.trim().slice(0, 100),
        message: message.trim().slice(0, 500),
        priority,
        authorId: currentUser.uid,
        authorName: currentUser.name,
        createdAt: new Date().toISOString(),
      };
      if (isSandbox) {
        setDataset((prev) => (prev ? { ...prev, announcements: [ann, ...prev.announcements] } : prev));
      } else {
        await fsSetDoc('announcements', id, {
          orgId: ann.orgId,
          groupId: ann.groupId,
          title: ann.title,
          message: ann.message,
          priority: ann.priority,
          authorId: ann.authorId,
          authorName: ann.authorName,
          createdAt: serverTimestamp(),
        });
      }
      await appendAuditLog('ANNOUNCEMENT_POSTED', 'announcement', ann.title, `Broadcast to ${groupId === 'all' ? 'all groups' : groupId}.`);
      pushToast('success', 'Announcement sent', ann.title);
    },
    [appendAuditLog, currentUser, dataset, isSandbox, pushToast]
  );

  const deleteAnnouncement = useCallback(
    async (id: string) => {
      if (!dataset) return;
      const ann = dataset.announcements.find((a) => a.id === id);
      if (isSandbox) {
        setDataset((prev) => (prev ? { ...prev, announcements: prev.announcements.filter((a) => a.id !== id) } : prev));
      } else {
        await fsDeleteDoc('announcements', id);
      }
      await appendAuditLog('ANNOUNCEMENT_DELETED', 'announcement', ann?.title ?? id, 'Deleted announcement.');
      pushToast('info', 'Announcement removed');
    },
    [appendAuditLog, dataset, isSandbox, pushToast]
  );

  // User Pomodoro & Blocked Simulation Logging
  const logPomodoroSession = useCallback(
    async (durationMinutes: number, mode: FocusMode, strictLocked: boolean) => {
      if (!dataset || !currentUser) return;
      const id = makeDocId('fl');
      const now = new Date().toISOString();
      const todayStr = getTodayIstIsoDate();
      const isNewDay = currentUser.lastFocusDate !== todayStr;
      const nextStreak = isNewDay ? currentUser.streakDays + 1 : Math.max(1, currentUser.streakDays);
      const nextMinutes = currentUser.totalFocusMinutes + durationMinutes;
      const nextSessions = currentUser.sessionsCompleted + 1;

      const log: FocusLog = {
        id,
        orgId: dataset.organization.id,
        groupId: currentUser.groupId || 'all',
        userId: currentUser.uid,
        userName: currentUser.name,
        durationMinutes,
        mode,
        strictLocked,
        completed: true,
        createdAt: now,
      };

      if (isSandbox) {
        setDataset((prev) =>
          prev
            ? {
                ...prev,
                focusLogs: [log, ...prev.focusLogs],
                users: prev.users.map((u) =>
                  u.uid === currentUser.uid
                    ? {
                        ...u,
                        totalFocusMinutes: nextMinutes,
                        sessionsCompleted: nextSessions,
                        streakDays: nextStreak,
                        lastFocusDate: todayStr,
                        updatedAt: now,
                      }
                    : u
                ),
              }
            : prev
        );
        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                totalFocusMinutes: nextMinutes,
                sessionsCompleted: nextSessions,
                streakDays: nextStreak,
                lastFocusDate: todayStr,
              }
            : prev
        );
      } else {
        await fsSetDoc('focusLogs', id, {
          orgId: log.orgId,
          groupId: log.groupId,
          userId: log.userId,
          userName: log.userName,
          durationMinutes: log.durationMinutes,
          mode: log.mode,
          strictLocked: log.strictLocked,
          completed: true,
          createdAt: serverTimestamp(),
        });
        try {
          await updateDoc(doc(db, 'users', currentUser.uid), {
            totalFocusMinutes: nextMinutes,
            sessionsCompleted: nextSessions,
            streakDays: nextStreak,
            lastFocusDate: todayStr,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
        }
      }
      pushToast('success', 'Focus session saved', `+${durationMinutes} minutes logged to Firestore.`);
    },
    [currentUser, dataset, isSandbox, pushToast]
  );

  const testAndLogUrlAttempt = useCallback(
    async (rawUrl: string, personalBlockedDomains: string[] = []) => {
      if (!dataset || !currentUser) return null;
      const result = evaluateUrlAgainstPolicies(
        rawUrl,
        dataset.organization,
        dataset.rules,
        currentUser.groupId || 'all',
        personalBlockedDomains
      );
      if (result.blocked) {
        const id = makeDocId('blog');
        const log: BlockLog = {
          id,
          orgId: dataset.organization.id,
          groupId: currentUser.groupId || 'all',
          userId: currentUser.uid,
          userName: currentUser.name,
          url: rawUrl.trim().slice(0, 300),
          domain: result.domain.slice(0, 120),
          ruleLabel: result.matchedRule.slice(0, 120),
          source: 'web',
          createdAt: new Date().toISOString(),
        };
        if (isSandbox) {
          setDataset((prev) => (prev ? { ...prev, blockLogs: [log, ...prev.blockLogs] } : prev));
        } else {
          await fsSetDoc('blockLogs', id, {
            orgId: log.orgId,
            groupId: log.groupId,
            userId: log.userId,
            userName: log.userName,
            url: log.url,
            domain: log.domain,
            ruleLabel: log.ruleLabel,
            source: 'web',
            createdAt: serverTimestamp(),
          });
        }
        pushToast('error', `Blocked: ${result.domain}`, result.reason);
      } else if (result.domain) {
        pushToast('success', `Allowed: ${result.domain}`, result.reason);
      }
      return result;
    },
    [currentUser, dataset, isSandbox, pushToast]
  );

  return {
    theme,
    toggleTheme,
    route,
    navigate,
    authReady,
    authBusy,
    isSandbox,
    pendingGoogleOrgSetup,
    currentUser,
    dataset,
    toasts,
    dismissToast,
    pushToast,
    enterDemoSandbox,
    switchSandboxRole,
    signInAdmin,
    signUpAdmin,
    signInAdminWithGoogle,
    completeGoogleOrgCreation,
    sendAdminPasswordReset,
    signInMember,
    logout,
    createGroup,
    updateGroup,
    deleteGroup,
    assignUserToGroup,
    addSingleUser,
    bulkImportUsers,
    toggleUserStatus,
    resetUserPassword,
    createRule,
    updateRule,
    deleteRule,
    createSchedule,
    toggleSchedule,
    deleteSchedule,
    startLabSession,
    endLabSession,
    toggleWhitelistMode,
    updateWhitelistDomains,
    updateOrgSettings,
    seedMoreDemoData,
    submitUnblockRequest,
    reviewUnblockRequest,
    createAnnouncement,
    deleteAnnouncement,
    logPomodoroSession,
    testAndLogUrlAttempt,
  };
}
