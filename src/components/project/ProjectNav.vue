<script setup lang="ts">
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
        <span class="project-nav__label mono">上一个</span>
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
        <span class="project-nav__label mono">下一个</span>
        <span class="project-nav__title">{{ next.title }}</span>
      </span>
      <ArrowRight :size="16" :stroke-width="2" aria-hidden="true" />
    </RouterLink>
    <span v-else class="project-nav__placeholder" />
  </nav>
</template>

<style scoped>
/*
 * System as Artifact — ProjectNav (Glass/Glow 重构)
 * 深度来自 backdrop-blur + inset-bevel 斜切 + Amber glow 光晕层叠
 * hover title 转 accent 语义色 + text-shadow glow（Apple/Nothing 风格）
 */
.project-nav {
  display: flex;
  justify-content: space-between;
  gap: var(--space-4);
  margin-top: var(--space-20);
  padding-top: var(--space-10);
  border-top: 1px solid var(--color-border);
}

.project-nav__item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-4);
  background-color: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-md);
  box-shadow: var(--inset-bevel), var(--shadow-md);
  transition:
    transform var(--transition-fast) var(--ease-out),
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out);
  flex: 1;
  max-width: 50%;
  text-decoration: none;
  color: inherit;
}

.project-nav__item:hover {
  transform: translateY(-3px);
  border-color: var(--color-border-strong);
  box-shadow: var(--inset-bevel), var(--shadow-lg), 0 0 var(--glow-spread) var(--glow-accent);
}

.project-nav__item--next {
  text-align: right;
  justify-content: flex-end;
}

.project-nav__placeholder {
  flex: 1;
  max-width: 50%;
}

.project-nav__text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.project-nav__label {
  font-size: var(--text-caption);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
}

.project-nav__title {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
  transition:
    color var(--transition-fast) var(--ease-out),
    text-shadow var(--transition-fast) var(--ease-out);
}

/* hover 时 title 转 accent 语义色 + Amber text-shadow glow，提供交互反馈 */
.project-nav__item:hover .project-nav__title {
  color: var(--color-accent);
  text-shadow: 0 0 12px var(--glow-accent);
}

/* 无障碍：降低动效偏好下禁用 transform/y 轴位移与 glow 过渡
 * 保留基础玻璃阴影，移除 hover 触发的 glow 光晕与 text-shadow */
@media (prefers-reduced-motion: reduce) {
  .project-nav__item,
  .project-nav__title {
    transition: none;
  }

  .project-nav__item:hover {
    transform: none;
    box-shadow: var(--inset-bevel), var(--shadow-md);
  }

  .project-nav__item:hover .project-nav__title {
    text-shadow: none;
  }
}
</style>
