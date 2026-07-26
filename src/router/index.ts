import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/pages/Home.vue'),
    meta: {
      description:
        '赖睿轩的软件工程实践记录。三个完整项目：Spring Boot 分布式调度、微信小程序 AI 工程化、Vanilla JS 刷题系统。从需求分析到系统设计的工程实践。',
    },
  },
  {
    path: '/projects/:slug',
    name: 'project',
    component: () => import('@/pages/ProjectDetail.vue'),
    meta: {
      title: '项目详情',
      description:
        '项目案卷：背景、架构、技术决策、压测验证与复盘 —— 完整的工程思维链条。',
    },
  },
  {
    path: '/skills',
    name: 'skills',
    component: () => import('@/pages/Skills.vue'),
    meta: {
      title: '能力矩阵',
      description: '技术栈分层与学习路线，每项能力都标注项目证据。',
    },
  },
  {
    path: '/interview',
    name: 'interview',
    component: () => import('@/pages/Interview.vue'),
    meta: {
      title: '面试准备',
      description: '基于三个真实项目预演的 19 道面试问答：考察点、回答思路与关键词。',
    },
  },
  {
    path: '/ai-practice',
    name: 'ai-practice',
    component: () => import('@/pages/AiPractice.vue'),
    meta: {
      title: 'AI 实践',
      description: 'AI 辅助开发的工作流、人机分工边界与关键案例 —— 工具用得多，责任在人。',
    },
  },
  {
    path: '/resume',
    name: 'resume',
    component: () => import('@/pages/Resume.vue'),
    meta: {
      title: '简历',
      description: '赖睿轩 · 软件工程学生 · 后端开发 · 分布式系统方向，支持打印为 PDF。',
    },
  },
  {
    path: '/about',
    name: 'about',
    component: () => import('@/pages/About.vue'),
    meta: {
      title: '关于我',
      description: '工程价值观、成长故事与学习工作方式 —— 代码之外的赖睿轩。',
    },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/pages/NotFound.vue'),
    meta: { title: '页面未找到' },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  },
})

router.afterEach((to) => {
  const title = to.meta.title as string | undefined
  document.title = title ? `${title} | 赖睿轩 · 软件工程学生` : '赖睿轩 | 软件工程学生 · 技术成长档案'

  // v4 SEO：每路由独立 meta description（缺省路由沿用当前值）
  const description = to.meta.description as string | undefined
  if (description) {
    let tag = document.querySelector('meta[name="description"]')
    if (!tag) {
      tag = document.createElement('meta')
      tag.setAttribute('name', 'description')
      document.head.appendChild(tag)
    }
    tag.setAttribute('content', description)
  }
})

export default router
