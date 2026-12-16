#!/usr/bin/env node
/**
 * Drives a private Vite + Chromium instance of TypeScript Tutor.
 * The browser stays open in a daemon so a session survives from one command to the next.
 * Run from any cwd; the repo root is found from this file's location.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = findRepoRoot(scriptDir);
const runId = sanitizeRunId(process.env.TUTOR_VERIFY_RUN || 'default');
const runDir = path.join('/tmp/typescript-tutor-verify', runId);
const statePath = path.join(runDir, 'state.json');
const sockPath = path.join(runDir, 'control.sock');
const readyPath = path.join(runDir, 'browser.ready');
const artifactsDir = path.join(runDir, 'artifacts');
const STORAGE_KEY = 'typescript-tutor-progress-v1';

const command = process.argv[2];
const rest = process.argv.slice(3);

try {
  if (command === 'daemon') await daemon();
  else if (command === 'launch') await launch();
  else if (command === 'doctor') await doctor();
  else if (command === 'paths') printPaths(readState());
  else if (command === 'cleanup') await cleanup();
  else if (command === 'browser') await browserCommand(rest);
  else {
    console.error(
      'Usage: tutor-verify <launch|doctor|paths|cleanup|browser>\n' +
        'browser: goto, click, expect, prepare-question, answer, miss, finish-session,\n' +
        '         upload, download, snapshot, screenshot, storage, read, viewport',
    );
    process.exit(1);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

function findRepoRoot(start) {
  let dir = start;
  while (dir !== path.dirname(dir)) {
    const pkgPath = path.join(dir, 'package.json');
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      if (pkg.name === 'typescript-tutor') return dir;
    }
    dir = path.dirname(dir);
  }
  throw new Error('Could not find the typescript-tutor package from the helper path.');
}

function sanitizeRunId(value) {
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,40}$/.test(value)) {
    throw new Error('TUTOR_VERIFY_RUN must be 1–41 letters, numbers, dashes, or underscores.');
  }
  return value;
}

function readState() {
  if (!fs.existsSync(statePath)) {
    throw new Error(`No verification run "${runId}". Launch one first.`);
  }
  return JSON.parse(fs.readFileSync(statePath, 'utf8'));
}

function writeState(state) {
  fs.mkdirSync(runDir, { recursive: true });
  const tmp = `${statePath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, statePath);
}

function printPaths(state) {
  console.log(`run: ${state.runId}`);
  console.log(`url: ${state.url}`);
  console.log(`home: ${state.home}`);
  console.log(`artifacts: ${state.artifacts}`);
  console.log(`viteLog: ${state.viteLog}`);
  console.log(`browserLog: ${state.browserLog}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function alive(pid) {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function cmdline(pid) {
  try {
    return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').replaceAll('\0', ' ');
  } catch {
    return '';
  }
}

function killRecorded(pid, marker) {
  if (!pid) return 'absent';
  if (!alive(pid)) return 'already stopped';
  const commandLine = cmdline(pid);
  if (!commandLine.includes(marker)) {
    throw new Error(`Refusing to kill pid ${pid}; its command does not include "${marker}".`);
  }
  try {
    process.kill(-pid, 'SIGTERM');
  } catch {
    try {
      process.kill(pid, 'SIGTERM');
    } catch {
      return 'already stopped';
    }
  }
  return 'stopped';
}

async function waitUntilDead(pid) {
  const start = Date.now();
  while (alive(pid) && Date.now() - start < 4000) await sleep(100);
  if (!alive(pid)) return;
  try {
    process.kill(-pid, 'SIGKILL');
  } catch {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      /* already gone */
    }
  }
}

async function cleanup() {
  const state = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : null;
  if (!state) {
    console.log(`No run "${runId}" to clean up.`);
    return;
  }
  const vite = killRecorded(state.vitePid, 'vite.js');
  const browser = killRecorded(state.browserPid, 'tutor-verify.mjs');
  if (state.vitePid) await waitUntilDead(state.vitePid);
  if (state.browserPid) await waitUntilDead(state.browserPid);
  fs.rmSync(sockPath, { force: true });
  fs.rmSync(readyPath, { force: true });
  fs.rmSync(statePath, { force: true });
  console.log(`vite: ${vite}`);
  console.log(`browser: ${browser}`);
  console.log(`kept artifacts at ${state.artifacts}`);
}

async function freePort(start) {
  let port = start;
  for (;;) {
    const open = await new Promise((resolve) => {
      const server = net.createServer();
      server.once('error', () => resolve(false));
      server.listen(port, '127.0.0.1', () => {
        server.close(() => resolve(true));
      });
    });
    if (open) return port;
    port += 1;
    if (port > start + 30) throw new Error(`No free port from ${start} to ${port}.`);
  }
}

async function waitForHttp(url) {
  const start = Date.now();
  let last = 'no response';
  while (Date.now() - start < 90000) {
    try {
      const response = await fetch(url);
      const text = await response.text();
      if (response.ok && text.includes('<title>TypeScript Tutor</title>')) return;
      last = `HTTP ${response.status}`;
    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
    }
    await sleep(200);
  }
  throw new Error(`Vite did not serve ${url} (${last}).`);
}

function tail(file, lines = 40) {
  if (!fs.existsSync(file)) return '';
  const all = fs.readFileSync(file, 'utf8').trim().split('\n');
  return all.slice(-lines).join('\n');
}

async function launch() {
  fs.mkdirSync(artifactsDir, { recursive: true });
  if (fs.existsSync(statePath)) {
    const previous = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    if (alive(previous.vitePid) || alive(previous.browserPid)) {
      throw new Error(
        `Run "${runId}" is already up at ${previous.url}. Clean it up, or set TUTOR_VERIFY_RUN to a new id.`,
      );
    }
    fs.rmSync(sockPath, { force: true });
    fs.rmSync(readyPath, { force: true });
  }

  const viteBin = path.join(repoRoot, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!fs.existsSync(viteBin)) {
    throw new Error('Vite is not installed. From the repo root, run npm ci.');
  }

  const port = await freePort(4173);
  const url = `http://127.0.0.1:${port}/typescript-tutor/`;
  const viteLog = path.join(runDir, 'vite.log');
  const browserLog = path.join(runDir, 'browser.log');
  const state = {
    runId,
    repoRoot,
    port,
    url,
    home: runDir,
    artifacts: artifactsDir,
    viteLog,
    browserLog,
    vitePid: null,
    browserPid: null,
  };
  writeState(state);

  const viteFd = fs.openSync(viteLog, 'w');
  const vite = spawn(process.execPath, [viteBin, '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: repoRoot,
    detached: true,
    stdio: ['ignore', viteFd, viteFd],
  });
  vite.unref();
  fs.closeSync(viteFd);
  state.vitePid = vite.pid;
  writeState(state);

  try {
    await waitForHttp(url);
  } catch (error) {
    const detail = tail(viteLog);
    killRecorded(state.vitePid, 'vite.js');
    fs.rmSync(statePath, { force: true });
    throw new Error(`${error.message}\n${detail}`);
  }

  const browserFd = fs.openSync(browserLog, 'w');
  const browser = spawn(process.execPath, [path.join(scriptDir, 'tutor-verify.mjs'), 'daemon'], {
    cwd: repoRoot,
    detached: true,
    stdio: ['ignore', browserFd, browserFd],
    env: { ...process.env, TUTOR_VERIFY_RUN: runId },
  });
  browser.unref();
  fs.closeSync(browserFd);
  state.browserPid = browser.pid;
  writeState(state);

  const start = Date.now();
  while (!fs.existsSync(readyPath)) {
    if (!alive(browser.pid) || Date.now() - start > 90000) {
      const detail = tail(browserLog);
      killRecorded(state.browserPid, 'tutor-verify.mjs');
      killRecorded(state.vitePid, 'vite.js');
      fs.rmSync(statePath, { force: true });
      throw new Error(`Browser daemon did not become ready.\n${detail}`);
    }
    await sleep(200);
  }

  const ping = await request(sockPath, { action: 'ping' }, 20000);
  if (!ping.ok) {
    killRecorded(state.browserPid, 'tutor-verify.mjs');
    killRecorded(state.vitePid, 'vite.js');
    fs.rmSync(statePath, { force: true });
    throw new Error(ping.error || 'Browser ping failed.');
  }
  if (ping.pageError) throw new Error(`Page error: ${ping.pageError}`);
  if (ping.overlay) throw new Error('Vite error overlay is showing.');
  if (ping.heading !== 'Practice reading TypeScript.') {
    throw new Error(`App opened on "${ping.heading}" instead of the stage list.`);
  }

  fs.writeFileSync(
    path.join(artifactsDir, 'instance.txt'),
    `run: ${runId}\nurl: ${url}\nstarted: ${new Date().toISOString()}\n`,
  );
  console.log(`run: ${runId}`);
  console.log(`url: ${url}`);
  console.log(`artifacts: ${artifactsDir}`);
  console.log(`vitePid: ${state.vitePid}`);
  console.log(`browserPid: ${state.browserPid}`);
  console.log('heading: Practice reading TypeScript.');
}

function listeningInodes(port) {
  const hex = port.toString(16).toUpperCase().padStart(4, '0');
  const inodes = [];
  for (const file of ['/proc/net/tcp', '/proc/net/tcp6']) {
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, 'utf8').split('\n').slice(1)) {
      const parts = line.trim().split(/\s+/);
      if (parts.length < 10) continue;
      if (!parts[1].endsWith(`:${hex}`)) continue;
      if (parts[3] !== '0A') continue;
      inodes.push(parts[9]);
    }
  }
  return inodes;
}

function processHasInode(pid, inodes) {
  const wanted = new Set(inodes);
  const fdDir = `/proc/${pid}/fd`;
  if (!fs.existsSync(fdDir)) return false;
  for (const fd of fs.readdirSync(fdDir)) {
    try {
      const target = fs.readlinkSync(path.join(fdDir, fd));
      const match = /^socket:\[(\d+)\]$/.exec(target);
      if (match && wanted.has(match[1])) return true;
    } catch {
      /* fd vanished */
    }
  }
  return false;
}

async function doctor() {
  const state = readState();
  const problems = [];
  if (!alive(state.vitePid)) problems.push('Vite process is not running.');
  else if (!cmdline(state.vitePid).includes('vite.js') || !cmdline(state.vitePid).includes(String(state.port))) {
    problems.push('The recorded Vite pid is not this run’s Vite.');
  }
  if (!alive(state.browserPid)) problems.push('Browser daemon is not running.');
  else if (!cmdline(state.browserPid).includes('tutor-verify.mjs') || !cmdline(state.browserPid).includes('daemon')) {
    problems.push('The recorded browser pid is not this run’s daemon.');
  }
  const inodes = listeningInodes(state.port);
  if (!processHasInode(state.vitePid, inodes)) {
    problems.push(`Port ${state.port} is not owned by Vite pid ${state.vitePid}.`);
  }
  try {
    const response = await fetch(state.url);
    const text = await response.text();
    if (!response.ok || !text.includes('<title>TypeScript Tutor</title>')) {
      problems.push(`HTTP check failed for ${state.url}.`);
    }
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error));
  }
  let ping = null;
  if (problems.length === 0) {
    try {
      ping = await request(sockPath, { action: 'ping' }, 20000);
    } catch (error) {
      problems.push(error instanceof Error ? error.message : String(error));
    }
    if (ping && !ping.ok) problems.push(ping.error || 'Browser ping failed.');
    if (ping?.overlay) problems.push('Vite error overlay is showing.');
    if (ping?.pageError) problems.push(`Page error: ${ping.pageError}`);
  }
  if (problems.length > 0) {
    console.error('doctor: fail');
    for (const problem of problems) console.error(`- ${problem}`);
    console.error(`viteLog: ${state.viteLog}`);
    console.error(`browserLog: ${state.browserLog}`);
    process.exit(1);
  }
  console.log('doctor: ok');
  console.log(`run: ${state.runId}`);
  console.log(`url: ${state.url}`);
  console.log(`vitePid: ${state.vitePid}`);
  console.log(`browserPid: ${state.browserPid}`);
  console.log(`portOwnedBy: ${state.vitePid}`);
  console.log(`title: ${ping.title}`);
  console.log(`heading: ${ping.heading}`);
  console.log(`viewport: ${ping.viewport}`);
  console.log('overlay: none');
}

function parseFlags(args) {
  const flags = {};
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--absent' || arg === '--aria') {
      flags[arg.slice(2)] = true;
      continue;
    }
    if (!arg.startsWith('--')) throw new Error(`Unexpected argument "${arg}".`);
    const value = args[i + 1];
    if (value === undefined || value.startsWith('--')) throw new Error(`${arg} needs a value.`);
    flags[arg.slice(2)] = value;
    i += 1;
  }
  return flags;
}

async function browserCommand(args) {
  const action = args[0];
  if (!action) throw new Error('browser needs an action.');
  const flags = parseFlags(args.slice(1));
  const timeout = action === 'finish-session' ? 60000 : 30000;
  const result = await request(sockPath, { action, ...flags }, timeout);
  if (!result.ok) {
    console.error(result.error || 'Browser command failed.');
    if (result.heading) console.error(`heading: ${result.heading}`);
    process.exit(1);
  }
  if (result.lines?.length) {
    for (const line of result.lines) console.log(line);
  } else {
    console.log('ok');
  }
}

function request(sock, payload, timeoutMs) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(sock)) {
      reject(new Error(`Browser socket is missing (${sock}). Launch the run, or run doctor.`));
      return;
    }
    const socket = net.createConnection(sock);
    let buf = '';
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error(`Timed out after ${timeoutMs}ms waiting for the browser (${payload.action}).`));
    }, timeoutMs);
    socket.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    socket.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      const nl = buf.indexOf('\n');
      if (nl === -1) return;
      clearTimeout(timer);
      socket.end();
      try {
        resolve(JSON.parse(buf.slice(0, nl)));
      } catch (error) {
        reject(error);
      }
    });
    socket.on('connect', () => {
      socket.write(`${JSON.stringify(payload)}\n`);
    });
  });
}

async function daemon() {
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    throw new Error(
      'Playwright is not installed for the verifier. From the repo root:\n' +
        'npm install --prefix .cursor/skills/verify-typescript-tutor\n' +
        'npm exec --prefix .cursor/skills/verify-typescript-tutor -- playwright install chromium',
    );
  }
  const state = readState();
  fs.rmSync(sockPath, { force: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  let pageError = null;
  page.on('pageerror', (error) => {
    pageError = String(error);
  });

  let queue = Promise.resolve();
  const enqueue = (fn) => {
    const run = queue.then(fn, fn);
    queue = run.then(
      () => {},
      () => {},
    );
    return run;
  };

  await page.goto(state.url, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Practice reading TypeScript.', exact: true }).waitFor();

  const server = net.createServer((socket) => {
    let buf = '';
    socket.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      const nl = buf.indexOf('\n');
      if (nl === -1) return;
      const line = buf.slice(0, nl);
      buf = buf.slice(nl + 1);
      enqueue(async () => {
        let response;
        try {
          response = await handle(JSON.parse(line));
        } catch (error) {
          response = await failure(error);
        }
        if (!socket.destroyed) {
          socket.write(`${JSON.stringify(response)}\n`);
          socket.end();
        }
      });
    });
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(sockPath, () => resolve());
  });
  fs.writeFileSync(readyPath, 'ready\n');
  console.log(`daemon listening ${sockPath}`);

  async function failure(error) {
    let heading = '';
    try {
      heading = (await page.locator('h1.question').innerText()).trim();
    } catch {
      /* page may be mid-navigation */
    }
    return { ok: false, error: error instanceof Error ? error.message : String(error), heading };
  }

  function card(name) {
    return page
      .locator('li.stage-card, section.stage-card')
      .filter({ has: page.getByRole('heading', { level: 2, name, exact: true }) })
      .first();
  }

  function rootFor(message) {
    return message.card ? card(message.card) : page;
  }

  function targetFor(message) {
    const root = rootFor(message);
    if (message.role && message.text) {
      return root.getByRole(message.role).getByText(message.text, { exact: true });
    }
    if (message.role && message.name) {
      return root.getByRole(message.role, { name: message.name, exact: true });
    }
    if (message.text) return root.getByText(message.text, { exact: true });
    throw new Error('A browser expect needs --text, or --role and --name.');
  }

  function resolveOutput(file) {
    if (!file) throw new Error('This command needs --path.');
    const abs = path.isAbsolute(file) ? path.resolve(file) : path.join(state.artifacts, file);
    const relative = path.relative(state.artifacts, abs);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new Error(`Write evidence inside ${state.artifacts}. Relative --path values do that.`);
    }
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    return abs;
  }

  function loadExercises() {
    const dir = path.join(repoRoot, 'src/data/exercises');
    const bundled = fs
      .readdirSync(dir)
      .filter((name) => name.endsWith('.json'))
      .flatMap((name) => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')));
    const samplePath = path.join(repoRoot, 'examples/import-snippet.json');
    const sample = JSON.parse(fs.readFileSync(samplePath, 'utf8'));
    const fixtureDir = path.join(scriptDir, '..', 'fixtures');
    const fixtures = fs.existsSync(fixtureDir)
      ? fs
          .readdirSync(fixtureDir)
          .filter((name) => name.endsWith('.json'))
          .flatMap((name) => JSON.parse(fs.readFileSync(path.join(fixtureDir, name), 'utf8')))
      : [];
    return [...bundled, ...(Array.isArray(sample) ? sample : [sample]), ...fixtures];
  }

  async function customExercises() {
    return page.evaluate((key) => {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed.customExercises) ? parsed.customExercises : [];
      } catch {
        return [];
      }
    }, STORAGE_KEY);
  }

  async function exerciseOnScreen() {
    const question = (await page.locator('h1.question').innerText()).trim();
    const exercises = [...loadExercises(), ...(await customExercises())];
    const matches = exercises.filter((exercise) => exercise.question.trim() === question);
    if (matches.length !== 1) {
      throw new Error(
        matches.length === 0
          ? `No exercise question matches the heading "${question}".`
          : `More than one exercise uses the heading "${question}".`,
      );
    }
    return matches[0];
  }

  async function tapExplainLine() {
    const eyebrow = (await page.locator('p.eyebrow').innerText()).trim();
    // CSS uppercases the eyebrow, and innerText returns that rendered text.
    if (!/explain a line/i.test(eyebrow)) {
      return [`line: not-this-question`, `eyebrow: ${eyebrow}`];
    }
    await page.getByRole('button', { name: 'Line 1', exact: true }).click();
    await page.locator('.note').getByText('No line selected yet.', { exact: true }).waitFor({ state: 'hidden' });
    const note = (await page.locator('.note').innerText()).trim().replaceAll('\n', ' ');
    return [`line: tapped`, `eyebrow: ${eyebrow}`, `note: ${note}`];
  }

  async function chooseAnswer(mode) {
    const feedback = page.locator('.feedback');
    if ((await feedback.count()) > 0 && (await feedback.first().isVisible())) {
      throw new Error('Feedback is already showing. Choose the answer before Check.');
    }
    const exercise = await exerciseOnScreen();
    if (exercise.type === 'review-diff') await page.locator('.diff').waitFor();
    else await page.locator('pre.code').waitFor();
    const label =
      mode === 'miss' ? exercise.choices.find((choice) => choice !== exercise.answer) : exercise.answer;
    if (!label) throw new Error(`Exercise ${exercise.id} has no ${mode === 'miss' ? 'incorrect' : 'correct'} choice.`);
    await page
      .getByRole('group', { name: 'Answers', exact: true })
      .getByRole('button', { name: label, exact: true })
      .click();
    return { exercise, label };
  }

  async function handle(message) {
    if (message.action === 'ping') {
      const heading = (await page.locator('h1.question').innerText()).trim();
      const viewport = page.viewportSize();
      return {
        ok: true,
        lines: [
          `title: ${await page.title()}`,
          `heading: ${heading}`,
          `url: ${page.url()}`,
          `viewport: ${viewport?.width}x${viewport?.height}`,
          `overlay: ${(await page.locator('vite-error-overlay').count()) > 0 ? 'yes' : 'none'}`,
        ],
        title: await page.title(),
        heading,
        url: page.url(),
        viewport: `${viewport?.width}x${viewport?.height}`,
        overlay: (await page.locator('vite-error-overlay').count()) > 0,
        pageError,
      };
    }

    if (message.action === 'goto') {
      await page.goto(state.url, { waitUntil: 'domcontentloaded' });
      await page.getByRole('heading', { name: 'Practice reading TypeScript.', exact: true }).waitFor();
      return { ok: true, lines: ['heading: Practice reading TypeScript.'] };
    }

    if (message.action === 'click') {
      if (!message.role || !message.name) throw new Error('click needs --role and --name.');
      const locator = rootFor(message).getByRole(message.role, { name: message.name, exact: true });
      await locator.click();
      const lines = [`clicked: ${message.name}`];
      if (message.card) lines.push(`card: ${message.card}`);
      return { ok: true, lines };
    }

    if (message.action === 'expect') {
      const locator = targetFor(message);
      if (message.absent) {
        const count = await locator.count();
        for (let i = 0; i < count; i += 1) {
          if (await locator.nth(i).isVisible()) {
            throw new Error(`Expected this to be absent: ${message.text || message.name}`);
          }
        }
        return { ok: true, lines: [`absent: ${message.text || message.name}`] };
      }
      await locator.first().waitFor({ state: 'visible' });
      return { ok: true, lines: [`visible: ${message.text || message.name}`] };
    }

    if (message.action === 'prepare-question') {
      return { ok: true, lines: await tapExplainLine() };
    }

    if (message.action === 'answer' || message.action === 'miss') {
      const { exercise, label } = await chooseAnswer(message.action);
      return {
        ok: true,
        lines: [
          `question: ${exercise.question}`,
          `exercise: ${exercise.id}`,
          `type: ${exercise.type}`,
          `choice: ${label}`,
        ],
      };
    }

    if (message.action === 'finish-session') {
      const steps = [];
      for (let i = 0; i < 6; i += 1) {
        const heading = (await page.locator('h1.question').innerText()).trim();
        if (heading === 'Session done.') {
          const lede = (await page.locator('p.lede').innerText()).trim().replaceAll('\n', ' ');
          return {
            ok: true,
            lines: [`heading: ${heading}`, `lede: ${lede}`, `steps: ${steps.length}`, ...steps],
          };
        }
        const before = heading;
        const prep = await tapExplainLine();
        const { exercise } = await chooseAnswer('answer');
        await page.getByRole('button', { name: 'Check', exact: true }).click();
        await page.getByRole('status').getByText('Yes.', { exact: true }).waitFor();
        const dock = page.locator('.dock').getByRole('button', { name: /^(Next|See results)$/ });
        await dock.waitFor();
        const dockName = (await dock.innerText()).trim();
        if (dockName !== 'Next' && dockName !== 'See results') {
          throw new Error(`Expected Next or See results after Check, and the dock said "${dockName}".`);
        }
        await dock.click();
        await page.waitForFunction((previous) => {
          const node = document.querySelector('h1.question');
          return node !== null && node.textContent.trim() !== previous;
        }, before);
        steps.push(`step: ${exercise.type} ${exercise.id} ${prep[0]}`);
      }
      throw new Error('The session did not reach Session done.');
    }

    if (message.action === 'upload') {
      if (!message.file) throw new Error('upload needs --file.');
      const file = path.isAbsolute(message.file) ? message.file : path.join(repoRoot, message.file);
      if (!fs.existsSync(file)) throw new Error(`File not found: ${file}`);
      await page.locator('input[type="file"]').setInputFiles(file);
      const notice = page.locator('p.notice');
      const errors = page.locator('ul.errors');
      await Promise.race([
        notice.waitFor({ state: 'visible' }),
        errors.waitFor({ state: 'visible' }),
      ]);
      if ((await errors.count()) > 0 && (await errors.first().isVisible())) {
        throw new Error((await errors.innerText()).trim());
      }
      return { ok: true, lines: [`notice: ${(await notice.innerText()).trim()}`] };
    }

    if (message.action === 'download') {
      if (!message.role || !message.name) throw new Error('download needs --role and --name.');
      const dest = resolveOutput(message.path);
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        rootFor(message).getByRole(message.role, { name: message.name, exact: true }).click(),
      ]);
      await download.saveAs(dest);
      return { ok: true, lines: [`wrote: ${dest}`, `bytes: ${fs.statSync(dest).size}`] };
    }

    if (message.action === 'snapshot') {
      const dest = resolveOutput(message.path);
      const yaml = await page.locator('body').ariaSnapshot();
      const viewport = page.viewportSize();
      const body = [
        `title: ${await page.title()}`,
        `url: ${page.url()}`,
        `viewport: ${viewport?.width}x${viewport?.height}`,
        '',
        yaml,
        '',
      ].join('\n');
      fs.writeFileSync(dest, body);
      return { ok: true, lines: [`wrote: ${dest}`] };
    }

    if (message.action === 'screenshot') {
      const dest = resolveOutput(message.path);
      await page.screenshot({ path: dest, fullPage: true });
      return { ok: true, lines: [`wrote: ${dest}`] };
    }

    if (message.action === 'storage') {
      const summary = await page.evaluate((key) => {
        const raw = localStorage.getItem(key);
        if (!raw) return { results: 0, custom: 0 };
        try {
          const parsed = JSON.parse(raw);
          return {
            results: Array.isArray(parsed.results) ? parsed.results.length : 0,
            custom: Array.isArray(parsed.customExercises) ? parsed.customExercises.length : 0,
          };
        } catch {
          return { results: 0, custom: 0 };
        }
      }, STORAGE_KEY);
      return { ok: true, lines: [`results: ${summary.results}`, `custom: ${summary.custom}`] };
    }

    if (message.action === 'read') {
      const text = async (selector) => {
        const locator = page.locator(selector);
        if ((await locator.count()) === 0 || !(await locator.first().isVisible())) return '';
        return (await locator.first().innerText()).trim().replaceAll('\n', ' ');
      };
      const feedback = page.locator('.feedback');
      const statusText =
        (await feedback.count()) > 0 && (await feedback.first().isVisible())
          ? (await feedback.first().innerText()).trim().replaceAll('\n', ' ')
          : '';
      return {
        ok: true,
        lines: [
          `title: ${await page.title()}`,
          `heading: ${await text('h1.question')}`,
          `eyebrow: ${await text('p.eyebrow')}`,
          `lede: ${await text('p.lede')}`,
          `status: ${statusText}`,
        ],
      };
    }

    if (message.action === 'viewport') {
      const width = Number(message.width);
      const height = Number(message.height);
      if (!width || !height) throw new Error('viewport needs --width and --height.');
      await page.setViewportSize({ width, height });
      return { ok: true, lines: [`viewport: ${width}x${height}`] };
    }

    throw new Error(`Unknown browser action "${message.action}".`);
  }
}
