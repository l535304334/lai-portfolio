---
slug: ai-engineering
title: 开源与可控 AI 护栏
subtitle: 两个开源 Agent Skill，以及业务项目接入大模型时的降级边界与护栏。
date: 2026-12
skills:
  - name: academic-report-workflow-skill
    repo: https://github.com/l535304334/academic-report-workflow-skill
    version: v1.0.0
    platform: Google Antigravity Agent Skill
    summary: 把正式报告拆成 8 种边界明确的工作模式（PLAN → FREEZE），防止改格式时顺手改结论，或未经核对就自报完成。
    highlights:
      - 自带结构校验、引用完整性检查与故障注入测试脚本
      - update-global-skill.ps1 比对远端 SHA 后按需更新，覆盖前备份、覆盖后校验
    verification: 已通过包结构校验、故障注入测试与 PowerShell 语法检查。
    boundaries: 暂未声明开源许可证；离线脚本测试不等同于宿主界面实时加载验证。
  - name: literary-corpus-review-skill
    repo: https://github.com/l535304334/literary-corpus-review-skill
    version: v2.0.0
    platform: Codex Agent Skill（MIT）
    summary: 文学语料对读 Skill：记录已读范围与反例，新证据推翻旧判断时保留修订过程，可导出 DOCX / PDF / PPTX。
    highlights:
      - 仓库附虚构语料样例、引文索引、渲染后的 PDF 报告与可编辑 PPTX
      - 在独立临时目录用 Codex CLI 做正负例回归验证
    verification: 已在 Windows Codex CLI 完成发现、显式调用与正负例回归验证。
    boundaries: 桌面端界面直接选择与跨平台宿主兼容性待验证。
projectCases: []
workflow: []
insights: []
---

## 落地原则与已知边界

业务项目接入大模型的三条底线：确定性计算不交给模型，入模输入最小化，外部调用有超时边界。四条治理维度与未披露参数的边界统一见页面「治理矩阵」。
