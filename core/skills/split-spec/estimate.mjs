#!/usr/bin/env node
// Estimates the context a plan's implementation needs and packs its steps into tickets.
//
// Usage: node estimate.mjs <plan.md> [--context <file>]... [--base <tokens>]
//
// --context  a file the implementer reads once per ticket (standards docs, the implementing skill).
//            The plan counts once per ticket too, without its Steps section.
// --base     baseline tokens of a fresh session; overrides .claude/split-spec.local.json.
//
// Prints JSON to stdout. Exits 1 on bad input.

import { execSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const LOCAL_CONFIG = '.claude/split-spec.local.json';

const fail = (message) => {
  process.stderr.write(`${message}\n`);
  process.exit(1);
};

const parseArgs = (argv) => {
  const args = { plan: undefined, context: [], base: undefined };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--context') args.context.push(argv[(i += 1)]);
    else if (arg === '--base') args.base = Number(argv[(i += 1)]);
    else if (!args.plan) args.plan = arg;
    else fail(`Unexpected argument: ${arg}`);
  }
  if (!args.plan) fail('Usage: node estimate.mjs <plan.md> [--context <file>]... [--base <tokens>]');
  if (args.base !== undefined && !(args.base > 0)) fail('--base must be a positive number of tokens');
  return args;
};

const repoRoot = () => {
  try {
    return execSync('git rev-parse --show-toplevel', { encoding: 'utf8' }).trim();
  } catch {
    return process.cwd();
  }
};

const loadConfig = (root, baseArg) => {
  const defaults = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'defaults.json'), 'utf8'));
  const localPath = join(root, LOCAL_CONFIG);
  const local = existsSync(localPath) ? JSON.parse(readFileSync(localPath, 'utf8')) : {};
  const config = { ...defaults, ...local };

  let baseSource = 'fallback';
  let base = defaults.fallbackBaseOverheadTokens;
  if (baseArg !== undefined) {
    base = baseArg;
    baseSource = 'argument';
  } else if (local.baseOverheadTokens > 0) {
    base = local.baseOverheadTokens;
    baseSource = 'local';
  }
  return { config, base, baseSource };
};

const IMAGE = /\.(png|jpe?g|gif|webp)$/i;

const fileTokens = (root, path, config) => {
  const full = resolve(root, path);
  if (!existsSync(full) || !statSync(full).isFile()) return undefined;
  if (IMAGE.test(path)) return config.imageTokens;
  return Math.round(statSync(full).size / config.charsPerToken);
};

// Steps live under "## Steps" until the next "## " heading. A step starts with "N. ".
// Its continuation lines may carry:
//   **Files:** pattern `p.ts` (what to copy); read `a.ts` (`symbol`); edit `b.ts` (+40); new `c.ts` (+60)
//   **Delivers:** what works once the step lands; it closes a deliverable, the only place a ticket is cut
const stepsSection = (markdown) => {
  const section = markdown.split(/^## Steps\s*$/m)[1];
  if (section === undefined) fail('The plan has no "## Steps" section');
  return section.split(/^## /m)[0];
};

const parseSteps = (body) => {
  const steps = [];
  let current;
  for (const line of body.split('\n')) {
    const start = line.match(/^(\d+)\.\s+(.*)$/);
    if (start) {
      current = { number: Number(start[1]), text: start[2], chars: line.length, filesText: undefined, delivers: false };
      steps.push(current);
      continue;
    }
    if (!current) continue;
    current.chars += line.length + 1;
    const files = line.match(/^\s+\*\*Files:\*\*\s*(.*)$/);
    if (files) current.filesText = files[1];
    else if (/^\s+\*\*Delivers:\*\*/.test(line)) current.delivers = true;
    else if (current.filesText !== undefined && /^\s+(pattern|read|edit|new)\s/i.test(line)) {
      current.filesText += ` ${line.trim()}`;
    }
  }
  return steps;
};

const stepTitle = (text) => {
  const bold = text.match(/\*\*(.+?)\.?\*\*/);
  return (bold ? bold[1] : text.slice(0, 60)).trim();
};

const estimateStep = (step, root, config) => {
  const warnings = [];
  const files = [];
  let fileCost = 0;

  for (const entry of (step.filesText ?? '').split(';').map((e) => e.trim()).filter(Boolean)) {
    const match = entry.match(/^(pattern|read|edit|new)\s+`?([^`\s(]+)`?\s*(?:\(\+(\d+)\))?/i);
    if (!match) {
      warnings.push(`step ${step.number}: cannot parse "${entry}"`);
      continue;
    }
    const [, rawKind, path, linesText] = match;
    const kind = rawKind.toLowerCase();
    const lines = linesText ? Number(linesText) : 0;
    let readCost = 0;

    if (kind !== 'new') {
      const tokens = fileTokens(root, path, config);
      if (tokens === undefined) {
        warnings.push(`step ${step.number}: ${path} not found, counted as ${config.missingFileTokens} tokens`);
      }
      readCost = tokens ?? config.missingFileTokens;
      // A read naming its symbols is a grep and the ranges around the hits, not the whole file.
      const symbols = kind === 'read' ? (entry.match(/\(([^)]*)\)/)?.[1].match(/`[^`]+`/g) ?? []) : [];
      if (symbols.length) readCost = Math.min(readCost, symbols.length * config.symbolReadTokens);
      // A long file is read in the parts the step changes (the implement skill, step 2).
      if (kind === 'edit') readCost = Math.min(readCost, config.editReadCapTokens) * config.rereadFactor;
    }
    if ((kind === 'edit' || kind === 'new') && lines === 0) warnings.push(`step ${step.number}: ${kind} ${path} has no (+N) line count`);

    const cost = Math.round(readCost + lines * config.tokensPerChangedLine);
    files.push({ kind, path, lines, tokens: cost });
    fileCost += cost;
  }

  // The step's own text: the plan's overhead excludes the Steps section, since each ticket file
  // carries only its own steps.
  const textCost = step.chars / config.charsPerToken;
  const verifyCost = config.verifyRunsPerStep * config.verifyRunTokens;
  // Exploration: lookups beyond the Files line. Reasoning: the implementer's own thinking and
  // text, which stay in context for the session and grow with what it reads.
  const tokens = Math.round((fileCost + textCost + verifyCost) * config.explorationFactor * (1 + config.reasoningFactor));
  return {
    number: step.number,
    title: stepTitle(step.text),
    delivers: step.delivers,
    hasFiles: step.filesText !== undefined,
    files,
    tokens,
    warnings,
  };
};

const ticketTokens = (overhead, steps, config) =>
  Math.round(overhead + config.safetyFactor * steps.reduce((sum, s) => sum + s.tokens, 0));

// Greedy packing: a ticket closes only after a step that ends a deliverable. When the next step
// would push the ticket over budget, the ticket is cut after its last deliverable and the rest
// carries over.
const pack = (steps, overhead, budget, config) => {
  const tickets = [];
  let open = [];

  const close = (count) => {
    tickets.push(open.slice(0, count));
    open = open.slice(count);
  };

  for (const step of steps) {
    open.push(step);
    if (open.length > 1 && ticketTokens(overhead, open, config) > budget) {
      const lastDeliverable = open.slice(0, -1).findLastIndex((s) => s.delivers);
      if (lastDeliverable >= 0) close(lastDeliverable + 1);
    }
  }
  if (open.length) tickets.push(open);

  return tickets.map((ticketSteps, index) => {
    const tokens = ticketTokens(overhead, ticketSteps, config);
    return {
      ticket: index + 1,
      steps: ticketSteps.map((s) => s.number),
      tokens,
      overBudget: tokens > budget,
      endsOnDeliverable: ticketSteps.at(-1).delivers,
    };
  });
};

const main = () => {
  const args = parseArgs(process.argv.slice(2));
  const root = repoRoot();
  const { config, base, baseSource } = loadConfig(root, args.base);

  const planPath = resolve(root, args.plan);
  if (!existsSync(planPath)) fail(`Plan not found: ${args.plan}`);
  const plan = readFileSync(planPath, 'utf8');

  const warnings = [];
  const context = args.context.map((path) => {
    const tokens = fileTokens(root, path, config);
    if (tokens === undefined) warnings.push(`context file ${path} not found, counted as 0`);
    return { path, tokens: tokens ?? 0 };
  });
  const body = stepsSection(plan);
  const planTokens = Math.round((plan.length - body.length) / config.charsPerToken);
  const overhead = base + planTokens + context.reduce((sum, c) => sum + c.tokens, 0);

  const steps = parseSteps(body).map((step) => estimateStep(step, root, config));
  if (steps.length === 0) fail('The "## Steps" section has no numbered steps');
  steps.forEach((s) => warnings.push(...s.warnings));
  if (!steps.at(-1).delivers) warnings.push(`step ${steps.at(-1).number}: the last step has no Delivers line`);

  const budget = Math.round(config.windowTokens * config.budgetRatio);
  const tickets = pack(steps, overhead, budget, config);
  const single = ticketTokens(overhead, steps, config);

  const result = {
    verdict: single <= budget ? 'single' : tickets.some((t) => t.overBudget) ? 'oversized-deliverable' : 'split',
    budget,
    singleTicketTokens: single,
    overhead: { total: overhead, base, baseSource, plan: planTokens, context },
    stepsWithoutFiles: steps.filter((s) => !s.hasFiles).map((s) => s.number),
    deliverables: steps.filter((s) => s.delivers).map((s) => s.number),
    steps: steps.map(({ warnings: _, hasFiles: __, ...s }) => s),
    tickets,
    warnings,
  };
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
};

main();
