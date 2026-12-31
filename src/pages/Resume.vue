<script setup lang="ts">
import {RouterLink} from 'vue-router'
import {projects,roleAreas,githubProfile} from '@/data/projects'
function printBrief(){window.print()}
</script>
<template>
  <div class="shell brief-shell">
    <div class="brief-head"><div><p class="eyebrow">PUBLIC ENGINEERING BRIEF</p><h1 tabindex="-1">赖睿轩 · 公开能力简表</h1><p>软件工程 · 2027 届</p></div><button class="button secondary no-print" type="button" @click="printBrief">打印简表 / PDF</button></div>
    <p class="brief-disclaimer">本页是面向工程审阅的公开版能力摘录，只涵盖有公开源码依据的项目，不含私人联系方式、内部资料或未经核验的履历。</p>
    <section class="info-section"><h2>岗位方向</h2><ul class="brief-roles"><li v-for="area in roleAreas" :key="area.title"><strong>{{area.title}}</strong> {{area.description}}</li></ul></section>
    <section class="info-section"><h2>公开代表作</h2>
      <article v-for="project in projects" :key="project.slug" class="brief-project"><div><h3><RouterLink :to="'/projects/'+project.slug">{{project.title}}</RouterLink></h3><p>{{project.strap}}</p><span>{{project.stack.join(' · ')}}</span></div><div class="brief-sha"><span>{{project.branch}}</span><code>{{project.revision.slice(0,8)}}</code></div></article>
    </section>
    <p class="brief-end">公开项目仓库：<a :href="githubProfile" target="_blank" rel="noopener noreferrer">GitHub / l535304334 <span aria-hidden="true">↗</span></a>。每份案卷提供具体版本、证据入口与限制说明。</p>
  </div>
</template>
