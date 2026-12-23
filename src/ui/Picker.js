import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';

const h = React.createElement;

export default function Picker({ title, items, onPick }) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const found = items.filter((i) => i.toLowerCase().includes(query.toLowerCase()));
  const start = Math.max(0, index - 7);

  useInput((_, key) => {
    if (key.upArrow) setIndex((i) => Math.max(0, i - 1));
    if (key.downArrow) setIndex((i) => Math.max(0, Math.min(found.length - 1, i + 1)));
    if (key.return && found[index]) onPick(found[index]);
  });

  return h(Box, { flexDirection: 'column', borderStyle: 'round', borderColor: 'cyan', paddingX: 1 },
    h(Text, { bold: true, color: 'cyan' }, title),
    h(Box, null, h(Text, { color: 'gray' }, 'Search: '),
      h(TextInput, { value: query, onChange: (v) => { setQuery(v); setIndex(0); } })),
    ...found.slice(start, start + 8).map((item, n) => {
      const on = start + n === index;
      return h(Text, { key: item, color: on ? 'black' : undefined, backgroundColor: on ? 'cyan' : undefined, wrap: 'truncate' },
        (on ? ' ❯ ' : '   ') + item + ' ');
    }),
    h(Text, { dimColor: true }, `${found.length} found · ↑↓ move · Enter select`),
  );
}
