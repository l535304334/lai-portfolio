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

## 落地原则与已知边界

业务项目里接入大模型，遵循三条工程原则：**能用普通代码确定性计算的逻辑不交给模型，外部 API 超时或故障不能拖垮主流程，没验证过的部分如实标为边界。**

- **确定性优先**：锁座、扣减、排序、余票校验都由代码完成，模型只做比较、归纳与表达；`BusAgent` 的推荐不占座，预订仍走独立事务锁班次核验余票。
- **最小数据面**：入模只传临时序号、价格、耗时与余票，或当前功能必需字段；密钥与用户身份留在服务端，`OpenID` 由微信上下文推导。
- **失败有边界**：BusAgent 关闭自动重试、3 秒超时，失败自动切回本地确定性比较；两地 Love 把 9 个 AI 云函数与 17 个业务云函数拆开部署，AI 异常不扩散到书信与留言。
- **验证先于宣称**：两个 Skill 都附可复现的校验脚本与正负例测试，但离线验证不等同于宿主界面实时加载验证。

### 已知边界

- `academic-report-workflow-skill` 暂未声明开源许可证；离线脚本测试不等同于宿主界面实时加载验证。
- `literary-corpus-review-skill` 的桌面端界面直接选择与跨平台宿主兼容性待进一步验证。
- 两地 Love 的 9 个 DeepSeek AI 云函数：公开仓库未披露统一超时/重试参数，这里如实标为边界，不虚构降级指标。
- BusAgent 的模型调用只覆盖班线比价推荐；模型不可用时返回本地结果并显式标注来源（`MODEL` / `LOCAL` / `FALLBACK`）。
