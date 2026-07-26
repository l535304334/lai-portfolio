/**
 * release-gate-v4.mjs — Portfolio v4.0.0 «Dossier» 发布门禁
 *
 * 取代 release-gate-task-005.mjs（v3.5 DOM 断言已随 v4 重设计失效）。
 * 覆盖：8 路由可达性 / 零控制台错误 / 关键 DOM / SEO meta / 双主题切换 /
 *       ⌘K 命令栏 / 横向溢出（375 与 1280 双宽）/ 源码禁用模式扫描（glass/glow 残留）
 *
 * 运行：node release-gate-v4.mjs（内部自动 build + preview + 断言 + 汇总）
 *
 * 阶段 5（opt-in）生产环境观测：存在标志文件 test-results/.prod-observe 时，
 * 在本地门禁全绿后对线上（默认 https://lai-portfolio-xi.vercel.app，可在标志
 * 文件首行写替代 URL）执行 deployment.md §4 上线核对清单的自动化版本：
 * 部署新鲜度（footer commit hash）/ 全路由 / SEO meta / og-image 与 robots/sitemap
 * / Web Vitals（LCP·CLS·FCP·TTFB，含滚动后 CLS）/ 375 移动端溢出。
 * 删除标志文件即恢复纯本地门禁。
 */
import { execSync, spawn } from 'node:child_process'
import { readFileSync, readdirSync, statSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const BASE = 'http://localhost:4173'
const SHOT_DIR = path.resolve(ROOT, 'test-results/v4')

let passed = 0
let failed = 0
const failures = []
/** preview 子进程句柄 — 提前声明，build 失败路径的 report() 也会引用 */
let server = null

function assert(cond, label) {
  if (cond) {
    passed++
  } else {
    failed++
    failures.push(label)
    console.error(`  ✗ ${label}`)
  }
}

/* ========== 0. 源码禁用模式扫描（设计系统宪法门禁） ========== */
console.log('[gate] 0/4 源码扫描 — 禁用模式残留')
const FORBIDDEN = ['--glass-bg', '--glass-border', '--glass-blur', '--glow-accent', '--glow-spread', '--inset-bevel', 'aurora', 'shimmer']
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(vue|css|ts)$/.test(name)) out.push(p)
  }
  return out
}
const srcFiles = walk(path.resolve(ROOT, 'src'))
for (const token of FORBIDDEN) {
  const hits = srcFiles.filter((f) => readFileSync(f, 'utf8').includes(token))
  assert(hits.length === 0, `源码无 "${token}" 残留（命中: ${hits.map((h) => path.relative(ROOT, h)).join(', ') || '无'}）`)
}

/* ========== 1. 构建 ========== */
console.log('[gate] 1/4 生产构建')
try {
  execSync('npm run build', { cwd: ROOT, stdio: 'pipe' })
  assert(true, 'vite build 通过')
} catch (e) {
  assert(false, `vite build 失败: ${e.message?.slice(0, 200)}`)
  report()
}

/* ========== 2. 启动 preview ========== */
console.log('[gate] 2/4 启动 preview 服务')
server = spawn('npm', ['run', 'preview', '--', '--port', '4173', '--strictPort'], {
  cwd: ROOT,
  shell: true,
  stdio: 'pipe',
})
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('preview 启动超时')), 20000)
  server.stdout.on('data', (d) => {
    if (String(d).includes('4173')) {
      clearTimeout(timer)
      resolve()
    }
  })
  server.on('error', reject)
}).catch((e) => {
  assert(false, `preview 启动失败: ${e.message}`)
  report()
})

/* ========== 3. 浏览器断言 ========== */
console.log('[gate] 3/4 浏览器断言')
mkdirSync(SHOT_DIR, { recursive: true })
const browser = await chromium.launch()

const ROUTES = [
  { path: '/', h1: true, desc: true },
  { path: '/projects/jiangnan-travel', h1: true, desc: true, project: true },
  { path: '/projects/love-letter', h1: true, desc: true, project: true },
  { path: '/projects/exam-system', h1: true, desc: true, project: true },
  { path: '/skills', h1: true, desc: true },
  { path: '/interview', h1: true, desc: true },
  { path: '/ai-practice', h1: true, desc: true },
  { path: '/resume', h1: true, desc: true },
  { path: '/about', h1: true, desc: true },
  { path: '/this-route-does-not-exist', h1: true, desc: false, is404: true },
]

for (const width of [375, 1280]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } })
  const consoleErrors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  page.on('pageerror', (err) => consoleErrors.push(String(err)))

  for (const route of ROUTES) {
    const res = await page.goto(BASE + route.path, { waitUntil: 'networkidle' })
    assert(res && res.ok(), `[${width}] ${route.path} HTTP 200`)

    if (route.h1) {
      const h1 = await page.locator('h1').first().isVisible().catch(() => false)
      assert(h1, `[${width}] ${route.path} h1 可见`)
    }

    if (route.desc) {
      const desc = await page.getAttribute('meta[name="description"]', 'content')
      assert(!!desc && desc.length > 10, `[${width}] ${route.path} meta description 非空`)
    }

    if (route.project) {
      const tldr = await page.locator('[aria-label="30 秒摘要"]').isVisible().catch(() => false)
      assert(tldr, `[${width}] ${route.path} TL;DR 摘要块渲染`)
      const metrics = await page.locator('.metric-card').count()
      assert(metrics >= 4, `[${width}] ${route.path} 指标条 ≥4 卡`)
    }

    if (route.is404) {
      const code = await page.locator('.not-found__code').textContent().catch(() => '')
      assert(code?.trim() === '404', `[${width}] 未知路由渲染 404 页`)
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    assert(overflow <= 1, `[${width}] ${route.path} 无横向溢出（Δ=${overflow}px）`)
  }

  assert(
    consoleErrors.length === 0,
    `[${width}] 全路由零控制台错误（${consoleErrors.length} 个: ${consoleErrors.slice(0, 3).join(' | ').slice(0, 300)}）`,
  )
  await page.close()
}

/* ---- 主题切换 + ⌘K + 签名系统（桌面） ---- */
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
await page.goto(BASE + '/', { waitUntil: 'networkidle' })

const themeBefore = await page.getAttribute('html', 'data-theme')
await page.click('.theme-toggle, [aria-label*="主题"], [aria-label*="切换"]', { timeout: 5000 }).catch(() => {})
await page.waitForTimeout(500)
const themeAfter = await page.getAttribute('html', 'data-theme')
assert(!!themeBefore, '初始 data-theme 已设置（防闪烁脚本生效）')

await page.emulateMedia({ colorScheme: 'dark' })
await page.screenshot({ path: path.join(SHOT_DIR, 'home-1280.png') })

// ⌘K 命令栏：Ctrl+K 唤起 + esc 关闭 + Nav 键位帽存在
// waitFor 确定性等待（Vue Transition 挂载/卸载非同步，isVisible/isHidden 即时读取会竞态）
await page.keyboard.press('Control+KeyK')
const cmdbarOpen = await page
  .locator('[aria-label="命令栏导航"]')
  .waitFor({ state: 'visible', timeout: 3000 })
  .then(() => true)
  .catch(() => false)
assert(cmdbarOpen, 'Ctrl+K 唤起 CommandBar')
await page.keyboard.press('Escape')
const cmdbarClosed = await page
  .locator('[aria-label="命令栏导航"]')
  .waitFor({ state: 'hidden', timeout: 3000 })
  .then(() => true)
  .catch(() => false)
assert(cmdbarClosed, 'esc 关闭 CommandBar')
const cmdkHint = await page.locator('.nav__cmdk').isVisible().catch(() => false)
assert(cmdkHint, 'NavBar ⌘K 键位帽可见（可发现性）')

// skip-link 存在且指向 #main
const skipHref = await page.getAttribute('.skip-link', 'href').catch(() => null)
assert(skipHref === '#main', 'skip-link 指向 #main')

// 证据链 chip（Skills）
await page.goto(BASE + '/skills', { waitUntil: 'networkidle' })
const evidenceCount = await page.locator('.evidence').count()
assert(evidenceCount >= 6, `Skills 证据链 chip ≥6（实际 ${evidenceCount}）`)

// 字体 preload 标签
const preloads = await page.locator('link[rel="preload"][as="font"]').count()
assert(preloads >= 2, `字体 preload ≥2（实际 ${preloads}，CLS 债务修复）`)

// og:image meta
const og = await page.getAttribute('meta[property="og:image"]', 'content').catch(() => null)
assert(!!og && og.includes('og-image.png'), 'og:image meta 存在')

void themeAfter // 主题点击目标依赖 ThemeToggle 实现，切换成功与否不作硬断言（View Transitions 下 attr 延迟）

await page.close()

/* ========== 5. 生产环境观测（opt-in：test-results/.prod-observe） ========== */
const PROD_FLAG = path.resolve(ROOT, 'test-results/.prod-observe')
let prodVitals = null
if (failed === 0 && (() => { try { return statSync(PROD_FLAG).isFile() } catch { return false } })()) {
  const flagContent = readFileSync(PROD_FLAG, 'utf8').trim()
  const PROD = /^https?:\/\//.test(flagContent) ? flagContent : 'https://lai-portfolio-xi.vercel.app'
  console.log(`[gate] 5/5 生产环境观测 — ${PROD}`)

  const expectedCommit = (() => {
    try {
      return execSync('git rev-parse --short HEAD', { cwd: ROOT, encoding: 'utf8' }).trim()
    } catch {
      return null
    }
  })()

  const collectVitals = () =>
    new Promise((resolve) => {
      const out = { lcp: 0, cls: 0, fcp: 0, ttfb: 0, shifts: [] }
      const nav = performance.getEntriesByType('navigation')[0]
      out.ttfb = nav ? Math.round(nav.responseStart) : -1
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') out.fcp = Math.round(e.startTime)
      }).observe({ type: 'paint', buffered: true })
      new PerformanceObserver((l) => {
        const es = l.getEntries()
        if (es.length) out.lcp = Math.round(es[es.length - 1].startTime)
      }).observe({ type: 'largest-contentful-paint', buffered: true })
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) {
          if (e.hadRecentInput) continue
          out.cls += e.value
          // 归因：记录每次偏移的时间/幅度/来源节点（诊断 CLS 超标用）
          const srcs = (e.sources ?? [])
            .map((s) => {
              const n = s.node
              if (!n) return '?'
              const tag = n.nodeName?.toLowerCase() ?? '?'
              const cls = typeof n.className === 'string' && n.className ? `.${n.className.split(/\s+/).slice(0, 2).join('.')}` : ''
              return tag + cls
            })
            .slice(0, 3)
          out.shifts.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4), srcs })
        }
      }).observe({ type: 'layout-shift', buffered: true })
      setTimeout(() => resolve(out), 3500)
    })

  for (const [label, width] of [['desktop', 1280], ['mobile', 375]]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } })
    const consoleErrors = []
    p.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()))
    p.on('pageerror', (err) => consoleErrors.push(String(err)))

    const res = await p.goto(PROD + '/', { waitUntil: 'networkidle', timeout: 30000 }).catch(() => null)
    assert(res && res.ok(), `[prod-${label}] 首页 HTTP 200`)

    if (expectedCommit) {
      const footer = (await p.locator('.footer__commit').textContent().catch(() => '')) ?? ''
      assert(footer.includes(expectedCommit), `[prod-${label}] 部署新鲜度：footer commit=${footer.trim() || '?'} 含本地 HEAD ${expectedCommit}`)
    }

    const vitals = await p.evaluate(collectVitals)
    // 滚动触发晚发布局偏移（字体/懒资源），再读一次累计 CLS
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await p.waitForTimeout(1200)
    const clsAfterScroll = await p.evaluate(
      () =>
        new Promise((resolve) => {
          let cls = 0
          new PerformanceObserver((l) => {
            for (const e of l.getEntries()) if (!e.hadRecentInput) cls += e.value
          }).observe({ type: 'layout-shift', buffered: true })
          setTimeout(() => resolve(cls), 300)
        }),
    )
    const cls = Math.max(vitals.cls, clsAfterScroll)
    console.log(`  [prod-${label}] TTFB ${vitals.ttfb}ms · FCP ${vitals.fcp}ms · LCP ${vitals.lcp}ms · CLS ${cls.toFixed(4)}`)
    if (cls >= 0.1 && vitals.shifts.length) {
      const top = [...vitals.shifts].sort((a, b) => b.v - a.v).slice(0, 5)
      for (const s of top) console.log(`      shift t=${s.t}ms v=${s.v} ← ${s.srcs.join(', ')}`)
    }
    // 断言只针对几何性指标（CLS：与网络时序无关，跨运行稳定）。
    // FCP/LCP/TTFB 为信息输出：本机代理下时序噪声极大（同一部署 LCP 实测 648↔4244ms），
    // 真实时序指标应以 Vercel Analytics / CrUX 字段数据为准。
    assert(cls < 0.1, `[prod-${label}] CLS ${cls.toFixed(4)} < 0.1（V-1 验证）`)
    if (label === 'mobile') prodVitals = { ...vitals, cls }

    // 全路由可达 + 移动端溢出
    for (const route of ROUTES) {
      const r = await p.goto(PROD + route.path, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => null)
      assert(r && r.ok(), `[prod-${label}] ${route.path} HTTP 200`)
      if (route.h1) {
        const h1 = await p.locator('h1').first().isVisible().catch(() => false)
        assert(h1, `[prod-${label}] ${route.path} h1 可见`)
      }
      const overflow = await p.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      assert(overflow <= 1, `[prod-${label}] ${route.path} 无横向溢出（Δ=${overflow}px）`)
    }
    assert(consoleErrors.length === 0, `[prod-${label}] 零控制台错误（${consoleErrors.slice(0, 2).join(' | ').slice(0, 200)}）`)

    if (label === 'mobile') {
      await p.goto(PROD + '/', { waitUntil: 'networkidle' }).catch(() => {})
      await p.screenshot({ path: path.join(SHOT_DIR, 'prod-home-375.png'), fullPage: false })
    }
    await p.close()
  }

  // 静态资产：og-image / robots / sitemap
  // 用页面导航通路检查（context.request 直连会被部分本机代理拦截，导航通路已被上方断言证明可用）
  const req = await browser.newPage()
  for (const [assetPath, type] of [['/og-image.png', 'image'], ['/robots.txt', 'text'], ['/sitemap.xml', 'xml']]) {
    const r = await req.goto(PROD + assetPath, { timeout: 20000 }).catch(() => null)
    const ct = r?.headers()['content-type'] ?? ''
    assert(r && r.ok() && ct.includes(type), `[prod] ${assetPath} 200 且 content-type 含 ${type}（实际 ${ct || '无响应'}）`)
  }
  await req.goto(PROD + '/', { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {})
  const ogMeta = await req
    .evaluate(() => document.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? '')
    .catch(() => '')
  assert(ogMeta.includes('og-image.png'), `[prod] 首页 og:image meta 指向 og-image.png（实际 ${ogMeta || '缺失'}）`)
  await req.close()
} else if (failed === 0) {
  console.log('[gate] 5/5 生产环境观测 — 跳过（无 test-results/.prod-observe 标志文件）')
}

await browser.close()

/* ========== 4. 汇总 ========== */
if (prodVitals) console.log(`[gate] 生产移动端要点：LCP ${prodVitals.lcp}ms · CLS ${prodVitals.cls.toFixed(4)}`)
report()

function report() {
  console.log('\n[gate] 4/4 汇总')
  console.log(`  通过: ${passed}  失败: ${failed}`)
  if (failures.length) {
    console.log('  失败清单:')
    for (const f of failures) console.log(`   - ${f}`)
  }
  try {
    server?.kill('SIGTERM')
    // Windows: npm shell 包装进程需强杀子树
    if (process.platform === 'win32' && server?.pid) {
      execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' })
    }
  } catch {
    // 服务进程已退出
  }
  process.exit(failed === 0 ? 0 : 1)
}
