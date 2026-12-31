<script setup lang="ts">
import { strategies, modes, type Visual } from '@/data/projects'
defineProps<{visual:Visual}>()
</script>
<template>
  <div v-if="visual==='adaptive'" class="project-visual visual-adaptive" role="img" aria-label="公开离线仿真，LinUCB提升7.099个百分点，Random提升10.106，Weakest-first提升10.718，SM-2-inspired提升10.725。虚拟学习者，不代表真实效果。">
    <div class="visual-top" aria-hidden="true"><span class="visual-label">仿真对照 · 均衡独立测验</span><span>提升 / pp</span></div>
    <div class="bars" aria-hidden="true">
      <div v-for="s in strategies" :key="s.name" class="bar-row">
        <span>{{s.name}}</span><div class="bar-track"><i :class="{emphasis:s.primary}" :style="{width:(s.value/12*100)+'%'}"></i></div><strong>{{s.value.toFixed(3)}}</strong>
      </div>
    </div>
    <span class="visual-foot" aria-hidden="true">公开虚拟实验 · 不代表真人学习增益</span>
  </div>
  <div v-else-if="visual==='ops'" class="project-visual visual-ops" role="img" aria-label="合成数据集10507张工单，事件导入、校验、版本快照与运营看板">
    <div class="visual-top" aria-hidden="true"><span class="visual-label">数据交付链路</span><span>BIG 合成集</span></div>
    <div class="pipeline" aria-hidden="true"><span>CSV</span><b>→</b><span>事件校验</span><b>→</b><span>快照</span><b>→</b><span>看板</span></div>
    <div class="visual-big" aria-hidden="true"><strong>10,507</strong><span>张合成工单</span></div>
    <span class="visual-foot" aria-hidden="true">口径与版本可追溯 · 非真实运营数据</span>
  </div>
  <div v-else-if="visual==='offline'" class="project-visual visual-offline" role="img" aria-label="单文件演示包含16道原创合成单选题、4个分类，离线打开">
    <div class="visual-top" aria-hidden="true"><span class="visual-label">公开单文件</span><span>OFFLINE</span></div>
    <div class="offline-data" aria-hidden="true"><div><strong>16</strong><span>原创题</span></div><div class="dot-matrix"><i v-for="n in 16" :key="n" :class="'group-'+Math.ceil(n/4)"></i></div><div><strong>4</strong><span>演示分类</span></div></div>
    <span class="visual-foot" aria-hidden="true">无需构建 · 本地打开 · 不展示历史真题</span>
  </div>
  <div v-else class="project-visual visual-workflow" role="img" aria-label="八种工作模式，PLAN RESEARCH DRAFT REVIEW REVISE FORMAT AUDIT FREEZE">
    <div class="visual-top" aria-hidden="true"><span class="visual-label">模式与边界</span><span>8 MODES</span></div>
    <div class="workflow-grid" aria-hidden="true"><span v-for="(mode,i) in modes" :key="mode.name" :class="{audit:mode.name==='AUDIT'}"><small>{{String(i+1).padStart(2,'0')}}</small>{{mode.name}}</span></div>
    <span class="visual-foot" aria-hidden="true">证据核验与独立验收 · 非自动代写</span>
  </div>
</template>
