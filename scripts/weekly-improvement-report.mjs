#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const base = path.resolve(process.cwd(), 'ai-daily-system');
const logsDir = path.join(base, 'logs');
const outDir = path.join(base, 'out');
fs.mkdirSync(outDir, { recursive: true });

const runFile = path.join(logsDir, 'run.jsonl');
const errFile = path.join(logsDir, 'error.jsonl');

function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      try { return JSON.parse(l); } catch { return null; }
    })
    .filter(Boolean);
}

const runs = readJsonl(runFile);
const errs = readJsonl(errFile);

const okCount = runs.filter((r) => r.status === 'ok').length;
const errCount = runs.filter((r) => r.status !== 'ok').length;
const total = runs.length;

const errByCode = errs.reduce((acc, e) => {
  const k = e.errorCode || 'unknown';
  acc[k] = (acc[k] || 0) + 1;
  return acc;
}, {});

const topErr = Object.entries(errByCode)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 3);

const date = new Date().toISOString().slice(0, 10);
const outPath = path.join(outDir, `weekly-improvement-${date}.md`);

const lines = [];
lines.push(`# AI日报每周改进建议 | ${date}`);
lines.push('');
lines.push('## 运行概览');
lines.push(`- 总运行次数: ${total}`);
lines.push(`- 成功次数: ${okCount}`);
lines.push(`- 失败次数: ${errCount}`);
lines.push('');
lines.push('## Top失败类型');
if (topErr.length === 0) {
  lines.push('- 本周无失败记录');
} else {
  for (const [code, count] of topErr) {
    lines.push(`- ${code}: ${count}次`);
  }
}
lines.push('');
lines.push('## 建议改进动作（需你确认后执行）');
lines.push('1) 如果语音失败>1次：提升语音兜底优先级（先短语音再长语音）。');
lines.push('2) 如果质量失败>1次：收紧输出模板，先保结构再扩展内容。');
lines.push('3) 若失败集中在同一错误码：优先修复该错误对应链路并加验证。');
lines.push('');
lines.push('## 确认口令');
lines.push('- 回复：`确认改进 1/2/3`（可多选）');

fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(JSON.stringify({ ok: true, outPath, total, okCount, errCount, topErr }, null, 2));
