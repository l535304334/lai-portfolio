# Portfolio v5.0.0 — 赖睿轩 · 2027 届春招作品集

![version](https://img.shields.io/badge/version-5.0.0-38bdf8) ![vue](https://img.shields.io/badge/Vue-3.5-42b883) ![typescript](https://img.shields.io/badge/TypeScript-strict-3178c6) ![gate](https://img.shields.io/badge/release--gate-Playwright-10b981)

> **定位**：面向 **2027 届春招** 的 Java 后端 / 全栈 / AI 应用落地求职作品集。
>
> **线上地址**：https://lai-portfolio-xi.vercel.app（push 到 `master` 后由 Vercel 自动部署）

## 核心升级（v4 → v5）

- **求职导向重定位**：全面移除考研 / 408 相关表述，聚焦「Java 后端 / 全栈工程 + AI 应用落地」。
- **Linear Dark-First + Bento 网格**：默认高对比深色 `#09090b`，电光青蓝主强调色 + 翡翠绿求职状态徽章，支持无缝切换浅色模式；保留自托管 Geist 字体与 `font-display: optional` 零 CLS 策略。
- **项目全面同步至 GitHub 最新进展**：
  1. [自适应刷题系统（LinUCB）](https://github.com/l535304334/adaptive-quiz-system) — Spring Boot 3.5 + Java 17 原生 LinUCB + Python 720k 离线仿真 + 跨语言数值误差 `≤ 1e-10`（含 3 张实验图）
  2. [通用离线刷题系统 v1.0](https://github.com/l535304334/interactive-quiz-system) — 双端逐字节同核离线核心 + WebView2/CNG + Android 零权限/KeyStore + 六格式安全解析 + `12/12` 故障恢复
  3. [江南出行智慧服务平台](https://github.com/l535304334/jiangnan-travel) — 三端全栈 + `SKIP LOCKED` 并发调度 + 城际班线库存锁预订 + DeepSeek 受限工具调用班线 Agent（自动降级）
  4. [两地 Love 微信小程序](https://github.com/l535304334/Love) — Taro 4 + React 18 + CloudBase（20 页 / 26 云函数 / 22 集合）+ 服务端 OpenID 鉴权与三层 Prompt 防护
- **新增「AI 与开源」独立专区**：收录 `academic-report-workflow-skill`（v1.0.0）与 `literary-corpus-review-skill`（v2.0.0），突出可复现评估与诚实边界。
- **精简导航与 2027 春招简历**：收口为 5 个核心页（首页 / 项目 / AI 与开源 / 简历 / 关于）；简历页支持一键打印导出标准 A4 PDF，并保留 `⌘K / Ctrl+K` 全局命令栏。

## 常用命令

```bash
npm install        # 安装依赖（仅 3 个运行时依赖：vue / vue-router / lucide-vue-next）
npm run dev        # 本地开发（支持 Markdown SSOT 热更新）
npm run typecheck  # TypeScript 严格类型检查
npm run build      # 类型检查 + 生产构建
npm run preview    # 本地预览 dist/
npm run og         # 生成 public/og-image.png（1200×630）
npm test           # 运行 release-gate-v5.mjs 发布门禁（Playwright）
```

## 文档索引

- [HANDOFF.md](HANDOFF.md) — 接手快照
- [ARCHITECTURE.md](ARCHITECTURE.md) — 构建时 Markdown SSOT 架构说明
- [AI_RULES.md](AI_RULES.md) — 协作规则与技术边界
- [CHANGELOG.md](CHANGELOG.md) — 版本演进记录
