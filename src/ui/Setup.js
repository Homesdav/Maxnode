import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import Picker from './Picker.js';
import { PROVIDERS } from '../api/providers.js';
import { listModels } from '../api/ai.js';
import { saveConfig } from '../config/store.js';

const h = React.createElement;

export default function Setup({ onDone }) {
  const [step, setStep] = useState('tier');
  const [tier, setTier] = useState('free');
  const [cfg, setCfg] = useState({});
  const [key, setKey] = useState('');
  const [models, setModels] = useState([]);
  const [error, setError] = useState('');

  useInput((_, k) => { if (k.escape) { setError(''); setKey(''); setStep('tier'); } });

  async function submitKey(value) {
    if (!value.trim()) return;
    const next = { ...cfg, key: value.trim() };
    setCfg(next);
    setStep('loading');
    try {
      const list = await listModels(next, tier);
      if (!list.length) throw new Error('No models found');
      setModels(list);
      setStep('model');
    } catch (e) {
      setError(e.message);
      setStep('error');
    }
  }

  const pick = (title, items, onPick) => h(Picker, { key: step, title, items, onPick });

  if (step === 'tier') return pick('Choose plan', ['Free', 'Paid'],
    (v) => { setTier(v.toLowerCase()); setStep('provider'); });
  if (step === 'provider') return pick('Choose provider',
    PROVIDERS.filter((p) => p.tiers.includes(tier)).map((p) => p.name),
    (name) => { setCfg({ provider: name, url: PROVIDERS.find((p) => p.name === name).url }); setStep('key'); });
  if (step === 'key') return h(Box, { borderStyle: 'round', borderColor: 'cyan', paddingX: 1 },
    h(Text, { bold: true }, '❯ '),
    h(TextInput, { value: key, onChange: setKey, mask: '*', placeholder: `Paste your ${cfg.provider} API key...`, onSubmit: submitKey }));
  if (step === 'loading') return h(Text, { color: 'yellow' }, 'Loading models...');
  if (step === 'error') return h(Box, { flexDirection: 'column' },
    h(Text, { color: 'red' }, error), h(Text, { dimColor: true }, 'Press Esc to start over'));
  if (step === 'model') return pick('Choose model', models,
    (model) => { setCfg({ ...cfg, model }); setStep('init'); });
  return pick('Setup', ['Install init (save settings)', 'Skip install init'], (v) => {
    if (v.startsWith('Install')) {
      try { saveConfig(cfg); } catch (e) { setError(e.message); setStep('error'); return; }
    }
    onDone(cfg);
  });
}
