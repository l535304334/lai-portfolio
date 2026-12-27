---
slug: ai-engineering
title: 开源与 Agent Skills
subtitle: 两个日常使用的开源 Agent Skill，以及业务项目里接入大模型时的降级与安全防护实践。
date: 2026-12
skills:
  - name: academic-report-workflow-skill
    repo: https://github.com/l535304334/academic-report-workflow-skill
    version: v1.0.0
    platform: Google Antigravity Agent Skill
    summary: 把正式学术/技术报告拆成 8 种边界明确的工作模式（PLAN / RESEARCH / DRAFT / REVIEW / REVISE / FORMAT / AUDIT / FREEZE），避免 Agent 改格式时顺手改结论，或未经核对就自报完成。
    highlights:
      - REVIEW 模式严格只读，FORMAT 不修改技术方案和结论，AUDIT 只核对实际交付物
      - 提供 update-global-skill.ps1 更新脚本，比对远端 SHA 后按需更新，覆盖前自动备份并校验 SHA-256
      - 自带结构校验、引用完整性检查与故障注入测试脚本
    verification: 已通过包结构校验、故障注入测试与 PowerShell 语法检查。
    boundaries: 暂未声明开源许可证；离线脚本测试不等同于宿主界面实时加载验证。
  - name: literary-corpus-review-skill
    repo: https://github.com/l535304334/literary-corpus-review-skill
    version: v2.0.0
    platform: Codex Agent Skill（MIT）
    summary: 面向文学语料对读的研究 Skill：先记录已读范围与反例，新文本推翻旧判断时保留前后命题修订过程，并可按需导出 DOCX、PDF 和可编辑 PPTX。
    highlights:
      - 仓库附完整虚构语料样例、引文索引以及渲染后的 PDF 报告与可编辑 PPTX
      - 在独立临时目录通过 Codex CLI 做正负例回归验证，避免只采信模型口头声称
    verification: 已在 Windows Codex CLI 环境完成发现、显式调用及正负例回归验证。
    boundaries: 桌面端界面直接选择与跨平台宿主兼容性待进一步验证。
projectCases: []
workflow: []
insights: []
---

## 业务项目里的 AI 落地

除了上述开源 Skill，业务项目中接入大模型主要遵循一条工程原则：**能用普通代码确定性计算的逻辑不交给模型，外部 API 超时或故障不能拖垮主流程。**

- **[江南出行智慧服务平台](/projects/jiangnan-travel)** 的班线推荐 `BusAgent`：最多 3 轮 `CHECK / COMPARE` 工具循环，只传临时序号、价格、耗时和余票，不外发用户信息和聊天记录；关闭重试、3 秒超时，失败自动切回本地比较（显式区分 `MODEL` / `LOCAL` / `FALLBACK`）。
- **[两地 Love 微信小程序](/projects/love-letter)** 的 9 个 DeepSeek 云函数：统一收敛到 `common/deepseek.js` 和 `common/rateLimit.js`，密钥仅存云端环境变量，结合滑动窗口限流、字段白名单、`msgSecCheck` 审核和三层 Prompt 分隔。
