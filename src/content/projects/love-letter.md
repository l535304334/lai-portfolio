---
slug: love-letter
title: 两地 Love 微信小程序
subtitle: Taro + React + 微信云开发的异地恋陪伴工具，20 个页面、26 个云函数和 22 个集合。
date: 2026-12
order: 4
featured: true
github: https://github.com/l535304334/Love
cover: ldr-app-home
architecture: love-letter
tags:
  - Taro 4
  - React 18
  - TypeScript
  - Zustand
  - CloudBase
---

给异地恋日常记录做的微信小程序，名字借自《两地书》。功能包括书信、留言、心情打卡、纪念日、经期关怀和共享备忘，一共 20 个页面（5 个 Tab + 15 个子页）、26 个云函数（17 业务 + 9 AI）和 22 个云数据库集合。

## 把调用收口到一层

刚开始写小程序图快，容易在每个页面里到处写 `callFunction` 和 `database()`。页面超过 10 个之后报错提示、加载态和鉴权就乱成一团了。后来规定所有页面只走 Zustand Store 和 `src/services/`（`api.ts`、`db.ts`、`cloud.ts`），不允许裸调云接口。

鉴权全部放在云函数里从微信上下文推导 `OpenID`，绝不信前端传过来的 `userId`。另外信箱是两个人共享的，删信如果直接 `remove()` 会把对方的回忆也删没，所以做成了 `deletedBy[]` 软删除——只标记操作者自己不可见。

## 9 个 AI 云函数怎么做防护

书信润色、写诗、备忘提取和健康建议都调 DeepSeek，API Key 只放云端环境变量。抽出共享模块 `common/deepseek.js` 和 `common/rateLimit.js`，在云函数入口统一做：滑动窗口限流、字段白名单、微信 `msgSecCheck` 内容安全审核，以及三层 Prompt 分隔（系统角色 / 任务 / 安全审查）。

工程上保持了 `TypeScript strict` 0 error、`ESLint`、`Vitest` 单元测试和 `Terser` 生产压缩，并补齐了架构、数据库安全规则、AI 模块和排障文档。

## 说明

GitHub 上的公开仓库是脱敏配置模板，`project.config.json` 里的 `appid` 和云环境 ID 都已换成占位符，不含真实密钥或真实用户数据；截图里展示的是演示用虚构数据。
