import React from 'react';
import { Box, Text } from 'ink';
import CodeBlock from './CodeBlock.js';
import Table, { parseTable } from './Table.js';

const h = React.createElement;

function bold(text, color) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return parts.map((part, i) =>
    i % 2 ? h(Text, { key: i, bold: true, color }, part) : h(Text, { key: i, color }, part));
}

function wrap(text, width) {
  return text.split('\n').flatMap((line) => {
    const chars = Array.from(line);
    const out = [];
    do {
      let cut = chars.length;
      if (cut > width) {
        const space = chars.lastIndexOf(' ', width);
        cut = space > 0 ? space : width;
      }
      out.push(chars.splice(0, cut).join(''));
      if (chars[0] === ' ') chars.shift();
    } while (chars.length);
    return out;
  });
}

export default function Message({ role, content, columns }) {
  if (role === 'user') {
    const width = Math.max(10, columns);
    const lines = ['', ...wrap(content, width - 4), ''];
    const cmd = content.startsWith('/') ? content.match(/^\/\S*/)[0] : '';
    return h(Box, { flexDirection: 'column', marginBottom: 1 },
      ...lines.map((line, i) => {
        const text = ('  ' + line).padEnd(width);
        const parts = cmd && i === 1
          ? [h(Text, { key: 'c', color: '#D97757' }, text.slice(0, cmd.length + 2)), text.slice(cmd.length + 2)]
          : text;
        return h(Text, { key: i, backgroundColor: '#262626', color: 'white' }, parts);
      }));
  }

  // Parts repeat as: text, code info, code
  const parts = content.split(/```([^\n]*)\n([\s\S]*?)(?:```|$)/);
  const out = [];
  for (let i = 0; i < parts.length; i += 3) {
    const lines = parts[i].split('\n');
    let n = 0;
    const chunk = [];
    while (n < lines.length) {
      const table = parseTable(lines, n);
      if (table) {
        if (chunk.length) out.push(h(Box, { key: `${i}-${n}`, paddingX: 2 },
          h(Text, null, bold(chunk.join('\n').trim(), role === 'error' ? 'red' : undefined))));
        chunk.length = 0;
        out.push(h(Table, { key: `${i}-${n}-t`, ...table, columns }));
        n = table.end;
      } else {
        chunk.push(lines[n]);
        n++;
      }
    }
    const text = chunk.join('\n').trim();
    if (text) out.push(h(Box, { key: `${i}-end`, paddingX: 2 },
      h(Text, null, bold(text, role === 'error' ? 'red' : undefined))));
    if (i + 2 < parts.length) {
      out.push(h(CodeBlock, { key: i + 1, info: parts[i + 1], code: parts[i + 2], columns }));
    }
  }
  return h(Box, { flexDirection: 'column', marginBottom: 1 }, ...out);
}