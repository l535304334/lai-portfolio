/**
 * generate-og-image.mjs — Warm Stone × Charcoal Ink × Deep Forest Pine 分享图（1200×630）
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
    background: #f3efe8;
    color: #191815;
    font-family: 'Geist Sans', -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 56px;
  }
  .card {
    width: 100%;
    height: 100%;
    background: #fcfbf8;
    border: 1px solid #c9c0b0;
    border-radius: 12px;
    box-shadow: 0 18px 40px -24px rgba(25, 24, 21, 0.16);
    padding: 68px 76px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .top-row {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 32px;
  }
  .mark {
    width: 44px;
    height: 44px;
    border-radius: 8px;
    background: #191815;
    color: #fcfbf8;
    font-family: 'Geist Mono', monospace;
    font-size: 22px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .badge {
    display: inline-flex;
    padding: 7px 16px;
    border-radius: 6px;
    background: #eae4d9;
    border: 1px solid #c9c0b0;
    color: #494640;
    font-size: 19px;
    font-weight: 600;
  }
  .name {
    font-size: 64px;
    font-weight: 600;
    letter-spacing: -0.025em;
    margin-bottom: 20px;
    color: #191815;
  }
  .desc {
    font-size: 30px;
    line-height: 1.5;
    color: #494640;
    max-width: 900px;
  }
  .accent-dot {
    color: #1e4e3d;
  }
  .bottom {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 28px;
    border-top: 1px solid #ddd6c8;
    font-family: 'Geist Mono', monospace;
    font-size: 20px;
    color: #767168;
  }
  .url {
    color: #1e4e3d;
  }
</style>
</head>
<body>
  <div class="card">
    <div>
      <div class="top-row">
        <span class="mark">L</span>
        <span class="badge">2027 届春招 · Java 后端 / 全栈开发</span>
      </div>
      <h1 class="name">赖睿轩<span class="accent-dot">.</span></h1>
      <p class="desc">南昌大学软件工程本科，专注并发一致性、事务设计与系统落地。</p>
    </div>
    <div class="bottom">
      <span class="url">lai-portfolio-xi.vercel.app</span>
      <span>github.com/l535304334</span>
    </div>
  </div>
</body>
</html>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(html, { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready.then(() => null))
await page.screenshot({ path: OUT })
await browser.close()
console.log(`[og] written: ${OUT}`)
