---
slug: resume
type: resume
title: 赖睿轩 · 简历
date: 2026-07
subtitle: 软件工程学生 · 后端开发 · 分布式系统
# Phase 7: 核心竞争力 callout 内容（CREATIVE_DIRECTION §7.6 / §6.3 #3 Amber Accent Line 第 3/3 配额）
callout: 后端 · 分布式 · 工程
# 画布 resume-redesign.html 结构化对齐 — 存在结构化字段时用卡片布局渲染
contact: 535304334@qq.com · github.com/l535304334
contactMeta: 出生年月：2005.08 · 政治面貌：共青团员 · 预计毕业：2027.06
education:
  school: 南昌大学
  major: 软件工程
  period: 2023 级 · 预计 2027.06 毕业
  extra: 英语 CET-4 516
positions:
  - title: 全栈开发实习
    org: '[已脱敏]网约车出行公司'
    date: 2026.07
    project: 江南出行智慧服务平台（网约车全栈系统）
    role: 个人独立完成全栈开发
    featured: true
    achievements:
      - '分布式调度引擎：设计二阶分布式锁（order lock → driver tryLock）防重复派单，100 订单 × 20 司机并发压测零重复分配零死锁'
      - '订单状态机：10 状态 + 15+ 合法转换路径，枚举集中管理，18 个单元测试覆盖全部合法/非法路径'
      - '代码审查：在 AI 生成代码中识别 ABA 竞态 bug 并修复，建立"AI 生成代码必须人工审查并发逻辑"原则'
      - '测试体系：81 个后端单元/集成测试 + 155 个前端测试用例 + Playwright E2E + 100×20 并发压测'
    stack: 'Java 17 / Spring Boot 3.2 / MyBatis-Plus / MySQL 8.0 / Redis+Redisson / Vue 3 / Vite 5'
projects:
  - title: 两地书 Love
    type: 微信小程序
    date: 2026.06
    description: '异地恋情侣陪伴工具（书信 / 心情 / 经期关怀 / AI 助手）'
    achievements:
      - '17 个前端页面 + 26 个云函数 + 22 个数据库集合，全栈独立开发'
      - '8 个 AI 云函数（DeepSeek）：书信润色、诗歌生成、备忘提取、健康建议'
      - '共享 callDeepSeek 模块 + 三层 Prompt 防护（系统 / 任务 / 安全）'
    stack: 'Taro 4.2 / React 18 / TypeScript 5.3 / Zustand 4.5 / 微信云开发 / DeepSeek API'
  - title: 医学刷题系统
    type: 单文件 HTML 应用
    date: 2026.05
    description: '本地刷题系统（SM-2 间隔重复算法 + Chart.js 数据可视化）'
    achievements:
      - '14,563 行单文件 HTML，5944 题内置题库，零依赖双击即用'
      - 'SM-2 算法实现：答对拉长间隔，答错次日复习'
      - 'localStorage 三层防御（压缩 / 淘汰 / 监控）+ 自动快照（最多 10 份）'
    stack: 'HTML / CSS / JavaScript / Chart.js v4.4.4 / SM-2 算法'
capabilities:
  - '分布式系统方案设计：二阶分布式锁、状态机建模、关键操作留痕审计'
  - '代码审查与并发问题识别：在 AI 生成代码中识别 ABA 竞态'
  - '测试设计：单元测试 + 集成测试 + E2E + 压测'
  - 'AI 协作开发方法论：人机分工边界设计、Prompt 工程、AI 生成代码审查'
  - '项目交付能力：4 周独立完成全栈系统，从需求到测试'
stackTags:
  - Java 17
  - Spring Boot 3.2
  - MyBatis-Plus
  - MySQL
  - Redis+Redisson
  - Vue 3
  - TypeScript
  - Vite
  - Taro 4
  - React 18
  - 微信云开发
  - DeepSeek API
  - Docker Compose
  - Git
  - Playwright
traits:
  - '工程严谨性：形式化状态机设计、压力测试验证、诚实记录技术债'
  - 'AI 协作能力：明确人机分工边界、AI 生成代码必经人工审查、Prompt 工程实践'
  - '独立交付能力：4 周独立完成全栈系统、3 个项目从零到上线'
  - '诚实反思：记录已知风险与技术债、不夸大无法证明的描述'
---

535304334@qq.com · github.com/l535304334
出生年月：2005.08 · 政治面貌：共青团员 · 预计毕业：2027.06

---

## 教育背景

**南昌大学** · 软件工程 · 2023 级 · 预计 2027.06 毕业
英语 CET-4 516

---

## 实习经历

### 全栈开发实习 · [已脱敏]网约车出行公司 · 2026.07

**项目**：江南出行智慧服务平台（网约车全栈系统） · **角色**：个人独立完成全栈开发

- **分布式调度引擎**：设计二阶分布式锁（order lock → driver tryLock）防重复派单，100 订单 × 20 司机并发压测零重复分配零死锁
- **订单状态机**：10 状态 + 15+ 合法转换路径，枚举集中管理，18 个单元测试覆盖全部合法/非法路径
- **代码审查**：在 AI 生成代码中识别 ABA 竞态 bug 并修复，建立"AI 生成代码必须人工审查并发逻辑"原则
- **测试体系**：81 个后端单元/集成测试 + 155 个前端测试用例 + Playwright E2E + 100×20 并发压测

技术栈：Java 17 / Spring Boot 3.2 / MyBatis-Plus / MySQL 8.0 / Redis+Redisson / Vue 3 / Vite 5

---

## 项目经历

### 两地书 Love · 微信小程序 · 2026.06

异地恋情侣陪伴工具（书信 / 心情 / 经期关怀 / AI 助手）

- 17 个前端页面 + 26 个云函数 + 22 个数据库集合，全栈独立开发
- 8 个 AI 云函数（DeepSeek）：书信润色、诗歌生成、备忘提取、健康建议
- 共享 callDeepSeek 模块 + 三层 Prompt 防护（系统 / 任务 / 安全）

技术栈：Taro 4.2 / React 18 / TypeScript 5.3 / Zustand 4.5 / 微信云开发 / DeepSeek API

### 医学刷题系统 · 单文件 HTML 应用 · 2026.05

本地刷题系统（SM-2 间隔重复算法 + Chart.js 数据可视化）

- 14,563 行单文件 HTML，5944 题内置题库，零依赖双击即用
- SM-2 算法实现：答对拉长间隔，答错次日复习
- localStorage 三层防御（压缩 / 淘汰 / 监控）+ 自动快照（最多 10 份）

技术栈：HTML / CSS / JavaScript / Chart.js v4.4.4 / SM-2 算法

---

## 工程能力

- **分布式系统方案设计**：二阶分布式锁、状态机建模、关键操作留痕审计
- **代码审查与并发问题识别**：在 AI 生成代码中识别 ABA 竞态
- **测试设计**：单元测试 + 集成测试 + E2E + 压测
- **AI 协作开发方法论**：人机分工边界设计、Prompt 工程、AI 生成代码审查
- **项目交付能力**：4 周独立完成全栈系统，从需求到测试

## 项目使用技术栈

Java 17 · Spring Boot 3.2 · MyBatis-Plus · MySQL · Redis+Redisson · Vue 3 · TypeScript · Vite · Taro 4 · React 18 · 微信云开发 · DeepSeek API · Docker Compose · Git · Playwright

---

## 个人特质

- **工程严谨性**：形式化状态机设计、压力测试验证、诚实记录技术债
- **AI 协作能力**：明确人机分工边界、AI 生成代码必经人工审查、Prompt 工程实践
- **独立交付能力**：4 周独立完成全栈系统、3 个项目从零到上线
- **诚实反思**：记录已知风险与技术债、不夸大无法证明的描述
