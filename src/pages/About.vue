<script setup lang="ts">
import {RouterLink} from 'vue-router'
import { getProject,roleAreas } from '@/data/projects'
</script>
<template>
  <div class="shell info-shell">
    <p class="eyebrow">ABOUT / WORKING METHOD</p><h1 tabindex="-1">能力与方法</h1>
    <p class="info-lead">软件工程方向，2027 届。希望在可解释、可复现的交付中积累经验，从实际问题出发，把实现和验证放在同一条工作路径上。</p>
    <section id="capabilities" tabindex="-1" class="info-section"><h2>关注的岗位方向</h2>
      <article v-for="area in roleAreas" :key="area.title" class="role-row"><div><h3>{{area.title}}</h3><p>{{area.description}}</p></div><div class="role-links"><RouterLink v-for="slug in area.projects" :key="slug" :to="'/projects/'+slug">{{getProject(slug)?.title}} <span aria-hidden="true">→</span></RouterLink></div></article>
    </section>
    <section class="info-section"><h2>三条工作方法</h2><ol class="method-list"><li><strong>先确认问题与边界</strong><p>先识别输入、状态、权限、失败路径以及可以证实的目标，再决定技术实现。</p></li><li><strong>用可复验的证据说话</strong><p>区分单元、模拟、真实集成与生产证据；结果不达预期时保留对照和原因，不把假设写成结果。</p></li><li><strong>交付时保护数据与历史</strong><p>发布前确认源版本、数据许可、可恢复性和接口边界；私人资料不进入公开作品。</p></li></ol></section>
    <RouterLink class="button secondary" to="/resume">查看公开能力简表 <span aria-hidden="true">→</span></RouterLink>
  </div>
</template>
