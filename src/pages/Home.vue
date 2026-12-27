<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { projectSummaries } from 'virtual:content'
import { skills } from 'virtual:skills-content'
import ProjectCover from '@/components/project/ProjectCover.vue'

const EMAIL = '535304334@qq.com'
const GITHUB = 'https://github.com/l535304334'
const copied = ref(false)

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(EMAIL)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 1500)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div class="home container">
    <!-- 定位与简介 -->
    <section class="intro">
      <h1 class="intro__title">Java 后端与全栈开发，专注并发一致性、事务设计与工程落地。</h1>
      <p class="intro__p">
        南昌大学软件工程本科（2023 级，预计 2027.06 毕业），正在寻找 2027 届春招 Java 后端或全栈岗位。熟悉 Spring Boot、MySQL 8 事务与锁机制、Redis 及前后端工程化实践。
      </p>
      <p class="intro__p">
        你可以在
        <a :href="GITHUB" target="_blank" rel="noopener noreferrer">GitHub</a>
        查看源码，浏览
        <RouterLink to="/resume">在线简历</RouterLink>（支持导出 A4 PDF），或者发邮件到
        <button type="button" class="text-btn" @click="copyEmail">
          {{ copied ? '已复制：' + EMAIL : EMAIL }}
        </button>。
      </p>
    </section>

    <!-- 实习经历 -->
    <section class="block">
      <h2 class="block__title">实习经历</h2>
      <div class="exp-row">
        <div class="exp-row__body">
          <RouterLink to="/projects/jiangnan-travel" class="item-row__title plain-link">
            全栈开发实习生 · 江西省江南出行运输服务有限公司
          </RouterLink>
          <p class="item-row__desc">
            独立开发网约车与城际班线三端系统，实践并发接单锁序、MySQL 8 SKIP LOCKED、余票事务一致性和可降级的班线推荐。
          </p>
        </div>
        <span class="item-row__date mono">2026.07 – 2026.08</span>
      </div>
    </section>

    <!-- 核心项目 -->
    <section id="projects" class="block">
      <div class="block__head">
        <h2 class="block__title">核心项目</h2>
        <RouterLink to="/ai-engineering" class="block__more plain-link">开源工具与 AI 落地 →</RouterLink>
      </div>
      <ul class="project-list">
        <li v-for="project in projectSummaries" :key="project.slug" class="project-card">
          <RouterLink
            v-if="project.cover"
            :to="`/projects/${project.slug}`"
            class="project-card__thumb plain-link"
            :aria-label="`查看 ${project.title} 详情`"
          >
            <ProjectCover :cover="project.cover" :title="project.title" variant="thumb" />
          </RouterLink>
          <div class="project-card__content">
            <div class="project-card__top">
              <RouterLink :to="`/projects/${project.slug}`" class="item-row__title plain-link">
                {{ project.title }}
              </RouterLink>
              <div class="item-row__side mono">
                <span class="item-row__date">{{ project.date }}</span>
                <a
                  v-if="project.github"
                  :href="project.github"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="item-row__repo"
                >源码</a>
              </div>
            </div>
            <p class="item-row__desc">{{ project.subtitle }}</p>
            <ul v-if="project.tags.length" class="project-card__tags mono" aria-label="技术栈">
              <li v-for="tag in project.tags.slice(0, 4)" :key="tag" class="tag">{{ tag }}</li>
            </ul>
          </div>
        </li>
      </ul>
    </section>

    <!-- 常用技术 -->
    <section v-if="skills?.categories?.length" id="stack" class="block">
      <h2 class="block__title">常用技术</h2>
      <dl class="stack-list">
        <div v-for="cat in skills.categories" :key="cat.name" class="stack-list__row">
          <dt class="stack-list__label">{{ cat.name }}</dt>
          <dd class="stack-list__items">{{ cat.items }}</dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
}

.intro {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.intro__title {
  font-size: var(--text-xl);
  font-weight: var(--font-weight-semibold);
  letter-spacing: -0.015em;
  line-height: 1.45;
}

.intro__p {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  line-height: var(--leading-prose);
}

.block {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.block__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
}

.block__title {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-muted);
  letter-spacing: 0.04em;
}

.block__more {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.block__more:hover {
  color: var(--color-text-primary);
}

.project-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.project-card {
  display: grid;
  grid-template-columns: 148px minmax(0, 1fr);
  gap: var(--space-4);
  align-items: start;
  padding: var(--space-3);
  margin: 0 calc(var(--space-3) * -1);
  border-radius: var(--radius-sm);
  transition: background-color var(--transition-fast);
}

.project-card:hover {
  background-color: var(--color-surface-hover);
}

.project-card__thumb {
  display: block;
  width: 100%;
  flex-shrink: 0;
}

.project-card__content {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.project-card__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.item-row__title {
  font-size: var(--text-base);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  word-break: break-word;
}

.item-row__title:hover {
  opacity: 0.78;
}

.item-row__desc {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: 1.58;
}

.item-row__side {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-shrink: 0;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.item-row__date {
  white-space: nowrap;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.item-row__repo {
  color: var(--color-text-muted);
  white-space: nowrap;
}

.item-row__repo:hover {
  color: var(--color-text-primary);
}

.project-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 2px;
}

.tag {
  font-size: 11px;
  color: var(--color-text-muted);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xs);
  padding: 1px 6px;
  line-height: 1.5;
}

.exp-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-4);
}

.exp-row__body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.stack-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.stack-list__row {
  display: grid;
  grid-template-columns: 5.5rem 1fr;
  gap: var(--space-4);
  align-items: baseline;
  font-size: var(--text-sm);
}

.stack-list__label {
  color: var(--color-text-muted);
}

.stack-list__items {
  color: var(--color-text-secondary);
  line-height: 1.65;
}

@media (max-width: 560px) {
  .project-card {
    grid-template-columns: 1fr;
    gap: var(--space-3);
    padding: var(--space-3) 0;
    margin: 0;
    border-bottom: 1px solid var(--color-border);
    border-radius: 0;
  }

  .project-card:last-child {
    border-bottom: none;
  }

  .project-card:hover {
    background-color: transparent;
  }

  .project-card__top,
  .exp-row {
    flex-direction: column;
    gap: var(--space-1);
  }

  .stack-list__row {
    grid-template-columns: 1fr;
    gap: 2px;
  }
}
</style>
