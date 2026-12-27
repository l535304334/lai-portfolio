/**
 * release-gate-v5.mjs — Portfolio v5.0（2027 届春招求职版）发布门禁
 *
 * 检查项：
 * 1. npm run typecheck + npm run build 通过
 * 2. public/og-image.png 存在
 * 3. 双视口（375px / 1280px）全路由 HTTP 200、零 console error / pageerror、有 h1、有 meta description、零横向溢出
 * 4. 全站页面文本绝不含“考研”与“408”
 * 5. 旧路由平滑重定向生效（/projects/exam-system、/ai-practice）
 * 6. 默认深色主题 data-theme="dark"，点击切换按钮可切换至 light
 * 7. Ctrl+K / ⌘K 命令栏开合、搜索与 Escape 关闭正常
 * 8. 输出关键页面截图至 test-results/v5/ 供目视审查
 */
import { execSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const BASE = 'http://127.0.0.1:4173'
const SHOT_DIR = path.resolve(ROOT, 'test-results/v5')

let passed = 0
let failed = 0
const failures = []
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

function report() {
  if (server) {
    try {
      server.kill()
    } catch {
      // ignore
    }
  }
  console.log(`\n[gate-v5] 结果: ${passed} passed, ${failed} failed`)
  if (failed > 0) {
    console.error('[gate-v5] 失败项:\n' + failures.map((f) => `  - ${f}`).join('\n'))
    process.exit(1)
  }
  process.exit(0)
}

console.log('[gate-v5] 1/4 静态资产与构建检查')
assert(existsSync(path.resolve(ROOT, 'public/og-image.png')), 'public/og-image.png 存在')

try {
  execSync('npm run build', { cwd: ROOT, stdio: 'pipe' })
  assert(true, 'npm run build (含 vue-tsc --noEmit) 通过')
} catch (e) {
  const out = e.stdout?.toString() || ''
  const err = e.stderr?.toString() || ''
  assert(false, `npm run build 失败:\n${(out + err).slice(0, 600)}`)
  report()
}

console.log('[gate-v5] 2/4 启动 preview 服务')
server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  cwd: ROOT,
  shell: true,
  stdio: 'pipe',
})

try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('preview 启动超时')), 20000)
    server.stdout.on('data', (d) => {
      if (String(d).includes('4173')) {
        clearTimeout(timer)
        resolve()
      }
    })
    server.on('error', reject)
  })
} catch (e) {
  assert(false, `preview 启动失败: ${e.message}`)
  report()
}

console.log('[gate-v5] 3/4 双视口路由与内容断言')
mkdirSync(SHOT_DIR, { recursive: true })
const browser = await chromium.launch()

const ROUTES = [
  { path: '/', desc: true },
  { path: '/projects/adaptive-quiz-system', desc: true },
  { path: '/projects/interactive-quiz-system', desc: true },
  { path: '/projects/jiangnan-travel', desc: true },
  { path: '/projects/love-letter', desc: true },
  { path: '/ai-engineering', desc: true },
  { path: '/resume', desc: true },
  { path: '/about', desc: true },
  { path: '/this-route-does-not-exist', desc: true, is404: true },
]

try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    const errors = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('pageerror', (err) => errors.push(String(err)))

    for (const route of ROUTES) {
      const res = await page.goto(BASE + route.path, { waitUntil: 'networkidle' })
      assert(Boolean(res && res.ok()), `[${width}] ${route.path} HTTP 200`)

      const info = await page.evaluate(() => {
        const h1 = document.querySelector('h1')
        const metaDesc = document.querySelector('meta[name="description"]')
        const text = document.body.innerText || ''
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1
        return {
          hasH1: Boolean(h1 && h1.textContent?.trim()),
          hasDesc: Boolean(metaDesc && metaDesc.getAttribute('content')?.trim()),
          overflow,
          hasKaoyan: text.includes('考研') || text.includes('408'),
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }
      })

      assert(info.hasH1, `[${width}] ${route.path} 存在 h1`)
      if (route.desc) assert(info.hasDesc, `[${width}] ${route.path} 存在 meta description`)
      assert(
        !info.overflow,
        `[${width}] ${route.path} 无横向溢出 (${info.scrollWidth}/${info.innerWidth})`,
      )
      assert(!info.hasKaoyan, `[${width}] ${route.path} 不含“考研”/“408”字样`)

      if (width === 1280 && route.path === '/') {
        await page.waitForTimeout(350)
        await page.evaluate(() => Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => {}))))
        await page.screenshot({ path: path.resolve(SHOT_DIR, 'home-dark-1280.png'), fullPage: true })
      }
      if (width === 375 && route.path === '/') {
        await page.waitForTimeout(350)
        await page.evaluate(() => Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => {}))))
        await page.screenshot({ path: path.resolve(SHOT_DIR, 'home-dark-375.png'), fullPage: true })
      }
      if (width === 1280 && route.path === '/projects/adaptive-quiz-system') {
        await page.waitForTimeout(350)
        await page.evaluate(() => Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => {}))))
        await page.screenshot({ path: path.resolve(SHOT_DIR, 'project-adaptive-1280.png'), fullPage: true })
      }
      if (width === 1280 && route.path === '/resume') {
        await page.waitForTimeout(350)
        await page.screenshot({ path: path.resolve(SHOT_DIR, 'resume-1280.png'), fullPage: true })
      }
      if (width === 1280 && route.path === '/ai-engineering') {
        await page.waitForTimeout(350)
        await page.screenshot({ path: path.resolve(SHOT_DIR, 'ai-engineering-1280.png'), fullPage: true })
      }
    }

    assert(errors.length === 0, `[${width}] 零 console/page 错误（实际: ${errors.join(' | ') || '无'}）`)
    await page.close()
  }

  console.log('[gate-v5] 4/4 重定向、主题切换、命令栏与 OG meta 检查')
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })

  // 重定向
  await page.goto(BASE + '/projects/exam-system', { waitUntil: 'networkidle' })
  assert(
    page.url().includes('/projects/interactive-quiz-system'),
    '旧路由 /projects/exam-system 重定向至 /projects/interactive-quiz-system',
  )
  await page.goto(BASE + '/ai-practice', { waitUntil: 'networkidle' })
  assert(page.url().includes('/ai-engineering'), '旧路由 /ai-practice 重定向至 /ai-engineering')

  // 默认深色主题 + OG meta + 切换浅色
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  const initialTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'))
  assert(initialTheme === 'dark', `默认主题为 dark（实际: ${initialTheme}）`)

  const ogImg = await page.evaluate(() =>
    document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '',
  )
  assert(ogImg.endsWith('/og-image.png'), `og:image 指向 /og-image.png（实际: ${ogImg}）`)

  // 主题循环切换：dark -> system -> light
  await page.click('.theme-toggle')
  await page.waitForTimeout(200)
  await page.click('.theme-toggle')
  await page.waitForTimeout(300)
  const switchedTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'))
  assert(switchedTheme === 'light', `主题切换至 light（实际: ${switchedTheme}）`)
  await page.screenshot({ path: path.resolve(SHOT_DIR, 'home-light-1280.png'), fullPage: true })

  // 命令栏 Ctrl+K 开合与搜索
  await page.keyboard.press('Control+k')
  await page.waitForSelector('[role="dialog"]', { timeout: 3000 })
  await page.fill('.cmdbar__input', 'LinUCB')
  const matchCount = await page.locator('.cmdbar__item').count()
  assert(matchCount === 1, `命令栏搜索 "LinUCB" 命中 1 项（实际: ${matchCount}）`)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(200)
  const dialogVisible = await page.locator('[role="dialog"]').count()
  assert(dialogVisible === 0, '命令栏按 Escape 正常关闭')

  await page.close()
} finally {
  await browser.close()
}

report()
