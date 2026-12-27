---
slug: ai-engineering
title: AI 工程与开源 Agent Skills
subtitle: 不止于“会调大模型 API”——把确定性校验、降级护栏、证据链与可复现评估（Evals）落进真实业务和开源工作流。
date: 2026-12
principle: 工具负责加速与路由决策，边界校验、降级兜底与最终证据必须由确定性代码和人工审查守住。
skills:
  - name: academic-report-workflow-skill
    repo: https://github.com/l535304334/academic-report-workflow-skill
    version: v1.0.0
    platform: Google Antigravity Agent Skill
    summary: 面向正式学术与技术报告的可复用全流程工作流 Skill，将复杂长周期写作拆解为 8 种边界明确的可控模式（PLAN / RESEARCH / DRAFT / REVIEW / REVISE / FORMAT / AUDIT / FREEZE）。
    highlights:
      - 严格模式边界：REVIEW 严格只读、FORMAT 禁止改动结论、AUDIT 不采信执行者自报 PASS
      - 幂等更新脚本（update-global-skill.ps1）：先比对远端 SHA，一致即秒退，覆盖前自动备份并逐文件校验 SHA-256
      - 自动化校验与故障注入：validate_package.py + run_tests.py 检查结构、引用完整性、编码、敏感信息残留与脚本语法
    verification: 已通过自动化包校验、故障注入测试与 PowerShell 语法检查；明确区分离线脚本校验与宿主交互界面加载边界。
    boundaries: 尚未指定开源许可证（默认保留所有权利）；离线测试不能替代宿主 IDE 实时界面加载验证。
  - name: literary-corpus-review-skill
    repo: https://github.com/l535304334/literary-corpus-review-skill
    version: v2.0.0
    platform: Codex Agent Skill（MIT）
    summary: 证据驱动的文学语料研究 Skill，支持初稿/修订/发表版本对读、跨篇规律归纳、反例收窄命题，并按需产出可编辑 DOCX、PDF 与 PPTX 汇报材料。
    highlights:
      - 反例驱动命题修订：保存原命题与旧证据，当新文本推翻旧判断时记录具体边界收窄（样例含 22 条精确行级引文）
      - 可复现交付物：附虚构语料库、4 页渲染 PDF 报告、引文索引 CSV 与 5 页原生可编辑 PPTX 演示稿
      - 实测路由评估（evals/results.md）：独立临时目录运行 Codex CLI 回归验证，杜绝“模型口头声称调用 Skill”的假阳性
    verification: Windows Codex CLI 实测通过发现、显式调用、6 项自然语言正例与 2 项负例；文档与演示稿经逐页视觉复核。
    boundaries: Desktop UI 直接选择与 Claude Code 用户级调用诚实标记为 NOT VERIFIED。
projectCases:
  - title: 班线推荐受限工具调用 Agent（BusAgent）
    projectSlug: jiangnan-travel
    projectTitle: 江南出行智慧服务平台
    architecture: 最多 3 轮 CHECK n / COMPARE 决策循环；仅向 DeepSeek 传入临时序号、票价、耗时与已查余票，服务端统一校验候选并排序。
    guardrails:
      - 不向模型外发用户资料、真实线路名或历史聊天记录
      - 推荐结果不占座，最终预订在事务内重新锁班次核验真实库存
      - 前端显式展示决策来源标记（MODEL / LOCAL / FALLBACK）
    fallback: 模型客户端关闭重试、单次超时 3 秒；未配置密钥或 API 失败时自动切换本地确定性比较计算，不阻断核心订票链路。
  - title: 9 个 AI 云函数统一安全与频控中台
    projectSlug: love-letter
    projectTitle: 两地 Love 微信小程序
    architecture: 所有 AI 能力（书信润色、诗歌生成、备忘提取、健康关怀）统一收敛至 CloudBase 云函数，通过 common/deepseek.js 与 common/rateLimit.js 中转调用。
    guardrails:
      - API Key 仅存云端环境变量，客户端零暴露
      - 服务端推导 OpenID 鉴权 + 滑动窗口频率限制
      - 三层 Prompt 防护（系统角色隔离 / 任务边界 / 安全审查）+ 微信内容安全审核
    fallback: 触发频控、内容审核或超时时返回统一错误码与前端友好降级提示，不影响基础书信与打卡主流程。
workflow:
  - step: "01"
    title: 最小数据面与边界定义
    desc: 只把模型决策必需的结构化字段暴露给 Prompt，显式隔绝凭据、PII 与无关上下文。
  - step: "02"
    title: 确定性代码兜底
    desc: 状态机、锁序、事务校验、数值求解与排序一律写在确定性代码里；模型只做路由、提取与草案辅助。
  - step: "03"
    title: 可观测与自动降级
    desc: 明确超时与关闭盲目重试，区分 MODEL / LOCAL / FALLBACK 来源，确保外部 LLM 抖动不拖垮业务。
  - step: "04"
    title: 独立验证与诚实边界
    desc: 用回归测试、正负例路由 evals 与故障注入验证结果；未测平台与条件一律标注 NOT VERIFIED。
insights:
  - 真正的 AI 工程护城河不是更长的 Prompt，而是“隔离数据面 + 确定性校验 + 无痛降级 + 可复现评测”。
  - Agent Skill 把隐性经验变成带模式契约、验证脚本与反例回归的可交付工程资产。
  - 诚实标注“哪些已实测 PASS、哪些仍未验证”比吹嘘 100% 智能更能赢得技术面试官信任。
---

## 为什么把 Agent Skills 单独放进求职作品集？

在 2026 年的校招与研发团队里，绝大多数候选人都能写出一个调用 OpenAI/DeepSeek 接口的聊天 Demo；真正的差异化在于能否把大模型行为纳入**可验证、可回滚、可降级、不越界**的工程纪律中。

无论是业务系统里的 `BusAgent` 与 AI 云函数中台，还是两个开源的 Agent Skill，我遵循的是同一套原则：**让 AI 做擅长的路由、归纳与草拟，用代码约束、自动化测试与清晰的人类审计边界保住最终可靠性。**
