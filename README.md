<p align="center">
<img src="https://raw.githubusercontent.com/<your-username>/maxnode/main/image/maxnode.jpg" width="96" alt="MAXNODE logo">
</p>

<h1 align="center">MAXNODE</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/maxnode"><img src="https://img.shields.io/npm/v/maxnode.svg" alt="npm version"></a>
  <img src="https://img.shields.io/node/v/maxnode.svg" alt="node version">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green.svg" alt="MIT license"></a>
</p>

<p align="center">
  A terminal AI chat assistant that chats, writes files, edits code,<br>
  runs shell commands, and installs AI skills — with your confirmation<br>
  before anything happens.
</p>

---

## Table of contents

- [What is MAXNODE?](#what-is-maxnode)
- [Features](#features)
- [Requirements](#requirements)
- [Installation](#installation)
  - [Install from npm](#install-from-npm)
  - [Install from GitHub (from source)](#install-from-github-from-source)
  - [Updating](#updating)
  - [Uninstalling](#uninstalling)
- [Usage](#usage)
  - [First run](#first-run)
  - [Everyday use](#everyday-use)
- [Modes: Plan and Build](#modes-plan-and-build)
- [Slash commands](#slash-commands)
- [Skills](#skills)
- [Referencing files with @](#referencing-files-with-)
- [Where things are stored](#where-things-are-stored)
- [Safety notes](#safety-notes)
- [Troubleshooting](#troubleshooting)
- [Project structure](#project-structure)
- [Contributing](#contributing)
- [License](#license)

## What is MAXNODE?

MAXNODE is a terminal-based AI chat assistant. Instead of a web page, it runs
as a full-screen interface right inside your terminal, built with
[Ink](https://github.com/vadimdemedes/ink) (a React renderer for command-line
apps). You chat with it the same way you'd chat with any AI assistant, but
because it's a terminal app, it can also:

- read a file you point it at
- propose changes to your code as a diff
- create new files and folders
- run shell commands on your behalf
- install extra instructions ("skills") from the community or your own repos

Every file write and every shell command requires your explicit `y`
confirmation before it happens (unless you turn that off yourself — see
[Safety notes](#safety-notes)).

MAXNODE works anywhere Node.js runs: Termux on Android, Linux, macOS, or
Windows.

## Features

- Full-screen chat UI in the terminal
- Works with free and paid AI providers: OpenRouter, Groq, Google Gemini,
  OpenAI, Anthropic, DeepSeek, Mistral — pick whichever you have a key for
- Streaming replies — text appears as the model writes it, not all at once
- Syntax-highlighted code blocks and rendered Markdown tables, built for
  narrow terminal screens (including phones)
- **Plan mode** (discussion only) and **Build mode** (can write files and run
  commands) — toggle instantly with `Esc`
- File creation and editing, shown as a diff when editing, with a `(y/n)`
  confirmation before anything is written to disk
- Shell command execution, with the exact command shown and a `(y/n)`
  confirmation before anything runs
- An optional **auto-approve** setting to skip confirmations when you want to
  move fast (off by default)
- Skills: install instruction sets from a single GitHub `SKILL.md` file, a
  local folder, or every `SKILL.md` found anywhere in an entire repo at once
  — and uninstall them the same way, individually or by pattern
- Slash commands (`/help`, `/settings`, `/history`, etc.) with a searchable
  autocomplete menu
- Chat history saved locally per session, reopenable later with `/history`
- A `/settings` menu for your display name, auto-approve, and more

## Requirements

- **Node.js 18 or later** (check with `node -v`)
- An API key from at least one supported AI provider — several (Groq,
  OpenRouter, Google Gemini) have usable free tiers, so you don't need to pay
  anything to try MAXNODE

## Installation

You can install MAXNODE two ways: as a published package from **npm** (the
quick way), or by cloning the source from **GitHub** (if you want to read,
modify, or contribute to the code).

### Install from npm

```bash
npm install -g maxnode
```

This installs MAXNODE globally and adds a `maxnode` command to your `PATH`.
On most systems this is all you need — skip ahead to [Usage](#usage).

On Termux (Android), make sure Node.js is installed first:

```bash
pkg install nodejs
npm install -g maxnode
```

### Install from GitHub (from source)

Use this if you want to look at or change the code, or if you can't use
`npm install -g` on your device (some mobile/Termux setups restrict global
npm installs).

```bash
git clone https://github.com/<your-username>/maxnode.git
cd maxnode
npm install
```

On Termux, install `git` and `nodejs` first:

```bash
pkg install nodejs git
git clone https://github.com/<your-username>/maxnode.git
cd maxnode
npm install
```

From source, you run MAXNODE with `node /path/to/maxnode/src/index.js`
instead of the plain `maxnode` command — see [Usage](#usage) for both forms.

### Updating

If installed via npm:

```bash
npm update -g maxnode
```

If installed from source:

```bash
cd maxnode
git pull
npm install
```

### Uninstalling

If installed via npm:

```bash
npm uninstall -g maxnode
```

If installed from source, just delete the cloned folder. Either way, your
settings, saved skills, and chat history live in a separate folder in your
home directory and are untouched by uninstalling — see
[Where things are stored](#where-things-are-stored) if you want to remove
those too.

## Usage

Always run MAXNODE from the folder you want it to work in — that folder
becomes the root for any file it creates, edits, or reads with `@file`. It
will not write outside that folder.

**If installed via npm:**

```bash
mkdir -p ~/myproject && cd ~/myproject
maxnode
```

**If running from source:**

```bash
mkdir -p ~/myproject && cd ~/myproject
node /path/to/maxnode/src/index.js
```

(Tip: add an alias like `alias maxnode='node /path/to/maxnode/src/index.js'`
to your shell profile so you can just type `maxnode` either way.)

### First run

The first time you start MAXNODE, it walks you through a short setup:

1. Choose **Free** or **Paid**
2. Choose a provider (e.g. Groq, OpenRouter, Gemini, OpenAI...)
3. Paste your API key — this is sent only to that provider, never anywhere
   else
4. Choose a model from that provider's list
5. Choose whether to save this setup, so you skip these steps next time

Type `/setup` any time afterward to change your provider or model.

### Everyday use

Once set up, just type and press Enter to chat. A few things to know:

- Type `/` with nothing after it to see every available command and
  installed skill in a searchable menu.
- Write `@path/to/file` anywhere in a message to attach that file's content
  — see [Referencing files with @](#referencing-files-with-).
- If MAXNODE proposes a file change or a shell command, you'll see exactly
  what it wants to do and a `(y/n)` prompt before it happens.
- Press **Esc** to switch between Plan and Build mode at any time.

## Modes: Plan and Build

Press **Esc** to toggle between the two modes, shown in the status bar:

- **Plan** — MAXNODE will only discuss, explain, and plan in words. It will
  not propose file changes or shell commands. Use this when you just want to
  think something through first.
- **Build** — MAXNODE can propose file changes (shown as a diff for edits)
  and shell commands, each requiring your `(y/n)` confirmation before
  anything happens (unless auto-approve is on).

## Slash commands

| Command | Description |
|---|---|
| `/help` | List all available commands |
| `/about` | Show MAXNODE's version and project info |
| `/settings` | Open the interactive settings menu |
| `/profile` | Show your local username and ID |
| `/new` | Start a brand-new conversation |
| `/history` | Browse and reopen past conversations |
| `/clear` | Clear the screen |
| `/skills` | List, add, or remove skills |
| `/setup` | Change your AI provider or model |
| `/model` | Show the currently selected model |
| `/exit` | Quit MAXNODE |

Type `/` on its own at any time to open a searchable menu of every command
above, plus every skill you currently have installed.

## Skills

A **skill** is a `SKILL.md` file that gives MAXNODE extra, specialized
instructions for a particular kind of task — for example, a skill for
frontend design, a particular coding style, or a security-testing workflow.

Install a single skill from a GitHub link or a local folder:

```
/skills add https://github.com/owner/repo/tree/main/path/to/skill
/skills add /path/to/local/skill/folder
```

Remove one:

```
/skills remove skill-name
```

You can also just ask MAXNODE directly, in plain language, to install or
remove every skill found anywhere in a repo:

```
Install all the skills in this repo https://github.com/owner/repo
Uninstall all skills with "malware" in the name
Uninstall all skills
```

MAXNODE will find every `SKILL.md` in the repo, show you what it's about to
do, and ask for a single `(y/n)` confirmation before installing or removing
them, showing progress as it goes.

Once a skill is installed, type `/` and its name appears alongside the
built-in commands. Select it, optionally followed by a task, to use it for
that message only:

```
/frontend-design create a landing page for a coffee shop
```

> **Only install skills you trust.** A skill's instructions are sent to the
> AI model as part of every message while it's active, and can shape what
> the AI proposes — including which shell commands it suggests running.

## Referencing files with @

Write `@path/to/file` anywhere in a message to attach that file's full
contents to what you send the AI, relative to the folder MAXNODE was started
in:

```
explain what this does: @src/index.js
fix the bug in @server.js based on the error above
```

## Where things are stored

MAXNODE keeps your personal data in a `.maxnode` folder in your home
directory — never inside the project folder you're working in, so it's
never accidentally committed to a project's git repository:

- `settings.json` — your display name, saved provider/model, auto-approve
  preference
- `skills/` — every skill you've installed
- `history/` — saved past conversations

## Safety notes

- File writes and shell commands are **off by default** until you confirm
  each one individually with `y`.
- File writes are restricted to the folder MAXNODE was started in — it
  cannot write outside that folder.
- Shell commands run with **no such restriction**. Always read a proposed
  command before approving it — this matters even more with a skill active
  that can propose security-testing commands (e.g. `curl`, `sqlmap`, `nmap`).
- **Auto-approve** (in `/settings`) skips every `(y/n)` prompt automatically.
  Only turn it on when you're confident in what you're asking the AI to do,
  and turn it back off afterward.
- Only run commands against, or scan, systems and targets you own or have
  explicit written permission to test.

## Troubleshooting

- **`maxnode: command not found` after `npm install -g maxnode`** — your
  global npm `bin` folder may not be on your `PATH`. Run `npm config get
  prefix` and make sure `<that path>/bin` is in your shell's `PATH`, or use
  [Install from GitHub](#install-from-github-from-source) instead and run it
  with `node`.
- **`npm install -g` fails on Termux** — some Android/Termux setups restrict
  global installs. Use [Install from GitHub](#install-from-github-from-source)
  and an alias instead.
- **A command you approved fails** — the exact error is shown and sent back
  to the AI automatically so it can try a different approach.
- **Garbled or missing borders/characters** — this is usually your
  terminal's font. Try a monospace font with good Unicode coverage, such as
  JetBrains Mono or Cascadia Mono.

## Project structure

```
maxnode/
├── package.json
├── .gitignore
├── README.md
├── LICENSE
└── src/
    ├── index.js            # entry point, screen layout, main state
    ├── api/
    │   ├── ai.js           # provider requests, streaming, system prompt
    │   └── providers.js    # list of supported AI providers
    ├── commands/
    │   └── index.js        # slash command handling
    ├── config/
    │   └── store.js        # reads/writes settings
    ├── history/
    │   └── store.js        # saves/loads past conversations
    ├── skills/
    │   └── store.js        # install/remove/list skills
    ├── tools/
    │   └── files.js        # safe file read/write, diff patching
    └── ui/
        ├── ChatBox.js      # the input box and "/" command menu
        ├── CodeBlock.js    # syntax-highlighted code rendering
        ├── InputArea.js    # confirmations, running commands, skill installs
        ├── Message.js      # renders one chat message (text, tables, code)
        ├── Picker.js       # generic searchable list picker
        ├── Settings.js     # the /settings menu
        ├── Setup.js        # first-run provider/model setup
        ├── StatusBar.js    # bottom status line
        ├── Table.js        # Markdown table rendering
        ├── Thinking.js     # "thinking" / activity spinner
        ├── cat.txt         # ASCII cat shown on an empty chat
        └── little-cat.txt   # smaller cat for short screens
```

## Contributing

Issues and pull requests are welcome. If you're proposing a larger change,
consider opening an issue first to discuss the approach.

## License

MIT — see [LICENSE](LICENSE).
