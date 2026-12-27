<script setup lang="ts">
import { aiEngineering } from 'virtual:ai-engineering-content'
import MarkdownContent from '@/components/project/MarkdownContent.vue'
</script>

<template>
  <main v-if="aiEngineering" class="oss container">
    <header class="oss__head">
      <h1 class="oss__title">{{ aiEngineering.title }}</h1>
      <p v-if="aiEngineering.subtitle" class="oss__sub">{{ aiEngineering.subtitle }}</p>
    </header>

    <section class="oss__list">
      <article v-for="skill in aiEngineering.skills" :key="skill.name" class="oss-item">
        <div class="oss-item__top">
          <a
            :href="skill.repo"
            target="_blank"
            rel="noopener noreferrer"
            class="oss-item__name mono"
          >
            {{ skill.name }}
          </a>
          <span class="oss-item__ver mono">{{ skill.version }} · {{ skill.platform }}</span>
        </div>

        <p class="oss-item__summary">{{ skill.summary }}</p>

        <ul class="oss-item__points">
          <li v-for="h in skill.highlights" :key="h">{{ h }}</li>
        </ul>

        <p class="oss-item__note">
          <strong>验证：</strong>{{ skill.verification }}
          <template v-if="skill.boundaries">
            <br />
            <strong>边界：</strong>{{ skill.boundaries }}
          </template>
        </p>
      </article>
    </section>

    <section v-if="aiEngineering.html" class="oss__body">
      <MarkdownContent :html="aiEngineering.html" />
    </section>
  </main>
</template>

<style scoped>
.oss__head {
  margin-bottom: var(--space-8);
}

.oss__title {
  font-size: var(--text-xl);
  margin-bottom: var(--space-2);
}

.oss__sub {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
}

.oss__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  padding-bottom: var(--space-8);
  border-bottom: 1px solid var(--color-border);
}

.oss-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.oss-item__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.oss-item__name {
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
}

.oss-item__ver {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.oss-item__summary {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-prose);
}

.oss-item__points {
  padding-left: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.oss-item__points li {
  list-style-type: disc;
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: 1.65;
}

.oss-item__note {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  line-height: 1.7;
  padding-left: var(--space-3);
  border-left: 2px solid var(--color-border-strong);
}

.oss-item__note strong {
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
}

.oss__body {
  margin-top: var(--space-8);
}
</style>
