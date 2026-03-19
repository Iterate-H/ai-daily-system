# AI Daily System

> 基于 [OpenClaw](https://openclaw.ai) 的 AI 日报自动化系统 — 可配置、可审计、可自动改进。

每天自动扫描全球 AI 动态（GitHub Trending、Hugging Face、OpenAI/Anthropic/Google/Meta 官方博客、Product Hunt），生成反炒作的效率日报，通过 Telegram 推送文字 + 语音。

## 特性

- **两个定时任务** — 每日生成推送 + 每周日志复盘改进
- **配置驱动** — 模型、渠道、时间、输出模式集中在 YAML，无硬编码
- **质量门禁** — 自动校验板块完整性、行动建议数量、链接可验证性
- **失败自愈** — 质检不过自动修正重试，语音失败降级兜底，禁止静默失败
- **运行审计** — 每次执行写入 JSONL 日志，完整可追溯
- **自动改进** — 周报脚本分析失败模式，给出改进建议，需用户确认后才执行

---

## 快速开始

### 前置条件

- [OpenClaw](https://openclaw.ai) 已安装并配置
- Node.js >= 18
- Telegram Bot 已在 OpenClaw 中配置

### 1. 克隆项目

```bash
cd $(openclaw config get workspace)   # 进入你的 OpenClaw workspace
git clone https://github.com/<your-username>/ai-daily-system.git
```

### 2. 创建配置文件

```bash
cp ai-daily-system/config/daily-report.yaml.example ai-daily-system/config/daily-report.yaml
```

编辑 `config/daily-report.yaml`，把 `<YOUR_TELEGRAM_CHAT_ID>` 替换为你的真实 Chat ID：

```yaml
channel:
  name: telegram
  target: "你的ChatID"
```

或者用脚本一步到位：

```bash
node ai-daily-system/scripts/setup-config.mjs \
  --target=你的ChatID \
  --channel=telegram \
  --model=openai-codex/gpt-5.3-codex \
  --outputMode=text_and_voice
```

### 3. 验证配置

```bash
node ai-daily-system/scripts/check-config.mjs
# 输出 { "ok": true } 即就绪
```

### 4. 注册定时任务

项目包含两个 cron 任务示例，需注册到 OpenClaw：

**任务 1：每日日报（每天 8:30）**

```bash
# 编辑 cron/daily-report.example.json，替换 <YOUR_CHAT_ID> 和 <WORKSPACE>
# 然后注册：
openclaw cron add --file ai-daily-system/cron/daily-report.example.json
```

**任务 2：每周改进复盘（每周日 20:30）**

```bash
openclaw cron add --file ai-daily-system/cron/weekly-improvement.example.json
```

### 5. 验证运行

```bash
# 查看已注册的定时任务
openclaw cron list

# 手动触发一次日报（测试）
openclaw cron run ai-intel:daily-0830
```

---

## 项目结构

```
ai-daily-system/
├── config/                              # 配置文件
│   ├── daily-report.yaml.example        # 配置模板（入库，需复制并填写）
│   ├── daily-report.yaml                # 你的实际配置（不入库）
│   ├── channels.yaml                    # Telegram 发送参数
│   └── templates.yaml                   # 模板元数据与板块定义
├── cron/                                # OpenClaw 定时任务定义
│   ├── daily-report.example.json        # 每日日报任务模板
│   └── weekly-improvement.example.json  # 每周改进任务模板
├── scripts/                             # 工具脚本（Node.js ESM，零依赖）
│   ├── check-config.mjs                 # 检查配置完整性
│   ├── setup-config.mjs                 # 初始化/更新配置
│   ├── validate-report.mjs              # 质量门禁校验
│   ├── log-run.mjs                      # 写入运行日志
│   └── weekly-improvement-report.mjs    # 生成每周改进建议
├── templates/
│   └── ai-intel-daily-prompt.md         # 日报生成 Prompt（核心逻辑）
├── quality/
│   └── rubric.md                        # 质量验证规则定义
├── logs/                                # 运行日志（不入库）
│   ├── run.jsonl                        # 所有运行记录
│   └── error.jsonl                      # 错误详情
├── out/                                 # 产出物（不入库）
├── tmp/                                 # 临时文件（不入库）
├── SKILL.md                             # OpenClaw Skill 定义
└── CHANGELOG.md                         # 变更记录
```

---

## 两个定时任务详解

### 任务 1：每日 AI 日报 (`ai-intel:daily-0830`)

| 项目 | 值 |
|------|-----|
| 触发时间 | 每天 08:30（Asia/Shanghai） |
| 超时 | 900 秒（15 分钟） |
| 会话模式 | isolated（独立会话） |
| 投递方式 | 任务内直接发送（delivery.mode = none） |
| 失败告警 | 连续 1 次失败后通知 Telegram |

**执行流程：**

```
读取 Prompt → web_search 发现（≤5次）→ web_fetch 验证 → 分级筛选
    ↓
生成日报文本 → 质量自检（rubric.md）
    ↓ 通过                    ↓ 失败
发送文字版 Telegram      自动修正重试 1 次
    ↓                         ↓ 仍失败
生成语音（Edge TTS）     发送失败回执 + 草稿预览
    ↓ 成功      ↓ 失败
发送语音条   降级语音（标题+行动建议）
    ↓
写入 run.jsonl
```

**语音稳定性规则：**
- 固定音色：`zh-CN-XiaoxiaoNeural`
- 先生成可朗读文本（去除代码块、URL、特殊符号）
- 语音失败：重试 1 次（分段 ≤ 800 字），仍失败降级为精简语音
- 禁止漏发语音

### 任务 2：每周改进复盘 (`ai-daily:weekly-improvement-review`)

| 项目 | 值 |
|------|-----|
| 触发时间 | 每周日 20:30（Asia/Shanghai） |
| 会话模式 | isolated |
| 投递方式 | announce（通过 OpenClaw Gateway 投递） |

**执行流程：**

```
运行 weekly-improvement-report.mjs
    ↓
分析 logs/run.jsonl + error.jsonl
    ↓
生成周报：运行概览 + Top 失败类型 + 改进建议
    ↓
发送到 Telegram（≤12 行摘要）
    ↓
等待用户回复"确认改进 1/2/3"后才执行改动
```

---

## 日报输出格式

生成的日报包含 5 个固定板块：

| 板块 | 说明 |
|------|------|
| 🚨 **核心关注**（S 级） | 重大更新，最多 1-2 条。没有则标注"宁缺毋滥" |
| 🛠 **工具箱更新**（B 级） | 实用效率工具，3-6 条，含来源可靠性评级 |
| 📉 **行业降噪**（C/D 级） | 仅需知晓，1-3 条 |
| ✅ **今日行动建议** | 恰好 3 条，必须对应上文条目且可执行 |
| 💡 **Insight** | 一句话冷静总结，落到"接下来怎么做" |

---

## 配置详解

### `config/daily-report.yaml` — 主配置

| 字段 | 说明 | 可选值 / 示例 |
|------|------|---------------|
| `schedule.timezone` | 时区 | `Asia/Shanghai`、`America/New_York` |
| `schedule.time` | 发送时间 | `"08:30"` |
| `model.primary` | 主模型 | 任意 OpenClaw 支持的模型标识符 |
| `model.fallback` | 备用模型 | 留空 `""` 表示不使用 |
| `output.mode` | 输出模式 | `text_only` / `voice_only` / `text_and_voice` |
| `output.max_chars` | 最大字数 | `1200` |
| `channel.name` | 推送渠道 | `telegram` |
| `channel.target` | Chat ID | 你的 Telegram 数字 ID |
| `safety.require_preview` | 发前预览 | `true` / `false` |
| `safety.max_retries` | 质检重试次数 | `1` |

### `config/channels.yaml` — Telegram 发送参数

```yaml
telegram:
  as_voice: true          # 发送语音条
  silent: false           # 静默推送（不响铃）
  disable_caption: true   # 语音附带文字标题
```

### `config/templates.yaml` — 模板板块定义

可自定义日报的板块名称和顺序。

---

## 质量门禁

校验脚本 `validate-report.mjs` 执行的硬性检查：

| 规则 | 说明 |
|------|------|
| 5 个板块标题完整 | 🚨 🛠 📉 ✅ 💡 缺一不可 |
| 行动建议恰好 3 条 | 不多不少 |
| 至少 3 个可访问链接 | `https://` 开头 |
| 无占位词 | 禁止 `TODO`、`待补充`、`TBD`、`lorem ipsum` |
| S 级为空时 | 必须明确标注"宁缺毋滥"或"无可验证 S 级" |

```bash
# 手动校验一份报告
node ai-daily-system/scripts/validate-report.mjs <report.txt>
```

完整评分规则见 `quality/rubric.md`。

---

## 日志与审计

### 运行日志

```bash
# 记录成功
node ai-daily-system/scripts/log-run.mjs \
  --status=ok --model=openai-codex/gpt-5.3-codex --channel=telegram

# 记录失败
node ai-daily-system/scripts/log-run.mjs \
  --status=error --errorCode=voice_failed --message="TTS timeout"
```

日志格式（`logs/run.jsonl`，每行一条 JSON）：

```json
{"runId":"manual-1710825234567","time":"2026-03-19T11:54:00.000Z","model":"openai-codex/gpt-5.3-codex","channel":"telegram","templateVersion":"v1","durationMs":0,"status":"ok","errorCode":""}
```

### 每周改进报告

```bash
node ai-daily-system/scripts/weekly-improvement-report.mjs
# 输出到 out/weekly-improvement-YYYY-MM-DD.md
```

---

## 自定义指南

| 你想改什么 | 改哪里 |
|------------|--------|
| **数据源** | `templates/ai-intel-daily-prompt.md` → 「固定白名单来源」部分 |
| **日报板块** | `templates/ai-intel-daily-prompt.md` → 「输出格式」部分，同步更新 `quality/rubric.md` 和 `scripts/validate-report.mjs` |
| **推送渠道** | `config/channels.yaml` + `config/daily-report.yaml` |
| **模型** | `config/daily-report.yaml` → `model.primary` |
| **定时时间** | `cron/*.example.json` → `schedule.expr` + `config/daily-report.yaml` → `schedule.time` |
| **质量规则** | `quality/rubric.md`（定义）+ `scripts/validate-report.mjs`（执行） |
| **语音音色** | `cron/daily-report.example.json` → payload 中的 Edge TTS voice 名称 |
| **语音分段长度** | `cron/daily-report.example.json` → payload 中 `<= 800 字` 阈值 |

---

## OpenClaw Skill 集成

`SKILL.md` 定义了本系统作为 OpenClaw Skill 的执行协议。当 OpenClaw Agent 触发此 Skill 时，会按以下顺序执行：

1. `check-config.mjs` → 验证配置完整
2. 若配置缺失 → 交互补全 → `setup-config.mjs` 写回
3. 读取 Prompt + 配置 → 生成日报
4. `validate-report.mjs` → 质量门禁
5. 发送 Telegram（文字 + 语音）
6. `log-run.mjs` → 记录日志

---

## License

MIT
