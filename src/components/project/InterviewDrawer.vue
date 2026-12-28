<script setup lang="ts">
import { ref } from 'vue'
import type { InterviewQa } from '@/types/project'

/**
 * InterviewDrawer — 面试追问抽屉（v8）
 *
 * - 默认全部收起；收起时问题下方直接给出 tldr 一句话结论（≤18 字）。
 * - 按钮原生键盘可达，aria-expanded / aria-controls 关联答案区域。
 * - 展开后显示「答法」「诚实边界」（以及可选追问），不虚构指标。
 */
const props = withDefaults(
  defineProps<{
    qas: InterviewQa[]
    startIndex?: number
  }>(),
  {
    startIndex: 1,
  },
)

const openItems = ref<number[]>([])

function isOpen(index: number): boolean {
  return openItems.value.includes(index)
}

function toggle(index: number): void {
  const next = new Set(openItems.value)
  if (next.has(index)) next.delete(index)
  else next.add(index)
  openItems.value = Array.from(next).sort((a, b) => a - b)
}

function numberLabel(index: number): string {
  return String(props.startIndex + index).padStart(2, '0')
}
</script>

<template>
  <div class="interview-list">
    <article
      v-for="(qa, index) in qas"
      :id="`interview-${numberLabel(index)}`"
      :key="qa.question"
      class="interview-card"
      :class="{ 'is-open': isOpen(index) }"
    >
      <h3 class="interview-card__heading">
        <button
          :id="`interview-${numberLabel(index)}-toggle`"
          type="button"
          class="interview-card__toggle"
          :class="{ 'has-tldr': !!qa.tldr }"
          :aria-expanded="isOpen(index) ? 'true' : 'false'"
          :aria-controls="`interview-${numberLabel(index)}-body`"
          @click="toggle(index)"
        >
          <span class="interview-card__num mono">追问 {{ numberLabel(index) }}</span>
          <span class="interview-card__question">{{ qa.question }}</span>
          <span
            v-if="qa.tldr"
            class="interview-card__tldr"
            data-interview-tldr
          >
            <span class="brief-kicker interview-card__tldr-tag">TL;DR</span>
            <span class="interview-card__tldr-text">{{ qa.tldr }}</span>
          </span>
          <span class="interview-card__icon no-print" aria-hidden="true">
            {{ isOpen(index) ? '−' : '+' }}
          </span>
        </button>
      </h3>

      <div
        :id="`interview-${numberLabel(index)}-body`"
        class="interview-card__body"
        role="region"
        :aria-labelledby="`interview-${numberLabel(index)}-toggle`"
        :inert="!isOpen(index)"
      >
        <div class="interview-card__inner">
          <div class="interview-card__content">
            <div class="interview-block interview-block--answer">
              <span class="interview-block__label">答法</span>
              <p class="interview-block__text">{{ qa.answer }}</p>
            </div>
            <div v-if="qa.boundary" class="interview-block interview-block--boundary">
              <span class="interview-block__label">诚实边界</span>
              <p class="interview-block__text">{{ qa.boundary }}</p>
            </div>
            <div v-if="qa.followUp" class="interview-block interview-block--followup">
              <span class="interview-block__label">可继续追问</span>
              <p class="interview-block__text">{{ qa.followUp }}</p>
            </div>
          </div>
        </div>
      </div>
    </article>
  </div>
</template>

<style scoped>
.interview-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.interview-card {
  min-width: 0;
  background-color: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
  scroll-margin-top: 5.5rem;
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.interview-card.is-open {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-card, 0 10px 30px -18px rgba(25, 24, 21, 0.35));
}

.interview-card__heading {
  margin: 0;
  font-size: inherit;
  font-weight: inherit;
}

.interview-card__toggle {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  grid-template-areas: 'num question icon';
  align-items: center;
  gap: 6px var(--space-3);
  width: 100%;
  padding: 12px var(--space-4);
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

.interview-card__toggle.has-tldr {
  grid-template-areas:
    'num question icon'
    'num tldr icon';
  align-items: start;
}

.interview-card__toggle:hover {
  background-color: var(--color-surface);
}

.interview-card__toggle:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: -2px;
  border-radius: var(--radius-md);
}

.interview-card__num {
  grid-area: num;
  justify-self: start;
  flex-shrink: 0;
  padding: 2px 8px;
  border-radius: var(--radius-xs);
  background-color: var(--color-accent-subtle);
  border: 1px solid var(--color-accent-border);
  color: var(--color-accent);
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.02em;
  line-height: 1.5;
  white-space: nowrap;
}

.interview-card__toggle.has-tldr .interview-card__num,
.interview-card__toggle.has-tldr .interview-card__icon {
  margin-top: 1px;
}

.interview-card__question {
  grid-area: question;
  min-width: 0;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  line-height: 1.5;
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

/* 一句话结论：贴在问题下方的暖铜竖线 + 小标，收起即可扫到判断 */
.interview-card__tldr {
  grid-area: tldr;
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  padding-left: 8px;
  border-left: 2px solid var(--color-brief);
}

.interview-card__tldr-tag {
  flex-shrink: 0;
  font-size: 9.5px;
  letter-spacing: 0.08em;
  line-height: 1.6;
}

.interview-card__tldr-text {
  min-width: 0;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  line-height: 1.55;
  color: var(--color-brief-ink);
  overflow-wrap: anywhere;
}

.interview-card__icon {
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

.interview-card.is-open .interview-card__icon {
  background-color: var(--color-ink);
  border-color: var(--color-ink);
  color: var(--color-ink-contrast);
}

.interview-card__body {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--duration-spring, 420ms) var(--ease-spring-soft, cubic-bezier(0.22, 1, 0.36, 1));
}

.interview-card.is-open .interview-card__body {
  grid-template-rows: 1fr;
}

.interview-card__inner {
  min-height: 0;
  overflow: hidden;
}

.interview-card__content {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px var(--space-4) var(--space-4);
  border-top: 1px solid var(--color-border);
}

.interview-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 9px var(--space-3);
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--color-border-strong);
  background-color: var(--color-bg);
}

.interview-block--answer {
  background-color: var(--color-surface);
  border-left-color: var(--color-ink);
}

.interview-block--boundary {
  background-color: var(--color-danger-bg, rgba(154, 63, 47, 0.1));
  border-color: var(--color-danger-border, rgba(154, 63, 47, 0.35));
  border-left-color: var(--color-danger, #9a3f2f);
}

.interview-block--followup {
  background-color: var(--color-accent-subtle);
  border-color: var(--color-accent-border);
  border-left-color: var(--color-accent);
}

.interview-block__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.08em;
  line-height: 1.5;
  color: var(--color-text-secondary);
}

.interview-block__label::before {
  content: '';
  width: 5px;
  height: 5px;
  border-radius: 9999px;
  background-color: currentColor;
  flex-shrink: 0;
}

.interview-block--boundary .interview-block__label {
  color: var(--color-danger, #9a3f2f);
}

.interview-block--followup .interview-block__label {
  color: var(--color-accent);
}

.interview-block__text {
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.68;
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
  white-space: pre-line;
}

@media (max-width: 640px) {
  .interview-card__toggle {
    gap: 5px 8px;
    padding: 10px var(--space-3);
  }

  .interview-card__content {
    padding: 8px var(--space-3) var(--space-3);
  }

  .interview-block {
    padding: 8px 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .interview-card,
  .interview-card__toggle,
  .interview-card__icon,
  .interview-card__body {
    transition: none;
  }
}

@media print {
  .interview-card {
    break-inside: avoid;
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
    box-shadow: none !important;
  }

  .interview-card__body {
    grid-template-rows: 1fr !important;
  }

  .interview-card__icon {
    display: none !important;
  }

  .interview-card__toggle {
    padding-bottom: var(--space-2) !important;
  }

  .interview-card__content {
    border-top-color: #d4d4d4 !important;
  }

  .interview-block {
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
    border-left-color: #555555 !important;
    break-inside: avoid;
  }

  .interview-block__text,
  .interview-card__question {
    color: #111111 !important;
  }

  .interview-card__tldr {
    border-left-color: #555555 !important;
  }

  .interview-card__tldr-tag,
  .interview-card__tldr-text {
    color: #111111 !important;
  }

  .interview-block__label {
    color: #333333 !important;
  }
}
</style>
