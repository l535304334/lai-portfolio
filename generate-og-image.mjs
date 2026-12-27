/**
 * generate-og-image.mjs — v7.0.0 «Atelier Instrument · 精密工程实证台» 分享图（1200×630）
 *
 * 视觉：Warm Stone 纸面 × Charcoal Ink 墨炭仪器面板 × Warm Brass 暖铜仪标
 * × Deep Forest Pine 深松绿信号；零外部资源，字体复用 public/fonts 自托管 woff2。
 * 运行：npm run og（需要 Playwright Chromium 可用）。
 */
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.resolve(ROOT, 'public/og-image.png')
const FONT_SANS = path.resolve(ROOT, 'public/fonts/geist-sans-600.woff2')
const FONT_SANS_MEDIUM = path.resolve(ROOT, 'public/fonts/geist-sans-500.woff2')
const FONT_MONO = path.resolve(ROOT, 'public/fonts/geist-mono-400.woff2')
const FONT_MONO_MEDIUM = path.resolve(ROOT, 'public/fonts/geist-mono-500.woff2')

const toFileUrl = (p) => 'file:///' + p.replace(/\\/g, '/')

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<style>
  @font-face {
    font-family: 'Geist Sans';
    src: url('${toFileUrl(FONT_SANS)}') format('woff2');
    font-weight: 600;
  }
  @font-face {
    font-family: 'Geist Sans';
    src: url('${toFileUrl(FONT_SANS_MEDIUM)}') format('woff2');
    font-weight: 500;
  }
  @font-face {
    font-family: 'Geist Mono';
    src: url('${toFileUrl(FONT_MONO)}') format('woff2');
    font-weight: 400;
  }
  @font-face {
    font-family: 'Geist Mono';
    src: url('${toFileUrl(FONT_MONO_MEDIUM)}') format('woff2');
    font-weight: 500;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: 1200px;
    height: 630px;
    background: #f3efe8;
    color: #191815;
    font-family: 'Geist Sans', -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 40px;
  }
  .card {
    position: relative;
    width: 100%;
    height: 100%;
    background: #fcfbf8;
    border: 1px solid #c9c0b0;
    border-radius: 14px;
    box-shadow: 0 22px 46px -26px rgba(25, 24, 21, 0.22);
    padding: 46px 54px 34px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    overflow: hidden;
  }
  /* 纸面工程坐标点阵：仅铺在卡片左上区域，极淡 */
  .card::before {
    content: '';
    position: absolute;
    left: 0; top: 0;
    width: 560px; height: 360px;
    background-image: radial-gradient(rgba(25, 24, 21, 0.14) 1px, transparent 1px);
    background-size: 14px 14px;
    opacity: 0.55;
    pointer-events: none;
  }
  .top-row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 26px;
  }
  .mark {
    position: relative;
    width: 46px;
    height: 46px;
    border-radius: 9px;
    background: #191815;
    color: #fcfbf8;
    font-family: 'Geist Mono', monospace;
    font-size: 23px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .mark::after {
    content: '';
    position: absolute;
    right: -3px;
    bottom: -3px;
    width: 9px;
    height: 9px;
    border-radius: 2px;
    background: #8a5a18;
    box-shadow: 0 0 0 2px #fcfbf8;
  }
  .badge {
    display: inline-flex;
    padding: 7px 14px;
    border-radius: 6px;
    background: rgba(138, 90, 24, 0.09);
    border: 1px solid rgba(138, 90, 24, 0.28);
    color: #6f4611;
    font-size: 18px;
    font-weight: 600;
    letter-spacing: 0.01em;
  }
  .spec {
    margin-left: auto;
    font-family: 'Geist Mono', monospace;
    font-size: 14px;
    letter-spacing: 0.14em;
    color: #8a5a18;
  }
  .main {
    position: relative;
    display: flex;
    justify-content: space-between;
    align-items: stretch;
    gap: 36px;
    flex: 1;
  }
  .copy {
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding-bottom: 6px;
  }
  .name {
    font-size: 78px;
    font-weight: 600;
    line-height: 1.05;
    letter-spacing: -0.03em;
    color: #191815;
    margin-bottom: 8px;
  }
  .name .dot { color: #8a5a18; }
  .tagline {
    font-family: 'Geist Mono', monospace;
    font-size: 15px;
    letter-spacing: 0.16em;
    color: #8a5a18;
    margin-bottom: 16px;
  }
  .desc {
    font-size: 24px;
    font-weight: 500;
    line-height: 1.55;
    color: #494640;
    max-width: 560px;
  }
  .desc strong { color: #191815; font-weight: 600; }
  /* 右：深炭黑仪器面板 + 四角暖铜定位十字标 */
  .panel {
    position: relative;
    width: 396px;
    background: #191815;
    border-radius: 10px;
    padding: 26px 28px 22px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    color: #f3efe8;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
  }
  .panel::before, .panel::after,
  .corner-tl, .corner-tr {
    position: absolute;
    width: 12px;
    height: 12px;
    content: '';
    border-color: #dfb05c;
    border-style: solid;
    opacity: 0.9;
  }
  .panel::before { left: 10px; top: 10px; border-width: 1px 0 0 1px; }
  .panel::after { right: 10px; top: 10px; border-width: 1px 1px 0 0; }
  .corner-tl { left: 10px; bottom: 10px; border-width: 0 0 1px 1px; }
  .corner-tr { right: 10px; bottom: 10px; border-width: 0 1px 1px 0; }
  .panel-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 14px;
    border-bottom: 1px solid rgba(243, 239, 232, 0.14);
    margin-bottom: 12px;
  }
  .panel-title {
    font-family: 'Geist Mono', monospace;
    font-size: 12px;
    letter-spacing: 0.14em;
    color: #dfb05c;
  }
  .lamp {
    display: inline-block;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #6eb89b;
    margin-right: 7px;
    vertical-align: 1px;
  }
  .lab {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 0;
    border-bottom: 1px dashed rgba(243, 239, 232, 0.12);
  }
  .lab:last-of-type { border-bottom: 0; }
  .lab-id {
    font-family: 'Geist Mono', monospace;
    font-size: 13px;
    color: #dfb05c;
    width: 62px;
  }
  .lab-name {
    font-size: 20px;
    font-weight: 600;
    letter-spacing: 0.01em;
  }
  .lab-meta {
    font-family: 'Geist Mono', monospace;
    font-size: 11px;
    letter-spacing: 0.08em;
    color: #9f988c;
  }
  .panel-foot {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid rgba(243, 239, 232, 0.14);
    font-family: 'Geist Mono', monospace;
    font-size: 10.5px;
    letter-spacing: 0.02em;
    color: #c6c0b5;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    white-space: nowrap;
  }
  .panel-foot .pine { color: #6eb89b; }
  .bottom {
    position: relative;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 18px;
    margin-top: 24px;
    border-top: 1px solid #ddd6c8;
    font-family: 'Geist Mono', monospace;
    font-size: 17px;
    color: #767168;
  }
  .url { color: #1e4e3d; }
  .ver { color: #8a5a18; }
  .bottom-right { display: inline-flex; align-items: center; gap: 18px; }
</style>
</head>
<body>
  <div class="card">
    <div class="top-row">
      <span class="mark">L</span>
      <span class="badge">2027 届春招 · Java 后端 / 全栈 / AI 工程</span>
      <span class="spec">SPEC // v7.0.0</span>
    </div>

    <div class="main">
      <div class="copy">
        <h1 class="name">赖睿轩<span class="dot">.</span></h1>
        <div class="tagline">ATELIER INSTRUMENT · 精密工程实证台</div>
        <p class="desc"><strong>写能扛并发、敢注入故障的 Java 后端。</strong><br />锁序、事务、AI 降级与离线沙箱，每一项都附可核对的源码证据。</p>
      </div>

      <div class="panel">
        <span class="corner-tl"></span>
        <span class="corner-tr"></span>
        <div>
          <div class="panel-head">
            <span class="panel-title"><span class="lamp"></span>LAB 01–04 // LIVE INSTRUMENT</span>
            <span class="panel-title">3 DEPS</span>
          </div>
          <div class="lab">
            <span class="lab-id">LAB 01</span>
            <span class="lab-name">并发锁序</span>
            <span class="lab-meta">LOCK ORDER</span>
          </div>
          <div class="lab">
            <span class="lab-id">LAB 02</span>
            <span class="lab-name">LinUCB 调参</span>
            <span class="lab-meta">μ + α·σ</span>
          </div>
          <div class="lab">
            <span class="lab-id">LAB 03</span>
            <span class="lab-name">AI 3s 熔断</span>
            <span class="lab-meta">FALLBACK</span>
          </div>
          <div class="lab">
            <span class="lab-id">LAB 04</span>
            <span class="lab-name">离线安全沙箱</span>
            <span class="lab-meta">SANDBOX</span>
          </div>
        </div>
        <div class="panel-foot">
          <span>Vue 3 · TS · 0 UI 框架</span>
          <span class="pine">EVIDENCE &gt; ADJECTIVES</span>
        </div>
      </div>
    </div>

    <div class="bottom">
      <span class="url">lai-portfolio-xi.vercel.app</span>
      <span class="bottom-right">
        <span class="ver">v7.0.0</span>
        <span>github.com/l535304334</span>
      </span>
    </div>
  </div>
</body>
</html>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
await page.setContent(html, { waitUntil: 'load' })
await page.evaluate(() => document.fonts.ready.then(() => null))
await page.screenshot({ path: OUT })
await browser.close()
console.log(`[og] written: ${OUT}`)
