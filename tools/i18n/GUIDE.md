# Translating Project Roadmap (English -> Simplified Chinese, zh-CN)

The app plans pharmaceutical equipment and facility projects (GMP plants): procurement, FAT, installation, IQ/OQ/PQ qualification, QA release.
Users are Chinese engineers, project managers and QA people. Write the natural, short Simplified Chinese a Chinese enterprise app would use (like Feishu / DingTalk / Microsoft Project in Chinese). Not literal word-for-word.

## Output
Write a JSON object to the output file: { "<exact English key>": "<Chinese>" , ... } for EVERY key in your chunk.
- Keep each key byte-for-byte identical to the input "k".
- If a key is not UI text (code, CSS selector, regex, file name, a font name, an internal keyword list such as "work package" / "task id" used to recognise spreadsheet column headers, French/Arabic/Chinese words) map it to null.
- Validate the file with python json.load before you finish.

## Placeholders
{0}, {1} ... stand for numbers, names, dates or other short texts filled in at run time. Keep every placeholder that carries content; you may reorder them for Chinese word order.
A placeholder that only adds an English plural ending (for example "project{1}", "phase{0}s", "item{1}" where it becomes "s") must be DROPPED in Chinese because Chinese has no plural.
Example: "Imported {0} project{1} with {2} rows. Undo reverts it." -> "已导入 {0} 个项目，共 {2} 行。可用撤销恢复。"
Example: "{0} late phases" -> "{0} 个阶段延期"

## Fragments
Many keys are pieces of a longer sentence that has bold words or links between them (the app splits text at HTML tags). The column "where" tells the source file. Translate each piece so the pieces still read correctly when joined in order. Keep leading/trailing spaces or punctuation of a fragment only if Chinese needs them (Chinese needs no spaces between words). A fragment that starts with ", " or "· " keeps a comparable separator ("，" or "·").

## Glossary (use these consistently)
Project 项目 · Projects / All projects 全部项目 · Machine 设备 · Machines 设备 · Topic 主题 · Task 任务 · Phase 阶段 · Phases 阶段 · Stage 阶段类别 · Gantt 甘特图 · Phase matrix 阶段矩阵 · Line stops 产线停机 · Plan table 计划表 · Timeline 时间线 · Site availability 厂区设备可用性 · Actions 行动项 · Documents 文档 · Risks 风险 · Risk review 风险评审 · Issues 问题 · Change control 变更控制 · Punch list 尾项清单 · Punch item 尾项 · Log / Follow-up log 跟进记录 · Files 文件 · Meetings 会议 · Minutes 会议纪要 · Year showcase 年度成果展示 · Highlights 亮点
Save 保存 · Save as 另存为 · Open 打开 · Export 导出 · Import 导入 · Import plan 导入计划 · Export plan 导出计划 · Settings 设置 · Help 帮助 · Undo 撤销 · Redo 重做 · Search 搜索 · Present 演示 · Close 关闭 · Cancel 取消 · Delete 删除 · Duplicate 复制 · Add 添加 · Edit 编辑
Master Excel file 主 Excel 文件 · Shared file 共享文件 · Autosave 自动保存 · Draft 草稿 · Project folder 项目文件夹 · AI reader AI 读取助手
Owner 负责人 · Lead / Project lead 项目负责人 · Executed by 执行方 · Company 公司 · Site / building 厂区/楼栋 · Vendor 供应商 · Budget 预算 · Spent 已支出 · Due 截止日期 · Overdue 逾期 · Late 延期 · Start 开始 · Finish / End 完成 · Duration 工期 · Work days 工作日 · % done 完成率 · Baseline 基线 · Critical 关键 · Milestone 里程碑 · Waits for 前置 · Lag 间隔 · Weekend 周末 · Holidays 节假日
Status values: Not started 未开始 · In progress 进行中 · Done 已完成 · Delayed 延期 · On hold 暂停 · N/A 不适用 · Open 待处理 · Closed 已关闭
RAG: Green 绿 · Amber 黄 · Red 红 · Small project 小型项目 · Large project 大型项目 · Very large project 超大型项目
Keep these abbreviations as they are, optionally with Chinese in brackets the first time in long help texts: URS, FAT, SAT, IQ, OQ, PQ, DQ, CQV, GMP, QA, QC, EHS, PO, Excel, PDF, PowerPoint, SharePoint, OneDrive, Chrome, Edge, Safari, AI, Ctrl+S.
Phase names of the default library: URS 用户需求说明 (URS) · Vendor selection 供应商选择 · Purchase order 采购订单 · Design qualification (DQ) 设计确认 (DQ) · Manufacturing at vendor 供应商制造 · FAT 工厂验收测试 (FAT) · Shipping and customs 运输与清关 · Site preparation and utilities 现场准备与公用工程 · Installation 安装 · SAT / commissioning 现场验收/调试 · IQ 安装确认 (IQ) · OQ 运行确认 (OQ) · PQ 性能确认 (PQ) · QA release for GMP use QA 放行（GMP 使用）
Short phase labels (keys like "Vendor", "PO", "Mfg", "Ship", "Site prep", "Install") are tiny bar labels: keep them very short (2-4 Chinese characters or the abbreviation).
Weekdays/months may appear: use 周一…周日, 1月…12月.
