<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {RouterLink,useRoute} from 'vue-router'
import {getProject,retiredSlugs,evidenceUrl,repositorySnapshotUrl,modes} from '@/data/projects'
import ProjectVisual from '@/components/ProjectVisual.vue'
import NotFound from './NotFound.vue'
const route=useRoute()
const slug=computed(()=>String(route.params.slug??''))
const project=computed(()=>getProject(slug.value))
const retired=computed(()=>retiredSlugs.has(slug.value))
const activeMode=ref('PLAN')
watch(slug,()=>{activeMode.value='PLAN'})
const selectedMode=computed(()=>modes.find(mode=>mode.name===activeMode.value)??modes[0]!)
</script>
<template>
  <div v-if="project" class="shell case-shell">
    <div class="breadcrumb"><RouterLink :to="{path:'/',hash:'#projects'}"><span aria-hidden="true">←</span> 返回精选项目</RouterLink><span> / </span><span>案卷 {{project.number}}</span></div>
    <section class="case-hero">
      <div><p class="eyebrow">CASE {{project.number}} / {{project.category}}</p><h1 tabindex="-1">{{project.title}}</h1><p class="case-english">{{project.english}}</p><p class="case-strap">{{project.strap}}</p><div class="tags"><span v-for="tag in project.stack" :key="tag">{{tag}}</span></div>
        <a class="button primary" :href="repositorySnapshotUrl(project)" target="_blank" rel="noopener noreferrer">查看公开源码 <span aria-hidden="true">↗</span></a>
        <p class="revision">PUBLIC SNAPSHOT · {{project.branch}} · <code>{{project.revision.slice(0,8)}}</code></p>
      </div>
      <ProjectVisual :visual="project.visual" />
    </section>
    <section class="evidence-strip" aria-label="公开证据摘要">
      <div v-for="item in project.evidence" :key="item.label" class="evidence-item">
        <strong>{{item.value}}</strong><h2>{{item.label}}</h2><p>{{item.note}}</p>
      </div>
    </section>
    <div class="case-body">
      <section class="case-section"><p class="section-index">01 / PROBLEM</p><div><h2>要解决的问题</h2><p>{{project.problem}}</p></div></section>
      <section class="case-section"><p class="section-index">02 / APPROACH</p><div><h2>方案与取舍</h2><div class="approach-list"><article v-for="(entry,i) in project.approach" :key="entry.title"><span>{{String(i+1).padStart(2,'0')}}</span><div><h3>{{entry.title}}</h3><p>{{entry.text}}</p></div></article></div></div></section>
      <section class="case-section"><p class="section-index">03 / EVIDENCE</p><div><h2>结果与验证</h2><p>{{project.result}}</p><div v-if="project.visual==='workflow'" class="mode-explore" aria-label="查看公开工作模式的边界"><div class="mode-header"><h3>探索八个工作模式</h3><span>规则展示 · 不调用模型</span></div><div class="mode-buttons" role="group" aria-label="选择模式"><button v-for="mode in modes" :key="mode.name" type="button" :aria-pressed="activeMode===mode.name" aria-controls="mode-description" @click="activeMode=mode.name">{{mode.name}}</button></div><div id="mode-description" class="mode-description" aria-live="polite"><strong>{{selectedMode.name}} · {{selectedMode.title}}</strong><p>{{selectedMode.boundary}}</p></div></div>
        <div class="scope-box"><h3>边界说明</h3><p>{{project.boundary}}</p></div></div></section>
      <section class="case-section"><p class="section-index">04 / SOURCES</p><div><h2>自行核对</h2><p>链接锁定当前展示的公开提交。文档与可运行代码请在对应仓库审阅；此站不是生产系统或在线服务。</p><div class="evidence-links"><a v-for="link in project.links" :key="link.path" :href="evidenceUrl(project,link.path)" target="_blank" rel="noopener noreferrer"><span><strong>{{link.label}}</strong><small>{{link.note}}</small></span><span aria-hidden="true">↗</span></a></div><p class="full-revision">完整公开提交 <code>{{project.revision}}</code></p></div></section>
    </div>
    <div class="return-row"><RouterLink class="button secondary" :to="{path:'/',hash:'#projects'}">返回精选项目 <span aria-hidden="true">→</span></RouterLink></div>
  </div>
  <NotFound v-else :retired="retired" />
</template>
