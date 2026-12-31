<script setup lang="ts">
import {nextTick,watch} from 'vue'
import {RouterLink,RouterView,useRoute} from 'vue-router'
import {githubProfile} from '@/data/projects'
const route=useRoute()
watch(()=>route.path,async(_to,from)=>{
  if(!from) return
  await nextTick()
  if(route.hash==='#projects'||route.hash==='#capabilities') {
    document.querySelector<HTMLElement>(route.hash)?.focus({preventScroll:true})
  } else document.querySelector<HTMLElement>('main h1')?.focus({preventScroll:true})
})
function skip() {
  const main=document.getElementById('main-content')
  main?.focus()
  main?.scrollIntoView({block:'start'})
}
const isWork=()=>route.name==='home'||route.name==='project'
</script>
<template>
  <a class="skip-link" href="#main-content" @click.prevent="skip">跳至正文</a>
  <header class="site-header">
    <div class="shell header-inner">
      <RouterLink class="brand" to="/" aria-label="赖睿轩作品集首页">
        <span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M7 7v18h18M12 19l5-6 4 3 5-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="26" cy="9" r="1.5" fill="currentColor"/></svg></span>
        <span class="brand-name">赖睿轩<span class="brand-caption">工程作品集</span></span>
      </RouterLink>
      <nav class="nav" aria-label="主要导航">
        <RouterLink :to="{path:'/',hash:'#projects'}" :aria-current="isWork()?'page':undefined">精选项目</RouterLink>
        <RouterLink to="/about">能力与方法</RouterLink>
        <RouterLink to="/resume">简表</RouterLink>
        <a class="github-nav" :href="githubProfile" target="_blank" rel="noopener noreferrer">GitHub<span aria-hidden="true"> ↗</span></a>
      </nav>
    </div>
  </header>
  <main id="main-content" class="site-main" tabindex="-1">
    <RouterView />
  </main>
  <footer class="site-footer">
    <div class="shell footer-inner">
      <div><strong>赖睿轩 · 工程作品集</strong><span>公开版本、可核证据、明确边界。</span></div>
      <a :href="githubProfile" target="_blank" rel="noopener noreferrer">查看 GitHub <span aria-hidden="true">↗</span></a>
    </div>
  </footer>
</template>
