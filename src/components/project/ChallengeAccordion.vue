<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ProjectChallenge } from '@/types/project'
import MarkdownContent from '@/components/project/MarkdownContent.vue'

/**
 * ChallengeAccordion — 核心难点手风琴（v6 契约 §7）
 *
 * - 受控组件：`v-model` 绑定已展开的难点 id 数组，父组件负责初始展开 / 全部展开 / 重置。
 * - 内容始终保留在 DOM 中（`0fr → 1fr` 仅裁剪高度），打印时由 CSS 强制全部展开。
 * - 每张卡片含 问题 / 方案 / 结果 三块，分别用语义色块区分。
 */
const props = withDefaults(
  defineProps<{
    challenges: ProjectChallenge[]
    modelValue?: string[]
  }>(),
  {
    modelValue: () => [],
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
}>()

function isOpen(id: string): boolean {
  return props.modelValue.includes(id)
}

function toggle(id: string): void {
  const next = new Set(props.modelValue)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  // 保持与难点顺序一致的稳定数组
  emit(
    'update:modelValue',
    props.challenges.filter((challenge) => next.has(challenge.id)).map((challenge) => challenge.id),
  )
}

/* ===== 深链 #challenge-N：自动展开、滚动定位、闪烁一次 ===== */
const flashId = ref<string | null>(null)
let flashTimer: ReturnType<typeof setTimeout> | null = null
let copiedTimer: ReturnType<typeof setTimeout> | null = null
const copiedId = ref<string | null>(null)

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  )
}

function revealFromHash(): void {
  if (typeof window === 'undefined') return
  const raw = window.location.hash.replace(/^#/, '')
  if (!raw) return
  let id = raw
  try {
    id = decodeURIComponent(raw)
  } catch {
    // 保留原始 hash 作为 id 尝试匹配
  }
  if (!props.challenges.some((challenge) => challenge.id === id)) return

  if (!props.modelValue.includes(id)) {
    const next = new Set(props.modelValue)
    next.add(id)
    emit(
      'update:modelValue',
      props.challenges.filter((challenge) => next.has(challenge.id)).map((challenge) => challenge.id),
    )
  }

  if (flashTimer) clearTimeout(flashTimer)
  // 先点亮再滚动，reduced-motion 下 CSS 直接呈现终态高亮
  flashId.value = id
  nextTick(() => {
    const el = document.getElementById(id)
    el?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
    flashTimer = setTimeout(() => {
      flashId.value = null
      flashTimer = null
    }, 1400)
  })
}

async function copyChallengeLink(id: string): Promise<void> {
  const url = `${window.location.origin}${window.location.pathname}#${id}`
  let ok = false
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url)
      ok = true
    }
  } catch {
    ok = false
  }
  if (!ok) {
    try {
      const textarea = document.createElement('textarea')
      textarea.value = url
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      ok = document.execCommand('copy')
      document.body.removeChild(textarea)
    } catch {
      ok = false
    }
  }
  copiedId.value = ok ? id : null
  if (copiedTimer) clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => {
    copiedId.value = null
    copiedTimer = null
  }, 1800)
}

onMounted(() => {
  window.addEventListener('hashchange', revealFromHash)
  revealFromHash()
})

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', revealFromHash)
  if (flashTimer) clearTimeout(flashTimer)
  if (copiedTimer) clearTimeout(copiedTimer)
})

watch(
  () => props.challenges.map((challenge) => challenge.id).join('|'),
  () => revealFromHash(),
)
</script>

<template>
  <div class="challenge-list">
    <article
      v-for="challenge in challenges"
      :id="challenge.id"
      :key="challenge.id"
      class="challenge-card"
      :class="{ 'is-open': isOpen(challenge.id), 'is-flash': flashId === challenge.id }"
    >
      <h3 class="challenge-card__heading">
        <button
          :id="`${challenge.id}-toggle`"
          type="button"
          class="challenge-card__toggle"
          :aria-expanded="isOpen(challenge.id) ? 'true' : 'false'"
          :aria-controls="`${challenge.id}-body`"
          @click="toggle(challenge.id)"
        >
          <span class="challenge-card__num mono">{{ challenge.number }}</span>
          <span class="challenge-card__title">{{ challenge.title }}</span>
          <span v-if="challenge.badge" class="challenge-badge">{{ challenge.badge }}</span>
          <span class="challenge-card__icon no-print" aria-hidden="true">
            {{ isOpen(challenge.id) ? '−' : '+' }}
          </span>
        </button>
      </h3>

      <div
        :id="`${challenge.id}-body`"
        class="challenge-card__body"
        role="region"
        :aria-labelledby="`${challenge.id}-toggle`"
        :inert="!isOpen(challenge.id)"
      >
        <div class="challenge-card__inner">
          <div class="challenge-card__content">
            <div class="challenge-card__tools no-print">
              <button
                type="button"
                class="challenge-copy"
                :aria-label="`复制此难点链接：${challenge.title}`"
                @click="copyChallengeLink(challenge.id)"
              >
                {{ copiedId === challenge.id ? '链接已复制' : '复制此难点链接' }}
              </button>
            </div>
            <div class="challenge-part challenge-part--problem">
              <span class="challenge-part__label">约束现场 · PROBLEM</span>
              <div class="challenge-part__content">
                <MarkdownContent :html="challenge.problemHtml" />
              </div>
            </div>
            <div class="challenge-part challenge-part--solution">
              <span class="challenge-part__label">解法机制 · SOLUTION</span>
              <div class="challenge-part__content">
                <MarkdownContent :html="challenge.solutionHtml" />
              </div>
            </div>
            <div class="challenge-part challenge-part--result">
              <span class="challenge-part__label">实测结果 · OUTCOME</span>
              <div class="challenge-part__content">
                <MarkdownContent :html="challenge.resultHtml" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  </div>
</template>

<style scoped>
.challenge-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.challenge-card {
  background-color: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
  scroll-margin-top: 5.5rem;
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.challenge-card.is-open {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-card, 0 10px 30px -18px rgba(25, 24, 21, 0.35));
}

.challenge-card.is-flash {
  animation: challengeFlash 1.2s ease-out 1;
}

@keyframes challengeFlash {
  0% {
    border-color: var(--color-accent);
    box-shadow: 0 0 0 3px var(--color-accent-border);
  }

  55% {
    border-color: var(--color-accent);
    box-shadow: 0 0 0 1px var(--color-accent-border);
  }

  100% {
    border-color: var(--color-border-strong);
    box-shadow: var(--shadow-card, 0 10px 30px -18px rgba(25, 24, 21, 0.35));
  }
}

.challenge-card__heading {
  margin: 0;
  font-size: inherit;
  font-weight: inherit;
}

.challenge-card__toggle {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  grid-template-areas: 'num title badge icon';
  align-items: center;
  gap: 6px var(--space-3);
  width: 100%;
  padding: var(--space-4) var(--space-5);
  border: 0;
  background-color: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
  transition: background-color var(--transition-fast);
}

.challenge-card__toggle:hover {
  background-color: var(--color-surface);
}

.challenge-card__toggle:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: -2px;
  border-radius: var(--radius-md);
}

.challenge-card__num {
  grid-area: num;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.9rem;
  height: 1.5rem;
  padding: 0 6px;
  border-radius: var(--radius-xs);
  background-color: var(--color-accent-subtle);
  border: 1px solid var(--color-accent-border);
  color: var(--color-accent);
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.04em;
  flex-shrink: 0;
}

.challenge-card__title {
  grid-area: title;
  min-width: 0;
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  line-height: 1.45;
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.challenge-badge {
  grid-area: badge;
  justify-self: end;
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: 9999px;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  font-size: 11px;
  font-weight: var(--font-weight-medium);
  line-height: 1.5;
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.challenge-card__icon {
  grid-area: icon;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 9999px;
  border: 1px solid var(--color-border-strong);
  color: var(--color-text-secondary);
  font-size: 0.95rem;
  line-height: 1;
  flex-shrink: 0;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast),
    border-color var(--transition-fast);
}

.challenge-card.is-open .challenge-card__icon {
  background-color: var(--color-ink);
  border-color: var(--color-ink);
  color: var(--color-ink-contrast);
}

.challenge-card__body {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--duration-spring, 420ms) var(--ease-spring-soft, cubic-bezier(0.22, 1, 0.36, 1));
}

.challenge-card.is-open .challenge-card__body {
  grid-template-rows: 1fr;
}

.challenge-card__inner {
  min-height: 0;
  overflow: hidden;
}

.challenge-card__content {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: 0 var(--space-5) var(--space-5);
}

.challenge-card__tools {
  display: flex;
  justify-content: flex-end;
  margin-bottom: calc(var(--space-1) * -1);
}

.challenge-copy {
  display: inline-flex;
  align-items: center;
  height: 1.75rem;
  padding: 0 10px;
  border-radius: 9999px;
  border: 1px solid var(--color-border);
  background-color: var(--color-bg);
  color: var(--color-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: var(--font-weight-medium);
  line-height: 1;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.challenge-copy:hover {
  border-color: var(--color-accent-border);
  color: var(--color-accent);
  background-color: var(--color-accent-subtle);
}

.challenge-copy:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.challenge-part {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: var(--space-4);
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--color-border-strong);
  background-color: var(--color-bg);
}

.challenge-part--problem {
  background-color: var(--color-danger-bg, rgba(154, 63, 47, 0.1));
  border-color: var(--color-danger-border, rgba(154, 63, 47, 0.35));
  border-left-color: var(--color-danger, #9a3f2f);
}

.challenge-part--solution {
  background-color: var(--color-surface);
  border-color: var(--color-border);
  border-left-color: var(--color-ink);
}

.challenge-part--result {
  background-color: var(--color-accent-subtle);
  border-color: var(--color-accent-border);
  border-left-color: var(--color-accent);
}

.challenge-part__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.08em;
  line-height: 1.4;
  color: var(--color-text-secondary);
}

.challenge-part__label::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background-color: currentColor;
  flex-shrink: 0;
}

.challenge-part--problem .challenge-part__label {
  color: var(--color-danger, #9a3f2f);
}

.challenge-part--solution .challenge-part__label {
  color: var(--color-text-primary);
}

.challenge-part--result .challenge-part__label {
  color: var(--color-accent);
}

.challenge-part__content {
  min-width: 0;
}

.challenge-part__content :deep(.prose) {
  font-size: var(--text-sm);
  line-height: 1.75;
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.challenge-part__content :deep(.prose > :first-child) {
  margin-top: 0;
}

.challenge-part__content :deep(.prose > :last-child) {
  margin-bottom: 0;
}

.challenge-part__content :deep(.prose p) {
  margin-bottom: var(--space-3);
}

.challenge-part__content :deep(.prose p:last-child) {
  margin-bottom: 0;
}

.challenge-part__content :deep(.prose strong) {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.challenge-part__content :deep(.prose table) {
  margin: var(--space-3) 0;
  background-color: var(--color-card);
}

.challenge-part__content :deep(.prose :not(pre) > code) {
  background-color: var(--color-card);
}

@media (max-width: 640px) {
  .challenge-card__toggle {
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas:
      'num title icon'
      'badge badge badge';
    row-gap: 8px;
    padding: var(--space-3) var(--space-4);
  }

  .challenge-badge {
    justify-self: start;
    white-space: normal;
    overflow: visible;
  }

  .challenge-card__content {
    padding: 0 var(--space-4) var(--space-4);
  }

  .challenge-part {
    padding: var(--space-3);
  }
}

@media (prefers-reduced-motion: reduce) {
  .challenge-card,
  .challenge-card__toggle,
  .challenge-card__icon,
  .challenge-card__body {
    transition: none;
  }

  .challenge-card.is-flash {
    animation: none;
    border-color: var(--color-accent);
    box-shadow: 0 0 0 2px var(--color-accent-border);
  }
}

@media print {
  .challenge-card {
    break-inside: avoid;
    border-color: #d4d4d4 !important;
    background-color: #ffffff !important;
    box-shadow: none !important;
  }

  .challenge-card__body {
    grid-template-rows: 1fr !important;
  }

  .challenge-card__icon {
    display: none !important;
  }

  .challenge-card__tools {
    display: none !important;
  }

  .challenge-card__toggle {
    padding-bottom: var(--space-2) !important;
  }

  .challenge-part {
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
    border-left-color: #555555 !important;
    break-inside: avoid;
  }

  .challenge-part--problem .challenge-part__label {
    color: #111111 !important;
  }

  .challenge-part__content :deep(.prose),
  .challenge-part__content :deep(.prose strong) {
    color: #111111 !important;
  }
}
</style>
