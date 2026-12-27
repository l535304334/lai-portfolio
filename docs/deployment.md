# 构建、验证与部署

> 当前版本：v6.0.0（2026-12-27）。门禁与截图/PDF 证据以 `test-results/v6/report.md` 为准。

## 1. 发布管线（顺序固定）

```bash
npm run typecheck
npm run build
npm test
```

1. `typecheck` 0 错误；
2. `build` 成功（`dist/` 更新）；
3. `npm test` 运行 `release-gate-v6.mjs`：自动串 `typecheck + build`，启动/复用 `127.0.0.1:4173` preview，跑完 9 节断言与截图矩阵，要求 **219+ 断言全绿**。

全绿后：

- 确认 `test-results/v6/report.md` 为最新（`passed` 数、0 failed、截图与 PDF 齐全）；
- 更新 CHANGELOG / README / ARCHITECTURE 中的实测数字；
- 生成 release commit；
- **由仓库所有者确认后**打 tag（建议 `v6.0.0`）并 `git push origin master`（Vercel 随 push 自动部署生产）。

> 沙箱环境如遇 `spawn EPERM`（esbuild/Chromium 子进程），改在完整权限终端执行；这不是代码失败。门禁支持 `--skip-build` 复用已有 dist，但改了 `src/` 后必须重新构建。

## 2. 各步说明

### build

`npm run build` 实际执行 `vue-tsc --noEmit && vite build`。当前产物约：`Home` 50.7 kB（gzip 18.0 kB）、`ProjectDetail` 58.7 kB（gzip 18.7 kB）、入口 `index` 140.4 kB（gzip 52.7 kB），构建约 1.5–2 s。

### npm run og

`generate-og-image.mjs` 用 Playwright Chromium 渲染品牌 HTML → `public/og-image.png`（1200×630）。品牌文案/母题变更后重跑；产物入库。

### npm test（release-gate-v6）

`release-gate-v6.mjs`（约 1700 行）共 9 节：

| 节 | 内容 | 失败即 |
|---|---|---|
| 1 静态 | 运行时依赖严格 3 项、`package.json` 版本 `6.0.0`、4 篇副标题/难点徽章、8 模式/4 行治理/4 节点时间轴、关键文件存在、禁词与 AI 模板风格扫描、禁用词（考研/408）零命中、文档同步 | 架构或内容契约失守 |
| 2 构建 | `npm run build` | 编译/类型失败 |
| 3 路由矩阵 | 9 路由 × `375/768/1280`：HTTP、`h1`、title、meta description、横向溢出、`main` 唯一、空 href、内部黑话、AI 模板口号、控制台/页面错误 | 页面基础质量回归 |
| 4 首页 | Hero 文案/轮换导语、3 CTA、复制邮箱 Toast、演练台 3 场景（锁序死锁与 `SKIP LOCKED`、LinUCB `α` 与 8 章柱状、`MODEL/FALLBACK` 3s 熔断）、Bento 筛选、X-Ray 12 项（`MySQL 8` 命中 2 项、`Redis` 命中 1/3）、`Esc` 退出、CommandBar 4 组 15 动作、回顶阅读进度、SoundToggle 与 `site-sound`、View Transition 降级可用、`?demo=` 深链 | 交互回归 |
| 5 项目详情 | 220→200 rail 在 ≥1080 出现、3 指标与三节目录、手风琴首项展开/全部展开/仅看结论、数据流 650ms 脉冲与上一步/下一步/重播/停止、灯箱 `←/→` 与 `FIG. 0X`、打印全部展开、4 篇标题/副标题 | 案卷阅读回归 |
| 6 简历 | 三态透视（完整 / Java 后端 / 全栈·AI）、`?lens=` 深链、关键词高亮与淡化、打印白底黑字（含深色主题）、A4 PDF | 简历投递回归 |
| 7 开源与关于 | 8 模式状态机逐节点切换（职责/允许/禁区/产物）、治理矩阵 4 行、`git log --graph` 时间轴 4 节点可展开、3 信条、联系入口 | 二级页回归 |
| 8 404 与外壳 | 诊断终端显示真实路径、关键词推荐（`java/bus`→江南、`ai/agent/skill`→开源、`cv/pdf`→简历）、`回到首页` / `打开搜索 (Ctrl K)`、NavBar 当前项指示、主题三态循环、Footer Colophon | 404/外壳回归 |
| 9 响应式与无障碍 | 375 单行导航与无溢出、768 布局、`prefers-reduced-motion` 下数字直接终值且无强制动画、触屏放大角标常显、`?lens=backend` 移动端可见 | 移动端/无障碍回归 |

产物（`test-results/v6/`，gitignored）：

- `report.md`：逐项断言、失败列表、截图清单；
- 截图 10+ 张：`home-light-1280.png`、`home-dark-1280.png`、`home-mobile-375.png`、`home-768.png`、`workbench-deadlock-1280.png`、`workbench-fallback-1280.png`、`project-adaptive-desktop-1280.png`、`project-jiangnan-desktop-1280.png`、`resume-lens-backend-1280.png`、`ai-statemachine-1280.png`、`about-gitlog-1280.png`、`notfound-404-1280.png`；
- `project-print.pdf`、`resume-dark-print.pdf`、`resume-dark-print.png`（深色主题打印验证）。

退出码非 0 = 门禁失败。首轮 586/7 的失败项（文档未同步、`backdrop-filter` 残留、Hero 导语读取时机）与后续 3 处“占位”措辞、返回落点问题均已修复；最终 `npm test` 完整链路为 **683 passed / 0 failed**（以 `test-results/v6/report.md` 为准）。注意：首页画廊使用 `v-reveal`，门禁的滚动推进必须使用 instant 滚动并等待 `.is-visible`，否则全页截图会漏掉整段画廊；运行 `npm test` 时不要在外部同时把输出重定向覆盖 `test-results/v6/gate-command.log`（那是门禁内部构建日志，会被占用导致误报 FAIL）。

## 3. 部署（Vercel）

- 配置仅 [vercel.json](../vercel.json)：全路径 rewrite → `/index.html`（SPA history 路由），并带基础安全响应头。
- 生产部署 = push `master` 后自动构建；**push 只由仓库所有者手动执行**，部署前确认门禁全绿与截图复核。
- 无环境变量、无服务端配置；`public/` 原样上 CDN（fonts / og-image / favicon / robots / sitemap）。

## 4. 上线后核对清单

- [ ] 6 个业务路由（`/`、`/projects/:slug`、`/ai-engineering`、`/resume`、`/about` + 旧路由重定向）与一条随机 404 均正常；
- [ ] 演练台 3 场景在线上可玩，`?demo=lock|linucb|fallback` 直达正确；
- [ ] X-Ray 点 `MySQL 8` 命中 2 项、`Esc` 退出；项目封面转场不闪烁、不支持时瞬时跳转；
- [ ] 简历「面试官视角」三态与深色打印 PDF 无隐形字；
- [ ] Vercel Analytics / PageSpeed 实测：LCP < 2.5s、CLS < 0.1；
- [ ] 微信/Twitter 等分享卡片抓到 og-image；
- [ ] Footer「最后更新 + commit hash」为本次发布值（构建时注入）。

## 5. 回滚

Vercel Dashboard → Deployments → 上一个生产部署 → Promote；代码层面 `git revert` 对应 commit（禁 `reset --hard`）。v6 改造前的安全恢复点为 `v5.1-pre-v6-backup` 标签 / `backup/v5.1-pre-v6` 分支（基于 `883ac89`）。
