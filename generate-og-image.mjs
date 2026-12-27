/**
 * generate-og-image.mjs — Portfolio v5.1 极简浅纸白分享图（1200×630）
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
    background: #fcfcfb;
    color: #171717;
    font-family: 'Geist Sans', -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 88px 96px;
  }
  .name {
    font-size: 64px;
    font-weight: 600;
    letter-spacing: -0.02em;
    margin-bottom: 24px;
  }
  .desc {
    font-size: 32px;
    line-height: 1.5;
    color: #525252;
    max-width: 900px;
  }
  .bottom {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 28px;
    border-top: 1px solid #e6e6e3;
    font-family: 'Geist Mono', monospace;
    font-size: 20px;
    color: #737373;
  }
</style>
</head>
<body>
  <div>
    <h1 class="name">赖睿轩</h1>
    <p class="desc">Java 后端 / 全栈开发 · 2027 届春招。<br/>南昌大学软件工程本科，专注并发一致性、事务设计与系统落地。</p>
  </div>
  <div class="bottom">
    <span>lai-portfolio-xi.vercel.app</span>
    <span>github.com/l535304334</span>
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
