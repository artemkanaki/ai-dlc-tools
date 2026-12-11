#!/usr/bin/env node
// Measures the context a fresh session in this repo spends before any work: the smallest
// first-request context across the most recent Claude Code transcripts of the repo.
// The first request carries the system prompt, tools, MCP and skill listings, CLAUDE.md and the
// first message, so the smallest one is the session whose first message attached the least.
//
// Usage: node baseline.mjs [--sessions <N>]   (default 20)
//
// Prints JSON: { baseOverheadTokens, sampled, transcripts }. baseOverheadTokens is null when
// no transcript is found.

import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const sessionsArg = process.argv.indexOf('--sessions');
const limit = sessionsArg > 0 ? Number(process.argv[sessionsArg + 1]) : 20;

const root = (() => {
  try {
    return execSync('git rev-parse --show-toplevel', { encoding: 'utf8' }).trim();
  } catch {
    return process.cwd();
  }
})();

// Claude Code stores a project's transcripts under its path with non-alphanumerics replaced by "-".
const dir = join(homedir(), '.claude', 'projects', root.replace(/[^a-zA-Z0-9]/g, '-'));

const firstRequestTokens = (file) => {
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.includes('"usage"')) continue;
    const entry = JSON.parse(line);
    const usage = entry.type === 'assistant' ? entry.message?.usage : undefined;
    if (!usage) continue;
    const total = (usage.input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0);
    if (total > 0) return total;
  }
  return undefined;
};

const transcripts = existsSync(dir)
  ? readdirSync(dir)
      .filter((name) => name.endsWith('.jsonl'))
      .map((name) => join(dir, name))
      .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)
      .slice(0, limit)
  : [];

const sampled = transcripts.map(firstRequestTokens).filter((tokens) => tokens !== undefined);
const result = {
  baseOverheadTokens: sampled.length ? Math.min(...sampled) : null,
  sampled: sampled.length,
  transcripts: dir,
};
process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
