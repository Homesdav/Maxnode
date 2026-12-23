import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

const h = React.createElement;
const ORANGE = '#D97757';
const FILE = join(homedir(), '.maxnode', 'settings.json');

function load() {
  try { return JSON.parse(readFileSync(FILE, 'utf8')); } catch { return {}; }
}
const skip = () => load().skipConfirm || false;
function save(data) {
  mkdirSync(join(homedir(), '.maxnode'), { recursive: true });
  writeFileSync(FILE, JSON.stringify({ ...load(), ...data }));
}

export default function Settings({ config, mode, onClose, onSetup }) {
  const [step, setStep] = useState('menu');
  const [index, setIndex] = useState(0);
  const [name, setName] = useState(load().name || '');
  const [tick, setTick] = useState(0);

  const items = [
    { label: `Name: ${load().name || '(not set)'}`, action: () => setStep('name') },
    { label: `Model: ${config.provider} / ${config.model}`, action: onSetup },
    { label: `Mode: ${mode} (change with Esc)`, action: onClose },
    { label: 'Reset installed skills', action: () => setStep('confirm-skills') },
    { label: `Auto-approve file/command actions: ${skip() ? 'On' : 'Off'}`, action: () => { save({ skipConfirm: !skip() }); setTick((t) => t + 1); } },
    { label: 'Close', action: onClose },
  ];

  useInput((_, key) => {
    if (step !== 'menu') return;
    if (key.upArrow) setIndex((i) => Math.max(0, i - 1));
    if (key.downArrow) setIndex((i) => Math.min(items.length - 1, i + 1));
    if (key.return) items[index].action();
    if (key.escape) onClose();
  });

  useInput((chars, key) => {
    if (step !== 'confirm-skills') return;
    const a = chars.toLowerCase();
    if (a === 'y') { try { rmSync(join(homedir(), '.maxnode', 'skills'), { recursive: true }); } catch {} setStep('menu'); }
    if (a === 'n' || key.escape) setStep('menu');
  }, { isActive: step === 'confirm-skills' });

  if (step === 'name') {
    return h(Box, { flexDirection: 'column', borderStyle: 'round', borderColor: ORANGE, paddingX: 1 },
      h(Text, { bold: true, color: ORANGE }, 'Your name'),
      h(Box, null, h(Text, { color: ORANGE }, '> '),
        h(TextInput, { value: name, onChange: setName, onSubmit: (v) => { save({ name: v }); setStep('menu'); } })));
  }
  if (step === 'confirm-skills') {
    return h(Box, { borderStyle: 'round', borderColor: ORANGE, paddingX: 1 },
      h(Text, { bold: true, color: ORANGE }, 'Remove all installed skills? (y/n)'));
  }

  return h(Box, { flexDirection: 'column', borderStyle: 'round', borderColor: ORANGE, paddingX: 1 },
    h(Text, { bold: true, color: ORANGE }, 'Settings'),
    ...items.map((item, i) => h(Text, { key: i, color: ORANGE, inverse: i === index }, ` ${item.label} `)),
    h(Text, { dimColor: true }, '↑↓ move · Enter select · Esc close'));
}
