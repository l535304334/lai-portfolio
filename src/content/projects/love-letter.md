---
slug: love-letter
title: 两地书 Love
subtitle: 为异地恋情侣打造的微信小程序陪伴工具
type: project
date: 2026-06
featured: true
order: 2
tags: [TypeScript, React, Taro, 微信云开发, DeepSeek, Serverless]
metrics:
  - label: 页面
    value: 17
  - label: 云函数
    value: 26
  - label: 数据库集合
    value: 22
  - label: AI 功能
    value: 8
github: https://github.com/l535304334/Love
status: v1.0.0 · 2026-07-04 · 维护模式
role: 全栈独立开发
architecture: love-letter
cover: ldr-app-home
abstract:
  - label: 问题
    text: 异地恋情侣需要一个私密的双人陪伴工具，AI 能力要在小程序合规与安全约束下接入
  - label: 方案
    text: Taro + 微信云开发 Serverless；manageRecord 云函数网关（集合/字段白名单 + 创建者校验）；云函数代理 DeepSeek，密钥不出后端
  - label: 结果
    text: 17 页面 / 26 云函数 / 8 项 AI 功能上线，通过微信平台合规审核，v1.0.0 稳定运行
decisions:
  - title: AI 集成方案 — 云函数代理 vs 客户端直调
    context: 如何集成 DeepSeek API 而不暴露密钥、不失控成本
    options:
      - name: 客户端直调
        description: 前端直接调用 DeepSeek API
        pros:
          - 实现简单
          - 无冷启动延迟
        cons:
          - API Key 暴露在 bundle 中
          - 无法限流和审查
      - name: 云函数代理
        description: 通过微信云函数中转调用 DeepSeek API
        pros:
          - Key 仅服务端、不暴露
          - 可限流、可审查、可计费
          - 共享模块消除 300+ 行重复代码
        cons:
          - 冷启动 200-500ms 延迟
        chosen: true
    reasoning: 云函数中转实现了三层防护——频率限制（10次/分/用户）、内容审查（msgSecCheck）、Prompt 注入防护（边界标记）。共享 callDeepSeek 模块消除 300+ 行重复代码。不足是冷启动延迟；频率限制 DB 故障时 fail-open（允许所有调用）。
  - title: 数据访问 — 客户端直写 vs 云函数代理
    context: 前端直接写数据库（快、简单）还是通过云函数（安全、可审计）
    options:
      - name: 全部客户端直写
        description: 所有数据操作由前端直接写数据库
        pros:
          - 快、无冷启动
        cons:
          - 安全规则不可从代码审计
      - name: 全部云函数代理
        description: 所有数据操作走云函数
        pros:
          - 最安全
        cons:
          - 高频操作受冷启动影响
      - name: 混合分层
        description: 敏感数据走云函数、高频操作走客户端
        pros:
          - 敏感数据安全可控
          - 高频操作不受冷启动影响
        cons:
          - 两类规则，维护复杂度增加
        chosen: true
    reasoning: manageRecord 云函数作为通用 CRUD 网关（集合白名单 + 字段白名单 + 创建者校验）；4 个客户端直写集合（打卡/课程/通知设置）是低风险 + 高频操作，依赖 CloudBase 控制台安全规则。不足是 4 个客户端集合的安全规则不可从代码审计（非 IaC），v1.1 计划全量迁移。
  - title: 软删除 — per-user 数组 vs 标记字段
    context: 双人共用场景——一人删除书信，另一人仍应看到
    options:
      - name: deleted 布尔字段
        description: 用布尔字段标记删除状态
        pros:
          - 实现简单
        cons:
          - 一人删除、两人都看不到
      - name: 独立删除映射表
        description: 用独立表记录每人的删除状态
        pros:
          - 数据干净
        cons:
          - 增加 JOIN、多一次读取
      - name: deletedBy 数组
        description: '用 deletedBy: string[] 数组记录每人的删除状态'
        pros:
          - 零额外基础设施
          - 与 readBy 数组模式统一
          - 查询简单（nin 条件）
        cons:
          - 旧数据累积
        chosen: true
    reasoning: '每人独立删除不干扰对方；查询简单（deletedBy: _.nin([userId])）；与 readBy 数组模式统一。数组长度上限为 2（情侣），无扩展问题。不足是旧删除数据在 DB 中累积，可加定期清理任务。'
retrospective:
  done:
    - 安全第一：全云函数不信任前端传入身份的设计决策
    - AI 工程化：共享 callDeepSeek 模块消除 300+ 行重复代码
    - 合规驱动 UX：游客模式从"合规需求"变成了"用户转化功能"
    - 文档完整：10+ 份文档覆盖架构、数据库、AI、安全、合规
  improve:
    - 首页 Tab 切换触发 10+ 云函数调用（应合并为组合端点）
    - 4 个集合仍由客户端直写（应全量迁移到云函数）
    - 无云函数集成测试
    - 微信生态强绑定，可迁移性有限
  learned:
    - 平台合规不是"打勾"——它根本上塑造了 UX 流程
    - Serverless 架构的冷启动是真实问题（~200-500ms 延迟）
    - 双人共用场景下的数据模型设计（per-user 软删除、pendingConfirm）
---

## 项目背景

为异地恋大学生情侣设计的微信小程序。灵感来源于鲁迅与许广平的通信集《两地书》——"见字如面，纸短情长"。作为全栈独立开发，从产品定位到技术选型，从 17 个前端页面到 26 个云函数，从 22 个数据库集合到 8 个 AI 功能模块，全部独立完成。项目经历了 8 个开发阶段迭代与微信平台合规审核整改。

## 解决的问题

异地恋情侣面临的问题是"日常陪伴感的缺失"。通用聊天工具缺少情侣专属功能。这款小程序将书信、心情记录、经期关怀、AI 智能助手等功能整合到一个应用中。

## 技术架构

**技术栈：** Taro 4.2 · React 18 · TypeScript 5.3 (strict) · Zustand 4.5 · SCSS · 微信云开发 CloudBase · DeepSeek Chat API · Vitest · ESLint 10

## 核心功能

- **信箱系统**：四合一收件箱（留言/书信/取件/备忘录），统一云函数代理
- **AI 功能矩阵**：8 个 AI 云函数——书信润色、诗歌生成、语感检查、备忘提取、科普文章、健康建议、打卡/愿望推荐、周报月报
- **安全架构**：全云函数 OPENID 推导身份、字段白名单、创建者所有权校验、Prompt 注入防护、msgSecCheck 内容审核
- **经期关怀**：双角色权限 + pendingConfirm 确认机制 + 定时推送（避开上课时段）
- **游客模式**：微信合规驱动的完整游客体验，mock 数据预览 + 写操作拦截
- **马卡龙设计系统**：60+ CSS 变量、信纸纹理（纯 CSS）、粉调阴影系统

## 测试策略

- 28 个 Vitest 单元测试（前端工具函数）
- TypeScript strict 模式 0 error
- ESLint 10 flat config 0 error

