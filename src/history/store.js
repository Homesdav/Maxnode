import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

const DIR = join(homedir(), '.maxnode', 'history');
let current = Date.now();

export const newSession = () => { current = Date.now(); };
const read = (id) => JSON.parse(readFileSync(join(DIR, `${id}.json`), 'utf8'));

export function saveChat(messages) {
  try {
    mkdirSync(DIR, { recursive: true });
    const chat = messages.filter((m) => !m.local && (m.role === 'user' || m.role === 'assistant'));
    writeFileSync(join(DIR, `${current}.json`), JSON.stringify(chat), { mode: 0o600 });
  } catch {}
}

function ids() {
  try {
    return readdirSync(DIR).map((f) => Number(f.replace('.json', ''))).sort((a, b) => b - a).slice(0, 10);
  } catch { return []; }
}

export function listChats() {
  return ids().map((id, i) => {
    const title = read(id)[0]?.content.slice(0, 40) || '(empty)';
    return `${i + 1}. ${title} (${new Date(id).toLocaleDateString('en-GB')})`;
  }).join('\n');
}

export function openChat(number) {
  const id = ids()[number - 1];
  if (!id) throw new Error('No such chat');
  current = id;
  return read(id);
}
