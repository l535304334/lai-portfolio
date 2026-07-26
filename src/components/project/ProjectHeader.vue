<script setup lang="ts">
/**
 * ProjectHeader — 案卷头（Dossier v4）
 *
 * 结构：`// CASE NN` 案卷编号 + 日期 → 大标题 → 副题 → meta 行（角色/状态/GitHub）→ 技术标签。
 * 层级全部由排版承担（字号/字重/alpha），无发光无玻璃。
 */
import { Github } from 'lucide-vue-next'
import type { ProjectContent } from '@/types/project'

defineProps<{
  project: ProjectContent
  /** 案卷编号（"01"/"02"/"03"），由 ProjectDetail 按时间序传入；缺省不显示 */
  caseIndex?: string
}>()
</script>

<template>
  <header class="project-header">
    <p class="project-header__eyebrow mono">
      <span class="project-header__case">// CASE {{ caseIndex ?? '—' }}</span>
      <span class="project-header__date">{{ project.date }}</span>
    </p>

    <h1 class="project-header__title">{{ project.title }}</h1>
    <p v-if="project.subtitle" class="project-header__subtitle">{{ project.subtitle }}</p>

    <div class="project-header__meta">
      <span v-if="project.role" class="project-header__role mono">{{ project.role }}</span>
      <span v-if="project.status" class="project-header__status">
        <span class="project-header__status-dot" aria-hidden="true" />
        <span class="mono">{{ project.status }}</span>
      </span>
      <a
        v-if="project.github"
        :href="project.github"
        target="_blank"
        rel="noopener noreferrer"
        class="project-header__github link-underline"
      >
        <Github :size="14" :stroke-width="1.75" aria-hidden="true" />
        <span>GitHub 仓库</span>
      </a>
    </div>

    <ul v-if="project.tags.length" class="project-header__tags">
      <li v-for="tag in project.tags" :key="tag" class="tag">
        {{ tag }}
      </li>
    </ul>
  </header>
</template>

<style scoped>
.project-header {
  margin-bottom: var(--space-10);
  padding-bottom: var(--space-8);
  border-bottom: 1px solid var(--color-border);
}

/* 案卷编号行 — 档案索引层 */
.project-header__eyebrow {
  display: flex;
  align-items: baseline;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
  font-size: var(--text-caption);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
}

.project-header__case {
  color: var(--color-accent);
  font-weight: var(--font-weight-medium);
}

.project-header__date {
  color: var(--color-text-muted);
}

.project-header__title {
  font-size: var(--text-3xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-display);
  line-height: var(--leading-heading);
  margin-bottom: var(--space-3);
}

.project-header__subtitle {
  font-size: var(--text-lg);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
  max-width: 36rem;
  margin-bottom: var(--space-5);
}

/* Meta 行 — 角色 / 状态 / 仓库 */
.project-header__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-4);
  margin-bottom: var(--space-5);
}

.project-header__role {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  letter-spacing: var(--tracking-mono);
}

.project-header__status {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-caption);
  color: var(--color-text-muted);
}

/* 状态点 — accent-mark 实色，无发光（规则 2/4） */
.project-header__status-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: var(--radius-pill);
  background-color: var(--color-accent-mark);
  flex-shrink: 0;
}

.project-header__github {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--text-caption);
  color: var(--color-text-secondary);
  transition: color var(--transition-fast) var(--ease-out);
}

.project-header__github:hover {
  color: var(--color-text-primary);
}

.project-header__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  list-style: none;
  padding: 0;
  margin: 0;
}

@media (min-width: 768px) {
  .project-header__title {
    font-size: var(--text-4xl);
  }
}

@media (prefers-reduced-motion: reduce) {
  .project-header__github {
    transition: none;
  }
}
</style>
