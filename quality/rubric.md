# AI 日报质量验证 Rubric（v1）

## 必过项（Hard Gates）
1. 必须包含 5 个板块标题：
   - `🚨 核心关注`
   - `🛠 工具箱更新`
   - `📉 行业降噪`
   - `✅ 今日行动建议`
   - `💡 Insight`
2. `✅ 今日行动建议` 必须 **恰好 3 条**（1/2/3）。
3. 全文必须包含至少 **3 个可访问链接**（`http://` 或 `https://`）。
4. 不允许出现以下高风险占位词：
   - `TODO` / `待补充` / `TBD` / `lorem ipsum`
5. S 级为空时，必须明确写出“宁缺毋滥/无可验证 S 级”之一。

## 质量分（Soft Score）
- 结论具体性（0-2）
- 行动可执行性（0-2）
- 来源可验证性（0-2）
- 反炒作程度（0-2）
- 结构完整性（0-2）

建议阈值：总分 >= 7/10 才发送。

## 放置位置建议
- 规则文件：`ai-daily-system/quality/rubric.md`
- 校验脚本：`ai-daily-system/scripts/validate-report.mjs`
- 运行日志：`ai-daily-system/logs/run.jsonl` / `error.jsonl`
