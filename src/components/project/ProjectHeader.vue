<script setup lang="ts">
import { ArrowLeft, ExternalLink, Github } from 'lucide-vue-next'
import type { ProjectContent } from '@/types/project'

defineProps<{
  project: ProjectContent
  caseIndex?: string
}>()
</script>

<template>
  <header class="project-header">
    <div class="project-header__top">
      <RouterLink to="/#projects" class="project-header__back mono">
        <ArrowLeft :size="14" aria-hidden="true" />
        <span>返回项目矩阵</span>
      </RouterLink>
      <span class="project-header__index mono">
        CASE {{ caseIndex ?? '—' }} · {{ project.date }}
      </span>
    </div>

    <div class="project-header__badges">
      <span v-if="project.category" class="tag tag--accent">{{ project.category }}</span>
      <span v-if="project.status" class="project-header__status mono">
        <span class="project-header__dot" aria-hidden="true" />
        {{ project.status }}
      </span>
    </div>

    <h1 class="project-header__title">{{ project.title }}</h1>
    <p v-if="project.subtitle" class="project-header__subtitle">{{ project.subtitle }}</p>

    <p v-if="project.role" class="project-header__role mono">
      角色：{{ project.role }}
    </p>

    <div class="project-header__actions">
      <a
        v-if="project.github"
        :href="project.github"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn--primary btn--sm"
      >
        <Github :size="14" aria-hidden="true" />
        <span>查看 GitHub 源码</span>
      </a>
      <a
        v-if="project.demo"
        :href="project.demo"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn--secondary btn--sm"
      >
        <ExternalLink :size="14" aria-hidden="true" />
        <span>在线体验</span>
      </a>
      <RouterLink to="/resume" class="btn btn--ghost btn--sm">
        <span>查看完整简历</span>
      </RouterLink>
    </div>

    <ul v-if="project.tags.length" class="project-header__tags">
      <li v-for="tag in project.tags" :key="tag" class="tag">{{ tag }}</li>
    </ul>
  </header>
</template>

<style scoped>
.project-header {
  margin-bottom: var(--space-8);
  padding-bottom: var(--space-6);
  border-bottom: 1px solid var(--color-border);
}

.project-header__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-bottom: var(--space-5);
}

.project-header__back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.project-header__back:hover {
  color: var(--color-accent);
}

.project-header__index {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-micro);
}

.project-header__badges {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.project-header__status {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.project-header__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--color-status-open);
}

.project-header__title {
  font-size: clamp(1.75rem, 1.3rem + 1.6vw, 2.5rem);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--tracking-display);
  line-height: 1.18;
  margin-bottom: var(--space-3);
}

.project-header__subtitle {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  line-height: var(--leading-prose);
  max-width: 44rem;
  margin-bottom: var(--space-3);
}

.project-header__role {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  margin-bottom: var(--space-5);
}

.project-header__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-5);
}

.project-header__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>
