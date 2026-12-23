import React, { useState } from 'react';
import { Box, Text, useInput, useStdout } from 'ink';
import { COMMANDS } from '../commands/index.js';

const h = React.createElement;
const ORANGE = '#D97757';
const BG = '#262626';
const HINT = 'Type a message or "/"';
const EMPTY = { value: '', cursor: 0 };

export default function ChatBox({ onSend }) {
  const { stdout } = useStdout();
  const [input, setInput] = useState(EMPTY);
  const [index, setIndex] = useState(0);
  const { value, cursor } = input;
  const matches = value.startsWith('/') ? COMMANDS.filter((c) => c.name.startsWith(value)) : [];
  const start = Math.max(0, index - 4); globalThis.menuOpen = matches.length > 0;
  const set = (v) => { setInput({ value: v, cursor: v.length }); setIndex(0); };

  function submit() {
    const picked = matches[index]?.name;
    // First Enter only copies the command into the input
    if (picked && picked !== value) return set(picked === '/skills' ? '/skills ' : picked);
    const out = value.trim();
    if (!out) return;
    set('');
    onSend(out);
  }

  useInput((chars, key) => {
    if (key.return) return submit();
    if (key.escape) return set('');
    if (key.upArrow) return setIndex((i) => Math.max(0, i - 1));
    if (key.downArrow) return setIndex((i) => Math.max(0, Math.min(matches.length - 1, i + 1)));
    if (key.tab || key.ctrl || key.meta) return;
    setInput(({ value: v, cursor: c }) => {
      if (key.leftArrow) return { value: v, cursor: Math.max(0, c - 1) };
      if (key.rightArrow) return { value: v, cursor: Math.min(v.length, c + 1) };
      if (key.backspace || key.delete) {
        return c ? { value: v.slice(0, c - 1) + v.slice(c), cursor: c - 1 } : { value: v, cursor: c };
      }
      const add = chars.replace(/[\r\n]+/g, ' ');
      return { value: v.slice(0, c) + add + v.slice(c), cursor: c + add.length };
    });
    setIndex(0);
  });

  const width = Math.max(20, (stdout.columns || 80));
  const room = width - 4; // space for the arrow and right margin
  const shown = value || HINT;

  // Cut the text into rows, keeping one spot for the cursor at the end
  const rows = [];
  for (let at = 0; at <= shown.length; at += room) rows.push({ at, text: shown.slice(at, at + room) });
  const current = Math.floor(cursor / room);
  const first = Math.max(0, current - 5); // show at most 6 rows

  const blank = (key) => h(Text, { key, backgroundColor: BG }, ' '.repeat(width));

  return h(Box, { flexDirection: 'column', flexShrink: 0 },
    ...matches.slice(start, start + 5).map((c, n) => {
      const on = start + n === index;
      return h(Text, { key: c.name, color: ORANGE, inverse: on, wrap: 'truncate' },
        ` ${c.name.padEnd(9)} ${c.info} `);
    }),
    blank('top1'),
    blank('top2'),
    ...rows.slice(first, first + 6).map(({ at, text }, n) => {
      const line = text.padEnd(room);
      const pos = first + n === current ? cursor - at : -1;
      const cmd = first + n === 0 && value.startsWith('/') ? value.match(/^\/\S*/)[0] : '';
      let rendered;
      if (pos < 0) {
        rendered = cmd ? [h(Text, { key: 'c', color: ORANGE }, cmd), line.slice(cmd.length)] : line;
      } else {
        const before = cmd && pos >= cmd.length ? [h(Text, { key: 'cc', color: ORANGE }, cmd), line.slice(cmd.length, pos)] : line.slice(0, pos);
        rendered = [before, h(Text, { key: 'c', inverse: true }, line[pos] || ' '), line.slice(pos + 1)];
      }
      return h(Text, { key: at, backgroundColor: BG, wrap: 'truncate' },
        h(Text, { bold: true, color: 'white' }, first + n === 0 ? ' > ' : '   '),
        h(Text, { dimColor: !value }, rendered),
        ' ');
    }),
    blank('bottom1'),
    blank('bottom2'),
  );
}