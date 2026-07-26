/**
 * generate-og-image.mjs — Dossier v4 品牌 OG 图生成器
 *
 * 用 Playwright Chromium 渲染品牌 HTML → 截图 public/og-image.png（1200×630）。
 * 设计语言：纯黑画布 + 网格底纹 + 轨迹线三节点 + Geist 排版 + Amber 记号。
 *
 * 运行：node generate-og-image.mjs
 */
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.resolve(ROOT, 'public/og-image.png')
const FONT_SANS = path.resolve(ROOT, 'public/fonts/geist-sans-600.woff2')
const FONT_MONO = path.resolve(ROOT, 'public/fonts/geist-mono-400.woff2')

const toFileUrl = (p) => 'file:///' + p.replace(/\\/g, '/')

const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  @font-face {
    font-family: 'Geist Sans';
    src: url('${toFileUrl(FONT_SANS)}') format('woff2');
    font-weight: 600;
  }
  @font-face {
    font-family: 'Geist Mono';
    src: url('${toFileUrl(FONT_MONO)}') format('woff2');
    font-weight: 400;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: 1200px;
    height: 630px;
    background: #000;
    color: #fafafa;
    font-family: 'Geist Sans', -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
    overflow: hidden;
    position: relative;
  }
  /* 网格底纹（品牌锚点，透明度对齐站内 --grid-pattern-color dark） */
  .grid {
    position: absolute; inset: 0;
    background-image:
      linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px);
    background-size: 48px 48px;
  }
  .wrap {
    position: relative;
    height: 100%;
    padding: 72px 88px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .eyebrow {
    font-family: 'Geist Mono', monospace;
    font-size: 22px;
    letter-spacing: 0.06em;
    color: rgba(250,250,250,0.55);
  }
  .eyebrow .slash { color: #f59e0b; }
  .title {
    font-size: 76px;
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: -0.01em;
    max-width: 980px;
  }
  .title .mark {
    color: #f59e0b;
    position: relative;
    white-space: nowrap;
  }
  .title .mark::after {
    content: '';
    position: absolute;
    left: 0; right: 0; bottom: 4px;
    height: 8px;
    background: #d97706;
    opacity: 0.35;
    border-radius: 2px;
  }
  .sub {
    margin-top: 26px;
    font-size: 27px;
    font-weight: 400;
    color: rgba(250,250,250,0.65);
    font-family: 'Geist Mono', 'PingFang SC', monospace;
  }
  /* 轨迹线 — 三节点成长弧线 */
  .rail { display: flex; align-items: center; gap: 0; margin-top: 8px; }
  .node {
    width: 14px; height: 14px; border-radius: 50%;
    border: 2px solid rgba(255,255,255,0.25);
    background: #000;
    flex-shrink: 0;
  }
  .node--active { border-color: #f59e0b; background: #f59e0b; }
  .line { height: 1px; width: 150px; background: rgba(255,255,255,0.18); }
  .rail-label {
    font-family: 'Geist Mono', 'PingFang SC', monospace;
    font-size: 19px;
    color: rgba(250,250,250,0.45);
    margin-left: 28px;
    letter-spacing: 0.02em;
  }
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-top: 1px solid rgba(255,255,255,0.14);
    padding-top: 30px;
    font-family: 'Geist Mono', 'PingFang SC', monospace;
    font-size: 21px;
    color: rgba(250,250,250,0.55);
  }
  .footer .name { color: #fafafa; }
  .logo {
    position: absolute;
    top: 64px; right: 88px;
    width: 64px; height: 64px;
    border-radius: 50%;
    background: #fafafa;
    display: flex; align-items: center; justify-content: center;
    font-family: 'Geist Mono', monospace;
    font-size: 34px; font-weight: 500; color: #0a0a0a;
  }
  .logo::after {
    content: '';
    position: absolute;
    right: -2px; bottom: -2px;
    width: 18px; height: 18px;
    border-radius: 50%;
    background: #d97706;
    box-shadow: 0 0 0 4px #000;
  }
</style>
</head>
<body>
  <div class="grid"></div>
  <div class="wrap">
    <div>
      <p class="eyebrow"><span class="slash">//</span> 赖睿轩 · 软件工程学生 · 技术成长档案</p>
    </div>
    <div>
      <h1 class="title">把并发问题变成<br><span class="mark">可验证</span>的工程方案</h1>
      <p class="sub">Spring Boot 分布式调度 · 小程序 AI 工程化 · 单文件刷题系统</p>
    </div>
    <div>
      <div class="rail">
        <span class="node"></span><span class="line"></span>
        <span class="node"></span><span class="line"></span>
        <span class="node node--active"></span>
        <span class="rail-label">单文件 → Serverless → 分布式</span>
      </div>
    </div>
    <div class="footer">
      <span><span class="name">lai-portfolio</span> · v4.0.0 «Dossier»</span>
      <span>218 files · 97 APIs · 100×20 压测零重复分配</span>
    </div>
  </div>
  <div class="logo">L</div>
</body>
</html>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(html, { waitUntil: 'networkidle' })
// 等待字体就绪，避免截图落在 fallback 字体（.then(null) 规避 FontFaceSet 不可序列化）
await page.evaluate(() => document.fonts.ready.then(() => null))
await page.screenshot({ path: OUT })
await browser.close()
console.log(`[og] written: ${OUT}`)
