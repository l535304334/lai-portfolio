<script setup lang="ts">
import { ArrowUpRight } from 'lucide-vue-next'
import { aiEngineering } from 'virtual:ai-engineering-content'
import MarkdownContent from '@/components/project/MarkdownContent.vue'
</script>

<template>
  <div v-if="aiEngineering" class="oss container container--article">
    <header class="oss__head">
      <h1 class="section-title oss__title">{{ aiEngineering.title }}</h1>
      <p v-if="aiEngineering.subtitle" class="oss__sub">{{ aiEngineering.subtitle }}</p>
    </header>

    <section class="oss__list" aria-label="开源 Agent Skill 列表">
      <article v-for="skill in aiEngineering.skills" :key="skill.name" class="oss-card surface-card">
        <div class="oss-item__top">
          <h2 class="oss-item__heading">
            <a
              :href="skill.repo"
              target="_blank"
              rel="noopener noreferrer"
              class="oss-item__name mono plain-link"
            >
              <span>{{ skill.name }}</span>
              <ArrowUpRight :size="15" :stroke-width="2" aria-hidden="true" />
            </a>
          </h2>
          <span class="oss-item__ver mono">{{ skill.version }} · {{ skill.platform }}</span>
        </div>

        <p class="oss-item__summary">{{ skill.summary }}</p>

        <ul class="oss-item__points">
          <li v-for="h in skill.highlights" :key="h">{{ h }}</li>
        </ul>

        <div class="oss-item__note">
          <p><strong>验证：</strong>{{ skill.verification }}</p>
          <p v-if="skill.boundaries"><strong>边界：</strong>{{ skill.boundaries }}</p>
        </div>
      </article>
    </section>

    <section v-if="aiEngineering.html" class="oss__body surface-card">
      <MarkdownContent :html="aiEngineering.html" />
    </section>
  </div>
</template>

<style scoped>
.oss__head {
  margin-bottom: var(--space-6);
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
  gap: var(--space-5);
}

.oss-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-6);
}

.oss-item__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.oss-item__heading {
  margin: 0;
  font-size: var(--text-base);
  line-height: 1.4;
  min-width: 0;
}

.oss-item__name {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-accent);
  overflow-wrap: anywhere;
}

.oss-item__name svg {
  flex-shrink: 0;
}

.oss-item__name:hover {
  color: var(--color-accent-hover);
}

.oss-item__ver {
  font-size: 11px;
  padding: 2px 9px;
  border-radius: 9999px;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  line-height: 1.4;
  max-width: 100%;
  overflow-wrap: break-word;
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
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  line-height: 1.68;
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-bg);
  border: 1px solid var(--color-border);
  border-left: 2px solid var(--color-accent);
  border-radius: 0 var(--radius-xs) var(--radius-xs) 0;
  overflow-wrap: break-word;
}

.oss-item__note p {
  margin: 0;
}

.oss-item__note strong {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.oss__body {
  margin-top: var(--space-6);
  padding: var(--space-6);
}

@media (max-width: 600px) {
  .oss__head {
    margin-bottom: var(--space-5);
  }

  .oss__title {
    font-size: var(--text-lg);
  }

  .oss__list {
    gap: var(--space-4);
  }

  .oss-card,
  .oss__body {
    padding: var(--space-5);
  }

  .oss-item__note {
    padding: var(--space-3);
  }
}

@media print {
  .oss-card,
  .oss__body {
    padding: 0 !important;
    margin-bottom: 14px;
  }

  .oss-item__ver,
  .oss-item__note {
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
    color: #333333 !important;
  }

  .oss-item__note {
    border-left-color: #999999 !important;
  }
}
</style>
