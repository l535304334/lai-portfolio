---
slug: ai-engineering
title: 开源与 Agent Skills
subtitle: 两个自己平时在用的开源 Agent Skill，外加项目里接入大模型时的降级与防护记录。
date: 2026-12
skills:
  - name: academic-report-workflow-skill
    repo: https://github.com/l535304334/academic-report-workflow-skill
    version: v1.0.0
    platform: Google Antigravity Agent Skill
    summary: 把正式学术/技术报告拆成 8 种边界明确的工作模式（PLAN / RESEARCH / DRAFT / REVIEW / REVISE / FORMAT / AUDIT / FREEZE），避免 Agent 改格式顺手改结论、或者没检查就自报 PASS。
    highlights:
      - REVIEW 严格只读，FORMAT 不许动技术方案和结论，AUDIT 只核对实际交付物
      - 自带 update-global-skill.ps1 更新脚本，先比对远端 SHA，一致就直接跳过，覆盖前自动备份并逐文件校验 SHA-256
      - 自带 validate_package.py 与 run_tests.py 做结构、引用完整性、编码、敏感残留检查和故障注入测试
    verification: 包校验、故障注入测试与 PowerShell 语法检查已通过。
    boundaries: 暂未声明开源许可证；离线脚本不能替代宿主 IDE 里的实时界面加载验证。
  - name: literary-corpus-review-skill
    repo: https://github.com/l535304334/literary-corpus-review-skill
    version: v2.0.0
    platform: Codex Agent Skill（MIT）
    summary: 面向文学语料对读的研究 Skill：先记录已读范围与反例，新文本推翻旧判断时保留前后命题修订过程，并可按需导出 DOCX、PDF 和可编辑 PPTX。
    highlights:
      - 仓库附完整虚构语料样例、22 条行级引文索引、渲染后的 4 页 PDF 报告和 5 页可编辑 PPTX
      - 在独立临时目录跑 Codex CLI 回归验证，不采信“模型口头声称用了 Skill”的回答
    verification: Windows Codex CLI 实测通过发现、显式调用、6 项自然语言正例和 2 项负例。
    boundaries: 桌面端 UI 直接选择与 Claude Code 调用尚未验证（NOT VERIFIED）。
projectCases: []
workflow: []
insights: []
---

## 业务项目里的 AI 落地

除了上面两个开源 Skill，业务项目里我接入大模型主要遵循一个原则：**能用普通代码确定性算的就别交给模型，外部 API 超时或挂了不能拖垮主流程。**

- **[江南出行智慧服务平台](/projects/jiangnan-travel)** 里的班线推荐 `BusAgent`：最多 3 轮 `CHECK / COMPARE` 工具循环，只传临时序号、价格、耗时和余票，不外发用户信息和聊天记录；关闭重试、3 秒超时，失败直接切回本地比较（返回 `MODEL` / `LOCAL` / `FALLBACK`）。
- **[两地 Love 小程序](/projects/love-letter)** 里的 9 个 DeepSeek 云函数：统一收敛到 `common/deepseek.js` 和 `common/rateLimit.js`，密钥只留云端环境变量，加上滑动窗口频控、字段白名单、`msgSecCheck` 审核和三层 Prompt 分隔。
