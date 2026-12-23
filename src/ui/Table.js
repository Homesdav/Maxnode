import React from 'react';
import { Box, Text } from 'ink';

const h = React.createElement;

const clean = (s) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`(.+?)`/g, '$1').trim();

export function parseTable(lines, start) {
  if (!/^\s*\|.*\|\s*$/.test(lines[start]) || !/^\s*\|[\s:|-]+\|\s*$/.test(lines[start + 1] || ''))
    return null;
  const split = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(clean);
  const header = split(lines[start]);
  let end = start + 2;
  const rows = [];
  while (end < lines.length && /^\s*\|.*\|\s*$/.test(lines[end])) rows.push(split(lines[end++]));
  return { header, rows, end };
}

export default function Table({ header, rows, columns }) {
  const widths = header.map((h, i) =>
    Math.max(h.length, ...rows.map((r) => (r[i] || '').length)));
  const room = columns - 2 - (widths.length + 1) * 3;
  if (widths.reduce((a, b) => a + b, 0) > room) {
    const over = widths.reduce((a, b) => a + b, 0) - room;
    const biggest = widths.indexOf(Math.max(...widths));
    widths[biggest] = Math.max(6, widths[biggest] - over);
  }

  const divider = (l, m, r) => l + widths.map((w) => '─'.repeat(w + 2)).join(m) + r;
  const row = (cells, bold) => h(Box, null,
    h(Text, { color: 'white' }, '│'),
    ...cells.map((cell, i) => h(React.Fragment, { key: i },
      h(Text, { bold }, ' ' + (cell || '').slice(0, widths[i]).padEnd(widths[i]) + ' '),
      h(Text, { color: 'white' }, '│'))));

  return h(Box, { flexDirection: 'column', marginY: 1, flexShrink: 0 },
    h(Text, { color: 'white' }, divider('┌', '┬', '┐')),
    row(header, true),
    h(Text, { color: 'white' }, divider('├', '┼', '┤')),
    ...rows.map((r, i) => h(Box, { key: i, flexDirection: 'column' }, row(r, false))),
    h(Text, { color: 'white' }, divider('└', '┴', '┘')));
}
