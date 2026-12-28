import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const SITE_ORIGIN = 'https://lai-portfolio-xi.vercel.app'
const DEFAULT_TITLE = '赖睿轩 · 2027 春招 · Java 后端 / 全栈 / AI'
const DEFAULT_DESC =
  '赖睿轩（南昌大学 2027 届）。并发锁序、单事务一致性、3s AI 熔断与离线沙箱——30 秒速览，源码可验。'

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
      description: '工程案卷：10 秒裁决、核心难点、源码蓝图、分层架构、面试追问与已知边界。',
    },
  },
  {
    path: '/ai-engineering',
    name: 'ai-engineering',
    component: () => import('@/pages/AiEngineering.vue'),
    meta: {
      title: 'AI 护栏与开源',
      description: '开源 Agent Skills 与可控 AI 落地：8 模式状态机、越界注入联动、治理矩阵与可复现评估。',
    },
  },
  {
    path: '/resume',
    name: 'resume',
    component: () => import('@/pages/Resume.vue'),
    meta: {
      title: '在线简历',
      description: '赖睿轩 · 2027 春招在线简历 · Java 后端 / 全栈 / AI，支持 30s 骨架与 A4 打印导出 PDF。',
    },
  },
  {
    path: '/about',
    name: 'about',
    component: () => import('@/pages/About.vue'),
    meta: {
      title: '演进与联系',
      description: '赖睿轩的工程演进与原则：Git Diff 时间轴、真实取舍与联系方式。证据先于主张。',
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
      description: '页面不存在。返回首页看四个真实交付，或按 ⌘/Ctrl K 检索机制词。',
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
