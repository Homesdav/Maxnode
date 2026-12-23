import React from 'react';
import { homedir } from 'os';
import { Box, Text } from 'ink';

const h = React.createElement;
const PURPLE = '#a78bfa';

const folder = (process.env.INIT_CWD || process.cwd())
  .replace(homedir(), '~')
  .replace('/storage/emulated/0', '/sdcard'); // shortens the path on Termux/Android; no-op elsewhere

export default function StatusBar({ model, mode }) {
  const item = (label, value, shrink) =>
    h(Box, { flexShrink: shrink, minWidth: 0 },
      h(Text, { color: PURPLE, wrap: 'truncate-middle' },
        h(Text, { bold: true }, `${label}: `), value));

  return h(Box, { columnGap: 2, paddingX: 1, flexShrink: 0 },
    item('Storage', folder, 1),
    item('Models', model.split('/').pop(), 1),
    item('Mode', mode, 0),
  );
}
