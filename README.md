# AI Daily System

> 可配置、可审计、可自动改进的 AI 日报生成系统。

每天自动扫描全球 AI 动态（GitHub Trending、Hugging Face、OpenAI/Anthropic/Google/Meta 官方博客、Product Hunt），生成反炒作的效率日报，推送到 Telegram（文字 + 语音）。

## 特性

- **配置驱动** — 所有参数（模型、渠道、时间、输出模式）集中在 YAML 中，无硬编码
- **质量门禁** — 自动校验板块完整性、行动建议数量、链接可验证性，不合格自动修正重试
- **运行审计** — 每次执行写入 JSONL 日志，可追溯每一次成功/失败
- **自动改进** — 周报脚本分析失败模式，给出可操作的改进建议
- **三层容错** — 开工层 → 稳定层 → 兜底层，禁止静默失败

## 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/<your-username>/ai-daily-system.git
cd ai-daily-system
```

### 2. 创建配置文件

```bash
cp config/daily-report.yaml.example config/daily-report.yaml
```

编辑 `config/daily-report.yaml`，填入你的 Telegram Chat ID：

```yaml
channel:
  name: telegram
  target: "你的ChatID"    # 替换为真实值
```

或者用脚本一步到位：

```bash
node scripts/setup-config.mjs \
  --target=你的ChatID \
  --channel=telegram \
  --model=openai-codex/gpt-5.3-codex \
  --outputMode=text_and_voice
```

### 3. 验证配置

```bash
node scripts/check-config.mjs
```

输出 `{ "ok": true }` 即配置就绪。

### 4. 配合 Claude Code 使用

本系统设计为 Claude Code 的 Skill（见 `SKILL.md`）。将项目放在工作目录下，Claude Code 会自动读取 SKILL.md 并按流程执行：

1. 检查配置 → 2. 生成日报 → 3. 质量校验 → 4. 发送 → 5. 记录日志

## 项目结构

```
ai-daily-system/
├── config/                          # 配置文件
│   ├── daily-report.yaml.example    # 配置模板（入库）
│   ├── daily-report.yaml            # 你的实际配置（不入库）
│   ├── channels.yaml                # 渠道参数（Telegram 发送选项）
│   └── templates.yaml               # 模板元数据与板块定义
├── scripts/                         # 工具脚本（Node.js ESM）
│   ├── check-config.mjs             # 检查配置完整性
│   ├── setup-config.mjs             # 初始化/更新配置
│   ├── validate-report.mjs          # 质量门禁校验
│   ├── log-run.mjs                  # 写入运行日志
│   └── weekly-improvement-report.mjs # 生成每周改进建议
├── templates/
│   └── ai-intel-daily-prompt.md     # 日报生成 Prompt（核心）
├── quality/
│   └── rubric.md                    # 质量验证规则定义
├── logs/                            # 运行日志（不入库）
│   ├── run.jsonl                    # 所有运行记录
│   └── error.jsonl                  # 错误详情
├── out/                             # 输出产物（不入库）
├── tmp/                             # 临时文件（不入库）
├── SKILL.md                         # Claude Code Skill 定义
└── CHANGELOG.md                     # 变更记录
```

## 执行流程

```
检查配置 → 读取 Prompt → AI 生成日报 → 质量校验 → 发送 Telegram → 写日志
                                         ↓ 失败
                                   自动修正重试 1 次
                                         ↓ 仍失败
                                   发送失败回执 + 草稿预览
```

## 配置详解

### `config/daily-report.yaml` — 主配置

| 字段 | 说明 | 可选值 |
|------|------|--------|
| `schedule.timezone` | 时区 | 如 `Asia/Shanghai`、`America/New_York` |
| `schedule.time` | 定时发送时间 | 如 `"08:30"` |
| `model.primary` | 主模型 | 任意模型标识符 |
| `model.fallback` | 备用模型 | 留空表示不使用 |
| `output.mode` | 输出模式 | `text_only` / `voice_only` / `text_and_voice` |
| `output.max_chars` | 文本最大字数 | 建议 `1200` |
| `channel.name` | 推送渠道 | 目前支持 `telegram` |
| `channel.target` | 目标 Chat ID | Telegram 的数字 ID |
| `safety.require_preview` | 发送前是否预览确认 | `true` / `false` |
| `safety.max_retries` | 质检失败最大重试次数 | 建议 `1` |

### `config/channels.yaml` — 渠道参数

```yaml
telegram:
  as_voice: true          # 是否发送语音条
  silent: false           # 是否静默推送（不响铃）
  disable_caption: true   # 是否禁用语音附带文字
```

### `config/templates.yaml` — 模板定义

定义日报的板块结构，可自定义板块名称和顺序。

## 日报输出格式

生成的日报包含 5 个固定板块：

| 板块 | 内容 |
|------|------|
| 🚨 核心关注（S 级） | 必读的重大更新，最多 1-2 条。没有则标注"宁缺毋滥" |
| 🛠 工具箱更新（B 级） | 实用效率工具，3-6 条 |
| 📉 行业降噪（C/D 级） | 仅需知晓，1-3 条 |
| ✅ 今日行动建议 | 恰好 3 条可执行动作 |
| 💡 Insight | 一句话冷静总结 |

## 质量门禁

校验脚本 `validate-report.mjs` 执行以下检查：

| 规则 | 说明 |
|------|------|
| 5 个板块标题完整 | 缺少任一板块即失败 |
| 行动建议恰好 3 条 | 不多不少 |
| 至少 3 个可访问链接 | `http://` 或 `https://` |
| 无占位词 | 禁止 `TODO`、`待补充`、`TBD`、`lorem ipsum` |

```bash
# 手动校验
node scripts/validate-report.mjs <report.txt>
```

## 日志与审计

### 运行日志 (`logs/run.jsonl`)

每次执行追加一行 JSON：

```json
{"runId":"manual-1710825234567","time":"2026-03-19T11:54:00.000Z","model":"openai-codex/gpt-5.3-codex","channel":"telegram","templateVersion":"v1","durationMs":0,"status":"ok","errorCode":""}
```

```bash
# 记录成功
node scripts/log-run.mjs --status=ok --model=openai-codex/gpt-5.3-codex --channel=telegram

# 记录失败
node scripts/log-run.mjs --status=error --model=openai-codex/gpt-5.3-codex --channel=telegram --errorCode=runtime_failed --message=描述信息
```

### 每周改进报告

```bash
node scripts/weekly-improvement-report.mjs
```

自动分析日志中的失败模式，输出改进建议到 `out/weekly-improvement-YYYY-MM-DD.md`。

## 自定义指南

### 修改数据源

编辑 `templates/ai-intel-daily-prompt.md` 中的「固定白名单来源」部分，添加或移除数据源 URL。

### 修改日报板块

编辑 `templates/ai-intel-daily-prompt.md` 中的「输出格式」部分，调整板块名称、数量或内容要求。同时更新 `quality/rubric.md` 和 `scripts/validate-report.mjs` 中的对应校验规则。

### 添加新渠道

1. 在 `config/channels.yaml` 添加渠道配置
2. 在 `config/daily-report.yaml` 中切换 `channel.name`

### 修改质量规则

编辑 `quality/rubric.md` 调整硬性规则或评分标准，同步修改 `scripts/validate-report.mjs`。

### 切换模型

修改 `config/daily-report.yaml` 中的 `model.primary`，可设置任意模型标识符。

### 调整定时时间

修改 `config/daily-report.yaml` 中的 `schedule.time` 和 `schedule.timezone`。

## 依赖

- Node.js >= 18（仅用于工具脚本，无 npm 依赖）
- Claude Code（作为 AI 执行引擎）
- Telegram Bot（用于推送，需在 Claude Code 环境中配置 Bot Token）

## License

MIT
