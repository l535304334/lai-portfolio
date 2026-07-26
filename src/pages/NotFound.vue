<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="not-found">
    <div class="container">
      <p class="not-found__code mono">404</p>
      <h1 class="not-found__title">页面未找到</h1>
      <p class="not-found__text">
        你访问的路径不存在，可能是链接已失效或地址输入有误。
      </p>
      <RouterLink to="/" class="btn btn--ghost">← 返回首页</RouterLink>
    </div>
  </div>
</template>

<style scoped>
/* 404 — 编辑级：超大 mono 数字 + 排版层级，无装饰 */
.not-found {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - var(--nav-height) - var(--space-20));
  padding: var(--space-16) 0;
  text-align: center;
}

.not-found__code {
  font-size: var(--text-hero);
  font-weight: var(--font-weight-semibold);
  color: var(--color-accent);
  line-height: var(--leading-hero);
  letter-spacing: var(--tracking-display);
  margin-bottom: var(--space-6);
}

.not-found__title {
  font-size: var(--text-2xl);
  color: var(--color-text-primary);
  margin-bottom: var(--space-3);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
}

.not-found__text {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  margin-bottom: var(--space-8);
  letter-spacing: var(--tracking-body);
}
</style>
