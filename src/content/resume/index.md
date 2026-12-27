---
slug: resume
title: 赖睿轩 · 简历
date: 2026-12
subtitle: Java 后端 / 全栈开发 · AI 应用落地
callout: 2027 届春招
target: 求职意向：Java 后端开发 / 全栈开发 / AI 应用工程师（2027 届春招）
email: 535304334@qq.com
github: https://github.com/l535304334
contact: 535304334@qq.com · github.com/l535304334
contactMeta: 南昌大学 · 2023 级本科 · 预计 2027.06 毕业 · 出生年月 2005.08
education:
  school: 南昌大学
  major: 软件工程（本科）
  period: 2023.09 – 2027.06（预计）
  extra: 英语 CET-4（516）
positions:
  - title: 毕业实习 · 全栈开发（持续迭代项目）
    org: 江南出行智慧服务平台（江西省内出行场景）
    date: 2026.07 – 2026.12
    project: 网约车 + 城际班线 + 班线推荐 Agent 三端全栈系统
    role: 独立全栈设计、后端并发控制、Agent 编排与前端实现
    featured: true
    achievements:
      - '并发派单与锁序设计：在事务内执行“先锁订单、再锁司机”并配合 MySQL 8 SKIP LOCKED 选取空闲司机，事务提交后再通过 WebSocket 推送，消除死锁与回滚脏通知。'
      - '城际班线与查订分离：推荐查询不占座，下单预订在事务内锁班次核验实时库存，同一乘客重复预订幂等返回原记录；完成分段里程计价与角色级 HttpOnly 会话隔离（X-Jiangnan-Role）。'
      - '可控班线推荐 Agent（BusAgent）：接入 DeepSeek 实现最多 3 轮 CHECK/COMPARE 工具决策；仅传临时序号与结构化数据隔离隐私，关闭重试、3s 超时，异常无缝切换 LOCAL/FALLBACK 本地计算。'
    stack: Java 17 / Spring Boot / Spring Security / MyBatis-Plus / MySQL 8 / Redis / Vue 3 / Pinia / Docker / DeepSeek
projects:
  - title: 自适应刷题系统（LinUCB）
    slug: adaptive-quiz-system
    repo: https://github.com/l535304334/adaptive-quiz-system
    type: 后端算法 + 全栈 + 离线实验
    date: 2026.11 – 2026.12
    description: 面向 8 章数据结构知识体系的上下文多臂老虎机自适应练习系统与独立离线仿真平台。
    achievements:
      - 'Java 17 原生实现 7 维 LinUCB 在线内核：采用 Apache Commons Math Cholesky 正定求解，附有限值检查与 1e-9 确定性同分打破；跨语言（Java/Python）逐行复算误差 ≤ 1e-10。'
      - '强一致性与修订快照：作答落库、进度推进、模型矩阵更新（乐观锁）与 command_idempotency 幂等记录同事务提交；利用 MySQL 8 存储生成列唯一索引保障单活跃会话/单待答题项；在途题项按发题快照判分。'
      - '严谨离线仿真评估：执行 30 种子 × 60 学习者 × 100 步（720,000 次决策）冻结实验，诚实分析纯 LinUCB 覆盖收缩（7.099 pp）并通过敏感性（α=2 → 8.867 pp）与混合反馈（+1.067 pp）验证缓解。'
      - '工程测试覆盖：188 项后端单元/契约测试 + 19 项前端测试 + 39 项 Python 校验与数值复算测试（共 246 项）。'
    stack: Java 17 / Spring Boot 3.5 / Spring Security / Spring JDBC / Apache Commons Math / MySQL 8 / Vue 3.5 / TypeScript / Python
  - title: 通用离线刷题系统 v1.0
    slug: interactive-quiz-system
    repo: https://github.com/l535304334/interactive-quiz-system
    type: 跨端离线架构 + 安全工程
    date: 2026.05 – 2026.12
    description: 双端逐字节同核离线刷题应用，支持六格式安全解析、万题本地存储与 ECDSA P-256 离线签名。
    achievements:
      - '双端同核薄壳架构：单一离线 HTML 核心（wholeDocumentEqual: true）嵌入 Windows WebView2（不可导出 CNG P-256、拦全部外网）与 Android 12+ WebView（零权限、KeyStore P-256、96KiB 分块流导出）。'
      - '解析器纵深安全防线：支持 JSON/CSV/XLSX/DOCX/PDF/自由文本六格式导入，内置 ZIP Slip 白名单、压缩炸弹截断（单条 ≤2MB/总 ≤8MB）、XXE 拦截、线性防 ReDoS（0.15ms）；活跃源码零危险 Sink，动态实测 0 外链请求。'
      - '性能与故障恢复：万题压测冷重载 212.3ms、100 题交卷 737.1ms、堆峰 124.43MB；12/12 Windows 原生故障恢复向量 PASS；node:sqlite + DPAPI 离线签发台账 14/14 测试 PASS。'
    stack: Vanilla JS / IndexedDB / C# WinForms / WebView2 / Android WebView / ECDSA P-256 / node:sqlite / DPAPI
  - title: 两地 Love 微信小程序
    slug: love-letter
    repo: https://github.com/l535304334/Love
    type: Serverless 全栈 + AI 应用
    date: 2026.06 – 2026.12
    description: 20 页面 / 26 云函数 / 22 集合的异地恋陪伴微信小程序（MIT 开源脱敏模板）。
    achievements:
      - '设计并落实 Page → Zustand Store → Service 单点收敛 → CloudBase 分层规范，杜绝页面裸调数据库或云函数。'
      - '封装共享 deepseek.js 与 rateLimit.js，治理 9 个 AI 云函数；落地服务端 OpenID 鉴权、字段白名单、内容安全审核、滑动窗口频控与三层 Prompt 注入防护，TS strict 0 error / ESLint / Vitest 通过。'
    stack: Taro 4.2 / React 18 / TypeScript / Zustand / 微信云开发 CloudBase / DeepSeek API
openSource:
  - name: academic-report-workflow-skill
    repo: https://github.com/l535304334/academic-report-workflow-skill
    version: v1.0.0
    summary: 8 模式正式报告全流程 Antigravity Agent Skill，含 SHA-256 幂等更新脚本、自动包校验与故障注入测试。
  - name: literary-corpus-review-skill
    repo: https://github.com/l535304334/literary-corpus-review-skill
    version: v2.0.0
    summary: 证据驱动语料研究 Codex Skill（MIT），附虚构语料、22 条精确引文与 Windows Codex CLI 正负例路由评估。
capabilities:
  - '后端与数据一致性：熟悉 Spring Boot 3 / Spring Security / MyBatis-Plus / JDBC，掌握统一锁序、SKIP LOCKED、生成列约束、单事务幂等与修订快照隔离。'
  - 'AI 工程与 Agent 落地：能将大模型限制在最小数据面，构建带工具调用约束、超时自动降级（LOCAL/FALLBACK）、频控与 Prompt 防护的业务闭环与可复现 Agent Skills。'
  - '跨端安全与质量保障：具备 WebView 安全沙箱、解析器边界防御（防 ZIP 炸弹/XXE/ReDoS）、自动化测试（JUnit/Vitest/Playwright/node:test）及实验评估能力。'
stackTags:
  - Java 17
  - Spring Boot 3.5
  - Spring Security
  - MySQL 8.0
  - Redis
  - MyBatis-Plus
  - Vue 3
  - TypeScript
  - React 18
  - Taro 4
  - Python
  - Docker
  - WebView2
  - Android WebView
  - DeepSeek API
  - Playwright
  - Git
traits:
  - '证据先于主张：关键设计附压测、单元测试或跨语言数值核验结果。'
  - '诚实标注边界：明确区分已实测 PASS 与 NOT_TESTED / NOT_RUN 事项，不粉饰局限。'
  - '完整工程闭环：从需求建模、架构取舍、编码测试到文档与可复现交付独立走通。'
---

赖睿轩 · 南昌大学软件工程（2023 级，2027.06 毕业）· 2027 届春招 · Java 后端 / 全栈 / AI 应用落地。
