import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { homedir, userInfo } from 'os';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { listSkills, addSkill, useSkill, removeSkill } from '../skills/store.js';
import { newSession, listChats, openChat } from '../history/store.js';

const DIR = join(homedir(), '.maxnode');
const FILE = join(DIR, 'settings.json');

function settings(change = {}) {
  let data = {};
  try { data = JSON.parse(readFileSync(FILE, 'utf8')); } catch {}
  if (!data.id || Object.keys(change).length) {
    data = { id: randomUUID().slice(0, 8), ...data, ...change };
    mkdirSync(DIR, { recursive: true });
    writeFileSync(FILE, JSON.stringify(data));
  }
  return data;
}

const username = () => settings().name || userInfo().username;

const BUILT_IN = [
  { name: '/help', info: 'Show commands' },
  { name: '/about', info: 'About MAXNODE' },
  { name: '/settings', info: 'Preferences' },
  { name: '/profile', info: 'Your account' },
  { name: '/new', info: 'New conversation' },
  { name: '/history', info: 'Past chats' },
  { name: '/clear', info: 'Clear the screen' },
  { name: '/skills', info: 'add, remove' },
  { name: '/setup', info: 'Provider and model' },
  { name: '/model', info: 'Current model' },
  { name: '/exit', info: 'Quit' },
];

export const COMMANDS = [];
const skillNames = () => listSkills().map((s) => s.slice(2));
function refresh() {
  COMMANDS.splice(0, COMMANDS.length, ...BUILT_IN,
    ...skillNames().map((n) => ({ name: `/${n}`, info: 'skill' })));
}
refresh();
export const refreshSkills = refresh;

async function skills(text) {
  const [, action, ...rest] = text.split(/\s+/);
  if (action === 'add' && rest.length) {
    const { name, about } = await addSkill(rest.join(' '));
    refresh();
    return `Installed: ${name}\n${about.slice(0, 200)}\nType / to use it.`;
  }
  if (action === 'remove' && rest.length) {
    const result = removeSkill(rest[0].replace(/[^a-z0-9-]/g, ''));
    refresh();
    return result;
  }
  const list = skillNames().map((n) => `/${n}`).join('\n') || 'No skills installed.';
  return `${list}\n\n/skills add <github link or folder>\n/skills remove <name>`;
}

export function runCommand(text, { clear, load, exit, setup, show, config, openSettings }) {
  if (!text.startsWith('/')) return false;
  const [first, ...args] = text.split(/\s+/);
  const skill = skillNames().find((n) => `/${n}` === first);

  if (first === '/clear' || first === '/new') { newSession(); clear(); }
  else if (first === '/setup') setup();
  else if (first === '/exit') exit();
  else if (first === '/help') show(COMMANDS.map((c) => `${c.name} - ${c.info}`).join('\n'));
  else if (first === '/about') show('MAXNODE v0.1.0\nAI chat for the terminal\nBuilt with Node.js and Ink');
  else if (first === '/model') show(`${config.provider}: ${config.model}`);
  else if (first === '/profile') {
    show(`Username: ${username()}\nUser ID: ${settings().id}\nStatus: connected to ${config.provider}`);
  } else if (first === '/settings') {
    openSettings();
  } else if (first === '/history') {
    try {
      if (args[0]) load(openChat(Number(args[0])));
      else show(`${listChats() || 'No saved chats.'}\n\n/history <number> to open`);
    } catch (e) { show(`Failed: ${e.message}`); }
  } else if (first === '/skills') {
    skills(text).then(show).catch((e) => show(`Failed: ${e.message}`));
  } else if (skill) {
    if (useSkill(skill).startsWith('Skill off')) useSkill(skill);
    if (args.length) return false;
    show(`Skill on: ${skill}`);
  } else show(`Unknown command: ${text}`);
  return true;
}