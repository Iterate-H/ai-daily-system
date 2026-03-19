#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const cfgPath = path.resolve(process.cwd(), 'ai-daily-system/config/daily-report.yaml');

function parseSimpleYaml(text) {
  const out = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^([a-zA-Z0-9_.-]+)\s*:\s*(.*)$/);
    if (m) out[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  return out;
}

const required = [
  'model.primary',
  'output.mode',
  'channel.name',
  'channel.target'
];

if (!fs.existsSync(cfgPath)) {
  console.log(JSON.stringify({ ok: false, missing: required, reason: 'config_not_found', path: cfgPath }, null, 2));
  process.exit(1);
}

const yaml = fs.readFileSync(cfgPath, 'utf8');
const cfg = parseSimpleYaml(yaml);

const missing = required.filter((k) => {
  // crude key check for nested yaml: search literal key in text
  return !new RegExp(`(^|\\n)\\s*${k.split('.').slice(-1)[0]}\\s*:`).test(yaml);
});

const ok = missing.length === 0;
console.log(JSON.stringify({ ok, missing, path: cfgPath }, null, 2));
process.exit(ok ? 0 : 1);
