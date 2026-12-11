#!/usr/bin/env node
// Moves a plan's steps into ticket files and replaces the plan's Steps section with a Tickets index.
//
// Usage: node write-tickets.mjs <plan.md> <tickets.json>
//
// tickets.json: { "tickets": [ { "slug": "loan-limit", "title": "...",
//   "steps": [1, 2, 3], "blockedBy": [1], "estimate": "177k" } ] }
// What a ticket delivers and the ACs it proves stay in its steps' Delivers lines, their one source.
// Tickets are numbered in array order; blockedBy holds ticket numbers. Every step goes to exactly
// one ticket. Writes <plan-dir>/<plan-name>-tickets/<slug>-<NN>.md. Exits 1 on bad input.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

const fail = (message) => {
  process.stderr.write(`${message}\n`);
  process.exit(1);
};

const [planPath, ticketsPath] = process.argv.slice(2);
if (!planPath || !ticketsPath) fail('Usage: node write-tickets.mjs <plan.md> <tickets.json>');

const plan = readFileSync(planPath, 'utf8');
const { tickets } = JSON.parse(readFileSync(ticketsPath, 'utf8'));
if (!Array.isArray(tickets) || tickets.length === 0) fail('tickets.json has no tickets');

// "## " sections, each keeping its heading line; the preamble is everything before the first one.
const parts = plan.split(/^(?=## )/m);
const preamble = parts[0].startsWith('## ') ? '' : parts.shift();
const sections = parts.map((text) => ({ heading: text.split('\n')[0].slice(3).trim(), text }));

const stepsSection = sections.find((s) => s.heading === 'Steps');
if (!stepsSection) fail('The plan has no "## Steps" section; were its tickets written already?');

// Top-level numbered steps, each with its indented continuation. Text before the first is dropped.
const blocks = new Map();
for (const block of stepsSection.text.split(/^(?=\d+\.\s)/m).slice(1)) {
  blocks.set(Number(block.match(/^(\d+)\./)[1]), `${block.trimEnd()}\n`);
}

const assigned = tickets.flatMap((t) => t.steps);
const duplicate = assigned.find((n, i) => assigned.indexOf(n) !== i);
if (duplicate !== undefined) fail(`Step ${duplicate} is in more than one ticket`);
const missing = [...blocks.keys()].filter((n) => !assigned.includes(n));
if (missing.length) fail(`Steps in no ticket: ${missing.join(', ')}`);
const unknown = assigned.filter((n) => !blocks.has(n));
if (unknown.length) fail(`Steps not in the plan: ${unknown.join(', ')}`);

const planAcs = [...plan.matchAll(/^### AC (\d+)/gm)].map((m) => Number(m[1]));
const delivers = [...stepsSection.text.matchAll(/^\s+\*\*Delivers:\*\*(.*)$/gm)].map((m) => m[1]).join(' ');
const provedAcs = [...delivers.matchAll(/AC (\d+)/g)].map((m) => Number(m[1]));
const unproved = planAcs.filter((n) => !provedAcs.includes(n));
if (unproved.length) process.stderr.write(`warning: ACs no Delivers line proves: ${unproved.join(', ')}\n`);

const planName = basename(planPath, '.md');
const folder = `${planName}-tickets`;
const fileName = (ticket, index) => {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(ticket.slug ?? '')) fail(`Ticket ${index + 1}: slug must be kebab-case`);
  return `${ticket.slug}-${String(index + 1).padStart(2, '0')}.md`;
};
const files = tickets.map(fileName);
const list = (numbers, render) => (numbers?.length ? numbers.map(render).join(', ') : '');

mkdirSync(join(dirname(planPath), folder), { recursive: true });
tickets.forEach((ticket, index) => {
  const path = join(dirname(planPath), folder, files[index]);
  if (existsSync(path)) fail(`${path} exists already`);
  const blockedBy = list(ticket.blockedBy, (n) => `[${files[n - 1]}](${files[n - 1]})`) || 'none';
  const body = [
    `# ${ticket.title}`,
    '',
    `**Plan:** [${planName}.md](../${planName}.md)`,
    `**Blocked by:** ${blockedBy}`,
    '**Status:** Todo',
    `**Estimate:** ${ticket.estimate}`,
    '**Actual:**',
    '',
    '## Steps',
    '',
    ticket.steps.map((n) => blocks.get(n)).join('\n'),
    '## Handoff',
    '',
    '<!-- Filled by the implementer when the ticket is done: divergences from the plan, names that changed, anything left undone. -->',
    '',
  ].join('\n');
  writeFileSync(path, body);
  process.stdout.write(`${path}\n`);
});

const index = [
  '## Tickets',
  '',
  'The steps live in the ticket files, implemented one per session in this order with the `implement` skill.',
  '',
  ...tickets.map((t, i) => `${i + 1}. [${files[i]}](${folder}/${files[i]})`),
  '',
  '',
].join('\n');

const out = sections
  .filter((s) => s.heading !== 'Tickets')
  .map((s) => (s.heading === 'Steps' ? index : s.text));
writeFileSync(planPath, preamble + out.join(''));
process.stdout.write(`${planPath}\n`);
