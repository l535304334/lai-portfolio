# 构建、验证与部署

## 1. 发布管线（顺序固定）

```bash
npm run typecheck
```

```bash
npm run build
```

```bash
npm run og
```

```bash
npm test
```

全绿 → 更新 [RELEASE_NOTES](../RELEASE_NOTES_v4.0.0.md) §4 → release commit →（所有者）打 tag + push。

## 2. 各步说明

### typecheck / build

`vue-tsc --noEmit` strict 全开，0 错误门槛；`npm run build` 内已串 typecheck，产物在 `dist/`。

### npm run og（OG 分享图）

[generate-og-image.mjs](../generate-og-image.mjs) 用 Playwright Chromium 渲染品牌 HTML（纯黑画布 +
网格底纹 + 轨迹线 + Geist 排版）→ 截图写入 `public/og-image.png`（1200×630）。
品牌文案/数字变更后需重跑；产物提交入库（index.html 的 og:image meta 指向线上绝对 URL）。

### npm test（release-gate-v4）

[release-gate-v4.mjs](../release-gate-v4.mjs) 四段：

| 段 | 内容 | 失败即 |
|---|---|---|
| 0 源码扫描 | `src/` 禁词（--glass-\*/--glow-\*/--inset-bevel/aurora/shimmer）零命中 | 设计宪法违宪 |
| 1 构建 | `npm run build` | 编译失败 |
| 2 preview | `vite preview --port 4173 --strictPort` 拉起 | 端口占用/启动超时 |
| 3 断言 | 8 路由 × {375, 1280} 双宽：HTTP 200 / h1 可见 / meta description / 无横向溢出；项目页 TL;DR + ≥4 指标卡；404 页；全路由零控制台错误；⌘K 开合 / NavBar 键位帽 / skip-link / Skills 证据链 ≥6 / 字体 preload ≥2 / og:image meta | 对应回归 |

产物：`test-results/v4/home-1280.png`（暗色截图，gitignored）。退出码非 0 = 门禁失败。

## 3. 部署（Vercel）

- 配置仅 [vercel.json](../vercel.json)：全路径 rewrite → `/index.html`（SPA history 路由）
- 生产部署 = push `master` 后自动构建；**push 只由仓库所有者手动执行**
- 无环境变量、无服务端配置；`public/` 原样上 CDN（fonts / og-image / favicon / robots / sitemap）

## 4. 上线后核对清单

- [ ] 7 条业务路由 + 一条随机 404 均正常
- [ ] Vercel Analytics / PageSpeed 实测：LCP < 2.5s、**CLS < 0.1**（v4 字体 preload 的验证点，见 TECHNICAL_DEBT V-1）
- [ ] 微信/Twitter 等分享卡片抓到 og-image
- [ ] Footer「最后更新 + commit hash」为本次发布值（构建时注入）

## 5. 回滚

Vercel Dashboard → Deployments → 上一个生产部署 → Promote；代码层面 `git revert` 对应 commit（禁 reset --hard）。
