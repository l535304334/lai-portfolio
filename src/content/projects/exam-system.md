---
slug: exam-system
title: 医学考试刷题系统
subtitle: 单文件 14,000 行纯前端应用，SM-2 间隔复习算法实践
type: project
date: 2026-05
featured: true
order: 1
tags: [JavaScript, CSS, Chart.js, SM-2算法, localStorage]
metrics:
  - label: 代码行数
    value: 14563
  - label: 题目数量
    value: 5944
  - label: 功能模块
    value: 20
  - label: V1→V9 迭代
    value: 9
github: https://github.com/l535304334/interactive-quiz-system
status: v1.0.0 · 2026-07-08 · 维护模式
role: 独立设计与实现
architecture: exam-system
cover: interactive-quiz-system-main-interface
abstract:
  - label: 问题
    text: 5,944 道医学题需要一个零配置、双击即用、断网可用的刷题工具，用户环境不允许任何构建链
  - label: 方案
    text: 单文件 Vanilla JS（YAGNI 决策，放弃模块化）+ SM-2 间隔复习算法 + localStorage 持久化
  - label: 结果
    text: 14,563 行单文件从 V1 迭代到 V9 稳定维护，20 个功能模块，零依赖零安装
decisions:
  - title: 单文件 vs 模块化架构（YAGNI 决策）
    context: 14,000+ 行的单文件是否需要拆分为多个文件
    options:
      - name: 保持单文件
        description: 全部代码内联在单个 HTML 文件中
        pros:
          - 双击即用、零构建、易分发
          - 用户无需安装任何工具
        cons:
          - 编辑体验差
          - 无模块化、无基于导入的依赖图
        chosen: true
      - name: 拆分为多文件
        description: 拆分为 index.html + style.css + app.js + data.js
        pros:
          - 编辑体验好
          - 可按文件区分 linting
        cons:
          - 增加构建步骤
          - 用户不能直接打开（需服务器）
    reasoning: 核心约束是"打开即用"——用户双击 HTML 即可刷题。拆分文件意味着需要服务器或构建工具，违背了核心约束。清晰的章节分隔和命名规范使 14,000 行单文件实操可维护。不足是无基于导入的依赖图、无按文件区分的 linting。
  - title: 线性搜索 vs 倒排索引
    context: 6000 道题的关键词搜索，用什么方案
    options:
      - name: indexOf 线性扫描
        description: 使用原生 indexOf 进行全文线性扫描
        pros:
          - 零依赖
          - ~1-3ms/次，性能足够
        cons:
          - 题量暴增时性能下降
        chosen: true
      - name: 倒排索引
        description: 使用 lunr.js 或 Fuse.js 构建倒排索引
        pros:
          - 适合大文本量
          - 支持模糊匹配
        cons:
          - 增加 25-50KB 依赖
          - 需维护索引构建逻辑
    reasoning: 6000 题 × 200 字符 = 120 万字符，现代 JS 引擎中 indexOf 约 1-3ms。搜索频率低（每 session < 10 次），不值得为倒排索引付出额外依赖和维护成本。异步分批索引构建 + 150ms 防抖 + 结果上限 30 条确保体验流畅。升级路径明确：题库增长到 50,000+ 题时切换分词倒排索引 + Web Worker。
  - title: 深色模式 — CSS 变量 vs 重复选择器
    context: V8 使用 43 个重复选择器实现深色模式，维护困难
    options:
      - name: 43 个重复选择器
        description: 每个组件在 dark 块中重复声明颜色
        pros:
          - 无额外学习成本
        cons:
          - 重复、遗漏、难维护
      - name: CSS 自定义属性
        description: :root 声明变量，body.dark 只覆盖颜色变量
        pros:
          - 1 个 dark 块覆盖 20 个变量
          - 所有组件自动适配
          - 未来支持更多主题只需新增类
        cons:
          - 需一次性重构
        chosen: true
    reasoning: ":root 声明 65 个变量，body.dark 只覆盖 20 个颜色变量。所有组件自动适配深色模式。未来支持更多主题只需新增类 + 覆盖变量。不足是需要一次性重构（V8→V9 已完成）。"
retrospective:
  done:
    - YAGNI 决策：单文件架构是真实用户需求驱动的，不是偷懒
    - SM-2 算法与错题系统的集成设计——在现有系统上叠加调度，最小侵入
    - 配额管理的三层防御（压缩/淘汰/监控）
    - 设计令牌系统让深色模式只改 20 个变量
  improve:
    - 14,000 行单文件的编辑体验不够好（应考虑 V10 工程化拆分）
    - 无自动化测试
    - 搜索使用 indexOf 线性扫描（数据量 6000 题够用，但应讨论扩展方案）
    - v1.0.0 已发布但仅单次 commit，未来迭代需建立持续集成流程
  learned:
    - '"简单"不等于"简陋"——单文件可以承载 SM-2、Chart.js、设计令牌等高级功能'
    - 约束驱动设计——"打开即用"的约束反而催生了创造性方案
    - 配额管理是客户端存储的必修课
---

## 项目背景

为医学考试（中医/临床）备考设计的纯浏览器端刷题工具。核心约束：**打开即用**——用户双击 HTML 文件即可开始刷题，无需安装、无需服务器、无需网络。独立设计并实现了全部 V9 功能，包括 CSS 设计令牌系统、SM-2 间隔复习算法、异步搜索索引构建、Chart.js 数据可视化仪表板、快照备份系统、自定义题目管理。经过 7 轮 RC 扫描修复。

## 解决的问题

医学考生需要一个便携、离线可用的刷题工具。通用刷题 App 需要安装且常含广告。这个单文件 HTML 方案做到了真正的"零配置启动"。

## 技术架构

**技术栈：** HTML5 · CSS3 (自定义属性) · Vanilla JavaScript (ES5+) · Chart.js v4.4.4 · localStorage

## 核心功能

- **多模式刷题**：正常/错题/收藏/复习模式，支持复合叠加
- **SM-2 间隔复习**：EF 因子调节、间隔调度、每日复习队列
- **模拟考试**：可配置来源/题量/时间，分页考试 + 倒计时 + 自动交卷
- **全局搜索**：异步分批索引构建 + 150ms 防抖 + `<mark>` 高亮 + `#ID` 精准定位
- **数据可视化**：4 个 Chart.js 图表（答题量折线、正确率趋势、科目雷达、错题环形）
- **快照系统**：最多 10 份备份，90% 体积压缩，自动淘汰
- **配额保护**：localStorage 配额感知 + 自动淘汰最旧快照 + 主动预警
- **深色模式**：CSS 变量切换，只覆盖 20 个变量实现全局主题
- **键盘快捷键**：17 个快捷键全覆盖，支持纯键盘操作

