<script setup lang="ts">
import {RouterLink} from 'vue-router'
defineProps<{retired?:boolean}>()
</script>
<template>
  <section class="shell empty-page">
    <p class="eyebrow">{{retired?'ARCHIVED CASE':'404 / NOT FOUND'}}</p>
    <h1 tabindex="-1">{{retired?'该案卷已移出当前精选。':'没有找到这个页面。'}}</h1>
    <p>{{retired?'作品集仅展示已核验的公开版本，旧案卷入口已退役。可以回到首页浏览当前有效项目。':'链接可能来自旧版作品集，或者地址有误。当前精选项目和公开能力说明仍可正常访问。'}}</p>
    <RouterLink class="button primary" :to="{path:'/',hash:'#projects'}">返回首页精选项目 <span aria-hidden="true">→</span></RouterLink>
  </section>
</template>
