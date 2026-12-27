---
slug: love-letter
title: 两地 Love 微信小程序
subtitle: Taro 4 + React 18 + 微信云开发全栈陪伴应用：20 页面、26 个云函数（含 9 个 DeepSeek AI 函数）、22 集合与服务端 OpenID 鉴权防线。
category: 全栈 · 小程序 AI
highlight: Service 单点收敛架构 · 服务端 OpenID 鉴权 · 9 个 AI 云函数三层防护
date: 2026-12
order: 4
featured: true
bentoSpan: normal
status: 已脱敏开源 · 2026-12（MIT）
role: 全栈架构、前端设计系统、26 个云函数与 AI 安全防护独立实现
architecture: love-letter
cover: ldr-app-home
github: https://github.com/l535304334/Love
tags:
  - Taro 4.2
  - React 18
  - TypeScript
  - Zustand
  - CloudBase
  - DeepSeek API
metrics:
  - value: "20 页"
    label: 5 Tab + 15 子页完整陪伴闭环
  - value: "26"
    label: 云函数（17 业务 + 9 AI 云函数）
  - value: "22 集合"
    label: CloudBase 云数据库与安全规则
  - value: "3 层"
    label: Prompt 注入防护 + 频控 + 内容审核
abstract:
  - label: 问题
    text: 异地恋场景下日常情感记录分散在聊天记录中难以沉淀；同时在 Serverless 小程序里直接暴露 AI 调用或信任前端 userId 极易造成越权、滥用与密钥泄露。
  - label: 方案
    text: 采用“页面 → Zustand Store → Service 单点收敛 → CloudBase 云函数”分层架构，所有业务与 9 个 DeepSeek AI 能力经云函数中转，强制服务端 OpenID 推导鉴权、字段白名单与滑动窗口频控。
  - label: 结果
    text: 独立完成 20 个页面、26 个云函数与 22 个数据库集合的全栈闭环及完整工程文档（ARCHITECTURE / SECURITY / DATABASE 等），通过 TS strict 0 error、ESLint 与 Vitest 验证并 MIT 开源。
decisions:
  - title: 数据与 AI 访问路径：Service 层单点收敛 + 云函数中转 vs 页面直调
    context: 20 个页面需要共享云函数调用、错误提示与 AI 鉴权逻辑。
    options:
      - name: Service 单点收敛 + AI 全量走云函数
        description: 禁止页面裸调 callFunction/database()；API Key 仅驻留云端环境变量，由 common/deepseek.js 与 rateLimit.js 统一治理。
        pros:
          - API Key 零客户端泄露，可统一挂载 msgSecCheck 内容安全审核与频控
          - 全局错误码与加载/降级策略单点维护
        cons:
          - 初期需多写一层类型化封装
        chosen: true
      - name: 页面内直接调用云数据库与大模型 API
        description: 每个页面自行发起请求和异常捕获。
        pros:
          - 写第一个页面时更快
        cons:
          - 密钥暴露、鉴权漏检风险极高，代码迅速腐化
    reasoning: Serverless 项目最怕“看似开发快、实则处处是鉴权漏洞”，单点收敛是保持 26 个云函数可审计的底线。
  - title: 共享消息删除语义：per-user deletedBy[] 软删除 vs 物理删除
    context: 配对双方共享信箱与留言，一方删信不应影响另一方的回忆留存。
    options:
      - name: per-user deletedBy[] 软删除
        description: 仅将当前操作者 OpenID 写入 deletedBy 数组，双方都删除时才真正不可见。
        pros:
          - 双边视图完全解耦，零误删事故
        cons:
          - 查询条件需附带过滤逻辑
        chosen: true
      - name: 直接 remove() 物理删除
        description: 点击删除即从集合移除文档。
        pros:
          - 实现一行代码
        cons:
          - 破坏对方数据，不符合社交/书信业务预期
    reasoning: 用最小字段成本准确表达业务双边独立性。
retrospective:
  done:
    - 建立完整的分层工程规范：TS strict 0 error + ESLint + Vitest + Terser 生产压缩
    - 全量云函数落实服务端 OpenID 鉴权、字段白名单、内容安全审核与频控
    - 配套 14 份结构化工程文档，覆盖架构、数据库安全规则、AI 模块与排障手册
  improve:
    - 公开仓库为脱敏配置模板，未来如需公开试玩可提供独立测试云环境演示视频
  learned:
    - 写好云函数只是开始，把数据库安全规则、越权边界与 Prompt 注入防护做成可复用共享模块，才能让个人全栈项目具备生产工程气质
boundaries:
  - 公开仓库为脱敏配置模板，AppID 与 CloudBase 环境 ID 均已占位替换，不包含真实云环境密钥。
  - 截图中的昵称、日期、位置与日历均属演示用虚构数据。
  - 完整云端联调需使用者自行创建微信云开发环境并注入环境变量。
---

## 工程亮点

- **清晰分层**：`Pages (20) → Zustand Stores (4) → Services (api.ts / db.ts / cloud.ts) → CloudBase (26 云函数 / 22 集合)`，页面零裸调数据库或云函数。
- **9 个 AI 云函数统一治理**：涵盖书信润色、诗歌生成、备忘提取与健康关怀建议；共享 `common/deepseek.js` 与 `common/rateLimit.js`，落盘三层 Prompt 防护（系统角色隔离 / 任务边界 / 安全审查）。
- **隐私与安全闭环**：所有写接口服务端推导 OpenID（绝不信任前端传入 `userId`），配合字段白名单、创建者校验、微信 `msgSecCheck` 内容安全审核与游客模式体验隔离。
- **可维护设计系统**：全量 CSS Variables design tokens，配合 `TypeScript strict`、`ESLint`、`Vitest` 与完整文档矩阵。
