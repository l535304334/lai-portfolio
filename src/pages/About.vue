<script setup lang="ts">
/**
 * About — 关于赖睿轩（Portfolio v5.0）
 */
import { personal } from 'virtual:personal-content'
import MarkdownContent from '@/components/project/MarkdownContent.vue'
</script>

<template>
  <div v-if="personal" class="page">
    <div class="container container--narrow">
      <header class="page__header">
        <p class="page__eyebrow">// About</p>
        <h1 class="page__title">{{ personal.title }}</h1>
        <p v-if="personal.subtitle" class="page__subtitle">{{ personal.subtitle }}</p>
      </header>

      <blockquote v-if="personal.quote" class="about-quote bento-card">
        <p class="about-quote__text">“{{ personal.quote }}”</p>
        <footer v-if="personal.quoteAttribution" class="about-quote__attr mono">
          {{ personal.quoteAttribution }}
        </footer>
      </blockquote>

      <section v-if="personal.facts?.length" class="about-facts" aria-label="基本信息">
        <div v-for="fact in personal.facts" :key="fact.label" class="about-fact bento-card">
          <span class="about-fact__label mono">{{ fact.label }}</span>
          <span class="about-fact__value">{{ fact.value }}</span>
        </div>
      </section>

      <section v-if="personal.values?.length" class="about-sec">
        <h2 class="about-sec__title">工程价值观</h2>
        <div class="about-values">
          <article v-for="v in personal.values" :key="v.num" class="about-value bento-card">
            <span class="about-value__num mono">{{ v.num }}</span>
            <h3 class="about-value__title">{{ v.title }}</h3>
            <p class="about-value__desc">{{ v.description }}</p>
          </article>
        </div>
      </section>

      <section v-if="personal.growth?.length" class="about-sec">
        <h2 class="about-sec__title">技术演进轨迹</h2>
        <div class="about-growth bento-card">
          <p
            v-for="(p, i) in personal.growth"
            :key="i"
            class="about-growth__p"
            :class="{ 'about-growth__p--emphasis': p.emphasis }"
          >
            {{ p.text }}
          </p>
        </div>
      </section>

      <section v-if="personal.methods" class="about-sec">
        <h2 class="about-sec__title">学习与工作方式</h2>
        <div class="about-methods">
          <div class="bento-card about-method-col">
            <p class="about-method-col__head mono">// Learning</p>
            <div v-for="item in personal.methods.learning" :key="item.title" class="about-method-item">
              <strong class="about-method-item__title">{{ item.title }}</strong>
              <p class="about-method-item__desc">{{ item.desc }}</p>
            </div>
          </div>
          <div class="bento-card about-method-col">
            <p class="about-method-col__head mono">// Working</p>
            <div v-for="item in personal.methods.working" :key="item.title" class="about-method-item">
              <strong class="about-method-item__title">{{ item.title }}</strong>
              <p class="about-method-item__desc">{{ item.desc }}</p>
            </div>
          </div>
        </div>
      </section>

      <section v-if="personal.html" class="about-sec">
        <MarkdownContent :html="personal.html" />
      </section>
    </div>
  </div>
</template>

<style scoped>
.about-quote {
  padding: var(--space-6);
  margin-bottom: var(--space-6);
  border-left: 3px solid var(--color-accent-mark);
}

.about-quote__text {
  font-size: var(--text-lg);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  margin-bottom: var(--space-2);
}

.about-quote__attr {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.about-facts {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-3);
  margin-bottom: var(--space-10);
}

@media (min-width: 640px) {
  .about-facts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.about-fact {
  padding: var(--space-4) var(--space-5);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.about-fact__label {
  font-size: var(--text-xs);
  color: var(--color-accent);
}

.about-fact__value {
  font-size: var(--text-sm);
  color: var(--color-text-primary);
}

.about-sec {
  margin-top: var(--space-10);
}

.about-sec__title {
  font-size: var(--text-xl);
  padding-bottom: var(--space-3);
  margin-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.about-values {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
}

@media (min-width: 680px) {
  .about-values {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.about-value {
  padding: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.about-value__num {
  font-size: var(--text-xs);
  color: var(--color-accent);
}

.about-value__title {
  font-size: var(--text-base);
}

.about-value__desc {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
}

.about-growth {
  padding: var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.about-growth__p {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-prose);
}

.about-growth__p--emphasis {
  color: var(--color-text-primary);
}

.about-methods {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
}

@media (min-width: 640px) {
  .about-methods {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.about-method-col {
  padding: var(--space-5) var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.about-method-col__head {
  font-size: var(--text-xs);
  color: var(--color-accent);
  text-transform: uppercase;
  letter-spacing: var(--tracking-micro);
}

.about-method-item__title {
  display: block;
  font-size: var(--text-sm);
  color: var(--color-text-primary);
  margin-bottom: 2px;
}

.about-method-item__desc {
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  line-height: 1.55;
}
</style>
