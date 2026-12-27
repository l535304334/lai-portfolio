/**
 * generate-og-image.mjs — Portfolio v5.0 品牌分享图生成器（1200×630）
 * Linear Dark-First 风格 + 2027 届春招定位 + 量化证据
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
    background: #09090b;
    color: #fafafa;
    font-family: 'Geist Sans', -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
    overflow: hidden;
    position: relative;
  }
  .grid {
    position: absolute; inset: 0;
    background-image:
      linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px);
    background-size: 40px 40px;
  }
  .wrap {
    position: relative;
    height: 100%;
    padding: 64px 80px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 8px 16px;
    border-radius: 999px;
    background: rgba(16,185,129,0.12);
    border: 1px solid rgba(16,185,129,0.35);
    color: #10b981;
    font-family: 'Geist Mono', monospace;
    font-size: 18px;
  }
  .dot {
    width: 9px; height: 9px; border-radius: 50%; background: #10b981;
  }
  .logo {
    width: 56px; height: 56px;
    border-radius: 12px;
    background: #fafafa;
    color: #09090b;
    display: flex; align-items: center; justify-content: center;
    font-family: 'Geist Mono', monospace;
    font-size: 30px; font-weight: 600;
    position: relative;
  }
  .logo::after {
    content: '';
    position: absolute;
    right: -4px; bottom: -4px;
    width: 15px; height: 15px;
    border-radius: 50%;
    background: #0ea5e9;
    border: 3px solid #09090b;
  }
  .title {
    font-size: 74px;
    font-weight: 600;
    line-height: 1.12;
    letter-spacing: -0.02em;
  }
  .role {
    margin-top: 14px;
    font-size: 34px;
    font-weight: 600;
    color: #38bdf8;
  }
  .sub {
    margin-top: 20px;
    font-size: 22px;
    color: #a1a1aa;
  }
  .stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
  }
  .stat {
    background: #111113;
    border: 1px solid rgba(255,255,255,0.09);
    border-radius: 12px;
    padding: 20px 22px;
  }
  .stat-val {
    font-family: 'Geist Mono', monospace;
    font-size: 34px;
    font-weight: 600;
    color: #fafafa;
  }
  .stat-lbl {
    margin-top: 6px;
    font-size: 16px;
    color: #a1a1aa;
  }
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-top: 1px solid rgba(255,255,255,0.1);
    padding-top: 22px;
    font-family: 'Geist Mono', monospace;
    font-size: 18px;
    color: #71717a;
  }
  .footer .host { color: #fafafa; }
</style>
</head>
<body>
  <div class="grid"></div>
  <div class="wrap">
    <div class="top">
      <div class="badge"><span class="dot"></span>Open to Work · 2027 届春招</div>
      <div class="logo">L</div>
    </div>
    <div>
      <h1 class="title">赖睿轩</h1>
      <p class="role">Java 后端 · 全栈 · AI 应用落地</p>
      <p class="sub">LinUCB 自适应刷题 · 双端同核离线题库 v1.0 · 江南出行班线 Agent · 开源 Agent Skills</p>
    </div>
    <div class="stats">
      <div class="stat"><div class="stat-val">246</div><div class="stat-lbl">自动化测试</div></div>
      <div class="stat"><div class="stat-val">720k</div><div class="stat-lbl">离线仿真决策</div></div>
      <div class="stat"><div class="stat-val">12/12</div><div class="stat-lbl">原生故障恢复</div></div>
      <div class="stat"><div class="stat-val">2</div><div class="stat-lbl">开源 Agent Skill</div></div>
    </div>
    <div class="footer">
      <span class="host">lai-portfolio-xi.vercel.app</span>
      <span>南昌大学 · 软件工程（2027.06 毕业）</span>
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
