---
slug: resume
title: 赖睿轩 · 简历
date: 2026-12
subtitle: Java 后端 / 全栈开发 · 2027 届春招
callout: 2027 届春招
target: 意向岗位：Java 后端开发 / 全栈开发 / AI 应用开发（2027 届春招）
email: 535304334@qq.com
github: https://github.com/l535304334
contact: 535304334@qq.com · github.com/l535304334
contactMeta: 南昌大学 · 软件工程（2023 级，预计 2027.06 毕业）· 2005.08
education:
  school: 南昌大学
  major: 软件工程（本科）
  period: 2023.09 – 2027.06
  extra: CET-4 516
positions:
  - title: 毕业实习 · 全栈开发
    org: 江南出行智慧服务平台（课程与实习项目，持续迭代）
    date: 2026.07 – 2026.12
    project: 网约车与城际班线三端出行系统
    role: 独立设计与开发
    featured: true
    achievements:
      - '事务内按“先订单后司机”统一锁序处理接单与派单，配合 MySQL 8 SKIP LOCKED 选取空闲司机；事务提交后再发 WebSocket 推送并校验订阅归属。'
      - '实现城际班线推荐与预订分离（推荐不占座，预订事务内锁班次核验库存、重复预订幂等）及分段里程计价。'
      - '使用 DeepSeek 实现受限 3 轮 CHECK/COMPARE 班线推荐 Agent：仅传临时序号与结构化数据，关闭重试、3s 超时，异常自动切本地计算（MODEL/LOCAL/FALLBACK）。'
    stack: Java 17 / Spring Boot / Spring Security / MyBatis-Plus / MySQL 8 / Redis / Vue 3 / Docker / DeepSeek
projects:
  - title: 自适应刷题系统
    slug: adaptive-quiz-system
    repo: https://github.com/l535304334/adaptive-quiz-system
    type: 后端算法 + 全栈 + 离线仿真
    date: 2026.11 – 2026.12
    achievements:
      - '在 Spring Boot 3.5 后端用 Java 17 原生实现 7 维 LinUCB（Apache Commons Math Cholesky 正定求解），支持有限值校验与 1e-9 同分确定性打破；与 Python 复算误差 ≤ 1e-10。'
      - '作答落库、进度推进、模型矩阵更新（乐观锁）与幂等记录同事务原子提交；用 MySQL 8 存储生成列唯一索引限制单活跃会话与单待答题项；在途题项按发题快照判分。'
      - '在冻结配置下跑 30 种子 × 60 人 × 100 步（720,000 次决策）仿真，分析纯 LinUCB 覆盖收缩（7.099 pp）并用敏感性（α=2 → 8.867 pp）与混合反馈（+1.067 pp）验证改进；246 项离线测试通过。'
    stack: Java 17 / Spring Boot 3.5 / Spring Security / Spring JDBC / MySQL 8 / Vue 3.5 / TypeScript / Python
  - title: 通用离线刷题系统
    slug: interactive-quiz-system
    repo: https://github.com/l535304334/interactive-quiz-system
    type: 跨端离线应用 + 安全
    date: 2026.05 – 2026.12
    achievements:
      - '保留 5,909 题单文件 HTML 形态，同时演进为双端逐字节一致离线核心（wholeDocumentEqual: true），嵌入 Windows WebView2（CNG P-256、拦全部外网）与 Android 12+ WebView（零权限、KeyStore P-256、96KiB 分块流导出）。'
      - '实现 JSON/CSV/XLSX/DOCX/PDF/文本六格式离线解析，包含 ZIP Slip 白名单、压缩炸弹截断（单条 ≤2MB/总 ≤8MB）、XXE 拦截与线性防 ReDoS（0.15ms）；活跃源码零危险 Sink，动态实测 0 外链请求。'
      - '万题压测冷重载 212.3ms、100 题交卷 737.1ms、堆峰 124.43MB；12/12 Windows 原生故障恢复向量通过；node:sqlite + DPAPI 离线签发台账 14/14 单元测试通过。'
    stack: Vanilla JS / IndexedDB / C# WinForms / WebView2 / Android WebView / ECDSA P-256 / node:sqlite / DPAPI
  - title: 两地 Love 微信小程序
    slug: love-letter
    repo: https://github.com/l535304334/Love
    type: 小程序全栈
    date: 2026.06 – 2026.12
    achievements:
      - '独立完成 20 页面、26 个云函数（17 业务 + 9 AI）、22 个集合，落实 Page → Zustand Store → Service → CloudBase 分层，页面不裸调云接口。'
      - '服务端推导 OpenID 鉴权、deletedBy[] 软删除；抽取 deepseek.js 与 rateLimit.js 统一治理频控、内容安全审核与三层 Prompt 分隔；TS strict 0 error / ESLint / Vitest 通过。'
    stack: Taro 4.2 / React 18 / TypeScript / Zustand / 微信云开发 / DeepSeek API
openSource:
  - name: academic-report-workflow-skill
    repo: https://github.com/l535304334/academic-report-workflow-skill
    version: v1.0.0
    summary: 8 模式正式报告工作流 Antigravity Agent Skill，含 SHA-256 幂等更新脚本与故障注入测试。
  - name: literary-corpus-review-skill
    repo: https://github.com/l535304334/literary-corpus-review-skill
    version: v2.0.0
    summary: 证据驱动语料研究 Codex Skill（MIT），含 22 条行级引文样例与 Windows Codex CLI 正负例回归评估。
capabilities: []
stackTags:
  - Java 17
  - Spring Boot 3.5
  - Spring Security
  - MySQL 8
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
traits: []
---

赖睿轩 · 南昌大学软件工程（2023 级，2027.06 毕业）· 2027 届春招。
