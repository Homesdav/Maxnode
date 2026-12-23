#!/usr/bin/env node
import InputArea from './ui/InputArea.js';
import { attach } from './tools/files.js';
import { saveChat } from './history/store.js';
import React, { useState, useEffect, useRef } from 'react';
import { render, Box, Text, useApp, useStdout, useInput, measureElement } from 'ink';
import { readFileSync } from 'fs';
import Setup from './ui/Setup.js';
import Settings from './ui/Settings.js';
import Message from './ui/Message.js';
import Thinking from './ui/Thinking.js';
import StatusBar from './ui/StatusBar.js';
import { runCommand } from './commands/index.js';
import { askAI } from './api/ai.js';
import { loadConfig } from './config/store.js';

const h = React.createElement;
const art = (name) => readFileSync(new URL('./ui/' + name, import.meta.url), 'utf8').trimEnd();
const cats = [art('cat.txt'), art('little-cat.txt')];
const heightOf = (ref) => (ref.current ? measureElement(ref.current).height : 0);

function App() {
  globalThis.__busy = false;
  const { exit } = useApp();
  const { stdout } = useStdout();
  const [config, setConfig] = useState(loadConfig);
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState(null);
  const [mode, setMode] = useState('Build');
  const [showSettings, setShowSettings] = useState(false);
  const [scroll, setScroll] = useState(0); // lines scrolled back
  const [box, setBox] = useState({ view: 0, past: 0, now: 0 });
  const viewRef = useRef(null);
  const pastRef = useRef(null);
  const nowRef = useRef(null);
  const requestId = useRef(0); // lets a newer request ignore a stale one
  const readSize = () => ({ columns: stdout.columns || 80, rows: stdout.rows || 24 });
  const [size, setSize] = useState(readSize);
  const { columns, rows } = size;

  useEffect(() => {
    let last = readSize();
    const check = () => {
      stdout._refreshSize?.();
      const next = readSize();
      if (next.rows < 8 || next.columns < 20) return;
      if (next.rows === last.rows && next.columns === last.columns) return;
      if (globalThis.__busy) return;
      last = next;
      stdout.write('\x1b[2J\x1b[H');
      setSize(next);
    };
    const timer = setInterval(check, 500);
    stdout.on('resize', check);
    check();
    return () => { clearInterval(timer); stdout.off('resize', check); };
  }, [stdout]);

  // Measure the chat after every draw
  useEffect(() => {
    const next = { view: heightOf(viewRef), past: heightOf(pastRef), now: heightOf(nowRef) };
    if (next.view !== box.view || next.past !== box.past || next.now !== box.now) setBox(next);
  });

  // The newest message starts at the top; long replies follow the end
  const bottom = box.past + Math.max(0, box.now - box.view);
  const offset = Math.max(0, bottom - scroll);

  // Swipe, arrows or PGUP/PGDN to scroll; Esc to switch Plan/Build
  useInput((_, key) => {
    const step = key.pageUp || key.pageDown ? 8 : 1;
    if ((key.upArrow && !globalThis.menuOpen) || key.pageUp) setScroll((s) => Math.min(bottom, s + step));
    if ((key.downArrow && !globalThis.menuOpen) || key.pageDown) setScroll((s) => Math.max(0, s - step));
    if (key.escape) setMode((m) => (m === 'Build' ? 'Plan' : 'Build'));
  }, { isActive: Boolean(config) && !showSettings });

  const reset = () => { setMessages([]); setScroll(0); };

  // Runs one request/response turn; a newer call makes an older one a no-op
  async function startTurn(history) {
    const id = ++requestId.current;
    setMessages(history);
    globalThis.__busy = true;
    setStatus({ phase: 'Sending request' });
    try {
      const forAI = history.filter((m) => m.role !== 'info' && m.role !== 'error' && !m.local);
      const reply = await askAI(
        config,
        attach(forAI),
        (s) => { if (requestId.current === id) setStatus(s); },
        () => {},
        (partial) => { if (requestId.current === id) setMessages([...history, { role: 'assistant', content: partial }]); },
        mode,
      );
      if (requestId.current === id) {
        setMessages([...history, { role: 'assistant', content: reply }]);
        saveChat([...history, { role: 'assistant', content: reply }]);
      }
    } catch (e) {
      if (requestId.current === id) setMessages([...history, { role: 'error', content: e.message }]);
    }
    if (requestId.current === id) {
      globalThis.__busy = false;
      setStatus(null);
    }
  }

  async function send(text) {
    if (status) return; // InputArea should intercept this case before calling send
    setScroll(0);
    if (runCommand(text, {
      clear: reset, load: setMessages,
      openSettings: () => setShowSettings(true),
      setup: () => { reset(); setConfig(null); },
      show: (content) => setMessages((old) => [...old,
        { role: 'user', content: text, local: true },
        { role: 'info', content }]),
      config,
      exit,
    })) return;
    startTurn([...messages, { role: 'user', content: text }]);
  }

  // Confirmed edit: drop the old turn, replace the last user message, restart
  function editLastMessage(text) {
    setScroll(0);
    const idx = Math.max(0, messages.map((m) => m.role).lastIndexOf('user'));
    startTurn([...messages.slice(0, idx), { role: 'user', content: text }]);
  }

  if (!config) return h(Setup, { onDone: (cfg) => { reset(); setConfig(cfg); } });
  if (showSettings) return h(Settings, {
    config, mode,
    onClose: () => setShowSettings(false),
    onSetup: () => { setShowSettings(false); reset(); setConfig(null); },
  });

  const start = Math.max(0, messages.map((m) => m.role).lastIndexOf('user'));
  const show = (m, i) => h(Box, { key: i, flexDirection: 'column', flexShrink: 0 },
    h(Message, { ...m, columns }));
  const cat = cats.find((c) => c.split('\n').length <= rows - 9 && c.indexOf('\n') <= columns);

  return h(Box, { flexDirection: 'column', width: columns, height: rows - 1 },
    h(Box, { ref: viewRef, flexDirection: 'column', flexGrow: 1, flexBasis: 0, overflow: 'hidden' },
      messages.length === 0
        ? h(Box, { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
            cat ? h(Box, { flexShrink: 0 }, h(Text, null, cat)) : null)
        : h(Box, { flexDirection: 'column', flexShrink: 0, marginTop: -offset },
            h(Box, { ref: pastRef, flexDirection: 'column', flexShrink: 0 },
              messages.slice(0, start).map(show)),
            h(Box, { ref: nowRef, flexDirection: 'column', flexShrink: 0 },
              messages.slice(start).map(show),
              status ? h(Thinking, status) : null),
          ),
    ),
    h(InputArea, { onSend: send, onEdit: editLastMessage, busy: Boolean(status), messages }),
    h(StatusBar, { model: config.model, mode }),
  );
}

process.stdout.write('\x1b[?1049h\x1b[2J\x1b[H');
process.on('exit', (code) => { if (code === 0) process.stdout.write('\x1b[?1049l'); });
render(h(App));