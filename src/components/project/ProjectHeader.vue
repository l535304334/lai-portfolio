<script setup lang="ts">
import { Github } from 'lucide-vue-next'
import type { ProjectContent } from '@/types/project'

defineProps<{
  project: ProjectContent
}>()
</script>

<template>
  <header class="project-header">
    <div class="project-header__meta">
      <span class="project-header__date mono">{{ project.date }}</span>
      <span v-if="project.status" class="project-header__status">
        <span class="project-header__status-dot" aria-hidden="true" />
        <span class="mono">{{ project.status }}</span>
      </span>
      <a
        v-if="project.github"
        :href="project.github"
        target="_blank"
        rel="noopener noreferrer"
        class="project-header__github"
      >
        <Github :size="14" :stroke-width="1.75" aria-hidden="true" />
        <span>GitHub 仓库</span>
      </a>
    </div>

    <h1 class="project-header__title">{{ project.title }}</h1>
    <p v-if="project.subtitle" class="project-header__subtitle">{{ project.subtitle }}</p>
    <p v-if="project.role" class="project-header__role mono">{{ project.role }}</p>

    <ul v-if="project.tags.length" class="project-header__tags">
      <li
        v-for="tag in project.tags"
        :key="tag"
        class="project-header__tag mono"
      >
        {{ tag }}
      </li>
    </ul>
  </header>
</template>

<style scoped>
/*
 * System as Artifact — ProjectHeader
 * mono eyebrow + 编辑级大标题（字号字重建立层级）+ surface tag
 */
.project-header {
  margin-bottom: var(--space-10);
}

.project-header__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}

/* Date — mono eyebrow，accent 语义色 */
.project-header__date {
  font-size: var(--text-caption);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
}

.project-header__status {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--text-caption);
  color: var(--color-text-secondary);
}

.project-header__status-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: var(--radius-pill);
  background-color: var(--color-accent);
  flex-shrink: 0;
  /* Amber box-shadow glow：让状态点发光（Supabase 状态指示器风格） */
  box-shadow: 0 0 8px var(--color-accent);
}

.project-header__github {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--text-caption);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-caption);
  transition:
    color var(--transition-fast) var(--ease-out),
    box-shadow var(--transition-fast) var(--ease-out);
}

.project-header__github:hover {
  color: var(--color-text-primary);
  /* Amber 微光晕：GitHub 链接 hover 反馈 */
  box-shadow: 0 0 8px var(--glow-accent);
}

/* 标题 — 编辑级负字距，桌面端放大到 --text-5xl(48px) + --tracking-hero
 * text-shadow glow 让大标题发光（Apple hero 标志性深度） */
.project-header__title {
  font-size: var(--text-3xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-display);
  line-height: var(--leading-heading);
  margin-bottom: var(--space-3);
  text-shadow: 0 0 32px var(--glow-accent);
}

.project-header__subtitle {
  font-size: var(--text-lg);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
  max-width: 36rem;
  margin-bottom: var(--space-3);
}

.project-header__role {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
  margin-bottom: var(--space-5);
}

.project-header__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

/* Tag — 工业精密 --radius-xs(2px) + 玻璃拟态 + hover Amber 微光晕 */
.project-header__tag {
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  background-color: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-xs);
  padding: 2px var(--space-2);
  line-height: var(--leading-code);
  letter-spacing: var(--tracking-mono);
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out);
}

.project-header__tag:hover {
  border-color: var(--color-accent);
  /* Amber 微光晕：tag hover 反馈（Supabase 风格） */
  box-shadow: 0 0 8px var(--glow-accent);
}

@media (min-width: 768px) {
  .project-header__title {
    font-size: var(--text-5xl);
    letter-spacing: var(--tracking-hero);
    line-height: var(--leading-hero);
  }
}

/* 无障碍：降低动效偏好下禁用 hover 触发的 glow 光晕
 * 保留标题与状态点的持续 glow（非动效，是层级语义） */
@media (prefers-reduced-motion: reduce) {
  .project-header__tag,
  .project-header__github {
    transition: none;
  }

  .project-header__tag:hover {
    box-shadow: none;
  }

  .project-header__github:hover {
    box-shadow: none;
  }
}
</style>
