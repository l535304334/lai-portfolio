import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const SITE_ORIGIN = 'https://lai-portfolio-xi.vercel.app'
const DEFAULT_TITLE = '赖睿轩 · 可验证的 Java 后端与全栈工程台'
const DEFAULT_DESC =
  '赖睿轩，南昌大学软件工程本科（2027 届春招），专注并发一致性、事务设计与系统工程落地。'

function setMetaTag(attrName: 'name' | 'property', attrValue: string, content: string) {
  let tag = document.querySelector(`meta[${attrName}="${attrValue}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attrName, attrValue)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

function setCanonicalLink(href: string) {
  let link = document.querySelector('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/pages/Home.vue'),
    meta: {
      description: DEFAULT_DESC,
    },
  },
  {
    path: '/projects/:slug',
    name: 'project',
    component: () => import('@/pages/ProjectDetail.vue'),
    meta: {
      title: '项目案例',
      description: '深度工程案卷：问题约束、分层架构、技术取舍、验证指标、诚实复盘与已知边界。',
    },
  },
  {
    path: '/ai-engineering',
    name: 'ai-engineering',
    component: () => import('@/pages/AiEngineering.vue'),
    meta: {
      title: 'AI 与开源',
      description: '开源 Agent Skills 与业务系统内可控 AI 落地：最小数据面、确定性校验、超时自动降级与可复现评估。',
    },
  },
  {
    path: '/resume',
    name: 'resume',
    component: () => import('@/pages/Resume.vue'),
    meta: {
      title: '简历',
      description: '赖睿轩 · 2027 届春招在线简历 · Java 后端 / 全栈 / AI 应用落地，支持一键打印导出 PDF。',
    },
  },
  {
    path: '/about',
    name: 'about',
    component: () => import('@/pages/About.vue'),
    meta: {
      title: '关于我',
      description: '赖睿轩的工程价值观、技术跃迁与工作方式 —— 证据先于主张，诚实标注边界。',
    },
  },
  // 旧版路由平滑重定向（兼容外链与历史书签）
  { path: '/ai-practice', redirect: '/ai-engineering' },
  { path: '/skills', redirect: '/#stack' },
  { path: '/interview', redirect: '/#projects' },
  { path: '/projects/exam-system', redirect: '/projects/interactive-quiz-system' },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/pages/NotFound.vue'),
    meta: {
      title: '页面未找到',
      description: '访问的页面不存在，可返回首页浏览精选工程项目与简历。',
    },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    // drill-back 期间由 useViewTransition 在快照前把原卡片滚回视口，
    // 这里跳过路由默认滚动，避免把刚定位好的卡片又拉回页面顶部。
    if (
      typeof document !== 'undefined' &&
      document.documentElement.dataset.vtType === 'drill-back'
    ) {
      return false
    }
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  },
})

router.afterEach((to) => {
  const title = to.meta.title as string | undefined
  const pageTitle = title ? `${title} — 赖睿轩` : DEFAULT_TITLE
  document.title = pageTitle

  const description = (to.meta.description as string | undefined) ?? DEFAULT_DESC
  const canonicalUrl = `${SITE_ORIGIN}${to.path === '/' ? '/' : to.path}`

  setMetaTag('name', 'description', description)
  setCanonicalLink(canonicalUrl)
  setMetaTag('property', 'og:title', pageTitle)
  setMetaTag('property', 'og:description', description)
  setMetaTag('property', 'og:url', canonicalUrl)
  setMetaTag('name', 'twitter:title', pageTitle)
  setMetaTag('name', 'twitter:description', description)
})

export default router
