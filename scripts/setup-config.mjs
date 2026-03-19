#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...rest] = a.replace(/^--/, '').split('=');
    return [k, rest.join('=') || ''];
  })
);

const base = path.resolve(process.cwd(), 'ai-daily-system/config');
const file = path.join(base, 'daily-report.yaml');
fs.mkdirSync(base, { recursive: true });

const model = args.model || 'openai-codex/gpt-5.3-codex';
const outputMode = args.outputMode || 'text_and_voice';
const channel = args.channel || 'telegram';
const target = args.target || '';

if (!target) {
  console.error('missing --target=<chatId>');
  process.exit(2);
}

const content = `version: 1
schedule:
  timezone: Asia/Shanghai
  time: "08:30"
model:
  primary: ${model}
  fallback: ""
output:
  mode: ${outputMode}
  max_chars: 1200
channel:
  name: ${channel}
  target: "${target}"
safety:
  require_preview: false
  max_retries: 1
`;

fs.writeFileSync(file, content, 'utf8');
console.log(JSON.stringify({ ok: true, path: file, model, outputMode, channel, target }, null, 2));
