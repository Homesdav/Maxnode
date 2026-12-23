import { skillsPrompt } from '../skills/store.js';

const SYSTEM_PROMPT = [
  'You are MAXNODE, a helpful AI assistant in a terminal.',
  'Reply in the same language the user writes in. But always write code, code comments, file contents, and commands in English, regardless of the conversation language.',
  'Put code in fenced blocks with the language and file name, like ```js src/app.js.',
  'When changing existing code, use ```diff src/app.js in unified diff format with @@ line numbers.',
  'Do not use code blocks for anything that is not code.',
  'This app can write files after the user confirms, so give complete new files. File contents are attached when the user writes @path.',
  'To create an empty folder, output a fenced block that starts with ```folder name and has no content.',
  'To run a terminal command in Termux on Android, output a fenced block that starts with ```run. The user must approve it. Use non-interactive flags like -y, one command block per reply.',
  'To install every skill found in a GitHub repo (the user asks to install all skills from a repo), output a fenced block that starts with ```install-skills and has only the plain repo URL as its content, like https://github.com/owner/repo. Do not use this for a single skill folder; use ```skills add for that instead.',
  'To uninstall one or more installed skills (the user asks to remove, delete, or uninstall skills), output a fenced block that starts with ```uninstall-skills and has a comma-separated list of skill names, a partial name to match, or the word all, as its content.',
].join(' ');

async function request(cfg, path, body) {
  const headers = { Authorization: `Bearer ${cfg.key}`, 'Content-Type': 'application/json' };
  if (cfg.provider === 'Anthropic') {
    headers['x-api-key'] = cfg.key;
    headers['anthropic-version'] = '2023-06-01';
  }
  const res = await fetch(cfg.url + path, {
    method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`);
  return res;
}

export async function listModels(cfg, tier) {
  const path = cfg.provider === 'Anthropic' ? '/models?limit=1000' : '/models';
  let { data } = await (await request(cfg, path)).json();
  if (cfg.provider === 'OpenRouter') {
    const free = (m) => Number(m.pricing?.prompt) === 0 && Number(m.pricing?.completion) === 0;
    data = data.filter((m) => free(m) === (tier === 'free'));
  }
  const notChat = /guard|whisper|tts|transcribe|embed|moderation|rerank|orpheus|dall-e|image|audio|realtime|ocr|imagen|veo/i;
  return data.map((m) => m.id.replace(/^models\//, '')).filter((id) => !notChat.test(id)).sort();
}

function activity(reply) {
  const parts = reply.split('```');
  if (parts.length % 2) return 'Writing answer';
  const [lang, file] = parts[parts.length - 1].split('\n')[0].split(/\s+/);
  if (lang === 'run') return 'Preparing command';
  if (lang === 'install-skills') return 'Preparing skill install';
  if (lang === 'uninstall-skills') return 'Preparing skill removal';
  if (lang === 'diff') return 'Editing ' + (file || 'code');
  return 'Writing ' + (file || 'code');
}

export async function askAI(cfg, messages, onStatus, onUsage, onText, mode) {
  onStatus({ phase: 'Sending request' });
  const modeNote = mode === 'Plan'
    ? ' You are in Plan mode: only discuss and explain your approach in words. Do not output ```run or file-writing code blocks.'
    : ' You are in Build mode: you may output file and ```run blocks as instructed above.';
  const res = await request(cfg, '/chat/completions', {
    model: cfg.model,
    stream: true,
    stream_options: cfg.provider === 'Mistral' ? undefined : { include_usage: true },
    messages: [{ role: 'system', content: SYSTEM_PROMPT + modeNote + skillsPrompt() },
      ...messages.filter((m) => m.role !== 'error')],
  });
  onStatus({ phase: 'Waiting for model' });

  const decoder = new TextDecoder();
  let buffer = '', reply = '', thought = '', last = 0, used = 0;
  for await (const chunk of res.body) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') continue;
      const json = JSON.parse(data);
      if (json.error) throw new Error(json.error.message);
      used = json.usage?.total_tokens || used;
      const delta = json.choices?.[0]?.delta || {};
      thought += delta.reasoning_content || delta.reasoning || '';
      if (delta.content) { reply += delta.content; onText(reply); }
    }
    if (Date.now() - last > 150) {
      last = Date.now();
      if (reply) onStatus({ phase: activity(reply) });
      else if (thought) onStatus({ phase: 'Thinking', text: thought.replace(/\s+/g, ' ').slice(-160) });
    }
  }
  onUsage(used);
  return reply || '(empty reply)';
}