#!/usr/bin/env node
/**
 * Portfolio v8.0.0「Tactile Blueprint」发布门禁
 *
 * 覆盖 docs/V8_OPTIMIZATION_PLAN.md §2（I1–I8）、§3（逐页文案）、§6（DoD）与 §5 风险约束：
 *   1. 静态约束与文档同步（依赖 / 禁词 / 风格 / 旧文案 / 运行时 shiki 隔离 / 内容字数口径）
 *   2. 构建（typecheck → build → 入口包 gzip ≤ 60KB、无 shiki/markdown-it 运行时）
 *   3. 30s 速审模式（默认关 / 开关 / B 键 / 输入框豁免 / ?mode=brief / 跨路由 / 清理 / 各页表现）
 *   4. 首页（h1 / 4 触发键 / 首屏一镜 / 4 Lab 演练 / X-Ray 44px / 画廊 4 卡 / 速审雷达表 / 375 2×2）
 *   5. 案卷 ×4（裁决卡 / 4 视窗 / 通览 / 深链 / 蓝图高亮 / 架构故障注入 / 打印 / 灯箱）
 *   6. 简历（后端 21 高亮 / bullet ≤42 粗体前置 / 30s 骨架 / 打印 / 375）
 *   7. 开源页（3 主模块 / 攻击→状态机 04/06/07 / AUDIT 折叠 / 治理 ≤28 / 语料 Diff / ≤2700 字）
 *   8. 关于（4 胶囊 / Diff ≤24·≤28 / 默认 1 条 / 联系卡 3 入口 / 60 字自荐 / 字数减负）
 *   9. 404（终端 tldr/hire/brief / chips / 无重复提示）
 *  10. 壳层微文案（title/meta / Nav / 视角 / 音效主题 / BackToTop / Footer / CommandBar / skip link）
 *  11. 响应式溢出矩阵（375/768/1280/1440 × 9 路由）
 *  12. 无障碍与降级（WCAG AA 对比抽样 / reduced-motion）
 *  13. 截图矩阵与像素空白带校验
 *
 * 绝不修改 release-gate-v6.mjs / release-gate-v7.mjs。
 * 用法：node release-gate-v8.mjs [--skip-build] [--only=static,build,brief,home,detail,resume,ai,about,notfound,shell,responsive,a11y,screenshots]
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn, spawnSync } from 'node:child_process'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright'
import matter from 'gray-matter'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = __dirname
const BASE = process.env.GATE_BASE_URL || 'http://127.0.0.1:4173'
const SHOT_DIR = process.env.GATE_OUT_DIR || path.join(ROOT, 'test-results', 'v8')
const REPORT_PATH = path.join(SHOT_DIR, 'report.md')
const LOG_FILE = path.join(SHOT_DIR, 'gate-command.log')
const SKIP_BUILD = process.argv.includes('--skip-build')
const ONLY_ARG = process.argv.find((a) => a.startsWith('--only=')) || ''
const ONLY_SECTIONS = ONLY_ARG ? ONLY_ARG.slice('--only='.length).split(',').map((s) => s.trim()).filter(Boolean) : []
const shouldRun = (id) => ONLY_SECTIONS.length === 0 || ONLY_SECTIONS.includes(id)
const TOL = 1.5

const SECTION_ORDER = ['static', 'build', 'brief', 'home', 'detail', 'resume', 'ai', 'about', 'notfound', 'shell', 'responsive', 'a11y', 'screenshots']
const SECTION_TITLES = {
  static: '静态约束与文档同步',
  build: '类型检查、构建与入口包',
  brief: '30s 速审模式（EXPRESS BRIEF）',
  home: '首页：首屏一镜、4 Lab、X-Ray、画廊与移动端',
  detail: '项目案卷 ×4：裁决卡、4 视窗、深链、打印与灯箱',
  resume: '在线简历：Bold-First、视角高亮、30s 骨架与打印',
  ai: '开源与 AI 护栏：状态机联动、AUDIT、治理矩阵与字数',
  about: '关于：单行 Diff 时间轴、联系卡与 60 字自荐',
  notfound: '404：终端 tldr / hire / brief 与去重',
  shell: '壳层与微文案：title/meta、Nav、CommandBar、Footer、skip link',
  responsive: '响应式溢出矩阵（375/768/1280/1440 × 9 路由）',
  a11y: '无障碍对比与 reduced-motion 降级',
  screenshots: '截图矩阵与空白带校验',
}

/* ========================================================================== */
/* 0. 计数、断言、日志与通用工具                                              */
/* ========================================================================== */
const startedAt = new Date()
let passed = 0
let failed = 0
let blockedCount = 0
let notRunCount = 0
const failures = []
const blockedItems = []
const notRunItems = []
const screenshots = []
const metrics = {}
const completedSections = []
let currentSection = 'init'
let sectionStartedAt = 0
const sectionStats = new Map()
let previewProc = null
let startedServer = false

function secStat(id) {
  if (!sectionStats.has(id)) sectionStats.set(id, { pass: 0, fail: 0, blocked: 0, notRun: 0, ms: 0 })
  return sectionStats.get(id)
}
function section(id, title) {
  currentSection = id
  sectionStartedAt = Date.now()
  console.log('[gate-v8] [' + id + '] ' + title)
}
function endSection(id) {
  secStat(id).ms = Date.now() - sectionStartedAt
  if (SECTION_ORDER.includes(id) && !completedSections.includes(id)) completedSections.push(id)
}
function assert(cond, label) {
  if (cond) {
    passed += 1
    secStat(currentSection).pass += 1
    return true
  }
  failed += 1
  secStat(currentSection).fail += 1
  failures.push({ section: currentSection, label })
  console.log('  FAIL ' + label)
  return false
}
function blocked(label, detail) {
  blockedCount += 1
  secStat(currentSection).blocked += 1
  blockedItems.push({ section: currentSection, label, detail: detail || '' })
  console.log('  BLOCKED ' + label + (detail ? ' — ' + detail : ''))
}
function notRun(label, reason) {
  notRunCount += 1
  secStat(currentSection).notRun += 1
  notRunItems.push({ section: currentSection, label, reason: reason || '' })
  console.log('  NOT_RUN ' + label + (reason ? ' — ' + reason : ''))
}

const norm = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim()
const compact = (s) => String(s == null ? '' : s).replace(/\s+/g, '').replace(/\*\*/g, '')
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const readSrc = (rel) => readFileSync(path.join(ROOT, rel), 'utf8')
const fileSize = (rel) => { try { return statSync(path.join(ROOT, rel)).size } catch { return -1 } }
const escapeRe = (s) => String(s).replace(/[.*+?^$\{\}()|[\]\\]/g, '\\$&')

function walkFiles(dir, exts) {
  const out = []
  if (!existsSync(dir)) return out
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkFiles(full, exts))
    else if (!exts || exts.some((e) => entry.name.endsWith(e))) out.push(full)
  }
  return out
}
const relPath = (full) => path.relative(ROOT, full).split(path.sep).join('/')

function runCmd(cmd, timeout = 300000) {
  const res = spawnSync(cmd + ' > "' + LOG_FILE + '" 2>&1', { cwd: ROOT, shell: true, stdio: 'ignore', timeout, windowsHide: true })
  let out = ''
  try { out = readFileSync(LOG_FILE, 'utf8') } catch {}
  return { ok: !res.error && res.status === 0, status: res.status, out, error: res.error }
}
function oneLine(out) { return norm(String(out || '').split('\n').slice(-16).join(' ')) }
function errorLine(out) {
  const lines = String(out || '').split('\n').map((s) => s.trim()).filter(Boolean)
  const hit = lines.find((l) => /error|Error|失败|ERR!|TS\d{4}/.test(l))
  return hit || lines[lines.length - 1] || ''
}
function isEnvBlocked(out) { return /EACCES|EPERM|Access is denied|sandbox denied|sandbox: file access denied|spawn .* (EACCES|EPERM)/i.test(String(out || '')) }

async function serverUp() {
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 1500)
    const res = await fetch(BASE, { signal: ctrl.signal })
    clearTimeout(t)
    return res.ok
  } catch { return false }
}
async function ensureServer() {
  if (await serverUp()) {
    console.log('[gate-v8] 复用已运行预览服务 ' + BASE)
    return true
  }
  console.log('[gate-v8] 启动预览服务 npm run preview → ' + BASE)
  previewProc = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], { cwd: ROOT, shell: true, stdio: 'ignore', windowsHide: true })
  startedServer = true
  for (let i = 0; i < 80; i++) {
    await sleep(300)
    if (await serverUp()) return true
  }
  return false
}
function stopServer() {
  if (startedServer && previewProc && previewProc.pid) {
    try { spawnSync('taskkill', ['/pid', String(previewProc.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }) } catch {}
  }
  previewProc = null
  startedServer = false
}

function watchErrors(page, bucket) {
  page.on('pageerror', (e) => bucket.push('pageerror: ' + norm(e && e.message ? e.message : String(e))))
  page.on('console', (m) => { if (m.type() === 'error') bucket.push('console.error: ' + norm(m.text())) })
}
async function waitFn(page, fn, arg, timeout = 6000) {
  try {
    await page.waitForFunction(fn, arg, { timeout })
    return true
  } catch { return false }
}
async function settle(page, opts = {}) {
  const top = opts.top !== false
  await page.evaluate(async () => {
    await new Promise((resolve) => {
      let y = 0
      const step = Math.max(300, Math.floor(window.innerHeight * 0.78))
      const timer = setInterval(() => {
        window.scrollBy(0, step)
        y += step
        if (y >= document.documentElement.scrollHeight) {
          clearInterval(timer)
          resolve()
        }
      }, 85)
      setTimeout(() => { clearInterval(timer); resolve() }, 2600)
    })
  })
  await page.waitForTimeout(240)
  await page.evaluate(async () => {
    const imgs = Array.from(document.images).filter((img) => !img.complete)
    await Promise.all(imgs.map((img) => new Promise((resolve) => {
      img.addEventListener('load', resolve, { once: true })
      img.addEventListener('error', resolve, { once: true })
      setTimeout(resolve, 1500)
    })))
  })
  if (top) await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(560)
}
async function shot(page, name, opts = {}) {
  const file = path.join(SHOT_DIR, name)
  await page.screenshot(Object.assign({ path: file, fullPage: true, animations: 'disabled' }, opts))
  if (!screenshots.includes(name)) screenshots.push(name)
  return file
}
async function openPage(context, route, waitMs = 900) {
  const page = await context.newPage()
  await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 30000 })
  await page.waitForSelector('h1', { timeout: 8000 }).catch(() => {})
  await page.waitForTimeout(waitMs)
  return page
}
async function textOf(page, sel) { return page.evaluate((s) => { const el = document.querySelector(s); return el ? el.innerText : '' }, sel) }
async function htmlOf(page, sel) { return page.evaluate((s) => { const el = document.querySelector(s); return el ? el.innerHTML : '' }, sel) }
async function attrOf(page, sel, name) { return page.evaluate((p) => { const el = document.querySelector(p[0]); return el ? el.getAttribute(p[1]) : null }, [sel, name]) }
async function visibleCount(page, sel) {
  return page.evaluate((s) => Array.from(document.querySelectorAll(s)).filter((el) => {
    const cs = getComputedStyle(el)
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  }).length, sel)
}
async function overflowX(page) {
  return page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, bodySw: document.body.scrollWidth }))
}
async function buttonStyleInfo(page, sel) {
  return page.evaluate((s) => {
    const el = document.querySelector(s)
    if (!el) return null
    const cs = getComputedStyle(el)
    return { color: cs.color, bg: cs.backgroundColor, op: cs.opacity, display: cs.display, fs: cs.fontSize, fw: cs.fontWeight }
  }, sel)
}
function parseRgb(str) {
  const m = String(str || '').match(/rgba?\(([^)]+)\)/)
  if (!m) return null
  const p = m[1].split(',').map((s) => parseFloat(s))
  return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }
}
function relLum(c) {
  const f = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4) }
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b)
}
function contrastRatio(a, b) {
  const l1 = relLum(a)
  const l2 = relLum(b)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

/* ---- 内容常量（与 docs/V8_OPTIMIZATION_PLAN.md §3 及 md 对齐） ---- */
const PROJECT_SLUGS = ['jiangnan-travel', 'adaptive-quiz-system', 'love-letter', 'interactive-quiz-system']
const PROJECT_META = {
  'jiangnan-travel': {
    caseCode: 'CASE 01', demo: 'lock', title: '江南出行智慧服务平台',
    subtitle: '并发抢单零死锁，三端隔离防超卖，AI 3s 熔断。',
    conclusion: '并发派单零死锁，班线防超卖，AI 3s 熔断。',
    numbers: ['3端同仓', '3s降级', '4字段'],
    highlightSum: 4,
  },
  'adaptive-quiz-system': {
    caseCode: 'CASE 02', demo: 'linucb', title: '自适应刷题系统',
    subtitle: '单事务提交 7 维 LinUCB，72 万次仿真纠偏。',
    conclusion: '单事务跑 7 维 LinUCB，72 万次仿真纠偏。',
    numbers: ['72万次', '7.1%→8.9%', '240+单测'],
    highlightSum: 4,
  },
  'love-letter': {
    caseCode: 'CASE 03', demo: 'fallback', title: '两地 Love 微信小程序',
    subtitle: '20 页 26 云函数，一套护栏管 9 个 AI 接口。',
    conclusion: '20 页 26 云函数，一套护栏管 9 个 AI 接口。',
    numbers: ['20页面', '26云函数', '9AI接口'],
    highlightSum: 4,
  },
  'interactive-quiz-system': {
    caseCode: 'CASE 04', demo: 'sandbox', title: '通用离线刷题系统',
    subtitle: '双端同核零外网，4 层沙箱拦 6 类不可信导入。',
    conclusion: '双端同核零外网，4 层沙箱拦 6 类导入。',
    numbers: ['5,909题', '0外链', '~0.2s冷启'],
    highlightSum: 4,
  },
}
const ROUTES = ['/', '/projects/jiangnan-travel', '/projects/adaptive-quiz-system', '/projects/love-letter', '/projects/interactive-quiz-system', '/ai-engineering', '/resume', '/about', '/not-found']
const OLD_ROUTE_404 = '/this-route-does-not-exist'
const REQUIRED_SCREENSHOTS = [
  'home-light-1280.png', 'home-dark-1280.png', 'home-brief-1280.png', 'xray-expanded-1280.png',
  'home-768.png', 'home-mobile-375.png',
  'detail-jiangnan-1280.png', 'detail-jiangnan-brief-1280.png', 'detail-overview-1280.png', 'detail-arch-fault-1280.png', 'detail-lightbox-1280.png',
  'resume-light-1280.png', 'resume-backend-1280.png', 'resume-brief-1280.png', 'resume-dark-1280.png', 'resume-mobile-375.png',
  'ai-1280.png', 'ai-audit-open-1280.png', 'ai-attack-1280.png', 'ai-mobile-375.png',
  'about-1280.png', 'about-expanded-1280.png', 'about-mobile-375.png',
  'notfound-1280.png', 'notfound-tldr-1280.png', 'notfound-brief-1280.png', 'notfound-mobile-375.png',
  'shell-responsive-768.png', 'a11y-reduced-motion-1280.png',
]
const REQUIRED_PDFS = ['project-jiangnan-print.pdf', 'resume-dark-print.pdf']


/* ========================================================================== */
/* 1. 静态约束与文档同步                                                      */
/* ========================================================================== */
const EXPECT_TITLE = '赖睿轩 · 2027 春招 · Java 后端 / 全栈 / AI'
const EXPECT_DESC = '赖睿轩（南昌大学 2027 届）。并发锁序、单事务一致性、3s AI 熔断与离线沙箱——30 秒速览，源码可验。'
const OLD_TITLE = '可验证的 Java 后端与全栈工程台'
const REQUIRED_DEPENDENCIES = ['lucide-vue-next', 'vue', 'vue-router']
const ALLOWED_DEV_DEPENDENCIES = ['@types/markdown-it', '@types/node', '@vitejs/plugin-vue', 'gray-matter', 'markdown-it', 'playwright', 'shiki', 'typescript', 'vite', 'vue-tsc']

function parseMetaTags(html) {
  const map = {}
  const re = /<meta\b[^>]*>/gi
  let m
  while ((m = re.exec(html))) {
    const tag = m[0]
    const key = (tag.match(/(?:name|property)\s*=\s*["']([^"']+)["']/i) || [])[1]
    const content = (tag.match(/content\s*=\s*["']([^"']*)["']/i) || [])[1]
    if (key) map[key.toLowerCase()] = content == null ? '' : content
  }
  return map
}

function staticCheck() {
  section('static', '静态约束与文档同步')

  /* ---- 1.1 package.json / package-lock.json / scripts ---- */
  let pkg = {}
  try { pkg = JSON.parse(readSrc('package.json')) } catch (e) { assert(false, 'package.json 可解析（' + e.message + '）') }
  assert(pkg.version === '8.0.0', 'package.json version = 8.0.0（实际: ' + pkg.version + '）')
  const depNames = Object.keys(pkg.dependencies || {}).sort()
  assert(JSON.stringify(depNames) === JSON.stringify(REQUIRED_DEPENDENCIES), '运行时依赖恰为 lucide-vue-next / vue / vue-router（实际: ' + depNames.join(', ') + '）')
  const devNames = Object.keys(pkg.devDependencies || {})
  const extraDev = devNames.filter((n) => !ALLOWED_DEV_DEPENDENCIES.includes(n))
  assert(extraDev.length === 0, 'devDependencies 无新增 UI/CSS/状态/动画库（实际新增: ' + (extraDev.join(', ') || '无') + '）')
  const scripts = pkg.scripts || {}
  assert(scripts.test === 'node release-gate-v8.mjs', 'scripts.test = node release-gate-v8.mjs（实际: ' + scripts.test + '）')
  assert(scripts.gate === 'node release-gate-v8.mjs', 'scripts.gate = node release-gate-v8.mjs（实际: ' + scripts.gate + '）')
  assert(/vue-tsc --noEmit/.test(scripts.build || '') && /vite build/.test(scripts.build || ''), 'scripts.build 保留 vue-tsc --noEmit && vite build（实际: ' + scripts.build + '）')
  assert(scripts.typecheck === 'vue-tsc --noEmit', 'scripts.typecheck = vue-tsc --noEmit（实际: ' + scripts.typecheck + '）')
  assert(scripts.og === 'node generate-og-image.mjs', 'scripts.og = node generate-og-image.mjs（实际: ' + scripts.og + '）')
  let lock = {}
  try { lock = JSON.parse(readSrc('package-lock.json')) } catch (e) { assert(false, 'package-lock.json 可解析（' + e.message + '）') }
  assert(lock.version === '8.0.0', 'package-lock.json 顶部 version = 8.0.0（实际: ' + lock.version + '）')
  const lockRoot = (lock.packages && lock.packages['']) || {}
  assert(lockRoot.version === '8.0.0', 'package-lock.json packages[""].version = 8.0.0（实际: ' + lockRoot.version + '）')
  const lockDeps = Object.keys(lockRoot.dependencies || {}).sort()
  assert(JSON.stringify(lockDeps) === JSON.stringify(REQUIRED_DEPENDENCIES), 'package-lock.json 根依赖未新增（实际: ' + lockDeps.join(', ') + '）')

  /* ---- 1.2 index.html：title / meta / OG / twitter / 无误导标题 ---- */
  const indexHtml = readSrc('index.html')
  const metas = parseMetaTags(indexHtml)
  const htmlTitle = (indexHtml.match(/<title>([^<]*)<\/title>/) || [])[1] || ''
  assert(norm(htmlTitle) === EXPECT_TITLE, 'index.html <title> 为 v8 标题（期望: ' + EXPECT_TITLE + '；实际: ' + norm(htmlTitle) + '）')
  assert(norm(metas['description'] || '') === EXPECT_DESC, 'index.html meta description 为 v8 定位（期望: ' + EXPECT_DESC + '；实际: ' + norm(metas['description'] || '').slice(0, 80) + '）')
  assert(norm(metas['og:title'] || '') === EXPECT_TITLE, 'og:title 与 v8 标题一致（实际: ' + norm(metas['og:title'] || '') + '）')
  assert(norm(metas['og:description'] || '') === EXPECT_DESC, 'og:description 与 v8 描述一致（实际: ' + norm(metas['og:description'] || '').slice(0, 80) + '）')
  assert(norm(metas['twitter:title'] || '') === EXPECT_TITLE, 'twitter:title 与 v8 标题一致（实际: ' + norm(metas['twitter:title'] || '') + '）')
  assert(norm(metas['twitter:description'] || '') === EXPECT_DESC, 'twitter:description 与 v8 描述一致（实际: ' + norm(metas['twitter:description'] || '').slice(0, 80) + '）')
  assert(/og-image\.png$/.test(metas['og:image'] || ''), 'og:image 指向 /og-image.png（实际: ' + (metas['og:image'] || '') + '）')
  assert(/og-image\.png$/.test(metas['twitter:image'] || ''), 'twitter:image 指向 /og-image.png（实际: ' + (metas['twitter:image'] || '') + '）')
  assert(!indexHtml.includes(OLD_TITLE), 'index.html 不再含 v7 旧标题「' + OLD_TITLE + '」')

  /* ---- 1.3 CDN / 外链资源扫描（src + index.html） ---- */
  const srcFiles = walkFiles(path.resolve(ROOT, 'src'), ['.ts', '.vue', '.css', '.md', '.json'])
  const scanFiles = srcFiles.concat([path.resolve(ROOT, 'index.html')])
  const cdnHits = []
  for (const file of scanFiles) {
    const text = readFileSync(file, 'utf8')
    const rel = relPath(file)
    if (/cdn\.|unpkg\.com|jsdelivr|cdnjs\.|fonts\.googleapis|fonts\.gstatic/i.test(text)) cdnHits.push(rel + ':CDN 域名')
    if (/<script[^>]+src\s*=\s*["']https?:/i.test(text)) cdnHits.push(rel + ':外链 script')
    const linkRe = /<link\b[^>]*>/gi
    let lm
    while ((lm = linkRe.exec(text))) {
      const tag = lm[0]
      if (/href\s*=\s*["']https?:/i.test(tag) && !/rel\s*=\s*["'](canonical|alternate)["']/i.test(tag)) cdnHits.push(rel + ':外链 link')
    }
    if (/@import\s+(url\()?["']?https?:/i.test(text)) cdnHits.push(rel + ':外链 @import')
    if (/url\(\s*["']?https?:\/\//i.test(text)) cdnHits.push(rel + ':外链 url()')
  }
  assert(cdnHits.length === 0, '无 CDN / 外链样式或脚本依赖（发现: ' + (cdnHits.slice(0, 6).join(' | ') || '无') + '）')

  /* ---- 1.4 禁词全文扫描（源码 + 页面 + 产品文档，规则文档除外） ---- */
  const bannedWords = ['考研', '复试导师', '赋能', '极致', '打造', '颠覆', '闭环生态', '深度融合']
  const wordTargetMap = new Map()
  for (const file of scanFiles) wordTargetMap.set(relPath(file), readFileSync(file, 'utf8'))
  for (const rel of ['README.md', 'HANDOFF.md', 'ARCHITECTURE.md', 'docs/design-system.md']) {
    if (existsSync(path.resolve(ROOT, rel))) wordTargetMap.set(rel, readSrc(rel))
  }
  const changelogAll = readSrc('CHANGELOG.md')
  const changelogV8 = changelogAll.split(/^## \[7\.0\.0\]/m)[0]
  wordTargetMap.set('CHANGELOG.md#v8', changelogV8)
  const wordHits = []
  for (const [rel, text] of wordTargetMap) {
    for (const w of bannedWords) {
      if (text.includes(w)) wordHits.push(rel + ':' + w)
    }
    if (/(^|[^\d])408([^\d]|$)/.test(text)) wordHits.push(rel + ':408')
    if (/复试/.test(text)) wordHits.push(rel + ':复试')
  }
  assert(wordHits.length === 0, '源码/页面/产品文档零禁词（考研/408/复试/赋能/极致/打造/颠覆/闭环生态/深度融合；发现: ' + (wordHits.slice(0, 8).join(' | ') || '无') + '）')

  /* ---- 1.5 风格红线扫描（蓝紫渐变 / 玻璃拟态 / 粒子 canvas / 霓虹光晕 / orb） ---- */
  const bannedStyleTokens = ['#6366f1', '#8b5cf6', '#a855f7', '#7c3aed', '#3b82f6', '#2563eb', '#4f46e5', '#38bdf8', '#10b981', 'backdrop-filter', 'particle', 'aurora', 'glassmorphism', '霓虹', '悬浮光球', '玻璃拟态', '蓝紫', '毛玻璃', '粒子背景']
  const styleFiles = srcFiles.filter((f) => /\.(ts|vue|css|md)$/.test(f)).concat([path.resolve(ROOT, 'index.html')])
  const styleHits = []
  for (const file of styleFiles) {
    const text = readFileSync(file, 'utf8')
    const rel = relPath(file)
    for (const token of bannedStyleTokens) {
      if (text.includes(token)) styleHits.push(rel + ':' + token)
    }
    if (/\bneon\b/i.test(text)) styleHits.push(rel + ':neon')
    if (/\borb\b/i.test(text)) styleHits.push(rel + ':orb')
    if (/<canvas\b/i.test(text) || /getContext\(\s*['"]2d['"]\s*\)/.test(text)) styleHits.push(rel + ':canvas')
  }
  assert(styleHits.length === 0, '源码无蓝紫渐变/玻璃拟态/粒子 canvas/霓虹光晕/orb 残留（发现: ' + (styleHits.slice(0, 8).join(' | ') || '无') + '）')

  /* ---- 1.6 旧文案 / 旧结构残留扫描（src + index.html） ---- */
  const oldCopyTokens = [
    ['可验证的 Java 后端与全栈工程台', 'v7 旧标题'],
    ['悬停暂停', '轮播说明书'],
    ['点击这里查看', '说明书式废话'],
    ['先选策略，再点', 'Lab 说明书式废话'],
    ['↑ ↓ Home End 移动', '键盘说明书'],
    ['复制 100 字自荐语', 'v7 自荐语按钮'],
    ['bento-card__points', 'v7 卡片要点列表'],
    ['点击句子或刻度', '轮播说明书'],
    ['直达演练', 'v7 卡片演练文案'],
  ]
  const oldCopyHits = []
  for (const file of scanFiles) {
    const text = readFileSync(file, 'utf8')
    const rel = relPath(file)
    for (const pair of oldCopyTokens) {
      if (text.includes(pair[0])) oldCopyHits.push(rel + ':' + pair[1])
    }
  }
  assert(oldCopyHits.length === 0, '无旧文案/旧结构残留（发现: ' + (oldCopyHits.slice(0, 8).join(' | ') || '无') + '）')

  /* ---- 1.7 运行时隔离：shiki / markdown-it / 构建时 content 管线不得进入运行时页面 ---- */
  const buildOnlyFiles = ['src/utils/code-blueprint.ts', 'src/utils/markdown.ts', 'src/utils/content.ts']
  const runtimeDirs = ['src/pages', 'src/components', 'src/composables', 'src/router', 'src/data']
  const runtimeFiles = runtimeDirs.flatMap((d) => walkFiles(path.resolve(ROOT, d), ['.ts', '.vue'])).concat([path.resolve(ROOT, 'src/App.vue'), path.resolve(ROOT, 'src/main.ts')])
  const runtimeBad = []
  for (const file of runtimeFiles) {
    if (!existsSync(file)) continue
    const text = readFileSync(file, 'utf8')
    const rel = relPath(file)
    if (/(?:from|import)\s*\(?\s*['"](?:shiki|markdown-it)['"]/.test(text)) runtimeBad.push(rel + ':shiki/markdown-it')
    if (/['"][^'"]*utils\/(?:content|markdown|code-blueprint)['"]/.test(text)) runtimeBad.push(rel + ':构建时管线')
  }
  assert(runtimeBad.length === 0, '运行时页面/组件/路由不引入 shiki / markdown-it / 构建时 content 管线（发现: ' + (runtimeBad.slice(0, 6).join(' | ') || '无') + '）')
  assert(existsSync(path.resolve(ROOT, 'vite.config.ts')) && readSrc('vite.config.ts').includes('contentPlugin'), 'content 管线仅经 vite.config.ts 的 contentPlugin 在构建时执行')
  for (const rel of buildOnlyFiles) {
    assert(existsSync(path.resolve(ROOT, rel)), '构建时渲染模块存在: ' + rel)
  }

  /* ---- 1.8 内容 md 合约：subtitle / constraints / 难点字数 / tldr / highlightLines ---- */
  const mdInfo = {}
  for (const slug of PROJECT_SLUGS) {
    const file = path.resolve(ROOT, 'src/content/projects', slug + '.md')
    if (!existsSync(file)) { assert(false, '项目 md 存在: ' + slug + '.md'); continue }
    const parsed = matter(readFileSync(file, 'utf8'))
    const fm = parsed.data
    const body = parsed.content
    mdInfo[slug] = { fm, body }
    const meta = PROJECT_META[slug]
    assert(norm(fm.subtitle) === meta.subtitle, '[' + slug + '] subtitle 与 §3C 原句一致（实际: ' + norm(fm.subtitle) + '）')
    assert(compact(fm.subtitle).length <= 26, '[' + slug + '] subtitle 去空白 ≤26 字（实际: ' + compact(fm.subtitle).length + '）')
    const constraints = Array.isArray(fm.constraints) ? fm.constraints : []
    assert(constraints.length === 3, '[' + slug + '] 裁决卡 3 条 constraints（实际: ' + constraints.length + '）')
    constraints.forEach((c, i) => {
      assert(compact(c.text || '').length <= 20, '[' + slug + '] constraint #' + (i + 1) + ' ≤20 字（实际: ' + compact(c.text || '').length + '：「' + c.text + '」）')
    })

    // 难点：每个 `## 难点X：标题` 是一个二级节，逐条提取 问题/方案/结果
    const sections = body.split(/^## /m).slice(1)
    const blocks = sections.filter((s) => s.startsWith('难点'))
    const expectedCounts = { 'jiangnan-travel': 3, 'adaptive-quiz-system': 3, 'love-letter': 2, 'interactive-quiz-system': 3 }
    assert(blocks.length === expectedCounts[slug], '[' + slug + '] 难点数 = ' + expectedCounts[slug] + '（实际: ' + blocks.length + '）')
    assert(sections.some((s) => s.startsWith('边界与下一步')), '[' + slug + '] 含「边界与下一步」通览末节')
    let partCount = 0
    for (const block of blocks) {
      const title = norm(block.split('\n')[0])
      for (const label of ['问题', '方案', '结果']) {
        const re = new RegExp('^-\\s*\\*\\*' + label + '\\*\\*[：:]\\s*(.+)$', 'm')
        const m = block.match(re)
        if (!m) { assert(false, '[' + slug + ']「' + title + '」缺 ' + label + ' 段'); continue }
        partCount += 1
        const len = compact(m[1]).length
        assert(len <= 45, '[' + slug + ']「' + title + '」' + label + ' ≤45 字（实际: ' + len + '：「' + compact(m[1]).slice(0, 30) + '…」）')
      }
    }
    assert(partCount === blocks.length * 3, '[' + slug + '] 每张难点卡 3 段（问题/方案/结果）齐备')

    // tldr 12 条 ≤18
    const qas = Array.isArray(fm.interviewQas) ? fm.interviewQas : []
    assert(qas.length === 3, '[' + slug + '] 面试追问 3 条（实际: ' + qas.length + '）')
    qas.forEach((qa, i) => {
      assert(typeof qa.tldr === 'string' && qa.tldr.length > 0, '[' + slug + '] 追问 ' + (i + 1) + ' 有 tldr')
      assert(compact(qa.tldr || '').length <= 18, '[' + slug + '] 追问 ' + (i + 1) + ' tldr ≤18 字（实际: ' + compact(qa.tldr || '').length + '：「' + qa.tldr + '」）')
    })

    // highlightLines：每个蓝图非空、行号合法；项目合计 4
    const bps = Array.isArray(fm.codeBlueprints) ? fm.codeBlueprints : []
    assert(bps.length >= 1, '[' + slug + '] 至少 1 段源码蓝图（实际: ' + bps.length + '）')
    let hlSum = 0
    bps.forEach((bp, i) => {
      const lines = String(bp.code || '').split('\n')
      while (lines.length && lines[lines.length - 1].trim() === '') lines.pop()
      const hl = Array.isArray(bp.highlightLines) ? bp.highlightLines : []
      assert(hl.length >= 1, '[' + slug + '] 蓝图 #' + (i + 1) + '（' + bp.title + '）有 highlightLines（实际: ' + hl.length + '）')
      assert(hl.every((n) => Number.isInteger(n) && n >= 1 && n <= lines.length), '[' + slug + '] 蓝图 #' + (i + 1) + ' highlightLines 均在 1..' + lines.length + ' 内（实际: ' + hl.join(',') + '）')
      hlSum += hl.length
    })
    assert(hlSum === 4, '[' + slug + '] highlightLines 合计 = 4（实际: ' + hlSum + '）')
    if (slug === 'jiangnan-travel') {
      const driver = bps.find((b) => /DriverMapper/i.test(String(b.filename || '')))
      assert(Boolean(driver) && (driver.highlightLines || []).length === 1, '[jiangnan-travel] DriverMapper 蓝图高亮 1 行（实际: ' + (driver ? (driver.highlightLines || []).length : '缺蓝图') + '）')
    }
    if (slug === 'love-letter') {
      const deepseek = bps.find((b) => String(b.code || '').includes('deepseek'))
      assert(Boolean(deepseek) && (deepseek.highlightLines || []).length === 4, '[love-letter] deepseek.js 蓝图高亮 4 行（实际: ' + (deepseek ? (deepseek.highlightLines || []).length : '缺蓝图') + '）')
    }
  }
  metrics.highlightTotals = Object.fromEntries(PROJECT_SLUGS.map((s) => [s, (mdInfo[s] && mdInfo[s].fm.codeBlueprints || []).reduce((n, b) => n + ((b.highlightLines || []).length), 0)]))
  metrics.blueprintCounts = Object.fromEntries(PROJECT_SLUGS.map((s) => [s, (mdInfo[s] && mdInfo[s].fm.codeBlueprints || []).length]))
  metrics.challengeCounts = Object.fromEntries(PROJECT_SLUGS.map((s) => [s, (mdInfo[s] && String(mdInfo[s].body).match(/^## 难点/gm) || []).length]))

  /* ---- 1.9 文档同步与版本一致性 ---- */
  const readme = readSrc('README.md')
  const handoff = readSrc('HANDOFF.md')
  const changelog = readSrc('CHANGELOG.md')
  const aiRules = readSrc('AI_RULES.md')
  const architecture = readSrc('ARCHITECTURE.md')
  const designSystem = readSrc('docs/design-system.md')
  assert(readme.includes('8.0.0') && readme.includes('release-gate-v8.mjs'), 'README 同步 v8.0.0 与 release-gate-v8.mjs')
  assert(/vue-tsc --noEmit/.test(readme) && /npm run build/.test(readme) && /npm run og/.test(readme), 'README 记载门禁顺序 typecheck → build → og → gate')
  assert(readme.includes('vision') || readme.includes('vue-router') || readme.includes('Vue Router'), 'README 技术栈列明 3 运行时依赖')
  assert(handoff.includes('feat/v8-kinetic-dossier'), 'HANDOFF 记载分支 feat/v8-kinetic-dossier')
  assert(handoff.includes('release-gate-v8.mjs') && handoff.includes('test-results/v8/report.md'), 'HANDOFF 记载 v8 门禁与报告路径')
  assert(handoff.includes('useBriefMode') && handoff.includes('site-brief'), 'HANDOFF 记载速审架构决策（useBriefMode / site-brief）')
  assert(/^## \[8\.0\.0\]/m.test(changelog), 'CHANGELOG 顶部含 [8.0.0] 条目')
  assert(changelog.indexOf('## [8.0.0]') < changelog.indexOf('## [7.0.0]') && changelog.includes('## [7.0.0]'), 'CHANGELOG 保留 v7.0.0 历史且 v8 在前')
  assert(changelog.includes('release-gate-v8.mjs') || changelog.includes('release-gate-v8'), 'CHANGELOG v8 条目记载新门禁')
  assert(aiRules.includes('site-brief') && aiRules.includes('mode=brief'), 'AI_RULES 记载状态键 site-brief 与 ?mode=brief')
  assert(aiRules.includes('release-gate-v8.mjs'), 'AI_RULES 门禁命令更新为 release-gate-v8.mjs')
  assert(aiRules.includes('release-gate-v6.mjs') && aiRules.includes('release-gate-v7.mjs'), 'AI_RULES 明确不得修改 gate-v6/v7')
  assert(architecture.includes('useBriefMode') && architecture.includes('data-brief-toggle'), 'ARCHITECTURE 记载 useBriefMode 与速审钩子')
  assert(architecture.includes('release-gate-v8.mjs'), 'ARCHITECTURE 门禁章节指向 release-gate-v8.mjs')
  assert(designSystem.includes('Tactile Blueprint') && designSystem.includes('--color-brief') && designSystem.includes('--color-matrix-bg'), 'design-system 记载 v8 Tactile Blueprint 与速审/矩阵令牌')
  assert(designSystem.includes('Bold-First') || designSystem.includes('粗体前置'), 'design-system 记载简历 Bold-First 规则')
  assert(designSystem.includes('prefers-reduced-motion'), 'design-system 记载 reduced-motion 降级')
  assert(!readme.includes('v7.0.0 为当前') && !handoff.includes('v7.0.0 为当前'), 'README/HANDOFF 不再声称 v7 为当前版本')

  /* ---- 1.10 门禁脚本自身约束：不修改 v6/v7，写 v8 报告路径 ---- */
  for (const rel of ['release-gate-v6.mjs', 'release-gate-v7.mjs']) {
    assert(existsSync(path.resolve(ROOT, rel)), '保留历史门禁 ' + rel + '（不得删除）')
  }
  const selfSrc = readSrc('release-gate-v8.mjs')
  assert(selfSrc.includes("test-results") && selfSrc.includes("'v8'") && selfSrc.includes('report.md'), 'release-gate-v8.mjs 输出到 test-results/v8/report.md')
  assert(selfSrc.includes('ONLY_SECTIONS'), 'release-gate-v8.mjs 支持 ONLY_SECTIONS / --only 过滤')

  /* ---- 1.11 OG 脚本与产物 ---- */
  const ogSrc = readSrc('generate-og-image.mjs')
  assert(ogSrc.includes('2027 春招') && ogSrc.includes('Java 后端 / 全栈 / AI'), 'generate-og-image.mjs 使用 v8 定位「赖睿轩 · 2027 春招 · Java 后端 / 全栈 / AI」')
  assert(ogSrc.includes('Tactile Blueprint') && ogSrc.includes('30S BRIEF') && ogSrc.includes('v8.0.0'), 'generate-og-image.mjs 使用 v8 标题/速审标尺/版本号')
  assert(ogSrc.includes('写能扛并发、敢注入故障的 Java 后端。') && ogSrc.includes('30 秒速览，源码可验。'), 'generate-og-image.mjs 与 h1/定位一致')
  assert(!ogSrc.includes(OLD_TITLE), 'generate-og-image.mjs 不含 v7 旧标题')
  const ogSize = fileSize('public/og-image.png')
  assert(ogSize > 20000, 'public/og-image.png 存在且非空（实际: ' + ogSize + ' B）')
  metrics.ogImageBytes = ogSize
}

/* ============================================================================
 * 3. 构建：typecheck → build → 入口包预算
 * ========================================================================== */
function checkEntryBundle() {
  const assetDir = path.resolve(ROOT, 'dist/assets')
  if (!existsSync(assetDir)) {
    assert(false, 'dist/assets 存在以核验入口包体积')
    return
  }
  const entries = readdirSync(assetDir).filter((n) => /^index-.*\.js$/.test(n))
  assert(entries.length === 1, 'dist/assets 恰有 1 个入口 index-*.js（实际: ' + (entries.join(', ') || '0 个') + '）')
  if (!entries.length) return
  const file = path.join(assetDir, entries[0])
  const raw = readFileSync(file)
  const gz = gzipSync(raw).length
  const kb = Number((gz / 1024).toFixed(2))
  metrics.entryBundle = { file: entries[0], gzipBytes: gz, gzipKb: kb, rawBytes: raw.length }
  console.log('  入口包 ' + entries[0] + ' gzip ' + kb + ' KB（原始 ' + (raw.length / 1024).toFixed(1) + ' KB）')
  assert(gz <= 60 * 1024, '首页首屏入口主包 gzip ' + kb + ' KB ≤ 60 KB（口径：dist/assets/index-*.js 原始字节 gzip 后 /1024）')

  const jsFiles = readdirSync(assetDir).filter((n) => n.endsWith('.js'))
  const runtimeHits = []
  for (const n of jsFiles) {
    const t = readFileSync(path.join(assetDir, n), 'utf8')
    if (t.includes('createHighlighter') || t.includes('markdown-it') || t.includes('shiki/dist') || /from\s*["']shiki["']/.test(t)) runtimeHits.push(n)
  }
  assert(runtimeHits.length === 0, '客户端 JS 资产不含 shiki / markdown-it 运行时（发现: ' + (runtimeHits.join(', ') || '无') + '）')

  const distHtml = readSrc('dist/index.html')
  assert(distHtml.includes(EXPECT_TITLE), 'dist/index.html 保留 v8 title（构建未回退旧文案）')
  assert(!distHtml.includes('可验证的 Java 后端与全栈工程台'), 'dist/index.html 不含 v7 旧标题')
}

async function buildSection() {
  section('build', '类型检查、构建与入口包')
  if (SKIP_BUILD) {
    console.log('  --skip-build 指定：复用已有 dist，不重跑 typecheck/build')
    const hasDist = existsSync(path.resolve(ROOT, 'dist/index.html'))
    assert(hasDist, '--skip-build 时 dist/index.html 已存在')
    if (hasDist) checkEntryBundle()
    endSection('build')
    return 'SKIPPED'
  }
  const tc = runCmd('npm run typecheck')
  if (tc.ok) {
    assert(true, 'npm run typecheck 通过（vue-tsc --noEmit）')
  } else if (isEnvBlocked(tc.out)) {
    blocked('typecheck（vue-tsc --noEmit）', errorLine(tc.out))
    endSection('build')
    return 'BLOCKED'
  } else {
    assert(false, 'npm run typecheck 失败：' + errorLine(tc.out).slice(0, 400))
    endSection('build')
    return 'FAIL'
  }
  const bd = runCmd('npm run build')
  if (bd.ok) {
    assert(true, 'npm run build 通过（vue-tsc --noEmit && vite build）')
    checkEntryBundle()
    endSection('build')
    return 'PASS'
  }
  if (isEnvBlocked(bd.out)) {
    blocked('npm run build（vite build 子进程）', errorLine(bd.out))
    endSection('build')
    return 'BLOCKED'
  }
  assert(false, 'npm run build 失败：' + errorLine(bd.out).slice(0, 400))
  endSection('build')
  return 'FAIL'
}

/* ============================================================================
 * 4. 30s 速审模式（EXPRESS BRIEF）
 * ========================================================================== */
const BRIEF_MARKER_SEL = '.brief-kicker,.brief-badge,.brief-note,.brief-annot,.brief-matrix,.brief-dim,.brief-keep,[data-resume-brief],[data-brief-content]'

async function briefState(page) {
  return page.evaluate(() => {
    let stored = null
    try { stored = window.localStorage.getItem('site-brief') } catch {}
    const toggle = document.querySelector('[data-brief-toggle]')
    return {
      attr: document.documentElement.getAttribute('data-brief'),
      stored,
      url: location.pathname + location.search + location.hash,
      pressed: toggle ? toggle.getAttribute('aria-pressed') : null,
      toggleText: toggle ? (toggle.textContent || '').replace(/\s+/g, ' ').trim() : null,
      toggleVisible: toggle ? (() => { const r = toggle.getBoundingClientRect(); return r.width > 0 && r.height > 0 })() : false,
    }
  })
}

async function briefMarkers(page) {
  return page.evaluate((sel) => Array.from(document.querySelectorAll(sel)).filter((el) => {
    if (el.closest('.nav')) return false
    const cs = getComputedStyle(el)
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  }).length, BRIEF_MARKER_SEL)
}

async function briefSection(browser) {
  section('brief', '30s 速审模式（EXPRESS BRIEF）')
  const bucket = []
  const ctxA = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const page = await ctxA.newPage()
  watchErrors(page, bucket)

  // —— 默认关闭（新上下文：无 localStorage、无 query）
  await page.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 30000 })
  await settle(page)
  let st = await briefState(page)
  assert(st.attr === 'false', '速审默认关闭：html[data-brief]="false"（实际: ' + st.attr + '）')
  assert(st.stored === null, '速审默认关闭：localStorage[site-brief] 为空（实际: ' + JSON.stringify(st.stored) + '）')
  assert(!/[?&]mode=/.test(st.url), '速审默认关闭：URL 不含 mode 参数（实际: ' + st.url + '）')
  assert(st.toggleVisible && st.pressed === 'false', '顶栏速审开关可见且 aria-pressed="false"（实际: ' + st.pressed + '）')
  assert((st.toggleText || '').includes('30s 速审'), '速审开关文案含「30s 速审」（实际: ' + st.toggleText + '）')
  assert((await visibleCount(page, '.brief-matrix')) === 0, '默认态不渲染速审雷达矩阵（.brief-matrix 可见数 0）')

  // —— 点顶栏开关开启
  await page.click('[data-brief-toggle]')
  await waitFn(page, () => document.documentElement.getAttribute('data-brief') === 'true', null, 4000)
  await sleep(320)
  st = await briefState(page)
  assert(st.attr === 'true', '点击顶栏开关：html[data-brief]="true"（实际: ' + st.attr + '）')
  assert(st.stored === '1', '点击顶栏开关：localStorage[site-brief]="1"（实际: ' + JSON.stringify(st.stored) + '）')
  assert(/[?&]mode=brief\b/.test(st.url), '点击顶栏开关：URL 含 mode=brief（实际: ' + st.url + '）')
  assert(st.pressed === 'true', '开启后开关 aria-pressed="true"（实际: ' + st.pressed + '）')

  // —— 首页速审态：4 行决策雷达矩阵
  await settle(page)
  const matrixRows = await visibleCount(page, '.brief-matrix tbody tr')
  metrics.radarRows = matrixRows
  assert(matrixRows === 4, '首页速审态：决策雷达矩阵 4 行（.brief-matrix tbody tr 可见数，实际: ' + matrixRows + '）')
  const matrixText = await textOf(page, '.brief-matrix')
  for (const kw of ['硬约束', '核心机制', '实测']) {
    assert(matrixText.includes(kw), '雷达矩阵表头/列含「' + kw + '」（实际表头: ' + compact(matrixText).slice(0, 120) + '）')
  }
  const matrixLinks = await page.evaluate(() => {
    const m = document.querySelector('.brief-matrix')
    if (!m) return { detail: [], demo: [] }
    const as = Array.from(m.querySelectorAll('a[href]')).map((a) => a.getAttribute('href') || '')
    return {
      detail: as.filter((h) => h.startsWith('/projects/')),
      demo: as.filter((h) => h.includes('demo=')),
    }
  })
  assert(PROJECT_SLUGS.every((s) => matrixLinks.detail.some((h) => h.includes('/projects/' + s))), '雷达矩阵每行含「案卷」链接（4 个项目 slug 均出现，实际: ' + matrixLinks.detail.join(' ') + '）')
  assert(PROJECT_SLUGS.every((s) => matrixLinks.demo.some((h) => h.includes('demo=' + PROJECT_META[s].demo))), '雷达矩阵每行含「演练」链接（?demo= 4 个均出现，实际: ' + matrixLinks.demo.join(' ') + '）')
  await shot(page, 'home-brief-1280.png')

  // —— 刷新保持
  await page.reload({ waitUntil: 'networkidle' })
  await sleep(700)
  st = await briefState(page)
  assert(st.attr === 'true' && st.stored === '1' && /[?&]mode=brief\b/.test(st.url), '刷新后速审保持：data-brief / localStorage / URL 三处一致（实际: attr=' + st.attr + ' stored=' + st.stored + ' url=' + st.url + '）')

  // —— 跨路由保持：/ → /resume → /about → /ai-engineering → /
  const hop = async (href, label) => {
    await page.click('[data-nav-link][href="' + href + '"]')
    await page.waitForURL((u) => new URL(u).pathname === href, { timeout: 8000 }).catch(() => {})
    await sleep(700)
    const s = await briefState(page)
    return { s, ok: s.attr === 'true' && /[?&]mode=brief\b/.test(s.url), path: new URL(page.url()).pathname, label }
  }
  for (const [href, label] of [['/resume', '简历'], ['/about', '关于'], ['/ai-engineering', '开源']]) {
    const r = await hop(href, label)
    assert(r.path === href, '跨路由导航到 ' + label + '（' + href + '）（实际路径: ' + r.path + '）')
    assert(r.ok, '跨路由保持速审：' + label + ' 页 html[data-brief]="true" 且 URL 含 mode=brief（实际: ' + r.s.attr + ' / ' + r.s.url + '）')
  }
  await page.click('.nav__brand')
  await page.waitForURL((u) => new URL(u).pathname === '/', { timeout: 8000 }).catch(() => {})
  await settle(page)
  st = await briefState(page)
  assert(st.attr === 'true' && /[?&]mode=brief\b/.test(st.url), '跨路由回到首页仍保持速审（实际: ' + st.attr + ' / ' + st.url + '）')
  assert((await visibleCount(page, '.brief-matrix tbody tr')) === 4, '跨路由回首页后雷达矩阵仍为 4 行')

  // —— 关闭后清理 URL 与 localStorage
  await page.click('[data-brief-toggle]')
  await waitFn(page, () => document.documentElement.getAttribute('data-brief') === 'false', null, 4000)
  await sleep(320)
  st = await briefState(page)
  assert(st.attr === 'false', '关闭速审：html[data-brief]="false"（实际: ' + st.attr + '）')
  assert(!/[?&]mode=/.test(st.url), '关闭速审：URL 已移除 mode 参数（实际: ' + st.url + '）')
  assert(st.stored !== '1' && st.stored !== 'true', '关闭速审：localStorage[site-brief] 不为开启值（实际: ' + JSON.stringify(st.stored) + '）')
  assert(st.pressed === 'false', '关闭速审：开关 aria-pressed="false"（实际: ' + st.pressed + '）')
  assert((await visibleCount(page, '.brief-matrix')) === 0, '关闭速审：雷达矩阵隐藏')
  await page.click('[data-nav-link][href="/about"]')
  await page.waitForURL((u) => new URL(u).pathname === '/about', { timeout: 8000 }).catch(() => {})
  await sleep(700)
  st = await briefState(page)
  assert(st.attr === 'false' && !/[?&]mode=/.test(st.url), '关闭后跨路由不回流速审：关于页保持关闭且 URL 无 mode（实际: ' + st.attr + ' / ' + st.url + '）')
  await ctxA.close()

  // —— B 键切换、输入框/对话框豁免、?mode=brief 直达
  const ctxB = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const p2 = await ctxB.newPage()
  watchErrors(p2, bucket)
  await p2.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 30000 })
  await settle(p2)
  await p2.locator('h1').first().click()
  await p2.keyboard.press('b')
  await waitFn(p2, () => document.documentElement.getAttribute('data-brief') === 'true', null, 3000)
  await sleep(320)
  st = await briefState(p2)
  assert(st.attr === 'true' && st.stored === '1' && /[?&]mode=brief\b/.test(st.url), '正文焦点按 B：开启速审（attr/storage/URL 同步；实际: ' + st.attr + ' / ' + st.stored + ' / ' + st.url + '）')
  await p2.keyboard.press('b')
  await waitFn(p2, () => document.documentElement.getAttribute('data-brief') === 'false', null, 3000)
  await sleep(320)
  st = await briefState(p2)
  assert(st.attr === 'false' && st.stored !== '1' && !/[?&]mode=/.test(st.url), '再按 B：关闭速审并清理 URL/localStorage（实际: ' + st.attr + ' / ' + JSON.stringify(st.stored) + ' / ' + st.url + '）')

  // CommandBar 输入框内按 B 不触发
  await p2.click('.nav__search')
  await p2.waitForSelector('[role="dialog"]', { state: 'visible', timeout: 4000 }).catch(() => {})
  await sleep(350)
  const dlgOpen = await visibleCount(p2, '[role="dialog"]')
  assert(dlgOpen >= 1, 'CommandBar 打开（role=dialog 可见，实际: ' + dlgOpen + '）')
  await p2.keyboard.type('b')
  await sleep(350)
  st = await briefState(p2)
  const cmdValue = await p2.evaluate(() => {
    const input = document.querySelector('[role="dialog"] input')
    return input ? input.value : null
  })
  assert(st.attr === 'false', 'CommandBar 输入框内按 B 不触发速审（实际: ' + st.attr + '）')
  assert((cmdValue || '').includes('b'), 'CommandBar 输入框正常接收字符 b（实际输入: ' + JSON.stringify(cmdValue) + '）')
  await p2.keyboard.press('Escape')
  await sleep(350)
  assert((await visibleCount(p2, '[role="dialog"]')) === 0, 'Escape 关闭 CommandBar')
  await p2.locator('h1').first().click()
  await p2.keyboard.press('b')
  await waitFn(p2, () => document.documentElement.getAttribute('data-brief') === 'true', null, 3000)
  await sleep(300)
  st = await briefState(p2)
  assert(st.attr === 'true', '关闭对话框后正文按 B 仍可开启速审（实际: ' + st.attr + '）')
  await ctxB.close()

  // ?mode=brief 直达 + 关闭后不泄漏 + 重新开启跨路由
  const ctxC = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const p3 = await ctxC.newPage()
  watchErrors(p3, bucket)
  await p3.goto(BASE + '/?mode=brief', { waitUntil: 'networkidle', timeout: 30000 })
  await settle(p3)
  st = await briefState(p3)
  assert(st.attr === 'true' && st.stored === '1', '?mode=brief 直达开启：data-brief="true" 且沉淀 localStorage="1"（实际: ' + st.attr + ' / ' + JSON.stringify(st.stored) + '）')
  assert(st.pressed === 'true', '?mode=brief 直达：开关 aria-pressed="true"')
  assert((await visibleCount(p3, '.brief-matrix tbody tr')) === 4, '?mode=brief 直达：首页雷达矩阵 4 行')
  await p3.click('[data-brief-toggle]')
  await waitFn(p3, () => document.documentElement.getAttribute('data-brief') === 'false', null, 3000)
  await sleep(320)
  st = await briefState(p3)
  assert(st.attr === 'false' && !/[?&]mode=/.test(st.url), '直达开启后关闭：URL 无 mode 且 data-brief="false"（实际: ' + st.url + ' / ' + st.attr + '）')
  await p3.click('[data-nav-link][href="/resume"]')
  await p3.waitForURL((u) => new URL(u).pathname === '/resume', { timeout: 8000 }).catch(() => {})
  await sleep(700)
  st = await briefState(p3)
  assert(st.attr === 'false' && !/[?&]mode=/.test(st.url), '关闭后进入 /resume 不回流速审（实际: ' + st.attr + ' / ' + st.url + '）')
  await p3.click('[data-brief-toggle]')
  await waitFn(p3, () => document.documentElement.getAttribute('data-brief') === 'true', null, 3000)
  await sleep(350)
  st = await briefState(p3)
  assert(st.attr === 'true' && /[?&]mode=brief\b/.test(st.url), '在 /resume 开启速审：URL 附带 mode=brief（实际: ' + st.url + '）')
  await p3.click('[data-nav-link][href="/about"]')
  await p3.waitForURL((u) => new URL(u).pathname === '/about', { timeout: 8000 }).catch(() => {})
  await sleep(700)
  st = await briefState(p3)
  assert(st.attr === 'true' && /[?&]mode=brief\b/.test(st.url), '速审开启态从 /resume 跨到 /about 保持（实际: ' + st.attr + ' / ' + st.url + '）')
  await ctxC.close()

  // —— 速审在各页面的表现：案卷 / 简历 / 关于 / AI
  const ctxD = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const p4 = await ctxD.newPage()
  watchErrors(p4, bucket)
  const markers = {}
  for (const route of ['/projects/jiangnan-travel', '/resume', '/about', '/ai-engineering']) {
    await p4.goto(BASE + route + '?mode=brief', { waitUntil: 'networkidle', timeout: 30000 })
    await settle(p4)
    st = await briefState(p4)
    const m = await briefMarkers(p4)
    markers[route] = m
    assert(st.attr === 'true' && st.pressed === 'true', '速审态 ' + route + '：html[data-brief]="true" 且顶栏开关 aria-pressed="true"（实际: ' + st.attr + ' / ' + st.pressed + '）')
    if (route === '/resume') assert(m >= 1, '速审态 /resume：存在速审专属内容（main 内 ' + BRIEF_MARKER_SEL + ' 可见数 ≥1，实际: ' + m + '）')
  }
  metrics.briefMarkers = markers

  // 简历 30s 骨架（速审开启：粗体锚点保留、修饰语淡化）
  await p4.goto(BASE + '/resume?mode=brief', { waitUntil: 'networkidle', timeout: 30000 })
  await settle(p4)
  const dimInfo = await p4.evaluate(() => {
    const dims = Array.from(document.querySelectorAll('.brief-dim'))
    const keeps = Array.from(document.querySelectorAll('.brief-keep'))
    const vis = dims.filter((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' }).map((el) => Number(getComputedStyle(el).opacity))
    return { dimCount: dims.length, keepCount: keeps.length, visDims: vis.length, opacities: vis.slice(0, 30) }
  })
  metrics.resumeBrief = dimInfo
  assert(dimInfo.visDims > 0, '简历速审：存在可见 .brief-dim 修饰语（实际可见: ' + dimInfo.visDims + ' / 总 ' + dimInfo.dimCount + '）')
  assert(dimInfo.opacities.every((o) => o <= 0.3), '简历速审：.brief-dim 计算 opacity ≤0.3（实际样本: ' + JSON.stringify(dimInfo.opacities.slice(0, 8)) + '）')
  assert(dimInfo.keepCount > 0, '简历速审：存在 .brief-keep 保留锚点（实际: ' + dimInfo.keepCount + '）')
  const keepsOpacity = await p4.evaluate(() => Array.from(document.querySelectorAll('.brief-keep')).slice(0, 20).map((el) => Number(getComputedStyle(el).opacity)))
  assert(keepsOpacity.every((o) => o === 1), '简历速审：.brief-keep 计算 opacity = 1（实际样本: ' + JSON.stringify(keepsOpacity.slice(0, 8)) + '）')

  // 打印/emulate print：速审临时关闭，回归完整态（不动 localStorage/URL）
  await p4.goto(BASE + '/?mode=brief', { waitUntil: 'networkidle', timeout: 30000 })
  await settle(p4)
  await p4.emulateMedia({ media: 'print' })
  await sleep(500)
  st = await briefState(p4)
  assert(st.attr === 'false', '打印媒体下速审临时关闭：html[data-brief]="false"（实际: ' + st.attr + '）')
  assert(st.stored === '1' && /[?&]mode=brief\b/.test(st.url), '打印媒体不改写 localStorage/URL（实际: ' + JSON.stringify(st.stored) + ' / ' + st.url + '）')
  await p4.emulateMedia({ media: 'screen' })
  await sleep(500)
  st = await briefState(p4)
  assert(st.attr === 'true', '退出打印媒体后速审恢复：html[data-brief]="true"（实际: ' + st.attr + '）')
  await ctxD.close()

  assert(bucket.length === 0, '速审流程控制台无 error/pageerror（实际: ' + (bucket.slice(0, 3).join(' | ') || '无') + '）')
  endSection('brief')
  return 'PASS'
}


/* ============================================================================
 * 5. 首页：首屏一镜、4 Lab、X-Ray、画廊与移动端
 * ========================================================================== */
async function loadPage(context, route, bucket, waitMs = 900) {
  const page = await context.newPage()
  if (bucket) watchErrors(page, bucket)
  await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 30000 })
  await page.waitForSelector('h1', { timeout: 8000 }).catch(() => {})
  await page.waitForTimeout(waitMs)
  return page
}

async function mockClipboard(context) {
  await context.addInitScript(() => {
    window.__copied = []
    try {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (t) => { window.__copied.push(String(t)) },
          readText: async () => window.__copied[window.__copied.length - 1] || '',
        },
      })
    } catch {}
  })
}

async function wbMetrics(page) {
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(280)
  return page.evaluate(() => {
    const el = document.querySelector('[data-workbench]')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), vh: window.innerHeight, scrollY: Math.round(window.scrollY) }
  })
}

const HERO_TRIGGERS = [
  { tab: 'lock', label: '造一次死锁' },
  { tab: 'linucb', label: '抓覆盖收缩' },
  { tab: 'fallback', label: '拔掉大模型' },
  { tab: 'sandbox', label: '投掷恶意包' },
]

async function homeSection(browser) {
  section('home', '首页：首屏一镜、4 Lab、X-Ray、画廊与移动端')
  const bucket = []
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await mockClipboard(ctx)
  const page = await ctx.newPage()
  watchErrors(page, bucket)
  await page.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 30000 })
  await page.waitForSelector('h1', { timeout: 8000 }).catch(() => {})
  await settle(page)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(350)

  // —— 首屏文案（方案 A、无轮播导语）
  const h1 = norm(await textOf(page, 'h1'))
  assert(h1 === '写能扛并发、敢注入故障的 Java 后端。', '首页 h1 为方案 A 标题（实际: ' + h1 + '）')
  const heroText = norm(await textOf(page, '.hero'))
  assert(!heroText.includes('悬停暂停'), '首页无「悬停暂停」轮播控件')
  assert(!heroText.includes('先选策略'), '首页无旧「先选策略，再点…」引导语')
  assert((await page.locator('[data-hero-lead]').count()) === 0, '首页无 data-hero-lead 轮播导语节点')
  assert(heroText.includes('赖睿轩') && heroText.includes('南昌大学 2027 届'), '首屏徽章含「赖睿轩 · 南昌大学 2027 届」')
  assert(compact(heroText).includes('江南出行实习'), '首屏速览条含「江南出行实习」')
  assert(heroText.includes('源码可验'), '首屏速览条含「源码可验」')
  const cta = await page.evaluate(() => {
    const a = document.querySelector('.hero__cta')
    const gh = document.querySelector('.hero__github')
    const copy = document.querySelector('[data-copy-email]')
    return {
      ctaHref: a ? a.getAttribute('href') : null, ctaText: a ? (a.textContent || '').replace(/\s+/g, ' ').trim() : null,
      ghHref: gh ? gh.getAttribute('href') : null,
      copyText: copy ? (copy.textContent || '').replace(/\s+/g, ' ').trim() : null,
    }
  })
  assert((cta.ctaHref === '/resume' || /^\/resume(\?|$)/.test(String(cta.ctaHref || ''))) && (cta.ctaText || '').includes('在线简历'), '首屏 CTA「在线简历 →」指向 /resume（实际: ' + cta.ctaHref + ' / ' + cta.ctaText + '）')
  assert((cta.ghHref || '').includes('github.com/l535304334'), '首屏 GitHub 链接指向 github.com/l535304334（实际: ' + cta.ghHref + '）')
  assert((cta.copyText || '').includes('复制邮箱'), '首屏提供「复制邮箱」按钮（实际: ' + cta.copyText + '）')

  // 复制邮箱 → toast
  await page.locator('[data-copy-email]').first().click()
  await sleep(450)
  const copied = await page.evaluate(() => (window.__copied || []).slice())
  assert(copied.some((t) => t.includes('535304334@qq.com')), '首页复制邮箱写入剪贴板 535304334@qq.com（实际: ' + JSON.stringify(copied) + '）')
  const toastText = norm(await textOf(page, '.copy-toast'))
  assert(toastText.includes('已复制邮箱'), '首页复制邮箱出现 toast「已复制邮箱」（实际: ' + toastText + '）')
  await sleep(900)

  // —— 4 枚触发键
  const triggers = await page.evaluate(() => Array.from(document.querySelectorAll('[data-hero-trigger]')).map((b) => ({
    key: b.getAttribute('data-hero-trigger'), text: (b.textContent || '').replace(/\s+/g, ' ').trim(), pressed: b.getAttribute('aria-pressed'),
  })))
  assert(triggers.length === 4, '首屏 4 枚触发键（[data-hero-trigger] 数量，实际: ' + triggers.length + '）')
  for (const t of HERO_TRIGGERS) {
    const found = triggers.find((x) => x.key === t.tab)
    assert(Boolean(found), '触发键 data-hero-trigger="' + t.tab + '" 存在（实际: ' + triggers.map((x) => x.key).join(',') + '）')
    if (found) assert(found.text.includes(t.label), '触发键 ' + t.tab + ' 文案含「' + t.label + '」（实际: ' + found.text + '）')
  }

  // —— 工作台首屏一镜与高度（逐 Tab 测）
  const wbTitle = norm(await textOf(page, '[data-workbench]'))
  assert(wbTitle.includes('工程实证台'), '工作台标题含「工程实证台」')
  assert(wbTitle.includes('本地实时演算') && wbTitle.includes('零外网请求'), '工作台脚注含「本地实时演算 · 零外网请求」')
  assert(/LAB 01[–\-]04/.test(wbTitle), '工作台顶栏含 LAB 01–04 编号（实际: ' + wbTitle.slice(0, 60) + '）')
  assert(wbTitle.includes('先订单后司机') && wbTitle.includes('SKIP LOCKED'), 'Lab01 铭牌含「先订单后司机 + SKIP LOCKED」')
  const tabsInfo = await page.evaluate(() => Array.from(document.querySelectorAll('[data-demo-tab]')).map((b) => ({
    v: b.getAttribute('data-demo-tab'), t: (b.textContent || '').replace(/\s+/g, ' ').trim(), sel: b.getAttribute('aria-selected'),
  })))
  const tabVals = tabsInfo.map((x) => x.v).sort()
  assert(JSON.stringify(tabVals) === JSON.stringify(['fallback', 'linucb', 'lock', 'sandbox']), '工作台 4 Tab 取值 lock/linucb/fallback/sandbox（实际: ' + tabVals.join(',') + '）')
  assert(tabsInfo.some((x) => x.t.includes('01') && x.t.includes('并发锁序')) && tabsInfo.some((x) => x.t.includes('02') && x.t.includes('LinUCB')) && tabsInfo.some((x) => x.t.includes('03') && x.t.includes('熔断')) && tabsInfo.some((x) => x.t.includes('04') && x.t.includes('沙箱')), 'Tab 标签为 01 并发锁序 / 02 LinUCB / 03 AI 熔断 / 04 离线沙箱（实际: ' + tabsInfo.map((x) => x.t).join(' | ') + '）')

  const wbByTab = {}
  for (const tab of ['lock', 'linucb', 'fallback', 'sandbox']) {
    await page.click('[data-demo-tab="' + tab + '"]')
    await sleep(420)
    const m = await wbMetrics(page)
    wbByTab[tab] = m
    if (!m) { assert(false, '工作台 [data-workbench] 存在（Tab ' + tab + '）'); continue }
    assert(m.height <= 540, '1280 宽工作台高度 ≤540px（Tab ' + tab + ' 实际: ' + m.height + 'px）')
    assert(m.bottom <= 800, '1280×800 首屏内工作台底边 ≤800（Tab ' + tab + ' 实际: bottom=' + m.bottom + 'px, top=' + m.top + 'px, height=' + m.height + 'px）')
  }
  metrics.homeWorkbench = wbByTab
  await page.click('[data-demo-tab="lock"]')
  await sleep(300)

  // —— 4 枚触发键 → 对应 Tab 激活 + Lab 状态/遥测
  // 1) ⚡ 造一次死锁 → Lab01 DEADLOCK
  await page.locator('[data-hero-trigger="lock"]').click()
  const lockOk = await waitFn(page, () => {
    const el = document.querySelector('[data-lock-status]')
    return Boolean(el) && el.getAttribute('data-lock-status') === 'deadlock'
  }, null, 6500)
  await sleep(350)
  assert(lockOk, '触发「造一次死锁」：Lab01 落定 data-lock-status="deadlock"（最多等 6.5s）')
  assert((await page.evaluate(() => window.scrollY)) <= 2, '桌面点击触发键不滚动页面（scrollY ≤2，实际: ' + (await page.evaluate(() => window.scrollY)) + '）')
  assert((await visibleCount(page, '[data-demo-tab="lock"][aria-selected="true"]')) === 1, '触发后 Tab 01 激活（aria-selected=true）')
  const lockPanel = await page.evaluate(() => {
    const p = document.querySelector('[data-lab-panel]')
    const t = document.querySelector('[data-lock-telemetry]')
    return { panel: p ? p.getAttribute('data-lab-panel') : null, telemetry: t ? (t.textContent || '').replace(/\s+/g, ' ').trim() : null }
  })
  assert(lockPanel.panel === 'lock', '触发后可见面板 data-lab-panel="lock"（实际: ' + lockPanel.panel + '）')
  assert(lockPanel.telemetry && lockPanel.telemetry.includes('T1 等待 driver:B') && lockPanel.telemetry.includes('T2 等待 Order#102'), 'Lab01 遥测含「T1 等待 driver:B ⇄ T2 等待 Order#102」（实际: ' + lockPanel.telemetry + '）')
  assert(lockPanel.telemetry.includes('DEADLOCK'), 'Lab01 遥测含「DEADLOCK」（实际: ' + lockPanel.telemetry + '）')

  // 2) 📈 抓覆盖收缩 → Lab02 读数变化（先切 10.0% 再触发回 7.1%）
  await page.locator('[data-hero-trigger="linucb"]').click()
  await sleep(700)
  assert((await visibleCount(page, '[data-demo-tab="linucb"][aria-selected="true"]')) === 1, '触发「抓覆盖收缩」：Tab 02 LinUCB 激活')
  const ticks = await page.evaluate(() => Array.from(document.querySelectorAll('[data-ucb-tick]')).map((b) => ({
    k: b.getAttribute('data-ucb-tick'), t: (b.textContent || '').replace(/\s+/g, ' ').trim(), pressed: b.getAttribute('aria-pressed'),
  })))
  assert(ticks.length === 3 && ticks.some((x) => x.k === '7.1') && ticks.some((x) => x.k === '8.9') && ticks.some((x) => x.k === '10.0'), 'Lab02 标尺含 7.1% → 8.9% → 10.0% 三档（实际: ' + ticks.map((x) => x.k).join(',') + '）')
  await page.click('[data-ucb-tick="10.0"]')
  const toTen = await waitFn(page, () => {
    const v = document.querySelector('.ucb-results__value')
    return Boolean(v) && (v.textContent || '').includes('10.0%')
  }, null, 3500)
  await sleep(200)
  assert(toTen, 'Lab02 点击标尺 10.0% 后读数显示 10.0%（实际: ' + norm(await textOf(page, '[data-ucb-results]')) .slice(0, 60) + '）')
  await page.locator('[data-hero-trigger="linucb"]').click()
  const toDefault = await waitFn(page, () => {
    const v = document.querySelector('.ucb-results__value')
    return Boolean(v) && (v.textContent || '').includes('7.1%')
  }, null, 3500)
  await sleep(700)
  const ucb = await page.evaluate(() => {
    const root = document.querySelector('[data-lab="linucb"]')
    return {
      state: root ? root.getAttribute('data-ucb-results') : null,
      value: (document.querySelector('.ucb-results__value') || {}).textContent || '',
      body: (document.querySelector('.ucb-results__body') || {}).textContent || '',
      bars: document.querySelectorAll('[data-lab="linucb"] [data-bar]').length,
      panel: (document.querySelector('[data-lab-panel]') || { getAttribute: () => null }).getAttribute('data-lab-panel'),
    }
  })
  assert(toDefault, '触发「抓覆盖收缩」：LinUCB 读数由 10.0% 复位到 7.1%（实际: ' + norm(ucb.value) + '）')
  assert(ucb.panel === 'linucb', '触发后可见面板 data-lab-panel="linucb"（实际: ' + ucb.panel + '）')
  assert(ucb.bars === 8, 'Lab02 重放渲染 8 根柱（[data-bar] 数量，实际: ' + ucb.bars + '）')
  assert(ucb.value.includes('7.1%') && ucb.body.length > 4, 'Lab02 读数区显示 7.1% 与解释文案（实际: ' + norm(ucb.value) + ' / ' + norm(ucb.body).slice(0, 40) + '）')

  // 3) 🔌 拔掉大模型 → Lab03 3s 熔断本地降级
  await page.locator('[data-hero-trigger="fallback"]').click()
  const fbOk = await waitFn(page, () => {
    const root = document.querySelector('[data-lab="fallback"]')
    return Boolean(root) && root.getAttribute('data-ai-state') === 'fallback'
  }, null, 7000)
  await sleep(450)
  const fb = await page.evaluate(() => {
    const root = document.querySelector('[data-lab="fallback"]')
    const panel = document.querySelector('[data-lab-panel]')
    const res = document.querySelector('[data-ai-result]')
    const status = document.querySelector('[data-ai-status]')
    const elapsed = document.querySelector('[data-ai-elapsed]')
    return {
      state: root ? root.getAttribute('data-ai-state') : null,
      panelState: panel ? panel.getAttribute('data-ai-state') : null,
      panel: panel ? panel.getAttribute('data-lab-panel') : null,
      result: res ? res.getAttribute('data-ai-result') : null,
      status: status ? (status.textContent || '').replace(/\s+/g, ' ').trim() : '',
      elapsed: elapsed ? (elapsed.textContent || '').replace(/\s+/g, ' ').trim() : '',
      chip: ((document.querySelector('[data-lab="fallback"] .ai-chip') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
    }
  })
  assert(fbOk, '触发「拔掉大模型」：Lab03 落定 data-ai-state="fallback"（等待 3s 熔断）')
  assert((await visibleCount(page, '[data-demo-tab="fallback"][aria-selected="true"]')) === 1, '触发后 Tab 03 AI 熔断激活')
  assert(fb.panel === 'fallback' && fb.panelState === 'fallback', '触发后可见面板 data-lab-panel="fallback" 且 data-ai-state="fallback"（实际: ' + fb.panel + ' / ' + fb.panelState + '）')
  assert(fb.result === 'fallback', 'Lab03 熔断结果 data-ai-result="fallback"（实际: ' + fb.result + '）')
  assert(fb.status.includes('已跳闸') && fb.status.includes('FALLBACK'), 'Lab03 状态含「已跳闸 · 3.0s · FALLBACK」（实际: ' + fb.status + '）')
  assert(fb.elapsed.includes('3.0s'), 'Lab03 计时显示 3.0s（实际: ' + fb.elapsed + '）')
  assert(fb.chip.includes('FALLBACK'), 'Lab03 状态芯片显示 FALLBACK（实际: ' + fb.chip + '）')
  const fbNameplate = norm(await textOf(page, '[data-lab-nameplate]'))
  assert(fbNameplate.includes('仅传 4 字段') && fbNameplate.includes('3s 超时'), 'Lab03 铭牌含「仅传 4 字段 · 3s 超时无重试切本地」（实际: ' + fbNameplate + '）')

  // 4) 🛡 投掷恶意包 → Lab04 沙箱 01 层拒绝
  await page.locator('[data-hero-trigger="sandbox"]').click()
  const sbOk = await waitFn(page, () => {
    const root = document.querySelector('[data-lab="sandbox"]')
    return Boolean(root) && root.getAttribute('data-sandbox-state') === 'blocked'
  }, null, 5500)
  await sleep(450)
  const sb = await page.evaluate(() => {
    const root = document.querySelector('[data-lab="sandbox"]')
    const result = document.querySelector('[data-sandbox-result]')
    const metric = document.querySelector('[data-sandbox-metric]')
    const gate1 = document.querySelector('[data-gate="01"]')
    return {
      state: root ? root.getAttribute('data-sandbox-state') : null,
      panel: (document.querySelector('[data-lab-panel]') || { getAttribute: () => null }).getAttribute('data-lab-panel'),
      result: result ? (result.textContent || '').replace(/\s+/g, ' ').trim() : '',
      metric: metric ? (metric.textContent || '').replace(/\s+/g, ' ').trim() : '',
      gate1: gate1 ? gate1.getAttribute('data-gate-state') : null,
      payloads: Array.from(document.querySelectorAll('.sb-payload')).map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim()),
    }
  })
  assert(sbOk, '触发「投掷恶意包」：Lab04 落定 data-sandbox-state="blocked"')
  assert((await visibleCount(page, '[data-demo-tab="sandbox"][aria-selected="true"]')) === 1, '触发后 Tab 04 离线沙箱激活')
  assert(sb.panel === 'sandbox', '触发后可见面板 data-lab-panel="sandbox"（实际: ' + sb.panel + '）')
  assert(sb.result.includes('已拦截') && sb.result.includes('01'), 'Lab04 拦截结果含「已拦截 · 01 路径白名单」（实际: ' + sb.result + '）')
  assert(sb.gate1 === 'blocked', 'Lab04 01 号闸门灯 data-gate-state="blocked"（实际: ' + sb.gate1 + '）')
  assert(sb.payloads.length === 4 && sb.payloads.some((t) => t.includes('ZIP Slip')) && sb.payloads.some((t) => t.includes('50MB')) && sb.payloads.some((t) => t.includes('XXE')) && sb.payloads.some((t) => t.includes('5,909')), 'Lab04 四枚载荷芯片为 ZIP Slip / 50MB 炸弹 / XXE 注入 / 5,909 合法题（实际: ' + sb.payloads.join(' | ') + '）')
  assert(sb.metric.includes('0 外网请求') || sb.metric.includes('0外网请求'), 'Lab04 读数含「0 外网请求」（实际: ' + sb.metric + '）')

  // —— 灯箱/弹层异常检查：触发后无 console error
  assert(bucket.length === 0, '首页交互过程控制台无 error/pageerror（实际: ' + (bucket.slice(0, 3).join(' | ') || '无') + '）')

  // —— 截图（浅色 1280 全页）
  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(250)
  await shot(page, 'home-light-1280.png')

  // —— X-Ray：默认单行 ≤48px、6 高频胶囊 + 全部 12 项、展开 12 项
  await page.evaluate(() => {
    const el = document.querySelector('#stack, [data-xray]')
    if (el) el.scrollIntoView({ block: 'center' })
  })
  await sleep(500)
  const xray = await page.evaluate(() => {
    const root = document.querySelector('[data-xray]')
    if (!root) return null
    const r = root.getBoundingClientRect()
    const pills = Array.from(root.querySelectorAll('.xray__pill'))
    const vis = pills.filter((el) => { const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return b.width > 0 && b.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' })
    const all = root.querySelector('.xray__all')
    const panel = root.querySelector('[data-xray-panel]')
    return {
      height: Math.round(r.height), totalPills: pills.length, visiblePills: vis.length,
      pillKeys: pills.map((el) => el.getAttribute('data-tech')),
      pillTexts: pills.map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim()),
      allText: all ? (all.textContent || '').replace(/\s+/g, ' ').trim() : null,
      allExpanded: all ? all.getAttribute('aria-expanded') : null,
      panelVisible: panel ? (panel.getBoundingClientRect().height > 0 && getComputedStyle(panel).display !== 'none') : false,
      panelItems: panel ? panel.querySelectorAll('.xray__item').length : 0,
    }
  })
  assert(Boolean(xray), 'X-Ray 区块 [data-xray] 存在')
  if (xray) {
    metrics.xray = xray
    assert(xray.height <= 48, 'X-Ray 默认高度 ≤48px（实际: ' + xray.height + 'px）')
    assert(xray.totalPills === 12, 'X-Ray 胶囊总数 12（实际: ' + xray.totalPills + '）')
    assert(xray.visiblePills === 6, 'X-Ray 默认仅显示 6 枚高频胶囊（实际可见: ' + xray.visiblePills + '）')
    for (const k of ['Java 17', 'MySQL 8', 'Redis', 'DeepSeek', 'Vue 3', 'IndexedDB']) {
      assert(xray.pillTexts.some((p) => p.includes(k)), 'X-Ray 高频胶囊含「' + k + '」（实际: ' + xray.pillTexts.join(' / ') + '）')
    }
    assert((xray.allText || '').includes('全部 12 项'), 'X-Ray 展开按钮文案含「全部 12 项」（实际: ' + xray.allText + '）')
    assert(xray.panelVisible === false, 'X-Ray 默认收起（面板不可见）')
    await page.click('[data-xray] .xray__all')
    await sleep(700)
    const xrayOpen = await page.evaluate(() => {
      const root = document.querySelector('[data-xray]')
      const panel = root ? root.querySelector('[data-xray-panel]') : null
      const r = root ? root.getBoundingClientRect() : null
      const items = panel ? Array.from(panel.querySelectorAll('.xray__item')).filter((el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 }) : []
      const all = root ? root.querySelector('.xray__all') : null
      return { height: r ? Math.round(r.height) : 0, items: items.length, itemKeys: items.map((el) => el.getAttribute('data-tech')), expanded: all ? all.getAttribute('aria-expanded') : null }
    })
    assert(xrayOpen.items === 12, 'X-Ray 展开后显示全部 12 项（可见 .xray__item 数，实际: ' + xrayOpen.items + '）')
    assert(xrayOpen.itemKeys.filter(Boolean).length === 12, 'X-Ray 展开项均带 data-tech（实际: ' + xrayOpen.itemKeys.filter(Boolean).length + '）')
    assert(xrayOpen.height > 48, 'X-Ray 展开后高度 >48px（实际: ' + xrayOpen.height + 'px）')
    assert(xrayOpen.expanded === 'true', 'X-Ray 展开后按钮 aria-expanded="true"（实际: ' + xrayOpen.expanded + '）')
    await shot(page, 'xray-expanded-1280.png')
    await page.click('[data-xray] .xray__all')
    await sleep(500)
    assert((await page.evaluate(() => {
      const root = document.querySelector('[data-xray]')
      const panel = root ? root.querySelector('[data-xray-panel]') : null
      return panel ? panel.getBoundingClientRect().height > 0 : false
    })) === false, 'X-Ray 再次点击后收起')
  }

  // —— 画廊：4 卡、结论/读数/CTA/演练/源码、无 bento-card__points
  await page.evaluate(() => {
    const el = document.querySelector('#projects')
    if (el) el.scrollIntoView({ block: 'start' })
  })
  await sleep(400)
  const gallery = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('#project-gallery-grid .bento-card'))
    return cards.map((c) => {
      const q = (s) => c.querySelector(s)
      const cta = q('.bento-card__cta')
      const repo = q('.bento-card__repo')
      const lab = q('.bento-card__lab')
      const cover = q('.bento-card__frame img, .bento-card__frame .cover, .bento-card__frame [data-tilt-frame]')
      return {
        slug: c.getAttribute('data-slug'),
        text: (c.textContent || '').replace(/\s+/g, ' ').trim(),
        value: (q('.bento-card__value') || {}).textContent || '',
        stats: Array.from(c.querySelectorAll('.bento-stat__value')).map((x) => (x.textContent || '').replace(/\s+/g, ' ').trim()),
        ctaHref: cta ? cta.getAttribute('href') : null, ctaText: cta ? (cta.textContent || '').replace(/\s+/g, ' ').trim() : null,
        repoHref: repo ? repo.getAttribute('href') : null, repoText: repo ? (repo.textContent || '').replace(/\s+/g, ' ').trim() : null, repoTarget: repo ? repo.getAttribute('target') : null,
        labHref: lab ? lab.getAttribute('href') : null, labText: lab ? (lab.textContent || '').replace(/\s+/g, ' ').trim() : null, demoLink: lab ? lab.getAttribute('data-demo-link') : null,
        hasCover: Boolean(cover),
      }
    })
  })
  assert(gallery.length === 4, '首页画廊 4 张卡（#project-gallery-grid .bento-card，实际: ' + gallery.length + '）')
  for (const slug of PROJECT_SLUGS) {
    const meta = PROJECT_META[slug]
    const card = gallery.find((c) => c.slug === slug)
    assert(Boolean(card), '画廊含卡片 data-slug="' + slug + '"')
    if (!card) continue
    const ct = compact(card.text)
    assert(compact(card.value) === compact(meta.conclusion), slug + ' 卡结论与计划一致（实际: ' + norm(card.value) + '）')
    assert(norm(card.value).replace(/\s/g, '').length <= 24, slug + ' 卡结论 ≤24 字（实际: ' + norm(card.value).replace(/\s/g, '').length + '）')
    for (const n of meta.numbers) assert(ct.includes(compact(n)), slug + ' 卡读数含「' + n + '」（实际卡片读数: ' + card.stats.join(' | ') + '）')
    assert(card.stats.length === 3, slug + ' 卡 3 组大读数（实际: ' + card.stats.length + '）')
    assert(card.hasCover, slug + ' 卡含真实封面图')
    assert(card.ctaHref === '/projects/' + slug && /拆解/.test(card.ctaText || '') && /→/.test(card.ctaText || ''), slug + ' 卡「拆解 →」指向 /projects/' + slug + '（实际: ' + card.ctaHref + ' / ' + card.ctaText + '）')
    assert((card.labHref || '').includes('demo=' + meta.demo) && /演练/.test(card.labText || '') && /↻/.test(card.labText || ''), slug + ' 卡「↻ 演练」指向 /?demo=' + meta.demo + '（实际: ' + card.labHref + ' / ' + (card.labText || '').trim() + '）')
    assert((card.repoHref || '').includes('github.com/l535304334') && /源码/.test(card.repoText || '') && card.repoTarget === '_blank', slug + ' 卡「源码 ↗」为 GitHub 外链新窗口（实际: ' + card.repoHref + ' / ' + card.repoText + ' / ' + card.repoTarget + '）')
  }
  assert((await page.locator('.bento-card__points').count()) === 0, '画廊无旧 bento-card__points 节点')
  const pgText = norm(await textOf(page, '#projects'))
  assert(pgText.includes('四个真实交付'), '画廊标题为「四个真实交付」（实际: ' + pgText.slice(0, 40) + '）')
  assert(!pgText.includes('悬停暂停'), '画廊无「悬停暂停」残留')
  assert(!pgText.includes('02 // VERIFIED ARCHIVES'), '画廊眉标已更新（无旧 VERIFIED ARCHIVES）')

  // 卡片点击 → 详情（拆解 CTA 已断言 href；点击一次验证路由）
  await page.locator('#project-gallery-grid .bento-card[data-slug="love-letter"] .bento-card__cta').click()
  await page.waitForURL((u) => new URL(u).pathname === '/projects/love-letter', { timeout: 8000 }).catch(() => {})
  await sleep(800)
  assert(new URL(page.url()).pathname === '/projects/love-letter', '点击「拆解 →」进入 /projects/love-letter（实际: ' + new URL(page.url()).pathname + '）')
  await page.goBack({ waitUntil: 'networkidle' }).catch(() => {})
  await sleep(900)
  await page.evaluate(() => {
    const el = document.querySelector('#projects')
    if (el) el.scrollIntoView({ block: 'start' })
  })
  await sleep(300)

  // 卡片「↻ 演练」→ 首页对应 demo（点击江南卡的演练）
  await page.locator('#project-gallery-grid .bento-card[data-slug="interactive-quiz-system"] .bento-card__lab').click()
  await sleep(600)
  const sb2 = await waitFn(page, () => {
    const root = document.querySelector('[data-lab="sandbox"]')
    return Boolean(root) && root.getAttribute('data-sandbox-state') === 'blocked'
  }, null, 5500).catch(() => false)
  const afterDemoClick = await page.evaluate(() => ({
    path: location.pathname + location.search,
    panel: (document.querySelector('[data-lab-panel]') || { getAttribute: () => null }).getAttribute('data-lab-panel'),
    tab: (document.querySelector('[data-demo-tab][aria-selected="true"]') || { getAttribute: () => null }).getAttribute('data-demo-tab'),
  }))
  assert(afterDemoClick.panel === 'sandbox' && afterDemoClick.tab === 'sandbox', '点击画廊「↻ 演练」启动对应 Lab04 沙箱（实际: panel=' + afterDemoClick.panel + ', tab=' + afterDemoClick.tab + '）')
  assert(sb2 === true, '点击画廊「↻ 演练」后沙箱落定 blocked（实际: ' + afterDemoClick.path + '）')
  await ctx.close()

  // —— ?demo=lock 深链（全新页面，自动启动并落定 DEADLOCK）
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const p2 = await ctx2.newPage()
  watchErrors(p2, bucket)
  await p2.goto(BASE + '/?demo=lock', { waitUntil: 'networkidle', timeout: 30000 })
  const dlOk = await waitFn(p2, () => {
    const el = document.querySelector('[data-lock-status]')
    return Boolean(el) && el.getAttribute('data-lock-status') === 'deadlock'
  }, null, 6500)
  await sleep(350)
  const dl = await p2.evaluate(() => {
    const t = document.querySelector('[data-lock-telemetry]')
    return {
      tab: (document.querySelector('[data-demo-tab][aria-selected="true"]') || { getAttribute: () => null }).getAttribute('data-demo-tab'),
      panel: (document.querySelector('[data-lab-panel]') || { getAttribute: () => null }).getAttribute('data-lab-panel'),
      telemetry: t ? (t.textContent || '').replace(/\s+/g, ' ').trim() : '',
    }
  })
  assert(dlOk, '?demo=lock 深链自动启动 Lab01 并落定 DEADLOCK')
  assert(dl.tab === 'lock' && dl.panel === 'lock', '?demo=lock 深链激活 Tab 01 / 面板 lock（实际: ' + dl.tab + ' / ' + dl.panel + '）')
  assert(dl.telemetry.includes('T1 等待 driver:B') && dl.telemetry.includes('DEADLOCK'), '?demo=lock 深链遥测为死锁态（实际: ' + dl.telemetry + '）')

  // —— workbench:demo 事件（对象与字符串两种 detail）
  await p2.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 30000 })
  await sleep(900)
  await p2.evaluate(() => { window.dispatchEvent(new CustomEvent('workbench:demo', { detail: { tab: 'lock' } })) })
  const ev1 = await waitFn(p2, () => {
    const el = document.querySelector('[data-lock-status]')
    return Boolean(el) && el.getAttribute('data-lock-status') === 'deadlock'
  }, null, 6500)
  await sleep(300)
  const ev1Tab = await p2.evaluate(() => (document.querySelector('[data-demo-tab][aria-selected="true"]') || { getAttribute: () => null }).getAttribute('data-demo-tab'))
  assert(ev1 === true && ev1Tab === 'lock', 'workbench:demo {tab:"lock"} 事件触发 Lab01 死锁并切 Tab 01（实际: ' + ev1 + ' / ' + ev1Tab + '）')
  await p2.evaluate(() => { window.dispatchEvent(new CustomEvent('workbench:demo', { detail: 'sandbox' })) })
  const ev2 = await waitFn(p2, () => {
    const el = document.querySelector('[data-sandbox-state]')
    return Boolean(el) && el.getAttribute('data-sandbox-state') === 'blocked'
  }, null, 5500)
  await sleep(250)
  const ev2Tab = await p2.evaluate(() => (document.querySelector('[data-demo-tab][aria-selected="true"]') || { getAttribute: () => null }).getAttribute('data-demo-tab'))
  assert(ev2 === true && ev2Tab === 'sandbox', 'workbench:demo "sandbox" 字符串事件触发 Lab04 拦截并切 Tab 04（实际: ' + ev2 + ' / ' + ev2Tab + '）')
  await ctx2.close()

  // —— 移动端 375：页签 2×2、无横向溢出
  const ctx3 = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
  const p3 = await ctx3.newPage()
  watchErrors(p3, bucket)
  await p3.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 30000 })
  await p3.waitForSelector('h1', { timeout: 8000 }).catch(() => {})
  await settle(p3)
  const mob = await p3.evaluate(() => {
    const tabs = Array.from(document.querySelectorAll('[data-demo-tab]')).map((b) => { const r = b.getBoundingClientRect(); return { v: b.getAttribute('data-demo-tab'), left: Math.round(r.left), top: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } })
    return { tabs, sw: document.documentElement.scrollWidth, iw: window.innerWidth, bodySw: document.body.scrollWidth }
  })
  const tops = Array.from(new Set(mob.tabs.map((t) => Math.round(t.top / 8)))).length
  const rows = {}
  for (const t of mob.tabs) { const k = Math.round(t.top / 8); rows[k] = (rows[k] || 0) + 1 }
  const rowSizes = Object.values(rows)
  assert(mob.tabs.length === 4, '375 宽工作台仍为 4 个页签（实际: ' + mob.tabs.length + '）')
  assert(tops === 2 && rowSizes.length === 2 && rowSizes.every((n) => n === 2), '375 页签排成 2×2 网格（实际行分布: ' + JSON.stringify(rows) + '）')
  assert(mob.sw <= mob.iw + 1 && mob.bodySw <= mob.iw + 1, '375 首页无横向溢出（scrollWidth=' + mob.sw + ' / body=' + mob.bodySw + ' / innerWidth=' + mob.iw + '）')
  await shot(p3, 'home-mobile-375.png')
  await ctx3.close()

  assert(bucket.length === 0, '首页流程控制台无 error/pageerror（实际: ' + (bucket.slice(0, 3).join(' | ') || '无') + '）')
  endSection('home')
  return 'PASS'
}


/* ============================================================================
 * 6. 案卷：裁决卡、4 视窗、通览、深链、蓝图、架构与打印
 * ========================================================================== */
async function paneState(page) {
  return page.evaluate(() => Array.from(document.querySelectorAll('[data-detail-pane]')).map((el) => {
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    return { v: el.getAttribute('data-detail-pane'), vis: r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden', h: Math.round(r.height) }
  }))
}

async function detailSection(browser) {
  section('detail', '案卷：裁决卡、4 视窗、通览、深链、蓝图、架构与打印')
  const bucket = []
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await mockClipboard(ctx)
  const page = await ctx.newPage()
  watchErrors(page, bucket)
  const detailMetrics = {}
  const TAB_VALUES = ['challenges', 'blueprints', 'architecture', 'interview']
  // 单独运行 --only=detail 时 static 未执行，这里直接从 md 派生期望计数，保证 section 自洽
  if (!metrics.challengeCounts || !metrics.blueprintCounts) {
    const cc = {}; const bc = {}
    for (const slug of PROJECT_SLUGS) {
      const f = path.resolve(ROOT, 'src/content/projects', slug + '.md')
      if (!existsSync(f)) continue
      const parsed = matter(readFileSync(f, 'utf8'))
      cc[slug] = (String(parsed.content).match(/^## 难点/gm) || []).length
      bc[slug] = Array.isArray(parsed.data.codeBlueprints) ? parsed.data.codeBlueprints.length : 0
    }
    metrics.challengeCounts = cc
    metrics.blueprintCounts = bc
  }

  for (const slug of PROJECT_SLUGS) {
    const meta = PROJECT_META[slug]
    const route = '/projects/' + slug
    await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 30000 })
    await page.waitForSelector('[data-verdict-card]', { timeout: 8000 }).catch(() => {})
    await settle(page)
    await page.evaluate(() => window.scrollTo(0, 0))
    await sleep(380)
    const dm = {}
    detailMetrics[slug] = dm

    // —— 裁决卡：CASE / 标题 / 副标 / 3 约束 / ProjectCover / 胶片
    const v = await page.evaluate(() => {
      const card = document.querySelector('[data-verdict-card]')
      if (!card) return null
      const q = (s) => card.querySelector(s)
      return {
        text: (card.textContent || '').replace(/\s+/g, ' ').trim(),
        caseText: (q('.verdict__case') || {}).textContent || '',
        title: (q('.verdict__title') || {}).textContent || '',
        subtitle: (q('.verdict__subtitle') || {}).textContent || '',
        constraints: Array.from(card.querySelectorAll('.verdict__constraint')).map((li) => ({
          label: ((li.querySelector('.verdict__constraint-label') || {}).textContent || '').trim(),
          text: ((li.querySelector('.verdict__constraint-text') || {}).textContent || '').trim(),
        })),
        cover: Boolean(card.querySelector('.verdict__media .cover__trigger, .verdict__media [data-tilt-frame], .verdict__media img')),
        film: card.querySelectorAll('.verdict__media .filmstrip__item').length,
      }
    })
    assert(Boolean(v), '[' + slug + '] 裁决卡 [data-verdict-card] 存在')
    if (v) {
      assert(norm(v.caseText).includes(meta.caseCode), '[' + slug + '] 裁决卡 CASE 编号为 ' + meta.caseCode + '（实际: ' + norm(v.caseText) + '）')
      assert(norm(v.title) === meta.title, '[' + slug + '] 裁决卡标题为 md 标题「' + meta.title + '」（实际: ' + norm(v.title) + '）')
      const sub = norm(v.subtitle)
      assert(sub === meta.subtitle, '[' + slug + '] 裁决卡副标与 §3 C 原句一致（实际: ' + sub + '）')
      assert(sub.replace(/\s/g, '').length <= 26, '[' + slug + '] 副标去空白 ≤26 字（实际: ' + sub.replace(/\s/g, '').length + '）')
      assert(v.constraints.length === 3, '[' + slug + '] 裁决卡 3 条约束（实际: ' + v.constraints.length + '）')
      v.constraints.forEach((c, i) => {
        const t = c.text.replace(/\s/g, '')
        assert(Boolean(c.label) && Boolean(c.text), '[' + slug + '] 约束 #' + (i + 1) + ' 有标签与文本')
        assert(t.length > 0 && t.length <= 20, '[' + slug + '] 约束 #' + (i + 1) + ' 文本去空白 ≤20 字（实际: ' + t.length + ' / ' + c.text + '）')
      })
      assert(v.cover, '[' + slug + '] 裁决卡右列含 ProjectCover 主图')
      assert(v.film >= 2, '[' + slug + '] 裁决卡含胶片缩略图（.filmstrip__item ≥2，实际: ' + v.film + '）')
      assert(!/P99|QPS|延迟|吞吐|可用性|SLA/.test(v.text), '[' + slug + '] 裁决卡不含旧 180 字段式指标')
      dm.verdict = { sub: sub.length, constraints: v.constraints.map((c) => c.text.replace(/\s/g, '').length) }
    }

    // —— Rail：返回/演练/源码/通览展开，无旧 metrics
    const rail = await page.evaluate(() => {
      const el = document.querySelector('[data-detail-rail]')
      if (!el) return null
      const controls = Array.from(el.querySelectorAll('a.rail-btn, button.rail-btn'))
      return {
        text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
        controls: controls.map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim()),
        metrics: el.querySelectorAll('.rail-metric, .rail-metrics, [data-rail-metric], .detail-rail__metric').length,
        visible: el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0,
      }
    })
    assert(Boolean(rail), '[' + slug + '] Rail [data-detail-rail] 存在')
    if (rail) {
      const rt = compact(rail.text)
      for (const kw of ['返回', '演练', '源码', '通览展开']) assert(rt.includes(kw), '[' + slug + '] Rail 含「' + kw + '」（实际: ' + rail.text + '）')
      assert(rail.controls.length === 4, '[' + slug + '] Rail 恰 4 个操作（返回/演练/源码/通览展开，实际: ' + rail.controls.length + ' → ' + rail.controls.join(' | ') + '）')
      assert(rail.metrics === 0, '[' + slug + '] Rail 无旧 metrics 节点（实际: ' + rail.metrics + '）')
      assert(rt.length <= 30, '[' + slug + '] Rail 文案精简（无旧读数堆叠，compact 实际 ' + rt.length + ' 字: ' + rail.text + '）')
      assert(rail.visible, '[' + slug + '] Rail 可见')
    }

    // —— 默认高度：1280 宽 ≤1700px（默认 Tab 01、无 hash）
    const hm = await page.evaluate(() => ({
      doc: document.documentElement.scrollHeight,
      body: document.body.scrollHeight,
      main: Math.round((document.querySelector('[data-detail-main]') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height),
      vh: window.innerHeight,
    }))
    dm.height = hm
    assert(hm.doc <= 1700, '[' + slug + '] 默认可见主内容（整页 scrollHeight）≤1700px @1280（实际: ' + hm.doc + 'px，main=' + hm.main + 'px）')

    // —— 4 Tab 名称与切换只显示对应 pane
    const tabs = await page.evaluate(() => Array.from(document.querySelectorAll('[data-detail-tab]')).map((b) => ({
      v: b.getAttribute('data-detail-tab'), t: (b.textContent || '').replace(/\s+/g, ' ').trim(), sel: b.getAttribute('aria-selected'),
    })))
    const tv = tabs.map((x) => x.v)
    assert(tabs.length === 4 && TAB_VALUES.every((x) => tv.includes(x)), '[' + slug + '] 4 个 [data-detail-tab] 取值 challenges/blueprints/architecture/interview（实际: ' + tv.join(',') + '）')
    for (const [v0, lab] of [['challenges', '01'], ['blueprints', '02'], ['architecture', '03'], ['interview', '04']]) {
      const t = tabs.find((x) => x.v === v0)
      assert(Boolean(t) && t.t.includes(lab), '[' + slug + '] Tab ' + v0 + ' 标签含编号 ' + lab + '（实际: ' + (t ? t.t : '缺失') + '）')
    }
    assert(tabs.find((x) => x.v === 'challenges').t.includes('核心难点') && tabs.find((x) => x.v === 'blueprints').t.includes('源码蓝图') && tabs.find((x) => x.v === 'architecture').t.includes('分层架构') && tabs.find((x) => x.v === 'interview').t.includes('面试追问'), '[' + slug + '] 4 Tab 标签为 01 核心难点 / 02 源码蓝图 / 03 分层架构 / 04 面试追问（实际: ' + tabs.map((x) => x.t).join(' | ') + '）')
    let ps = await paneState(page)
    assert(ps.length === 4, '[' + slug + '] 4 个 [data-detail-pane] 节点（实际: ' + ps.length + '）')
    assert(ps.filter((x) => x.vis).length === 1 && ps.find((x) => x.vis && x.v === 'challenges'), '[' + slug + '] 默认仅显示 01 核心难点 pane（实际可见: ' + ps.filter((x) => x.vis).map((x) => x.v).join(',') + '）')

    // —— 01 核心难点：数量、默认展开、问题/解法/结果 ≤45、复制链接
    const ch = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('[data-challenge-card]'))
      return cards.map((c) => {
        const body = c.querySelector('.challenge-card__body')
        const parts = Array.from(c.querySelectorAll('.challenge-part')).map((p) => ({
          kind: (p.className.match(/challenge-part--(\w+)/) || [])[1] || '',
          label: ((p.querySelector('.challenge-part__label') || {}).textContent || '').trim(),
          text: ((p.querySelector('.challenge-part__content') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
        }))
        return {
          id: c.id, open: c.classList.contains('is-open'),
          expanded: ((c.querySelector('.challenge-card__toggle') || {}).getAttribute || (() => null)) ? c.querySelector('.challenge-card__toggle').getAttribute('aria-expanded') : null,
          bodyH: body ? Math.round(body.getBoundingClientRect().height) : 0,
          title: ((c.querySelector('.challenge-card__title') || {}).textContent || '').trim(),
          parts,
        }
      })
    })
    const expectCh = (metrics.challengeCounts && metrics.challengeCounts[slug]) || 0
    assert(expectCh >= 2, '[' + slug + '] md 难点数量 ≥2（实际: ' + expectCh + '）')
    assert(ch.length === expectCh, '[' + slug + '] 页面难点卡数量与 md 一致（期望 ' + expectCh + '，实际 ' + ch.length + '）')
    dm.challenges = ch.length
    assert(ch.length > 0 && ch[0].open && ch[0].bodyH > 24, '[' + slug + '] 默认展开第 1 个难点（实际: open=' + (ch[0] && ch[0].open) + ' bodyH=' + (ch[0] && ch[0].bodyH) + '）')
    ch.forEach((c, i) => {
      assert(Boolean(c.title), '[' + slug + '] 难点 #' + (i + 1) + ' 有标题')
      const labels = c.parts.map((p) => p.label)
      assert(c.parts.length === 3 && labels[0] === '问题' && labels[1] === '解法' && labels[2] === '结果', '[' + slug + '] 难点 #' + (i + 1) + ' 三段标签为 问题/解法/结果（实际: ' + labels.join('/') + '）')
      c.parts.forEach((p) => {
        const t = p.text.replace(/\s/g, '')
        assert(t.length > 0 && t.length <= 45, '[' + slug + '] 难点 #' + (i + 1) + ' ' + p.label + ' 去空白 ≤45 字（实际: ' + t.length + ' → ' + p.text.slice(0, 50) + '）')
      })
    })
    if (ch.length > 1) {
      assert(!ch[1].open && ch[1].bodyH < 30, '[' + slug + '] 非首条难点默认收起（card2 open=' + ch[1].open + ' bodyH=' + ch[1].bodyH + '）')
    }

    // —— 02 源码蓝图：全部蓝图 + 高亮行数 = md 合计 = 4
    await page.click('[data-detail-tab="blueprints"]')
    await sleep(420)
    ps = await paneState(page)
    assert(ps.filter((x) => x.vis).length === 1 && ps.find((x) => x.vis && x.v === 'blueprints'), '[' + slug + '] 切到 02 源码蓝图：仅 blueprints pane 可见（实际可见: ' + ps.filter((x) => x.vis).map((x) => x.v).join(',') + '）')
    const bp = await page.evaluate(() => {
      const pane = document.querySelector('[data-detail-pane="blueprints"]')
      const figs = pane ? Array.from(pane.querySelectorAll('.blueprint')) : []
      const hls = pane ? Array.from(pane.querySelectorAll('.blueprint-line--hl')) : []
      return {
        figs: figs.length,
        titles: figs.map((f) => ((f.querySelector('.blueprint__title') || {}).textContent || '').trim()),
        hl: hls.length,
        hlStyle: hls.length ? (() => { const cs = getComputedStyle(hls[0]); return { borderLeft: cs.borderLeftWidth + ' ' + cs.borderLeftStyle + ' ' + cs.borderLeftColor, bg: cs.backgroundColor } })() : null,
        hlAllStyled: hls.every((el) => { const cs = getComputedStyle(el); return parseFloat(cs.borderLeftWidth) > 0 && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' }),
      }
    })
    const expectBp = (metrics.blueprintCounts && metrics.blueprintCounts[slug]) || 1
    const expectHl = (metrics.highlightTotals && metrics.highlightTotals[slug]) || 4
    assert(bp.figs === expectBp, '[' + slug + '] 源码蓝图块数与 md 一致（期望 ' + expectBp + '，实际 ' + bp.figs + '）')
    assert(bp.hl === expectHl && bp.hl === 4, '[' + slug + '] .blueprint-line--hl 数量 = md 高亮行合计 = 4（实际: ' + bp.hl + '）')
    assert(bp.hlAllStyled, '[' + slug + '] 高亮行可见左标条 + 微底色（border-left>0 且背景非透明；首行: ' + (bp.hlStyle ? bp.hlStyle.borderLeft + ' / ' + bp.hlStyle.bg : '无') + '）')
    dm.blueprints = { blocks: bp.figs, hl: bp.hl, titles: bp.titles }

    // —— 03 分层架构：正常脉冲 / 故障注入切换
    await page.click('[data-detail-tab="architecture"]')
    await sleep(500)
    ps = await paneState(page)
    assert(ps.filter((x) => x.vis).length === 1 && ps.find((x) => x.vis && x.v === 'architecture'), '[' + slug + '] 切到 03 分层架构：仅 architecture pane 可见（实际可见: ' + ps.filter((x) => x.vis).map((x) => x.v).join(',') + '）')
    const archModes = await page.evaluate(() => Array.from(document.querySelectorAll('[data-detail-pane="architecture"] [data-arch-mode]')).map((b) => ({ m: b.getAttribute('data-arch-mode'), t: (b.textContent || '').replace(/\s+/g, ' ').trim(), p: b.getAttribute('aria-pressed') })))
    assert(archModes.length === 2 && archModes.some((x) => x.m === 'normal') && archModes.some((x) => x.m === 'fault'), '[' + slug + '] 架构图 2 个切换按钮 data-arch-mode=normal|fault（实际: ' + archModes.map((x) => x.m).join(',') + '）')
    assert(archModes.find((x) => x.m === 'normal').t.includes('正常脉冲') && archModes.find((x) => x.m === 'fault').t.includes('故障注入'), '[' + slug + '] 架构图按钮文案为 正常脉冲 / 故障注入（实际: ' + archModes.map((x) => x.t).join(' | ') + '）')
    const archNormal = await page.evaluate(() => {
      const pane = document.querySelector('[data-detail-pane="architecture"]')
      const n = pane ? pane.querySelector('[data-arch-state="normal"]') : null
      const f = pane ? pane.querySelector('[data-arch-state="fault"]') : null
      const vis = (el) => Boolean(el) && el.getBoundingClientRect().height > 0 && getComputedStyle(el).display !== 'none'
      return { normalVis: vis(n), faultVis: vis(f), normalText: n ? (n.textContent || '').replace(/\s+/g, ' ').trim() : '', pressed: (pane ? pane.querySelector('[data-arch-mode="normal"]') : { getAttribute: () => null }) ? pane.querySelector('[data-arch-mode="normal"]').getAttribute('aria-pressed') : null }
    })
    assert(archNormal.normalVis && !archNormal.faultVis, '[' + slug + '] 架构图默认正常脉冲态（normal state 可见、fault 不可见；实际: ' + archNormal.normalVis + ' / ' + archNormal.faultVis + '）')
    assert(archNormal.pressed === 'true', '[' + slug + '] 默认「正常脉冲」按钮 aria-pressed="true"（实际: ' + archNormal.pressed + '）')
    await page.click('[data-detail-pane="architecture"] [data-arch-mode="fault"]')
    await sleep(650)
    const archFault = await page.evaluate(() => {
      const pane = document.querySelector('[data-detail-pane="architecture"]')
      const n = pane ? pane.querySelector('[data-arch-state="normal"]') : null
      const f = pane ? pane.querySelector('[data-arch-state="fault"]') : null
      const vis = (el) => Boolean(el) && el.getBoundingClientRect().height > 0 && getComputedStyle(el).display !== 'none'
      return {
        normalVis: vis(n), faultVis: vis(f),
        faultText: f ? (f.textContent || '').replace(/\s+/g, ' ').trim() : '',
        pressedFault: (pane ? pane.querySelector('[data-arch-mode="fault"]') : { getAttribute: () => null }) ? pane.querySelector('[data-arch-mode="fault"]').getAttribute('aria-pressed') : null,
        pressedNormal: (pane ? pane.querySelector('[data-arch-mode="normal"]') : { getAttribute: () => null }) ? pane.querySelector('[data-arch-mode="normal"]').getAttribute('aria-pressed') : null,
      }
    })
    assert(archFault.faultVis && !archFault.normalVis, '[' + slug + '] 点击故障注入：仅 fault 状态可见（实际: fault=' + archFault.faultVis + ' normal=' + archFault.normalVis + '）')
    assert(archFault.pressedFault === 'true' && archFault.pressedNormal === 'false', '[' + slug + '] 故障注入按钮 aria-pressed 切换（实际: fault=' + archFault.pressedFault + ' normal=' + archFault.pressedNormal + '）')
    assert(archFault.faultText.length > 8, '[' + slug + '] 故障注入后显示故障说明（实际: ' + archFault.faultText.slice(0, 40) + '）')
    dm.arch = { normal: archNormal.normalText.slice(0, 30), fault: archFault.faultText.slice(0, 40) }
    if (slug === 'jiangnan-travel') {
      await shot(page, 'detail-arch-fault-1280.png', { fullPage: false })
    }
    await page.click('[data-detail-pane="architecture"] [data-arch-mode="normal"]')
    await sleep(450)

    // —— 04 面试追问：默认收起、tldr 可见 ≤18、展开显示答法/诚实边界
    await page.click('[data-detail-tab="interview"]')
    await sleep(520)
    ps = await paneState(page)
    assert(ps.filter((x) => x.vis).length === 1 && ps.find((x) => x.vis && x.v === 'interview'), '[' + slug + '] 切到 04 面试追问：仅 interview pane 可见（实际可见: ' + ps.filter((x) => x.vis).map((x) => x.v).join(',') + '）')
    const iv = await page.evaluate(() => {
      const pane = document.querySelector('[data-detail-pane="interview"]')
      const cards = pane ? Array.from(pane.querySelectorAll('.interview-card')) : []
      const vis = (el) => Boolean(el) && el.getBoundingClientRect().height > 0 && getComputedStyle(el).display !== 'none'
      return cards.map((c) => {
        const tldr = c.querySelector('[data-interview-tldr], .interview-card__tldr')
        const tldrText = tldr ? ((tldr.querySelector('.interview-card__tldr-text') || tldr).textContent || '').replace(/\s+/g, ' ').trim() : ''
        const body = c.querySelector('.interview-card__body')
        return {
          id: c.id, open: c.classList.contains('is-open'),
          expanded: (c.querySelector('.interview-card__toggle') || { getAttribute: () => null }) ? c.querySelector('.interview-card__toggle').getAttribute('aria-expanded') : null,
          tldrVisible: vis(tldr), tldrText,
          bodyVis: vis(body),
          toggleText: ((c.querySelector('.interview-card__toggle') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
        }
      })
    })
    assert(iv.length === 3, '[' + slug + '] 面试追问 3 条（实际: ' + iv.length + '）')
    iv.forEach((c, i) => {
      assert(!c.open && c.expanded === 'false' && !c.bodyVis, '[' + slug + '] 追问 #' + (i + 1) + ' 默认收起（open=' + c.open + ' expanded=' + c.expanded + ' bodyVis=' + c.bodyVis + '）')
      assert(c.tldrVisible, '[' + slug + '] 追问 #' + (i + 1) + ' 收起时 tldr 可见')
      const t = c.tldrText.replace(/\s/g, '')
      assert(t.length > 0 && t.length <= 18, '[' + slug + '] 追问 #' + (i + 1) + ' tldr 去空白 ≤18 字（实际: ' + t.length + ' → ' + c.tldrText + '）')
    })
    dm.tldrs = iv.map((c) => c.tldrText)
    await page.locator('[data-detail-pane="interview"] .interview-card__toggle').first().click()
    await sleep(520)
    const ivOpen = await page.evaluate(() => {
      const pane = document.querySelector('[data-detail-pane="interview"]')
      const cards = pane ? Array.from(pane.querySelectorAll('.interview-card')) : []
      const vis = (el) => Boolean(el) && el.getBoundingClientRect().height > 0 && getComputedStyle(el).display !== 'none'
      const c0 = cards[0]
      const body = c0 ? c0.querySelector('.interview-card__body') : null
      return {
        open: c0 ? c0.classList.contains('is-open') : false,
        expanded: c0 ? c0.querySelector('.interview-card__toggle').getAttribute('aria-expanded') : null,
        bodyVis: vis(body),
        bodyText: body ? (body.textContent || '').replace(/\s+/g, ' ').trim() : '',
        othersClosed: cards.slice(1).every((c) => !c.classList.contains('is-open')),
      }
    })
    assert(ivOpen.open && ivOpen.expanded === 'true' && ivOpen.bodyVis, '[' + slug + '] 点击追问 #1 展开（open=' + ivOpen.open + ' expanded=' + ivOpen.expanded + ' bodyVis=' + ivOpen.bodyVis + '）')
    assert(ivOpen.bodyText.includes('答法') && ivOpen.bodyText.includes('诚实边界'), '[' + slug + '] 追问展开显示 答法 / 诚实边界（实际: ' + ivOpen.bodyText.slice(0, 60) + '）')
    assert(ivOpen.othersClosed, '[' + slug + '] 展开追问 #1 时其余仍收起')
    await page.locator('[data-detail-pane="interview"] .interview-card__toggle').first().click()
    await sleep(380)

    // —— 回到 01：默认难点仍展开，复制链接写 #challenge-N
    await page.click('[data-detail-tab="challenges"]')
    await sleep(420)
    ps = await paneState(page)
    assert(ps.filter((x) => x.vis).length === 1 && ps.find((x) => x.vis && x.v === 'challenges'), '[' + slug + '] 切回 01：仅 challenges pane 可见')
    await page.locator('[data-challenge-card] .challenge-copy').first().click()
    await sleep(450)
    const copiedLink = await page.evaluate(() => (window.__copied || []).slice())
    assert(copiedLink.some((t) => t.includes('/projects/' + slug + '#challenge-1')), '[' + slug + '] 难点「复制链接」写入含 /projects/' + slug + '#challenge-1 的链接（实际: ' + JSON.stringify(copiedLink.slice(-2)) + '）')

    // —— 通览展开：4 区同时出现 + 边界与下一步
    const ovBefore = await page.evaluate(() => {
      const b = document.querySelector('[data-overview-toggle]')
      return b ? b.getAttribute('aria-pressed') : null
    })
    assert(ovBefore === 'false', '[' + slug + '] 通览按钮默认 aria-pressed="false"（实际: ' + ovBefore + '）')
    await page.click('[data-overview-toggle]')
    await sleep(650)
    const ov = await page.evaluate(() => {
      const b = document.querySelector('[data-overview-toggle]')
      const panes = Array.from(document.querySelectorAll('[data-detail-pane]'))
      const vis = (el) => Boolean(el) && el.getBoundingClientRect().height > 0 && getComputedStyle(el).display !== 'none'
      const outro = document.querySelector('[data-detail-outro], .detail__outro')
      return {
        pressed: b ? b.getAttribute('aria-pressed') : null,
        paneVis: panes.filter(vis).map((el) => el.getAttribute('data-detail-pane')),
        outroVis: vis(outro), outroText: outro ? (outro.textContent || '').replace(/\s+/g, ' ').trim() : '',
      }
    })
    assert(ov.pressed === 'true', '[' + slug + '] 通览展开后 aria-pressed="true"（实际: ' + ov.pressed + '）')
    assert(ov.paneVis.length === 4, '[' + slug + '] 通览展开同时显示 4 区内容（实际可见 pane: ' + ov.paneVis.join(',') + '）')
    assert(ov.outroVis && ov.outroText.includes('边界') && ov.outroText.includes('下一步'), '[' + slug + '] 通览展开显示「边界与下一步」（实际: ' + ov.outroText.slice(0, 60) + '）')
    if (slug === 'jiangnan-travel') await shot(page, 'detail-overview-1280.png')
    await page.click('[data-overview-toggle]')
    await sleep(550)
    ps = await paneState(page)
    const ovOff = await page.evaluate(() => {
      const b = document.querySelector('[data-overview-toggle]')
      return b ? b.getAttribute('aria-pressed') : null
    })
    assert(ovOff === 'false' && ps.filter((x) => x.vis).length === 1, '[' + slug + '] 再点通览收起：aria-pressed="false" 且仅 1 个 pane 可见（实际: ' + ovOff + ' / ' + ps.filter((x) => x.vis).map((x) => x.v).join(',') + '）')

    // —— 灯箱：打开 / 100%↔200% / Esc 关闭
    await page.evaluate(() => window.scrollTo(0, 0))
    await sleep(350)
    await page.locator('[data-verdict-card] .cover__trigger').first().click()
    await page.waitForSelector('.lightbox', { state: 'visible', timeout: 4000 }).catch(() => {})
    await sleep(550)
    const lb1 = await page.evaluate(() => {
      const lb = document.querySelector('.lightbox')
      const fig = document.querySelector('.lightbox__figure')
      const z = document.querySelector('.lightbox__zoom-target')
      return {
        vis: Boolean(lb) && lb.getBoundingClientRect().height > 0, role: lb ? lb.getAttribute('role') : null,
        zoomed: Boolean(fig && fig.classList.contains('is-zoomed')),
        zoomLabel: z ? z.getAttribute('aria-label') : null,
        dialogVisible: lb ? getComputedStyle(lb).display !== 'none' : false,
      }
    })
    assert(lb1.vis && lb1.role === 'dialog', '[' + slug + '] 点击封面打开灯箱（.lightbox[role=dialog] 可见；实际: ' + JSON.stringify(lb1) + '）')
    if (slug === 'jiangnan-travel') await shot(page, 'detail-lightbox-1280.png', { fullPage: false })
    await page.click('.lightbox__zoom-btn')
    await sleep(500)
    const lb2 = await page.evaluate(() => {
      const fig = document.querySelector('.lightbox__figure')
      const z = document.querySelector('.lightbox__zoom-target')
      return { zoomed: Boolean(fig && fig.classList.contains('is-zoomed')), label: z ? z.getAttribute('aria-label') : null }
    })
    assert(lb2.zoomed && (lb2.label || '').includes('100%'), '[' + slug + '] 灯箱点击放大到 200%：figure.is-zoomed 且 aria-label 含「切换到 100% 视图」（实际: zoomed=' + lb2.zoomed + ' label=' + lb2.label + '）')
    await page.click('.lightbox__zoom-btn')
    await sleep(450)
    const lb3 = await page.evaluate(() => {
      const fig = document.querySelector('.lightbox__figure')
      const z = document.querySelector('.lightbox__zoom-target')
      return { zoomed: Boolean(fig && fig.classList.contains('is-zoomed')), label: z ? z.getAttribute('aria-label') : null }
    })
    assert(!lb3.zoomed && (lb3.label || '').includes('200%'), '[' + slug + '] 灯箱再次点击回到 100%：is-zoomed 移除且 aria-label 含「200%」（实际: zoomed=' + lb3.zoomed + ' label=' + lb3.label + '）')
    await page.keyboard.press('Escape')
    await sleep(500)
    const lbClosed = await page.evaluate(() => {
      const lb = document.querySelector('.lightbox')
      if (!lb) return true
      const cs = getComputedStyle(lb)
      return cs.display === 'none' || cs.visibility === 'hidden' || lb.getBoundingClientRect().height === 0
    })
    assert(lbClosed, '[' + slug + '] Esc 关闭灯箱')

    // —— #challenge-N 深链：新页直达，切 01、展开目标、保留 hash
    const dp = await ctx.newPage()
    watchErrors(dp, bucket)
    await dp.goto(BASE + route + '#challenge-2', { waitUntil: 'networkidle', timeout: 30000 })
    await dp.waitForSelector('[data-verdict-card]', { timeout: 8000 }).catch(() => {})
    await dp.waitForTimeout(1500)
    const dl = await dp.evaluate(() => {
      const target = document.querySelector('#challenge-2')
      const body = target ? target.querySelector('.challenge-card__body') : null
      const panes = Array.from(document.querySelectorAll('[data-detail-pane]')).map((el) => ({ v: el.getAttribute('data-detail-pane'), vis: el.getBoundingClientRect().height > 0 && getComputedStyle(el).display !== 'none' }))
      const r = target ? target.getBoundingClientRect() : null
      return {
        hash: location.hash, targetOpen: target ? target.classList.contains('is-open') : false,
        targetExpanded: target ? target.querySelector('.challenge-card__toggle').getAttribute('aria-expanded') : null,
        bodyH: body ? Math.round(body.getBoundingClientRect().height) : 0,
        top: r ? Math.round(r.top) : null,
        visPanes: panes.filter((p) => p.vis).map((p) => p.v),
      }
    })
    assert(dl.hash === '#challenge-2', '[' + slug + '] 深链 #challenge-2：hash 保留（实际: ' + dl.hash + '）')
    assert(dl.targetOpen && dl.targetExpanded === 'true' && dl.bodyH > 24, '[' + slug + '] 深链 #challenge-2：目标难点展开（open=' + dl.targetOpen + ' expanded=' + dl.targetExpanded + ' bodyH=' + dl.bodyH + '）')
    assert(dl.visPanes.length === 1 && dl.visPanes[0] === 'challenges', '[' + slug + '] 深链 #challenge-2：切到 01 核心难点（实际可见: ' + dl.visPanes.join(',') + '）')
    assert(dl.top !== null && dl.top >= -80 && dl.top <= 900, '[' + slug + '] 深链 #challenge-2：目标滚入视口（rect.top=' + dl.top + '，范围 -80..900）')
    await dp.close()

    // —— 打印：4 视窗 + 折叠难点全部可见、白底黑字、rail/按钮隐藏
    await page.evaluate(() => window.scrollTo(0, 0))
    await sleep(350)
    await page.emulateMedia({ media: 'print' })
    await sleep(650)
    const pr = await page.evaluate(() => {
      const panes = Array.from(document.querySelectorAll('[data-detail-pane]'))
      const vis = (el) => Boolean(el) && el.getBoundingClientRect().height > 0 && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden'
      const bodies = Array.from(document.querySelectorAll('.challenge-card__body')).map((b) => ({ h: Math.round(b.getBoundingClientRect().height), disp: getComputedStyle(b).display }))
      const rail = document.querySelector('[data-detail-rail]')
      const tabs = document.querySelector('.detail__tabs')
      const rcs = rail ? getComputedStyle(rail) : null
      const tcs = tabs ? getComputedStyle(tabs) : null
      const bgOf = (el) => el ? getComputedStyle(el).backgroundColor : ''
      const bodyBg = bgOf(document.body)
      const htmlBg = bgOf(document.documentElement)
      const main = document.querySelector('[data-detail-main]') || document.body
      const mainCs = getComputedStyle(main)
      const outro = document.querySelector('[data-detail-outro], .detail__outro')
      const hls = Array.from(document.querySelectorAll('.blueprint-line--hl')).filter(vis)
      const flowBar = document.querySelector('.arch__flow-bar')
      return {
        paneVis: panes.filter(vis).map((el) => el.getAttribute('data-detail-pane')),
        hlVis: hls.length,
        flowHidden: !flowBar || getComputedStyle(flowBar).display === 'none' || flowBar.getBoundingClientRect().height === 0,
        bodies,
        railHidden: !rail || rcs.display === 'none' || rail.getBoundingClientRect().width === 0 || rcs.visibility === 'hidden',
        tabsHidden: !tabs || tcs.display === 'none' || tabs.getBoundingClientRect().height === 0,
        bodyBg, htmlBg, mainColor: mainCs.color, mainBg: mainCs.backgroundColor,
        outroVis: vis(outro),
      }
    })
    assert(pr.paneVis.length === 4, '[' + slug + '] 打印：4 个视窗全部可见（实际可见: ' + pr.paneVis.join(',') + '）')
    assert(pr.bodies.length === expectCh && pr.bodies.every((b) => b.h > 24), '[' + slug + '] 打印：所有折叠难点正文展开可见（.challenge-card__body 高度 >24；实际: ' + JSON.stringify(pr.bodies) + '）')
    assert(pr.railHidden, '[' + slug + '] 打印：Rail 隐藏（实际: ' + pr.railHidden + '）')
    assert(pr.tabsHidden, '[' + slug + '] 打印：Tab 按钮隐藏（实际: ' + pr.tabsHidden + '）')
    assert(pr.hlVis === 4, '[' + slug + '] 打印：4 条高亮源码行可见（实际: ' + pr.hlVis + '）')
    assert(pr.flowHidden, '[' + slug + '] 打印：架构交互流条隐藏（实际: ' + pr.flowHidden + '）')
    const bg = parseRgb(pr.bodyBg && pr.bodyBg !== 'rgba(0, 0, 0, 0)' ? pr.bodyBg : pr.htmlBg)
    assert(Boolean(bg) && bg.r === 255 && bg.g === 255 && bg.b === 255, '[' + slug + '] 打印：白底（实际 bodyBg=' + pr.bodyBg + ' htmlBg=' + pr.htmlBg + '）')
    const fg = parseRgb(pr.mainColor)
    const cr = fg ? contrastRatio(fg, { r: 255, g: 255, b: 255 }) : 0
    assert(cr >= 7, '[' + slug + '] 打印：黑字对比度 ≥7（实际: ' + cr.toFixed(2) + '，color=' + pr.mainColor + '）')
    if (slug === 'jiangnan-travel') {
      await page.pdf({ path: path.join(SHOT_DIR, 'project-jiangnan-print.pdf'), format: 'A4', printBackground: true, margin: { top: '12mm', bottom: '12mm', left: '10mm', right: '10mm' } })
    }
    await page.emulateMedia({ media: 'screen' })
    await sleep(500)

    // —— 截图（江南：默认全页）
    if (slug === 'jiangnan-travel') {
      await page.evaluate(() => window.scrollTo(0, 0))
      await sleep(350)
      await shot(page, 'detail-jiangnan-1280.png')
    }
  }

  // —— 案卷速审态（江南）：全局 data-brief 生效 + 截图
  await page.goto(BASE + '/projects/jiangnan-travel?mode=brief', { waitUntil: 'networkidle', timeout: 30000 })
  await page.waitForSelector('[data-verdict-card]', { timeout: 8000 }).catch(() => {})
  await settle(page)
  const db = await page.evaluate(() => ({ attr: document.documentElement.getAttribute('data-brief'), pressed: (document.querySelector('[data-brief-toggle]') || { getAttribute: () => null }) ? document.querySelector('[data-brief-toggle]').getAttribute('aria-pressed') : null, url: location.pathname + location.search }))
  assert(db.attr === 'true' && db.pressed === 'true', '案卷速审态：html[data-brief]="true" 且开关 aria-pressed="true"（实际: ' + db.attr + ' / ' + db.pressed + ' / ' + db.url + '）')
  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(300)
  await shot(page, 'detail-jiangnan-brief-1280.png')

  metrics.detail = detailMetrics
  metrics.pdfs = metrics.pdfs || []
  metrics.pdfs.push('project-jiangnan-print.pdf')
  assert(bucket.length === 0, '案卷流程控制台无 error/pageerror（实际: ' + (bucket.slice(0, 3).join(' | ') || '无') + '）')
  await ctx.close()
  endSection('detail')
  return 'PASS'
}


/* ============================================================================
 * 7. 简历：工具栏、视角高亮、字数、30s 骨架与打印
 * ========================================================================== */
async function resumeSection(browser) {
  section('resume', '简历：工具栏、视角高亮、字数、30s 骨架与打印')
  const bucket = []
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await mockClipboard(ctx)
  const page = await ctx.newPage()
  watchErrors(page, bucket)
  await page.goto(BASE + '/resume', { waitUntil: 'networkidle', timeout: 30000 })
  await page.waitForSelector('.resume', { timeout: 8000 }).catch(() => {})
  await settle(page)
  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(380)

  // —— 工具栏：← 首页 / 视角胶囊 / 30s 骨架 / 复制纯文本 / 导出 PDF，无重复邮箱按钮
  const tb = await page.evaluate(() => {
    const el = document.querySelector('.resume__toolbar')
    if (!el) return null
    const btns = Array.from(el.querySelectorAll('a, button')).map((b) => ({ tag: b.tagName.toLowerCase(), text: (b.textContent || '').replace(/\s+/g, ' ').trim(), href: b.getAttribute('href'), pressed: b.getAttribute('aria-pressed'), brief: b.hasAttribute('data-resume-brief-toggle') }))
    const lens = Array.from(el.querySelectorAll('.sliding-pill__item')).map((b) => ({ v: b.getAttribute('data-value'), t: (b.textContent || '').replace(/\s+/g, ' ').trim() }))
    return { text: (el.textContent || '').replace(/\s+/g, ' ').trim(), btns, lens, vis: el.getBoundingClientRect().height > 0 }
  })
  assert(Boolean(tb) && tb.vis, '简历工具栏 .resume__toolbar 可见')
  if (tb) {
    const home = tb.btns.find((b) => b.tag === 'a' && b.href === '/' && b.text.includes('首页'))
    assert(Boolean(home), '工具栏含「← 首页」链接（指向 /；实际按钮: ' + tb.btns.map((b) => b.text).join(' | ') + '）')
    assert(tb.lens.length === 3 && tb.lens.some((x) => x.v === 'all') && tb.lens.some((x) => x.v === 'backend') && tb.lens.some((x) => x.v === 'ai'), '工具栏含 3 视角胶囊 all/backend/ai（实际: ' + tb.lens.map((x) => x.v + ':' + x.t).join(' | ') + '）')
    assert(tb.btns.some((b) => b.brief && b.text.includes('30s 骨架')), '工具栏含「30s 骨架」按钮且带 data-resume-brief-toggle（实际: ' + tb.btns.map((b) => b.text).join(' | ') + '）')
    assert(tb.btns.some((b) => b.text.includes('复制纯文本')), '工具栏含「复制纯文本」按钮')
    assert(tb.btns.some((b) => b.text.includes('导出 PDF')), '工具栏含「导出 PDF」按钮')
    assert(!tb.text.includes('邮箱') && !tb.text.includes('复制自荐'), '工具栏不含重复邮箱/自荐按钮（实际: ' + tb.text + '）')
  }
  const mail = await page.evaluate(() => ({
    mailto: document.querySelectorAll('.resume [href^="mailto:"]').length,
    emailBtns: Array.from(document.querySelectorAll('.resume button')).filter((b) => ((b.getAttribute('aria-label') || '') + (b.textContent || '')).includes('535304334@qq.com') || ((b.getAttribute('aria-label') || '') + (b.textContent || '')).includes('复制邮箱')).length,
    sheetEmail: document.querySelectorAll('.resume .sheet__email').length,
  }))
  assert(mail.mailto === 0, '简历无 mailto 链接（邮箱点击即复制，实际: ' + mail.mailto + '）')
  assert(mail.sheetEmail === 1 && mail.emailBtns === 1, '简历仅 1 个邮箱复制按钮（.sheet__email，无重复；实际: sheetEmail=' + mail.sheetEmail + ', emailBtns=' + mail.emailBtns + '）')

  // —— 邮箱点击复制 + toast / 内联反馈
  await page.click('.resume .sheet__email')
  await sleep(500)
  const copiedMail = await page.evaluate(() => ({ copied: (window.__copied || []).slice(), emailText: (document.querySelector('.resume .sheet__email') || {}).textContent || '' }))
  assert(copiedMail.copied.some((t) => t.includes('535304334@qq.com')), '点击邮箱写入剪贴板 535304334@qq.com（实际: ' + JSON.stringify(copiedMail.copied) + '）')
  const toastMail = norm(await textOf(page, '.resume__toast'))
  assert(toastMail.includes('已复制'), '邮箱复制出现 toast 反馈（.resume__toast 实际: ' + toastMail + '）')
  assert(copiedMail.emailText.includes('已复制'), '邮箱按钮内联反馈含「已复制」（实际: ' + copiedMail.emailText.trim() + '）')
  await sleep(1400)

  // —— 后端视角：提示条与 mark 数一致（21）
  await page.click('.resume__lens .sliding-pill__item[data-value="backend"]')
  await sleep(650)
  const backend = await page.evaluate(() => {
    const root = document.querySelector('.resume')
    const hint = document.querySelector('[data-resume-hint]')
    return {
      lens: root ? root.getAttribute('data-lens') : null,
      hintText: hint ? (hint.textContent || '').replace(/\s+/g, ' ').trim() : '',
      countAttr: hint ? hint.getAttribute('data-resume-highlight-count') : null,
      marks: root ? root.querySelectorAll('mark').length : 0,
      markCls: root ? Array.from(new Set(Array.from(root.querySelectorAll('mark')).map((m) => m.className))).join(',') : '',
    }
  })
  assert(backend.lens === 'backend', '点击「Java 后端」后 .resume[data-lens]="backend"（实际: ' + backend.lens + '）')
  assert(backend.hintText.includes('后端视角 · 21 处高亮'), '提示条文案为「后端视角 · 21 处高亮」（实际: ' + backend.hintText + '）')
  assert(backend.countAttr === '21', 'data-resume-highlight-count="21"（实际: ' + backend.countAttr + '）')
  assert(backend.marks === 21, '后端视角 DOM mark 数 = 21，与提示条一致（实际: ' + backend.marks + '）')
  assert(Number(backend.countAttr) === backend.marks, '提示条计数与 DOM mark 数一致（' + backend.countAttr + ' vs ' + backend.marks + '）')
  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(300)
  await shot(page, 'resume-backend-1280.png')

  // —— AI 视角：提示条计数与 marks 一致（动态）
  await page.click('.resume__lens .sliding-pill__item[data-value="ai"]')
  await sleep(700)
  const aiLens = await page.evaluate(() => {
    const root = document.querySelector('.resume')
    const hint = document.querySelector('[data-resume-hint]')
    return {
      lens: root ? root.getAttribute('data-lens') : null,
      hintText: hint ? (hint.textContent || '').replace(/\s+/g, ' ').trim() : '',
      countAttr: hint ? hint.getAttribute('data-resume-highlight-count') : null,
      marks: root ? root.querySelectorAll('mark').length : 0,
    }
  })
  assert(aiLens.lens === 'ai' && /AI 视角 · \d+ 处高亮/.test(aiLens.hintText), 'AI 视角提示条为「AI 视角 · N 处高亮」（实际: ' + aiLens.hintText + '）')
  assert(Number(aiLens.countAttr) === aiLens.marks && aiLens.marks > 21, 'AI 视角提示条计数 = DOM mark 数（' + aiLens.countAttr + ' vs ' + aiLens.marks + '）')
  metrics.resumeMarks = { backend: backend.marks, ai: aiLens.marks }

  // —— 回到后端视角，检查 18 条 bullet ≤42 字且粗体前置
  await page.click('.resume__lens .sliding-pill__item[data-value="backend"]')
  await sleep(650)
  const bullets = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.resume .bullets li')).map((li) => {
      const first = li.firstElementChild
      return {
        text: (li.textContent || '').replace(/\s+/g, ' ').trim(),
        compact: (li.textContent || '').replace(/\s+/g, '').replace(/\*\*/g, '').length,
        firstTag: first ? first.tagName : null,
        strong: first && first.tagName === 'STRONG' ? (first.textContent || '').trim() : null,
        strongCls: first ? first.className : '',
        faded: li.classList.contains('lens-faded'),
        visible: li.getBoundingClientRect().height > 0,
      }
    })
  })
  assert(bullets.length === 18, '简历 bullet 共 18 条（实际: ' + bullets.length + '）')
  const over = bullets.filter((b) => b.compact > 42)
  assert(over.length === 0, '所有 bullet 可见字数（去 **/空白）≤42（超限: ' + over.map((b) => b.compact + '字:' + b.text.slice(0, 20)).join(' | ') + '；范围 ' + Math.min(...bullets.map((b) => b.compact)) + '–' + Math.max(...bullets.map((b) => b.compact)) + '）')
  const nonBold = bullets.filter((b) => b.firstTag !== 'STRONG')
  assert(nonBold.length === 0, '所有 bullet 粗体开头（首个元素为 <strong>；违规: ' + nonBold.map((b) => b.text.slice(0, 16)).join(' | ') + '）')
  metrics.resumeBullets = { count: bullets.length, min: Math.min(...bullets.map((b) => b.compact)), max: Math.max(...bullets.map((b) => b.compact)) }

  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(300)
  await shot(page, 'resume-light-1280.png')

  // —— 30s 骨架：非粗体修饰语淡化（opacity ≤0.3），粗体锚点保留，正文不被隐藏
  const briefOn = await page.evaluate(() => {
    const b = document.querySelector('[data-resume-brief-toggle]')
    if (!b) return false
    b.click()
    return true
  })
  assert(briefOn, '简历工具栏存在 [data-resume-brief-toggle] 并可点击')
  await waitFn(page, () => document.documentElement.getAttribute('data-brief') === 'true', null, 3000)
  await sleep(700)
  const br = await page.evaluate(() => {
    const root = document.querySelector('.resume')
    const hint = document.querySelector('[data-resume-hint]')
    const dims = Array.from(root.querySelectorAll('.brief-dim'))
    const keeps = Array.from(root.querySelectorAll('.brief-keep'))
    const op = (el) => parseFloat(getComputedStyle(el).opacity)
    const visDims = dims.filter((el) => el.getBoundingClientRect().height > 0 || el.getBoundingClientRect().width > 0)
    const visKeeps = keeps.filter((el) => el.getBoundingClientRect().height > 0 || el.getBoundingClientRect().width > 0)
    const lis = Array.from(root.querySelectorAll('.bullets li'))
    return {
      attr: document.documentElement.getAttribute('data-brief'), rootBrief: root.getAttribute('data-brief'),
      url: location.pathname + location.search,
      hint: hint ? (hint.textContent || '').replace(/\s+/g, ' ').trim() : '',
      dims: dims.length, keeps: keeps.length,
      dimOp: visDims.length ? op(visDims[0]) : null, keepOp: visKeeps.length ? op(visKeeps[0]) : null,
      dimMaxOp: visDims.length ? Math.max(...visDims.map(op)) : null,
      keepMinOp: visKeeps.length ? Math.min(...visKeeps.map(op)) : null,
      liCount: lis.length, liHidden: lis.filter((li) => getComputedStyle(li).display === 'none' || li.getBoundingClientRect().height === 0).length,
      pressed: (document.querySelector('[data-resume-brief-toggle]') || { getAttribute: () => null }) ? document.querySelector('[data-resume-brief-toggle]').getAttribute('aria-pressed') : null,
    }
  })
  assert(br.attr === 'true' && br.rootBrief === 'true' && /[?&]mode=brief\b/.test(br.url), '点击「30s 骨架」开启速审：html/.resume data-brief="true" 且 URL 含 mode=brief（实际: ' + br.attr + ' / ' + br.rootBrief + ' / ' + br.url + '）')
  assert(br.pressed === 'true', '30s 骨架按钮 aria-pressed="true"（实际: ' + br.pressed + '）')
  assert(br.dims > 0, '骨架态存在修饰语淡化 .brief-dim（实际: ' + br.dims + '）')
  assert(br.keeps > 0, '骨架态存在保留锚点 .brief-keep（实际: ' + br.keeps + '）')
  assert(br.dimMaxOp !== null && br.dimMaxOp <= 0.3, '所有 .brief-dim 修饰语 opacity ≤0.3（最大实际: ' + br.dimMaxOp + '）')
  assert(br.keepMinOp !== null && br.keepMinOp >= 0.9, '所有 .brief-keep 锚点 opacity ≥0.9（最小实际: ' + br.keepMinOp + '）')
  assert(br.liCount === 18 && br.liHidden === 0, '骨架态正文不被隐藏：18 条 bullet 仍可见（实际 li=' + br.liCount + ' 隐藏=' + br.liHidden + '）')
  assert(br.hint.includes('后端视角 · 21 处高亮 · 修饰语已降噪'), '提示条追加「· 修饰语已降噪」（实际: ' + br.hint + '）')
  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(300)
  await shot(page, 'resume-brief-1280.png')

  // —— 打印（当前浅色 + 骨架开启态）：白底黑字、工具栏隐藏、淡化恢复 1、全内容可见
  await page.emulateMedia({ media: 'print' })
  await sleep(800)
  const pr = await page.evaluate(() => {
    const root = document.querySelector('.resume')
    const toolbar = document.querySelector('.resume__toolbar')
    const hint = document.querySelector('[data-resume-hint]')
    const dims = Array.from(document.querySelectorAll('.resume .brief-dim'))
    const keeps = Array.from(document.querySelectorAll('.resume .brief-keep'))
    const op = (el) => parseFloat(getComputedStyle(el).opacity)
    const lis = Array.from(document.querySelectorAll('.resume .bullets li'))
    const vis = (el) => Boolean(el) && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().height > 0
    const bgOf = (el) => el ? getComputedStyle(el).backgroundColor : ''
    const bodyBg = bgOf(document.body)
    const htmlBg = bgOf(document.documentElement)
    const sheet = document.querySelector('.sheet')
    const sheetCs = sheet ? getComputedStyle(sheet) : null
    const bodyCs = getComputedStyle(document.body)
    return {
      attr: document.documentElement.getAttribute('data-brief'),
      toolbarHidden: !toolbar || getComputedStyle(toolbar).display === 'none' || toolbar.getBoundingClientRect().height === 0,
      hintHidden: !hint || getComputedStyle(hint).display === 'none' || hint.getBoundingClientRect().height === 0,
      dimOps: dims.map(op), keepOps: keeps.map(op),
      liCount: lis.length, liHidden: lis.filter((li) => !vis(li)).length,
      bodyBg, htmlBg, sheetBg: sheetCs ? sheetCs.backgroundColor : '', sheetColor: sheetCs ? sheetCs.color : '', bodyColor: bodyCs.color,
    }
  })
  assert(pr.toolbarHidden, '打印：工具栏隐藏（实际: ' + pr.toolbarHidden + '）')
  assert(pr.hintHidden, '打印：提示条隐藏（实际: ' + pr.hintHidden + '）')
  assert(pr.liCount === 18 && pr.liHidden === 0, '打印：18 条 bullet 全部可见（实际: ' + pr.liCount + ' 条，隐藏 ' + pr.liHidden + '）')
  assert(pr.dimOps.length === 0 || pr.dimOps.every((o) => o >= 0.99), '打印：.brief-dim 淡化恢复 opacity=1（实际: ' + JSON.stringify(pr.dimOps.slice(0, 5)) + '）')
  assert(pr.keepOps.length === 0 || pr.keepOps.every((o) => o >= 0.99), '打印：.brief-keep opacity=1（实际: ' + JSON.stringify(pr.keepOps.slice(0, 5)) + '）')
  const pbg = parseRgb(pr.bodyBg && pr.bodyBg !== 'rgba(0, 0, 0, 0)' ? pr.bodyBg : pr.htmlBg)
  assert(Boolean(pbg) && pbg.r === 255 && pbg.g === 255 && pbg.b === 255, '打印：浅色下白底（实际 bodyBg=' + pr.bodyBg + ' htmlBg=' + pr.htmlBg + ' sheetBg=' + pr.sheetBg + '）')
  const cs = await page.evaluate(() => {
    const sheet = document.querySelector('.sheet')
    const target = document.querySelector('.resume .bullets li') || sheet || document.body
    return { color: getComputedStyle(target).color, sheetColor: sheet ? getComputedStyle(sheet).color : '', bodyColor: getComputedStyle(document.body).color }
  })
  const pfg = parseRgb(cs.color) || parseRgb(cs.sheetColor) || parseRgb(cs.bodyColor)
  const pcr = pfg ? contrastRatio(pfg, { r: 255, g: 255, b: 255 }) : 0
  assert(pcr >= 7, '打印：文字对比度 ≥7（实际: ' + pcr.toFixed(2) + '，color=' + cs.color + '）')
  await page.emulateMedia({ media: 'screen' })
  await sleep(500)

  // —— 关闭速审（清理 URL/localStorage 状态），准备独立深色上下文
  await page.click('[data-resume-brief-toggle]')
  await waitFn(page, () => document.documentElement.getAttribute('data-brief') === 'false', null, 3000)
  await sleep(400)
  const offState = await page.evaluate(() => ({ attr: document.documentElement.getAttribute('data-brief'), url: location.pathname + location.search, stored: (() => { try { return localStorage.getItem('site-brief') } catch { return null } })() }))
  assert(offState.attr === 'false' && !/[?&]mode=/.test(offState.url) && offState.stored !== '1' && offState.stored !== 'true', '再次点击「30s 骨架」关闭速审并清理 URL/localStorage（实际: ' + offState.attr + ' / ' + offState.url + ' / ' + JSON.stringify(offState.stored) + '）')
  await ctx.close()

  // —— 深色主题：截图 + 打印 PDF（白底黑字、全内容可见）
  const dctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await dctx.addInitScript(() => { try { window.localStorage.setItem('site-theme', 'dark') } catch {} })
  const dpage = await dctx.newPage()
  watchErrors(dpage, bucket)
  await dpage.goto(BASE + '/resume', { waitUntil: 'networkidle', timeout: 30000 })
  await dpage.waitForSelector('.resume', { timeout: 8000 }).catch(() => {})
  await settle(dpage)
  await dpage.evaluate(() => window.scrollTo(0, 0))
  await sleep(400)
  const dark = await dpage.evaluate(() => ({ theme: document.documentElement.getAttribute('data-theme'), bodyBg: getComputedStyle(document.body).backgroundColor }))
  assert(dark.theme === 'dark', '深色主题上下文生效（html[data-theme]="dark"，实际: ' + dark.theme + '）')
  if (dark.theme === 'dark') {
    await shot(dpage, 'resume-dark-1280.png')
    await dpage.emulateMedia({ media: 'print' })
    await sleep(800)
    const dpr = await dpage.evaluate(() => {
      const bgOf = (el) => el ? getComputedStyle(el).backgroundColor : ''
      const sheet = document.querySelector('.sheet')
      const li = document.querySelector('.resume .bullets li') || sheet || document.body
      const lis = Array.from(document.querySelectorAll('.resume .bullets li'))
      const toolbar = document.querySelector('.resume__toolbar')
      return {
        bodyBg: bgOf(document.body), htmlBg: bgOf(document.documentElement), sheetBg: sheet ? bgOf(sheet) : '',
        color: getComputedStyle(li).color, sheetColor: sheet ? getComputedStyle(sheet).color : '', bodyColor: getComputedStyle(document.body).color,
        liCount: lis.length, liHidden: lis.filter((x) => x.getBoundingClientRect().height === 0 || getComputedStyle(x).display === 'none').length,
        toolbarHidden: !toolbar || getComputedStyle(toolbar).display === 'none' || toolbar.getBoundingClientRect().height === 0,
        theme: document.documentElement.getAttribute('data-theme'),
      }
    })
    const dbg = parseRgb(dpr.bodyBg && dpr.bodyBg !== 'rgba(0, 0, 0, 0)' ? dpr.bodyBg : dpr.htmlBg)
    assert(Boolean(dbg) && dbg.r === 255 && dbg.g === 255 && dbg.b === 255, '深色主题打印：白底（实际 bodyBg=' + dpr.bodyBg + ' htmlBg=' + dpr.htmlBg + ' sheetBg=' + dpr.sheetBg + '）')
    const dfg = parseRgb(dpr.color) || parseRgb(dpr.sheetColor) || parseRgb(dpr.bodyColor)
    const dcr = dfg ? contrastRatio(dfg, { r: 255, g: 255, b: 255 }) : 0
    assert(dcr >= 7, '深色主题打印：黑字对比度 ≥7（实际: ' + dcr.toFixed(2) + '，color=' + dpr.color + '）')
    assert(dpr.liCount === 18 && dpr.liHidden === 0, '深色主题打印：18 条 bullet 全内容可见（实际: ' + dpr.liCount + ' 条，隐藏 ' + dpr.liHidden + '）')
    assert(dpr.toolbarHidden, '深色主题打印：工具栏隐藏（实际: ' + dpr.toolbarHidden + '）')
    await dpage.pdf({ path: path.join(SHOT_DIR, 'resume-dark-print.pdf'), format: 'A4', printBackground: true, margin: { top: '12mm', bottom: '12mm', left: '10mm', right: '10mm' } })
    metrics.pdfs = metrics.pdfs || []
    metrics.pdfs.push('resume-dark-print.pdf')
  }
  await dctx.close()

  // —— 375：工具栏不溢出、无横向滚动
  const mctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
  const mpage = await mctx.newPage()
  watchErrors(mpage, bucket)
  await mpage.goto(BASE + '/resume', { waitUntil: 'networkidle', timeout: 30000 })
  await mpage.waitForSelector('.resume', { timeout: 8000 }).catch(() => {})
  await settle(mpage)
  await sleep(350)
  const mob = await mpage.evaluate(() => {
    const tb = document.querySelector('.resume__toolbar')
    const btns = Array.from(document.querySelectorAll('.resume__toolbar a, .resume__toolbar button')).map((b) => { const r = b.getBoundingClientRect(); return { t: (b.textContent || '').replace(/\s+/g, ' ').trim(), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), vis: r.width > 0 && r.height > 0 } })
    return {
      docSw: document.documentElement.scrollWidth, bodySw: document.body.scrollWidth, iw: window.innerWidth,
      tbSw: tb ? tb.scrollWidth : 0, tbCw: tb ? tb.clientWidth : 0,
      btns,
      emailVisible: (() => { const e = document.querySelector('.resume .sheet__email'); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 })(),
    }
  })
  assert(mob.docSw <= mob.iw + 1 && mob.bodySw <= mob.iw + 1, '375 简历无横向溢出（doc=' + mob.docSw + ' body=' + mob.bodySw + ' innerWidth=' + mob.iw + '）')
  assert(mob.tbSw <= mob.tbCw + 1, '375 工具栏内部不溢出（scrollWidth=' + mob.tbSw + ' clientWidth=' + mob.tbCw + '）')
  const tbOut = mob.btns.filter((b) => b.vis && (b.l < -1 || b.r > mob.iw + 1))
  assert(tbOut.length === 0, '375 工具栏按钮均在视口内（越界: ' + tbOut.map((b) => b.t + '[' + b.l + ',' + b.r + ']').join(' | ') + '）')
  await shot(mpage, 'resume-mobile-375.png')
  await mctx.close()

  assert(bucket.length === 0, '简历流程控制台无 error/pageerror（实际: ' + (bucket.slice(0, 3).join(' | ') || '无') + '）')
  endSection('resume')
  return 'PASS'
}


/* ============================================================================
 * 8. 开源页：三主模块、攻击联动、AUDIT 折叠、治理矩阵与字数
 * ========================================================================== */
const AI_ATTACKS = [
  { key: 'review', label: '让 REVIEW 改稿', mode: 'REVIEW', marker: 'READONLY_VIOLATION' },
  { key: 'format', label: '让 FORMAT 改结论', mode: 'FORMAT', marker: 'CONCLUSION_IMMUTABLE' },
  { key: 'audit', label: '跳 AUDIT 报完成', mode: 'AUDIT', marker: 'EVIDENCE_MISSING' },
]

async function aiSection(browser) {
  section('ai', '开源页：三主模块、攻击联动、AUDIT 折叠、治理矩阵与字数')
  const bucket = []
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await mockClipboard(ctx)
  const page = await ctx.newPage()
  watchErrors(page, bucket)
  await page.goto(BASE + '/ai-engineering', { waitUntil: 'networkidle', timeout: 30000 })
  await page.waitForSelector('#workflow', { timeout: 8000 }).catch(() => {})
  await settle(page)
  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(450)

  // —— 三主模块顺序与标题；无第 6 节重复 Markdown
  const mods = await page.evaluate(() => {
    const secs = Array.from(document.querySelectorAll('main .oss__section, main section.oss__section'))
    return {
      count: secs.length,
      titles: secs.map((s) => { const h = s.querySelector(':scope > .oss__sec-head h2, :scope > .oss__sec-head .oss__sec-title, h2'); return h ? (h.textContent || '').replace(/\s+/g, ' ').trim() : '' }),
      ids: secs.map((s) => s.id),
      mainSections: Array.from(document.querySelectorAll('main section')).map((s) => (s.querySelector('h2') ? (s.querySelector('h2').textContent || '').replace(/\s+/g, ' ').trim() : '')).filter(Boolean),
    }
  })
  assert(mods.count === 3, '开源页恰有 3 个主模块 .oss__section（实际: ' + mods.count + ' → ' + mods.titles.join(' | ') + '）')
  assert(mods.titles[0] && mods.titles[0].includes('两个开源 Agent Skill'), '主模块 01 标题为「两个开源 Agent Skill」（实际: ' + (mods.titles[0] || '') + '）')
  assert(mods.titles[1] && mods.titles[1].includes('状态机') && mods.titles[1].includes('越界联动'), '主模块 02 标题为「状态机 × 越界联动作战台」（实际: ' + (mods.titles[1] || '') + '）')
  assert(mods.titles[2] && mods.titles[2].includes('治理矩阵') && mods.titles[2].includes('语料 Diff'), '主模块 03 标题为「治理矩阵与语料 Diff」（实际: ' + (mods.titles[2] || '') + '）')
  assert(!mods.mainSections.some((t) => /AI 工程|工程实践|落地清单|方法论|第 6|第六/.test(t)), '无 v7 第 6 节重复 Markdown 区块（实际 h2: ' + mods.mainSections.join(' | ') + '）')
  const corpusInGov = await page.evaluate(() => Boolean(document.querySelector('#governance #corpus')))
  assert(corpusInGov, '语料 Diff（#corpus）位于 03 governance 模块内')
  const skills = await page.evaluate(() => Array.from(document.querySelectorAll('[data-skill]')).map((el) => ({ name: el.getAttribute('data-skill'), links: Array.from(el.querySelectorAll('a')).map((a) => ({ href: a.getAttribute('href'), target: a.getAttribute('target'), text: (a.textContent || '').replace(/\s+/g, ' ').trim() })) })))
  assert(skills.length === 2, '01 模块含 2 张开源 Skill 凭证卡（实际: ' + skills.length + '）')
  assert(skills.every((s) => s.links.some((l) => l.target === '_blank' && /^https:\/\//.test(l.href || ''))), '2 张开源 Skill 卡均有新窗口仓库外链')

  // —— 状态机默认态与 8 模式
  const wf0 = await page.evaluate(() => {
    const wf = document.querySelector('#workflow')
    const nodes = Array.from(wf.querySelectorAll('.workflow__node'))
    return {
      mode: wf.getAttribute('data-ai-mode'), hit: wf.getAttribute('data-ai-hit'),
      nodeCount: nodes.length,
      nodes: nodes.map((n) => ({ mode: n.getAttribute('data-mode'), order: (n.querySelector('.workflow__idx') || {}).textContent || '', text: (n.textContent || '').replace(/\s+/g, ' ').trim(), active: n.getAttribute('data-ai-mode-active') })),
      activeCount: nodes.filter((n) => n.getAttribute('data-ai-mode-active') === 'true').length,
      detailMode: (document.querySelector('#workflow-detail') || { getAttribute: () => null }).getAttribute('data-mode'),
      auditExpanded: (document.querySelector('[data-audit-toggle]') || { getAttribute: () => null }).getAttribute('aria-expanded'),
      auditVisible: (() => { const a = document.querySelector('#workflow-audit'); if (!a) return false; const r = a.getBoundingClientRect(); const d = getComputedStyle(a).display; return Boolean(r.height > 0) && d !== 'none' })(),
      toggleText: (document.querySelector('[data-audit-toggle]') || {}).textContent || '',
    }
  })
  assert(wf0.nodeCount === 8 && wf0.nodes.every((n, i) => n.order === String(i + 1).padStart(2, '0')), '状态机含 8 个真 button 模式节点且编号 01–08（实际: ' + wf0.nodeCount + ' → ' + wf0.nodes.map((n) => n.order + ':' + n.mode).join(' ') + '）')
  assert(wf0.activeCount === 1 && wf0.detailMode === wf0.mode, '初始仅 1 个激活节点，[data-ai-mode-active="true"] 与 #workflow[data-ai-mode] 同步（mode=' + wf0.mode + ' detail=' + wf0.detailMode + ' active=' + wf0.activeCount + '）')
  assert(wf0.auditExpanded === 'false' && wf0.auditVisible === false, 'AUDIT 核对表默认折叠（aria-expanded=' + wf0.auditExpanded + ' 可见=' + wf0.auditVisible + '）')
  assert(norm(wf0.toggleText).includes('07 AUDIT 核对表'), '折叠按钮文案含「07 AUDIT 核对表」（实际: ' + norm(wf0.toggleText) + '）')

  // —— AUDIT 折叠抽屉：点 toggle 展开（4 行核对表 + 2 条 SHA 说明），再点收起
  await page.evaluate(() => document.querySelector('[data-audit-toggle]').scrollIntoView({ block: 'center' }))
  await sleep(250)
  await page.click('[data-audit-toggle]')
  await sleep(500)
  const auditOpen = await page.evaluate(() => {
    const a = document.querySelector('#workflow-audit')
    const t = document.querySelector('[data-audit-toggle]')
    const rows = a ? a.querySelectorAll('.audit-table tbody tr').length : 0
    const notes = a ? Array.from(a.querySelectorAll('.workflow__hash-notes li')).map((li) => (li.textContent || '').replace(/\s+/g, ' ').trim()) : []
    return { expanded: t.getAttribute('aria-expanded'), visible: a ? a.getBoundingClientRect().height > 0 && getComputedStyle(a).display !== 'none' : false, rows, notes, text: a ? (a.textContent || '').replace(/\s+/g, ' ').trim() : '' }
  })
  assert(auditOpen.expanded === 'true' && auditOpen.visible, '点击「07 AUDIT 核对表」展开抽屉（aria-expanded=' + auditOpen.expanded + ' 可见=' + auditOpen.visible + '）')
  assert(auditOpen.rows === 4, 'AUDIT 核对表含 4 行（实际: ' + auditOpen.rows + '）')
  await shot(page, 'ai-audit-open-1280.png')
    assert(auditOpen.notes.length === 2 && auditOpen.notes.every((n) => n.includes('SHA-256')), 'AUDIT 抽屉含 2 条 SHA-256 校验说明（实际: ' + auditOpen.notes.length + ' 条: ' + auditOpen.notes.join(' || ').slice(0, 120) + '）')
  await page.click('[data-audit-toggle]')
  await sleep(450)
  const auditClosed = await page.evaluate(() => ({ expanded: document.querySelector('[data-audit-toggle]').getAttribute('aria-expanded'), visible: (() => { const a = document.querySelector('#workflow-audit'); return a.getBoundingClientRect().height > 0 && getComputedStyle(a).display !== 'none' })() }))
  assert(auditClosed.expanded === 'false' && auditClosed.visible === false, '再次点击 toggle 收起 AUDIT 抽屉（aria-expanded=' + auditClosed.expanded + ' 可见=' + auditClosed.visible + '）')

  // —— 3 枚攻击按钮：文案 / 模式 04·06·07 联动 / 闸门与日志 / audit 自动展开
  const attackBtns = await page.evaluate(() => {
    const sel = '[data-guardrail-attack]'
    let els = Array.from(document.querySelectorAll(sel))
    if (!els.length) els = Array.from(document.querySelectorAll('[data-attack]'))
    return els.map((b) => ({
      key: b.getAttribute('data-guardrail-attack'), attack: b.getAttribute('data-attack'), mode: b.getAttribute('data-mode'),
      text: (b.textContent || '').replace(/\s+/g, ' ').trim(),
      label: (b.querySelector('.guardrail__attack-label') || {}).textContent || '',
    }))
  })
  assert(attackBtns.length === 3, '越界测试台含 3 枚攻击按钮（实际: ' + attackBtns.length + '）')
  for (const a of AI_ATTACKS) {
    const b = attackBtns.find((x) => x.key === a.key)
    assert(Boolean(b), '存在攻击按钮 [data-guardrail-attack="' + a.key + '"]（实际 key: ' + attackBtns.map((x) => x.key).join(',') + '）')
    if (b) {
      assert(norm(b.label || b.text).includes(a.label), '攻击按钮 ' + a.key + ' 文案为「' + a.label + '」（实际: ' + norm(b.label || b.text) + '）')
      assert(b.mode === a.mode, '攻击按钮 ' + a.key + ' 绑定模式 ' + a.mode + '（实际: ' + b.mode + '）')
    }
  }
  await page.evaluate(() => document.querySelector('#guardrail-tester').scrollIntoView({ block: 'center' }))
  await sleep(300)
  for (let i = 0; i < AI_ATTACKS.length; i++) {
    const a = AI_ATTACKS[i]
    const sel = '[data-guardrail-attack="' + a.key + '"]'
    await page.click(sel)
    await waitFn(page, (m) => document.querySelector('#workflow') && document.querySelector('#workflow').getAttribute('data-ai-mode') === m, a.mode, 4000)
    await sleep(700)
    const st = await page.evaluate((m) => {
      const wf = document.querySelector('#workflow')
      const nodes = Array.from(document.querySelectorAll('.workflow__node'))
      const active = nodes.filter((n) => n.getAttribute('data-ai-mode-active') === 'true')
      const hitNode = nodes.find((n) => n.getAttribute('data-mode') === m)
      const tester = document.querySelector('#guardrail-tester')
      const detail = document.querySelector('#workflow-detail')
      const audit = document.querySelector('#workflow-audit')
      return {
        mode: wf.getAttribute('data-ai-mode'), hit: wf.getAttribute('data-ai-hit'),
        activeModes: active.map((n) => n.getAttribute('data-mode')),
        hitNodePulse: hitNode ? hitNode.classList.contains('is-attack-pulse') || hitNode.getAttribute('data-pulse') === 'true' : false,
        detailMode: detail.getAttribute('data-mode'), detailText: (detail.textContent || '').replace(/\s+/g, ' ').trim(),
        guardHit: Boolean(document.querySelector('.workflow__guard.is-hit')),
        hitLine: (document.querySelector('[data-ai-hit-line]') || {}).textContent || '',
        status: tester.getAttribute('data-status'), logCount: tester.getAttribute('data-log-count'),
        logText: (document.querySelector('#guardrail-log') || {}).textContent || '',
        auditExpanded: document.querySelector('[data-audit-toggle]').getAttribute('aria-expanded'),
        auditVisible: audit ? audit.getBoundingClientRect().height > 0 && getComputedStyle(audit).display !== 'none' : false,
      }
    }, a.mode)
    assert(st.mode === a.mode, '攻击 ' + a.key + ' → 当前模式为 ' + a.mode + '（#workflow[data-ai-mode] 实际: ' + st.mode + '）')
    assert(st.activeModes.length === 1 && st.activeModes[0] === a.mode, '攻击 ' + a.key + ' → 唯一激活节点为 ' + a.mode + '（实际: ' + st.activeModes.join(',') + '）')
    assert(st.detailMode === a.mode, '攻击 ' + a.key + ' → #workflow-detail[data-mode] 同步 ' + a.mode + '（实际: ' + st.detailMode + '）')
    assert(st.status === 'BLOCKED' && Number(st.logCount) === i + 1, '攻击 ' + a.key + ' → 测试台 data-status=BLOCKED 且日志条数=' + (i + 1) + '（实际: ' + st.status + ' / ' + st.logCount + '）')
    assert(norm(st.logText).includes(a.marker), '攻击 ' + a.key + ' → 拦截日志含 ' + a.marker + '（实际: ' + norm(st.logText).slice(0, 150) + '）')
    assert(st.hitNodePulse, '攻击 ' + a.key + ' → 命中节点带 is-attack-pulse / data-pulse（实际: ' + st.hitNodePulse + '）')
    if (a.key === 'audit') {
      assert(st.auditExpanded === 'true' && st.auditVisible, '攻击 audit → AUDIT 核对表自动展开（aria-expanded=' + st.auditExpanded + ' 可见=' + st.auditVisible + '）')
      assert(norm(st.hitLine).includes(a.marker), '攻击 audit → 详情区命中行含 ' + a.marker + '（实际: ' + norm(st.hitLine).slice(0, 100) + '）')
    } else {
      assert(st.auditExpanded === 'false' && st.auditVisible === false, '攻击 ' + a.key + ' 后 AUDIT 核对表仍折叠（aria-expanded=' + st.auditExpanded + ' 可见=' + st.auditVisible + '）')
    }
    if (a.key === 'review') {
      await page.evaluate(() => window.scrollTo(0, 0))
      await sleep(300)
      await shot(page, 'ai-attack-1280.png')
      await page.evaluate(() => document.querySelector('#guardrail-tester').scrollIntoView({ block: 'center' }))
      await sleep(300)
    }
  }

  // —— 清空日志 → STANDBY；复位 → PLAN 且清除命中
  await page.click('.guardrail__clear')
  await sleep(550)
  const cleared = await page.evaluate(() => ({ status: document.querySelector('#guardrail-tester').getAttribute('data-status'), count: document.querySelector('#guardrail-tester').getAttribute('data-log-count') }))
  assert(cleared.status === 'STANDBY' && cleared.count === '0', '清空日志 → 测试台回到 STANDBY / 0 条（实际: ' + cleared.status + ' / ' + cleared.count + '）')
  await page.evaluate(() => document.querySelector('[data-path-reset]').click())
  await sleep(600)
  const resetSt = await page.evaluate(() => ({ mode: document.querySelector('#workflow').getAttribute('data-ai-mode'), hit: document.querySelector('#workflow').getAttribute('data-ai-hit'), audit: document.querySelector('[data-audit-toggle]').getAttribute('aria-expanded') }))
  assert(resetSt.hit === null || resetSt.hit === undefined || resetSt.hit === '' , '复位后清除攻击命中 data-ai-hit（实际: ' + JSON.stringify(resetSt.hit) + '）')
  assert(resetSt.audit === 'false', '复位后 AUDIT 抽屉收起（实际: ' + resetSt.audit + '）')

  // —— 正常路径演示可启动/可暂停/可复位（650ms/步）
  await page.evaluate(() => document.querySelector('#workflow').scrollIntoView({ block: 'start' }))
  await sleep(300)
  const demo0 = await page.evaluate(() => { const b = document.querySelector('[data-path-demo]'); return { text: (b.textContent || '').trim(), running: b.getAttribute('data-running'), mode: document.querySelector('#workflow').getAttribute('data-ai-mode') } })
  await page.click('[data-path-demo]')
  await sleep(950)
  const demo1 = await page.evaluate(() => { const b = document.querySelector('[data-path-demo]'); return { text: (b.textContent || '').trim(), running: b.getAttribute('data-running'), mode: document.querySelector('#workflow').getAttribute('data-ai-mode') } })
  assert(demo1.running === 'true' || demo1.mode !== demo0.mode, '「走通正常路径」启动演示：运行标记或当前模式推进（初始 ' + demo0.mode + ' → ' + demo1.mode + '，data-running=' + demo1.running + '）')
  await page.click('[data-path-demo]')
  await sleep(450)
  const demoPaused = await page.evaluate(() => { const b = document.querySelector('[data-path-demo]'); return { text: (b.textContent || '').trim(), running: b.getAttribute('data-running') } })
  assert(demoPaused.running !== 'true' || /继续|暂停/.test(demoPaused.text), '再次点击可暂停/继续正常路径演示（文本: ' + demoPaused.text + ' data-running=' + demoPaused.running + '）')
  await page.click('[data-path-reset]')
  await sleep(550)

  // —— 治理矩阵：8 格 + 行标题 ≤28 字
  const gov = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('.gov-table tbody tr[data-row]'))
    return rows.map((tr) => {
      const head = tr.querySelector('th.gov__row-head')
      const label = (tr.querySelector('.gov__label') || {}).textContent || ''
      const q = (tr.querySelector('.gov__q') || {}).textContent || ''
      const cells = Array.from(tr.querySelectorAll('td[data-col]')).map((td) => ({ col: td.getAttribute('data-col'), clean: (td.textContent || '').replace(/\*\*/g, '').replace(/\s+/g, '').length, text: (td.textContent || '').replace(/\s+/g, ' ').trim() }))
      return { row: tr.getAttribute('data-row'), headClean: ((label + q).replace(/\*\*/g, '').replace(/\s+/g, '')).length, label: label.trim(), q: q.trim(), cells }
    })
  })
  assert(gov.length === 4, '治理矩阵 tbody 含 4 行维度（实际: ' + gov.length + '）')
  const govCells = gov.flatMap((r) => r.cells.map((c) => ({ ...c, row: r.row })))
  assert(govCells.length === 8, '治理矩阵含 8 个数据格（4 行 × 2 列；实际: ' + govCells.length + '）')
  const govOver = govCells.filter((c) => c.clean > 28)
  const govHeadOver = gov.filter((r) => r.headClean > 28)
  assert(govOver.length === 0, '治理矩阵每格字数 ≤28（超限: ' + govOver.map((c) => c.row + '/' + c.col + '=' + c.clean).join(' | ') + '；实际: ' + govCells.map((c) => c.clean).join(',') + '）')
  assert(govHeadOver.length === 0, '治理矩阵行标题（label+question）≤28 字（超限: ' + govHeadOver.map((r) => r.row + '=' + r.headClean).join(' | ') + '）')
  metrics.govCells = govCells.map((c) => c.clean)

  // —— CorpusDiffCard：含「虚构示例」，卡内去空白 ≤266
  const corpus = await page.evaluate(() => {
    const card = document.querySelector('#corpus .corpus')
    if (!card) return null
    const clean = (card.textContent || '').replace(/\s+/g, '').length
    const note = card.querySelector('.corpus__disclaimer')
    return { clean, note: note ? (note.textContent || '').replace(/\s+/g, ' ').trim() : '', hasExample: (card.textContent || '').includes('虚构示例') }
  })
  assert(Boolean(corpus), '#corpus 内存在 CorpusDiffCard（.corpus）')
  if (corpus) {
    assert(corpus.hasExample && corpus.note.includes('虚构示例'), 'CorpusDiffCard 含「虚构示例」声明（实际: ' + corpus.note + '）')
    assert(corpus.clean <= 266, 'CorpusDiffCard 去空白字数 ≤266（实际: ' + corpus.clean + '；v7 基线 410，-35% 目标）')
    metrics.corpusClean = corpus.clean
  }

  // —— 整页默认可见字数（main 文本去空白）≤2700
  const bodyWords = await page.evaluate(() => {
    const main = document.querySelector('main') || document.body
    const clone = main.cloneNode(true)
    clone.querySelectorAll('script, style, .sr-only, [hidden]').forEach((n) => n.remove())
    return (clone.textContent || '').replace(/\s+/g, '').length
  })
  assert(bodyWords <= 2700, '开源页 main 可见字数（去空白）≤2700（实际: ' + bodyWords + '；v7 基线 4109，>55% 压减）')
  metrics.aiWords = bodyWords

  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(350)
  await shot(page, 'ai-1280.png')

  // —— 375：治理矩阵堆叠卡片、无横向溢出、攻击按钮可用
  const mctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
  const mpage = await mctx.newPage()
  watchErrors(mpage, bucket)
  await mpage.goto(BASE + '/ai-engineering', { waitUntil: 'networkidle', timeout: 30000 })
  await mpage.waitForSelector('#workflow', { timeout: 8000 }).catch(() => {})
  await settle(mpage)
  await mpage.evaluate(() => document.querySelector('#governance').scrollIntoView({ block: 'start' }))
  await sleep(500)
  const mob = await mpage.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('.gov-table tbody tr[data-row]'))
    const r0 = rows[0] ? rows[0].getBoundingClientRect() : null
    return {
      docSw: document.documentElement.scrollWidth, bodySw: document.body.scrollWidth, iw: window.innerWidth,
      rows: rows.length, row0W: r0 ? Math.round(r0.width) : 0,
      tableSw: (() => { const t = document.querySelector('.gov-table'); return t ? t.scrollWidth : 0 })(),
      attackVisible: Array.from(document.querySelectorAll('[data-guardrail-attack]')).filter((b) => b.getBoundingClientRect().height > 0).length,
    }
  })
  assert(mob.docSw <= mob.iw + 1 && mob.bodySw <= mob.iw + 1, '375 开源页无横向溢出（doc=' + mob.docSw + ' body=' + mob.bodySw + ' innerWidth=' + mob.iw + '）')
  assert(mob.rows === 4 && mob.row0W > 200 && mob.row0W <= mob.iw + 1, '375 治理矩阵 4 行卡片堆叠在视口内（row0 宽=' + mob.row0W + ' 视口=' + mob.iw + '）')
  assert(mob.attackVisible === 3, '375 越界攻击 3 枚按钮可见（实际: ' + mob.attackVisible + '）')
  await mpage.evaluate(() => window.scrollTo(0, 0))
  await sleep(300)
  await shot(mpage, 'ai-mobile-375.png')
  await mctx.close()

  assert(bucket.length === 0, '开源页流程控制台无 error/pageerror（实际: ' + (bucket.slice(0, 3).join(' | ') || '无') + '）')
  endSection('ai')
  return 'PASS'
}


/* ============================================================================
 * 9. 关于页：身份胶囊、Git Diff 时间轴、信条、60 字联系卡与字数压减
 * ========================================================================== */
const ABOUT_V7_WORDS = 2218
const ABOUT_FACTS = ['南昌大学 · 2027 届', 'Java 后端 · 全栈 · AI', '江南出行实习', '2005.08']

async function aboutSection(browser) {
  section('about', '关于页：身份胶囊、Git Diff 时间轴、信条、60 字联系卡与字数压减')
  const bucket = []
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await mockClipboard(ctx)
  const page = await ctx.newPage()
  watchErrors(page, bucket)
  await page.goto(BASE + '/about', { waitUntil: 'networkidle', timeout: 30000 })
  await page.waitForSelector('[data-about]', { timeout: 8000 }).catch(() => {})
  await settle(page)
  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(450)

  // —— 顶部：EVOLUTION / 工程演进与原则 / 一行副标 / 4 胶囊；无 3 大段复读
  const head = await page.evaluate(() => {
    const root = document.querySelector('[data-about]')
    const eyebrow = (root.querySelector('.about__eyebrow') || {}).textContent || ''
    const title = root.querySelector('h1, .about__title')
    const sub = root.querySelector('.about__sub')
    const pills = Array.from(root.querySelectorAll('[data-about-pills] li')).map((li) => (li.textContent || '').replace(/\s+/g, ' ').trim())
    const paras = Array.from(root.querySelectorAll('.about__head p, .about__brand + p')).map((p) => (p.textContent || '').replace(/\s+/g, ' ').trim())
    const longParas = Array.from(root.querySelectorAll('p')).filter((p) => { const t = (p.textContent || '').replace(/\s+/g, ' ').trim(); return t.length >= 120 && p.getBoundingClientRect().height > 0 }).map((p) => (p.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60))
    return { eyebrow: (eyebrow || '').trim(), title: title ? (title.textContent || '').replace(/\s+/g, ' ').trim() : '', sub: sub ? (sub.textContent || '').replace(/\s+/g, ' ').trim() : '', pills, longParas }
  })
  assert(head.eyebrow.includes('EVOLUTION'), '顶部眉标含「EVOLUTION」（实际: ' + head.eyebrow + '）')
  assert(head.title === '工程演进与原则', 'h1 为「工程演进与原则」（实际: ' + head.title + '）')
  assert(head.sub.length > 0 && head.sub.length <= 60, '保留一行副标（长度 ' + head.sub.length + '，实际: ' + head.sub + '）')
  assert(head.pills.length === 4, '顶部 4 枚身份胶囊（实际: ' + head.pills.length + ' → ' + head.pills.join(' | ') + '）')
  for (const f of ABOUT_FACTS) {
    assert(head.pills.some((p) => p === f || p.includes(f)), '身份胶囊含「' + f + '」（实际: ' + head.pills.join(' | ') + '）')
  }
  const dupParas = head.longParas.filter((t) => /南昌大学|江南出行|全栈|2007|软件工程/.test(t))
  assert(dupParas.length === 0, '无 3 大段复读正文（长段落含履历复读: ' + dupParas.join(' || ') + '）')

  // —— 时间轴：4 条、瓶颈≤24、跃迁≤28、默认仅展开最新 1 条
  const tl = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('[data-timeline] .timeline__item'))
    const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.height > 0 }
    return items.map((li, i) => {
      const btn = li.querySelector('.timeline__node')
      const panel = li.querySelector('.timeline__panel')
      const bn = li.querySelector('.commit__block--bottleneck .commit__text')
      const lp = li.querySelector('.commit__block--leap .commit__text')
      const clean = (el) => (el ? (el.textContent || '').replace(/\s+/g, '').replace(/\*\*/g, '') : '')
      return {
        i, hash: li.getAttribute('data-commit'), open: li.classList.contains('is-open'),
        panelVisible: vis(panel), expanded: btn ? btn.getAttribute('aria-expanded') : null,
        bnClean: clean(bn).length, bn: bn ? (bn.textContent || '').replace(/\s+/g, ' ').trim() : '',
        lpClean: clean(lp).length, lp: lp ? (lp.textContent || '').replace(/\s+/g, ' ').trim() : '',
      }
    })
  })
  assert(tl.length === 4, '时间轴含 4 条 commit（实际: ' + tl.length + '）')
  assert(tl.every((t) => /^[0-9a-f]{5,}$/i.test(t.hash || '')), '时间轴每条带短哈希 data-commit（实际: ' + tl.map((t) => t.hash).join(',') + '）')
  const bnOver = tl.filter((t) => t.bnClean > 24)
  const lpOver = tl.filter((t) => t.lpClean > 28)
  assert(bnOver.length === 0, '时间轴「瓶颈」≤24 字（超限: ' + bnOver.map((t) => t.hash + '=' + t.bnClean).join(' | ') + '；实际: ' + tl.map((t) => t.bnClean).join(',') + '）')
  assert(lpOver.length === 0, '时间轴「跃迁」≤28 字（超限: ' + lpOver.map((t) => t.hash + '=' + t.lpClean).join(' | ') + '；实际: ' + tl.map((t) => t.lpClean).join(',') + '）')
  assert(tl.every((t) => t.bnClean > 0 && t.lpClean > 0), '每条时间轴均含非空瓶颈与跃迁文案')
  metrics.aboutTimeline = tl.map((t) => ({ hash: t.hash, bn: t.bnClean, lp: t.lpClean }))
  const open0 = tl.filter((t) => t.open && t.panelVisible)
  assert(open0.length === 1 && open0[0].i === 0 && open0[0].expanded === 'true', '时间轴默认仅展开最新 1 条（第 1 条；实际打开索引: ' + open0.map((t) => t.i).join(',') + '，可见面板 ' + tl.filter((t) => t.panelVisible).length + '）')

  // —— 全部展开 / 仅看最新
  const toggle0 = await page.evaluate(() => { const b = document.querySelector('[data-timeline-toggle]'); return { text: (b.textContent || '').replace(/\s+/g, ' ').trim(), expanded: b.getAttribute('aria-expanded') } })
  assert(toggle0.text.includes('全部展开') && toggle0.expanded === 'false', '时间轴控件默认文案「全部展开」且 aria-expanded="false"（实际: ' + toggle0.text + ' / ' + toggle0.expanded + '）')
  await page.evaluate(() => document.querySelector('[data-timeline-toggle]').scrollIntoView({ block: 'center' }))
  await sleep(250)
  await page.click('[data-timeline-toggle]')
  await sleep(650)
  const allOpen = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('[data-timeline] .timeline__item'))
    const b = document.querySelector('[data-timeline-toggle]')
    const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && r.height > 0 }
    return { open: items.filter((li) => li.classList.contains('is-open')).length, panels: items.filter((li) => vis(li.querySelector('.timeline__panel'))).length, text: (b.textContent || '').replace(/\s+/g, ' ').trim(), expanded: b.getAttribute('aria-expanded') }
  })
  assert(allOpen.open === 4 && allOpen.panels === 4, '点「全部展开」后 4 条时间轴全部展开（is-open=' + allOpen.open + ' 可见面板=' + allOpen.panels + '）')
  assert(allOpen.text.includes('仅看最新') && allOpen.expanded === 'true', '全部展开后控件文案变为「仅看最新」且 aria-expanded="true"（实际: ' + allOpen.text + ' / ' + allOpen.expanded + '）')
  await shot(page, 'about-expanded-1280.png')
  await page.click('[data-timeline-toggle]')
  await sleep(650)
  const latestOnly = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('[data-timeline] .timeline__item'))
    const b = document.querySelector('[data-timeline-toggle]')
    return { open: items.filter((li) => li.classList.contains('is-open')).length, text: (b.textContent || '').replace(/\s+/g, ' ').trim(), expanded: b.getAttribute('aria-expanded') }
  })
  assert(latestOnly.open === 1 && latestOnly.text.includes('全部展开') && latestOnly.expanded === 'false', '点「仅看最新」回到仅展开 1 条（is-open=' + latestOnly.open + '，文案=' + latestOnly.text + '）')

  // —— 点击第 2 条只开 1 个面板；键盘 ↑↓ Home End 移动
  const nodes = page.locator('[data-timeline] .timeline__node')
  await nodes.nth(1).click()
  await sleep(600)
  const secondOnly = await page.evaluate(() => Array.from(document.querySelectorAll('[data-timeline] .timeline__item')).map((li) => li.classList.contains('is-open')))
  assert(secondOnly.filter(Boolean).length === 1 && secondOnly[1] === true, '点击第 2 条只展开该条（实际各条打开状态: ' + secondOnly.map((b) => (b ? '1' : '0')).join('') + '）')
  const focusIdx = () => page.evaluate(() => Array.from(document.querySelectorAll('[data-timeline] .timeline__node')).indexOf(document.activeElement))
  const openBits = () => page.evaluate(() => Array.from(document.querySelectorAll('[data-timeline] .timeline__item')).map((li) => li.classList.contains('is-open')))
  await nodes.nth(1).focus()
  await page.keyboard.press('ArrowDown')
  await sleep(250)
  const fDown = await focusIdx()
  assert(fDown === 2, '键盘 ArrowDown 从第 2 条移动焦点到第 3 条（实际焦点索引: ' + fDown + '）')
  await page.keyboard.press('Enter')
  await sleep(650)
  const kd = await openBits()
  assert(kd.filter(Boolean).length === 1 && kd[2] === true, '键盘 ArrowDown 后 Enter 展开第 3 条且仅展开 1 条（实际: ' + kd.map((b) => (b ? '1' : '0')).join('') + '）')
  await page.keyboard.press('Home')
  await sleep(250)
  const fHome = await focusIdx()
  assert(fHome === 0, '键盘 Home 移动焦点到第 1 条（实际焦点索引: ' + fHome + '）')
  await page.keyboard.press('Enter')
  await sleep(650)
  const kh = await openBits()
  assert(kh.filter(Boolean).length === 1 && kh[0] === true, '键盘 Home 后 Enter 展开第 1 条且仅展开 1 条（实际: ' + kh.map((b) => (b ? '1' : '0')).join('') + '）')
  await page.keyboard.press('End')
  await sleep(250)
  const fEnd = await focusIdx()
  assert(fEnd === 3, '键盘 End 移动焦点到第 4 条（实际焦点索引: ' + fEnd + '）')
  await page.keyboard.press('Enter')
  await sleep(650)
  const ke = await openBits()
  assert(ke.filter(Boolean).length === 1 && ke[3] === true, '键盘 End 后 Enter 展开第 4 条且仅展开 1 条（实际: ' + ke.map((b) => (b ? '1' : '0')).join('') + '）')
  await page.evaluate(() => document.querySelector('[data-timeline-toggle]').click())
  await sleep(500)

  // —— 三条信条：≤34 字 + 真实出处链接
  const values = await page.evaluate(() => Array.from(document.querySelectorAll('[data-about-values] .value-card')).map((c) => {
    const desc = c.querySelector('.value-card__desc')
    const src = c.querySelector('.value-card__source')
    return { clean: desc ? (desc.textContent || '').replace(/\s+/g, '').length : 0, desc: desc ? (desc.textContent || '').replace(/\s+/g, ' ').trim() : '', srcText: src ? (src.textContent || '').replace(/\s+/g, ' ').trim() : '', srcHref: src ? src.getAttribute('href') : null }
  }))
  assert(values.length === 3, '三条工程信条 .value-card ×3（实际: ' + values.length + '）')
  const vOver = values.filter((v) => v.clean > 34)
  assert(vOver.length === 0, '信条正文 ≤34 字（超限: ' + vOver.map((v) => v.clean + '字:' + v.desc.slice(0, 14)).join(' | ') + '；实际: ' + values.map((v) => v.clean).join(',') + '）')
  assert(values.every((v) => v.srcText.includes('真实出处') && v.srcHref && /^\/projects\/|^\/.*#challenge-/.test(v.srcHref)), '每条信条保留「真实出处 →」并指向案卷/挑战锚点（实际: ' + values.map((v) => v.srcHref).join(' | ') + '）')

  // —— 联系卡：单行 3 入口 + 60 字自荐露出 + 复制内容 = SELF_PROMO_TEXT
  const promo = await page.evaluate(() => {
    const card = document.querySelector('[data-contact-card]')
    if (!card) return null
    const actions = Array.from(card.querySelectorAll('.contact__actions > *')).map((el) => ({ tag: el.tagName.toLowerCase(), text: (el.textContent || '').replace(/\s+/g, ' ').trim(), href: el.getAttribute('href'), aria: el.getAttribute('aria-label') }))
    const promoEl = card.querySelector('[data-contact-promo]')
    const r = card.getBoundingClientRect()
    return {
      actions, promo: promoEl ? (promoEl.textContent || '').replace(/\s+/g, ' ').trim() : '', promoClean: promoEl ? (promoEl.textContent || '').replace(/\s+/g, '').length : 0,
      text: (card.textContent || '').replace(/\s+/g, ' ').trim(), height: Math.round(r.height), width: Math.round(r.width),
      has100: (card.textContent || '').includes('100 字'),
    }
  })
  assert(Boolean(promo), '存在联系卡 [data-contact-card]')
  if (promo) {
    assert(promo.actions.length === 3, '联系卡恰 3 个入口（实际: ' + promo.actions.length + ' → ' + promo.actions.map((a) => a.text).join(' | ') + '）')
    assert(promo.actions.some((a) => a.text.includes('复制邮箱')), '联系卡含「复制邮箱」入口')
    assert(promo.actions.some((a) => a.text.includes('复制 60 字自荐')), '联系卡含「复制 60 字自荐」入口（实际: ' + promo.actions.map((a) => a.text).join(' | ') + '）')
    assert(promo.actions.some((a) => a.tag === 'a' && a.href === '/resume' && a.text.includes('在线简历')), '联系卡含「在线简历 →」入口（href=/resume）')
    assert(!promo.has100, '联系卡无旧「100 字自荐」文案')
    assert(promo.promoClean === 60, '联系卡露出 60 字自荐（去空白实际: ' + promo.promoClean + ' 字: ' + promo.promo.slice(0, 30) + '…）')
  }
  const promoText = await page.evaluate(() => {
    const p = document.querySelector('[data-contact-promo]')
    return p ? (p.textContent || '').replace(/\s+/g, ' ').trim() : ''
  })
  await page.evaluate(() => document.querySelector('[data-contact-card]').scrollIntoView({ block: 'center' }))
  await sleep(300)
  await page.click('.contact__promo')
  await sleep(650)
  const copiedPromo = await page.evaluate(() => ({ copied: (window.__copied || []).slice(), toast: (document.querySelector('.contact__toast') || {}).textContent || '', btn: (document.querySelector('.contact__promo') || {}).textContent || '' }))
  assert(copiedPromo.copied.some((t) => t === promoText), '点「复制 60 字自荐」写入剪贴板 = SELF_PROMO_TEXT（实际写入: ' + JSON.stringify(copiedPromo.copied).slice(0, 160) + '）')
  assert(norm(copiedPromo.toast).includes('已复制'), '复制 60 字自荐出现 toast 反馈（实际: ' + norm(copiedPromo.toast) + '）')
  await sleep(1400)
  await page.click('.contact__copy')
  await sleep(650)
  const copiedEmail = await page.evaluate(() => ({ copied: (window.__copied || []).slice(), toast: (document.querySelector('.contact__toast') || {}).textContent || '' }))
  assert(copiedEmail.copied.some((t) => t.includes('535304334@qq.com')), '点「复制邮箱」写入剪贴板 535304334@qq.com（实际: ' + JSON.stringify(copiedEmail.copied).slice(0, 120) + '）')
  await sleep(1400)

  // —— 可见字数（默认态）：≤ v7 的 50%
  const words = await page.evaluate(() => {
    const main = document.querySelector('main') || document.body
    return (main.innerText || '').replace(/\s+/g, '').length
  })
  const limit = Math.floor(ABOUT_V7_WORDS * 0.5)
  assert(words <= limit, '关于页默认可读字数 ≤ v7×50%（v7≈' + ABOUT_V7_WORDS + '，上限 ' + limit + '；实际 ' + words + '，压减 ' + Math.round((1 - words / ABOUT_V7_WORDS) * 100) + '%）')
  assert(words >= 250, '关于页字数未异常过少（实际: ' + words + '）')
  metrics.aboutWords = { v7: ABOUT_V7_WORDS, v8: words, limit }

  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(300)
  await shot(page, 'about-1280.png')

  // —— 375：无横向溢出、胶囊/时间轴/联系卡可读
  const mctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
  const mpage = await mctx.newPage()
  watchErrors(mpage, bucket)
  await mpage.goto(BASE + '/about', { waitUntil: 'networkidle', timeout: 30000 })
  await mpage.waitForSelector('[data-about]', { timeout: 8000 }).catch(() => {})
  await settle(mpage)
  await sleep(400)
  const mob = await mpage.evaluate(() => {
    const card = document.querySelector('[data-contact-card]')
    const actions = card ? Array.from(card.querySelectorAll('.contact__actions > *')).map((el) => { const r = el.getBoundingClientRect(); return { text: (el.textContent || '').trim(), l: Math.round(r.left), r: Math.round(r.right), vis: r.width > 0 && r.height > 0 } }) : []
    return { docSw: document.documentElement.scrollWidth, bodySw: document.body.scrollWidth, iw: window.innerWidth, actions, pillsWrap: (() => { const p = document.querySelector('[data-about-pills]'); if (!p) return 0; return Math.round(p.getBoundingClientRect().height) })() }
  })
  assert(mob.docSw <= mob.iw + 1 && mob.bodySw <= mob.iw + 1, '375 关于页无横向溢出（doc=' + mob.docSw + ' body=' + mob.bodySw + ' innerWidth=' + mob.iw + '）')
  assert(mob.actions.length === 3 && mob.actions.every((a) => a.vis && a.l >= -1 && a.r <= mob.iw + 1), '375 联系卡 3 入口均在视口内（实际: ' + mob.actions.map((a) => a.text + '[' + a.l + ',' + a.r + ']').join(' | ') + '）')
  await shot(mpage, 'about-mobile-375.png')
  await mctx.close()

  assert(bucket.length === 0, '关于页流程控制台无 error/pageerror（实际: ' + (bucket.slice(0, 3).join(' | ') || '无') + '）')
  endSection('about')
  return 'PASS'
}


/* ============================================================================
 * 10. 404：行动按钮、终端命令（tldr / hire / brief / demo lock）、chips 与字数
 * ========================================================================== */
async function notfoundSection(browser) {
  section('notfound', '404：行动按钮、终端命令、chips 与字数')
  const bucket = []
  const UNKNOWN = '/this-route-does-not-exist-xyz'
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await mockClipboard(ctx)
  const page = await ctx.newPage()
  watchErrors(page, bucket)
  await page.goto(BASE + UNKNOWN, { waitUntil: 'networkidle', timeout: 30000 })
  await page.waitForSelector('.nf', { timeout: 8000 }).catch(() => {})
  await settle(page)
  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(450)

  // —— 标题 / 主按钮 / 无旧 3 处重复提示
  const base = await page.evaluate(() => {
    const main = document.querySelector('main') || document.body
    const actions = Array.from(document.querySelectorAll('.nf__actions a, .nf__actions button')).map((el) => ({ tag: el.tagName.toLowerCase(), text: (el.textContent || '').replace(/\s+/g, ' ').trim(), href: el.getAttribute('href') }))
    const mainText = (main.innerText || '').replace(/\s+/g, ' ')
    const bodyText = (document.body.innerText || '').replace(/\s+/g, ' ')
    return {
      title: document.title, h1: (document.querySelector('h1') || {}).textContent || '',
      actions,
      mainCtrlK: (mainText.match(/Ctrl\s*K/gi) || []).length,
      bodyCtrlK: (bodyText.match(/Ctrl\s*K/gi) || []).length,
      kbdHint: document.querySelectorAll('.nf__kbd-hint').length,
      suggest: Array.from(document.querySelectorAll('.nf__suggest-item[data-suggestion]')).map((a) => ({ id: a.getAttribute('data-suggestion'), href: a.getAttribute('href'), text: (a.textContent || '').replace(/\s+/g, ' ').trim() })).slice(0, 8),
      initial: (document.querySelector('.nf__initial') || {}).textContent || '',
      chips: Array.from(document.querySelectorAll('.nf__quick-btn[data-term-cmd]')).map((b) => ({ cmd: b.getAttribute('data-term-cmd'), text: (b.textContent || '').trim() })),
      terminal: Boolean(document.querySelector('[data-terminal]')),
      input: Boolean(document.querySelector('[data-404-input]')),
    }
  })
  assert(base.title.includes('页面未找到'), '404 文档标题为「页面未找到 — 赖睿轩」（实际: ' + base.title + '）')
  assert(norm(base.h1).includes('路由未命中') && norm(base.h1).includes('404'), '404 h1 为「路由未命中 · 404」（实际: ' + norm(base.h1) + '）')
  assert(base.actions.length === 2, '404 主行动区恰 2 个按钮（返回实证台 / 全局检索；实际: ' + base.actions.length + ' → ' + base.actions.map((a) => a.text).join(' | ') + '）')
  assert(base.actions.some((a) => a.tag === 'a' && a.href === '/' && a.text.includes('返回实证台')), '主按钮 1 为「返回实证台」（指向 /）')
  assert(base.actions.some((a) => a.tag === 'button' && a.text.includes('全局检索') && !a.text.includes('Ctrl K')), '主按钮 2 为「全局检索」且不带旧「(Ctrl K)」文案（实际: ' + base.actions.map((a) => a.text).join(' | ') + '）')
  assert(base.mainCtrlK === 0, '404 正文内无 Ctrl K 重复提示（实际 main 中 ' + base.mainCtrlK + ' 处）')
  assert(base.bodyCtrlK <= 2, '全页 Ctrl K 提示仅限壳层（NavBar/Footer ≤2；实际 ' + base.bodyCtrlK + ' 处）')
  assert(base.kbdHint === 0, '旧 .nf__kbd-hint 重复提示已移除（实际: ' + base.kbdHint + '）')
  assert(base.terminal && base.input, '404 含 [data-terminal] 与 [data-404-input]')
  assert(norm(base.initial).includes(UNKNOWN) && norm(base.initial).includes('404'), '初始输出保留未知路径与 HTTP 404（实际: ' + norm(base.initial).slice(0, 120) + '）')
  const sIds = base.suggest.slice(0, 3).map((s) => s.id).sort().join(',')
  assert(base.suggest.length >= 3 && sIds === 'adaptive,home,jiangnan', '未知路径给出 3 个默认推荐（home / adaptive / jiangnan；实际: ' + base.suggest.map((s) => s.id).join(',') + '）')
  assert(base.chips.map((c) => c.cmd).join('|') === 'tldr|demo lock|ls|hire', '快捷 chips 精确为 tldr / demo lock / ls / hire（实际: ' + base.chips.map((c) => c.cmd).join(' | ') + '）')
  assert(base.chips.every((c) => c.text === c.cmd), 'chips 显示文案与命令一致（实际: ' + base.chips.map((c) => c.text).join(' | ') + '）')

  // —— 字数：404 正文（main 去空白）≤700
  const words404 = await page.evaluate(() => {
    const main = document.querySelector('main') || document.body
    return (main.innerText || '').replace(/\s+/g, '').length
  })
  assert(words404 <= 700, '404 正文可见字数（去空白）≤700（实际: ' + words404 + '；v8 目标约 530，v7 581）')
  metrics.notFoundWords = words404
  await shot(page, 'notfound-1280.png')

  // —— 全局检索按钮打开 CommandBar
  await page.click('.nf__search')
  await waitFn(page, () => { const d = document.querySelector('[role="dialog"][aria-label*="Command"]'); return Boolean(d) && d.getBoundingClientRect().height > 0 }, null, 3000)
  await sleep(450)
  const cb = await page.evaluate(() => {
    const d = document.querySelector('[role="dialog"][aria-label*="Command"]')
    const inp = d ? d.querySelector('input') : null
    return { open: Boolean(d) && d.getBoundingClientRect().height > 0, focused: Boolean(inp) && document.activeElement === inp, placeholder: inp ? inp.getAttribute('placeholder') : '' }
  })
  assert(cb.open && cb.focused, '404「全局检索」打开 CommandBar 并聚焦输入框（open=' + cb.open + ' focused=' + cb.focused + '）')
  await page.keyboard.press('Escape')
  await sleep(500)

  // —— tldr：4 条硬证据
  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(250)
  await page.click('.nf__quick-btn[data-term-cmd="tldr"]')
  await waitFn(page, () => document.querySelectorAll('[data-tldr-list] [data-tldr-item]').length >= 4, null, 4000)
  await sleep(700)
  const tldr = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('[data-tldr-list] [data-tldr-item]')).map((li) => (li.textContent || '').replace(/\s+/g, ' ').trim())
    const lastEntry = Array.from(document.querySelectorAll('[data-404-entry]')).pop()
    return { items, inputs: Array.from(document.querySelectorAll('[data-404-entry] .nf__input')).map((el) => (el.textContent || '').trim()), lastText: lastEntry ? (lastEntry.textContent || '').replace(/\s+/g, ' ').trim() : '' }
  })
  assert(tldr.items.length === 4, 'tldr 输出 4 条硬证据（实际: ' + tldr.items.length + ' 条）')
  assert(tldr.inputs.includes('tldr'), 'tldr 命令回显于终端（实际: ' + tldr.inputs.join(' / ') + '）')
  const tAll = norm(tldr.items.join(' '))
  const tNeed = [['死锁', /死锁/], ['3s', /3s|3 秒/i], ['72 万', /72\s*万/], ['5,909', /5,909/]]
  for (const [name, re] of tNeed) assert(re.test(tAll), 'tldr 硬证据含「' + name + '」（实际: ' + tAll.slice(0, 200) + '）')
  assert(/沙箱|4 层/.test(tAll), 'tldr 硬证据含离线沙箱 / 4 层闸门（实际: ' + tAll.slice(0, 200) + '）')
  metrics.tldrLines = tldr.items.length

  // —— ls：列出路由/命令
  await page.fill('[data-404-input]', 'ls')
  await page.press('[data-404-input]', 'Enter')
  await sleep(800)
  const afterLs = await page.evaluate(() => {
    const entries = Array.from(document.querySelectorAll('[data-404-entry]'))
    const last = entries[entries.length - 1]
    return { count: entries.length, out: last ? (last.textContent || '').replace(/\s+/g, ' ').trim() : '', input: last ? ((last.querySelector('.nf__input') || {}).textContent || '').trim() : '' }
  })
  assert(afterLs.count === 2 && afterLs.input === 'ls', '输入 ls + Enter 新增回显条目（entry 数=' + afterLs.count + '，输入=' + afterLs.input + '）')
  assert(/projects|resume|ai-engineering|about/.test(afterLs.out), 'ls 输出列出站点路由/页面（实际: ' + norm(afterLs.out).slice(0, 140) + '）')

  // —— hire：复制邮箱 + 60 字自荐，反馈与输出同时可见
  await page.click('.nf__quick-btn[data-term-cmd="hire"]')
  await sleep(900)
  const hire = await page.evaluate(() => {
    const fb = document.querySelector('[data-term-feedback]')
    const entries = Array.from(document.querySelectorAll('[data-404-entry]'))
    const last = entries[entries.length - 1]
    return {
      copied: (window.__copied || []).slice(),
      feedback: fb ? (fb.textContent || '').replace(/\s+/g, ' ').trim() : '',
      fbVisible: fb ? fb.getBoundingClientRect().height > 0 : false,
      entries: entries.length, lastInput: last ? ((last.querySelector('.nf__input') || {}).textContent || '').trim() : '', lastText: last ? (last.textContent || '').replace(/\s+/g, ' ').trim() : '',
      role: fb ? fb.getAttribute('role') : null, live: fb ? fb.getAttribute('aria-live') : null,
    }
  })
  assert(hire.entries === 3 && hire.lastInput === 'hire', 'hire 命令回显并新增条目（entries=' + hire.entries + ' input=' + hire.lastInput + '）')
  assert(hire.copied.some((t) => t.includes('535304334@qq.com') && t.includes('赖睿轩，南昌大学软件工程 2027 届')), 'hire 写入剪贴板 = 邮箱 + 60 字自荐（实际: ' + JSON.stringify(hire.copied).slice(0, 200) + '）')
  assert(norm(hire.feedback).includes('已复制邮箱 + 60 字自荐') && hire.fbVisible, 'hire 反馈条显示「已复制邮箱 + 60 字自荐」（实际: ' + norm(hire.feedback) + '，可见=' + hire.fbVisible + '）')
  assert(hire.role === 'status' && hire.live === 'polite', 'hire 反馈条 role=status aria-live=polite（实际: ' + hire.role + ' / ' + hire.live + '）')
  assert(hire.lastText.includes('535304334@qq.com') && hire.lastText.includes('赖睿轩，南昌大学软件工程 2027 届'), 'hire 终端输出同时列出邮箱与 60 字自荐（实际: ' + norm(hire.lastText).slice(0, 180) + '）')
  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(250)
  await shot(page, 'notfound-tldr-1280.png')

  // —— brief：开启速审并回首页
  await page.evaluate(() => document.querySelector('[data-404-input]').scrollIntoView({ block: 'center' }))
  await sleep(200)
  await page.fill('[data-404-input]', 'brief')
  await page.press('[data-404-input]', 'Enter')
  await waitFn(page, () => location.pathname === '/' && /[?&]mode=brief\b/.test(location.search), null, 6000)
  await sleep(900)
  const briefAfter = await page.evaluate(() => ({
    url: location.pathname + location.search, attr: document.documentElement.getAttribute('data-brief'),
    stored: (() => { try { return localStorage.getItem('site-brief') } catch { return null } })(),
    h1: (document.querySelector('h1') || {}).textContent || '', radar: document.querySelectorAll('[data-radar] .radar__row').length,
    pressed: (document.querySelector('[data-brief-toggle]') || { getAttribute: () => null }).getAttribute('aria-pressed'),
  }))
  assert(briefAfter.url === '/?mode=brief' || /\/\?mode=brief$/.test(briefAfter.url), 'brief 命令回到首页并带 ?mode=brief（实际: ' + briefAfter.url + '）')
  assert(briefAfter.attr === 'true' && briefAfter.stored === '1', 'brief 命令开启速审（data-brief=' + briefAfter.attr + ' storage=' + JSON.stringify(briefAfter.stored) + '）')
  assert(briefAfter.pressed === 'true' && briefAfter.radar === 4, 'brief 后首页速审态生效：开关 aria-pressed=true 且雷达表 4 行（实际: ' + briefAfter.pressed + ' / ' + briefAfter.radar + '）')
  assert(norm(briefAfter.h1).includes('写能扛并发'), 'brief 命令后落在首页实证台（h1: ' + norm(briefAfter.h1) + '）')
  // 速审状态访问 404：保持 data-brief=true 并记录 notfound-brief-1280.png
  await page.goto(BASE + '/not-found', { waitUntil: 'networkidle', timeout: 30000 })
  await page.waitForTimeout(900)
  const nfBrief = await page.evaluate(() => ({ attr: document.documentElement.getAttribute('data-brief'), title: (document.querySelector('#nf-title') || {}).textContent || '', sw: document.documentElement.scrollWidth, iw: window.innerWidth }))
  assert(nfBrief.attr === 'true' && norm(nfBrief.title).includes('路由未命中'), '速审状态下访问 404 仍保持 data-brief=true 且主标题可见（实际: attr=' + nfBrief.attr + ' title=' + norm(nfBrief.title) + '）')
  assert(nfBrief.sw <= nfBrief.iw + 1, '速审状态 404 无横向溢出（实际: sw=' + nfBrief.sw + ' / iw=' + nfBrief.iw + '）')
  await shot(page, 'notfound-brief-1280.png')
  await ctx.close()

  // —— demo lock：chip 跳首页并自动跑死锁演练
  const dctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const dpage = await dctx.newPage()
  watchErrors(dpage, bucket)
  await dpage.goto(BASE + UNKNOWN, { waitUntil: 'networkidle', timeout: 30000 })
  await dpage.waitForSelector('.nf', { timeout: 8000 }).catch(() => {})
  await settle(dpage)
  await sleep(400)
  await dpage.click('.nf__quick-btn[data-term-cmd="demo lock"]')
  await waitFn(dpage, () => location.pathname === '/' && /[?&]demo=lock\b/.test(location.search), null, 6000)
  await dpage.waitForSelector('[data-lab-panel="lock"]', { timeout: 6000 }).catch(() => {})
  const dLock = await dpage.evaluate(() => ({ url: location.pathname + location.search, panel: (document.querySelector('[data-lab-panel]') || { getAttribute: () => null }).getAttribute('data-lab-panel'), status: (document.querySelector('[data-lock-telemetry]') || { getAttribute: () => null }).getAttribute('data-lock-status') }))
  assert(dLock.url.includes('demo=lock') && dLock.panel === 'lock', 'demo lock chip → 跳首页 /?demo=lock 并激活 Lab 01（实际: ' + dLock.url + ' panel=' + dLock.panel + '）')
  await waitFn(dpage, () => { const el = document.querySelector('[data-lock-telemetry]'); return el && el.getAttribute('data-lock-status') === 'deadlock' }, null, 9000)
  await sleep(400)
  const dDead = await dpage.evaluate(() => ({ status: document.querySelector('[data-lock-telemetry]').getAttribute('data-lock-status'), text: (document.querySelector('[data-lock-telemetry]').textContent || '').replace(/\s+/g, ' ').trim() }))
  assert(dDead.status === 'deadlock' && /T1 等待/.test(dDead.text) && /T2 等待/.test(dDead.text), 'demo lock 自动完成死锁演练并显示 T1/T2 等待（实际: ' + dDead.status + ' / ' + norm(dDead.text).slice(0, 80) + '）')
  await dctx.close()

  // —— 375：无横向溢出、终端可读
  const mctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
  const mpage = await mctx.newPage()
  watchErrors(mpage, bucket)
  await mpage.goto(BASE + UNKNOWN, { waitUntil: 'networkidle', timeout: 30000 })
  await mpage.waitForSelector('.nf', { timeout: 8000 }).catch(() => {})
  await settle(mpage)
  await sleep(400)
  const mob = await mpage.evaluate(() => {
    const term = document.querySelector('[data-terminal]')
    const r = term ? term.getBoundingClientRect() : null
    const chips = Array.from(document.querySelectorAll('.nf__quick-btn')).map((b) => { const x = b.getBoundingClientRect(); return { t: (b.textContent || '').trim(), l: Math.round(x.left), r: Math.round(x.right), vis: x.width > 0 && x.height > 0 } })
    return { docSw: document.documentElement.scrollWidth, bodySw: document.body.scrollWidth, iw: window.innerWidth, termW: r ? Math.round(r.width) : 0, termL: r ? Math.round(r.left) : 0, termR: r ? Math.round(r.right) : 0, chips, actions: Array.from(document.querySelectorAll('.nf__actions a, .nf__actions button')).map((b) => { const x = b.getBoundingClientRect(); return { t: (b.textContent || '').trim(), l: Math.round(x.left), r: Math.round(x.right), vis: x.width > 0 && x.height > 0 } }) }
  })
  assert(mob.docSw <= mob.iw + 1 && mob.bodySw <= mob.iw + 1, '375 404 无横向溢出（doc=' + mob.docSw + ' body=' + mob.bodySw + ' innerWidth=' + mob.iw + '）')
  assert(mob.termW > 200 && mob.termL >= 0 && mob.termR <= mob.iw + 1, '375 终端面板完整落在视口内（宽=' + mob.termW + ' [' + mob.termL + ',' + mob.termR + ']）')
  assert(mob.chips.length === 4 && mob.chips.every((c) => c.vis && c.l >= -1 && c.r <= mob.iw + 1), '375 四枚快捷 chips 均可见且不越界（实际: ' + mob.chips.map((c) => c.t + '[' + c.l + ',' + c.r + ']').join(' | ') + '）')
  assert(mob.actions.length === 2 && mob.actions.every((a) => a.vis && a.l >= -1 && a.r <= mob.iw + 1), '375 主行动 2 按钮均在视口内')
  await shot(mpage, 'notfound-mobile-375.png')
  await mctx.close()

  assert(bucket.length === 0, '404 流程控制台无 error/pageerror（实际: ' + (bucket.slice(0, 3).join(' | ') || '无') + '）')
  endSection('notfound')
  return 'PASS'
}


/* ============================================================================
 * 10. 壳层与微文案：title/meta、Nav、视角、音效/主题、BackToTop、Footer、CommandBar、skip link
 * ========================================================================== */
async function shellSection(browser) {
  section('shell', '壳层与微文案：title/meta、Nav、CommandBar、Footer、skip link')
  const bucket = []
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await mockClipboard(ctx)
  const page = await loadPage(ctx, '/', bucket, 900)
  const shell = {}
  const EMAIL = '535304334@qq.com'

  // —— 1) 首页 title / meta / canonical 运行时
  const homeMeta = await page.evaluate(() => ({
    title: document.title,
    desc: (document.querySelector('meta[name="description"]') || {}).content || '',
    ogTitle: (document.querySelector('meta[property="og:title"]') || {}).content || '',
    ogDesc: (document.querySelector('meta[property="og:description"]') || {}).content || '',
    ogUrl: (document.querySelector('meta[property="og:url"]') || {}).content || '',
    ogImage: (document.querySelector('meta[property="og:image"]') || {}).content || '',
    canonical: (document.querySelector('link[rel="canonical"]') || {}).href || '',
    lang: document.documentElement.lang,
  }))
  assert(homeMeta.title === EXPECT_TITLE, '首页 document.title 为 v8 标题（期望: ' + EXPECT_TITLE + '；实际: ' + homeMeta.title + '）')
  assert(norm(homeMeta.desc) === EXPECT_DESC, '首页 meta description 为 v8 定位（实际: ' + norm(homeMeta.desc).slice(0, 60) + '）')
  assert(homeMeta.ogTitle === EXPECT_TITLE && norm(homeMeta.ogDesc) === EXPECT_DESC, '首页 og:title / og:description 与 v8 文案一致（实际: ' + homeMeta.ogTitle + ' / ' + norm(homeMeta.ogDesc).slice(0, 50) + '）')
  assert(/\/$/.test(homeMeta.ogUrl) && /\/$/.test(homeMeta.canonical), '首页 og:url 与 canonical 指向站点根（实际: ' + homeMeta.ogUrl + ' | ' + homeMeta.canonical + '）')
  assert(/og-image\.png$/.test(homeMeta.ogImage), '首页 og:image 指向 /og-image.png（实际: ' + homeMeta.ogImage + '）')
  assert(homeMeta.lang === 'zh-CN', 'html lang 为 zh-CN（实际: ' + homeMeta.lang + '）')

  // —— 2) 路由切换时 title / description / og:title 同步
  const TITLE_EXPECT = [
    ['/projects/jiangnan-travel', PROJECT_META['jiangnan-travel'].title + ' — 赖睿轩', PROJECT_META['jiangnan-travel'].subtitle],
    ['/ai-engineering', 'AI 护栏与开源 — 赖睿轩', '开源 Agent Skills'],
    ['/resume', '在线简历 — 赖睿轩', '在线简历'],
    ['/about', '演进与联系 — 赖睿轩', '工程演进与原则'],
    ['/not-found', '页面未找到 — 赖睿轩', '页面不存在'],
  ]
  const routeTitles = []
  for (const item of TITLE_EXPECT) {
    const route = item[0]
    const expTitle = item[1]
    const descPart = item[2]
    await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForFunction((exp) => document.title === exp, expTitle, { timeout: 5000 }).catch(() => {})
    const got = await page.evaluate(() => ({
      title: document.title,
      desc: (document.querySelector('meta[name="description"]') || {}).content || '',
      ogTitle: (document.querySelector('meta[property="og:title"]') || {}).content || '',
      ogUrl: (document.querySelector('meta[property="og:url"]') || {}).content || '',
      path: location.pathname,
    }))
    routeTitles.push(got)
    assert(got.title === expTitle, '路由 ' + route + ' 的 title 为「' + expTitle + '」（实际: ' + got.title + '）')
    assert(norm(got.desc).includes(descPart), '路由 ' + route + ' 的 meta description 同步（期望含「' + descPart + '」；实际: ' + norm(got.desc).slice(0, 60) + '）')
    assert(got.ogTitle === expTitle && got.ogUrl.endsWith(route), '路由 ' + route + ' 的 og:title / og:url 同步（实际: ' + got.ogTitle + ' | ' + got.ogUrl + '）')
  }
  shell.routeTitles = routeTitles

  // —— 回首页
  await page.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 30000 })
  await settle(page)

  // —— 3) skip link：Tab 聚焦 → Enter 跳至 main#main
  await page.evaluate(() => { window.scrollTo(0, 0); if (document.activeElement && document.activeElement.blur) document.activeElement.blur() })
  await page.waitForTimeout(200)
  await page.keyboard.press('Tab')
  await page.waitForTimeout(250)
  const skip0 = await page.evaluate(() => {
    const a = document.activeElement
    return { tag: a ? a.tagName : '', cls: a ? String(a.className || '') : '', href: a ? a.getAttribute('href') : '', text: a ? (a.textContent || '').replace(/\s+/g, ' ').trim() : '' }
  })
  assert(skip0.tag === 'A' && /skip-link/.test(skip0.cls) && skip0.href === '#main', '首个 Tab 焦点为 skip link 且 href="#main"（实际: ' + skip0.tag + ' / ' + skip0.cls + ' / ' + skip0.href + '）')
  assert(skip0.text === '跳至正文', 'skip link 文案为「跳至正文」（实际: ' + skip0.text + '）')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(650)
  const skip1 = await page.evaluate(() => ({
    hash: location.hash,
    activeId: document.activeElement ? document.activeElement.id : '',
    main: !!document.querySelector('main#main'),
    mainTabindex: (document.querySelector('main#main') || { getAttribute: () => null }).getAttribute('tabindex'),
  }))
  assert(skip1.main && skip1.mainTabindex === '-1', '页面含 main#main 且 tabindex="-1"（实际: ' + skip1.main + ' / ' + skip1.mainTabindex + '）')
  assert(skip1.hash === '#main' && skip1.activeId === 'main', 'skip link 激活后 hash=#main 且焦点落到 main（实际: ' + skip1.hash + ' / active=' + skip1.activeId + '）')
  await page.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 30000 })
  await settle(page)

  // —— 4) Nav：品牌 / 角色 / 4 链接 / 视角胶囊 / 开关可见性
  const nav = await page.evaluate(() => {
    const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0 && r.width > 0 && r.height > 0 }
    const brand = document.querySelector('.nav__brand')
    const role = document.querySelector('.nav__role')
    const lens = document.querySelector('[data-role-lens-toggle]')
    return {
      brandHref: brand ? brand.getAttribute('href') : '',
      brandText: brand ? (brand.textContent || '').replace(/\s+/g, ' ').trim() : '',
      roleText: role ? (role.textContent || '').replace(/\s+/g, ' ').trim() : '',
      roleVisible: vis(role),
      links: Array.from(document.querySelectorAll('[data-nav-link]')).map((a) => ({ text: (a.textContent || '').replace(/\s+/g, ' ').trim(), href: a.getAttribute('href'), aria: a.getAttribute('aria-label'), title: a.getAttribute('title') })),
      lensVisible: vis(lens),
      lensText: lens ? (lens.textContent || '').replace(/\s+/g, ' ').trim() : '',
      briefVisible: vis(document.querySelector('[data-brief-toggle]')),
      searchVisible: vis(document.querySelector('.nav__search')),
      soundVisible: vis(document.querySelector('[data-sound-toggle]')),
      themeVisible: vis(document.querySelector('[data-theme-toggle]')),
    }
  })
  assert(nav.brandHref === '/' && nav.brandText.includes('赖睿轩'), 'Nav 品牌链接回首页且含姓名（实际: ' + nav.brandHref + ' / ' + nav.brandText + '）')
  assert(nav.roleText === '2027 春招' && nav.roleVisible, 'Nav 角色徽标为「2027 春招」且在 1280 可见（实际: ' + nav.roleText + ' / 可见=' + nav.roleVisible + '）')
  assert(nav.links.length === 4, 'Nav 含 4 个主导航链接（实际: ' + nav.links.length + '）')
  const navWant = [['项目', '/#projects', '项目案例'], ['开源', '/ai-engineering', 'AI 护栏'], ['简历', '/resume', '在线简历'], ['关于', '/about', '演进与联系']]
  const navMismatch = nav.links.filter((l, i) => !navWant[i] || l.text !== navWant[i][0] || l.href !== navWant[i][1] || l.aria !== navWant[i][2] || l.title !== navWant[i][2])
  assert(navMismatch.length === 0, 'Nav 4 链接文案/href/aria-label 与约定一致（不符: ' + JSON.stringify(navMismatch).slice(0, 220) + '）')
  assert(nav.lensVisible && nav.lensText === '视角：全览', '1280 下顶栏可见视角胶囊且为「视角：全览」（实际: 可见=' + nav.lensVisible + ' / ' + nav.lensText + '）')
  assert(nav.briefVisible && nav.searchVisible && nav.soundVisible && nav.themeVisible, '顶栏速审 / 搜索 / 音效 / 主题均在 1280 可见（实际: ' + [nav.briefVisible, nav.searchVisible, nav.soundVisible, nav.themeVisible].join('/') + '）')
  shell.nav = nav

  // 点击「简历」→ 路由 + aria-current；点品牌回首页
  await page.click('[data-nav-link][href="/resume"]')
  await waitFn(page, () => location.pathname === '/resume', null, 6000)
  await page.waitForTimeout(800)
  const navCur = await page.evaluate(() => { const a = document.querySelector('[data-nav-link][href="/resume"]'); return { path: location.pathname, current: a ? a.getAttribute('aria-current') : null, cls: a ? a.className : '' } })
  assert(navCur.path === '/resume' && navCur.current === 'page' && /nav__link--active/.test(navCur.cls), '点击「简历」进入 /resume 且该链接 aria-current="page" + 激活态（实际: ' + navCur.path + ' / ' + navCur.current + ' / ' + navCur.cls + '）')
  await page.click('.nav__brand')
  await waitFn(page, () => location.pathname === '/', null, 6000)
  await page.waitForTimeout(800)
  assert((await page.evaluate(() => location.pathname)) === '/', '点品牌返回首页 /')

  // —— 5) 视角胶囊循环：全览 → Java 后端 → 全栈 · AI → 全览
  const lensCycle = []
  const lensSteps = [['视角：Java 后端', 'backend', 'backend'], ['视角：全栈 · AI', 'ai', 'ai'], ['视角：全览', 'all', null]]
  for (const step of lensSteps) {
    await page.click('[data-role-lens-toggle]')
    await page.waitForTimeout(400)
    const st = await page.evaluate(() => ({
      text: (document.querySelector('[data-role-lens-toggle]') || {}).textContent || '',
      dataLens: document.documentElement.dataset.lens || '',
      search: location.search,
      stored: (() => { try { return localStorage.getItem('site-lens') } catch { return null } })(),
    }))
    lensCycle.push({ text: norm(st.text), dataLens: st.dataLens, search: st.search, stored: st.stored })
    assert(norm(st.text) === step[0] && st.dataLens === step[1], '视角胶囊切到「' + step[0] + '」且 html[data-lens]=' + step[1] + '（实际: ' + norm(st.text) + ' / ' + st.dataLens + '）')
    if (step[2]) assert(new RegExp('[?&]lens=' + step[2] + '(&|$)').test(st.search) && st.stored === step[2], '视角切到 ' + step[2] + ' 时 URL ?lens=' + step[2] + ' 且 localStorage site-lens 同步（实际: ' + st.search + ' / ' + st.stored + '）')
    else assert(!/lens=/.test(st.search) && st.stored === 'all', '视角回到全览时 URL 不含 lens 且 site-lens=all（实际: ' + st.search + ' / ' + st.stored + '）')
  }
  shell.lensCycle = lensCycle

  // —— 6) 主题三态循环 + 深色首页截图（home-dark-1280.png）
  const themeState = () => page.evaluate(() => ({
    theme: document.documentElement.getAttribute('data-theme'),
    label: (document.querySelector('[data-theme-toggle]') || { getAttribute: () => '' }).getAttribute('aria-label'),
    title: (document.querySelector('[data-theme-toggle]') || { getAttribute: () => '' }).getAttribute('title'),
    stored: (() => { try { return localStorage.getItem('site-theme') } catch { return null } })(),
  }))
  const th0 = await themeState()
  assert(th0.theme === 'light' && th0.label === '主题：浅色，切换为深色' && th0.title === '切换为深色', '主题默认浅色，按钮 aria-label/title 说明下一态（实际: ' + th0.theme + ' / ' + th0.label + ' / ' + th0.title + '）')
  await page.click('[data-theme-toggle]')
  await page.waitForTimeout(900)
  const th1 = await themeState()
  assert(th1.theme === 'dark' && th1.label === '主题：深色，切换为系统' && th1.stored === 'dark', '点主题切到深色：data-theme=dark、文案切为系统、site-theme=dark（实际: ' + th1.theme + ' / ' + th1.label + ' / ' + th1.stored + '）')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(500)
  await shot(page, 'home-dark-1280.png')
  await page.click('[data-theme-toggle]')
  await page.waitForTimeout(900)
  const th2 = await themeState()
  assert(th2.label === '主题：系统，切换为浅色' && th2.title === '切换为浅色' && th2.stored === 'system', '再点主题切到系统：文案「主题：系统，切换为浅色」且 site-theme=system（实际: ' + th2.theme + ' / ' + th2.label + ' / ' + th2.stored + '）')
  await page.click('[data-theme-toggle]')
  await page.waitForTimeout(900)
  const th3 = await themeState()
  assert(th3.theme === 'light' && th3.label === '主题：浅色，切换为深色' && th3.stored === 'light', '第三次点主题回到浅色（实际: ' + th3.theme + ' / ' + th3.label + ' / ' + th3.stored + '）')
  shell.theme = [th0, th1, th2, th3]

  // —— 7) 音效开关（默认静音 → 开 → 关）
  const soundState = () => page.evaluate(() => ({
    label: (document.querySelector('[data-sound-toggle]') || { getAttribute: () => '' }).getAttribute('aria-label'),
    pressed: (document.querySelector('[data-sound-toggle]') || { getAttribute: () => '' }).getAttribute('aria-pressed'),
    ds: document.documentElement.dataset.sound || '',
    stored: (() => { try { return localStorage.getItem('site-sound') } catch { return null } })(),
  }))
  const snd0 = await soundState()
  assert(snd0.label === '音效：关 · 点击开启' && snd0.pressed === 'false' && snd0.ds === 'off', '音效默认关闭：文案「音效：关 · 点击开启」、aria-pressed=false、data-sound=off（实际: ' + snd0.label + ' / ' + snd0.pressed + ' / ' + snd0.ds + '）')
  await page.click('[data-sound-toggle]')
  await page.waitForTimeout(450)
  const snd1 = await soundState()
  assert(snd1.label === '音效：开 · 点击静音' && snd1.pressed === 'true' && snd1.ds === 'on' && snd1.stored === 'on', '点音效开启：文案「音效：开 · 点击静音」、aria-pressed=true、data-sound=on、site-sound=on（实际: ' + snd1.label + ' / ' + snd1.pressed + ' / ' + snd1.ds + ' / ' + snd1.stored + '）')
  await page.click('[data-sound-toggle]')
  await page.waitForTimeout(450)
  const snd2 = await soundState()
  assert(snd2.label === '音效：关 · 点击开启' && snd2.pressed === 'false' && snd2.ds === 'off' && snd2.stored === 'off', '再点音效关闭并持久化 off（实际: ' + snd2.label + ' / ' + snd2.ds + ' / ' + snd2.stored + '）')
  shell.sound = [snd0, snd1, snd2]

  // —— 8) BackToTop：滚到底 100% + 文案「回到顶部 · XX%」+ 点击回顶
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(1000)
  const btt1 = await page.evaluate(() => {
    const b = document.querySelector('.back-to-top')
    if (!b) return null
    const cs = getComputedStyle(b)
    return { progress: Number(b.getAttribute('data-progress')), label: b.getAttribute('aria-label'), title: b.getAttribute('title'), cls: b.className, opacity: Number(cs.opacity), scrollY: Math.round(window.scrollY) }
  })
  assert(!!btt1, '页面含 .back-to-top 回到顶部按钮')
  if (btt1) {
    assert(btt1.progress === 100, '滚到底 BackToTop 进度为 100（实际: ' + btt1.progress + '，scrollY=' + btt1.scrollY + '）')
    assert(btt1.label === '回到顶部 · 100%' && btt1.title === '回到顶部 · 100%', 'BackToTop aria-label/title 为「回到顶部 · 100%」（实际: ' + btt1.label + ' / ' + btt1.title + '）')
    assert(/^回到顶部 · \d+%$/.test(btt1.label || '') && /is-visible/.test(btt1.cls), 'BackToTop 文案格式「回到顶部 · XX%」且滚动后可见（实际: ' + btt1.label + ' / ' + btt1.cls + ' / opacity=' + btt1.opacity + '）')
    await page.click('.back-to-top')
    await page.waitForFunction(() => window.scrollY <= 4, null, { timeout: 4000 }).catch(() => {})
    await page.waitForTimeout(400)
    const btt2 = await page.evaluate(() => ({ scrollY: Math.round(window.scrollY), progress: Number((document.querySelector('.back-to-top') || { getAttribute: () => '0' }).getAttribute('data-progress')), label: (document.querySelector('.back-to-top') || { getAttribute: () => '' }).getAttribute('aria-label') }))
    assert(btt2.scrollY <= 4 && btt2.progress <= 1, '点 BackToTop 回到顶部且进度归零（实际: scrollY=' + btt2.scrollY + ' progress=' + btt2.progress + ' label=' + btt2.label + '）')
    shell.backToTop = { atBottom: btt1, afterClick: btt2 }
  }

  // —— 9) Footer：colophon / 联系入口 / 无 promo / kbd 按钮开 CommandBar
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(700)
  const footer = await page.evaluate(() => {
    const f = document.querySelector('footer.footer')
    const colophon = document.querySelector('[data-colophon]')
    const emailBtn = document.querySelector('.footer__btn')
    const gh = document.querySelector('.footer__link[href*="github.com"]')
    const resume = document.querySelector('.footer__link[href="/resume"]')
    const kbd = document.querySelector('.footer__kbd-btn')
    return {
      text: f ? (f.innerText || '').replace(/\s+/g, ' ').trim() : '',
      colophon: colophon ? (colophon.textContent || '').replace(/\s+/g, ' ').trim() : '',
      emailAria: emailBtn ? emailBtn.getAttribute('aria-label') : '',
      emailText: emailBtn ? (emailBtn.textContent || '').replace(/\s+/g, ' ').trim() : '',
      ghHref: gh ? gh.getAttribute('href') : '',
      ghTarget: gh ? gh.getAttribute('target') : '',
      ghRel: gh ? gh.getAttribute('rel') : '',
      resumeHref: resume ? resume.getAttribute('href') : '',
      kbdAria: kbd ? kbd.getAttribute('aria-label') : '',
      kbdText: kbd ? (kbd.textContent || '').replace(/\s+/g, ' ').trim() : '',
    }
  })
  assert(footer.colophon === 'Vue 3 · TS · 3 依赖 · v8.0', 'Footer colophon 为「Vue 3 · TS · 3 依赖 · v8.0」（实际: ' + footer.colophon + '）')
  assert(footer.emailAria.includes('点击复制邮箱') && footer.emailAria.includes(EMAIL), 'Footer 邮箱按钮 aria-label 提示点击复制并含邮箱（实际: ' + footer.emailAria + '）')
  assert(footer.ghHref === 'https://github.com/l535304334' && footer.ghTarget === '_blank' && /noopener/.test(footer.ghRel || ''), 'Footer GitHub 外链安全新窗口打开（实际: ' + footer.ghHref + ' / ' + footer.ghTarget + ' / ' + footer.ghRel + '）')
  assert(footer.resumeHref === '/resume', 'Footer 含简历入口 /resume（实际: ' + footer.resumeHref + '）')
  assert(!/自荐|电梯|100 字|复制 100/.test(footer.text), 'Footer 无自荐语/100 字 promo 按钮（实际文本片段: ' + footer.text.slice(0, 140) + '）')
  assert(footer.kbdAria.includes('检索页面') && /Ctrl/.test(footer.kbdText), 'Footer 含 ⌘/Ctrl K 检索入口（实际: ' + footer.kbdAria + ' / ' + footer.kbdText + '）')
  await page.click('.footer__btn')
  await page.waitForTimeout(450)
  const copiedEmail = await page.evaluate(() => ({ last: (window.__copied || [])[(window.__copied || []).length - 1] || '', text: (document.querySelector('.footer__btn') || {}).textContent || '', cls: (document.querySelector('.footer__btn') || {}).className || '' }))
  assert((copiedEmail.last || '').includes(EMAIL), '点 Footer 邮箱按钮复制 535304334@qq.com（实际: ' + JSON.stringify(copiedEmail.last) + '）')
  assert(copiedEmail.text.includes('已复制邮箱') && /is-copied/.test(copiedEmail.cls), 'Footer 邮箱按钮复制后反馈「已复制邮箱」（实际: ' + copiedEmail.text.replace(/\s+/g, ' ').trim() + ' / ' + copiedEmail.cls + '）')
  shell.footer = footer

  // —— 10) CommandBar：Ctrl+K 打开 / eyebrow / placeholder / footer / 空态 / 60 字 / 速审 / 视角
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  await page.keyboard.press('Control+k')
  await page.waitForSelector('.cmdbar[role="dialog"]', { timeout: 4000 }).catch(() => {})
  await page.waitForTimeout(450)
  const cmd0 = await page.evaluate(() => {
    const d = document.querySelector('.cmdbar[role="dialog"]')
    if (!d) return null
    const input = d.querySelector('.cmdbar__input')
    const items = Array.from(d.querySelectorAll('.cmdbar__item')).map((b) => ({ id: b.getAttribute('data-cmd-id'), label: (b.querySelector('.cmdbar__label') || {}).textContent || '', hint: (b.querySelector('.cmdbar__hint') || {}).textContent || '' })).filter((i) => i.id)
    return {
      role: d.getAttribute('role'), modal: d.getAttribute('aria-modal'), aria: d.getAttribute('aria-label'),
      eyebrow: (d.querySelector('.cmdbar__eyebrow') || {}).textContent || '',
      placeholder: input ? input.getAttribute('placeholder') : '',
      focused: document.activeElement === input,
      footer: (d.querySelector('.cmdbar__footer') || {}).innerText || '',
      items,
    }
  })
  assert(!!cmd0, 'Ctrl+K 打开 CommandBar（.cmdbar[role="dialog"]）')
  if (cmd0) {
    assert(cmd0.role === 'dialog' && cmd0.modal === 'true' && /Command Palette/.test(cmd0.aria || ''), 'CommandBar role=dialog / aria-modal=true / aria-label 含 Command Palette（实际: ' + cmd0.role + ' / ' + cmd0.modal + ' / ' + cmd0.aria + '）')
    assert(norm(cmd0.eyebrow) === 'COMMAND PALETTE', 'CommandBar eyebrow 为「COMMAND PALETTE」（实际: ' + norm(cmd0.eyebrow) + '）')
    assert(cmd0.placeholder === '输入机制词 / 页面 / 演练...', 'CommandBar 输入框 placeholder 为约定文案（实际: ' + cmd0.placeholder + '）')
    assert(cmd0.focused === true, 'CommandBar 打开后焦点落在输入框')
    const foot = norm(cmd0.footer)
    assert(foot.includes('选择') && foot.includes('直达') && foot.includes('退出') && /B\s*速审/.test(foot), 'CommandBar 页脚含 ↑↓ 选择 / ↵ 直达 / ESC 退出 / B 速审（实际: ' + foot + '）')
    const cmdIdMap = {}
    cmd0.items.forEach((i) => { cmdIdMap[i.id] = i })
    shell.commandBar = { count: cmd0.items.length, has: { brief: !!cmdIdMap['act-brief'], promo: !!cmdIdMap['act-promo'], email: !!cmdIdMap['act-email'], lensBackend: !!cmdIdMap['act-lens-backend'], lensAll: !!cmdIdMap['act-lens-all'] } }
    assert(!!cmdIdMap['act-brief'] && norm(cmdIdMap['act-brief'].label) === '切换 30s 速审模式 (B)', 'CommandBar 含「切换 30s 速审模式 (B)」命令（实际: ' + (cmdIdMap['act-brief'] ? norm(cmdIdMap['act-brief'].label) : '缺失') + '）')
    assert(!!cmdIdMap['act-promo'] && norm(cmdIdMap['act-promo'].label) === '复制 60 字电梯介绍', 'CommandBar 含「复制 60 字电梯介绍」命令（实际: ' + (cmdIdMap['act-promo'] ? norm(cmdIdMap['act-promo'].label) : '缺失') + '）')
    assert(!!cmdIdMap['act-email'] && norm(cmdIdMap['act-email'].label) === '复制邮箱', 'CommandBar 含「复制邮箱」命令（实际: ' + (cmdIdMap['act-email'] ? norm(cmdIdMap['act-email'].label) : '缺失') + '）')
    assert(!!cmdIdMap['act-lens-backend'] && norm(cmdIdMap['act-lens-backend'].label) === '切换全站视角为 Java 后端', 'CommandBar 含「切换全站视角为 Java 后端」命令（实际: ' + (cmdIdMap['act-lens-backend'] ? norm(cmdIdMap['act-lens-backend'].label) : '缺失') + '）')
    assert(!!cmdIdMap['act-lens-all'] && !!cmdIdMap['act-lens-ai'], 'CommandBar 含三档视角命令（全览 / Java 后端 / 全栈 · AI）')
  }

  // 空态
  await page.fill('.cmdbar__input', 'zzz-no-such-command')
  await page.waitForTimeout(420)
  const empty = await page.evaluate(() => { const e = document.querySelector('.cmdbar__empty'); const items = document.querySelectorAll('.cmdbar__item').length; return { text: e ? (e.textContent || '').replace(/\s+/g, ' ').trim() : '', visible: !!e && e.getBoundingClientRect().height > 0, items } })
  assert(empty.visible && empty.items === 0 && empty.text.includes('未命中') && empty.text.includes('zzz-no-such-command'), 'CommandBar 空态显示未命中与关键词（实际: ' + empty.text + ' / items=' + empty.items + '）')
  assert(['SKIP LOCKED', 'LinUCB', 'Zip Slip', '简历'].every((k) => empty.text.includes(k)), 'CommandBar 空态建议含 SKIP LOCKED / LinUCB / Zip Slip / 简历（实际: ' + empty.text + '）')

  // 复制 60 字电梯介绍
  await page.fill('.cmdbar__input', '电梯')
  await page.waitForTimeout(420)
  const promoItem = await page.$('[data-cmd-id="act-promo"]')
  assert(!!promoItem, '搜索「电梯」后出现「复制 60 字电梯介绍」命令项')
  if (promoItem) {
    await page.click('[data-cmd-id="act-promo"]')
    await page.waitForTimeout(260)
    const promo = await page.evaluate(() => {
      const el = document.querySelector('[data-cmd-id="act-promo"]')
      return { last: (window.__copied || [])[(window.__copied || []).length - 1] || '', label: el ? (el.querySelector('.cmdbar__label') || {}).textContent || '' : '', open: !!document.querySelector('.cmdbar[role="dialog"]') }
    })
    const promoClean = compact(promo.last)
    assert(promoClean.length === 60, 'CommandBar 复制 60 字电梯介绍：剪贴板去空白后恰 60 字（实际: ' + promoClean.length + ' 字）')
    assert(promoClean.startsWith('赖睿轩') && promo.last.includes('南昌大学'), 'CommandBar 复制的自荐语为 SELF_PROMO_TEXT（含姓名与学校；实际: ' + promo.last.slice(0, 46) + '…）')
    assert(norm(promo.label) === '已复制', 'CommandBar 复制后该项标签即时反馈「已复制」（实际: ' + norm(promo.label) + '）')
    await page.waitForTimeout(850)
    assert((await page.evaluate(() => !!document.querySelector('.cmdbar[role="dialog"]'))) === false, 'CommandBar 复制后自动关闭')
    shell.commandBar.promo = { cleanLen: promoClean.length, text: promo.last }
  }

  // 速审命令：切换 30s 速审（弹层关闭后状态生效）
  await page.keyboard.press('Control+k')
  await page.waitForTimeout(450)
  await page.click('[data-cmd-id="act-brief"]')
  await page.waitForTimeout(700)
  const briefByCmd = await page.evaluate(() => ({
    attr: document.documentElement.getAttribute('data-brief'), url: location.pathname + location.search,
    stored: (() => { try { return localStorage.getItem('site-brief') } catch { return null } })(),
    pressed: (document.querySelector('[data-brief-toggle]') || { getAttribute: () => null }).getAttribute('aria-pressed'),
    open: !!document.querySelector('.cmdbar[role="dialog"]'),
  }))
  assert(briefByCmd.attr === 'true' && briefByCmd.stored === '1' && /[?&]mode=brief\b/.test(briefByCmd.url), 'CommandBar「切换 30s 速审模式」开启速审：data-brief=true、site-brief=1、URL mode=brief（实际: ' + briefByCmd.attr + ' / ' + briefByCmd.stored + ' / ' + briefByCmd.url + '）')
  assert(briefByCmd.pressed === 'true' && briefByCmd.open === false, 'CommandBar 速审命令关闭面板并同步开关 aria-pressed=true（实际: ' + briefByCmd.pressed + ' / open=' + briefByCmd.open + '）')
  await page.click('[data-brief-toggle]')
  await page.waitForTimeout(500)
  const briefOff = await page.evaluate(() => ({ attr: document.documentElement.getAttribute('data-brief'), url: location.pathname + location.search }))
  assert(briefOff.attr === 'false' && !/mode=brief/.test(briefOff.url), '点顶栏开关关闭速审后 data-brief=false 且 URL 清理 mode（实际: ' + briefOff.attr + ' / ' + briefOff.url + '）')

  // 视角命令：Java 后端 → 全览
  await page.keyboard.press('Control+k')
  await page.waitForTimeout(450)
  await page.click('[data-cmd-id="act-lens-backend"]')
  await page.waitForTimeout(550)
  const lensByCmd = await page.evaluate(() => ({ dataLens: document.documentElement.dataset.lens || '', lensText: (document.querySelector('[data-role-lens-toggle]') || {}).textContent || '', search: location.search }))
  assert(lensByCmd.dataLens === 'backend' && norm(lensByCmd.lensText) === '视角：Java 后端' && /[?&]lens=backend(&|$)/.test(lensByCmd.search), 'CommandBar 切视角为 Java 后端：data-lens=backend、顶栏文案与 URL 同步（实际: ' + lensByCmd.dataLens + ' / ' + norm(lensByCmd.lensText) + ' / ' + lensByCmd.search + '）')
  await page.keyboard.press('Control+k')
  await page.waitForTimeout(450)
  await page.click('[data-cmd-id="act-lens-all"]')
  await page.waitForTimeout(550)
  const lensByCmd2 = await page.evaluate(() => ({ dataLens: document.documentElement.dataset.lens || '', lensText: (document.querySelector('[data-role-lens-toggle]') || {}).textContent || '', search: location.search }))
  assert(lensByCmd2.dataLens === 'all' && norm(lensByCmd2.lensText) === '视角：全览' && !/lens=/.test(lensByCmd2.search), 'CommandBar 切视角回全览并清理 URL（实际: ' + lensByCmd2.dataLens + ' / ' + norm(lensByCmd2.lensText) + ' / ' + lensByCmd2.search + '）')

  // Esc 关闭 + Footer 的 ⌘/Ctrl K 入口
  await page.keyboard.press('Control+k')
  await page.waitForTimeout(450)
  assert(await page.evaluate(() => !!document.querySelector('.cmdbar[role="dialog"]')), '再次 Ctrl+K 打开 CommandBar')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(450)
  assert((await page.evaluate(() => !!document.querySelector('.cmdbar[role="dialog"]'))) === false, 'Esc 关闭 CommandBar')
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(600)
  await page.click('.footer__kbd-btn')
  await page.waitForTimeout(500)
  assert(await page.evaluate(() => !!document.querySelector('.cmdbar[role="dialog"]')), 'Footer 的 ⌘/Ctrl K 按钮打开 CommandBar')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(400)
  assert((await page.evaluate(() => !!document.querySelector('.cmdbar[role="dialog"]'))) === false, 'Footer 打开的 CommandBar 可按 Esc 关闭')

  shell.commandBar.briefByCmd = briefByCmd
  shell.commandBar.lensByCmd = { backend: lensByCmd, all: lensByCmd2 }
  metrics.shell = shell
  assert(bucket.length === 0, '壳层流程控制台无 error/pageerror（实际: ' + (bucket.slice(0, 3).join(' | ') || '无') + '）')
  await ctx.close()
  endSection('shell')
  return 'PASS'
}


/* ============================================================================
 * 11. 响应式溢出矩阵：375/768/1280/1440 × 9 路由；375 顶栏单行、4 页签同屏、CommandBar 视角
 * ========================================================================== */
const RESPONSIVE_VIEWPORTS = [
  { name: '375', width: 375, height: 812 },
  { name: '768', width: 768, height: 1024 },
  { name: '1280', width: 1280, height: 800 },
  { name: '1440', width: 1440, height: 900 },
]

async function responsiveSection(browser) {
  section('responsive', '响应式溢出矩阵（375/768/1280/1440 × 9 路由）')
  const bucket = []
  const matrix = []
  const rsp = {}

  // —— 1) 溢出矩阵：每个视口 × 每条路由，doc/body scrollWidth 不得超过 innerWidth（允许 1px 舍入）
  for (const vp of RESPONSIVE_VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } })
    const page = await ctx.newPage()
    watchErrors(page, bucket)
    for (const route of ROUTES) {
      await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 30000 })
      await page.waitForTimeout(route === '/' ? 900 : 650)
      const m = await page.evaluate(() => {
        const iw = window.innerWidth
        const inScrollable = (el) => { let p = el.parentElement; while (p && p !== document.body && p !== document.documentElement) { const cs = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(cs.overflowX || '')) return true; p = p.parentElement } return false }
        const offenders = []
        for (const el of Array.from(document.querySelectorAll('body *'))) {
          const cs = getComputedStyle(el)
          if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed') continue
          const r = el.getBoundingClientRect()
          if (r.width === 0 || r.height === 0) continue
          if (r.right > iw + 1.5 && !inScrollable(el)) {
            offenders.push({ tag: el.tagName.toLowerCase(), cls: String(el.className || '').slice(0, 44), right: Math.round(r.right), w: Math.round(r.width) })
            if (offenders.length >= 6) break
          }
        }
        return { sw: document.documentElement.scrollWidth, bodySw: document.body.scrollWidth, iw, sh: document.documentElement.scrollHeight, offenders }
      })
      matrix.push({ vp: vp.name, route, sw: m.sw, iw: m.iw, bodySw: m.bodySw, sh: m.sh, offenders: m.offenders })
      assert(m.sw <= m.iw + 1 && m.bodySw <= m.iw + 1, '[' + vp.name + '×' + vp.height + '] ' + route + ' 无横向溢出（doc.scrollWidth=' + m.sw + ' / body=' + m.bodySw + ' / innerWidth=' + m.iw + '；越界节点: ' + JSON.stringify(m.offenders).slice(0, 200) + '）')
    }
    await ctx.close()
  }
  rsp.matrix = matrix.map((m) => ({ vp: m.vp, route: m.route, sw: m.sw, iw: m.iw, sh: m.sh }))

  // —— 2) 375：顶栏单行、4 链接 + 速审/搜索/音效/主题全保留、视角胶囊收进 CommandBar
  const mctx = await browser.newContext({ viewport: { width: 375, height: 812 } })
  await mockClipboard(mctx)
  const mpage = await loadPage(mctx, '/', bucket, 900)
  const navM = await mpage.evaluate(() => {
    const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); const b = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && b.width > 0 && b.height > 0 }
    const inner = document.querySelector('.nav__inner')
    const r = inner.getBoundingClientRect()
    const controls = Array.from(document.querySelectorAll('.nav__brand, [data-nav-link], [data-brief-toggle], .nav__search, [data-sound-toggle], [data-theme-toggle]')).filter(vis)
    const rects = controls.map((el) => { const b = el.getBoundingClientRect(); return { tag: el.tagName.toLowerCase(), cls: String(el.className || '').slice(0, 30), l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom) } })
    const links = Array.from(document.querySelectorAll('[data-nav-link]'))
    return {
      iw: window.innerWidth, sw: document.documentElement.scrollWidth,
      navTop: Math.round(r.top), navBottom: Math.round(r.bottom), navH: Math.round(r.height), navW: Math.round(r.width),
      linkCount: links.filter(vis).length, linkTexts: links.filter(vis).map((a) => (a.textContent || '').trim()),
      briefVisible: vis(document.querySelector('[data-brief-toggle]')), searchVisible: vis(document.querySelector('.nav__search')), soundVisible: vis(document.querySelector('[data-sound-toggle]')), themeVisible: vis(document.querySelector('[data-theme-toggle]')),
      roleVisible: vis(document.querySelector('.nav__role')), lensVisible: vis(document.querySelector('[data-role-lens-toggle]')),
      brandText: (document.querySelector('.nav__brand') || {}).textContent || '',
      controls: rects,
    }
  })
  assert(navM.sw <= navM.iw + 1 && navM.navW <= navM.iw + 1, '375 顶栏与页面无横向溢出（doc=' + navM.sw + ' nav=' + navM.navW + ' / iw=' + navM.iw + '）')
  assert(navM.linkCount === 4 && navM.briefVisible && navM.searchVisible && navM.soundVisible && navM.themeVisible, '375 保留 4 个主导航链接 + 速审/搜索/音效/主题（实际: 链接=' + navM.linkCount + ' 速审/搜索/音效/主题=' + [navM.briefVisible, navM.searchVisible, navM.soundVisible, navM.themeVisible].join('/') + '）')
  assert(navM.controls.length >= 8 && navM.controls.every((c) => c.l >= -0.5 && c.r <= navM.iw + 0.5), '375 顶栏全部控件落在视口内（实际: ' + navM.controls.length + ' 个；越界=' + JSON.stringify(navM.controls.filter((c) => c.l < -0.5 || c.r > navM.iw + 0.5)).slice(0, 160) + '）')
  const rowSpread = Math.max(...navM.controls.map((c) => c.b)) - Math.min(...navM.controls.map((c) => c.t))
  assert(rowSpread <= 36, '375 顶栏控件保持单行不换行（纵向跨度 ' + rowSpread + 'px，阈值 ≤36；nav 高 ' + navM.navH + 'px）')
  assert(navM.roleVisible === false && navM.lensVisible === false, '375 隐藏角色徽标与视角胶囊（实际: role=' + navM.roleVisible + ' lens=' + navM.lensVisible + '）')
  rsp.navMobile = { rowSpread, linkCount: navM.linkCount, controls: navM.controls.length, navH: navM.navH }

  // 375：CommandBar 在视口内，且视角命令可用（<980px 视角移入 CommandBar）
  await mpage.click('.nav__search')
  await mpage.waitForSelector('.cmdbar[role="dialog"]', { timeout: 4000 }).catch(() => {})
  await mpage.waitForTimeout(450)
  const cmd375 = await mpage.evaluate(() => {
    const d = document.querySelector('.cmdbar[role="dialog"]')
    if (!d) return null
    const r = d.getBoundingClientRect()
    return { l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), iw: window.innerWidth, hasLensBackend: !!d.querySelector('[data-cmd-id="act-lens-backend"]'), hasLensAll: !!d.querySelector('[data-cmd-id="act-lens-all"]'), hasBrief: !!d.querySelector('[data-cmd-id="act-brief"]') }
  })
  assert(!!cmd375, '375 点搜索按钮打开 CommandBar')
  if (cmd375) {
    assert(cmd375.l >= -0.5 && cmd375.r <= cmd375.iw + 0.5, '375 CommandBar 面板在视口内（实际: ' + cmd375.l + '–' + cmd375.r + ' / iw=' + cmd375.iw + '）')
    assert(cmd375.hasLensBackend && cmd375.hasLensAll && cmd375.hasBrief, '375 CommandBar 含三档视角命令与速审命令（实际: ' + [cmd375.hasLensBackend, cmd375.hasLensAll, cmd375.hasBrief].join('/') + '）')
    await mpage.click('[data-cmd-id="act-lens-backend"]')
    await mpage.waitForTimeout(550)
    const lens375 = await mpage.evaluate(() => ({ dataLens: document.documentElement.dataset.lens || '', search: location.search, stored: (() => { try { return localStorage.getItem('site-lens') } catch { return null } })() }))
    assert(lens375.dataLens === 'backend' && /[?&]lens=backend(&|$)/.test(lens375.search) && lens375.stored === 'backend', '375 通过 CommandBar 切到 Java 后端视角并同步 URL/localStorage（实际: ' + lens375.dataLens + ' / ' + lens375.search + ' / ' + lens375.stored + '）')
    await mpage.goto(BASE + '/resume', { waitUntil: 'networkidle', timeout: 30000 })
    await mpage.waitForTimeout(800)
    const resumeLens = await mpage.evaluate(() => ({ dataLens: document.documentElement.dataset.lens || '', rootLens: (document.querySelector('.resume') || { getAttribute: () => null }).getAttribute('data-lens'), hint: (document.querySelector('[data-resume-hint]') || {}).textContent || '' }))
    assert(resumeLens.rootLens === 'backend' && /后端视角/.test(resumeLens.hint), '375 CommandBar 切视角后进入 /resume 仍为后端视角（实际: root=' + resumeLens.rootLens + ' / hint=' + norm(resumeLens.hint) + '）')
    rsp.lens375 = lens375
  }

  // 375：案卷 4 个 Tab 同屏且不越界
  await mpage.goto(BASE + '/projects/jiangnan-travel', { waitUntil: 'networkidle', timeout: 30000 })
  await mpage.waitForSelector('[data-detail-tab]', { timeout: 8000 }).catch(() => {})
  await mpage.waitForTimeout(800)
  const tabs375 = await mpage.evaluate(() => {
    const tabs = Array.from(document.querySelectorAll('[data-detail-tab]')).map((b) => { const r = b.getBoundingClientRect(); return { val: b.getAttribute('data-detail-tab'), l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), vis: getComputedStyle(b).display !== 'none' && r.width > 0 } })
    return { iw: window.innerWidth, sw: document.documentElement.scrollWidth, tabs }
  })
  const visTabs375 = tabs375.tabs.filter((t) => t.vis)
  assert(visTabs375.length === 4, '375 案卷 4 个视窗 Tab 均可见（实际: ' + visTabs375.length + '）')
  assert(visTabs375.every((t) => t.l >= -0.5 && t.r <= tabs375.iw + 0.5), '375 案卷 4 个 Tab 均在视口内不截断（实际: ' + JSON.stringify(visTabs375.map((t) => [t.val, t.l, t.r])).slice(0, 200) + ' / iw=' + tabs375.iw + '）')
  const tabRowSpread = Math.max(...visTabs375.map((t) => t.t)) - Math.min(...visTabs375.map((t) => t.t))
  assert(tabRowSpread <= 10, '375 案卷 4 个 Tab 同屏同排（纵向跨度 ' + tabRowSpread + 'px，阈值 ≤10）')
  rsp.tabs375 = visTabs375.map((t) => ({ val: t.val, l: t.l, r: t.r }))
  await mctx.close()

  // —— 3) 768：视角胶囊隐藏（role 仍显示），CommandBar 切视角；home-768 / shell-responsive-768 截图
  const tctx = await browser.newContext({ viewport: { width: 768, height: 1024 } })
  const tpage = await loadPage(tctx, '/', bucket, 900)
  await settle(tpage)
  const nav768 = await tpage.evaluate(() => {
    const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); const b = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && b.width > 0 && b.height > 0 }
    return { lensVisible: vis(document.querySelector('[data-role-lens-toggle]')), roleVisible: vis(document.querySelector('.nav__role')), linksVisible: Array.from(document.querySelectorAll('[data-nav-link]')).filter(vis).length, sw: document.documentElement.scrollWidth, iw: window.innerWidth }
  })
  assert(nav768.lensVisible === false && nav768.roleVisible === true, '768 下视角胶囊隐藏、角色徽标仍显示（实际: lens=' + nav768.lensVisible + ' role=' + nav768.roleVisible + '）')
  assert(nav768.linksVisible === 4 && nav768.sw <= nav768.iw + 1, '768 保留 4 个导航链接且无横向溢出（实际: links=' + nav768.linksVisible + ' sw=' + nav768.sw + ' / iw=' + nav768.iw + '）')
  await shot(tpage, 'home-768.png')
  await tpage.evaluate(() => window.scrollTo(0, 0))
  await tpage.waitForTimeout(300)
  await tpage.keyboard.press('Control+k')
  await tpage.waitForSelector('.cmdbar[role="dialog"]', { timeout: 4000 }).catch(() => {})
  await tpage.waitForTimeout(450)
  const cmd768 = await tpage.evaluate(() => { const d = document.querySelector('.cmdbar[role="dialog"]'); if (!d) return null; const r = d.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), iw: window.innerWidth, lensItems: Array.from(d.querySelectorAll('[data-cmd-id^="act-lens-"]')).length } })
  assert(!!cmd768 && cmd768.l >= -0.5 && cmd768.r <= cmd768.iw + 0.5 && cmd768.lensItems === 3, '768 CommandBar 在视口内且含 3 条视角命令（实际: ' + JSON.stringify(cmd768) + '）')
  await shot(tpage, 'shell-responsive-768.png', { fullPage: false })
  await tpage.click('[data-cmd-id="act-lens-backend"]')
  await tpage.waitForTimeout(550)
  const lens768 = await tpage.evaluate(() => ({ dataLens: document.documentElement.dataset.lens || '', search: location.search }))
  assert(lens768.dataLens === 'backend', '768 通过 CommandBar 切到 Java 后端视角（实际: ' + lens768.dataLens + ' / ' + lens768.search + '）')
  await tpage.goto(BASE + '/resume', { waitUntil: 'networkidle', timeout: 30000 })
  await tpage.waitForTimeout(800)
  const resume768 = await tpage.evaluate(() => ({ rootLens: (document.querySelector('.resume') || { getAttribute: () => null }).getAttribute('data-lens'), hint: (document.querySelector('[data-resume-hint]') || {}).textContent || '', marks: document.querySelectorAll('.resume mark').length }))
  assert(resume768.rootLens === 'backend' && /后端视角 · \d+ 处高亮/.test(norm(resume768.hint)) && resume768.marks === 21, '768 视角经 CommandBar 生效到简历：后端视角 + 21 处高亮（实际: ' + resume768.rootLens + ' / ' + norm(resume768.hint) + ' / marks=' + resume768.marks + '）')
  await tpage.keyboard.press('Control+k')
  await tpage.waitForTimeout(450)
  await tpage.click('[data-cmd-id="act-lens-all"]')
  await tpage.waitForTimeout(550)
  const lens768b = await tpage.evaluate(() => ({ dataLens: document.documentElement.dataset.lens || '', search: location.search }))
  assert(lens768b.dataLens === 'all' && !/lens=/.test(lens768b.search), '768 通过 CommandBar 切回全览（实际: ' + lens768b.dataLens + ' / ' + lens768b.search + '）')
  await tctx.close()

  rsp.lens768 = { backend: lens768, reset: lens768b }
  metrics.responsive = rsp
  assert(bucket.length === 0, '响应式流程控制台无 error/pageerror（实际: ' + (bucket.slice(0, 3).join(' | ') || '无') + '）')
  endSection('responsive')
  return 'PASS'
}


/* ============================================================================
 * 12. 无障碍与降级：WCAG AA 对比抽样（浅/深/速审/简历）+ prefers-reduced-motion
 * ========================================================================== */
const A11Y_CONTRAST_SETS = [
  { name: 'home-light', route: '/', setup: null, selectors: ['.hero__badge-text', '.hero__title', '.hero__title-accent', '.hero__resume', '.hero__trigger-label', '.hero__cta', '.hero__github', '.bento-card__value', '.bento-stat__value', '.footer__colophon', '.nav__link', '.nav__role'] },
  { name: 'home-dark', route: '/', setup: 'dark', selectors: ['.hero__badge-text', '.hero__title', '.hero__title-accent', '.hero__resume', '.hero__trigger-label', '.hero__cta', '.hero__github', '.bento-card__value', '.bento-stat__value', '.footer__colophon', '.nav__link', '.nav__role'] },
  { name: 'home-brief', route: '/', setup: 'brief', selectors: ['.brief-matrix th', '.radar__link', '.radar__cell', '.radar__action', '.hero__title', '.nav__brief-text'] },
  { name: 'detail-light', route: '/projects/jiangnan-travel', setup: null, selectors: ['.verdict__title', '.verdict__subtitle', '.verdict__constraint-text', '.challenge-card__title', '.challenge-part__content', '.rail-btn', '.challenge-badge'] },
  { name: 'resume-light', route: '/resume', setup: null, selectors: ['.sheet__name', '.sheet__email', '.sec__title', '.bullets li', '.resume__lens-hint', '.resume__home-btn', '.resume__copy-text-btn'] },
  { name: 'resume-brief', route: '/resume', setup: 'resume-brief', selectors: ['[data-resume-hint]', '.sheet__email', '.brief-keep', '.sec__title'] },
  { name: 'ai-light', route: '/ai-engineering', setup: null, selectors: ['.oss__title', '.oss__sec-title', '.workflow__detail-title', '.workflow__resp', '.workflow__node', '.audit-table td'] },
  { name: 'about-light', route: '/about', setup: null, selectors: ['.about__title', '.about__sec-title', '.about__sub', '.contact__title', '.about__fact', '.about__note'] },
  { name: 'notfound-light', route: '/not-found', setup: null, selectors: ['.nf__title', '.nf__text', '.nf__prompt', '.nf__input', '.nf__quick-btn', '.nf__diag-path'] },
]

const CONTRAST_EVAL = (selectors) => {
  const parse = (s) => { const m = String(s || '').match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[,\s\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 } }
  const blend = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 })
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b) }
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) }
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
  const out = []
  const skipped = []
  const seen = new Set()
  for (const sel of selectors) {
    let els = []
    try { els = Array.from(document.querySelectorAll(sel)) } catch { continue }
    for (const el of els.slice(0, 3)) {
      const cs = getComputedStyle(el)
      if (cs.display === 'none' || cs.visibility === 'hidden') continue
      const r = el.getBoundingClientRect()
      if (r.width < 2 || r.height < 2) continue
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24)
      if (!text) continue
      const key = sel + '|' + text
      if (seen.has(key)) continue
      seen.add(key)
      // 祖先链：透明度累乘 + 背景层收集（遇到渐变/图片背景则跳过，避免误判）
      let op = 1, p = el, layers = [], grad = false, hidden = false
      while (p) {
        const pcs = getComputedStyle(p)
        op *= parseFloat(pcs.opacity || '1')
        if (pcs.visibility === 'hidden' || pcs.display === 'none') { hidden = true; break }
        if (pcs.backgroundImage && pcs.backgroundImage !== 'none') { grad = true; break }
        const c = parse(pcs.backgroundColor)
        if (c && c.a > 0) { layers.push(c); if (c.a >= 0.999) break }
        p = p.parentElement
      }
      if (hidden) continue
      if (grad || op < 0.9) { skipped.push(sel + ':' + (grad ? 'gradient' : 'opacity')); continue }
      let bg = { r: 255, g: 255, b: 255, a: 1 }
      for (let i = layers.length - 1; i >= 0; i--) bg = blend(layers[i], bg)
      const fg = parse(cs.color)
      if (!fg) continue
      const fgb = blend({ r: fg.r, g: fg.g, b: fg.b, a: fg.a * op }, bg)
      const cr = Math.round(ratio(fgb, bg) * 100) / 100
      const fs = parseFloat(cs.fontSize) || 16
      const fw = parseInt(cs.fontWeight, 10) || 400
      const large = fs >= 24 || (fs >= 18.66 && fw >= 700)
      out.push({ sel, text, cr, fs: Math.round(fs), fw, large, fg: hex(fgb), bg: hex(bg), need: large ? 3 : 4.5 })
    }
  }
  return { samples: out, skipped }
}

async function a11ySection(browser) {
  section('a11y', '无障碍与降级：WCAG AA 对比抽样 + prefers-reduced-motion')
  const bucket = []
  const a11y = { contrast: {}, reduced: {} }
  let worstAll = 99
  let sampleTotal = 0

  // —— 1) 对比抽样：9 组场景（浅色 / 深色 / 速审 / 简历速审 / 详情 / AI / 关于 / 404）
  for (const set of A11Y_CONTRAST_SETS) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await ctx.newPage()
    watchErrors(page, bucket)
    if (set.setup === 'dark') {
      await page.addInitScript(() => { try { localStorage.setItem('site-theme', 'dark') } catch {} })
    }
    await page.goto(BASE + set.route, { waitUntil: 'networkidle', timeout: 30000 })
    await page.waitForTimeout(set.route === '/' ? 1000 : 850)
    if (set.setup === 'brief') {
      await page.click('[data-brief-toggle]')
      await page.waitForSelector('.brief-matrix', { timeout: 5000 }).catch(() => {})
      await page.waitForTimeout(500)
      const briefOn = await page.evaluate(() => document.documentElement.dataset.brief === 'true')
      assert(briefOn, '对比抽样[' + set.name + '] 速审已开启前采样（实际 data-brief=' + briefOn + '）')
    }
    if (set.setup === 'resume-brief') {
      await page.goto(BASE + '/resume?lens=backend', { waitUntil: 'networkidle', timeout: 30000 })
      await page.waitForTimeout(900)
      await page.click('[data-resume-brief-toggle]')
      await page.waitForTimeout(650)
    }
    const res = await page.evaluate(CONTRAST_EVAL, set.selectors)
    const samples = res.samples
    const fails = samples.filter((s) => s.cr < s.need)
    const worst = samples.length ? Math.min(...samples.map((s) => s.cr / s.need)) : 0
    const worstAbs = samples.length ? Math.min(...samples.map((s) => s.cr)) : 0
    a11y.contrast[set.name] = { samples: samples.length, skipped: res.skipped.length, worst: worstAbs, fails: fails.map((f) => ({ sel: f.sel, text: f.text, cr: f.cr, need: f.need })) }
    sampleTotal += samples.length
    worstAll = Math.min(worstAll, worstAbs)
    assert(samples.length >= 4, '对比抽样[' + set.name + '] 有效样本 ≥4（实际: ' + samples.length + '；skipped=' + res.skipped.length + '：' + res.skipped.slice(0, 8).join(',') + '）')
    assert(fails.length === 0, '对比抽样[' + set.name + '] 全部达 WCAG AA（4.5:1 / 大字 3:1；实际失败 ' + fails.length + ' 项: ' + fails.map((f) => f.sel + '「' + f.text + '」' + f.cr + '<' + f.need + '（' + f.fg + ' on ' + f.bg + '）').join('; ').slice(0, 420) + '）')
    await ctx.close()
  }
  assert(sampleTotal >= 50 && worstAll >= 3, '对比抽样总量与最差值（实际: 样本 ' + sampleTotal + '，最差 ' + worstAll + ':1，需 ≥50 且 ≥3:1）')

  // —— 2) prefers-reduced-motion：无持续动画、入场终态、机制可完成（死锁 / 详情切窗 / AI 拦截）
  const rctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
  const rpage = await rctx.newPage()
  watchErrors(rpage, bucket)
  await rpage.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 30000 })
  await rpage.waitForTimeout(1000)
  const INF_ANIMS = () => {
    const anims = document.getAnimations ? document.getAnimations() : []
    return anims.filter((a) => {
      if (a.playState !== 'running') return false
      const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : null
      const iter = t ? t.iterations : 1
      return iter === Infinity || iter > 1
    }).map((a) => ((a.effect && a.effect.target && a.effect.target.className) ? String(a.effect.target.className).slice(0, 40) : '?') + ':' + (a.animationName || (a.transitionProperty || '')))
  }
  const reduceHome = await rpage.evaluate(() => {
    const reveals = Array.from(document.querySelectorAll('[data-reveal], .reveal'))
    const hidden = reveals.filter((el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.opacity < 0.99 || r.width === 0 || r.height === 0 }).length
    return { revealCount: reveals.length, hidden }
  })
  assert(reduceHome.hidden === 0, 'reduced-motion 首页入场元素全部直接终态可见（实际: 共 ' + reduceHome.revealCount + ' 个，隐藏 ' + reduceHome.hidden + ' 个）')
  const animsHome = await rpage.evaluate(INF_ANIMS)
  assert(animsHome.length === 0, 'reduced-motion 首页无持续动画（实际: ' + (animsHome.slice(0, 5).join(', ') || '无') + '）')

  // 机制可完成：点「造一次死锁」，reduced-motion 下仍能到 deadlock 终态
  await rpage.locator('[data-hero-trigger="lock"]').scrollIntoViewIfNeeded()
  await rpage.waitForTimeout(250)
  await rpage.click('[data-hero-trigger="lock"]')
  await rpage.waitForFunction(() => document.querySelector('[data-workbench]') && document.querySelector('[data-workbench]').textContent.includes('DEADLOCK'), null, { timeout: 9000 }).catch(() => {})
  await rpage.waitForTimeout(400)
  const reduceLock = await rpage.evaluate(() => ({ deadlock: !!document.querySelector('[data-lock-status="deadlock"]'), text: (document.querySelector('[data-workbench]') || {}).textContent || '' }))
  assert(reduceLock.deadlock && /DEADLOCK|死锁/.test(reduceLock.text), 'reduced-motion 下微演练「造一次死锁」仍可完成到 DEADLOCK 终态（实际: deadlock=' + reduceLock.deadlock + '，含 DEADLOCK=' + /DEADLOCK/.test(reduceLock.text) + '）')
  await shot(rpage, 'a11y-reduced-motion-1280.png')

  // 详情：切 04 视窗 + 故障注入可完成
  await rpage.goto(BASE + '/projects/jiangnan-travel', { waitUntil: 'networkidle', timeout: 30000 })
  await rpage.waitForTimeout(900)
  await rpage.click('[data-detail-tab="interview"]')
  await rpage.waitForTimeout(500)
  const reducePane = await rpage.evaluate(() => { const ps = {}; for (const p of Array.from(document.querySelectorAll('[data-detail-pane]'))) ps[p.getAttribute('data-detail-pane')] = getComputedStyle(p).display !== 'none'; return ps })
  assert(reducePane.interview === true && !reducePane.challenges && !reducePane.blueprints && !reducePane.architecture, 'reduced-motion 下案卷 4 视窗切换仍正常（实际: ' + JSON.stringify(reducePane) + '）')
  await rpage.click('[data-detail-tab="architecture"]')
  await rpage.waitForTimeout(500)
  await rpage.click('[data-arch-mode="fault"]')
  await rpage.waitForSelector('[data-arch-state="fault"]', { timeout: 4000 }).catch(() => {})
  await rpage.waitForTimeout(350)
  const reduceArch = await rpage.evaluate(() => ({ mode: (document.querySelector('[data-arch-mode="fault"]') || {}).getAttribute('aria-pressed'), state: !!document.querySelector('[data-arch-state="fault"]'), text: (document.querySelector('.arch') || {}).textContent || '' }))
  assert(reduceArch.mode === 'true' && reduceArch.state && /FALLBACK|本地规则/.test(reduceArch.text), 'reduced-motion 下架构图故障注入仍可切换（实际: pressed=' + reduceArch.mode + ' state=' + reduceArch.state + '）')
  const animsDetail = await rpage.evaluate(INF_ANIMS)
  assert(animsDetail.length === 0, 'reduced-motion 案卷无持续动画（实际: ' + (animsDetail.slice(0, 5).join(', ') || '无') + '）')

  // AI：越界拦截可完成
  await rpage.goto(BASE + '/ai-engineering', { waitUntil: 'networkidle', timeout: 30000 })
  await rpage.waitForTimeout(900)
  await rpage.locator('[data-guardrail-attack="review"]').scrollIntoViewIfNeeded()
  await rpage.waitForTimeout(250)
  await rpage.click('[data-guardrail-attack="review"]')
  await rpage.waitForTimeout(850)
  const reduceAi = await rpage.evaluate(() => ({ mode: (document.querySelector('#workflow') || { getAttribute: () => '' }).getAttribute('data-ai-mode'), hit: (document.querySelector('#workflow') || {}).textContent || '' }))
  assert(reduceAi.mode === 'REVIEW' && /BLOCKED|READONLY_VIOLATION/.test(reduceAi.hit), 'reduced-motion 下 AI 越界攻击仍触发 BLOCKED（实际: mode=' + reduceAi.mode + '，含 BLOCKED=' + /BLOCKED/.test(reduceAi.hit) + '）')
  const animsAi = await rpage.evaluate(INF_ANIMS)
  assert(animsAi.length === 0, 'reduced-motion 开源页无持续动画（实际: ' + (animsAi.slice(0, 5).join(', ') || '无') + '）')
  a11y.reduced = { revealCount: reduceHome.revealCount, lock: reduceLock.deadlock, pane: reducePane, arch: reduceArch.state, ai: reduceAi.mode }
  await rctx.close()

  metrics.a11y = a11y
  assert(bucket.length === 0, '无障碍流程控制台无 error/pageerror（实际: ' + (bucket.slice(0, 3).join(' | ') || '无') + '）')
  endSection('a11y')
  return 'PASS'
}


/* ============================================================================
 * 13. 截图矩阵与空白带校验：29 张关键截图 + 2 份打印 PDF
 * ========================================================================== */
const PNG_WIDTH_RULES = [
  { re: /-mobile-375\.png$/, width: 375 },
  { re: /(home-768|shell-responsive-768)\.png$/, width: 768 },
  { re: /\.png$/, width: 1280 },
]
const SCREENSHOT_MIN_BYTES = 8000

async function screenshotsSection(browser) {
  section('screenshots', '截图矩阵与空白带校验：' + REQUIRED_SCREENSHOTS.length + ' 张截图 + ' + REQUIRED_PDFS.length + ' 份 PDF')
  const inv = []
  // —— 1) 逐张存在性 / 体积 / PNG 尺寸（视口宽）
  for (const name of REQUIRED_SCREENSHOTS) {
    const file = path.join(SHOT_DIR, name)
    let size = -1, w = 0, h = 0
    if (existsSync(file)) {
      const buf = readFileSync(file)
      size = buf.length
      if (buf.length > 24 && buf.toString('ascii', 1, 4) === 'PNG') {
        w = buf.readUInt32BE(16)
        h = buf.readUInt32BE(20)
      }
    }
    inv.push({ name, size, w, h })
    const rule = PNG_WIDTH_RULES.find((r) => r.re.test(name)) || { width: 1280 }
    assert(size >= SCREENSHOT_MIN_BYTES && w === rule.width && h >= 300, '截图 ' + name + ' 存在且有效（实际: ' + (size < 0 ? '缺失' : size + 'B, ' + w + '×' + h) + '；期望 ≥' + SCREENSHOT_MIN_BYTES + 'B, 宽 ' + rule.width + ', 高 ≥300）')
  }
  // 截图清单外多拍的图记录但不判失败（例如调试用）
  const extras = screenshots.filter((n) => !REQUIRED_SCREENSHOTS.includes(n))
  const missing = REQUIRED_SCREENSHOTS.filter((n) => !screenshots.includes(n))
  assert(missing.length === 0, '全部 ' + REQUIRED_SCREENSHOTS.length + ' 张必需截图均由本次门禁流程实际拍摄（缺失: ' + (missing.join(', ') || '无') + '）')

  // —— 2) 打印 PDF：魔数 / 体积 / 页面标记
  const pdfs = []
  for (const name of REQUIRED_PDFS) {
    const file = path.join(SHOT_DIR, name)
    let size = -1, head = '', pages = 0
    if (existsSync(file)) {
      const buf = readFileSync(file)
      size = buf.length
      head = buf.toString('ascii', 0, 5)
      const txt = buf.toString('latin1')
      pages = (txt.match(/\/Type\s*\/Page\b/g) || []).length
    }
    pdfs.push({ name, size, pages })
    assert(size >= 20000 && head.startsWith('%PDF') && pages >= 1, '打印 PDF ' + name + ' 存在且有效（实际: ' + (size < 0 ? '缺失' : size + 'B, head=' + head + ', pages=' + pages) + '；期望 ≥20000B、%PDF 头、≥1 页）')
  }
  assert(REQUIRED_PDFS.every((n) => (metrics.pdfs || []).includes(n)), '两份打印 PDF 均由浏览器打印流程实时生成（记录: ' + JSON.stringify(metrics.pdfs || []) + '）')

  // —— 3) 像素级空白带检测：防止“已渲染但大段底色空白”的假绿（沿用 v7 方法）
  const analyzer = await browser.newPage()
  const bands = []
  try {
    for (const name of REQUIRED_SCREENSHOTS) {
      const file = path.join(SHOT_DIR, name)
      if (!existsSync(file)) continue
      const base64 = readFileSync(file).toString('base64')
      const band = await analyzer.evaluate(async (b64) => {
        const img = new Image()
        img.src = 'data:image/png;base64,' + b64
        await img.decode()
        const w = img.naturalWidth
        const h = img.naturalHeight
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        ctx.drawImage(img, 0, 0)
        const data = ctx.getImageData(0, 0, w, h).data
        const rowStep = Math.max(4, Math.floor(w / 96))
        const counts = new Map()
        for (let y = 0; y < h; y += 6) {
          for (let x = 0; x < w; x += rowStep * 2) {
            const i = (y * w + x) * 4
            const key = data[i] + ',' + data[i + 1] + ',' + data[i + 2]
            counts.set(key, (counts.get(key) || 0) + 1)
          }
        }
        let bgKey = '0,0,0', bgCount = -1
        for (const [key, count] of counts) { if (count > bgCount) { bgCount = count; bgKey = key } }
        const bg = bgKey.split(',').map(Number)
        let run = 0, maxRun = 0, maxStart = 0, start = 0
        for (let y = 0; y < h; y++) {
          const row = y * w * 4
          let flat = true
          for (let x = rowStep; x < w - rowStep; x += rowStep) {
            const i = row + x * 4
            if (Math.abs(data[i] - bg[0]) > 2 || Math.abs(data[i + 1] - bg[1]) > 2 || Math.abs(data[i + 2] - bg[2]) > 2) { flat = false; break }
          }
          if (flat) { if (run === 0) start = y; run++ } else { if (run > maxRun) { maxRun = run; maxStart = start } run = 0 }
        }
        if (run > maxRun) { maxRun = run; maxStart = start }
        return { w, h, maxRun, maxStart, bg }
      }, base64)
      bands.push({ name, maxRun: band.maxRun, at: band.maxStart, w: band.w, h: band.h })
      assert(band.maxRun < 320, name + ' 无 ≥320px 连续页面底色空白带（实际最长 ' + band.maxRun + 'px @y=' + band.maxStart + '，' + band.w + '×' + band.h + '，底色 rgb(' + band.bg.join(',') + ')）')
    }
  } finally {
    await analyzer.close()
  }

  metrics.screenshots = { count: REQUIRED_SCREENSHOTS.length, captured: screenshots.length, extras, bands, totalBytes: inv.reduce((a, b) => a + Math.max(0, b.size), 0), inventory: inv, pdfs }
  endSection('screenshots')
  return 'PASS'
}


/* ============================================================================
 * 14. 报告与主流程
 * ========================================================================== */
const BROWSER_SECTIONS = [
  ['brief', briefSection],
  ['home', homeSection],
  ['detail', detailSection],
  ['resume', resumeSection],
  ['ai', aiSection],
  ['about', aboutSection],
  ['notfound', notfoundSection],
  ['shell', shellSection],
  ['responsive', responsiveSection],
  ['a11y', a11ySection],
  ['screenshots', screenshotsSection],
]
const BROWSER_IDS = BROWSER_SECTIONS.map(([id]) => id)

function markBrowserNotRun(reason) {
  for (const id of BROWSER_IDS) {
    if (shouldRun(id) && !completedSections.includes(id)) notRun('[' + id + '] ' + SECTION_TITLES[id], reason)
  }
}

function pkgVersionOf(name) {
  try { return JSON.parse(readSrc('node_modules/' + name + '/package.json')).version } catch { return '?' }
}

function verdictOf() {
  if (failed > 0) return 'FAIL'
  if (blockedCount > 0) return 'BLOCKED'
  if (notRunCount > 0) return 'INCOMPLETE'
  return 'PASS'
}

function writeReport({ buildState, durationMs, error, browserStarted }) {
  const now = new Date()
  const stamp = now.toLocaleString('zh-CN', { timeZone: 'Asia/Singapore', hour12: false })
  const verdict = verdictOf()
  const buildLabel = SKIP_BUILD
    ? '--skip-build（复用 dist；未重新构建）'
    : buildState === 'PASS' ? 'npm run typecheck + npm run build 通过'
      : buildState === 'BLOCKED' ? 'BLOCKED（typecheck/build 子进程被环境拒绝）'
        : buildState === 'FAIL' ? 'FAIL（typecheck 或 build 失败）'
          : buildState === 'SKIPPED' ? 'SKIPPED（--only 未包含 build）'
            : buildState
  const sectionRows = SECTION_ORDER.filter((id) => shouldRun(id)).map((id) => {
    const s = sectionStats.get(id) || { pass: 0, fail: 0, blocked: 0, notRun: 0, ms: 0 }
    const done = completedSections.includes(id)
    const status = s.fail > 0 ? 'FAIL' : s.blocked > 0 ? 'BLOCKED' : !done ? 'NOT_RUN' : (id === 'build' && buildState === 'SKIPPED') ? 'SKIPPED' : s.pass > 0 ? 'PASS' : 'NOT_RUN'
    return '| ' + id + ' | ' + SECTION_TITLES[id] + ' | ' + s.pass + ' | ' + s.fail + ' | ' + s.blocked + ' | ' + s.notRun + ' | ' + (s.ms / 1000).toFixed(1) + 's | ' + status + ' |'
  })
  const shotsInv = (metrics.screenshots && metrics.screenshots.inventory) || []
  const pdfInv = (metrics.screenshots && metrics.screenshots.pdfs) || []
  const lines = [
    '# Portfolio v8.0.0「Tactile Blueprint」发布门禁报告',
    '',
    '- 生成时间：' + stamp + '（Asia/Singapore）',
    '- 判定：**' + verdict + '**',
    '- 计数：**' + passed + ' PASS / ' + failed + ' FAIL / ' + blockedCount + ' BLOCKED / ' + notRunCount + ' NOT_RUN**',
    '- 构建：' + buildLabel,
    '- 耗时：' + (durationMs / 1000).toFixed(1) + 's',
    '- 运行环境：Node ' + process.version + ' · Playwright ' + pkgVersionOf('playwright') + ' · ' + process.platform + ' ' + process.arch,
    '- 预览地址：' + BASE + '（' + (browserStarted ? 'Chromium 已启动' : 'Chromium 未启动') + '）',
    '- 报告目录：`test-results/v8/`（截图 ' + REQUIRED_SCREENSHOTS.length + ' 张 · PDF ' + REQUIRED_PDFS.length + ' 份）',
    '- 过滤：' + (ONLY_SECTIONS.length ? '--only=' + ONLY_SECTIONS.join(',') : '全量（无 --only）') + (SKIP_BUILD ? ' · --skip-build' : ''),
    '',
    '## 可复现命令',
    '',
    '```bash',
    'cd "' + ROOT + '"',
    '# 1) 类型检查 / 生产构建（vue-tsc --noEmit && vite build）',
    'npx vue-tsc --noEmit',
    'npm run build',
    '# 2) 生成 OG 图（写入 public/og-image.png）',
    'npm run og',
    '# 3) 完整门禁（typecheck + build + preview 4173 + Playwright，自动清理预览服务）',
    'npm run test',
    '# 4) 仅浏览器断言（复用当前 dist，不重新构建）',
    'node release-gate-v8.mjs --skip-build',
    '# 5) 分段调试（ONLY_SECTIONS 过滤）',
    'node release-gate-v8.mjs --skip-build --only=brief,home,detail',
    '```',
    '',
    '## 分段结果',
    '',
    '| section | 覆盖内容 | PASS | FAIL | BLOCKED | NOT_RUN | 耗时 | 判定 |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |',
    ...sectionRows,
    '',
    '## 覆盖范围',
    '',
    '- **static**：运行时依赖恰为 vue / vue-router / lucide-vue-next；无新增 UI/CSS/状态/动画库；无 CDN 外链；不运行时引 markdown-it/shiki；禁词与禁风格（backdrop-filter、蓝紫渐变、粒子 canvas、neon 光晕、orb 等）；旧文案残留清零；package/lock 8.0.0；OG 脚本与产物；文档同步（README/HANDOFF/CHANGELOG/AI_RULES/ARCHITECTURE/design-system）；不修改 gate-v6/v7。',
    '- **build**：`npm run typecheck`（vue-tsc --noEmit）→ `npm run build`（vue-tsc --noEmit && vite build）；入口主包 gzip ≤ 60KB（口径：`dist/assets/index-*.js` 原始字节 gzip 后 /1024，恰 1 个入口 chunk）；全站 JS 不含 shiki / markdown-it 运行时（预渲染 Shiki 高亮在构建期完成）；dist/index.html 保留 v8 title 与 OG 文案。',
    '- **brief**：默认关闭（attr=false / 无 localStorage / 无 mode 参数）；顶栏开关切换（data-brief=true、site-brief=1、URL `?mode=brief`、aria-pressed）；正文按 B 键切换；CommandBar 输入框内按 B 不触发且可正常输入 B；`?mode=brief` 直达；刷新/跨路由（/ → /projects/… → /resume → /about → /ai-engineering）保持；关闭清理 URL 与 localStorage；首页雷达表 4 行、简历 30s 骨架（非锚点淡化 opacity ≤0.3）、各页 brief 标记与打印临时解除；控制台零 error。',
    '- **home**：h1 方案 A；无轮播导语；4 枚触发键（造一次死锁 / 抓覆盖收缩 / 拔掉大模型 / 投掷恶意包）联动 Tab 与遥测（DEADLOCK、LinUCB 7.1%→10.0%、FALLBACK 3.0s、沙箱 0 外网）；`?demo=lock` 与 `workbench:demo` 事件；1280×800 首屏工作台底边 ≤800 且整台高度 ≤540；X-Ray 默认 ≤48px、6 高频胶囊 + 全部 12 项、展开 12 项；画廊 4 卡（结论/3 组读数/拆解→/↻ 演练/源码外链，无 bento-card__points）；速审态 4 行雷达表；375 页签 2×2 与无横向溢出。',
    '- **detail**：4 个 slug 逐一验证：裁决卡（CASE/标题/subtitle ≤26/3 constraints ≤20/ProjectCover/胶片）；问题/方案/结果各 ≤45；Rail 含返回/演练/源码/通览展开且无旧 metrics；4 视窗 Tab 切换只显示对应 pane；默认可见主内容高度 ≤1700px（1280 宽）；通览展开同时出现 4 区 + 边界与下一步；`#challenge-N` 深链切 01 并展开目标；CodeBlueprint 高亮行；InterviewDrawer 收起时 tldr 可见（≤18 字）；ArchitectureDiagram 正常脉冲/故障注入状态切换；打印 4 视窗 + 折叠难点全展、白底黑字、rail/按钮隐藏；灯箱打开/100%/200%/Esc 关闭。',
    '- **resume**：工具栏（返回/视角/30s 骨架/复制纯文本/导出 PDF，无重复邮箱按钮）；邮箱点击复制 + toast（mock clipboard）；后端视角 21 处高亮与 DOM mark 数一致；18 条 bullet 可见字数 ≤42 且粗体前置；速审非粗体修饰语淡化 opacity ≤0.3 且 30s 骨架生效；打印白底黑字全量可见无淡化；375 工具栏不溢出；深色打印 PDF。',
    '- **ai**：无第 6 节重复 Markdown；3 主模块顺序/标题；3 枚攻击按钮分别驱动模式 04/06/07（data-ai-mode=REVIEW/FORMAT/AUDIT + 命中行 BLOCKED）；AUDIT 默认折叠、点击展开 4 行核对表 + SHA-256、攻击 audit 自动展开；治理矩阵每格 ≤28 字；CorpusDiffCard 含「虚构示例」；整页 main 去空白字数 ≤2700。',
    '- **about**：4 胶囊；无 3 大段复读；时间轴 diff 文案 瓶颈 ≤24 / 跃迁 ≤28；默认仅展开 1 条 + 全部展开/仅看最新 + 键盘；联系卡 3 入口（复制邮箱/复制 60 字自荐/在线简历）；60 字复制内容 = SELF_PROMO_TEXT；总可见字数 ≤ v7 的 55%。',
    '- **notfound**：主按钮 返回实证台 / 全局检索（打开 CommandBar）；终端 tldr（4 条硬证据）/ hire（复制邮箱 + 60 字自荐）/ brief（开速审回首页）/ demo lock；chips = tldr / demo lock / ls / hire；无旧 3 处重复提示；未知路径保留路径 + 推荐。',
    '- **shell**：title/meta/OG/canonical 按 §3 方案 A 并在路由切换时同步；Nav（角色「2027 春招」、aria-label、视角胶囊、音效 关/开、主题 浅色/深色/系统）；BackToTop「回到顶部 · XX%」；Footer colophon「Vue 3 · TS · 3 依赖 · v8.0」且无 promo 按钮；CommandBar eyebrow/placeholder/footer/空态/新命令（速审、60 字电梯介绍）；skip link「跳至正文」；<980px 视角移入 CommandBar；深浅色截图；控制台零 error。',
    '- **responsive**：375/768/1280/1440 × 9 路由无横向溢出；375 顶栏单行、控件全在视口、4 链接 + 速审/搜索/音效/主题保留、视角胶囊隐藏；375 CommandBar 在视口内并切视角；375 案卷 4 Tab 同屏；768 视角胶囊隐藏 / CommandBar 三视角命令 / 切视角到简历 21 marks。',
    '- **a11y**：9 组场景（浅色/深色/速审/详情/简历/简历速审/AI/关于/404）WCAG AA 对比抽样（正文 ≥4.5:1、大字 ≥3:1）；prefers-reduced-motion 下无持续动画、入场终态、死锁演练 / 案卷切窗 / 故障注入 / AI 拦截仍可完成。',
    '- **screenshots**：' + REQUIRED_SCREENSHOTS.length + ' 张关键截图存在性/PNG 尺寸/体积校验 + 像素级空白带检测（无 ≥320px 连续底色空白带）；2 份 A4 打印 PDF 魔数与页面校验。',
    '',
    '## 关键数值',
    '',
    '```json',
    JSON.stringify(metrics, null, 2),
    '```',
    '',
    '## 截图矩阵（test-results/v8/）',
    '',
    '| 截图 | 体积 | 尺寸 |',
    '| --- | ---: | --- |',
    ...shotsInv.map((s) => '| `' + s.name + '` | ' + (s.size < 0 ? '缺失' : (s.size / 1024).toFixed(1) + ' KB') + ' | ' + (s.w ? s.w + '×' + s.h : '-') + ' |'),
    '',
    '| PDF | 体积 | 页数 |',
    '| --- | ---: | ---: |',
    ...pdfInv.map((s) => '| `' + s.name + '` | ' + (s.size < 0 ? '缺失' : (s.size / 1024).toFixed(1) + ' KB') + ' | ' + s.pages + ' |'),
    '',
    '## 状态明细',
    '',
    '- PASS：' + passed + ' 条断言通过（逐条执行结果见控制台输出；本报告仅列失败/阻塞/未运行项）。',
    '- FAIL：' + failed + ' 条（失败断言原文见下，含选择器与期望/实际值诊断）。',
    '- BLOCKED：' + blockedCount + ' 条（环境/权限限制，未能验证）。',
    '- NOT_RUN：' + notRunCount + ' 条（因前置阶段未完成而未执行）。',
    '',
    '### FAIL',
    '',
    ...(failures.length ? failures.map((item) => '- `[' + item.section + ']` ' + item.label) : ['- 无']),
    '',
    '### BLOCKED',
    '',
    ...(blockedItems.length ? blockedItems.map((item) => '- `[' + item.section + ']` ' + item.label + (item.detail ? ' — ' + item.detail : '')) : ['- 无']),
    '',
    '### NOT_RUN',
    '',
    ...(notRunItems.length ? notRunItems.map((item) => '- `[' + item.section + ']` ' + item.label + (item.reason ? ' — ' + item.reason : '')) : ['- 无']),
    '',
    '## 备注',
    '',
    '- 入口包口径：`dist/assets/index-*.js` 的原始字节 gzip 压缩后除以 1024（与 v7 `checkEntryBundle` 一致）；构建产物 JS 全部扫描，不含 shiki / markdown-it 运行时。',
    '- 字数口径：去 Markdown `**` 与全部空白后的字符串 `length`（与计划 §3 一致）；hero/卡片/正文等长度断言在失败信息中同时给出原文与实际长度。',
    '- 打印验证：`emulateMedia({ media: "print" })` + `page.pdf()` 双路径；PDF 为 A4 打印产物（`project-jiangnan-print.pdf`、`resume-dark-print.pdf`）。',
    '- `test-results/` 在 .gitignore 中：截图、PDF 与本报告仅作本地门禁证据，不随版本提交。',
    error ? '- 运行异常：`' + String(error).slice(0, 1200).replace(/\n/g, ' ') + '`' : '- 运行期间无未捕获异常。',
    '',
  ]
  writeFileSync(REPORT_PATH, lines.join('\n'), 'utf8')
}

async function main() {
  const t0 = Date.now()
  mkdirSync(SHOT_DIR, { recursive: true })
  let browser = null
  let buildState = 'NOT_RUN'
  let fatal = null
  let browserStarted = false
  const runOne = async (id, fn) => {
    try {
      await fn()
      if (!completedSections.includes(id)) endSection(id)
    } catch (error) {
      const msg = String(error && error.message ? error.message : error)
      if (isEnvBlocked(msg)) {
        blocked('[' + id + '] 执行被环境拒绝', oneLine(msg).slice(0, 200))
      } else {
        assert(false, '[' + id + '] 执行异常：' + oneLine(msg).slice(0, 360))
      }
      secStat(id).ms = Date.now() - sectionStartedAt
      if (!completedSections.includes(id)) endSection(id)
    }
  }

  try {
    if (shouldRun('static')) {
      await runOne('static', () => staticCheck())
    }
    if (shouldRun('build')) {
      try { buildState = await buildSection() } catch (error) {
        const msg = String(error && error.message ? error.message : error)
        buildState = isEnvBlocked(msg) ? 'BLOCKED' : 'FAIL'
        if (buildState === 'BLOCKED') blocked('构建阶段被环境拒绝', oneLine(msg).slice(0, 200))
        else assert(false, '构建阶段异常：' + oneLine(msg).slice(0, 300))
        endSection('build')
      }
    } else {
      buildState = 'SKIPPED'
    }

    if (buildState === 'FAIL' || buildState === 'BLOCKED') {
      fatal = buildState + ': 构建未通过/被拒，浏览器阶段未运行（避免使用可能过期的 dist）'
      markBrowserNotRun(fatal)
    } else {
      let serverOk = false
      let serverError = ''
      try { serverOk = await ensureServer() } catch (error) { serverError = String(error && error.message ? error.message : error) }
      if (!serverOk) {
        const detail = '预览服务未能启动：' + BASE + (serverError ? '（' + serverError + '）' : '')
        if (isEnvBlocked(serverError)) {
          blocked('预览服务（127.0.0.1:4173）启动', oneLine(serverError).slice(0, 200))
          fatal = 'BLOCKED: ' + detail
        } else {
          assert(false, detail)
          fatal = 'FAIL: ' + detail
        }
        markBrowserNotRun(fatal)
      } else {
        try {
          browser = await chromium.launch()
          browserStarted = true
        } catch (error) {
          const msg = String(error && error.message ? error.message : error)
          if (isEnvBlocked(msg)) {
            blocked('Playwright Chromium 启动', oneLine(msg).slice(0, 200))
            fatal = 'BLOCKED: Chromium 启动失败（' + oneLine(msg).slice(0, 160) + '）'
          } else {
            assert(false, 'Playwright Chromium 启动失败：' + oneLine(msg).slice(0, 300))
            fatal = 'FAIL: Chromium 启动失败'
          }
          markBrowserNotRun(fatal)
        }
        if (browser) {
          for (const [id, fn] of BROWSER_SECTIONS) {
            if (!shouldRun(id)) continue
            await runOne(id, () => fn(browser))
          }
        }
      }
    }
  } catch (error) {
    fatal = error && error.stack ? error.stack : String(error)
    if (isEnvBlocked(error && error.message ? error.message : error && error.stack)) {
      blocked('门禁执行（环境受限）', oneLine(error && error.message ? error.message : error).slice(0, 200))
    } else {
      assert(false, '门禁执行异常：' + String(error && error.message ? error.message : error).slice(0, 300))
    }
    markBrowserNotRun('门禁执行异常，后续浏览器阶段未完成')
    console.error(error)
  } finally {
    try { if (browser) await browser.close() } catch { /* ignore */ }
    stopServer()
    writeReport({ buildState, durationMs: Date.now() - t0, error: fatal, browserStarted })
  }

  const verdict = verdictOf()
  console.log('')
  console.log('[gate-v8] 判定: ' + verdict + ' — ' + passed + ' PASS / ' + failed + ' FAIL / ' + blockedCount + ' BLOCKED / ' + notRunCount + ' NOT_RUN')
  console.log('[gate-v8] 报告: ' + relPath(REPORT_PATH))
  console.log('[gate-v8] 截图: ' + relPath(SHOT_DIR) + '（' + REQUIRED_SCREENSHOTS.length + ' 张）+ ' + REQUIRED_PDFS.length + ' 份 PDF')
  if (failures.length) {
    console.error('[gate-v8] 失败项:')
    for (const f of failures) console.error('  - [' + f.section + '] ' + f.label)
  }
  if (blockedItems.length) {
    console.error('[gate-v8] 阻塞项:')
    for (const b of blockedItems) console.error('  - [' + b.section + '] ' + b.label + (b.detail ? ' — ' + b.detail : ''))
  }
  if (notRunItems.length) {
    console.error('[gate-v8] 未运行项:')
    for (const n of notRunItems) console.error('  - [' + n.section + '] ' + n.label + (n.reason ? ' — ' + n.reason : ''))
  }
  if (verdict !== 'PASS') process.exit(1)
  console.log('[gate-v8] 全绿：' + passed + ' 条断言通过，0 FAIL / 0 BLOCKED / 0 NOT_RUN')
  process.exit(0)
}

main().catch((error) => {
  console.error('[gate-v8] 未捕获异常:', error)
  process.exit(1)
})
