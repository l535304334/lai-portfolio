<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { interviewCategories } from 'virtual:interview-content'
import { useScrollReveal } from '@/composables/useScrollReveal'
import InterviewCategory from '@/components/interview/InterviewCategory.vue'

// Phase 1: Scroll Reveal — interview header + categories stagger
const { target: interviewHeader } = useScrollReveal()
const { target: interviewList } = useScrollReveal()

const totalQuestions = interviewCategories.reduce(
  (sum, cat) => sum + cat.questions.length,
  0,
)

// 画布 interview-redesign.html 对齐 — sticky 分类导航
// 短标签映射（画布用短名，非 frontmatter.title 全名）
const SHORT_LABELS: Record<string, string> = {
  'jiangnan-travel': '江南出行',
  'love-letter': '两地书 Love',
  'exam-system': '医学考试系统',
  general: '通用问题',
}

const navItems = interviewCategories.map((cat) => ({
  slug: cat.slug,
  label: SHORT_LABELS[cat.slug] ?? cat.title,
  count: cat.questions.length,
}))

// Scroll spy — IntersectionObserver 追踪当前可见分类
const activeSlug = ref(interviewCategories[0]?.slug ?? '')
let observer: IntersectionObserver | null = null

/**
 * v4.1 每题锚点深链：hash 指向某题（{slug}-q{n}）时自动展开并定位。
 * 覆盖两个入口：初次进入（onMounted）与页内点击直达链接（hashchange）。
 */
function openQuestionFromHash() {
  const id = decodeURIComponent(window.location.hash.slice(1))
  if (!id) return
  const el = document.getElementById(id)
  if (el instanceof HTMLDetailsElement) {
    el.open = true
    el.scrollIntoView({ block: 'start' })
  }
}

onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          activeSlug.value = entry.target.id
        }
      }
    },
    { rootMargin: '-25% 0px -65% 0px' },
  )
  for (const cat of interviewCategories) {
    const el = document.getElementById(cat.slug)
    if (el) observer?.observe(el)
  }

  openQuestionFromHash()
  window.addEventListener('hashchange', openQuestionFromHash)
})

onUnmounted(() => {
  observer?.disconnect()
  window.removeEventListener('hashchange', openQuestionFromHash)
})
</script>

<template>
  <div class="page interview">
    <div class="container container--narrow">
      <header ref="interviewHeader" class="page__header interview__header" data-reveal-direction="up">
        <p class="page__eyebrow mono">// 面试准备</p>
        <h1 class="page__title">面试准备</h1>
        <p class="page__subtitle">
          基于三个真实项目 · {{ totalQuestions }} 道问题 · 点击展开查看回答思路
        </p>
      </header>
    </div>

    <!-- Sticky 分类导航 — 画布 interview-redesign.html 对齐
         纯 CSS sticky + backdrop-blur，scroll spy 追踪 active 分类 -->
    <nav class="interview__cat-nav" aria-label="面试分类导航">
      <div class="container container--narrow">
        <div class="interview__cat-nav-inner">
          <a
            v-for="item in navItems"
            :key="item.slug"
            :href="`#${item.slug}`"
            class="interview__cat-btn"
            :class="{ 'is-active': activeSlug === item.slug }"
          >
            <span
              class="interview__cat-dot"
              :class="`interview__cat-dot--${item.slug}`"
              aria-hidden="true"
            ></span>
            <span class="interview__cat-label">{{ item.label }}</span>
            <span class="interview__cat-count">{{ item.count }}</span>
          </a>
        </div>
      </div>
    </nav>

    <div class="container container--narrow">
      <div ref="interviewList" class="interview__list" data-stagger-group>
        <InterviewCategory
          v-for="(category, i) in interviewCategories"
          :key="category.slug"
          :category="category"
          :data-stagger-index="i"
        />
      </div>

      <!-- 画布 footer 对齐 -->
      <footer class="interview__footer">
        每道问题都有真实项目作为答案的证据
      </footer>
    </div>
  </div>
</template>

<style scoped>
/* Sticky 分类导航 — 画布 interview-redesign.html 对齐
 * backdrop-blur + border-bottom + 横向滚动（移动端） */
.interview__cat-nav {
  position: sticky;
  top: var(--nav-height);
  z-index: 50;
  background: color-mix(in srgb, var(--color-bg) 86%, transparent);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--color-border);
}

.interview__cat-nav-inner {
  display: flex;
  gap: var(--space-2);
  flex-wrap: nowrap;
  overflow-x: auto;
  padding: var(--space-3) 0;
  scrollbar-width: none;
}

.interview__cat-nav-inner::-webkit-scrollbar {
  display: none;
}

.interview__cat-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  background: var(--color-bg);
  text-decoration: none;
  white-space: nowrap;
  transition:
    color var(--transition-fast) var(--ease-out),
    border-color var(--transition-fast) var(--ease-out),
    box-shadow var(--transition-fast) var(--ease-out);
}

.interview__cat-btn:hover {
  color: var(--color-text-primary);
  border-color: var(--color-text-muted);
}

.interview__cat-btn.is-active {
  border-color: var(--color-accent-mark);
  box-shadow: 0 0 0 1px var(--color-accent-mark);
  color: var(--color-accent);
}

.interview__cat-btn.is-active .interview__cat-count {
  color: var(--color-accent);
}

/* 分类色点 — 复用 InterviewCategory 色系 token */
.interview__cat-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: var(--radius-pill);
  flex: 0 0 auto;
  box-sizing: border-box;
}

.interview__cat-dot--jiangnan-travel {
  background-color: var(--color-interview-jiangnan);
}

.interview__cat-dot--love-letter {
  background-color: var(--color-interview-love);
}

.interview__cat-dot--exam-system {
  background-color: var(--color-interview-exam);
}

.interview__cat-dot--general {
  background-color: var(--color-interview-general);
}

.interview__cat-count {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

/* Footer — 画布对齐 */
.interview__footer {
  margin-top: var(--space-14);
  padding: var(--space-6) 0 var(--space-16);
  border-top: 1px solid var(--color-border);
  text-align: center;
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
}

/* Phase 1: Interview categories 使用松散 stagger（120ms），适合大内容块节奏 */
.interview__list {
  --stagger-step: var(--stagger-step-loose);
}

@media (prefers-reduced-motion: reduce) {
  .interview__cat-btn {
    transition: none;
  }
}
</style>
