import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { resolve, relative, dirname, isAbsolute } from 'path';

const ROOT = process.env.INIT_CWD || process.cwd();

// Only allow paths inside the folder where MAXNODE was started
function safePath(file) {
  const full = resolve(ROOT, file);
  const rel = relative(ROOT, full);
  if (!rel || rel.startsWith('..') || isAbsolute(rel)) throw new Error(`Blocked path: ${file}`);
  return full;
}

export function parseEdits(reply) {
  const blocks = reply.matchAll(/^```(\S+)[ \t]+(\S+)[ \t]*\n([\s\S]*?)^```/gm);
  return [...blocks]
    .filter(([, lang, file]) => lang === 'folder' || /[./]/.test(file))
    .map(([, lang, file, body]) => ({
      file,
      body,
      isDir: lang === 'folder',
      isDiff: lang === 'diff',
      verb: lang === 'folder' ? 'Create folder'
        : lang === 'diff' ? 'Edit'
        : existsSync(resolve(ROOT, file)) ? 'Overwrite' : 'Create',
    }));
}

function applyDiff(text, diff) {
  const lines = text.split('\n');
  const hunks = diff.replace(/\n$/, '').split(/^@@.*$/m).slice(1);
  if (!hunks.length) throw new Error('Diff has no @@ section');
  for (const hunk of hunks) {
    const rows = hunk.replace(/^\n|\n$/g, '').split('\n');
    const before = rows.filter((r) => r[0] !== '+').map((r) => r.slice(1));
    const after = rows.filter((r) => r[0] !== '-').map((r) => r.slice(1));
    const at = lines.findIndex((_, i) =>
      before.every((line, n) => lines[i + n]?.trimEnd() === line.trimEnd()));
    if (!before.length || at < 0) throw new Error('Diff does not match the file');
    lines.splice(at, before.length, ...after);
  }
  return lines.join('\n');
}

export function applyEdit({ file, body, isDiff, isDir }) {
  const full = safePath(file);
  if (isDir) return mkdirSync(full, { recursive: true });
  const next = isDiff ? applyDiff(readFileSync(full, 'utf8'), body) : body;
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, next);
}

// "@path" in a message sends that file's content to the AI
export function attach(messages) {
  return messages.map((m) => {
    if (m.role !== 'user') return m;
    let content = m.content;
    for (const [, file] of m.content.matchAll(/(?:^|\s)@(\S+)/g)) {
      try {
        content += `\n\nContent of ${file}:\n${readFileSync(safePath(file), 'utf8').slice(0, 20000)}`;
      } catch {}
    }
    return { role: m.role, content };
  });
}
