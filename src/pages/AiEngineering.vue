<script setup lang="ts">
/**
 * AiEngineering — AI 工程与开源 Agent Skills 专区（Portfolio v5.0）
 */
import { ArrowRight, Github, ShieldCheck, AlertTriangle } from 'lucide-vue-next'
import { aiEngineering } from 'virtual:ai-engineering-content'
import MarkdownContent from '@/components/project/MarkdownContent.vue'
</script>

<template>
  <div v-if="aiEngineering" class="page">
    <div class="container container--narrow">
      <header class="page__header">
        <p class="page__eyebrow">// AI Engineering & Open Source</p>
        <h1 class="page__title">{{ aiEngineering.title }}</h1>
        <p v-if="aiEngineering.subtitle" class="page__subtitle">{{ aiEngineering.subtitle }}</p>
        <blockquote v-if="aiEngineering.principle" class="ai-principle">
          {{ aiEngineering.principle }}
        </blockquote>
      </header>

      <!-- 开源 Agent Skills -->
      <section class="ai-section" aria-label="开源 Agent Skills">
        <div class="section-head">
          <div>
            <p class="section-head__eyebrow">// Open Source Skills</p>
            <h2 class="section-head__title">开源 Agent Skills（{{ aiEngineering.skills.length }}）</h2>
          </div>
        </div>

        <div class="skill-list">
          <article
            v-for="skill in aiEngineering.skills"
            :key="skill.name"
            class="skill-card bento-card"
          >
            <div class="skill-card__head">
              <div>
                <h3 class="skill-card__name mono">{{ skill.name }}</h3>
                <p class="skill-card__platform">{{ skill.platform }}</p>
              </div>
              <div class="skill-card__head-right">
                <span class="tag tag--secondary">{{ skill.version }}</span>
                <a
                  :href="skill.repo"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn btn--secondary btn--sm"
                >
                  <Github :size="14" aria-hidden="true" />
                  <span>源码</span>
                </a>
              </div>
            </div>

            <p class="skill-card__summary">{{ skill.summary }}</p>

            <ul class="skill-card__highlights">
              <li v-for="h in skill.highlights" :key="h">{{ h }}</li>
            </ul>

            <div class="skill-card__evidence">
              <p class="skill-card__verify">
                <ShieldCheck :size="14" aria-hidden="true" />
                <span><strong>已验证：</strong>{{ skill.verification }}</span>
              </p>
              <p v-if="skill.boundaries" class="skill-card__boundary">
                <AlertTriangle :size="14" aria-hidden="true" />
                <span><strong>边界：</strong>{{ skill.boundaries }}</span>
              </p>
            </div>
          </article>
        </div>
      </section>

      <!-- 业务系统内 AI 工程落地 -->
      <section class="ai-section" aria-label="项目内 AI 工程案例">
        <div class="section-head">
          <div>
            <p class="section-head__eyebrow">// Production Patterns</p>
            <h2 class="section-head__title">项目中的可控 AI 落地</h2>
          </div>
        </div>

        <div class="case-grid">
          <article
            v-for="item in aiEngineering.projectCases"
            :key="item.title"
            class="case-card bento-card"
          >
            <div class="case-card__top">
              <span class="tag tag--accent">{{ item.projectTitle }}</span>
              <RouterLink :to="`/projects/${item.projectSlug}`" class="case-card__link">
                <span>项目详情</span>
                <ArrowRight :size="13" aria-hidden="true" />
              </RouterLink>
            </div>
            <h3 class="case-card__title">{{ item.title }}</h3>
            <p class="case-card__desc">{{ item.architecture }}</p>
            <ul class="case-card__list">
              <li v-for="g in item.guardrails" :key="g">{{ g }}</li>
            </ul>
            <p class="case-card__fallback">
              <strong>降级兜底：</strong>{{ item.fallback }}
            </p>
          </article>
        </div>
      </section>

      <!-- AI 工程工作流 4 步 -->
      <section v-if="aiEngineering.workflow.length" class="ai-section" aria-label="AI 工程原则">
        <div class="section-head">
          <div>
            <p class="section-head__eyebrow">// Engineering Loop</p>
            <h2 class="section-head__title">我如何把 AI 纳入工程闭环</h2>
          </div>
        </div>
        <div class="loop-grid">
          <article v-for="w in aiEngineering.workflow" :key="w.step" class="loop-card bento-card">
            <span class="loop-card__step mono">{{ w.step }}</span>
            <h3 class="loop-card__title">{{ w.title }}</h3>
            <p class="loop-card__desc">{{ w.desc }}</p>
          </article>
        </div>
      </section>

      <section v-if="aiEngineering.html" class="ai-section">
        <MarkdownContent :html="aiEngineering.html" />
      </section>
    </div>
  </div>
</template>

<style scoped>
.ai-principle {
  margin-top: var(--space-5);
  padding: var(--space-4) var(--space-5);
  border-left: 3px solid var(--color-accent-mark);
  background-color: var(--color-surface);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  color: var(--color-text-primary);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.ai-section {
  margin-top: var(--space-12);
}

.skill-list,
.case-grid {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.skill-card,
.case-card {
  padding: var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.skill-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.skill-card__head-right {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.skill-card__name {
  font-size: var(--text-lg);
  color: var(--color-text-primary);
  word-break: break-word;
}

.skill-card__platform {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  margin-top: 2px;
}

.skill-card__summary,
.case-card__desc {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-prose);
}

.skill-card__highlights,
.case-card__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-left: var(--space-5);
}

.skill-card__highlights li,
.case-card__list li {
  list-style-type: disc;
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
}

.skill-card__evidence {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
}

.skill-card__verify,
.skill-card__boundary {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  font-size: var(--text-xs);
  line-height: 1.55;
}

.skill-card__verify {
  color: var(--color-status-open);
}

.skill-card__verify strong {
  color: var(--color-text-primary);
}

.skill-card__boundary {
  color: var(--color-warning);
}

.skill-card__boundary strong {
  color: var(--color-text-primary);
}

.case-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.case-card__link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--text-xs);
  font-family: var(--font-mono);
}

.case-card__title {
  font-size: var(--text-lg);
}

.case-card__fallback {
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  background-color: var(--color-surface-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  padding: var(--space-3) var(--space-4);
  line-height: 1.55;
}

.case-card__fallback strong {
  color: var(--color-accent);
}

.loop-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-3);
}

@media (min-width: 640px) {
  .loop-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.loop-card {
  padding: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.loop-card__step {
  font-size: var(--text-xs);
  color: var(--color-accent);
  font-weight: var(--font-weight-semibold);
}

.loop-card__title {
  font-size: var(--text-base);
}

.loop-card__desc {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
}
</style>
