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
      - '**消除死锁与虚假推送**：先订单后司机锁序 + SKIP LOCKED，提交后再推 WS。'
      - '**多角色会话隔离**：HttpOnly 会话 + Redis 验证码 / 接口限流 / 黑名单。'
      - '**推荐与预订解耦**：推荐不占座；预订事务锁班次核验余票、幂等，分段里程计价。'
      - '**受限推荐 Agent**：仅传脱敏序号与余票，3s 超时熔断，异常自动切回本地。'
    stack: Java 17 / Spring Boot / Spring Security / MyBatis-Plus / MySQL 8 / Redis / Vue 3 / Docker / DeepSeek
projects:
  - title: 自适应刷题系统
    slug: adaptive-quiz-system
    repo: https://github.com/l535304334/adaptive-quiz-system
    type: 后端算法 + 全栈 + 离线仿真
    date: 2026.11 – 2026.12
    achievements:
      - '**进程内 LinUCB**：Java 17 + Cholesky 求解 7 维，消除跨服务事务边界。'
      - '**一题一答并发闸**：单事务原子提交 + 乐观锁 + 幂等记录 + 生成列唯一索引。'
      - '**单活跃会话 + 单待答题项**：生成列唯一索引兜底，在途题按发题快照判分。'
      - '**72 万次仿真**：章节覆盖收缩暴露；均衡 7.1%→8.9%，混合反馈约 10.0%。'
      - '**可复现验证**：240+ 项离线测试通过，Python 交叉核验数值，边界标清。'
    stack: Java 17 / Spring Boot 3.5 / Spring Security / Spring JDBC / MySQL 8 / Vue 3.5 / TypeScript / Python
  - title: 两地 Love 微信小程序
    slug: love-letter
    repo: https://github.com/l535304334/Love
    type: 小程序全栈
    date: 2026.09 – 2026.10
    achievements:
      - '**四层分层**：Page → Zustand → Service → CloudBase。'
      - '**页面不裸调云接口**：20 页面、26 个云函数（17 业务 + 9 AI）、22 集合。'
      - '**服务端 OpenID**：deletedBy 软删除防误删；TS strict 0 error。'
      - '**9 个 AI 云函数统一护栏**：滑动窗口限流、字段白名单、msgSecCheck 审核。'
      - '**三层 Prompt 分隔**：公共模块统一调用，ESLint / Vitest 通过。'
    stack: Taro 4.2 / React 18 / TypeScript / Zustand / 微信云开发 / DeepSeek API
  - title: 通用离线刷题系统
    slug: interactive-quiz-system
    repo: https://github.com/l535304334/interactive-quiz-system
    type: 跨端离线应用 + 安全
    date: 2026.05
    achievements:
      - '**双端同一核心**：5,909 题嵌入 WebView2 / Android，禁用高危桥接。'
      - '**六格式安全解析**：ZIP Slip 白名单、单条 ≤2MB / 总 ≤8MB、XXE 与宏拦截。'
      - '**IndexedDB 分段存储**：万题冷加载 ~0.2s、全文搜索 ~15ms。'
      - '**边界收口**：线性防正则回溯、主流程外链为零；桌面端故障恢复单测通过。'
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