/**
 * generate-og-image.mjs — 现代高对比度卡片分享图（1200×630）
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
    background: #f4f6fa;
    background-image: radial-gradient(ellipse 90% 420px at 50% -100px, rgba(29, 78, 216, 0.14), transparent 72%);
    color: #0f172a;
    font-family: 'Geist Sans', -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 56px;
  }
  .card {
    position: relative;
    width: 100%;
    height: 100%;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 20px;
    box-shadow: 0 24px 60px -24px rgba(15, 23, 42, 0.18);
    padding: 68px 76px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    overflow: hidden;
  }
  .card::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 6px;
    background: linear-gradient(90deg, #1d4ed8, #3b82f6, #1e40af);
  }
  .badge {
    display: inline-flex;
    align-self: flex-start;
    padding: 8px 18px;
    border-radius: 9999px;
    background: rgba(29, 78, 216, 0.08);
    border: 1px solid rgba(29, 78, 216, 0.24);
    color: #1d4ed8;
    font-size: 20px;
    font-weight: 600;
    margin-bottom: 24px;
  }
  .name {
    font-size: 62px;
    font-weight: 600;
    letter-spacing: -0.025em;
    margin-bottom: 20px;
    color: #0f172a;
  }
  .desc {
    font-size: 30px;
    line-height: 1.5;
    color: #334155;
    max-width: 900px;
  }
  .bottom {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 28px;
    border-top: 1px solid #e2e8f0;
    font-family: 'Geist Mono', monospace;
    font-size: 20px;
    color: #64748b;
  }
</style>
</head>
<body>
  <div class="card">
    <div>
      <div class="badge">2027 届春招 · Java 后端 / 全栈开发</div>
      <h1 class="name">赖睿轩</h1>
      <p class="desc">南昌大学软件工程本科，专注并发一致性、事务设计与系统落地。</p>
    </div>
    <div class="bottom">
      <span>lai-portfolio-xi.vercel.app</span>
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
