import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const projectId = process.env.VITE_FIREBASE_PROJECT_ID ?? '';
const apiKey = process.env.VITE_FIREBASE_API_KEY ?? '';
const firestoreDatabaseId = process.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID ?? '';

if (!projectId || !apiKey || !firestoreDatabaseId) {
  console.error(
    'Missing VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_API_KEY, or VITE_FIREBASE_FIRESTORE_DATABASE_ID in .env.local.'
  );
  process.exit(1);
}

const examplePath = path.resolve(process.cwd(), 'chrome-extension/firebase-config.example.js');
const targetPath = path.resolve(process.cwd(), 'chrome-extension/firebase-config.js');

const template = fs.readFileSync(examplePath, 'utf-8');
const generated = template
  .replace("'YOUR_FIREBASE_PROJECT_ID'", JSON.stringify(projectId))
  .replace("'YOUR_FIREBASE_API_KEY'", JSON.stringify(apiKey))
  .replace("'YOUR_FIRESTORE_DATABASE_ID'", JSON.stringify(firestoreDatabaseId))
  .replace(
    '// Copy to chrome-extension/firebase-config.js or run `npm run sync:ext` to populate from .env.local',
    '// Auto-generated from .env.local via `npm run sync:ext` (git-ignored)'
  );

fs.writeFileSync(targetPath, generated, 'utf-8');
console.log('Generated chrome-extension/firebase-config.js from environment variables.');
