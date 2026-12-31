<script setup lang="ts">
import {RouterLink} from 'vue-router'
import ProjectVisual from '@/components/ProjectVisual.vue'
import { projects } from '@/data/projects'
</script>
<template>
  <div class="shell">
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="eyebrow"><span class="accent-dot"></span> SOFTWARE ENGINEERING / 2027 届</p>
        <h1 id="hero-title" tabindex="-1">把方案做成<br class="hero-break"> <span>可核验的结果。</span></h1>
        <p class="hero-description">关注软件质量、AI 应用与数字化运营。这里不堆技术名词，展示四个公开工程的实际问题、实现取舍、可查证的结果与边界。</p>
        <div class="hero-actions">
          <a class="button primary" href="#projects">查看精选作品 <span aria-hidden="true">↓</span></a>
          <RouterLink class="text-link" to="/resume">能力简表 <span aria-hidden="true">→</span></RouterLink>
        </div>
      </div>
      <aside class="evidence-note" aria-label="作品证据原则">
        <div class="note-index"><span>SELECTED WORKS</span><span>01 — 04</span></div>
        <div class="note-title"><span class="note-count">04</span><span>精选工程<br><small>公开版本可追溯</small></span></div>
        <div class="note-row"><span class="checkmark" aria-hidden="true">✓</span><span>源码与提交版本</span></div>
        <div class="note-row"><span class="checkmark" aria-hidden="true">✓</span><span>验证入口与实测口径</span></div>
        <div class="note-row"><span class="checkmark" aria-hidden="true">✓</span><span>已知限制与责任边界</span></div>
      </aside>
    </section>
    <section id="projects" class="project-section" tabindex="-1" aria-labelledby="projects-title">
      <div class="section-heading">
        <div><p class="eyebrow">01 — SELECTED PROJECTS</p><h2 id="projects-title">精选项目</h2></div>
        <p>按工程问题组织，具体实现与公开证据见每份案卷。</p>
      </div>
      <div class="project-grid">
        <article v-for="project in projects" :key="project.slug" class="project-card">
          <div class="card-top"><span class="card-number">{{project.number}}</span><span class="card-category">{{project.category}}</span></div>
          <div class="card-body"><h3><RouterLink :to="'/projects/'+project.slug">{{project.title}}</RouterLink></h3><p>{{project.strap}}</p></div>
          <ProjectVisual :visual="project.visual" />
          <div class="card-bottom"><span class="stack-mini">{{project.stack.slice(0,3).join(' · ')}}</span><RouterLink class="case-link" :to="'/projects/'+project.slug" :aria-label="'查看案卷：'+project.title">查看案卷 <span aria-hidden="true">→</span></RouterLink></div>
        </article>
      </div>
    </section>
    <section class="home-end" aria-labelledby="method-heading"><div><p class="eyebrow">02 — WAY OF WORKING</p><h2 id="method-heading">实现、验证、再交付。</h2><p>每个结果都有适用边界。尚未公开的版本、实际个人数据和未验证的生产效果不作为本站的展示成果。</p></div><RouterLink class="button secondary" to="/about">了解工作方法 <span aria-hidden="true">→</span></RouterLink></section>
  </div>
</template>
