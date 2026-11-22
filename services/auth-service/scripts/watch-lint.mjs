#!/usr/bin/env node
// Continuous lint feedback for the dev container: re-lint on save.
//
// `node --watch --run=lint` only runs once and never fires again, so this
// watches the source tree directly and debounces a burst of writes into one
// run. Types are left to the tsc --watch process already running beside this
// one, so a type error is not printed twice.
import { spawn } from 'node:child_process';
import { existsSync, watch } from 'node:fs';

const ROOT = process.cwd();
const DEBOUNCE_MS = 300;
const WATCHED = ['src', 'test'].filter((dir) => existsSync(dir));
const EXT = new Set(['.ts', '.mts', '.cts', '.json']);

const colour = (code, text) =>
  process.stdout.isTTY ? `\u001b[${code}m${text}\u001b[0m` : text;
const red = (t) => colour('31', t);
const green = (t) => colour('32', t);
const dim = (t) => colour('2', t);
const bold = (t) => colour('1', t);

function run(command, args) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd: ROOT,
      shell: process.platform === 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    child.stdout.on('data', (chunk) => (out += chunk));
    child.stderr.on('data', (chunk) => (out += chunk));
    child.on('close', (code) => resolve({ code, out }));
    child.on('error', (error) =>
      resolve({ code: 1, out: `failed to start ${command}: ${error.message}` }),
    );
  });
}

async function check() {
  const started = Date.now();
  const lint = await run('node_modules/.bin/oxlint', [
    '--type-aware',
    '--deny-warnings',
    'src/',
    'test/',
  ]);

  const elapsed = dim(`${Date.now() - started}ms`);
  if (lint.code === 0) {
    console.log(`${green('✓ lint clean')} ${elapsed}`);
    return;
  }
  console.log(`${red('✗ lint problems')} ${elapsed}`);
  console.log(lint.out.trim());
  console.log('');
}

let timer = null;
let running = false;
let pending = false;

async function schedule() {
  if (running) {
    pending = true;
    return;
  }
  running = true;
  await check();
  running = false;
  if (pending) {
    pending = false;
    void schedule();
  }
}

function onChange(filename) {
  if (filename && !EXT.has(filename.slice(filename.lastIndexOf('.')))) return;
  clearTimeout(timer);
  timer = setTimeout(() => void schedule(), DEBOUNCE_MS);
}

for (const dir of WATCHED) {
  try {
    const watcher = watch(dir, { recursive: true }, (_event, filename) =>
      onChange(filename),
    );
    watcher.on('error', (error) =>
      console.error(red(`watch error: ${error.message}`)),
    );
  } catch (error) {
    console.error(red(`cannot watch ${dir}: ${error.message}`));
  }
}

console.log(
  bold('watch:lint') +
    dim(` watching ${WATCHED.join(', ')} — save a file to re-check`),
);
void check();
