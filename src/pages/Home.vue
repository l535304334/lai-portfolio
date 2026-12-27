<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { projectSummaries } from 'virtual:content'
import { aiEngineering } from 'virtual:ai-engineering-content'
import { skills } from 'virtual:skills-content'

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
  <main class="home container">
    <!-- 简短自我介绍 -->
    <section class="intro">
      <h1 class="intro__title">软件工程本科生，主要写 Java 后端、全栈和离线应用。</h1>
      <p class="intro__p">
        南昌大学 2023 级，预计 2027 年 6 月毕业，目前在找 2027 届春招岗位。平时写项目比较在意事务边界、边界测试和能不能把东西真实跑通，做完后也会把没验证的地方直接写出来。
      </p>
      <p class="intro__p">
        你可以在
        <a :href="GITHUB" target="_blank" rel="noopener noreferrer">GitHub</a>
        看全部源码，查看
        <RouterLink to="/resume">简历</RouterLink>（支持打印成 A4 PDF），或者发邮件到
        <button type="button" class="text-btn" @click="copyEmail">
          {{ copied ? '已复制：' + EMAIL : EMAIL }}
        </button>。
      </p>
    </section>

    <!-- 项目列表 -->
    <section id="projects" class="block">
      <h2 class="block__title">项目</h2>
      <ul class="item-list">
        <li v-for="project in projectSummaries" :key="project.slug" class="item-row">
          <RouterLink :to="`/projects/${project.slug}`" class="item-row__main plain-link">
            <span class="item-row__title">{{ project.title }}</span>
            <span class="item-row__desc">{{ project.subtitle }}</span>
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
        </li>
      </ul>
    </section>

    <!-- 开源与 Agent Skills -->
    <section v-if="aiEngineering?.skills.length" class="block">
      <div class="block__head">
        <h2 class="block__title">开源</h2>
        <RouterLink to="/ai-engineering" class="block__more">说明与 AI 落地 →</RouterLink>
      </div>
      <ul class="item-list">
        <li v-for="skill in aiEngineering.skills" :key="skill.name" class="item-row">
          <a
            :href="skill.repo"
            target="_blank"
            rel="noopener noreferrer"
            class="item-row__main plain-link"
          >
            <span class="item-row__title mono">{{ skill.name }}</span>
            <span class="item-row__desc">{{ skill.summary }}</span>
          </a>
          <div class="item-row__side mono">
            <span class="item-row__date">{{ skill.version }}</span>
          </div>
        </li>
      </ul>
    </section>

    <!-- 实习 -->
    <section class="block">
      <h2 class="block__title">实习</h2>
      <div class="exp-row">
        <div>
          <RouterLink to="/projects/jiangnan-travel" class="item-row__title plain-link">
            毕业实习 · 全栈开发（江南出行）
          </RouterLink>
          <p class="item-row__desc">
            独立开发网约车与城际班线三端系统，处理并发派单锁序、余票一致性和可降级的班线推荐。
          </p>
        </div>
        <span class="item-row__date mono">2026.07 – 2026.12</span>
      </div>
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
  </main>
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
  text-decoration: none;
}

.block__more:hover {
  color: var(--color-text-primary);
}

.item-list {
  display: flex;
  flex-direction: column;
}

.item-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-3);
  margin: 0 calc(var(--space-3) * -1);
  border-radius: var(--radius-sm);
  transition: background-color var(--transition-fast);
}

.item-row:hover {
  background-color: var(--color-surface-hover);
}

.item-row__main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  color: inherit;
}

.item-row__title {
  font-size: var(--text-base);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  word-break: break-word;
}

.item-row__desc {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: 1.55;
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
}

.item-row__repo {
  color: var(--color-text-muted);
  white-space: nowrap;
}

.item-row__repo:hover {
  color: var(--color-text-primary);
}

.exp-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-4);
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
  .item-row,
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
