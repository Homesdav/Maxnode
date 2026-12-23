import { readFileSync, writeFileSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

// Kept in the home folder, not on sdcard, so other apps can't read the key
const file = join(homedir(), '.maxnode.json');

export function loadConfig() {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; }
}
export function saveConfig(cfg) {
  writeFileSync(file, JSON.stringify(cfg, null, 2), { mode: 0o600 });
}
