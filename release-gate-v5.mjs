/**
 * release-gate-v5.mjs — Portfolio v5.1（极简单列真人风格）发布门禁
 */
import { execSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const BASE = 'http://127.0.0.1:4173'
const SHOT_DIR = path.resolve(ROOT, 'test-results/v51')

let passed = 0
let failed = 0
const failures = []
let server = null

function assert(cond, label) {
  if (cond) passed++
  else {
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
  console.log(`\n[gate-v5.1] 结果: ${passed} passed, ${failed} failed`)
  if (failed > 0) {
    console.error('[gate-v5.1] 失败项:\n' + failures.map((f) => `  - ${f}`).join('\n'))
    process.exit(1)
  }
  process.exit(0)
}

console.log('[gate-v5.1] 1/4 静态资产与构建检查')
assert(existsSync(path.resolve(ROOT, 'public/og-image.png')), 'public/og-image.png 存在')

try {
  execSync('npm run build', { cwd: ROOT, stdio: 'pipe' })
  assert(true, 'npm run build 通过')
} catch (e) {
  const out = e.stdout?.toString() || ''
  const err = e.stderr?.toString() || ''
  assert(false, `npm run build 失败:\n${(out + err).slice(0, 600)}`)
  report()
}

console.log('[gate-v5.1] 2/4 启动 preview 服务')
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

console.log('[gate-v5.1] 3/4 双视口路由、内容与去模板化断言')
mkdirSync(SHOT_DIR, { recursive: true })
const browser = await chromium.launch()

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

try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    const errors = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('pageerror', (err) => errors.push(String(err)))

    for (const route of ROUTES) {
      const res = await page.goto(BASE + route, { waitUntil: 'networkidle' })
      assert(Boolean(res && res.ok()), `[${width}] ${route} HTTP 200`)

      const info = await page.evaluate(() => {
        const h1 = document.querySelector('h1')
        const metaDesc = document.querySelector('meta[name="description"]')
        const text = document.body.innerText || ''
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1
        const mainCount = document.querySelectorAll('main').length
        const emptyHrefCount = Array.from(document.querySelectorAll('a')).filter(
          (a) => a.getAttribute('href') === '',
        ).length
        const internalJargon = ['wholeDocumentEqual', 'NOT_TESTED', 'NOT_RUN', 'TV-03'].filter((k) =>
          text.includes(k),
        )
        const thumbImgs = Array.from(document.querySelectorAll('.project-card__thumb img')).map((img) => ({
          complete: img.complete,
          naturalWidth: img.naturalWidth,
        }))
        return {
          hasH1: Boolean(h1 && h1.textContent?.trim()),
          hasDesc: Boolean(metaDesc && metaDesc.getAttribute('content')?.trim()),
          overflow,
          mainCount,
          emptyHrefCount,
          internalJargon,
          hasCompany: text.includes('江西省江南出行运输服务有限公司'),
          hasInternDate: text.includes('2026.07 – 2026.08'),
          thumbImgs,
          hasKaoyan: text.includes('考研') || text.includes('408'),
          hasAiCliche:
            text.includes('30 秒看懂') ||
            text.includes('Open to Work') ||
            text.includes('// FEATURED') ||
            Boolean(document.querySelector('.status-pill')),
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }
      })

      assert(info.hasH1, `[${width}] ${route} 存在 h1`)
      assert(info.hasDesc, `[${width}] ${route} 存在 meta description`)
      assert(!info.overflow, `[${width}] ${route} 无横向溢出 (${info.scrollWidth}/${info.innerWidth})`)
      assert(info.mainCount === 1, `[${width}] ${route} 仅含 1 个 main 标签（实际: ${info.mainCount}）`)
      assert(info.emptyHrefCount === 0, `[${width}] ${route} 无空 href 链接（实际: ${info.emptyHrefCount}）`)
      assert(
        info.internalJargon.length === 0,
        `[${width}] ${route} 无内部验收黑话（发现: ${info.internalJargon.join(', ') || '无'}）`,
      )
      assert(!info.hasKaoyan, `[${width}] ${route} 不含“考研”/“408”字样`)
      assert(!info.hasAiCliche, `[${width}] ${route} 无 AI 模板元素/口号残留`)

      if (route === '/') {
        assert(info.hasCompany, `[${width}] 首页包含实习公司全称`)
        assert(info.hasInternDate, `[${width}] 首页包含真实实习时间 2026.07 – 2026.08`)
      }

      if (route === '/this-route-does-not-exist') {
        const hasSurfaceCard = (await page.locator('.surface-card').count()) >= 1
        assert(hasSurfaceCard, `[${width}] 404 页面存在 .surface-card`)
      }

      if (width === 375 && route === '/') {
        const searchBtn = page.locator('.nav__search')
        const isSearchVisible = await searchBtn.isVisible()
        assert(isSearchVisible, '[375] 移动端 .nav__search 按钮可见')
        if (isSearchVisible) {
          await searchBtn.click()
          await page.waitForSelector('[role="dialog"]', { timeout: 3000 })
          assert((await page.locator('[role="dialog"]').count()) === 1, '[375] 触屏点击 .nav__search 可打开命令栏')
          await page.keyboard.press('Escape')
          await page.waitForTimeout(150)
          assert((await page.locator('[role="dialog"]').count()) === 0, '[375] 移动端命令栏 Escape 正常关闭')
        }
      }

      if (width === 1280 && route === '/') {
        await page.waitForTimeout(250)
        // 触发懒加载图片滚动入视口后再校验
        await page.evaluate(async () => {
          const imgs = Array.from(document.querySelectorAll('.project-card__thumb img'))
          for (const img of imgs) {
            img.scrollIntoView({ behavior: 'instant', block: 'center' })
          }
          window.scrollTo(0, 0)
        })
        await page.waitForTimeout(200)
        await page.evaluate(() => Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => {}))))
        const thumbStatus = await page.evaluate(() => {
          const imgs = Array.from(document.querySelectorAll('.project-card__thumb img'))
          const ldrImg = imgs.find((img) => (img.currentSrc || img.src || '').includes('ldr-app-home'))
          return {
            count: imgs.length,
            loaded: imgs.filter((img) => img.complete && img.naturalWidth > 0).length,
            ldrLoaded: Boolean(
              ldrImg && ldrImg.complete && ldrImg.naturalWidth > 0 && ldrImg.currentSrc.includes('.webp'),
            ),
            ldrSrc: ldrImg?.currentSrc || '',
          }
        })
        assert(
          thumbStatus.count === 4 && thumbStatus.loaded === 4,
          `[1280] 首页 4 张项目缩略图全部加载成功（${thumbStatus.loaded}/${thumbStatus.count}）`,
        )
        assert(
          thumbStatus.ldrLoaded,
          `[1280] 首页 ldr-app-home WebP 正常加载（src: ${thumbStatus.ldrSrc || '未找到'}）`,
        )
        await page.screenshot({ path: path.resolve(SHOT_DIR, 'home-light-1280.png'), fullPage: true })
      }
      if (width === 375 && route === '/') {
        await page.waitForTimeout(450)
        await page.evaluate(() => Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => {}))))
        await page.screenshot({ path: path.resolve(SHOT_DIR, 'home-light-375.png'), fullPage: true })
      }
      if (width === 1280 && route === '/projects/adaptive-quiz-system') {
        await page.waitForTimeout(250)
        await page.evaluate(() => Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => {}))))
        await page.screenshot({ path: path.resolve(SHOT_DIR, 'project-adaptive-1280.png'), fullPage: true })
      }
      if (width === 1280 && route === '/resume') {
        await page.waitForTimeout(250)
        await page.screenshot({ path: path.resolve(SHOT_DIR, 'resume-1280.png'), fullPage: true })
      }
      if (width === 1280 && route === '/ai-engineering') {
        await page.waitForTimeout(250)
        await page.screenshot({ path: path.resolve(SHOT_DIR, 'ai-engineering-1280.png'), fullPage: true })
      }
    }

    assert(errors.length === 0, `[${width}] 零 console/page 错误（实际: ${errors.join(' | ') || '无'}）`)
    await page.close()
  }

  // 768px 平板视口无横向溢出
  const tabletPage = await browser.newPage({ viewport: { width: 768, height: 1024 } })
  for (const route of ['/', '/projects/adaptive-quiz-system', '/resume']) {
    const res = await tabletPage.goto(BASE + route, { waitUntil: 'networkidle' })
    assert(Boolean(res && res.ok()), `[768] ${route} HTTP 200`)
    const overflowInfo = await tabletPage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }))
    assert(
      overflowInfo.scrollWidth <= overflowInfo.innerWidth + 1,
      `[768] ${route} 无横向溢出 (${overflowInfo.scrollWidth}/${overflowInfo.innerWidth})`,
    )
  }
  await tabletPage.close()

  console.log('[gate-v5.1] 4/4 重定向、默认浅色切换深色、命令栏、打印与 OG meta 检查')
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })

  await page.goto(BASE + '/projects/exam-system', { waitUntil: 'networkidle' })
  assert(page.url().includes('/projects/interactive-quiz-system'), '旧路由 /projects/exam-system 重定向')
  await page.goto(BASE + '/ai-practice', { waitUntil: 'networkidle' })
  assert(page.url().includes('/ai-engineering'), '旧路由 /ai-practice 重定向')

  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  const initialTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'))
  assert(initialTheme === 'light', `默认主题为 light（实际: ${initialTheme}）`)

  const headAndLightInfo = await page.evaluate(() => {
    const preloadFont = document.querySelector('link[rel="preload"][href*="geist-sans-500.woff2"]')
    const themeColor = document.querySelector('meta[name="theme-color"]')?.getAttribute('content') || ''
    const colorScheme = getComputedStyle(document.documentElement).colorScheme
    return {
      hasGeist500Preload: Boolean(preloadFont && preloadFont.getAttribute('as') === 'font'),
      themeColor,
      colorScheme,
    }
  })
  assert(headAndLightInfo.hasGeist500Preload, '首页 DOM 含 geist-sans-500.woff2 font preload')
  assert(
    headAndLightInfo.themeColor.toLowerCase() === '#f3efe8',
    `浅色模式 meta[name="theme-color"] 为 #f3efe8（实际: ${headAndLightInfo.themeColor}）`,
  )
  assert(
    headAndLightInfo.colorScheme === 'light',
    `浅色模式 documentElement 计算 color-scheme 为 light（实际: ${headAndLightInfo.colorScheme}）`,
  )

  const ogImg = await page.evaluate(() =>
    document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '',
  )
  assert(ogImg.endsWith('/og-image.png'), `og:image 指向 /og-image.png`)

  // light -> dark
  await page.click('.theme-toggle')
  await page.waitForTimeout(250)
  const darkInfo = await page.evaluate(() => ({
    theme: document.documentElement.getAttribute('data-theme'),
    themeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') || '',
    colorScheme: getComputedStyle(document.documentElement).colorScheme,
  }))
  assert(darkInfo.theme === 'dark', `点击后切换至 dark（实际: ${darkInfo.theme}）`)
  assert(
    darkInfo.themeColor.toLowerCase() === '#131311',
    `深色模式 meta[name="theme-color"] 为 #131311（实际: ${darkInfo.themeColor}）`,
  )
  assert(
    darkInfo.colorScheme === 'dark',
    `深色模式 documentElement 计算 color-scheme 为 dark（实际: ${darkInfo.colorScheme}）`,
  )
  await page.screenshot({ path: path.resolve(SHOT_DIR, 'home-dark-1280.png'), fullPage: true })

  // 深色模式下模拟 print 媒体核验 /resume 标题计算颜色为深色与字阶层级
  await page.goto(BASE + '/resume', { waitUntil: 'networkidle' })
  const resumeDarkTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'))
  assert(resumeDarkTheme === 'dark', `/resume 保持 dark 主题准备打印检测（实际: ${resumeDarkTheme}）`)
  await page.emulateMedia({ colorScheme: 'light', media: 'print' })
  await page.waitForTimeout(150)
  const printInfo = await page.evaluate(() => {
    const el = document.querySelector('.sheet__name') || document.querySelector('h1')
    const color = el ? getComputedStyle(el).color : ''
    const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
    let luminance = 1
    if (match) {
      const [r, g, b] = [Number(match[1]), Number(match[2]), Number(match[3])]
      luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
    }
    const stackEl = document.querySelector('.item__stack')
    const bulletEl = document.querySelector('.bullets li')
    const stackSize = stackEl ? parseFloat(getComputedStyle(stackEl).fontSize) : 0
    const bulletSize = bulletEl ? parseFloat(getComputedStyle(bulletEl).fontSize) : 0
    return { color, luminance, stackSize, bulletSize }
  })
  assert(
    printInfo.luminance < 0.25,
    `深色模式打印 /resume 标题为深色（color: ${printInfo.color}, lum: ${printInfo.luminance.toFixed(3)}）`,
  )
  assert(
    printInfo.stackSize > 0 && printInfo.bulletSize > 0 && printInfo.stackSize < printInfo.bulletSize,
    `/resume 打印模式 .item__stack 字号严格小于 .bullets li（${printInfo.stackSize}px < ${printInfo.bulletSize}px）`,
  )
  await page.emulateMedia({ colorScheme: 'light', media: 'screen' })

  // 返回首页做筛选栏与复制状态解耦校验
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await page.locator('.btn--email-banner').scrollIntoViewIfNeeded()
  await page.click('.btn--email-banner')
  await page.waitForTimeout(150)
  const copyDecoupled = await page.evaluate(() => {
    const heroBtn = document.querySelector('.btn--email-hero')
    const bannerBtn = document.querySelector('.btn--email-banner')
    const heroVisible = heroBtn?.querySelector('.copy-label-stack__item:not(.is-hidden)')?.textContent?.trim() || ''
    const bannerVisible = bannerBtn?.querySelector('.copy-label-stack__item:not(.is-hidden)')?.textContent?.trim() || ''
    const heroCopiedHidden =
      heroBtn?.querySelector('.copy-label-stack__item:nth-child(2)')?.classList.contains('is-hidden') ?? false
    return { heroVisible, bannerVisible, heroCopiedHidden }
  })
  assert(
    copyDecoupled.bannerVisible === '已复制邮箱',
    `点击底部联系横幅复制按钮后自身文案变为「已复制邮箱」（实际: ${copyDecoupled.bannerVisible}）`,
  )
  assert(
    copyDecoupled.heroVisible !== '已复制邮箱' && copyDecoupled.heroCopiedHidden,
    `底部横幅复制后顶部 Hero 邮箱按钮文案保持不变（实际: ${copyDecoupled.heroVisible}）`,
  )
  await page.evaluate(() => window.scrollTo(0, 0))
  const backendTab = page.locator('.filter-tab:has-text("Java 后端")')
  const allTab = page.locator('.filter-tab:has-text("全部")')
  await backendTab.click()
  await page.waitForTimeout(120)
  const backendActive = await backendTab.evaluate(
    (el) => el.classList.contains('filter-tab--active') && el.getAttribute('aria-pressed') === 'true',
  )
  const backendCount = await page.locator('.project-card').count()
  assert(backendActive, '筛选 "Java 后端" 后具备 .filter-tab--active 且 aria-pressed="true"')
  assert(backendCount === 2, `筛选 "Java 后端" 显示 2 个项目（实际: ${backendCount}）`)
  await allTab.click()
  await page.waitForTimeout(120)
  const allActive = await allTab.evaluate(
    (el) => el.classList.contains('filter-tab--active') && el.getAttribute('aria-pressed') === 'true',
  )
  const allCount = await page.locator('.project-card').count()
  assert(allActive, '切回 "全部" 后具备 .filter-tab--active 且 aria-pressed="true"')
  assert(allCount === 4, `切回 "全部" 恢复 4 个项目（实际: ${allCount}）`)

  // 项目详情页指标卡、出版物图注、SEO Meta、阅读进度条、架构图例筛选与灯箱放大检查
  await page.goto(BASE + '/projects/adaptive-quiz-system', { waitUntil: 'networkidle' })
  const adaptiveMetaAndCaption = await page.evaluate(() => {
    const text = document.body.innerText || ''
    const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || ''
    const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content') || ''
    return {
      hasFig01: text.includes('FIG. 01'),
      hasGenericCaption: text.includes('· 界面或实验图'),
      canonical,
      ogTitle,
    }
  })
  assert(adaptiveMetaAndCaption.hasFig01, '/projects/adaptive-quiz-system 渲染 FIG. 01')
  assert(!adaptiveMetaAndCaption.hasGenericCaption, '/projects/adaptive-quiz-system 不含通用兜底文案「· 界面或实验图」')
  assert(
    adaptiveMetaAndCaption.canonical.includes('/projects/adaptive-quiz-system'),
    `canonical 更新包含 /projects/adaptive-quiz-system（实际: ${adaptiveMetaAndCaption.canonical}）`,
  )
  assert(
    adaptiveMetaAndCaption.ogTitle.includes('自适应刷题系统'),
    `og:title 更新包含「自适应刷题系统」（实际: ${adaptiveMetaAndCaption.ogTitle}）`,
  )
  const metricCount = await page.locator('.metric-card').count()
  const noteCount = await page.locator('.arch__note').count()
  assert(metricCount === 3, `详情页渲染 3 个指标卡（实际: ${metricCount}）`)
  assert(noteCount >= 2, `详情页渲染架构要点卡（实际: ${noteCount}）`)
  assert((await page.locator('.read-progress').count()) === 1, '详情页存在 .read-progress 阅读进度条')

  const legendChip = page.locator('.arch__filter .arch__chip').nth(1)
  await legendChip.click()
  await page.waitForTimeout(150)
  const dimmedCount = await page.locator('.arch__node--dim').count()
  assert(dimmedCount > 0, `点击架构图例分类后存在被淡化节点（实际: ${dimmedCount}）`)
  await page.locator('.arch__filter .arch__chip:has-text("全部")').click()
  await page.waitForTimeout(150)
  const dimmedAfterReset = await page.locator('.arch__node--dim').count()
  assert(dimmedAfterReset === 0, `再点 "全部" 恢复所有节点（剩余淡化: ${dimmedAfterReset}）`)

  await page.click('.cover__trigger >> nth=0')
  await page.waitForSelector('.lightbox', { timeout: 3000 })
  assert((await page.locator('.lightbox').count()) === 1, '点击封面图打开灯箱大图预览')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(120)
  assert((await page.locator('.lightbox').count()) === 0, '灯箱 Escape 正常关闭')

  // /projects/love-letter WebP 加载检查
  await page.goto(BASE + '/projects/love-letter', { waitUntil: 'networkidle' })
  await page.evaluate(() => Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => {}))))
  const loveWebp = await page.evaluate(() => {
    const ldrImg = Array.from(document.images).find((img) =>
      (img.currentSrc || img.src || '').includes('ldr-app-home'),
    )
    return {
      found: Boolean(ldrImg),
      ok: Boolean(ldrImg && ldrImg.complete && ldrImg.naturalWidth > 0 && ldrImg.currentSrc.includes('.webp')),
      src: ldrImg?.currentSrc || '',
      naturalWidth: ldrImg?.naturalWidth || 0,
      hasFig01: (document.body.innerText || '').includes('FIG. 01'),
    }
  })
  assert(
    loveWebp.ok,
    `/projects/love-letter ldr-app-home WebP 正常加载（found=${loveWebp.found}, w=${loveWebp.naturalWidth}, src=${loveWebp.src}）`,
  )
  assert(loveWebp.hasFig01, '/projects/love-letter 渲染 FIG. 01')

  // Ctrl+K 命令栏：分组标题、切换主题命令、精准搜索
  await page.keyboard.press('Control+k')
  await page.waitForSelector('[role="dialog"]', { timeout: 3000 })
  const groupCount = await page.locator('.cmdbar__group-label').count()
  assert(groupCount >= 3, `命令栏存在分组标题（实际: ${groupCount}）`)
  const hasThemeCmd = (await page.locator('.cmdbar__item:has-text("切换")').count()) >= 1
  assert(hasThemeCmd, '命令栏存在包含 "切换" 的主题切换命令')
  await page.fill('.cmdbar__input', '自适应')
  const matchCount = await page.locator('.cmdbar__item').count()
  assert(matchCount === 1, `命令栏搜索 "自适应" 命中 1 项（实际: ${matchCount}）`)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  assert((await page.locator('[role="dialog"]').count()) === 0, '命令栏 Escape 正常关闭')

  await page.close()
} finally {
  await browser.close()
}

report()
