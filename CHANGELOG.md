# CHANGELOG

## 2026-03-19
### Added
- 初始化 ai-daily-system 目录骨架
- 新增配置文件：daily-report.yaml / templates.yaml / channels.yaml
- 新增日志文件：logs/run.jsonl / logs/error.jsonl

### Changed
- ai-intel:daily-0830 定时任务已重写为固定顺序流水线（Step1 读配置 → Step2 生成+发送 → Step3 强制写日志）
- `templates/ai-intel-daily-prompt.md` 已改为显式“三层渐进式上下文”（L1 开工 / L2 稳定 / L3 兜底）

### Added
- 新增日志脚本：`scripts/log-run.mjs`（统一写入 `logs/run.jsonl`，失败自动写入 `logs/error.jsonl`）
- 新增质量规则：`quality/rubric.md`
- 新增质量校验脚本：`scripts/validate-report.mjs`
- 新增 setup 两段式脚本：`scripts/check-config.mjs` 与 `scripts/setup-config.mjs`
- 新增每周改进建议脚本：`scripts/weekly-improvement-report.mjs`

### Fixed
- AI 日报质量门禁策略补充“自动自愈”：质检失败先自动修正重试 1 次，仍失败再发失败回执+草稿预览（避免静默失败）
