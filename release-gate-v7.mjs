/**
 * release-gate-v7.mjs — Portfolio v7.0「可触摸的工程工作台」发布门禁
 *
 * 覆盖：
 *   1. 静态资产 / 依赖 / 内容 / 去模板化扫描
 *   2. `npm run build`（vue-tsc + vite build）
 *   3. 9 路由 × 375 / 768 / 1280 基础断言（HTTP、h1、meta、溢出、main、空 href、禁词）
 *   4. 首页：Hero 轮换、微演练台 3 场景、Bento 筛选、X-Ray 联动、CommandBar、BackToTop、音效
 *   5. 项目详情：左栏目录、手风琴、架构脉冲数据流、多图灯箱、键盘、打印展开
 *   6. 简历：Recruiter Lens 三视角、打印还原（深色主题 A4）
 *   7. 开源页 8 模式状态机 + 治理矩阵；关于页 git-log 时间轴；404 诊断终端与路径推荐
 *   8. reduced-motion、触屏角标、移动端单行导航
 *   9. 截图矩阵与 report.md
 *
 * 用法：
 *   node release-gate-v7.mjs              # 完整门禁（含 build）
 *   node release-gate-v7.mjs --skip-build # 跳过 build，复用已有 dist 与 4173 预览
 */
import { execSync, spawn, spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const BASE = process.env.GATE_BASE_URL || 'http://127.0.0.1:4173'
const SHOT_DIR = process.env.GATE_OUT_DIR
  ? path.resolve(ROOT, process.env.GATE_OUT_DIR)
  : path.resolve(ROOT, 'test-results/v7')
const REPORT_PATH = path.join(SHOT_DIR, 'report.md')
const SKIP_BUILD = process.argv.includes('--skip-build')
const ONLY_ARG = process.argv.find((arg) => arg.startsWith('--only='))
const ONLY_SECTIONS = ONLY_ARG
  ? ONLY_ARG.slice('--only='.length).split(',').map((s) => s.trim()).filter(Boolean)
  : null
const shouldRun = (id) => !ONLY_SECTIONS || ONLY_SECTIONS.includes(id)

let passed = 0
let failed = 0
let blockedCount = 0
let notRunCount = 0
const failures = []
const blockedItems = []
const notRunItems = []
const screenshots = []
let server = null
let startedServer = false
let serverError = ''
const completedSections = new Set()

const BROWSER_SECTIONS = [
  ['route', '3/9 路由矩阵（9 路由 × 375/768/1280）'],
  ['home', '4/9 首页：Hero / 微演练台 / Bento / X-Ray / 命令面板 / 回顶 / 音效'],
  ['detail', '5/9 项目详情：左栏目录 / 手风琴 / 数据流 / 灯箱 / 打印'],
  ['resume', '6/9 简历：Recruiter Lens / 打印还原（深色主题）'],
  ['ai-about', '7/9 开源页 8 模式状态机 / 治理矩阵 / 关于页 git-log'],
  ['notfound', '8/9 404 诊断终端 / 路径推荐 / 外壳 / 主题'],
  ['responsive', '9/9 375 移动端 / 768 平板 / reduced-motion / 触屏角标'],
]

const REQUIRED_SCREENSHOTS = [
  'home-light-1280.png',
  'home-dark-1280.png',
  'home-mobile-375.png',
  'workbench-deadlock-1280.png',
  'workbench-fallback-1280.png',
  'project-adaptive-desktop-1280.png',
  'resume-lens-backend-1280.png',
  'ai-statemachine-1280.png',
  'about-gitlog-1280.png',
  'notfound-404-1280.png',
]

function assert(cond, label) {
  if (cond) {
    passed++
  } else {
    failed++
    failures.push(label)
    console.error(`  ✗ ${label}`)
  }
}

function blocked(label, reason = '') {
  blockedCount++
  blockedItems.push(`${label}${reason ? ` — ${reason}` : ''}`)
  console.warn(`  ⚠ BLOCKED ${label}${reason ? ` — ${reason}` : ''}`)
}

function notRun(label, reason = '') {
  notRunCount++
  notRunItems.push(`${label}${reason ? ` — ${reason}` : ''}`)
  console.warn(`  ⏭ NOT_RUN ${label}${reason ? ` — ${reason}` : ''}`)
}

function markBrowserNotRun(reason) {
  for (const [id, name] of BROWSER_SECTIONS) {
    if (!completedSections.has(id)) notRun(name, reason)
  }
  if (!completedSections.has('screenshots')) notRun('截图矩阵（10 张必需截图）', reason)
}

function oneLine(text) {
  return String(text || '').replace(/\s+/g, ' ').trim()
}

function errorLine(text) {
  const raw = String(text || '')
  const hit = raw.split('\n').find((line) => /EPERM|EACCES|operation not permitted|access is denied/i.test(line))
  return oneLine(hit || raw).slice(0, 240)
}

function isEnvBlocked(message) {
  return /EPERM|EACCES|operation not permitted|access is denied|spawn EPERM|mojo|named pipe/i.test(
    String(message || ''),
  )
}

function runCmd(cmd, timeout = 240000) {
  // 注意：在受限沙箱中，Node 通过管道捕获子进程输出会触发 EPERM；
  // 因此把输出重定向到日志文件（由 shell 打开句柄），再用 stdio:'ignore' 等待退出码。
  mkdirSync(SHOT_DIR, { recursive: true })
  const logFile = path.join(SHOT_DIR, 'gate-command.log')
  try {
    rmSync(logFile, { force: true })
  } catch {
    // ignore
  }
  const res = spawnSync(`${cmd} > "${logFile}" 2>&1`, {
    cwd: ROOT,
    shell: true,
    stdio: 'ignore',
    timeout,
    windowsHide: true,
  })
  let out = existsSync(logFile) ? readFileSync(logFile, 'utf8') : ''
  if (res.error) out += `\n${res.error.message || res.error}`
  return { ok: res.status === 0 && !res.error, out: out.trim(), status: res.status, error: res.error }
}

function section(title) {
  console.log(`\n[gate-v7] ${title}`)
}

async function shot(page, name, options = {}) {
  const file = path.join(SHOT_DIR, name)
  await page.screenshot({ path: file, ...options })
  screenshots.push(name)
  console.log(`  📸 ${name}`)
}

function readSrc(rel) {
  return readFileSync(path.resolve(ROOT, rel), 'utf8')
}

function walkFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walkFiles(full, out)
    else out.push(full)
  }
  return out
}

async function serverUp() {
  try {
    const res = await fetch(`${BASE}/`, { signal: AbortSignal.timeout(1500) })
    return res.ok
  } catch {
    return false
  }
}

async function ensureServer() {
  if (await serverUp()) {
    console.log(`[gate-v7] 复用已运行的预览服务：${BASE}`)
    return true
  }
  console.log('[gate-v7] 启动 preview 服务…')
  try {
    server = spawn(
      'npm',
      ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'],
      { cwd: ROOT, shell: true, stdio: 'ignore' },
    )
    startedServer = true
    server.on('error', (error) => {
      serverError = String(error?.message || error)
    })
  } catch (error) {
    serverError = String(error?.message || error)
    console.warn(`  ⚠ preview 启动失败：${serverError}`)
    return false
  }
  for (let i = 0; i < 80; i++) {
    await new Promise((r) => setTimeout(r, 300))
    if (await serverUp()) return true
  }
  return false
}

async function settle(page, { top = true } = {}) {
  await page.evaluate(async () => {
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    const root = document.documentElement
    // 站点 html 启用了 scroll-behavior:smooth；程序化滚动必须临时改为 instant，
    // 否则 55ms 步进的循环追不上平滑动画，画廊卡片永远不会进入视口、v-reveal 不会揭示。
    const previousScrollBehavior = root.style.scrollBehavior
    root.style.scrollBehavior = 'auto'
    const step = Math.max(320, Math.round(window.innerHeight * 0.75))
    let y = 0
    for (let guard = 0; guard < 80; guard++) {
      window.scrollTo(0, y)
      await sleep(75)
      const height = root.scrollHeight
      if (y + window.innerHeight >= height - 2) break
      y = Math.min(y + step, Math.max(0, height - window.innerHeight))
    }
    window.scrollTo(0, root.scrollHeight)
    await sleep(120)
    if (top) window.scrollTo(0, 0)
    root.style.scrollBehavior = previousScrollBehavior
    await sleep(100)
    await Promise.all(
      Array.from(document.images).map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((resolve) => {
              img.addEventListener('load', resolve, { once: true })
              img.addEventListener('error', resolve, { once: true })
              setTimeout(resolve, 1200)
            }),
      ),
    )
  })
  // 等所有 v-reveal 元素收到 .is-visible 并完成 480ms 过渡，再允许截图。
  const revealed = await page
    .waitForFunction(
      () => {
        const els = Array.from(document.querySelectorAll('[data-reveal]'))
        return els.length === 0 || els.every((el) => el.classList.contains('is-visible'))
      },
      { timeout: 8000 },
    )
    .then(() => true)
    .catch(() => false)
  await page.waitForTimeout(revealed ? 560 : 240)
}

async function revealState(page) {
  return page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('[data-reveal]'))
    return { total: els.length, pending: els.filter((el) => !el.classList.contains('is-visible')).length }
  })
}

function watchErrors(page, bucket) {
  page.on('pageerror', (err) => bucket.push(String(err)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') bucket.push(`console: ${msg.text()}`)
  })
}

/* ========================================================================== */
/* 1. 静态检查                                                                */
/* ========================================================================== */
function staticChecks() {
  section('1/9 静态资产、依赖与内容扫描')

  const pkg = JSON.parse(readSrc('package.json'))
  const deps = Object.keys(pkg.dependencies || {}).sort()
  assert(
    JSON.stringify(deps) === JSON.stringify(['lucide-vue-next', 'vue', 'vue-router']),
    `运行时依赖严格为 vue / vue-router / lucide-vue-next（实际: ${deps.join(', ')}）`,
  )
  assert(deps.length === 3, `运行时依赖数量为 3（实际: ${deps.length}）`)
  assert(pkg.version === '7.0.0', `package.json 版本为 7.0.0（实际: ${pkg.version}）`)
  assert(
    pkg.scripts?.test === 'node release-gate-v7.mjs',
    `npm test 指向 release-gate-v7.mjs（实际: ${pkg.scripts?.test}）`,
  )
  assert(
    String(pkg.scripts?.build || '').includes('vue-tsc') &&
      String(pkg.scripts?.build || '').includes('vite build'),
    'build 脚本包含 vue-tsc --noEmit 与 vite build',
  )
  assert(
    pkg.scripts?.typecheck === 'vue-tsc --noEmit',
    'typecheck 脚本为 vue-tsc --noEmit',
  )
  for (const banned of ['axios', 'gsap', 'framer-motion', 'three', 'lodash', '@vueuse/core', 'naive-ui', 'element-plus']) {
    assert(!deps.includes(banned), `运行时依赖不含 ${banned}`)
  }

  const requiredFiles = [
    'src/composables/useViewTransition.ts',
    'src/composables/useSound.ts',
    'src/composables/useScrollChoreography.ts',
    'src/composables/usePointerCraft.ts',
    'src/composables/useCommandBar.ts',
    'src/composables/useRoleLens.ts',
    'src/components/common/SlidingPill.vue',
    'src/components/common/SoundToggle.vue',
    'src/components/common/NavBar.vue',
    'src/components/common/CommandBar.vue',
    'src/components/common/BackToTop.vue',
    'src/components/common/Footer.vue',
    'src/components/home/EngineeringWorkbench.vue',
    'src/components/home/ProjectGallery.vue',
    'src/components/home/TechXRay.vue',
    'src/components/home/workbench/LockOrderLab.vue',
    'src/components/home/workbench/LinucbLab.vue',
    'src/components/home/workbench/CircuitBreakerLab.vue',
    'src/components/home/workbench/OfflineSandboxLab.vue',
    'src/components/project/ChallengeAccordion.vue',
    'src/components/project/ArchitectureDiagram.vue',
    'src/components/project/ProjectCover.vue',
    'src/components/project/CodeBlueprint.vue',
    'src/components/project/InterviewDrawer.vue',
    'src/components/ai/GuardrailTester.vue',
    'src/components/ai/CorpusDiffCard.vue',
    'src/data/tech-evidence.ts',
    'src/data/about-timeline.ts',
    'src/data/ai-governance.ts',
    'src/data/ai-workflow.ts',
    'src/data/command-index.ts',
    'src/data/self-promo.ts',
    'src/pages/Home.vue',
    'src/pages/ProjectDetail.vue',
    'src/pages/Resume.vue',
    'src/pages/AiEngineering.vue',
    'src/pages/About.vue',
    'src/pages/NotFound.vue',
    'docs/V7_OPTIMIZATION_PLAN.md',
    'release-gate-v7.mjs',
  ]
  for (const file of requiredFiles) {
    assert(existsSync(path.resolve(ROOT, file)), `存在 ${file}`)
  }

  for (const file of ['README.md', 'ARCHITECTURE.md', 'CHANGELOG.md']) {
    assert(existsSync(path.resolve(ROOT, file)), `存在文档 ${file}`)
  }
  assert(readSrc('README.md').includes('v7.0'), 'README.md 已同步到 v7.0')
  assert(readSrc('ARCHITECTURE.md').includes('v7.0'), 'ARCHITECTURE.md 已同步到 v7.0')
  assert(readSrc('CHANGELOG.md').includes('[7.0.0]'), 'CHANGELOG.md 包含 [7.0.0] 条目')

  const mainSrc = readSrc('src/main.ts')
  assert(
    mainSrc.includes('useScrollChoreography') ||
      (mainSrc.includes("directive('reveal'") && mainSrc.includes("directive('count'")),
    'main.ts 接入滚动编排（vReveal / vCount 指令或 useScrollChoreography）',
  )
  assert(
    readSrc('src/components/home/ProjectGallery.vue').includes('TechXRay'),
    'ProjectGallery 接入 TechXRay',
  )
  assert(
    readSrc('src/pages/ProjectDetail.vue').includes('ChallengeAccordion'),
    'ProjectDetail 接入 ChallengeAccordion',
  )
  assert(
    readSrc('src/data/architecture/index.ts').includes('dataFlow'),
    'architecture 数据包含 dataFlow 脉冲链路',
  )
  assert(readSrc('src/composables/useViewTransition.ts').includes('startViewTransition'), 'View Transition 封装存在')
  assert(readSrc('src/composables/useSound.ts').includes('AudioContext'), 'Web Audio 合成器存在')
  assert(
    readSrc('src/styles/global.css').includes('prefers-reduced-motion'),
    'global.css 包含 prefers-reduced-motion 兜底',
  )
  assert(
    readSrc('src/components/common/SlidingPill.vue').includes('ResizeObserver'),
    'SlidingPill 使用 ResizeObserver 自适应',
  )

  // v7 新增交互模块与数据约束
  assert(
    readSrc('src/data/command-index.ts').includes('SKIP LOCKED') &&
      readSrc('src/data/command-index.ts').includes('Cholesky') &&
      readSrc('src/data/command-index.ts').includes('Zip Slip') &&
      readSrc('src/data/command-index.ts').includes('msgSecCheck'),
    'command-index.ts 覆盖 SKIP LOCKED / Cholesky / Zip Slip / msgSecCheck 证据直达',
  )
  assert(readSrc('src/data/self-promo.ts').includes('SELF_PROMO_TEXT'), 'self-promo.ts 提供 100 字自荐语')
  assert(
    readSrc('src/pages/ProjectDetail.vue').includes('CodeBlueprint') &&
      readSrc('src/pages/ProjectDetail.vue').includes('InterviewDrawer'),
    'ProjectDetail 接入 CodeBlueprint 与 InterviewDrawer',
  )
  assert(
    readSrc('src/pages/AiEngineering.vue').includes('GuardrailTester') &&
      readSrc('src/pages/AiEngineering.vue').includes('CorpusDiffCard'),
    'AiEngineering 接入 GuardrailTester 与 CorpusDiffCard',
  )
  assert(
    readSrc('src/pages/About.vue').includes('SELF_PROMO_TEXT'),
    'About 接入 SELF_PROMO_TEXT 自荐语复制',
  )
  assert(
    readSrc('src/pages/NotFound.vue').includes('data-404-screen') &&
      readSrc('src/pages/NotFound.vue').includes('data-404-input'),
    'NotFound 使用 v7 可输入诊断终端',
  )
  assert(
    readSrc('src/components/home/workbench/LinucbLab.vue').includes('7.1') &&
      readSrc('src/components/home/workbench/LinucbLab.vue').includes('8.9') &&
      readSrc('src/components/home/workbench/LinucbLab.vue').includes('+1.1'),
    'LinucbLab 使用改口径后的 7.1% / 8.9% / +1.1 pp 数值',
  )

  // 音效必须是 Web Audio 实时合成，不加载外部音频资源 / 音频标签
  const audioTokens = ['<audio', '.mp3', '.wav', '.ogg', '.m4a', 'new Audio(']
  const audioHits = []
  for (const file of walkFiles(path.resolve(ROOT, 'src'))) {
    const text = readFileSync(file, 'utf8')
    for (const token of audioTokens) {
      if (text.includes(token)) audioHits.push(`${path.relative(ROOT, file)}:${token}`)
    }
  }
  for (const file of walkFiles(path.resolve(ROOT, 'public'))) {
    if (/\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(file)) audioHits.push(path.relative(ROOT, file))
  }
  assert(
    audioHits.length === 0,
    `无外部音效资源/音频标签（发现: ${audioHits.slice(0, 6).join(', ') || '无'}）`,
  )
  assert(
    !readSrc('src/composables/useSound.ts').includes('fetch('),
    '音效由 Web Audio 本地合成，不发起网络请求',
  )

  const subtitles = {
    'src/content/projects/jiangnan-travel.md':
      '把网约车并发死锁、三端会话串号、班线超卖和 3s 大模型超时，关进同一套可控边界里。',
    'src/content/projects/adaptive-quiz-system.md':
      '把 7 维 LinUCB 塞进 InnoDB 单事务消除状态撕裂，再用 72 万次离线仿真揪出覆盖收缩。',
    'src/content/projects/love-letter.md':
      '20 页、26 个云函数的全栈小程序：收口四层调用，用同一套护栏管住 9 个 AI 接口。',
    'src/content/projects/interactive-quiz-system.md':
      '一份离线 Web 核心驱动双端薄宿主，在解压、解析、渲染、存储四层挡住六类不可信导入。',
  }
  for (const [file, subtitle] of Object.entries(subtitles)) {
    assert(readSrc(file).includes(subtitle), `${path.basename(file)} 副标题匹配 v7 计划文案`)
  }

  const challengeExpectations = {
    'src/content/projects/jiangnan-travel.md': 3,
    'src/content/projects/adaptive-quiz-system.md': 3,
    'src/content/projects/love-letter.md': 2,
    'src/content/projects/interactive-quiz-system.md': 3,
  }
  for (const [file, count] of Object.entries(challengeExpectations)) {
    const found = (readSrc(file).match(/^## 难点/gm) || []).length
    assert(found === count, `${path.basename(file)} 难点数为 ${count}（实际: ${found}）`)
  }

  const workflowSrc = readSrc('src/data/ai-workflow.ts')
  const modes = ['PLAN', 'RESEARCH', 'DRAFT', 'REVIEW', 'REVISE', 'FORMAT', 'AUDIT', 'FREEZE']
  assert(
    modes.every((mode) => workflowSrc.includes(`id: '${mode}'`)),
    'ai-workflow.ts 覆盖 8 个模式',
  )
  assert(
    modes.every((mode, i) => modes.indexOf(mode) === i) &&
      workflowSrc.indexOf("id: 'PLAN'") < workflowSrc.indexOf("id: 'FREEZE'"),
    'ai-workflow.ts 模式顺序 PLAN → … → FREEZE',
  )
  const govSrc = readSrc('src/data/ai-governance.ts')
  assert(
    ['boundary', 'privacy', 'fallback', 'auth'].every((row) => govSrc.includes(`id: '${row}'`)),
    'ai-governance.ts 覆盖调用边界/隐私脱敏/超时降级/鉴权审核 4 行',
  )
  const timelineSrc = readSrc('src/data/about-timeline.ts')
  assert(
    ['2026.12', '2026.09', '2026.07', '2026.05'].every((date) => timelineSrc.includes(date)),
    'about-timeline.ts 覆盖 2026.12 → 2026.09 → 2026.07 → 2026.05',
  )

  const bannedAITokens = [
    '#6366f1',
    '#8b5cf6',
    '#a855f7',
    '#7c3aed',
    '#3b82f6',
    '#2563eb',
    '#4f46e5',
    '#38bdf8',
    '#10b981',
    'backdrop-filter',
    'particle',
    'aurora',
    'glassmorphism',
    '霓虹',
    '悬浮光球',
    '玻璃拟态',
    '蓝紫',
    '毛玻璃',
    '粒子背景',
  ]
  const srcFiles = walkFiles(path.resolve(ROOT, 'src')).filter((f) =>
    /\.(ts|vue|css|md)$/.test(f),
  )
  const hits = []
  for (const file of srcFiles) {
    const text = readFileSync(file, 'utf8')
    for (const token of bannedAITokens) {
      if (text.includes(token)) hits.push(`${path.relative(ROOT, file)}:${token}`)
    }
  }
  assert(hits.length === 0, `源码无 AI 模板色/玻璃拟态/粒子残留（发现: ${hits.slice(0, 6).join(', ') || '无'}）`)

  const emptyWords = ['极致', '赋能', '打造', '颠覆']
  const emptyHits = []
  for (const file of srcFiles) {
    const text = readFileSync(file, 'utf8')
    for (const token of emptyWords) {
      if (text.includes(token)) emptyHits.push(`${path.relative(ROOT, file)}:${token}`)
    }
  }
  assert(
    emptyHits.length === 0,
    `源码无空泛形容词（发现: ${emptyHits.slice(0, 6).join(', ') || '无'}）`,
  )

  const phoneHits = []
  for (const file of srcFiles) {
    const text = readFileSync(file, 'utf8')
    if (/1[3-9]\d[\s-]?\d{4}[\s-]?\d{4}/.test(text)) phoneHits.push(path.relative(ROOT, file))
  }
  assert(phoneHits.length === 0, `源码不包含真实手机号（发现: ${phoneHits.slice(0, 6).join(', ') || '无'}）`)

  assert(readSrc('public/og-image.png') !== '', 'public/og-image.png 存在且非空')
}

/* ========================================================================== */
/* 2. 构建                                                                    */
/* ========================================================================== */
function buildCheck() {
  section('2/9 构建（typecheck + vite build）')
  if (SKIP_BUILD) {
    console.log('  ⏭  --skip-build 已指定，跳过构建（复用已有 dist）')
    assert(existsSync(path.resolve(ROOT, 'dist/index.html')), '--skip-build 时 dist/index.html 已存在')
    if (existsSync(path.resolve(ROOT, 'dist/index.html'))) {
      const distStat = statSync(path.resolve(ROOT, 'dist/index.html'))
      console.log(`  dist/index.html mtime: ${distStat.mtime.toISOString()}`)
      checkEntryBundle()
    }
    return 'SKIPPED'
  }

  // 先单独跑 typecheck，便于在 build 子进程被沙箱拒绝时仍能独立诊断类型错误。
  const tc = runCmd('npm run typecheck')
  let typecheckState = 'FAIL'
  if (tc.ok) {
    assert(true, 'npm run typecheck 通过（vue-tsc --noEmit）')
    typecheckState = 'PASS'
  } else if (isEnvBlocked(tc.out)) {
    blocked('typecheck（vue-tsc --noEmit）', errorLine(tc.out))
    typecheckState = 'BLOCKED'
  } else {
    console.error(tc.out.slice(-1600))
    assert(false, `npm run typecheck 失败：${oneLine(tc.out).slice(-500)}`)
  }

  const bd = runCmd('npm run build')
  if (bd.ok) {
    const tail = bd.out.trim().split('\n').slice(-4).join(' | ')
    console.log(`  ${tail}`)
    assert(true, 'npm run build 通过（vue-tsc + vite build）')
    checkEntryBundle()
    return 'PASS'
  }
  console.error(bd.out.slice(-1600))
  if (isEnvBlocked(bd.out)) {
    blocked(
      'npm run build（vite build / esbuild 子进程）',
      `沙箱拒绝进程派生（${errorLine(bd.out)}）；需 danger-full-access。typecheck=${typecheckState}`,
    )
    return 'BLOCKED'
  }
  assert(false, `npm run build 失败：${oneLine(bd.out).slice(-500)}`)
  return 'FAIL'
}

function checkEntryBundle() {
  const assetDir = path.resolve(ROOT, 'dist/assets')
  if (!existsSync(assetDir)) {
    assert(false, 'dist/assets 存在以核验入口包体积')
    return
  }
  const entries = readdirSync(assetDir).filter((name) => /^index-.*\.js$/.test(name))
  assert(entries.length === 1, `dist/assets 恰有 1 个入口 index-*.js（实际: ${entries.join(', ') || '0'}）`)
  if (!entries.length) return
  const file = path.join(assetDir, entries[0])
  const gzipBytes = gzipSync(readFileSync(file)).length
  const gzipKb = (gzipBytes / 1024).toFixed(2)
  console.log(`  入口包 ${entries[0]} gzip ${gzipKb} KB`)
  assert(gzipBytes <= 60 * 1024, `入口 JS gzip ${gzipKb} KB ≤ 60 KB`)
}

/* ========================================================================== */
/* 3. 路由矩阵                                                                */
/* ========================================================================== */
const ROUTES = [
  '/',
  '/projects/adaptive-quiz-system',
  '/projects/interactive-quiz-system',
  '/projects/jiangnan-travel',
  '/projects/love-letter',
  '/ai-engineering',
  '/resume',
  '/about',
  '/this-route-does-not-exist',
]

async function routeMatrix(browser) {
  section('3/9 9 路由 × 375 / 768 / 1280 / 1440 基础断言')
  const viewports = [375, 768, 1280, 1440]
  for (const width of viewports) {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    const page = await context.newPage()
    const errors = []
    watchErrors(page, errors)

    for (const route of ROUTES) {
      const res = await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 25000 })
      // 懒加载路由块在首访或 768 断点下可能晚于 networkidle 挂载；等待 h1 再采样，
      // 避免把“尚未挂载”误判成“页面无 h1/无正文”。超时后仍执行原有断言以真实报错。
      await page.waitForSelector('h1', { timeout: 5000 }).catch(() => {})
      await page.waitForTimeout(80)
      const info = await page.evaluate(() => {
        const h1 = document.querySelector('h1')
        const h1Count = document.querySelectorAll('h1').length
        const metaDesc = document.querySelector('meta[name="description"]')
        const text = document.body.innerText || ''
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1
        const mainCount = document.querySelectorAll('main').length
        const emptyHrefCount = Array.from(document.querySelectorAll('a')).filter(
          (a) => a.getAttribute('href') === '',
        ).length
        const images = Array.from(document.images)
        const missingAlt = images.filter(
          (img) => !img.getAttribute('alt') || !img.getAttribute('alt').trim(),
        ).length
        const internalJargon = [
          'wholeDocumentEqual',
          'NOT_TESTED',
          'NOT_RUN',
          'TV-03',
          'TODO',
          'FIXME',
          'lorem ipsum',
          '待补充',
          '待定',
          '占位',
        ].filter((k) => text.includes(k))
        return {
          h1: h1?.textContent?.trim() || '',
          h1Count,
          hasDesc: Boolean(metaDesc && metaDesc.getAttribute('content')?.trim()),
          title: document.title,
          overflow,
          mainCount,
          emptyHrefCount,
          imgCount: images.length,
          missingAlt,
          internalJargon,
          hasKaoyan: text.includes('考研') || text.includes('408'),
          hasAiCliche:
            text.includes('30 秒看懂') ||
            text.includes('Open to Work') ||
            text.includes('// FEATURED') ||
            Boolean(document.querySelector('.status-pill')),
          hasCompany: text.includes('江西省江南出行运输服务有限公司'),
          hasInternDate: text.includes('2026.07'),
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }
      })

      assert(Boolean(res && res.ok()), `[${width}] ${route} HTTP 200`)
      assert(Boolean(info.h1), `[${width}] ${route} 存在 h1`)
      assert(info.h1Count === 1, `[${width}] ${route} 唯一 h1（实际: ${info.h1Count}）`)
      assert(info.hasDesc, `[${width}] ${route} 存在 meta description`)
      assert(info.title.includes('赖睿轩'), `[${width}] ${route} 页面标题包含站名`)
      assert(
        !info.overflow,
        `[${width}] ${route} 无横向溢出（${info.scrollWidth}/${info.innerWidth}）`,
      )
      assert(info.mainCount === 1, `[${width}] ${route} 仅 1 个 main（实际: ${info.mainCount}）`)
      assert(info.emptyHrefCount === 0, `[${width}] ${route} 无空 href（实际: ${info.emptyHrefCount}）`)
      assert(
        info.missingAlt === 0,
        `[${width}] ${route} 图片 alt 均非空（img=${info.imgCount}，缺 alt=${info.missingAlt}）`,
      )
      assert(
        info.internalJargon.length === 0,
        `[${width}] ${route} 无内部验收黑话（实际: ${info.internalJargon.join(', ') || '无'}）`,
      )
      assert(!info.hasKaoyan, `[${width}] ${route} 不含“考研”/“408”`)
      assert(!info.hasAiCliche, `[${width}] ${route} 无 AI 模板元素/口号`)

      if (route === '/') {
        assert(info.hasCompany, `[${width}] 首页包含实习公司全称`)
        assert(info.hasInternDate, `[${width}] 首页包含真实实习时间 2026.07`)
      }

      if (width === 1280) {
        if (route === '/') {
          assert((await page.locator('#workbench').count()) === 1, '[1280] 首页存在微演练台 #workbench')
          assert((await page.locator('.bento-card').count()) === 4, '[1280] 首页 Bento 画廊 4 张项目卡')
          assert((await page.locator('.xray__pill').count()) === 12, '[1280] 首页 X-Ray 12 项技术')
        } else if (route.startsWith('/projects/')) {
          assert(
            (await page.locator('.challenge-card').count()) >= 2,
            `[1280] ${route} 存在难点手风琴卡片`,
          )
          assert(
            (await page.locator('.detail__rail').count()) === 1,
            `[1280] ${route} 存在左侧阅读 rail`,
          )
          assert(
            (await page.locator('.arch__demo').count()) === 1,
            `[1280] ${route} 存在架构链路演示按钮`,
          )
        } else if (route === '/ai-engineering') {
          assert(
            (await page.locator('.workflow__node').count()) === 8,
            '[1280] 开源页 8 模式状态机节点',
          )
          assert(
            (await page.locator('.gov-table tbody tr').count()) === 4,
            '[1280] 开源页 AI 治理矩阵 4 行',
          )
        } else if (route === '/resume') {
          assert(
            (await page.locator('.resume .sliding-pill__item').count()) === 3,
            '[1280] 简历页 3 态视角切换',
          )
        } else if (route === '/about') {
          assert((await page.locator('.timeline__item').count()) === 4, '[1280] 关于页 4 个 git-log 节点')
          assert((await page.locator('.value-card').count()) === 3, '[1280] 关于页 3 条工程信条')
        } else if (route === '/this-route-does-not-exist') {
          assert(
            (await page.locator('[data-404-screen]').innerText()).includes('HTTP/1.1 404 Not Found'),
            '[1280] 404 页终端卡显示 HTTP 404',
          )
        }
      }
    }

    assert(errors.length === 0, `[${width}] 全站路由无 JS/控制台错误（${errors.slice(0, 2).join(' | ') || '无'}）`)
    await context.close()
  }
}

/* ========================================================================== */
/* 4. 首页与微演练台                                                          */
/* ========================================================================== */
async function homeTests(browser) {
  section('4/9 首页：Hero / 微演练台 / Bento / X-Ray / 命令面板 / 回顶 / 音效')
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const page = await context.newPage()
  const errors = []
  watchErrors(page, errors)
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  const initialLead = await page.locator('[data-hero-slogan]').getAttribute('data-hero-slogan')
  await settle(page)
  const homeReveal = await revealState(page)
  assert(
    homeReveal.total > 0 && homeReveal.pending === 0,
    `首页画廊卡片滚动后全部揭示（total=${homeReveal.total}, pending=${homeReveal.pending}）`,
  )

  // Hero
  assert(
    (await page.locator('h1').innerText()).replace(/\s+/g, '') ===
      '写能扛并发、敢注入故障的Java后端。',
    'Hero 主标题为 v7.0 文案',
  )
  assert(
    (await page.locator('.hero__badge').innerText()).includes('赖睿轩 · 2027 届春招'),
    'Hero 徽章精简为“赖睿轩 · 2027 届春招”',
  )
  assert((await page.locator('[data-copy-email]').count()) === 1, 'Hero 存在复制邮箱按钮')
  assert((await page.locator('.hero__cta').innerText()).includes('阅览在线简历'), 'Hero 主按钮文案正确')
  assert((await page.locator('.hero__github').count()) === 1, 'Hero 存在 GitHub 链接')
  assert((await page.locator('.hero__resume').innerText()).includes('南昌大学'), 'Hero 保留单行履历条')

  // 履历条中的真实实习信息
  assert((await page.locator('#projects').innerText()).includes('江西省江南出行运输服务有限公司'), 'Bento 含实习公司全称')

  // 静态首屏截图（light）
  await shot(page, 'home-light-1280.png', { fullPage: true })

  // 邮箱复制
  await page.locator('[data-copy-email]').click()
  await page.waitForTimeout(350)
  assert((await page.locator('.copy-toast').count()) === 1, '复制邮箱出现 Toast')
  const clipboard = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''))
  assert(clipboard === '535304334@qq.com', '复制邮箱写入剪贴板')
  await page.waitForTimeout(2400)

  // 导语轮换 + 点击直达：3.2s 轮换会让「当前句」随检查耗时变化，因此不锁死初始句，
  // 改为校验当前句 ∈ 4 句、文案与 data 属性一致、能自动轮换、点击后跳到对应演练 Tab。
  const leadExpect = {
    lock: '反向加锁',
    linucb: '7.1%',
    fallback: '3 秒',
    sandbox: '解压层',
  }
  assert(
    initialLead in leadExpect,
    `Hero 导语 data-hero-slogan 为 lock/linucb/fallback/sandbox 之一（初始读取: ${initialLead}）`,
  )
  const currentLead = await page.locator('[data-hero-slogan]').getAttribute('data-hero-slogan')
  const currentLeadText = await page.locator('[data-hero-slogan]').innerText()
  assert(
    currentLead in leadExpect && currentLeadText.includes(leadExpect[currentLead]),
    `Hero 轮换短句文案与 data-hero-slogan 对应（${currentLead}: ${oneLine(currentLeadText).slice(0, 40)}）`,
  )
  await page.waitForFunction(
    (prev) => {
      const el = document.querySelector('[data-hero-slogan]')
      return !!el && el.getAttribute('data-hero-slogan') !== prev
    },
    currentLead,
    { timeout: 7000 },
  )
  const rotatedLead = await page.locator('[data-hero-slogan]').getAttribute('data-hero-slogan')
  assert(
    rotatedLead !== currentLead && rotatedLead in leadExpect,
    `Hero 导语按 3.2s 自动轮换（${currentLead} → ${rotatedLead}）`,
  )
  await page.locator('.hero__lead-btn').click()
  await page.waitForTimeout(450)
  const clickedLead = await page.locator('[data-hero-slogan]').getAttribute('data-hero-slogan')
  assert(
    await page.locator(`[data-panel="${clickedLead}"]`).isVisible(),
    `点击导语直达对应演练 Tab（${clickedLead}）`,
  )
  await page.locator('.wb-tabs .sliding-pill__item[data-demo-tab="lock"]').click()
  await page.waitForTimeout(350)
  assert(
    await page.locator('[data-panel="lock"]').isVisible(),
    '演练台 3 Tab 可切回并发锁序',
  )

  // 键盘切换 Tab
  await page.locator('.wb-tabs .sliding-pill__item[data-demo-tab="lock"]').focus()
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(300)
  const selectedTab = await page
    .locator('.wb-tabs .sliding-pill__item[aria-selected="true"]')
    .getAttribute('data-demo-tab')
  assert(selectedTab === 'linucb', 'SlidingPill 支持方向键切换 Tab')
  await page.locator('.wb-tabs .sliding-pill__item[data-demo-tab="lock"]').click()
  await page.waitForTimeout(350)

  // 01 并发锁序
  await page.locator('#workbench').scrollIntoViewIfNeeded()
  await page.locator('[data-strategy="unordered"]').click()
  await page.locator('[data-demo-run]').click()
  await page.waitForTimeout(700)
  assert(
    (await page.locator('[data-lock-status]').innerText()).includes('时序推进'),
    '锁序演练运行时显示时序推进状态',
  )
  await page.waitForTimeout(2100)
  assert((await page.locator('[data-demo-result="deadlock"]').count()) === 1, '无序加锁触发死锁结果')
  assert(
    (await page.locator('[data-demo-result="deadlock"]').innerText()).includes('DEADLOCK') &&
      (await page.locator('[data-demo-result="deadlock"]').innerText()).includes('循环等待'),
    '死锁结果展示 DEADLOCK 与循环等待说明',
  )
  assert((await page.locator('[data-step]').count()) === 4, '锁序演练包含 4 步时序轨')
  await shot(page, 'workbench-deadlock-1280.png')

  await page.locator('[data-strategy="ordered"]').click()
  await page.locator('[data-demo-run]').click()
  await page.waitForTimeout(2700)
  const orderedText = await page.locator('[data-demo-result="ok"]').innerText()
  assert((await page.locator('[data-demo-result="ok"]').count()) === 1, '统一锁序演练完成并展示 OK 结果')
  assert(
    orderedText.includes('SKIP LOCKED') &&
      orderedText.includes('TX COMMIT') &&
      orderedText.includes('WS 推送'),
    '统一锁序结果包含 SKIP LOCKED / TX COMMIT / WS 推送',
  )

  // 02 LinUCB
  await page.locator('.wb-tabs .sliding-pill__item[data-demo-tab="linucb"]').click()
  await page.waitForTimeout(400)
  assert(await page.locator('[data-panel="linucb"]').isVisible(), 'LinUCB 场景面板可见')
  assert((await page.locator('.ucb-bar').count()) === 8, 'LinUCB 渲染 DS01–DS08 共 8 章柱状分布')
  const ucbText = await page.locator('[data-ucb-results]').innerText()
  assert(ucbText.includes('7.1%'), 'LinUCB 默认 α=1.0 展示 7.1%')
  assert(ucbText.includes('8.9%'), 'LinUCB α=2.0 展示 8.9%')
  assert(ucbText.includes('8.9') && ucbText.includes('+1.1 pp'), 'LinUCB 混合反馈展示 8.9 基线加 +1.1 pp')
  assert(ucbText.includes('覆盖收缩'), 'LinUCB 默认标注“覆盖收缩”')
  await page.locator('[data-alpha="1.0"]').click()
  await page.waitForTimeout(250)
  assert(
    (await page.locator('[data-ucb-results]').getAttribute('data-ucb-active')) === 'alpha-1',
    'LinUCB α=1.0 激活默认结果',
  )
  await page.locator('[data-alpha="2.0"]').click()
  await page.waitForTimeout(250)
  assert(
    (await page.locator('[data-ucb-results]').getAttribute('data-ucb-active')) === 'alpha-2',
    'LinUCB α=2.0 激活探索均衡结果',
  )
  await page.locator('[data-mixed-feedback]').click()
  await page.waitForTimeout(350)
  assert(
    (await page.locator('[data-ucb-results]').getAttribute('data-ucb-active')) === 'mixed',
    'LinUCB 混合反馈开关激活 mixed 结果',
  )

  // 03 AI 3s 熔断
  await page.locator('.wb-tabs .sliding-pill__item[data-demo-tab="fallback"]').click()
  await page.waitForTimeout(400)
  assert(
    (await page.locator('[data-panel="fallback"]').getAttribute('data-ai-state')) === 'idle',
    'AI 演练初始为 idle',
  )
  const payload = JSON.parse(await page.locator('[data-ai-input]').innerText())
  const allowedKeys = ['duration', 'idx', 'price', 'seats']
  assert(
    Array.isArray(payload) &&
      payload.length > 0 &&
      payload.every((row) => JSON.stringify(Object.keys(row).sort()) === JSON.stringify(allowedKeys)),
    'AI 演练入参仅含 idx / price / duration / seats 脱敏字段',
  )
  await page.locator('[data-fault-toggle]').click()
  await page.locator('[data-fault-toggle]').click()
  await page.locator('[data-ai-run]').click()
  await page.waitForTimeout(950)
  assert(
    (await page.locator('[data-panel="fallback"]').getAttribute('data-ai-state')) === 'model',
    '未注入故障时 AI 演练返回 MODEL',
  )
  assert(
    (await page.locator('[data-ai-result="model"]').innerText()).includes('MODEL'),
    'MODEL 结果含来源徽章说明',
  )
  await page.locator('[data-fault-toggle]').click()
  await page.locator('[data-ai-run]').click()
  await page.waitForTimeout(3350)
  assert(
    (await page.locator('[data-panel="fallback"]').getAttribute('data-ai-state')) === 'fallback',
    '注入超时后 3.0s 触发熔断并切到 fallback',
  )
  const fallbackText = await page.locator('[data-ai-result="fallback"]').innerText()
  assert(
    fallbackText.includes('FALLBACK') && fallbackText.includes('3.0s'),
    'FALLBACK 结果含 3.0s 熔断说明',
  )
  assert(
    (await page.locator('[data-ai-elapsed]').innerText()).includes('3.0s'),
    'AI 演练计时显示 3.0s',
  )
  await shot(page, 'workbench-fallback-1280.png')

  // Bento 筛选
  await page.locator('#projects').scrollIntoViewIfNeeded()
  const filterClicks = [
    ['backend', 2, ['jiangnan-travel', 'adaptive-quiz-system']],
    ['fullstack', 1, ['love-letter']],
    ['offline', 1, ['interactive-quiz-system']],
    ['all', 4, null],
  ]
  for (const [value, count, slugs] of filterClicks) {
    await page.locator(`.pg-controls .sliding-pill__item[data-value="${value}"]`).click()
    await page.waitForTimeout(500)
    const cards = await page.locator('.bento-card').evaluateAll((els) =>
      els.map((el) => el.getAttribute('data-slug')),
    )
    assert(cards.length === count, `Bento 筛选 ${value} 显示 ${count} 张卡（实际: ${cards.length}）`)
    if (slugs) {
      assert(
        slugs.every((slug) => cards.includes(slug)),
        `Bento 筛选 ${value} 命中预期项目 ${slugs.join(' / ')}`,
      )
    }
  }
  assert(
    (await page.locator('.pg-controls .sliding-pill__item[data-value="all"]').innerText()).includes('4'),
    'Bento 筛选栏“全部”保留计数 4',
  )

  // X-Ray 聚光灯
  const xray = page.locator('section.xray')
  await xray.scrollIntoViewIfNeeded()
  assert((await page.locator('.xray__group').count()) === 4, 'X-Ray 分为 4 组技术')
  await page.locator('.xray__pill[data-tech="MySQL 8"]').click()
  await page.waitForTimeout(450)
  assert((await xray.getAttribute('data-active-tech')) === 'MySQL 8', 'X-Ray 激活 MySQL 8')
  assert(
    (await page.locator('.xray__status').innerText()) === '命中 2 个项目 · 证据链已展开',
    'MySQL 8 命中 2 个项目并展开证据链',
  )
  assert(
    (await page.locator('.bento-card.is-evidence').count()) === 2 &&
      (await page.locator('.bento-card.is-dimmed').count()) === 2,
    'X-Ray 命中 2 卡高亮、2 卡退隐',
  )
  const evidenceText = await page.locator('.bento-card__evidence').allInnerTexts()
  const evidenceJoined = evidenceText.join(' | ')
  assert(
    evidenceJoined.includes('SKIP LOCKED 空闲司机锁') &&
      evidenceJoined.includes('存储生成列唯一索引'),
    'MySQL 8 命中卡显示精准证据微标',
  )
  await page.locator('.xray__pill[data-tech="DeepSeek"]').click()
  await page.waitForTimeout(400)
  assert(
    (await page.locator('.bento-card.is-evidence').count()) === 2 &&
      (await page.locator('.bento-card__evidence').allInnerTexts().then((t) => t.join(' '))).includes(
        '3 轮受限 Agent + 3s 降级',
      ),
    'DeepSeek 命中卡显示 Agent 降级证据',
  )
  await page.locator('.xray__pill[data-tech="Redis"]').click()
  await page.waitForTimeout(400)
  assert(
    (await page.locator('.bento-card.is-evidence').count()) === 1 &&
      (await page.locator('.bento-card.is-dimmed').count()) === 3,
    'Redis 精确命中 1 个项目',
  )
  await page.keyboard.press('Escape')
  await page.waitForTimeout(400)
  assert(
    (await xray.getAttribute('data-active-tech')) === '' &&
      (await page.locator('.bento-card.is-evidence').count()) === 0,
    'Esc 退出 X-Ray 聚光灯',
  )
  // 重置按钮与空白点击退出
  await page.locator('.xray__pill[data-tech="MySQL 8"]').click()
  await page.waitForTimeout(350)
  await page.locator('.xray__reset').click()
  await page.waitForTimeout(350)
  assert(
    (await xray.getAttribute('data-active-tech')) === '' &&
      (await page.locator('.bento-card.is-evidence').count()) === 0 &&
      (await xray.locator('.xray__status').innerText()) === '12 项技术 · 点击反查源码证据',
    '“重置聚光灯”清空 X-Ray 并恢复 0 态',
  )
  await page.locator('.xray__pill[data-tech="MySQL 8"]').click()
  await page.waitForTimeout(350)
  await page.locator('.hero h1').click()
  await page.waitForTimeout(350)
  assert(
    (await xray.getAttribute('data-active-tech')) === '' &&
      (await page.locator('.bento-card.is-evidence').count()) === 0,
    '点击空白处退出 X-Ray 聚光灯',
  )

  // BackToTop
  await page.evaluate(() =>
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
  )
  await page.waitForFunction(
    () => document.querySelector('.back-to-top')?.getAttribute('data-progress') === '100',
    { timeout: 3000 },
  )
  assert(await page.locator('.back-to-top').isVisible(), '滚动后 BackToTop 可见')
  assert(
    (await page.locator('.back-to-top').getAttribute('data-progress')) === '100',
    '滚动到底部时返回按钮进度为 100',
  )
  await page.locator('.back-to-top').click()
  await page.waitForFunction(() => window.scrollY < 80, { timeout: 5000 })
  assert(
    (await page.evaluate(() => window.scrollY)) < 80,
    '点击 BackToTop 回到页面顶部',
  )

  // CommandBar
  await page.keyboard.press('Control+K')
  await page.waitForSelector('.cmdbar[role="dialog"]', { timeout: 3000 })
  assert((await page.locator('.cmdbar[role="dialog"]').count()) === 1, 'Ctrl K 打开命令面板')
  const actionIds = await page.locator('.cmdbar__item').evaluateAll((els) =>
    els.map((el) => el.getAttribute('data-cmd-id')),
  )
  assert(actionIds.length >= 40, `命令面板扩展为 40+ 个可执行动作（实际: ${actionIds.length}）`)
  assert(
    ['nav-home', 'proj-adaptive', 'demo-lock', 'demo-sandbox', 'act-lens-backend', 'act-email', 'act-promo'].every(
      (id) => actionIds.includes(id),
    ),
    '命令面板含导航 / 项目 / 演练 / 视角与复制等 40+ 动作',
  )
  const commandGroups = await page.locator('.cmdbar__group-label').allInnerTexts()
  assert(
    ['页面导航', '项目案卷', '现场演练', '技术证据', '快捷操作'].every((name) =>
      commandGroups.includes(name),
    ),
    `命令面板含页面导航 / 项目案卷 / 现场演练 / 技术证据 / 快捷操作五组（实际: ${commandGroups.join(', ')}）`,
  )
  await page.locator('.cmdbar__input').fill('自适应')
  await page.waitForTimeout(350)
  const searchItems = await page.locator('.cmdbar__item').evaluateAll((els) =>
    els.map((el) => el.getAttribute('data-cmd-id')),
  )
  assert(
    searchItems.includes('proj-adaptive') && searchItems.some((id) => id?.startsWith('ev-')),
    `搜索“自适应”同时命中项目与证据直达（实际: ${searchItems.join(', ')}）`,
  )
  await page.locator('.cmdbar__input').fill('SKIP LOCKED')
  await page.waitForTimeout(350)
  const hardSearchItems = await page.locator('.cmdbar__item').evaluateAll((els) =>
    els.map((el) => el.getAttribute('data-cmd-id')),
  )
  assert(
    hardSearchItems.includes('ev-skip-locked'),
    `搜索“SKIP LOCKED”命中证据直达条目（实际: ${hardSearchItems.join(', ')}）`,
  )
  await page.locator('.cmdbar__input').fill('演练')
  await page.waitForTimeout(300)
  await page.locator('.cmdbar__item[data-cmd-id="demo-linucb"]').click()
  await page.waitForTimeout(900)
  assert(
    (await page.evaluate(() => location.search)).includes('demo=linucb'),
    '命令面板演示动作跳转 /?demo=linucb',
  )
  assert(
    await page.locator('[data-panel="linucb"]').isVisible(),
    '命令面板可直接切换到 LinUCB 演练',
  )

  // Footer
  assert(
    (await page.locator('[data-colophon]').innerText()).trim().includes('3 运行时依赖') &&
      (await page.locator('[data-colophon]').innerText()).trim().endsWith('· v7.0'),
    'Footer Colophon 文案准确',
  )
  await page.locator('.footer__kbd-btn').scrollIntoViewIfNeeded()
  await page.locator('.footer__kbd-btn').click()
  await page.waitForSelector('.cmdbar[role="dialog"]', { timeout: 3000 })
  assert((await page.locator('.cmdbar[role="dialog"]').count()) === 1, 'Footer Ctrl K 可打开命令面板')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)

  // 音效开关
  const soundInit = await page.evaluate(() => ({
    ls: localStorage.getItem('site-sound'),
    ds: document.documentElement.dataset.sound,
  }))
  assert(soundInit.ls === null && soundInit.ds === 'off', '音效默认静音（无 localStorage 记录）')
  await page.locator('.sound-toggle').click()
  await page.waitForTimeout(200)
  assert(
    (await page.locator('.sound-toggle').getAttribute('aria-pressed')) === 'true' &&
      (await page.evaluate(() => localStorage.getItem('site-sound'))) === 'on',
    '开启音效后持久化 on 且 aria-pressed=true',
  )
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(400)
  assert(
    (await page.locator('.sound-toggle').getAttribute('aria-pressed')) === 'true',
    '刷新后音效开关保持开启',
  )
  await page.locator('.sound-toggle').click()
  await page.waitForTimeout(200)
  assert(
    (await page.locator('.sound-toggle').getAttribute('aria-pressed')) === 'false' &&
      (await page.evaluate(() => localStorage.getItem('site-sound'))) === 'off',
    '再次点击关闭音效并持久化 off',
  )

  // 共享元素转场：点击 Bento 卡片封面进入详情，View Transitions 被调用并清理临时命名
  await page.evaluate(() => {
    const doc = document
    const orig = typeof doc.startViewTransition === 'function'
      ? doc.startViewTransition.bind(doc)
      : null
    window.__vtCalls = 0
    if (orig) {
      doc.startViewTransition = (cb) => {
        window.__vtCalls += 1
        return orig(cb)
      }
    }
  })
  const vtSupported = await page.evaluate(() => typeof document.startViewTransition === 'function')
  if (vtSupported) {
    await page.locator('.bento-card[data-slug="adaptive-quiz-system"] .bento-card__link').click()
    await page.waitForURL('**/projects/adaptive-quiz-system', { timeout: 6000 })
    await page.waitForTimeout(1600)
    const vtState = await page.evaluate(() => ({
      calls: window.__vtCalls ?? 0,
      vtType: document.documentElement.getAttribute('data-vt-type'),
      leftover: Array.from(
        document.querySelectorAll('[style*="view-transition-name"]'),
      ).length,
    }))
    assert(vtState.calls >= 1, '点击 Bento 卡片触发 View Transition（startViewTransition 被调用）')
    assert(
      vtState.vtType === null && vtState.leftover === 0,
      '转场完成后清理 data-vt-type 与临时 view-transition-name',
    )

    // drill-back：从详情页「返回项目」缩回原卡片，并回到画廊位置
    await page.locator('.detail-rail__back').click()
    await page.waitForFunction(() => location.pathname === '/', { timeout: 6000 })
    await page.waitForTimeout(1700)
    const backState = await page.evaluate(() => {
      const card = document.querySelector('.bento-card[data-slug="adaptive-quiz-system"]')
      const rect = card?.getBoundingClientRect()
      return {
        calls: window.__vtCalls ?? 0,
        path: location.pathname,
        scrollY: Math.round(window.scrollY),
        cardTop: rect ? Math.round(rect.top) : -9999,
        cardBottom: rect ? Math.round(rect.bottom) : -9999,
        viewport: window.innerHeight,
        vtType: document.documentElement.getAttribute('data-vt-type'),
        leftover: Array.from(document.querySelectorAll('[style*="view-transition-name"]')).length,
      }
    })
    assert(backState.calls >= 2, `“返回项目”触发 drill-back View Transition（共 ${backState.calls} 次）`)
    assert(
      backState.path === '/' &&
        backState.scrollY > 300 &&
        backState.cardTop < backState.viewport - 80 &&
        backState.cardBottom > 80,
      `“返回项目”落回原项目卡片附近（scrollY=${backState.scrollY}, cardTop=${backState.cardTop}, vh=${backState.viewport}）`,
    )
    assert(
      backState.vtType === null && backState.leftover === 0,
      'drill-back 完成后清理转场临时属性',
    )
  } else {
    assert(true, '当前浏览器不支持 View Transitions，跳过转场调用断言（降级路径由其他断言覆盖）')
  }

  assert(errors.length === 0, `首页交互无 JS/控制台错误（${errors.slice(0, 2).join(' | ') || '无'}）`)
  await context.close()

  // 首页深色截图
  const darkCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const darkPage = await darkCtx.newPage()
  await darkPage.goto(BASE + '/', { waitUntil: 'networkidle' })
  await darkPage.evaluate(() => localStorage.setItem('site-theme', 'dark'))
  await darkPage.reload({ waitUntil: 'networkidle' })
  await settle(darkPage)
  const darkReveal = await revealState(darkPage)
  assert(
    darkReveal.total > 0 && darkReveal.pending === 0,
    `深色首页画廊卡片滚动后全部揭示（total=${darkReveal.total}, pending=${darkReveal.pending}）`,
  )
  assert(
    (await darkPage.locator('html').getAttribute('data-theme')) === 'dark',
    '深色主题持久化生效',
  )
  await shot(darkPage, 'home-dark-1280.png', { fullPage: true })
  await darkCtx.close()
}

/* ========================================================================== */
/* 5. 项目详情                                                                */
/* ========================================================================== */
async function detailTests(browser) {
  section('5/9 项目详情：左栏目录 / 手风琴 / 数据流 / 灯箱 / 打印')
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  const errors = []
  watchErrors(page, errors)

  // 自适应刷题
  await page.goto(BASE + '/projects/adaptive-quiz-system', { waitUntil: 'networkidle' })
  await page.waitForTimeout(450)
  assert(
    (await page.locator('h1').innerText()).trim() === '自适应刷题系统',
    '自适应项目标题正确',
  )
  assert(
    (await page.locator('.detail__subtitle').innerText()).includes(
      '把 7 维 LinUCB 塞进 InnoDB 单事务消除状态撕裂，再用 72 万次离线仿真揪出覆盖收缩。',
    ),
    '自适应项目副标题匹配 v7 计划文案',
  )
  const cards = await page.locator('.challenge-card').evaluateAll((els) =>
    els.map((el) => ({
      id: el.id,
      open: el.classList.contains('is-open'),
      badge: el.querySelector('.challenge-badge')?.textContent?.trim() || '',
    })),
  )
  assert(cards.length === 3, '自适应项目 3 个难点手风琴')
  assert(cards[0]?.open === true && cards[1]?.open === false && cards[2]?.open === false, '默认仅第 1 个难点展开')
  assert(cards.every((card) => card.badge.length > 0), '每个难点卡含一句话结果徽章')
  const tocLabels = await page.locator('.rail-toc__label').allInnerTexts()
  assert(
    tocLabels.join('|') === '工程概览|核心难点|机制蓝图|面试追问|图版证据|系统分层',
    `左栏目录含 6 个章节（工程概览/核心难点/机制蓝图/面试追问/图版证据/系统分层，实际: ${tocLabels.join('/')}）`,
  )
  assert(
    (await page.locator('.detail__rail').evaluate((el) => getComputedStyle(el).position)) === 'sticky',
    '桌面端左栏 rail 为 sticky 吸附',
  )

  // 手风琴交互
  await page.locator('.challenge-card').nth(1).locator('.challenge-card__toggle').click()
  await page.waitForTimeout(450)
  assert(
    (await page.locator('.challenge-card.is-open').count()) === 2,
    '点击第 2 个难点可独立展开',
  )
  await page.locator('.challenge-card').nth(1).locator('.challenge-card__toggle').click()
  await page.waitForTimeout(350)

  // 全部展开 / 仅看结论
  const railToggle = page.locator('.detail-rail__toggle')
  await railToggle.click()
  await page.waitForTimeout(450)
  assert((await page.locator('.challenge-card.is-open').count()) === 3, '“全部展开”展开所有难点')
  assert((await railToggle.innerText()).includes('仅看结论'), '全部展开后按钮变为“仅看结论”')
  await railToggle.click()
  await page.waitForTimeout(450)
  assert((await page.locator('.challenge-card.is-open').count()) === 0, '“仅看结论”收起所有难点')

  // 灯箱
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(200)
  const hint = page.locator('.cover__trigger').first().locator('.cover__zoom-hint')
  assert((await hint.evaluate((el) => getComputedStyle(el).opacity)) === '0', '桌面端放大角标默认隐藏')
  await page.locator('.cover__trigger').first().hover()
  await page.waitForTimeout(350)
  assert(
    Number(await hint.evaluate((el) => getComputedStyle(el).opacity)) > 0.8,
    '桌面端 hover 封面时放大角标淡入',
  )
  await page.locator('.cover__trigger').first().click()
  await page.waitForSelector('.lightbox[role="dialog"]', { timeout: 3000 })
  assert(
    (await page.locator('.lightbox__counter').innerText()).trim() === '1 / 3',
    '灯箱合并封面 + 2 张补充图，共 3 张，页码 1 / 3',
  )
  assert(
    (await page.locator('.lightbox__fig-num').innerText()).includes('FIG. 01'),
    '灯箱显示 FIG. 01 图注编号',
  )
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(300)
  assert(
    (await page.locator('.lightbox__counter').innerText()).trim() === '2 / 3' &&
      (await page.locator('.lightbox__fig-num').innerText()).includes('FIG. 02'),
    '灯箱方向键 → 切换到 2 / 3 与 FIG. 02',
  )
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(300)
  assert(
    (await page.locator('.lightbox__counter').innerText()).trim() === '1 / 3',
    '灯箱方向键 ← 返回 1 / 3',
  )
  await page.keyboard.press('Escape')
  await page.waitForTimeout(350)
  assert((await page.locator('.lightbox').count()) === 0, 'Escape 关闭灯箱')

  // 架构脉冲数据流
  await page.locator('#architecture').scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
  assert(
    (await page.locator('.arch__demo').innerText()).includes('演示作答事务'),
    '自适应项目架构演示按钮为“演示作答事务”',
  )
  await page.locator('.arch__demo').click()
  await page.waitForTimeout(150)
  const flowStart = await page.locator('.arch__flow-count').innerText()
  assert(flowStart.includes('1/5'), `脉冲链路从步骤 1/5 开始（实际: ${flowStart}）`)
  assert(
    (await page.locator('.arch__node--flow-active').count()) === 1,
    '脉冲演示仅高亮当前节点',
  )
  assert(
    (await page.locator('.arch__flow-caption').innerText()).length > 4,
    '脉冲演示显示实时单行链路解说',
  )
  await page.waitForTimeout(750)
  const flowSecond = await page.locator('.arch__flow-count').innerText()
  assert(flowSecond.includes('2/5'), `脉冲链路自动推进到步骤 2/5（实际: ${flowSecond}）`)
  await page.locator('.arch__flow-btn', { hasText: '下一步' }).click()
  await page.waitForTimeout(200)
  const flowThird = await page.locator('.arch__flow-count').innerText()
  assert(flowThird.includes('3/5'), `“下一步”推进到步骤 3/5（实际: ${flowThird}）`)
  await page.locator('.arch__flow-btn', { hasText: '重播' }).click()
  await page.waitForTimeout(200)
  assert(
    (await page.locator('.arch__flow-count').innerText()).includes('1/5'),
    '“重播”从步骤 1/5 重新开始',
  )
  await page.locator('.arch__flow-btn', { hasText: '停止' }).click()
  await page.waitForTimeout(300)
  assert((await page.locator('.arch__flow-bar').count()) === 0, '“停止”结束链路线索并隐藏解说条')

  // 全页截图（先重播一次，让数据流可见）
  await page.locator('.arch__demo').click()
  await page.waitForTimeout(180)
  await page.evaluate(() => window.scrollTo(0, 0))
  await shot(page, 'project-adaptive-desktop-1280.png', { fullPage: true })
  await page.locator('.arch__flow-btn', { hasText: '停止' }).click().catch(() => {})
  await page.waitForTimeout(200)

  // 打印：先收起全部，打印时应自动展开
  await page.locator('.detail-rail__toggle').click() // 从 0 → 全部展开
  await page.waitForTimeout(450)
  await page.locator('.detail-rail__toggle').click() // 从 全部 → 0
  await page.waitForTimeout(450)
  assert((await page.locator('.challenge-card.is-open').count()) === 0, '打印前可将全部难点折叠')
  await page.emulateMedia({ media: 'print' })
  await page.waitForTimeout(500)
  const printState = await page.evaluate(() => ({
    bodies: Array.from(document.querySelectorAll('.challenge-card__body')).map(
      (el) => el.getBoundingClientRect().height,
    ),
    rail: getComputedStyle(document.querySelector('.detail__rail')).display,
    progress: getComputedStyle(document.querySelector('.read-progress')).display,
  }))
  assert(
    printState.bodies.length === 3 && printState.bodies.every((height) => height > 24),
    `打印时 3 个难点正文全部展开（高度: ${printState.bodies.map((n) => Math.round(n)).join('/')}）`,
  )
  assert(printState.rail === 'none', '打印时左侧 rail 隐藏')
  assert(printState.progress === 'none', '打印时顶部阅读进度条隐藏')
  await page.pdf({ path: path.join(SHOT_DIR, 'project-print.pdf'), format: 'A4', printBackground: true })
  await page.emulateMedia({ media: 'screen' })
  await page.waitForTimeout(200)

  // 其他 3 篇项目：副标题 / 难点数 / 演示按钮 / 初始步骤
  const others = [
    {
      slug: 'jiangnan-travel',
      title: '江南出行智慧服务平台',
      subtitle: '把网约车并发死锁、三端会话串号、班线超卖和 3s 大模型超时，关进同一套可控边界里',
      cards: 3,
      demo: '演示抢单链路',
      steps: '1/5',
    },
    {
      slug: 'love-letter',
      title: '两地 Love 微信小程序',
      subtitle: '20 页、26 个云函数的全栈小程序：收口四层调用，用同一套护栏管住 9 个 AI 接口',
      cards: 2,
      demo: '演示 AI 防护',
      steps: '1/5',
    },
    {
      slug: 'interactive-quiz-system',
      title: '通用离线刷题系统',
      subtitle: '一份离线 Web 核心驱动双端薄宿主，在解压、解析、渲染、存储四层挡住六类不可信导入',
      cards: 3,
      demo: '演示安全导入',
      steps: '1/4',
    },
  ]
  for (const project of others) {
    await page.goto(`${BASE}/projects/${project.slug}`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(450)
    assert(
      (await page.locator('h1').innerText()).trim() === project.title,
      `${project.slug} 标题正确`,
    )
    assert(
      (await page.locator('.detail__subtitle').innerText()).includes(project.subtitle),
      `${project.slug} 副标题匹配 v7 计划文案`,
    )
    assert(
      (await page.locator('.challenge-card').count()) === project.cards,
      `${project.slug} 难点卡数量 ${project.cards}`,
    )
    assert(
      (await page.locator('.arch__demo').innerText()).includes(project.demo),
      `${project.slug} 架构演示按钮为“${project.demo}”`,
    )
    await page.locator('#architecture').scrollIntoViewIfNeeded()
    await page.locator('.arch__demo').click()
    await page.waitForTimeout(180)
    assert(
      (await page.locator('.arch__flow-count').innerText()).includes(project.steps),
      `${project.slug} 脉冲链路从步骤 ${project.steps} 开始`,
    )
    await page.locator('.arch__flow-btn', { hasText: '停止' }).click()
    await page.waitForTimeout(150)

    if (project.slug === 'jiangnan-travel') {
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.waitForTimeout(250)
      assert((await page.locator('.filmstrip__item').count()) === 3, '江南项目胶片带含封面 + 2 张图')
      await shot(page, 'project-jiangnan-desktop-1280.png', { fullPage: true })
    }
  }

  assert(errors.length === 0, `项目详情无 JS/控制台错误（${errors.slice(0, 2).join(' | ') || '无'}）`)
  await context.close()
}

/* ========================================================================== */
/* 6. 简历                                                                    */
/* ========================================================================== */
async function resumeTests(browser) {
  section('6/9 简历：Recruiter Lens / 打印还原（深色主题）')
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  const errors = []
  watchErrors(page, errors)

  await page.goto(BASE + '/resume', { waitUntil: 'networkidle' })
  await page.waitForTimeout(450)
  assert((await page.locator('.resume').getAttribute('data-lens')) === 'full', '简历默认完整视图')
  assert(
    (await page.locator('.resume .sliding-pill__item').allInnerTexts()).join('|') ===
      '全览|Java 后端|全栈 · AI',
    'Recruiter Lens 三态文案正确',
  )
  assert((await page.locator('.lens-mark').count()) === 0, '完整视图无高亮词组')
  assert((await page.locator('.lens-faded').count()) === 0, '完整视图无淡化内容')

  await page.locator('.resume .sliding-pill__item[data-value="backend"]').click()
  await page.waitForTimeout(550)
  assert((await page.locator('.resume').getAttribute('data-lens')) === 'backend', '切换到 Java 后端聚焦')
  assert((await page.locator('.lens-mark').count()) > 0, 'Java 后端聚焦高亮关键词')
  assert((await page.locator('.lens-faded').count()) > 0, 'Java 后端聚焦淡化非重点经历')
  const loveOpacity = await page
    .locator('.item[data-project="love-letter"]')
    .evaluate((el) => getComputedStyle(el).opacity)
  assert(loveOpacity === '0.42', `小程序经历在 Java 后端视角下淡化为 0.42（实际: ${loveOpacity}）`)
  assert(
    (await page.locator('.resume__lens-hint').innerText()).includes('并发锁序'),
    'Java 后端视角提示说明高亮重点',
  )
  await settle(page)
  await shot(page, 'resume-lens-backend-1280.png', { fullPage: true })

  await page.locator('.resume .sliding-pill__item[data-value="ai"]').click()
  await page.waitForTimeout(500)
  assert((await page.locator('.resume').getAttribute('data-lens')) === 'ai', '切换到全栈 · AI 聚焦')
  assert((await page.locator('.lens-mark').count()) > 0, '全栈 · AI 聚焦高亮关键词')
  assert(
    (await page.locator('.resume__lens-hint').innerText()).includes('DeepSeek'),
    '全栈 · AI 视角提示说明 DeepSeek / Skill 重点',
  )

  await page.goto(BASE + '/resume?lens=backend', { waitUntil: 'networkidle' })
  await page.waitForTimeout(450)
  assert((await page.locator('.resume').getAttribute('data-lens')) === 'backend', '?lens=backend 可直接进入后端视角')

  // 深色主题 + 打印
  await page.evaluate(() => localStorage.setItem('site-theme', 'dark'))
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(500)
  assert(
    (await page.locator('html').getAttribute('data-theme')) === 'dark',
    '简历页深色主题生效',
  )
  assert((await page.locator('.resume').getAttribute('data-lens')) === 'backend', '深色刷新后 lens 仍为 backend')
  await page.emulateMedia({ media: 'print' })
  await page.waitForTimeout(600)
  const printInfo = await page.evaluate(() => {
    const sheet = document.querySelector('.sheet')
    const faded = document.querySelector('.lens-faded')
    const love = document.querySelector('.item[data-project="love-letter"]')
    const mark = document.querySelector('.lens-mark')
    const toolbar = document.querySelector('.resume__toolbar')
    const bg = getComputedStyle(sheet).backgroundColor
    const fg = getComputedStyle(sheet).color
    const rgb = (str) => (str.match(/\d+/g) || []).slice(0, 3).map(Number)
    const lum = (c) => {
      const v = c.map((n) => {
        const s = n / 255
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
      })
      return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]
    }
    const [l1, l2] = [lum(rgb(bg)), lum(rgb(fg))].sort((a, b) => b - a)
    return {
      bg,
      fg,
      contrast: Math.round(((l1 + 0.05) / (l2 + 0.05)) * 10) / 10,
      fadedOpacity: faded ? getComputedStyle(faded).opacity : 'missing',
      loveOpacity: love ? getComputedStyle(love).opacity : 'missing',
      markBg: mark ? getComputedStyle(mark).backgroundColor : 'missing',
      markColor: mark ? getComputedStyle(mark).color : 'missing',
      toolbarDisplay: toolbar ? getComputedStyle(toolbar).display : 'missing',
      bodyColor: getComputedStyle(document.body).color,
    }
  })
  assert(printInfo.bg === 'rgb(255, 255, 255)', `深色打印纸面强制为白色（实际: ${printInfo.bg}）`)
  assert(printInfo.fg === 'rgb(17, 17, 17)', `深色打印正文强制为 #111（实际: ${printInfo.fg}）`)
  assert(printInfo.contrast >= 7, `打印正文对比度 ≥ 7:1（实际: ${printInfo.contrast}:1）`)
  assert(printInfo.fadedOpacity === '1', `打印时淡化内容恢复 opacity:1（实际: ${printInfo.fadedOpacity}）`)
  assert(printInfo.loveOpacity === '1', `打印时小程序经历恢复 opacity:1（实际: ${printInfo.loveOpacity}）`)
  assert(printInfo.markBg === 'rgba(0, 0, 0, 0)', `打印时荧光笔背景清除（实际: ${printInfo.markBg}）`)
  assert(printInfo.markColor === 'rgb(17, 17, 17)', `打印时高亮文字强制黑色（实际: ${printInfo.markColor}）`)
  assert(printInfo.toolbarDisplay === 'none', '打印时简历工具栏隐藏')
  await shot(page, 'resume-dark-print.png', { fullPage: true })
  await page.pdf({ path: path.join(SHOT_DIR, 'resume-dark-print.pdf'), format: 'A4', printBackground: true })
  assert(
    existsSync(path.join(SHOT_DIR, 'resume-dark-print.pdf')) &&
      statSync(path.join(SHOT_DIR, 'resume-dark-print.pdf')).size > 20000,
    '深色主题 A4 打印 PDF 已生成且体积正常',
  )
  await page.emulateMedia({ media: 'screen' })

  assert(errors.length === 0, `简历页无 JS/控制台错误（${errors.slice(0, 2).join(' | ') || '无'}）`)
  await context.close()
}

/* ========================================================================== */
/* 7. 开源页与关于页                                                          */
/* ========================================================================== */
async function aiAndAboutTests(browser) {
  section('7/9 开源页 8 模式状态机 / 治理矩阵 / 关于页 git-log')
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } })
  const page = await context.newPage()
  const errors = []
  watchErrors(page, errors)

  await page.goto(BASE + '/ai-engineering', { waitUntil: 'networkidle' })
  await page.waitForTimeout(450)
  const modes = ['PLAN', 'RESEARCH', 'DRAFT', 'REVIEW', 'REVISE', 'FORMAT', 'AUDIT', 'FREEZE']
  const nodeModes = await page.locator('.workflow__node').evaluateAll((els) =>
    els.map((el) => el.getAttribute('data-mode')),
  )
  assert(JSON.stringify(nodeModes) === JSON.stringify(modes), '8 模式节点顺序 PLAN → … → FREEZE')
  assert(
    (await page.locator('#workflow-detail').getAttribute('data-mode')) === 'PLAN',
    '默认激活 PLAN 模式',
  )
  for (const mode of modes) {
    await page.locator(`.workflow__node[data-mode="${mode}"]`).click()
    await page.waitForTimeout(200)
    assert(
      (await page.locator('#workflow-detail').getAttribute('data-mode')) === mode,
      `点击 ${mode} 节点后详情切换为 ${mode}`,
    )
    const detailText = await page.locator('#workflow-detail').innerText()
    assert(
      detailText.includes('核心职责') &&
        detailText.includes('允许动作') &&
        detailText.includes('硬性禁区') &&
        detailText.includes('验收产物'),
      `${mode} 模式展示职责/允许/禁区/产物四段`,
    )
  }
  await page.locator('.workflow__node[data-mode="REVIEW"]').click()
  await page.waitForTimeout(250)
  assert(
    (await page.locator('#workflow-detail').innerText()).includes('严禁改稿'),
    'REVIEW 硬性禁区包含“严禁改稿”',
  )
  await page.locator('.workflow__node[data-mode="FORMAT"]').click()
  await page.waitForTimeout(250)
  assert(
    (await page.locator('#workflow-detail').innerText()).includes('严禁动技术结论'),
    'FORMAT 硬性禁区包含“严禁动技术结论”',
  )
  await page.locator('.workflow__node[data-mode="REVIEW"]').click()
  await page.waitForTimeout(200)
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(250)
  assert(
    (await page.locator('#workflow-detail').getAttribute('data-mode')) === 'REVISE',
    '状态机支持键盘 ←/→ 在模式间移动',
  )

  // 治理矩阵
  const rows = await page.locator('.gov-table tbody tr').evaluateAll((els) =>
    els.map((el) => ({
      row: el.getAttribute('data-row'),
      cells: el.querySelectorAll('td').length,
      text: el.innerText.replace(/\s+/g, ' '),
    })),
  )
  assert(rows.length === 4, 'AI 治理矩阵共 4 行')
  assert(
    rows.map((r) => r.row).join('|') === 'boundary|privacy|fallback|auth',
    '治理矩阵行顺序为边界/隐私/降级/鉴权',
  )
  assert(rows.every((r) => r.cells === 2), '治理矩阵每行对比 2 个项目')
  assert(
    ['调用边界', '隐私脱敏', '超时降级', '鉴权审核'].every((label) =>
      rows.some((r) => r.text.includes(label)),
    ),
    '治理矩阵包含 4 个维度标题',
  )
  assert((await page.locator('.gov__principles li').count()) === 3, '治理矩阵下方 3 条原则')
  assert(
    (await page.locator('.gov-table thead').innerText()).includes('江南出行') &&
      (await page.locator('.gov-table thead').innerText()).includes('两地 Love'),
    '治理矩阵双列分别对应江南出行与两地 Love',
  )

  // 截图：状态机 + 矩阵
  await page.locator('#workflow').scrollIntoViewIfNeeded()
  await page.waitForTimeout(350)
  await shot(page, 'ai-statemachine-1280.png')

  // 关于页
  await page.goto(BASE + '/about', { waitUntil: 'networkidle' })
  await page.waitForTimeout(450)
  const timeline = await page.locator('.timeline__item').evaluateAll((els) =>
    els.map((el) => ({
      commit: el.getAttribute('data-commit'),
      hash: el.querySelector('.timeline__hash')?.textContent?.trim() || '',
      date: el.querySelector('.timeline__date')?.textContent?.trim() || '',
      expanded: el.querySelector('.timeline__node')?.getAttribute('aria-expanded'),
    })),
  )
  assert(timeline.length === 4, '关于页 git-log 时间轴含 4 个节点')
  assert(
    timeline.map((t) => t.date).join('|') === '2026.12|2026.09|2026.07|2026.05',
    '时间轴按 2026.12 → 2026.09 → 2026.07 → 2026.05 倒序',
  )
  assert(
    timeline.every((t) => /^commit [0-9a-f]{6}$/.test(t.hash)),
    '每个节点显示 6 位 commit hash',
  )
  assert(timeline[0]?.expanded === 'true' && timeline[1]?.expanded === 'false', '默认展开最新节点')
  const firstPanel = await page.locator('.timeline__panel.is-open').innerText()
  assert(
    firstPanel.includes('瓶颈') && firstPanel.includes('关键跃迁'),
    '展开节点显示真实瓶颈与关键跃迁',
  )
  await page.locator('.timeline__node').nth(1).click()
  await page.waitForTimeout(450)
  assert(
    (await page.locator('.timeline__panel.is-open').count()) === 1 &&
      (await page.locator('.timeline__node').nth(1).getAttribute('aria-expanded')) === 'true',
    '点击第 2 个节点切换展开项',
  )
  await page.locator('.timeline__node').nth(0).focus()
  await page.keyboard.press('ArrowDown')
  await page.waitForTimeout(150)
  assert(
    await page.locator('.timeline__node').nth(1).evaluate((el) => document.activeElement === el),
    '时间轴支持 ↑/↓ 键盘移动焦点',
  )
  const values = await page.locator('.value-card').allInnerTexts()
  assert(
    values.length === 3 &&
      values.join('|').includes('边界先于功能') &&
      values.join('|').includes('能算的别丢给模型') &&
      values.join('|').includes('证据先于形容词'),
    '3 条工程信条文案完整',
  )
  assert((await page.locator('#contact').count()) === 1, '关于页存在联系收尾卡')
  assert((await page.locator('.contact__copy').count()) === 1, '关于页存在邮箱复制按钮')

  await page.locator('.timeline__node').nth(0).click()
  await page.waitForTimeout(350)
  await page.evaluate(() => {
    const el = document.querySelector('.timeline')
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 96)
  })
  await page.waitForTimeout(450)
  await shot(page, 'about-gitlog-1280.png')

  assert(errors.length === 0, `开源/关于页无 JS/控制台错误（${errors.slice(0, 2).join(' | ') || '无'}）`)
  await context.close()
}

/* ========================================================================== */
/* 8. 404、外壳、主题、无障碍与响应式                                          */
/* ========================================================================== */
async function notFoundTests(browser) {
  section('8/9 404 诊断终端 / 路径推荐 / 外壳 / 主题')
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  const errors = []
  watchErrors(page, errors)

  await page.goto(BASE + '/this-route-does-not-exist', { waitUntil: 'networkidle' })
  await page.waitForTimeout(400)
  assert(
    (await page.locator('.nf__screen').innerText()).includes(
      '$ curl -i https://lai-portfolio-xi.vercel.app/this-route-does-not-exist',
    ),
    '404 终端卡读取真实路径',
  )
  assert(
    (await page.locator('.nf__screen').innerText()).includes('x-suggestion: matching routes found below'),
    '404 终端卡包含 x-suggestion 响应头',
  )
  assert((await page.locator('.nf__suggest-item').count()) === 3, '无关键词时推荐 3 个默认入口')
  assert(
    (await page.locator('.nf__actions').innerText()).includes('返回实证台') &&
      (await page.locator('.nf__actions').innerText()).includes('全局检索 (Ctrl K)'),
    '404 主按钮文案为“返回实证台 / 全局检索 (Ctrl K)”',
  )

  await page.locator('.nf__search').click()
  await page.waitForSelector('.cmdbar[role="dialog"]', { timeout: 3000 })
  assert((await page.locator('.cmdbar[role="dialog"]').count()) === 1, '404 页可一键唤起搜索面板')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)

  // 未知项目 slug：保留 URL 并命中 java/bus 规则
  await page.goto(BASE + '/projects/java-deadlock', { waitUntil: 'networkidle' })
  await page.waitForTimeout(650)
  assert(
    (await page.evaluate(() => location.pathname)) === '/projects/java-deadlock',
    '未知项目 slug 进入 404 时保留原始路径',
  )
  assert(
    (await page.locator('.nf__screen').innerText()).includes('/projects/java-deadlock'),
    '未知项目 404 终端卡显示真实路径',
  )
  const javaSuggestions = await page.locator('.nf__suggest-item').evaluateAll((els) =>
    els.map((el) => el.getAttribute('data-suggestion')),
  )
  assert(
    JSON.stringify(javaSuggestions) === JSON.stringify(['jiangnan', 'resume-backend']),
    `java 关键词命中江南出行 + 后端简历（实际: ${javaSuggestions.join(', ')}）`,
  )
  assert(
    (await page.locator('.nf__suggest-note').innerText()).includes('java'),
    '404 显示命中的关键词规则',
  )
  await shot(page, 'notfound-404-1280.png')

  const cases = [
    ['/something-ai-agent', ['ai-engineering', 'jiangnan']],
    ['/old/cv-2027', ['resume', 'about']],
    ['/love-letter-demo', ['love', 'ai-engineering']],
  ]
  for (const [pathname, expected] of cases) {
    await page.goto(BASE + pathname, { waitUntil: 'networkidle' })
    await page.waitForTimeout(400)
    const got = await page.locator('.nf__suggest-item').evaluateAll((els) =>
      els.map((el) => el.getAttribute('data-suggestion')),
    )
    assert(
      JSON.stringify(got) === JSON.stringify(expected) &&
        (await page.locator('.nf__screen').innerText()).includes(pathname),
      `${pathname} 按关键词推荐 ${expected.join(' + ')} 且终端路径正确`,
    )
  }

  // 外壳：导航指示器 / 主题 / 回顶
  await page.goto(BASE + '/about', { waitUntil: 'networkidle' })
  await page.waitForTimeout(450)
  assert(
    (await page.locator('.nav__link--active').innerText()).trim() === '关于',
    '关于页导航高亮“关于”',
  )
  assert(
    (await page.locator('.nav__indicator.is-visible').count()) === 1,
    '当前路由导航显示共享滑动指示线',
  )
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
  assert(
    (await page.locator('.nav__link--active').count()) === 0 &&
      (await page.locator('.nav__indicator.is-visible').count()) === 0,
    '首页不显示导航激活态与指示线',
  )

  // 主题循环
  const themeInit = await page.evaluate(() => ({
    ls: localStorage.getItem('site-theme'),
    dt: document.documentElement.dataset.theme,
  }))
  assert(themeInit.ls === null && themeInit.dt === 'light', '默认主题为 light 且无持久化记录')
  await page.locator('.theme-toggle').click()
  await page.waitForTimeout(400)
  assert(
    (await page.locator('html').getAttribute('data-theme')) === 'dark' &&
      (await page.evaluate(() => localStorage.getItem('site-theme'))) === 'dark',
    '主题切换 light → dark 并持久化',
  )
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(350)
  assert((await page.locator('html').getAttribute('data-theme')) === 'dark', '刷新后深色主题保持')
  await page.locator('.theme-toggle').click()
  await page.waitForTimeout(350)
  assert(
    (await page.evaluate(() => localStorage.getItem('site-theme'))) === 'system',
    '主题切换 dark → system 并持久化',
  )
  await page.locator('.theme-toggle').click()
  await page.waitForTimeout(350)
  assert(
    (await page.evaluate(() => localStorage.getItem('site-theme'))) === 'light' &&
      (await page.locator('html').getAttribute('data-theme')) === 'light',
    '主题切换 system → light 回到浅色',
  )

  // Footer ↑ 返回顶部
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(500)
  await page.locator('.footer__action[title="回到首屏"]').click()
  await page.waitForTimeout(1500)
  assert((await page.evaluate(() => window.scrollY)) < 80, 'Footer“↑ 返回顶部”可回到顶部')

  assert(errors.length === 0, `404/外壳无 JS/控制台错误（${errors.slice(0, 2).join(' | ') || '无'}）`)
  await context.close()
}

/* ========================================================================== */
/* 9. 响应式 / reduced-motion / 触屏                                          */
/* ========================================================================== */
async function responsiveTests(browser) {
  section('9/9 375 移动端 / 768 平板 / reduced-motion / 触屏角标')

  // 375：单行导航、演练台不溢出、命令栏可用、截图
  const mobile = await browser.newContext({
    viewport: { width: 375, height: 900 },
    hasTouch: true,
    isMobile: true,
  })
  const mPage = await mobile.newPage()
  const mErrors = []
  watchErrors(mPage, mErrors)
  await mPage.goto(BASE + '/', { waitUntil: 'networkidle' })
  await mPage.waitForTimeout(600)
  const navInfo = await mPage.evaluate(() => {
    const nav = document.querySelector('.nav')
    const links = Array.from(document.querySelectorAll('.nav__link'))
    const sound = document.querySelector('.sound-toggle')
    const rect = nav?.getBoundingClientRect()
    return {
      height: rect?.height || 0,
      linksVisible: links.every((el) => el.getBoundingClientRect().width > 0),
      soundVisible: Boolean(sound && sound.getBoundingClientRect().width > 0),
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      scrollWidth: document.documentElement.scrollWidth,
    }
  })
  assert(navInfo.height > 0 && navInfo.height <= 80, `375 导航保持单行高度 ≤ 80px（实际: ${Math.round(navInfo.height)}px）`)
  assert(navInfo.linksVisible, '375 主导航链接全部可见（未被隐藏成汉堡）')
  assert(navInfo.soundVisible, '375 音效开关可见')
  assert(!navInfo.overflow, `375 首页无横向溢出（${navInfo.scrollWidth}/375）`)
  assert(await mPage.locator('.nav__search').isVisible(), '375 搜索按钮可见')
  await mPage.locator('.nav__search').click()
  await mPage.waitForSelector('.cmdbar[role="dialog"]', { timeout: 3000 })
  assert((await mPage.locator('.cmdbar[role="dialog"]').count()) === 1, '375 触屏可打开命令面板')
  await mPage.keyboard.press('Escape')
  await mPage.waitForTimeout(300)
  await settle(mPage)
  const mobileReveal = await revealState(mPage)
  assert(
    mobileReveal.total > 0 && mobileReveal.pending === 0,
    `375 首页画廊卡片滚动后全部揭示（total=${mobileReveal.total}, pending=${mobileReveal.pending}）`,
  )
  await shot(mPage, 'home-mobile-375.png', { fullPage: true })
  assert(mErrors.length === 0, `375 首页无 JS/控制台错误（${mErrors.slice(0, 2).join(' | ') || '无'}）`)
  await mobile.close()

  // 768：主要页面无溢出 + 截图
  const tablet = await browser.newContext({ viewport: { width: 768, height: 1024 } })
  const tPage = await tablet.newPage()
  await tPage.goto(BASE + '/', { waitUntil: 'networkidle' })
  await settle(tPage)
  const tabletReveal = await revealState(tPage)
  assert(
    tabletReveal.total > 0 && tabletReveal.pending === 0,
    `768 首页画廊卡片滚动后全部揭示（total=${tabletReveal.total}, pending=${tabletReveal.pending}）`,
  )
  assert(
    (await tPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)),
    '768 首页无横向溢出',
  )
  await shot(tPage, 'home-768.png', { fullPage: true })
  for (const route of ['/projects/jiangnan-travel', '/resume', '/ai-engineering', '/about']) {
    await tPage.goto(BASE + route, { waitUntil: 'networkidle' })
    await tPage.waitForTimeout(350)
    assert(
      (await tPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)),
      `768 ${route} 无横向溢出`,
    )
  }
  await tablet.close()

  // reduced-motion
  const reduced = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    reducedMotion: 'reduce',
  })
  const rPage = await reduced.newPage()
  const rErrors = []
  watchErrors(rPage, rErrors)
  await rPage.goto(BASE + '/', { waitUntil: 'networkidle' })
  await rPage.waitForTimeout(600)
  const reduceInfo = await rPage.evaluate(() => {
    const reveals = Array.from(document.querySelectorAll('[data-reveal]'))
    const nums = Array.from(document.querySelectorAll('.bento-stat__num')).map((el) => ({
      text: el.textContent?.trim() || '',
      opacity: getComputedStyle(el).opacity,
    }))
    return {
      revealCount: reveals.length,
      hiddenReveals: reveals.filter((el) => Number(getComputedStyle(el).opacity) < 0.99).length,
      nums,
    }
  })
  assert(reduceInfo.revealCount > 0, 'reduced-motion 页面存在 data-reveal 元素')
  assert(reduceInfo.hiddenReveals === 0, 'reduced-motion 下所有入场元素直接以 opacity:1 呈现')
  const numTexts = reduceInfo.nums.map((n) => n.text).join('|')
  assert(
    numTexts.includes('72') && numTexts.includes('20') && numTexts.includes('26') && numTexts.includes('5,909'),
    `reduced-motion 下数字直接到终态（实际: ${numTexts}）`,
  )
  assert(
    reduceInfo.nums.every((n) => n.opacity === '1'),
    'reduced-motion 下数字元素可见',
  )
  await rPage.locator('#workbench').scrollIntoViewIfNeeded()
  await rPage.locator('[data-strategy="unordered"]').click()
  await rPage.locator('[data-demo-run]').click()
  await rPage.waitForTimeout(2500)
  assert(
    (await rPage.locator('[data-demo-result="deadlock"]').count()) === 1,
    'reduced-motion 下微演练台仍可完成死锁演示',
  )
  assert(rErrors.length === 0, `reduced-motion 无 JS 错误（${rErrors.slice(0, 2).join(' | ') || '无'}）`)
  await reduced.close()

  // 触屏封面角标常显
  const touch = await browser.newContext({
    viewport: { width: 375, height: 900 },
    hasTouch: true,
    isMobile: true,
  })
  const touchPage = await touch.newPage()
  await touchPage.goto(BASE + '/projects/adaptive-quiz-system', { waitUntil: 'networkidle' })
  await touchPage.waitForTimeout(500)
  const touchHintOpacity = await touchPage
    .locator('.cover__zoom-hint')
    .first()
    .evaluate((el) => Number(getComputedStyle(el).opacity))
  assert(touchHintOpacity >= 0.5, `触屏设备放大角标柔和常显（opacity: ${touchHintOpacity}）`)
  assert(
    (await touchPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)),
    '375 项目详情无横向溢出',
  )
  await touch.close()
}

/* ========================================================================== */
/* 报告与主流程                                                               */
/* ========================================================================== */
async function screenshotChecks(browser) {
  section('截图矩阵校验（10 张必需截图）')
  for (const name of REQUIRED_SCREENSHOTS) {
    const file = path.join(SHOT_DIR, name)
    let info = '缺失'
    let ok = false
    if (existsSync(file)) {
      const size = statSync(file).size
      info = `${size}B`
      ok = size > 8000
    }
    assert(ok, `必需截图 ${name} 存在且非空（实际: ${info}）`)
  }

  // 像素级空白带检测：防止“页面已渲染但整段 v-reveal 未揭示、全页截图出现数屏纯底色”的假绿。
  const analyzer = await browser.newPage()
  try {
    for (const name of [...REQUIRED_SCREENSHOTS, 'home-768.png']) {
      const file = path.join(SHOT_DIR, name)
      if (!existsSync(file)) continue
      const base64 = readFileSync(file).toString('base64')
      const band = await analyzer.evaluate(async (b64) => {
        const img = new Image()
        img.src = `data:image/png;base64,${b64}`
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
        // 求出现次数最多的颜色作为页面底色（导航/页脚/正文均有大块自身颜色，底色仍占绝对多数）
        const counts = new Map()
        for (let y = 0; y < h; y += 6) {
          for (let x = 0; x < w; x += rowStep * 2) {
            const i = (y * w + x) * 4
            const key = `${data[i]},${data[i + 1]},${data[i + 2]}`
            counts.set(key, (counts.get(key) || 0) + 1)
          }
        }
        let bgKey = '0,0,0'
        let bgCount = -1
        for (const [key, count] of counts) {
          if (count > bgCount) {
            bgCount = count
            bgKey = key
          }
        }
        const bg = bgKey.split(',').map(Number)
        let run = 0
        let maxRun = 0
        let maxStart = 0
        let start = 0
        for (let y = 0; y < h; y++) {
          const row = y * w * 4
          let flat = true
          for (let x = rowStep; x < w - rowStep; x += rowStep) {
            const i = row + x * 4
            if (
              Math.abs(data[i] - bg[0]) > 2 ||
              Math.abs(data[i + 1] - bg[1]) > 2 ||
              Math.abs(data[i + 2] - bg[2]) > 2
            ) {
              flat = false
              break
            }
          }
          if (flat) {
            if (run === 0) start = y
            run++
          } else {
            if (run > maxRun) {
              maxRun = run
              maxStart = start
            }
            run = 0
          }
        }
        if (run > maxRun) {
          maxRun = run
          maxStart = start
        }
        return { w, h, maxRun, maxStart, bg }
      }, base64)
      assert(
        band.maxRun < 300,
        `${name} 无 ≥300px 连续页面底色空白带（实际最长 ${band.maxRun}px @y=${band.maxStart}，${band.w}×${band.h}，底色 rgb(${band.bg.join(',')})）`,
      )
    }
  } finally {
    await analyzer.close()
  }
  completedSections.add('screenshots')
}

function verdictOf() {
  if (failed > 0) return 'FAIL'
  if (blockedCount > 0) return 'BLOCKED'
  if (notRunCount > 0) return 'INCOMPLETE'
  return 'PASS'
}

function writeReport({ buildState, durationMs, error }) {
  const now = new Date()
  const stamp = now.toLocaleString('zh-CN', { timeZone: 'Asia/Singapore', hour12: false })
  const verdict = verdictOf()
  const buildLabel = SKIP_BUILD
    ? '--skip-build（复用 dist；未重新构建）'
    : buildState === 'PASS'
      ? 'npm run build 通过'
      : buildState === 'BLOCKED'
        ? 'BLOCKED（构建子进程被沙箱拒绝）'
        : buildState === 'FAIL'
          ? 'FAIL（npm run build 失败）'
          : buildState
  const lines = [
    '# Portfolio v7.0 发布门禁报告',
    '',
    `- 生成时间：${stamp}（Asia/Singapore）`,
    `- 判定：**${verdict}**`,
    `- 计数：**${passed} PASS / ${failed} FAIL / ${blockedCount} BLOCKED / ${notRunCount} NOT_RUN**`,
    `- 构建：${buildLabel}`,
    `- 耗时：${(durationMs / 1000).toFixed(1)}s`,
    `- 预览地址：${BASE}`,
    `- 截图目录：\`test-results/v7/\``,
    '',
    '## 可复现命令',
    '',
    '```bash',
    `cd "${ROOT}"`,
    '# 1) 类型检查 / 生产构建（需 danger-full-access：esbuild 会派生子进程；被拒记 BLOCKED）',
    'npm run typecheck',
    'npm run build',
    '# 2) 完整门禁（构建 + preview 4173 + Playwright；4173 上已有 preview 时自动复用）',
    'node release-gate-v7.mjs',
    '# 3) 仅浏览器断言（复用当前 dist，不重新构建）',
    'node release-gate-v7.mjs --skip-build',
    '# 4) 手动起 preview（供 --skip-build 或排查用）',
    'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    '```',
    '',
    '## 覆盖范围',
    '',
    '- 静态：3 个运行时依赖、版本 7.0.0、新增交互组件与 composable、4 篇新版副标题、8 模式/4 行治理/4 节点时间轴、禁用 AI 模板色与玻璃拟态扫描。',
    '- 构建：`npm run typecheck`（`vue-tsc --noEmit`）+ `npm run build`（`vue-tsc --noEmit && vite build`）。',
    '- 路由矩阵：9 路由 × 375/768/1280；HTTP、h1、meta、title、横向溢出、main 唯一、空 href、禁词（考研/408）、AI 模板口号、JS 错误。',
    '- 首页：Hero 主标题/导语轮换与直达、微演练台 3 场景（死锁→统一锁序、LinUCB 7.1%/8.9%/≈10.0%/+1.1 pp、AI 3.0s 熔断 MODEL→FALLBACK）、Bento 筛选、X-Ray 12 技术聚光灯与证据微标、CommandBar 15 动作/搜索精确 1 命中/演示直达、BackToTop 100% 进度、音效默认静音与持久化、邮箱复制。',
    '- 项目详情：左栏 sticky rail/3 节目录、手风琴默认首项/独立展开/全部展开/仅看结论、灯箱 3 图 `←/→` 与 `FIG. 0X`、4 项目架构脉冲链路（5/5/5/4 步）、打印自动展开。',
    '- 简历：Recruiter Lens 三视角、`?lens=backend`、深色主题打印白底黑字（对比度、淡化恢复、荧光笔清除、工具栏隐藏、PDF）。',
    '- 开源/关于：8 模式顺序与四段内容、REVIEW/FORMAT 禁区、键盘切换、治理矩阵 4 行×2 列、git-log 4 节点/展开/键盘/3 信条/联系卡。',
    '- 404：真实路径终端、关键词推荐（java/ai/cv 等）、未知项目 slug 保留路径、搜索面板。',
    '- 响应式与无障碍：375 单行导航/无溢出/命令栏、768 无溢出、reduced-motion 终态与演练可用、触屏角标常显。',
    '',
    '## 截图矩阵',
    '',
    ...screenshots.map((name) => `- \`${name}\``),
    '',
    '## 状态明细',
    '',
    `- PASS：${passed} 条断言通过（逐条执行结果见控制台输出）。`,
    `- FAIL：${failed} 条（失败断言原文见下，含实际值/选择器诊断）。`,
    `- BLOCKED：${blockedCount} 条（环境/权限限制，未能验证）。`,
    `- NOT_RUN：${notRunCount} 条（因前置阶段未完成而未执行）。`,
    '',
    '### FAIL',
    '',
    ...(failures.length ? failures.map((item) => `- ${item}`) : ['- 无']),
    '',
    '### BLOCKED',
    '',
    ...(blockedItems.length ? blockedItems.map((item) => `- ${item}`) : ['- 无']),
    '',
    '### NOT_RUN',
    '',
    ...(notRunItems.length ? notRunItems.map((item) => `- ${item}`) : ['- 无']),
    '',
    '## 备注',
    '',
    '- 截图中的 `workbench-deadlock-1280.png` / `workbench-fallback-1280.png` 为交互态实证；`resume-dark-print.png` 为深色主题模拟打印媒体截图。',
    '- `project-print.pdf` 与 `resume-dark-print.pdf` 为 A4 打印产物；必需截图清单另含 10 张关键图（见上方截图矩阵）。',
    error ? `- 运行异常：${error}` : '- 运行期间无未捕获异常。',
    '',
  ]
  writeFileSync(REPORT_PATH, lines.join('\n'), 'utf8')
}

async function main() {
  const startedAt = Date.now()
  mkdirSync(SHOT_DIR, { recursive: true })
  let browser = null
  let buildState = 'NOT_RUN'
  let fatal = null

  const runSection = async (id, fn) => {
    await fn()
    completedSections.add(id)
  }

  try {
    if (shouldRun('static')) staticChecks()
    buildState = shouldRun('build') ? buildCheck() : 'SKIPPED'

    if (buildState === 'FAIL' || buildState === 'BLOCKED') {
      fatal = `${buildState}: 构建未通过/被拒，浏览器阶段未运行（避免使用可能过期的 dist）`
      markBrowserNotRun(fatal)
    } else {
      let serverOk = false
      try {
        serverOk = await ensureServer()
      } catch (error) {
        serverError = String(error?.message || error)
      }
      if (!serverOk) {
        const detail = `预览服务未能启动：${BASE}${serverError ? `（${serverError}）` : ''}`
        if (isEnvBlocked(serverError)) {
          blocked('预览服务（127.0.0.1:4173）启动', serverError)
          fatal = `BLOCKED: ${detail}`
        } else {
          assert(false, detail)
          fatal = `FAIL: ${detail}`
        }
        markBrowserNotRun(fatal)
      } else {
        try {
          browser = await chromium.launch()
        } catch (error) {
          const msg = String(error?.message || error)
          if (isEnvBlocked(msg)) {
            blocked('Playwright Chromium 启动', oneLine(msg).slice(0, 200))
            fatal = `BLOCKED: Chromium 启动失败（${oneLine(msg).slice(0, 160)}）`
          } else {
            assert(false, `Playwright Chromium 启动失败：${oneLine(msg).slice(0, 300)}`)
            fatal = 'FAIL: Chromium 启动失败'
          }
          markBrowserNotRun(fatal)
        }
        if (browser) {
          if (shouldRun('route')) await runSection('route', () => routeMatrix(browser))
          if (shouldRun('home')) await runSection('home', () => homeTests(browser))
          if (shouldRun('detail')) await runSection('detail', () => detailTests(browser))
          if (shouldRun('resume')) await runSection('resume', () => resumeTests(browser))
          if (shouldRun('ai-about')) await runSection('ai-about', () => aiAndAboutTests(browser))
          if (shouldRun('notfound')) await runSection('notfound', () => notFoundTests(browser))
          if (shouldRun('responsive')) await runSection('responsive', () => responsiveTests(browser))
          if (shouldRun('screenshots')) await screenshotChecks(browser)
        }
      }
    }
  } catch (error) {
    fatal = error?.stack || String(error)
    if (isEnvBlocked(error?.message || error?.stack)) {
      blocked('门禁执行（环境受限）', oneLine(error?.message || error).slice(0, 200))
    } else {
      assert(false, `门禁执行异常：${String(error?.message || error).slice(0, 300)}`)
    }
    markBrowserNotRun('门禁执行异常，后续浏览器阶段未完成')
    console.error(error)
  } finally {
    try {
      if (browser) await browser.close()
    } catch {
      // ignore
    }
    if (server && startedServer) {
      try {
        if (process.platform === 'win32' && server.pid) {
          execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' })
        } else {
          server.kill()
        }
      } catch {
        // ignore
      }
    }
    writeReport({ buildState, durationMs: Date.now() - startedAt, error: fatal })
  }

  const verdict = verdictOf()
  console.log(
    `\n[gate-v7] 判定: ${verdict} — ${passed} PASS / ${failed} FAIL / ${blockedCount} BLOCKED / ${notRunCount} NOT_RUN`,
  )
  console.log(`[gate-v7] 报告: ${path.relative(ROOT, REPORT_PATH)}`)
  if (failed > 0) {
    console.error('[gate-v7] 失败项:\n' + failures.map((f) => `  - ${f}`).join('\n'))
  }
  if (blockedItems.length) {
    console.error('[gate-v7] 阻塞项:\n' + blockedItems.map((f) => `  - ${f}`).join('\n'))
  }
  if (notRunItems.length) {
    console.error('[gate-v7] 未运行项:\n' + notRunItems.map((f) => `  - ${f}`).join('\n'))
  }
  if (verdict !== 'PASS') {
    process.exit(1)
  }
if (passed < 818) {
  console.error(`[gate-v7] passed=${passed} 低于 Footer 声明的 818+ 门禁，请补充断言或修正文案`)
    process.exit(1)
  }
console.log('[gate-v7] 全绿：818+ 门禁通过')
  process.exit(0)
}

main()
