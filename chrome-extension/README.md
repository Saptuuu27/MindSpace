# MindSpace Chrome Extension (Manifest V3)

Enforces organization website block rules, category filters, keyword rules, Whitelist Mode, and Strict Lock lab sessions directly in Google Chrome.

## Features
- **Org Code + User Auth**: Authenticates via Firebase Auth REST API and verifies the user's organization code and active account status.
- **Firestore Rule Sync**: Fetches organization settings, rules, schedules, and active lab sessions every minute (`chrome.alarms`).
- **Declarative Blocking**: Compiles active group policies into Chrome `declarativeNetRequest` dynamic rules and redirects blocked navigation to the custom **Blocked by MindSpace** page (`blocked.html`).
- **Block Telemetry & Unblock Requests**: Logs every blocked attempt to Firestore `blockLogs` (and queues attempts offline to flush when reconnected), plus lets users submit `unblockRequests` inline.
- **Offline Caching**: Stores the latest policy snapshot in `chrome.storage.local` so rules keep enforcing even if the network drops.

## Load Unpacked in Chrome
1. Open `chrome://extensions` in Google Chrome.
2. Enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select this `chrome-extension/` folder.
4. Click the MindSpace extension icon, enter your Organization Code, Email, and Password, and click **Connect & Sync Rules**.
