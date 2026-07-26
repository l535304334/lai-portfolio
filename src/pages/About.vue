<script setup lang="ts">
import { personal } from 'virtual:personal-content'
import { useScrollReveal } from '@/composables/useScrollReveal'
import MarkdownContent from '@/components/project/MarkdownContent.vue'

// Scroll Reveal — 各板块独立 reveal
const { target: aboutHeader } = useScrollReveal()
const { target: aboutFacts } = useScrollReveal()
const { target: aboutQuote } = useScrollReveal()
const { target: aboutValues } = useScrollReveal()
const { target: aboutGrowth } = useScrollReveal()
const { target: aboutMethods } = useScrollReveal()
const { target: aboutPhilosophy } = useScrollReveal()
</script>

<template>
  <div v-if="personal" class="page">
    <div class="container container--narrow">
      <header ref="aboutHeader" class="about__header" data-reveal-direction="up">
        <p class="page__eyebrow mono">// 关于</p>
        <h1 class="page__title">
          我是 <span class="about__name-highlight">赖睿轩</span>
        </h1>
        <p v-if="personal.subtitle" class="about__subtitle">{{ personal.subtitle }}</p>

        <dl
          v-if="personal.facts?.length"
          ref="aboutFacts"
          class="about__facts"
          data-stagger-group
        >
          <div
            v-for="(fact, i) in personal.facts"
            :key="fact.label"
            class="about__fact"
            :data-stagger-index="i"
          >
            <dt class="about__fact-label mono">{{ fact.label }}</dt>
            <dd class="about__fact-value">{{ fact.value }}</dd>
          </div>
        </dl>
      </header>

      <!-- 引言 Signature Element — Accent Line + blockquote -->
      <blockquote
        v-if="personal.quote"
        ref="aboutQuote"
        class="about__quote"
        data-reveal-direction="up"
      >
        <span class="about__quote-accent" aria-hidden="true"></span>
        <div class="about__quote-body">
          <p class="about__quote-text">{{ personal.quote }}</p>
          <p v-if="personal.quoteAttribution" class="about__quote-attribution mono">{{ personal.quoteAttribution }}</p>
        </div>
      </blockquote>

      <!-- 工程价值观 — 3 张卡片 -->
      <section
        v-if="personal.values?.length"
        ref="aboutValues"
        class="about__section"
        data-stagger-group
      >
        <p class="about__section-label mono">// 我相信什么</p>
        <h2 class="about__section-title">工程价值观</h2>
        <div class="about__values-grid">
          <article
            v-for="(value, i) in personal.values"
            :key="value.num"
            class="about__value-card"
            :data-stagger-index="i"
          >
            <span class="about__value-num mono">{{ value.num }}</span>
            <h3 class="about__value-title">{{ value.title }}</h3>
            <p class="about__value-desc">{{ value.description }}</p>
          </article>
        </div>
      </section>

      <!-- 成长故事 — 第一人称叙事 -->
      <section
        v-if="personal.growth?.length"
        ref="aboutGrowth"
        class="about__section"
        data-reveal-direction="up"
      >
        <p class="about__section-label mono">// 我从哪里来</p>
        <h2 class="about__section-title">成长故事</h2>
        <div class="about__growth-body">
          <p
            v-for="(para, i) in personal.growth"
            :key="i"
            class="about__growth-para"
            :class="{
              'about__growth-para--emphasis': para.emphasis,
              'about__growth-para--italic': para.italic,
            }"
          >
            {{ para.text }}
          </p>
        </div>
      </section>

      <!-- 学习与工作方式 — 2 列 -->
      <section
        v-if="personal.methods"
        ref="aboutMethods"
        class="about__section"
        data-reveal-direction="up"
      >
        <p class="about__section-label mono">// 我怎样做事</p>
        <h2 class="about__section-title">学习与工作方式</h2>
        <div class="about__methods-grid">
          <div class="about__methods-card">
            <p class="about__methods-sublabel mono">// 学习方式</p>
            <ul class="about__methods-list">
              <li v-for="item in personal.methods.learning" :key="item.title" class="about__methods-item">
                <span v-if="item.num" class="about__methods-num mono">{{ item.num }}</span>
                <div class="about__methods-content">
                  <div class="about__methods-item-title">{{ item.title }}</div>
                  <div class="about__methods-item-desc">{{ item.desc }}</div>
                </div>
              </li>
            </ul>
          </div>
          <div class="about__methods-card">
            <p class="about__methods-sublabel mono">// 工作方式</p>
            <ul class="about__methods-list">
              <li v-for="item in personal.methods.working" :key="item.title" class="about__methods-item">
                <span class="about__methods-arrow mono">→</span>
                <div class="about__methods-content">
                  <div class="about__methods-item-title">{{ item.title }}</div>
                  <div class="about__methods-item-desc">{{ item.desc }}</div>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <!-- 工程哲学 — 居中引言 -->
      <section
        v-if="personal.philosophy"
        ref="aboutPhilosophy"
        class="about__philosophy"
        data-reveal-direction="up"
      >
        <p class="about__section-label mono">// 工程哲学</p>
        <p class="about__philosophy-text">{{ personal.philosophy }}</p>
        <p class="about__philosophy-attribution mono">— 赖睿轩 · 学习笔记</p>
      </section>

      <MarkdownContent :html="personal.html" />
    </div>
  </div>
</template>

<style scoped>
/* About header — 标准页眉模式：排版层级 + 底部发丝线，无背景卡 */
.about__header {
  margin-bottom: var(--space-12);
  padding-bottom: var(--space-8);
  border-bottom: 1px solid var(--color-border);
}

/* Subtitle */
.about__subtitle {
  font-size: var(--text-lg);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  margin-top: var(--space-2);
  margin-bottom: var(--space-8);
  max-width: 36rem;
  letter-spacing: var(--tracking-body);
}

/* 名字 Amber 高亮 */
.about__name-highlight {
  color: var(--color-accent);
}

/* 引言 Signature Element */
.about__quote {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: var(--space-5);
  margin: 0 0 var(--space-16);
  padding: var(--space-2) 0;
}

.about__quote-accent {
  display: block;
  width: 3px;
  height: 24px;
  background-color: var(--color-accent-mark);
  border-radius: var(--radius-xs);
  flex-shrink: 0;
  margin-top: 0.375em;
}

.about__quote-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.about__quote-text {
  margin: 0;
  font-size: var(--text-2xl);
  font-style: italic;
  font-weight: var(--font-weight-medium);
  line-height: var(--leading-heading);
  letter-spacing: var(--tracking-display);
  color: var(--color-text-primary);
  opacity: 0.88;
}

.about__quote-attribution {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
  margin: 0;
}

/* Facts Panel — 静态 surface 卡 */
.about__facts {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-5);
  padding: var(--space-6);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  --stagger-step: var(--stagger-step-tight);
}

.about__fact {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.about__fact-label {
  font-size: var(--text-caption);
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: var(--tracking-micro);
  font-weight: var(--font-weight-medium);
}

.about__fact-value {
  font-size: var(--text-base);
  color: var(--color-text-primary);
  font-weight: var(--font-weight-medium);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
}

/* ===== 通用 Section 样式 ===== */
.about__section {
  margin-bottom: var(--space-16);
}

.about__section-label {
  font-size: var(--text-caption);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
  margin-bottom: var(--space-2);
}

.about__section-title {
  font-size: var(--text-2xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
  margin-bottom: var(--space-8);
}

/* ===== 工程价值观卡片 ===== */
.about__values-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
}

.about__value-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-6);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out),
    transform var(--transition-fast) var(--ease-out);
}

.about__value-card:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

.about__value-num {
  font-size: var(--text-2xl);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  opacity: 0.15;
  line-height: 1;
  letter-spacing: var(--tracking-mono);
}

.about__value-title {
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  margin: 0;
}

.about__value-desc {
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  color: var(--color-text-secondary);
  margin: 0;
}

/* ===== 成长故事叙事 ===== */
.about__growth-body {
  max-width: 42rem;
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.about__growth-para {
  font-size: var(--text-lg);
  line-height: 1.8;
  color: var(--color-text-muted);
  margin: 0;
  letter-spacing: var(--tracking-body);
}

.about__growth-para--emphasis {
  color: var(--color-text-primary);
}

.about__growth-para--italic {
  font-size: var(--text-base);
  font-style: italic;
}

/* ===== 学习与工作方式 ===== */
.about__methods-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-5);
}

.about__methods-card {
  padding: var(--space-6);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.about__methods-sublabel {
  font-size: var(--text-caption);
  text-transform: uppercase;
  letter-spacing: var(--tracking-micro);
  color: var(--color-text-muted);
  margin-bottom: var(--space-5);
  font-weight: var(--font-weight-medium);
}

.about__methods-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.about__methods-item {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
}

.about__methods-num {
  font-size: var(--text-sm);
  color: var(--color-text-primary);
  opacity: 0.2;
  font-weight: var(--font-weight-medium);
  flex-shrink: 0;
  min-width: 1.5rem;
}

.about__methods-arrow {
  font-size: var(--text-sm);
  color: var(--color-accent);
  flex-shrink: 0;
  font-weight: var(--font-weight-medium);
}

.about__methods-content {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.about__methods-item-title {
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.about__methods-item-desc {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  line-height: var(--leading-normal);
}

/* ===== 工程哲学 ===== */
.about__philosophy {
  text-align: center;
  padding: var(--space-12) 0;
  margin-bottom: var(--space-12);
  border-top: 1px solid var(--color-border);
}

.about__philosophy .about__section-label {
  margin-bottom: var(--space-6);
}

.about__philosophy-text {
  font-size: var(--text-2xl);
  font-style: italic;
  font-weight: var(--font-weight-medium);
  line-height: 1.5;
  max-width: 48rem;
  margin: 0 auto;
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-display);
}

.about__philosophy-attribution {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
  margin-top: var(--space-5);
}

/* ===== 响应式 ===== */
@media (max-width: 640px) {
  .about__quote {
    gap: var(--space-4);
    margin-bottom: var(--space-12);
  }

  .about__quote-text {
    font-size: var(--text-xl);
  }
}

@media (min-width: 768px) {
  .about__facts {
    grid-template-columns: repeat(2, 1fr);
    gap: var(--space-6);
  }

  .about__values-grid {
    grid-template-columns: repeat(3, 1fr);
  }

  .about__methods-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: var(--space-8);
  }
}

/* reduced-motion 友好 */
@media (prefers-reduced-motion: reduce) {
  .about__value-card,
  .about__value-card:hover {
    transition: none;
    transform: none;
  }
}
</style>
