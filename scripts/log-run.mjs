#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...rest] = a.replace(/^--/, '').split('=');
    return [k, rest.join('=') || 'true'];
  })
);

const base = path.resolve(process.cwd(), 'ai-daily-system');
const logsDir = path.join(base, 'logs');
fs.mkdirSync(logsDir, { recursive: true });

const entry = {
  runId: args.runId || `manual-${Date.now()}`,
  time: new Date().toISOString(),
  model: args.model || '',
  channel: args.channel || 'telegram',
  templateVersion: args.templateVersion || 'v1',
  durationMs: Number(args.durationMs || 0),
  status: args.status || 'ok',
  errorCode: args.errorCode || ''
};

fs.appendFileSync(path.join(logsDir, 'run.jsonl'), JSON.stringify(entry) + '\n');

if (entry.status !== 'ok') {
  const err = {
    runId: entry.runId,
    time: entry.time,
    errorCode: entry.errorCode || 'unknown',
    message: args.message || 'run failed'
  };
  fs.appendFileSync(path.join(logsDir, 'error.jsonl'), JSON.stringify(err) + '\n');
}

console.log(JSON.stringify({ ok: true, entry }, null, 2));
