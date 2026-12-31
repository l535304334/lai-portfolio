import { createRouter, createWebHistory, type RouteLocationNormalizedLoaded } from 'vue-router'
import { getProject, retiredSlugs, siteName, siteOrigin } from '@/data/projects'
import Home from '@/pages/Home.vue'
import ProjectDetail from '@/pages/ProjectDetail.vue'
import About from '@/pages/About.vue'
import Resume from '@/pages/Resume.vue'
import NotFound from '@/pages/NotFound.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {path:'/',name:'home',component:Home},
    {path:'/projects/exam-system', redirect:'/projects/interactive-quiz-system'},
    {path:'/projects/:slug',name:'project',component:ProjectDetail},
    {path:'/about',name:'about',component:About},
    {path:'/resume',name:'resume',component:Resume},
    {path:'/ai-engineering',redirect:'/projects/academic-report-workflow-skill'},
    {path:'/ai-practice',redirect:'/projects/academic-report-workflow-skill'},
    {path:'/skills',redirect:{path:'/about',hash:'#capabilities'}},
    {path:'/interview',redirect:{path:'/',hash:'#projects'}},
    {path:'/:pathMatch(.*)*',name:'not-found',component:NotFound},
  ],
  scrollBehavior(to, _from, saved) {
    if(saved) return saved
    if(to.hash === '#projects' || to.hash === '#capabilities') return {el:to.hash, top:16}
    return {top:0}
  },
})
// Existing public book­marks from the retired workbench and technology strip.
router.beforeEach(to=>{
  if(to.path==='/'&&to.hash==='#stack') return {path:'/about',hash:'#capabilities',replace:true}
  if(to.path==='/'&&to.hash==='#workbench') return {path:'/',hash:'#projects',replace:true}
  if(to.path==='/about'&&to.hash==='#contact') return {path:'/about',replace:true}
})
function meta(name: string, value: string, property = false) {
  const attr = property?'property':'name'
  let item=document.head.querySelector<HTMLMetaElement>('meta['+attr+'="'+name+'"]')
  if(!item){item=document.createElement('meta');item.setAttribute(attr,name);document.head.append(item)}
  item.content=value
}
function setCanonical(url: string|null) {
  let link=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if(!url){link?.remove();return}
  if(!link){link=document.createElement('link');link.rel='canonical';document.head.append(link)}
  link.href=url
}
function titleAndDescription(route: RouteLocationNormalizedLoaded) {
  const project=route.name==='project'?getProject(String(route.params.slug??'')):undefined
  if(project) return {title:project.title,description:project.strap,good:true}
  if(route.name==='project') return {title:retiredSlugs.has(String(route.params.slug))?'案卷已退役':'未找到项目',description:'返回当前精选的可核验公开作品。',good:false}
  if(route.name==='home') return {title:'精选工程作品',description:'软件工程作品集：系统实现、质量验证、AI 应用工作流与数字化运营。每个项目给出公开版本、证据与适用边界。',good:true}
  if(route.name==='about') return {title:'能力与方法',description:'以实际工程证据说明三个职业方向与工作方法。',good:true}
  if(route.name==='resume') return {title:'公开能力简表',description:'可打印的、基于公开工程证据的能力概览。',good:true}
  return {title:'页面未找到',description:'返回作品集首页查看当前有效入口。',good:false}
}
router.afterEach(to=>{
  const info=titleAndDescription(to)
  const title=siteName+'｜'+info.title
  document.title=title
  meta('description',info.description)
  meta('robots',info.good?'index, follow':'noindex, follow')
  const canonical=info.good?siteOrigin+to.path:null
  setCanonical(canonical)
  meta('og:title',title,true);meta('og:description',info.description,true);meta('og:url',canonical??siteOrigin,true)
  meta('twitter:title',title);meta('twitter:description',info.description)
})
export default router
