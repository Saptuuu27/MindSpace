# MindSpace — Institutional Focus & Website Governance Platform

**MindSpace** is a multi-tenant focus management and website-blocking platform purpose-built for **university computer labs** and **enterprise office teams**. It pairs an administrative policy console, a student/employee focus workspace with customizable block durations, and a **Manifest V3 Chrome Extension** backed by Firebase Authentication and Cloud Firestore.

---

## Core Features

### Administrator Console (Teachers & IT Managers)
- **Live Overview & Analytics**: Real-time online roster count, active lab sessions, blocked attempts today, and focus-hour metrics.
- **Groups / Computer Labs & Roster**: Create/edit/delete lab groups, assign members, provision single users, or bulk-import via CSV.
- **Block Rules & Extra Apps**: Block or allow by website domain, curated category (`Social Media`, `Video & Streaming`, `Games`, `Shopping & Food`, `Cricket & Entertainment`, `AI Chat Tools`), URL keyword, or study/work whitelist—plus one-click **Extra Apps** toggles (`Instagram`, `YouTube`, `WhatsApp Web`, `Hotstar`, `Flipkart`, `Cricbuzz`, `ShareChat`, `BGMI`, `ChatGPT`, `Reddit`) and multi-domain lists.
- **IST Schedules & Timed Lab Sessions**: Recurring weekday/time windows (`Asia/Kolkata`, `IST`) and on-demand lab sessions with custom durations (`1–480 min`).
- **Strict Lock & Whitelist Mode**: Lock active rules and sessions until the timer expires; optionally restrict browsers strictly to approved academic/work domains (`nptel.ac.in`, `swayam.gov.in`, etc.).
- **Governance**: Approve/deny student unblock requests, inspect immutable audit logs, broadcast group announcements, and export CSV reports.

### Student / Employee Workspace
- **Customizable Focus Timer**: Pomodoro (`25m`), Deep Study (`50m`), Sprint (`15m`), or **Custom Duration (`1–240 min`)** with optional Strict Lock and automatic completion logging to Firestore.
- **Personal Custom Blocker & Extra Apps**: Give users full freedom to toggle extra apps or enter any custom domains and set their own **Custom Block Duration (`1–480 min`)** with an optional personal Strict Lock countdown.
- **Real-Time Policy & Custom Blocker Tester**: Check any URL against active organization rules, whitelist mode, and the user's Personal Custom Blocker.
- **Unblock Requests & Announcements**: Submit exception requests with justification directly to administrators and read priority lab notices.

### Enforcement Engine (`chrome-extension/`)
- **Chrome Manifest V3 Extension**: Authenticates members via Organization Code + credentials, syncs rules/schedules/sessions from Firestore, enforces URL blocks via `declarativeNetRequest`, shows a custom **Blocked by MindSpace** screen, queues offline block logs, and respects Strict Lock during active windows.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Motion |
| **Typography & Theme** | `Playfair Display` + `Plus Jakarta Sans` + `JetBrains Mono`, Warm Sand Parchment & Deep Crimson Light/Dark UI |
| **Backend & Auth** | Firebase Authentication, Cloud Firestore (Enterprise multi-tenant schema + hardened rules) |
| **Browser Enforcement** | Chrome Extension Manifest V3 (`declarativeNetRequest`, `alarms`, `storage`, `webNavigation`) |
| **Security & Testing** | Node built-in test runner (`node:test`) via `tsx`, `@firebase/eslint-plugin-security-rules`, TypeScript (`tsc --noEmit`) |
| **Tooling & Secrets** | `dotenv` (`.env.local`), `scripts/seedFirestore.ts`, `scripts/syncExtensionEnv.ts` |

---

## Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Web Platform (React 19 + Vite + Tailwind CSS v4)"]
        LP["Landing & Auth Pages<br/>(Admin Sign-In / Member Org-Code Login)"]
        AD["Admin Console<br/>(Overview, Groups, Users, Extra-App Block Rules,<br/>IST Schedules, Lab Sessions, Whitelist, Audit, Reports)"]
        UD["Student / Employee Workspace<br/>(Custom-Duration Pomodoro, Personal Custom Blocker,<br/>Policy Tester, Unblock Requests)"]
    end

    subgraph Ext["Chrome Extension (Manifest V3 — chrome-extension/)"]
        SW["Background Service Worker<br/>(1-min Sync Alarm + Offline Rule Cache)"]
        DNR["declarativeNetRequest Engine<br/>(Website, Multi-Domain, Category, Keyword, Whitelist)"]
        BLK["blocked.html + Popup UI<br/>(Strict Lock Guard & Unblock Request Form)"]
    end

    subgraph Secrets["Environment & CLI Tooling (Git-Ignored Secrets)"]
        ENV[".env.local<br/>(VITE_FIREBASE_* & MINDSPACE_SEED_*)"]
        SYNC["npm run sync:ext<br/>(Generates chrome-extension/firebase-config.js)"]
        SEED["npm run seed<br/>(Loads mindspace_india_seed_data.json)"]
    end

    subgraph Firebase["Firebase Cloud Backend"]
        AUTH["Firebase Authentication<br/>(Email/Password + Google OAuth)"]
        FS["Cloud Firestore + Hardened Rules<br/>organizations · orgCodes · users · groups · rules<br/>schedules · sessions · blockLogs · unblockRequests<br/>auditLogs · announcements · focusLogs"]
    end

    LP --> AUTH
    AD <-->|"Real-time onSnapshot & writes"| FS
    UD <-->|"Focus logs, block tests, unblock requests"| FS
    SW <-->|"REST Auth & Query Sync"| AUTH
    SW <-->|"Rules sync & blockLogs upload"| FS
    SW --> DNR --> BLK
    ENV -->|"Vite build/dev"| Client
    ENV --> SYNC --> Ext
    ENV --> SEED --> FS
```

---

## Environment Setup & Secret Management

All Firebase keys and seed credentials live exclusively in **git-ignored** environment files:

1. Copy the template if setting up on a fresh machine:
   ```bash
   cp .env.example .env.local
   ```
2. Populate `.env.local` with your `VITE_FIREBASE_*` keys (and optional `MINDSPACE_SEED_EMAIL` / `MINDSPACE_SEED_PASSWORD`).
3. Install dependencies:
   ```bash
   npm install
   ```
4. Generate the Chrome extension Firebase configuration from `.env.local`:
   ```bash
   npm run sync:ext
   ```
5. *(Optional)* Seed the Indian college/office demo dataset into Firestore:
   ```bash
   npm run seed
   ```
6. Start the web app on port `3000`:
   ```bash
   npm run dev
   ```

> **Security Note:** `.env*` (except `.env.example`), `firebase-applet-config.json`, and `chrome-extension/firebase-config.js` are excluded from version control via `.gitignore`.

---

## Loading the Chrome Extension

1. Run `npm run sync:ext` so `chrome-extension/firebase-config.js` is populated from `.env.local`.
2. Open `chrome://extensions` in Chrome or Chromium and enable **Developer mode**.
3. Click **Load unpacked** and select the `chrome-extension/` directory.
4. Sign in using your Organization Code (e.g., `KGIT24`), member email, and password.

---

## Demo Presentation Guide & Credentials

All seeded Indian workspaces display dates in `DD-MM-YYYY` and schedules in **IST (`Asia/Kolkata`)**.

### Seeded Demo Accounts (Password: `Demo@1234`)

| Role | Organization | Org Code | Identifier / ID |
| :--- | :--- | :--- | :--- |
| **College Lab Admin** | Kolkata Institute of Technology & Management | `KGIT24` | `usr_a1` |
| **Student** | Kolkata Institute of Technology & Management | `KGIT24` | `CSE22-031` (`usr_003`) |
| **Office Workspace Admin** | NovaTech Systems Pvt Ltd (Bengaluru) | `NOVA24` | `usr_a4` |

### 3-Minute Live Walkthrough Script
1. **Landing & Auth**: Show the **Admin Login** and **Student / Employee Login** entry flows (or click **Enter Demo Workspace** for instant live walkthrough without creating accounts).
2. **Admin Rule Builder (`Block Rules` -> `Lab Session`)**:
   - Select multiple **Extra Apps** (`Instagram`, `YouTube`, `Hotstar`) + type custom domain `twitch.tv` and save a multi-domain rule for **CSE 3rd Year – Lab 1 (Section A)**.
   - Show **IST Schedules** (`Mon–Fri 09:00–11:00 IST`) and launch a **Lab Session** with **Strict Lock** ON, demonstrating that locked sessions/rules cannot be cancelled early.
3. **Student Custom Blocker & Free-Will Duration (`Switch to Student View`)**:
   - Switch the **Pomodoro Focus Timer** to **Custom** and customize any focus duration (e.g., `35` min).
   - Scroll to **Personal Custom Blocker & Extra Apps**, add `spotify.com` alongside quick apps, set a custom block duration (e.g., `40` min), and click **Start Custom Block**.
   - Use **Test URL Against Active Policy & Custom Blocker** with `https://spotify.com` to demonstrate an instant real-time block, and `https://nptel.ac.in` to show permitted study portals.
4. **Admin Governance**: Switch back to **Admin View** to review the newly logged `blockLogs` spike in **Overview**, approve an **Unblock Request**, and export **CSV Reports**.

---

## Verification Commands

```bash
# Type-check and production bundle
npm run lint
npm run build

# Unit tests & Firestore security invariant suite
npx --yes tsx --test src/utils/platformLogic.test.ts firestore.rules.test.ts

# Lint Firestore security rules
npx eslint firestore.rules
```
For No-Coders
