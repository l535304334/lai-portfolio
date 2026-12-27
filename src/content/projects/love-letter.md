---
slug: love-letter
title: 两地 Love 微信小程序
subtitle: 20 页、26 个云函数的全栈小程序：收口鉴权边界，给 9 个 AI 接口加上统一护栏。
challengeBadges:
  - 前端调用单点收敛
  - 9 个 AI 接口统一护栏
date: 2026.09 – 2026.10
order: 3
category: fullstack
featured: true
metrics:
  - label: 工程规模
    value: 20 页面 · 26 云函数 · 22 集合
  - label: 权限安全
    value: 服务端 OpenID + 软删除
  - label: AI 治理
    value: 9 个 AI 函数统一限流审核
github: https://github.com/l535304334/Love
cover: ldr-app-home
coverCaption: 小程序首页界面（演示数据：倒数纪念卡片、今日课程与日常记录快捷入口）
architecture: love-letter
tags:
  - Taro 4
  - React 18
  - TypeScript
  - Zustand
  - 微信云开发
---

这是一个基于 Taro + React + 微信云开发的全栈小程序，覆盖书信、留言、心情打卡、纪念日、经期关怀与共享备忘等日常记录场景，独立完成 **20 个页面**（5 个 Tab + 15 个子页）、**26 个云函数**（17 业务 + 9 AI）与 **22 个云数据库集合**。规模上来之后，真正的难点不在功能本身，而在治理：页面调用如何收口、鉴权边界放在哪里、9 个 AI 接口如何共用一套限流审核护栏。下面两个难点记录的就是这两次收口。

## 难点一：20 页小程序如何收口调用与鉴权边界

- **问题**：页面规模超过 10 个后，在各页面直接调用云接口会导致报错处理、加载状态和权限校验逻辑分散重复；共享信箱如果采用物理删除，还会误删对方的记录。
- **方案**：落地 `Page → Zustand Store → Service → CloudBase` 四层架构，将所有请求收敛至统一服务层；云函数统一从微信上下文推导 `OpenID` 鉴权，不信任前端传入的用户 ID；共享信箱采用 `deletedBy[]` 软删除机制，仅对操作者隐藏。
- **结果**：调用路径与异常处理高度集中，消除了越权访问和共享数据误删风险。

## 难点二：9 个 AI 云函数如何共用一套安全护栏

- **问题**：书信润色、诗歌生成、备忘提取与关怀建议等 9 个云函数均需调用 DeepSeek API，若分散处理密钥、频控和输入审查，存在滥用与提示词注入隐患。
- **方案**：将密钥收敛到云端环境变量，抽取公共模块 `common/deepseek.js` 和 `common/rateLimit.js`，在入口统一执行滑动窗口限流、字段白名单校验、微信 `msgSecCheck` 内容安全审核与三层 Prompt 分隔。
- **结果**：AI 能力接入规范统一，配合 `TypeScript strict` 0 error、`ESLint` 和 `Vitest` 单元测试保障质量。

## 边界与下一步

公开仓库为脱敏配置模板，应用 ID 与云环境 ID 已替换为脱敏示例值，截图均为虚构演示数据。后续可将部分公共云函数模板沉淀为可复用的小程序 Serverless 脚手架。
