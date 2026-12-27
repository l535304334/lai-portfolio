<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ArrowLeft, FileText } from 'lucide-vue-next'
</script>

<template>
  <section class="not-found container" aria-labelledby="not-found-title">
    <div class="not-found__card surface-card">
      <span class="not-found__code mono" aria-hidden="true">404</span>
      <h1 id="not-found-title" class="not-found__title">页面不存在</h1>
      <p class="not-found__text">
        你访问的地址暂时没有内容，可能已被移动或输入有误。你可以返回首页继续浏览项目案例，或直接查看在线简历。
      </p>
      <div class="not-found__actions">
        <RouterLink to="/" class="btn btn--primary">
          <ArrowLeft :size="15" :stroke-width="2" aria-hidden="true" />
          <span>返回首页</span>
        </RouterLink>
        <RouterLink to="/resume" class="btn btn--secondary">
          <FileText :size="15" :stroke-width="2" aria-hidden="true" />
          <span>查看简历</span>
        </RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.not-found {
  display: flex;
  justify-content: center;
  padding: var(--space-10) var(--space-5) var(--space-12);
}

.not-found__card {
  width: 100%;
  max-width: 560px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
  padding: var(--space-10) var(--space-8);
  border-color: var(--color-border-strong);
}

.not-found__code {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: var(--radius-xs);
  background-color: var(--color-accent-subtle);
  border: 1px solid var(--color-accent-border);
  color: var(--color-accent);
  font-size: var(--text-2xl);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.06em;
  line-height: 1.1;
}

.not-found__title {
  font-size: var(--text-xl);
  color: var(--color-text-primary);
  letter-spacing: -0.015em;
}

.not-found__text {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  max-width: 30rem;
}

.not-found__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-2);
}

@media (max-width: 480px) {
  .not-found {
    padding: var(--space-6) var(--space-4) var(--space-8);
  }

  .not-found__card {
    padding: var(--space-6) var(--space-5);
  }
}
</style>
