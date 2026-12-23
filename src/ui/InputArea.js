import React, { useState, useEffect, useRef } from 'react';
import { Box, Text, useInput } from 'ink';
import { exec } from 'child_process';
import ChatBox from './ChatBox.js';
import { parseEdits, applyEdit } from '../tools/files.js';
import { installAllSkills, matchSkills, removeManySkills } from '../skills/store.js';
import { refreshSkills } from '../commands/index.js';
import { readFileSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

function autoApprove() {
  try { return JSON.parse(readFileSync(join(homedir(), '.maxnode', 'settings.json'), 'utf8')).skipConfirm || false; }
  catch { return false; }
}

const h = React.createElement;
const ORANGE = '#D97757';

const parseRuns = (reply) => [...reply.matchAll(/^```run[ \t]*\n([\s\S]*?)^```/gm)]
  .map(([, body]) => ({ command: body.trim() }))
  .filter((r) => r.command);

const parseInstalls = (reply) => [...reply.matchAll(/^```install-skills[ \t]*\n([\s\S]*?)^```/gm)]
  .map(([, body]) => body.trim())
  .filter(Boolean)
  .map((repo) => ({ repo }));

const parseUninstalls = (reply) => [...reply.matchAll(/^```uninstall-skills[ \t]*\n([\s\S]*?)^```/gm)]
  .map(([, body]) => body.trim())
  .filter(Boolean)
  .map((query) => {
    const names = matchSkills(query);
    return { uninstall: query, names };
  });

const run = (command) => new Promise((done) => {
  const options = {
    cwd: process.env.INIT_CWD || process.cwd(),
    shell: process.env.SHELL || true,
    timeout: 180000,
    maxBuffer: 5 * 1024 * 1024,
  };
  const child = exec(command, options, (error, out, err) => {
    const status = error ? `failed (${error.code ?? error.signal})` : 'ok';
    done({ status, output: `${out}${err}`.trim().slice(-3000) });
  });
  child.stdin.end(); // commands can't ask questions
});

export default function InputArea({ onSend, onEdit, busy, messages }) {
  const [queue, setQueue] = useState([]);
  const [notes, setNotes] = useState([]);
  const [running, setRunning] = useState(''); // short text shown above the chat box, never replaces it
  const [editText, setEditText] = useState(''); // message typed while AI was busy
  const results = useRef([]);
  const seen = useRef(null);

  useEffect(() => {
    const last = messages[messages.length - 1];
    if (!last || last === seen.current) return;
    seen.current = last;
    setNotes([]);
    results.current = [];
    setQueue(last.role === 'assistant'
      ? [...parseEdits(last.content), ...parseRuns(last.content),
         ...parseInstalls(last.content), ...parseUninstalls(last.content)] : []);
  }, [messages]);

  // Send command/install/uninstall results to the AI once every question is answered
  useEffect(() => {
    if (queue.length || running || !results.current.length) return;
    const report = results.current.join('\n\n').replace(/@/g, '(at)');
    results.current = [];
    onSend(report);
  }, [queue, running]);

  const item = queue[0];

  useEffect(() => {
    if (item && autoApprove()) approve('y');
  }, [item]);

  async function approve(answer) {
    setQueue((old) => old.slice(1));
    const note = (text) => setNotes((old) => [...old, text]);
    const name = item.command || item.file || item.repo || item.uninstall;
    if (answer === 'n') return note(`Skipped ${name}`);

    if (item.repo) {
      setRunning('Scanning repo for skills...');
      try {
        const list = await installAllSkills(item.repo, (path, i, total) => {
          setRunning(`Installing ${i + 1}/${total}: ${path}`);
        });
        refreshSkills();
        const ok = list.filter((r) => r.startsWith('✓')).length;
        results.current.push(`Install skills from ${item.repo}:\n${list.join('\n')}`);
        note(`${ok === list.length ? '✓' : '⚠'} Installed ${ok}/${list.length} skills from ${item.repo}`);
      } catch (e) {
        note(`✗ ${item.repo}: ${e.message}`);
      }
      setRunning('');
    } else if (item.uninstall !== undefined) {
      if (!item.names.length) {
        note(`No installed skills matched "${item.uninstall}"`);
      } else {
        setRunning(`Removing 0/${item.names.length}...`);
        const list = removeManySkills(item.names, (n, i, total) => setRunning(`Removing ${i + 1}/${total}: ${n}`));
        refreshSkills();
        const ok = list.filter((r) => r.startsWith('✓')).length;
        results.current.push(`Uninstall skills matching "${item.uninstall}":\n${list.join('\n')}`);
        note(`${ok === list.length ? '✓' : '⚠'} Removed ${ok}/${list.length} skills`);
      }
      setRunning('');
    } else if (item.command) {
      setRunning(`Running: ${name.split('\n')[0].slice(0, 40)}`);
      const { status, output } = await run(item.command);
      results.current.push(`Command: ${name}\nResult: ${status}\n${output}`);
      note(`${status === 'ok' ? '✓' : '✗'} ${name}`);
      setRunning('');
    } else {
      try {
        applyEdit(item);
        note(`✓ Saved ${name}`);
      } catch (e) {
        note(`✗ ${name}: ${e.message}`);
      }
    }
  }

  // Typing & submitting while AI is busy, or while something needs y/n, asks for confirmation
  function handleChatSend(text) {
    if (busy || item || running) { setEditText(text); return; }
    onSend(text);
  }

  useInput((chars) => {
    const answer = chars.toLowerCase();
    if (answer !== 'y' && answer !== 'n') return;
    if (answer === 'y') onEdit(editText);
    setEditText('');
  }, { isActive: Boolean(editText) });

  useInput((chars) => {
    const answer = chars.toLowerCase();
    if (answer === 'y' || answer === 'n') approve(answer);
  }, { isActive: Boolean(item) && !running && !editText });

  return h(Box, { flexDirection: 'column', flexShrink: 0 },
    ...notes.map((n, i) => h(Text, { key: i, color: '#a78bfa', wrap: 'truncate' }, ` ${n}`)),
    editText
      ? h(Box, { paddingX: 1 },
          h(Text, { bold: true, color: ORANGE }, 'Editing this message? (y/n): '),
          h(Text, { dimColor: true }, editText))
      : item
        ? h(Box, { flexDirection: 'column', paddingX: 1 },
            h(Text, { bold: true, color: ORANGE },
              item.repo ? `Install all skills from ${item.repo}? (y/n)`
                : item.uninstall !== undefined
                  ? `Remove ${item.names.length} skill(s) matching "${item.uninstall}"? (y/n)`
                  : item.command ? `Run: ${item.command.split('\n')[0].slice(0, 50)} (y/n)`
                  : `${item.verb} ${item.file}? (y/n)`),
            item.uninstall !== undefined && item.names.length
              ? h(Text, { dimColor: true }, item.names.join(', '))
              : null)
        : running
          ? h(Text, { color: 'yellow' }, running)
          : null,
    h(ChatBox, { onSend: handleChatSend }),
  );
}