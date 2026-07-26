---
slug: ai-practice
type: ai-practice
title: AI 辅助软件工程实践
date: 2026-07
subtitle: AI 辅助开发的核心在于——你用 AI 加速了哪些环节，你独立完成了哪些决策
principle: AI 是工具而非替代品。关键决策必须人做，关键测试必须人写。用 AI 加速重复劳动，把时间留给深度思考。
tools:
  - tool: Claude Code
    purpose: 架构设计讨论、代码生成、Bug 修复、文档撰写
    projects: 全部
  - tool: Trae
    purpose: IDE 内 AI 辅助编码
    projects: 全部
  - tool: WorkBuddy
    purpose: 多 Agent 协作开发
    projects: 全部
  - tool: DeepSeek API
    purpose: 业务 AI 功能（作为产品功能的一部分）
    projects: 两地书
collaborationRoles:
  - role: 人做决策
    responsibility: 架构选择、安全设计、算法设计、方案对比
  - role: AI 辅助
    responsibility: 代码生成、文档撰写、测试用例生成、Bug 分析
  - role: 人审查
    responsibility: 每行 AI 生成的代码都经过人工审查
cases:
  - title: 分布式锁方案设计
    human: 分析三种方案（乐观锁 vs 行锁 vs 二阶分布式锁），选择二阶锁方案，设计锁顺序和 fallback 策略
    ai: 生成 Redisson 锁实现代码
    review: 审查发现 ABA 竞态条件——锁后未重读 DB。编写 100 订单 × 20 司机压测验证
  - title: 订单状态机
    human: 设计 10 个状态 + 15+ 转换路径，定义 ALLOWED_TRANSITIONS Map
    ai: 生成枚举代码和 guardTransition 方法
    review: 编写 18 个单元测试覆盖所有合法/非法路径
  - title: 8 个 AI 云函数
    human: 设计共享模块架构（消除重复代码）、三层 Prompt 防护策略、频率限制方案
    ai: 生成各云函数的 DeepSeek 调用代码
    review: 统一错误码体系、成本控制参数调优
insights:
  - AI 擅长代码生成、模式匹配、文档生成、重复性工作
  - AI 不擅长架构决策、安全设计、领域理解、创新性解决方案
  - 人不可替代的是判断力、上下文理解、对用户需求的共情
  - 三个项目约 60% 的代码由 AI 生成，但 100% 的关键决策是人做的
  - 对 AI 生成代码的审查能力，是 AI 时代软件工程师的新基本功
---

**核心原则：** AI 是工具而非替代品。关键决策必须人做，关键测试必须人写。用 AI 加速重复劳动，把时间留给深度思考。

## AI 工具使用情况

| 工具 | 用途 | 使用项目 |
|------|------|---------|
| Claude Code | 架构设计讨论、代码生成、Bug 修复、文档撰写 | 全部 |
| Trae | IDE 内 AI 辅助编码 | 全部 |
| WorkBuddy | 多 Agent 协作开发 | 全部 |
| DeepSeek API | 业务 AI 功能（作为产品功能的一部分） | 两地书 |

## 人机分工边界

- 🧠 **人做决策：** 架构选择、安全设计、算法设计、方案对比
- 🤖 **AI 辅助：** 代码生成、文档撰写、测试用例生成、Bug 分析
- 👀 **人审查：** 每行 AI 生成的代码都经过人工审查

## 关键案例

### 案例 1：分布式锁方案设计

**人：** 分析三种方案（乐观锁 vs 行锁 vs 二阶分布式锁），选择二阶锁方案，设计锁顺序和 fallback 策略

**AI：** 生成 Redisson 锁实现代码

**人：** 审查发现 ABA 竞态条件——锁后未重读 DB。编写 100 订单 × 20 司机压测验证

---

### 案例 2：订单状态机

**人：** 设计 10 个状态 + 15+ 转换路径，定义 ALLOWED_TRANSITIONS Map

**AI：** 生成枚举代码和 guardTransition 方法

**人：** 编写 18 个单元测试覆盖所有合法/非法路径

---

### 案例 3：8 个 AI 云函数

**人：** 设计共享模块架构（消除重复代码）、三层 Prompt 防护策略、频率限制方案

**AI：** 生成各云函数的 DeepSeek 调用代码

**人：** 统一错误码体系、成本控制参数调优

## 我的看法

AI 辅助开发的核心在于：你用 AI 加速了哪些环节，你独立完成了哪些决策。

- AI 擅长：代码生成、模式匹配、文档生成、重复性工作
- AI 不擅长：架构决策、安全设计、领域理解、创新性解决方案
- 人不可替代的：判断力、上下文理解、对用户需求的共情

三个项目约 60% 的代码由 AI 生成，但 100% 的关键决策是人做的。这也意味着——对 AI 生成代码的审查能力，是 AI 时代软件工程师的新基本功。
