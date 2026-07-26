<script setup lang="ts">
/**
 * ProjectNav — 案卷前后导航（Dossier v4）
 * 发丝卡两枚：mono 案卷方向标 + 标题；hover 边框加深 + 标题转 accent。
 */
import { ArrowLeft, ArrowRight } from 'lucide-vue-next'

interface NavItem {
  slug: string
  title: string
}

defineProps<{
  prev?: NavItem
  next?: NavItem
}>()
</script>

<template>
  <nav class="project-nav" aria-label="项目导航">
    <RouterLink
      v-if="prev"
      :to="`/projects/${prev.slug}`"
      class="project-nav__item project-nav__item--prev"
    >
      <ArrowLeft :size="16" :stroke-width="2" aria-hidden="true" />
      <span class="project-nav__text">
        <span class="project-nav__label mono">上一案卷</span>
        <span class="project-nav__title">{{ prev.title }}</span>
      </span>
    </RouterLink>
    <span v-else class="project-nav__placeholder" />

    <RouterLink
      v-if="next"
      :to="`/projects/${next.slug}`"
      class="project-nav__item project-nav__item--next"
    >
      <span class="project-nav__text">
        <span class="project-nav__label mono">下一案卷</span>
        <span class="project-nav__title">{{ next.title }}</span>
      </span>
      <ArrowRight :size="16" :stroke-width="2" aria-hidden="true" />
    </RouterLink>
    <span v-else class="project-nav__placeholder" />
  </nav>
</template>

<style scoped>
.project-nav {
  display: flex;
  justify-content: space-between;
  gap: var(--space-4);
  margin-top: var(--space-20);
  padding-top: var(--space-10);
  border-top: 1px solid var(--color-border);
}

.project-nav__item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  max-width: 48%;
  padding: var(--space-4) var(--space-5);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out),
    transform var(--transition-fast) var(--ease-out);
}

.project-nav__item:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-sm);
  transform: translateY(-2px);
  color: var(--color-text-secondary);
}

.project-nav__item--next {
  text-align: right;
  margin-left: auto;
}

.project-nav__text {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.project-nav__label {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
}

.project-nav__title {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-body);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color var(--transition-fast) var(--ease-out);
}

.project-nav__item:hover .project-nav__title {
  color: var(--color-accent);
}

.project-nav__placeholder {
  flex: 0 0 auto;
}

@media (max-width: 640px) {
  .project-nav {
    flex-direction: column;
  }

  .project-nav__item {
    max-width: 100%;
  }

  .project-nav__item--next {
    margin-left: 0;
    justify-content: flex-end;
  }
}

@media (prefers-reduced-motion: reduce) {
  .project-nav__item,
  .project-nav__title {
    transition: none;
  }

  .project-nav__item:hover {
    transform: none;
    box-shadow: none;
  }
}
</style>
