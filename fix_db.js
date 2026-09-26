const fs = require('fs');

const pathDB = 'src/lib/db.ts';
let dbContent = fs.readFileSync(pathDB, 'utf8');

dbContent = dbContent.replace('export const DB_KEY = "brainos.db.v1";', 'export const DB_KEY = "brainos.db.v1";\nexport function getDbKey(userId?: string): string { return userId ? `${DB_KEY}_${userId}` : DB_KEY; }');
dbContent = dbContent.replace('export function loadBrain(): BrainState {', 'export function loadBrain(userId?: string): BrainState {');
dbContent = dbContent.replace('window.localStorage.getItem(DB_KEY)', 'window.localStorage.getItem(getDbKey(userId))');
dbContent = dbContent.replace('export function saveBrain(state: BrainState): void {', 'export function saveBrain(state: BrainState, userId?: string): void {');
dbContent = dbContent.replace('window.localStorage.setItem(DB_KEY, JSON.stringify(state))', 'window.localStorage.setItem(getDbKey(userId), JSON.stringify(state))');
dbContent = dbContent.replace('export function clearBrain(): void {', 'export function clearBrain(userId?: string): void {');
dbContent = dbContent.replace('window.localStorage.removeItem(DB_KEY)', 'window.localStorage.removeItem(getDbKey(userId))');

fs.writeFileSync(pathDB, dbContent, 'utf8');

const pathStore = 'src/components/store.tsx';
let storeContent = fs.readFileSync(pathStore, 'utf8');

// replace loadBrain() with loadBrain(user?.id) inside init
storeContent = storeContent.replace('const localState = loadBrain();', 'const localState = loadBrain(user?.id);');
// replace saveBrain(state) with saveBrain(state, user?.id)
storeContent = storeContent.replace('saveBrain(state); // local backup', 'saveBrain(state, user?.id); // local backup');

// The storage listener is tricky, we just let it listen to DB_KEY but it doesn't matter much.
// We should change DB_KEY import if needed. We don't really need to listen to cross-tab updates for scoped keys easily unless we check the key exactly.
// Let's modify the storage listener:
storeContent = storeContent.replace(
  'if (e.key === DB_KEY) {',
  'if (e.key === getDbKey(user?.id)) {'
);

// We need to import getDbKey
storeContent = storeContent.replace('loadBrain, saveBrain, migrate', 'loadBrain, saveBrain, migrate, getDbKey');

// Also, wait! If loadBrain returns emptyBrain, the emptyBrain has a random user ID!
// And in local state, it might overwrite the auth user!
// Let's also patch `emptyBrain` in `store.tsx` init to match the user id and name.
storeContent = storeContent.replace(
  'if (active) setState(localState);',
  `if (active) {
    if (user && localState.user.id !== user.id) {
      localState.user.id = user.id;
      localState.user.name = user.name;
    }
    setState(localState);
  }`
);


fs.writeFileSync(pathStore, storeContent, 'utf8');

console.log("Success");
