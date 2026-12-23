import React, { useState, useEffect } from 'react';
import { Box, Text } from 'ink';

const h = React.createElement;
const FRAMES = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';

export default function Thinking({ phase, text }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 120);
    return () => clearInterval(timer);
  }, []);

  return h(Box, { flexDirection: 'column', paddingX: 2, marginBottom: 1 },
    h(Text, { color: '#D97757' },
      `${FRAMES[tick % FRAMES.length]} ${phase}... ${Math.floor(tick * 0.12)}s`),
    text ? h(Text, { dimColor: true, italic: true }, text) : null,
  );
}