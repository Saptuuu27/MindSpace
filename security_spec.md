# MindSpace Security Specification (Phase 0)

## 1. Data Invariants
1. **Multi-Tenant Organization Isolation**: Every organizational record (`groups`, `rules`, `schedules`, `sessions`, `blockLogs`, `unblockRequests`, `auditLogs`, `announcements`, `focusLogs`) belongs to an existing `orgId`, and only active members of that `orgId` (`users/{uid}.orgId == orgId && users/{uid}.status == 'active'`) may read within that organization. Cross-organization access is always denied.
2. **Role-Based Access Control (RBAC) & No Self-Privilege Escalation**: Roles (`admin`, `user`) live in `users/{uid}` and are never read from client-modifiable claims. A standard `user` cannot create or mutate `groups`, `rules`, `schedules`, `sessions`, `announcements`, `auditLogs`, or other users' profiles, and cannot alter their own `role`, `status`, `orgId`, or `groupId`.
3. **Immutable Ownership & Temporal Integrity**: Creation timestamps (`createdAt`, `startedAt`) must equal `request.time`. Update timestamps (`updatedAt`) must equal `request.time`. `orgId`, `createdBy`, `startedBy`, `userId`, and `createdAt` are immutable after creation.
4. **PII Isolation & Deactivated User Gate**: `users` documents containing `email` are readable only by the profile owner or an active `admin` of the same organization. Any user with `status == 'deactivated'` loses all read/write access to org collections immediately.
5. **Strict Bounded Fields & Key Allowlists**: Every document creation enforces `keys().hasAll(...) && keys().hasOnly(...)` and bounded string/array sizes (`<= 50` allowed domains, `<= 7` schedule days). Every update enforces `isValid[Entity](incoming())` and action-scoped `affectedKeys().hasOnly(...)`.
6. **Terminal State & Audit Immutability**: Once an `unblockRequest` transitions from `'pending'` to `'approved'` or `'denied'`, non-admin clients cannot alter it. `auditLogs` are append-only (`update` and `delete` forbidden).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Read/Write**: User in `org_a` attempts `list` or `create` on `rules` with `orgId: "org_b"` -> `PERMISSION_DENIED`.
2. **Self-Role Escalation on Profile Update**: User with `role: "user"` calls `updateDoc(users/{uid}, { role: "admin" })` -> `PERMISSION_DENIED`.
3. **Shadow Ghost Field Injection**: Admin or user includes `{ isSuperAdmin: true }` in a `rules` or `unblockRequests` payload -> `PERMISSION_DENIED` (`hasOnly` rejects unknown keys).
4. **Unauthenticated Org Enumeration**: Unauthenticated caller runs `getDocs(collection(db, "organizations"))` or `orgCodes` -> `PERMISSION_DENIED`.
5. **Rule Forgery by Student/Employee**: User with `role: "user"` attempts `addDoc(rules, { orgId, type: "website", value: "youtube.com", ... })` -> `PERMISSION_DENIED`.
6. **Identity Spoofing on Unblock Request**: User A creates `unblockRequests` with `userId: "user_b"` -> `PERMISSION_DENIED` (`incoming().userId == request.auth.uid` fails).
7. **Timestamp Forgery**: Caller submits `createdAt: new Date("2020-01-01")` instead of `serverTimestamp()` -> `PERMISSION_DENIED` (`createdAt == request.time` fails).
8. **ID Poisoning**: Caller attempts `setDoc(doc(db, "groups", "bad/../../id$" + "x".repeat(200)), ...)` -> `PERMISSION_DENIED` (`isValidId` fails).
9. **Deactivated Account Access**: User with `users/{uid}.status == "deactivated"` attempts to read `rules` or submit `focusLogs` -> `PERMISSION_DENIED`.
10. **Audit Log Tampering**: Even an org admin attempts `updateDoc` or `deleteDoc` on `auditLogs/{id}` -> `PERMISSION_DENIED`.
11. **Unbounded Array / Resource Exhaustion**: Admin attempts to save `allowedDomains` with 100 strings or a `blockedMessage` of 5,000 characters -> `PERMISSION_DENIED`.
12. **Email Spoof / Unverified Bootstrap Bypass**: Caller claims admin access via unverified token email (`email_verified: false`) -> `PERMISSION_DENIED`.
