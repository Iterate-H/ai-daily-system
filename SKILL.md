---
name: ai-daily-system
description: 稳定生成并发送 AI 日报（文字+语音），带配置检查、质量门禁与失败自愈。
---

# AI Daily System Skill

## 目标
生成“过去24小时 AI 效率日报”，并稳定发送到 Telegram（文字+语音条）。

## 执行顺序（必须）
1. 先检查配置：`node ai-daily-system/scripts/check-config.mjs`
2. 若配置缺失：
   - 向用户询问缺失项（仅问缺失字段）
   - 回填配置：`node ai-daily-system/scripts/setup-config.mjs ...`
   - 再次执行 check-config，直到通过
3. 读取日报 prompt 与配置，生成日报内容
4. 发送文字与语音（asVoice=true）
5. 发送前做质量校验：`node ai-daily-system/scripts/validate-report.mjs <report.md>`
   - 校验失败：先自动修正并重试一次
   - 仍失败：发送失败回执 + 草稿预览（禁止静默失败）
6. 记录运行日志：`node ai-daily-system/scripts/log-run.mjs ...`

## 配置原则
- 配置驱动优先：优先读 YAML，不重复问用户
- 仅缺失时提问：首次补全后写回 config
- 策略与参数分离：模型/渠道/输出模式在 config 中维护

## 质量门禁
- 五个板块完整
- 行动建议恰好 3 条
- 至少 3 个可验证链接
- 禁止 TODO/待补充/TBD 占位词

## 来源白名单
github.com, huggingface.co, openai.com, anthropic.com, ai.meta.com, ai.googleblog.com, producthunt.com, docs.openclaw.ai, openclaw.ai
