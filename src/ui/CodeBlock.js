import React, { useMemo } from 'react';
import { Box, Text } from 'ink';
import { writeFileSync, mkdirSync } from 'fs';
import { join, basename } from 'path';
import { createHash } from 'crypto';

const h = React.createElement;
const MAX_ROWS = 40;
const TOKEN = /(\/\/.*$|^\s*#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(const|let|var|function|return|if|else|for|while|import|export|from|class|new|await|async|try|catch|def|in|true|false|null|None|True|False)\b|\b(\d+(?:\.\d+)?)\b|([A-Za-z_]\w*)(?=\()|([=+\-*/<>!&|]+)/g;
const COLORS = ['#6b7280', '#98c379', '#c678dd', '#e5a550', '#e06c75', '#56b6c2'];
const PLAIN = '#d4d4d4';

// Raw terminal color codes: 38 is text, 48 is background
const code = (kind, hex) =>
  `\x1b[${kind};2;${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(';')}m`;

function paint(line) {
  const out = [];
  let last = 0;
  const push = (text, color) => { for (const c of text) out.push([c, color]); };
  for (const m of line.matchAll(TOKEN)) {
    push(line.slice(last, m.index), PLAIN);
    push(m[0], COLORS[m.slice(1).findIndex((g) => g !== undefined)]);
    last = m.index + m[0].length;
  }
  push(line.slice(last), PLAIN);
  return out;
}

function parse(source, isDiff) {
  let oldNo = 1, newNo = 1;
  const rows = [];
  for (const line of source.replace(/\n$/, '').replace(/\t/g, '  ').split('\n')) {
    if (!isDiff) { rows.push({ no: newNo++, sign: ' ', text: line }); continue; }
    const hunk = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)/);
    if (hunk) { oldNo = +hunk[1]; newNo = +hunk[2]; continue; }
    if (/^(---|\+\+\+|diff |index )/.test(line)) continue;
    if (line[0] === '-') rows.push({ no: oldNo++, sign: '-', text: line.slice(1) });
    else if (line[0] === '+') rows.push({ no: newNo++, sign: '+', text: line.slice(1) });
    else { rows.push({ no: newNo++, sign: ' ', text: line.slice(1) }); oldNo++; }
  }
  return rows;
}

// Save long code to output/ so it can be copied in full
function save(source, lang, file) {
  try {
    const dir = join(process.env.INIT_CWD || process.cwd(), 'output');
    const id = createHash('md5').update(source).digest('hex').slice(0, 6);
    const name = `${id}-${basename(file || `code.${lang || 'txt'}`)}`;
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, name), source);
    return `output/${name}`;
  } catch {
    return '(could not save)';
  }
}

function build(info, source, columns) {
  const [lang = '', file = ''] = info.trim().split(/\s+/);
  const isDiff = lang === 'diff';
  const room = Math.max(20, columns - 2) - 7;
  const lines = [];
  let cut = false;

  for (const row of parse(source, isDiff)) {
    const chars = paint(row.text);
    const bg = row.sign === '-' ? '#3a2228' : row.sign === '+' ? '#1c2f38' : '#151515';
    for (let at = 0; at === 0 || at < chars.length; at += room) {
      if (lines.length >= MAX_ROWS) { cut = true; break; }
      const part = chars.slice(at, at + room);
      const gutter = at === 0 ? `${String(row.no).padStart(3)} ${row.sign}  ` : '       ';
      let color = '';
      let text = code(48, bg) + code(38, '#6b7280') + gutter;
      for (const [c, next] of part) {
        if (next !== color) { color = next; text += code(38, color); }
        text += c;
      }
      lines.push(text + ' '.repeat(Math.max(0, room - part.length)) + '\x1b[0m');
    }
    if (cut) break;
  }

  return {
    title: isDiff ? `← Patched ${file}` : `← ${file || lang || 'code'}`,
    body: lines.join('\n'),
    note: cut ? `... cut. Full code: ${save(source, lang, file)}` : '',
  };
}

export default function CodeBlock({ info, code: source, columns }) {
  const { title, body, note } = useMemo(() => build(info, source, columns), [info, source, columns]);
  return h(Box, { flexDirection: 'column', marginY: 1 },
    h(Text, { dimColor: true }, title),
    h(Text, null, body),
    note ? h(Text, { color: '#D97757' }, note) : null);
}
