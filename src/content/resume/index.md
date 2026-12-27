---
slug: resume
title: 赖睿轩 · 简历
date: 2026-12
subtitle: Java 后端 / 全栈开发 / AI 应用 · 2027 届春招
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
  - title: 全栈开发实习生
    org: 江西省江南出行运输服务有限公司
    date: 2026.07 – 2026.08
    project: 江南出行智慧服务平台
    role: 后端与全栈开发
    featured: true
    achievements:
      - '重构接单与派单的并发链路：在事务内统一“先订单后司机”加锁顺序，配合 MySQL 8 SKIP LOCKED 筛选空闲司机，并把 WebSocket 状态推送延后至事务提交后、校验订阅归属，消除死锁与“已接单”虚假推送。'
      - '落地多角色独立 HttpOnly 会话与 Redis 验证码/接口限流/会话黑名单；将城际班线推荐与预订解耦（推荐不占座，预订事务锁班次核验余票、重复预订幂等），并实现分段里程计价。'
      - '基于 DeepSeek 实现受限 3 轮 CHECK/COMPARE 班线推荐 Agent：仅传脱敏临时序号与已查余票等结构化数据，关闭自动重试、3s 超时熔断，异常自动切回本地比较（MODEL/LOCAL/FALLBACK）。'
    stack: Java 17 / Spring Boot / Spring Security / MyBatis-Plus / MySQL 8 / Redis / Vue 3 / Docker / DeepSeek
projects:
  - title: 自适应刷题系统
    slug: adaptive-quiz-system
    repo: https://github.com/l535304334/adaptive-quiz-system
    type: 后端算法 + 全栈 + 离线仿真
    date: 2026.11 – 2026.12
    achievements:
      - '在 Spring Boot 3.5 后端用 Java 17 原生实现 7 维 LinUCB（Apache Commons Math Cholesky 求解），消除跨服务事务边界，并与 Python 离线脚本交叉核验数值精度。'
      - '将作答落库、进度推进、模型矩阵更新（乐观锁）与幂等记录放入同一事务原子提交；用 MySQL 8 生成列唯一索引限制单活跃会话与单待答题项，在途题项按发题快照判分。'
      - '完成 72 万次离线仿真，定位纯 LinUCB 章节覆盖收缩问题；通过调高探索系数（均衡提升 7.1% → 8.9%）与引入混合反馈（再提升 +1.1 pp，约 10.0%）完成调优验证，240+ 项离线测试通过。'
    stack: Java 17 / Spring Boot 3.5 / Spring Security / Spring JDBC / MySQL 8 / Vue 3.5 / TypeScript / Python
  - title: 两地 Love 微信小程序
    slug: love-letter
    repo: https://github.com/l535304334/Love
    type: 小程序全栈
    date: 2026.09 – 2026.10
    achievements:
      - '基于 Taro 4 独立完成 20 页面、26 个 Serverless 云函数（17 业务 + 9 AI）、22 个集合，落地 Page → Zustand Store → Service → CloudBase 分层，页面不再裸调云接口。'
      - '以服务端推导 OpenID 鉴权、deletedBy[] 软删除防误删；抽取公共模块统一治理 9 个 AI 云函数的滑动窗口限流、字段白名单、msgSecCheck 内容安全审核与三层 Prompt 分隔；TS strict 0 error / ESLint / Vitest 通过。'
    stack: Taro 4.2 / React 18 / TypeScript / Zustand / 微信云开发 / DeepSeek API
  - title: 通用离线刷题系统
    slug: interactive-quiz-system
    repo: https://github.com/l535304334/interactive-quiz-system
    type: 跨端离线应用 + 安全
    date: 2026.05
    achievements:
      - '将 5,909 题单文件 HTML 演进为 Windows WebView2 与 Android WebView 双端复用的同一离线核心，阻断外部网络并禁用高危桥接，一处修复双端生效。'
      - '实现 JSON/CSV/XLSX/DOCX/PDF/文本六格式离线解析：ZIP Slip 路径白名单、解压体积上限（单条 ≤2MB / 总 ≤8MB）、XXE 与宏拦截、线性防正则回溯；主流程外链请求为零。'
      - '采用 IndexedDB 分段存储支撑万题规模（开发机冷加载 ~0.2s、全文搜索 ~15ms）；桌面端故障恢复用例与离线校验工具单元测试全部通过。'
    stack: Vanilla JS / IndexedDB / C# WinForms / WebView2 / Android WebView / node:sqlite
openSource:
  - name: academic-report-workflow-skill
    repo: https://github.com/l535304334/academic-report-workflow-skill
    version: v1.0.0
    summary: 8 模式报告工作流 Agent Skill，支持 SHA-256 校验更新与故障注入测试。
  - name: literary-corpus-review-skill
    repo: https://github.com/l535304334/literary-corpus-review-skill
    version: v2.0.0
    summary: 证据驱动语料研究 Codex Skill（MIT），已完成 CLI 正负例回归验证。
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
