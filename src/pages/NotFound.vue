<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <main class="not-found container">
    <h1 class="not-found__title">404 — 页面不存在</h1>
    <p class="not-found__text">这个地址没有内容，可以回到首页继续浏览。</p>
    <RouterLink to="/" class="not-found__link">← 返回首页</RouterLink>
  </main>
</template>

<style scoped>
.not-found {
  padding: var(--space-12) var(--space-5);
}

.not-found__title {
  font-size: var(--text-xl);
  margin-bottom: var(--space-3);
}

.not-found__text {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--space-5);
}

.not-found__link {
  font-size: var(--text-sm);
}
</style>
