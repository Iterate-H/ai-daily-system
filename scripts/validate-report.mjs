#!/usr/bin/env node
import fs from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node ai-daily-system/scripts/validate-report.mjs <report.md>');
  process.exit(2);
}

const text = fs.readFileSync(file, 'utf8');
const mustHeaders = ['🚨 核心关注', '🛠 工具箱更新', '📉 行业降噪', '✅ 今日行动建议', '💡 Insight'];
const missing = mustHeaders.filter((h) => !text.includes(h));
const actionCount = (text.match(/^\s*[1-3]\)\s+/gm) || []).length;
const linkCount = (text.match(/https?:\/\//g) || []).length;
const banned = ['TODO', '待补充', 'TBD', 'lorem ipsum'].filter((k) => text.includes(k));
const sEmptyOk = text.includes('宁缺毋滥') || text.includes('无可验证 S 级');

const ok = missing.length === 0 && actionCount === 3 && linkCount >= 3 && banned.length === 0;
const result = {
  ok,
  missingHeaders: missing,
  actionCount,
  linkCount,
  bannedTokens: banned,
  sEmptyHintPresent: sEmptyOk
};

console.log(JSON.stringify(result, null, 2));
process.exit(ok ? 0 : 1);
