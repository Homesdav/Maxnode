import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, statSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

const DIR = join(homedir(), '.maxnode', 'skills');
const active = new Set();

export function listSkills() {
  try {
    return readdirSync(DIR).map((f) => f.replace(/\.md$/, ''))
      .map((name) => `${active.has(name) ? '●' : '○'} ${name}`);
  } catch { return []; }
}

async function fromGitHub(url) {
  const m = url.match(/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?(?:\/(?:tree|blob)\/([^/]+)\/?(.*))?\/?$/);
  if (!m) throw new Error('Invalid GitHub link');
  const [, owner, repo, branch, path = ''] = m;
  const file = path.endsWith('SKILL.md') ? path : [path.replace(/\/$/, ''), 'SKILL.md'].filter(Boolean).join('/');
  const api = `https://api.github.com/repos/${owner}/${repo}/contents/${file}${branch ? `?ref=${branch}` : ''}`;
  const res = await fetch(api, { headers: { Accept: 'application/vnd.github.raw+json' } });
  if (!res.ok) throw new Error(`SKILL.md not found (${res.status})`);
  return res.text();
}

export async function addSkill(source) {
  let text;
  if (source.startsWith('http')) text = await fromGitHub(source);
  else text = readFileSync(statSync(source).isDirectory() ? join(source, 'SKILL.md') : source, 'utf8');
  if (text.length > 20000) throw new Error('Skill is too large');

  const raw = text.match(/^name:\s*(.+)$/m)?.[1] || source.replace(/\/(SKILL\.md)?$/, '').split('/').pop();
  const name = raw.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
  if (!name) throw new Error('Skill has no valid name');

  mkdirSync(DIR, { recursive: true });
  writeFileSync(join(DIR, `${name}.md`), text);
  const about = text.match(/^description:\s*(.+)$/m)?.[1] || '(no description)';
  return { name, about };
}

export function useSkill(name) {
  readFileSync(join(DIR, `${name}.md`)); // fails if not installed
  if (active.delete(name)) return `Skill off: ${name}`;
  active.add(name);
  return `Skill on: ${name}`;
}

export function removeSkill(name) {
  rmSync(join(DIR, `${name}.md`));
  active.delete(name);
  return `Removed: ${name}`;
}

export function skillsPrompt() {
  return [...active].map((n) => `\n\n# Skill: ${n}\n${readFileSync(join(DIR, `${n}.md`), 'utf8')}`).join('');
}

// Finds every SKILL.md anywhere in a GitHub repo
export async function findSkillPaths(repoUrl) {
  const m = repoUrl.match(/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/);
  if (!m) throw new Error('Give a plain GitHub repo link, e.g. https://github.com/owner/repo');
  const [, owner, repo] = m;
  const info = await fetch(`https://api.github.com/repos/${owner}/${repo}`);
  if (!info.ok) throw new Error(`Repo not found (${info.status})`);
  const branch = (await info.json()).default_branch;
  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`);
  if (!res.ok) throw new Error(`Could not list repo files (${res.status})`);
  const { tree } = await res.json();
  const paths = tree.filter((f) => f.type === 'blob' && /(^|\/)SKILL\.md$/i.test(f.path)).map((f) => f.path);
  if (!paths.length) throw new Error('No SKILL.md files found in this repo');
  return { owner, repo, branch, paths };
}

// Installs every skill found in the repo, reporting progress as it goes.
// Retries once on a transient filesystem error (EPERM/EBUSY), common on Android
// when writing many files back to back.
export async function installAllSkills(repoUrl, onProgress) {
  const { owner, repo, branch, paths } = await findSkillPaths(repoUrl);
  const results = [];
  for (let i = 0; i < paths.length; i++) {
    const path = paths[i];
    onProgress?.(path, i, paths.length);
    const folder = path.replace(/\/SKILL\.md$/i, '');
    const url = `https://github.com/${owner}/${repo}/tree/${branch}/${folder}`;
    try {
      const { name } = await addSkill(url);
      results.push(`✓ ${path} -> ${name}`);
    } catch (e) {
      if (/EPERM|EBUSY/.test(e.code || e.message)) {
        await new Promise((r) => setTimeout(r, 300));
        try {
          const { name } = await addSkill(url);
          results.push(`✓ ${path} -> ${name} (retried)`);
          continue;
        } catch (e2) {
          results.push(`✗ ${path}: ${e2.message}`);
          continue;
        }
      }
      results.push(`✗ ${path}: ${e.message}`);
    }
  }
  return results;
}

// Matching installed skill names for simple patterns the AI may send:
// a bare name, a comma/space separated list, or "all" / "*"
export function matchSkills(query) {
  const names = listSkills().map((s) => s.slice(2));
  const q = query.trim().toLowerCase();
  if (q === 'all' || q === '*') return names;
  const wanted = q.split(/[,\n]+/).map((s) => s.trim()).filter(Boolean);
  return names.filter((n) => wanted.some((w) => n.includes(w.replace(/[^a-z0-9-]/g, ''))));
}

// Removes every given skill name, reporting progress as it goes
export function removeManySkills(names, onProgress) {
  const results = [];
  names.forEach((name, i) => {
    onProgress?.(name, i, names.length);
    try {
      removeSkill(name);
      results.push(`✓ removed ${name}`);
    } catch (e) {
      results.push(`✗ ${name}: ${e.message}`);
    }
  });
  return results;
}