<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Check, Copy } from 'lucide-vue-next'
import { useCommandBar } from '@/composables/useCommandBar'
import { useSound } from '@/composables/useSound'
import { SELF_PROMO_TEXT } from '@/data/self-promo'
import LogoMark from './LogoMark.vue'

const EMAIL = '535304334@qq.com'
const lastUpdated = __LAST_UPDATED__.substring(0, 10)

const copied = ref<'email' | 'promo' | null>(null)
let copyTimer: number | null = null

const { open: openCommandBar } = useCommandBar()
const { playSound } = useSound()

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

async function copyText(text: string, target: 'email' | 'promo') {
  if (copyTimer !== null) {
    window.clearTimeout(copyTimer)
    copyTimer = null
  }
  try {
    await navigator.clipboard.writeText(text)
    copied.value = target
    playSound('copy')
    copyTimer = window.setTimeout(() => {
      copied.value = null
      copyTimer = null
    }, 1500)
  } catch {
    copied.value = null
  }
}

function copyEmail(): Promise<void> {
  return copyText(EMAIL, 'email')
}

function copyPromo(): Promise<void> {
  return copyText(SELF_PROMO_TEXT, 'promo')
}

onUnmounted(() => {
  if (copyTimer !== null) {
    window.clearTimeout(copyTimer)
    copyTimer = null
  }
})
</script>

<template>
  <footer class="footer">
    <div class="container footer__inner">
      <div class="footer__brand">
        <div class="footer__links">
          <LogoMark size="footer" />

          <button
            type="button"
            class="footer__btn"
            :class="{ 'is-copied': copied === 'email' }"
            :aria-label="`点击复制邮箱 ${EMAIL}`"
            :title="`点击复制邮箱 ${EMAIL}`"
            @click="copyEmail"
          >
            <span class="footer__btn-stack">
              <span
                class="footer__btn-item"
                :class="{ 'is-hidden': copied === 'email' }"
                aria-hidden="true"
              >
                <Copy :size="13" :stroke-width="2" aria-hidden="true" />
                {{ EMAIL }}
              </span>
              <span
                class="footer__btn-item"
                :class="{ 'is-hidden': copied !== 'email' }"
                aria-hidden="true"
              >
                <Check :size="13" :stroke-width="2" aria-hidden="true" />
                已复制邮箱
              </span>
            </span>
          </button>

          <span class="footer__sep" aria-hidden="true">·</span>
          <a
            class="footer__link plain-link"
            href="https://github.com/l535304334"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          <span class="footer__sep" aria-hidden="true">·</span>
          <RouterLink to="/resume" class="footer__link plain-link">简历</RouterLink>
          <span class="footer__sep" aria-hidden="true">·</span>
          <button
            type="button"
            class="footer__action footer__promo"
            :class="{ 'is-copied': copied === 'promo' }"
            :aria-label="copied === 'promo' ? '已复制 100 字自荐语' : '复制 100 字自荐语'"
            :title="SELF_PROMO_TEXT"
            @click="copyPromo"
          >
            <span class="footer__btn-stack">
              <span
                class="footer__btn-item"
                :class="{ 'is-hidden': copied === 'promo' }"
                aria-hidden="true"
              >
                <Copy :size="12" :stroke-width="2" aria-hidden="true" />
                复制 100 字自荐语
              </span>
              <span
                class="footer__btn-item"
                :class="{ 'is-hidden': copied !== 'promo' }"
                aria-hidden="true"
              >
                <Check :size="12" :stroke-width="2" aria-hidden="true" />
                已复制自荐语
              </span>
            </span>
          </button>
        </div>

        <p class="footer__colophon mono" data-colophon>Vue 3 · TypeScript · 0 UI 框架 · 3 运行时依赖 · 683+ 门禁 · v7.0</p>
      </div>

      <div class="footer__meta">
        <span class="footer__date mono">构建于 {{ lastUpdated }}</span>
        <button
          type="button"
          class="footer__action"
          title="回到首屏"
          @click="scrollToTop"
        >
          ↑ 回到首屏
        </button>
        <button
          type="button"
          class="footer__kbd-btn"
          aria-label="检索页面、技术证据与演练（Ctrl 或 Command K）"
          title="检索页面、技术证据与演练（Ctrl / ⌘ K）"
          @click="openCommandBar"
        >
          <kbd class="kbd">⌘/Ctrl K</kbd>
          <span class="footer__kbd-label">检索</span>
        </button>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  margin-top: var(--space-16);
}

.footer__inner {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-6) 0 var(--space-8);
  border-top: 1px solid var(--color-border);
}

.footer__brand {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.footer__links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.footer__btn {
  display: inline-flex;
  align-items: center;
  min-width: 8.75rem;
  height: 1.75rem;
  padding: 0 8px;
  border-radius: var(--radius-xs);
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.footer__btn:hover {
  color: var(--color-accent);
  background-color: var(--color-accent-subtle);
}

.footer__btn.is-copied {
  color: var(--color-accent);
}

.footer__btn-stack {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.footer__btn-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  transition: opacity var(--transition-fast);
}

.footer__btn-item.is-hidden {
  visibility: hidden;
  opacity: 0;
}

.footer__sep {
  color: var(--color-border-strong);
  user-select: none;
}

.footer__link {
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  transition: color var(--transition-fast);
}

.footer__link:hover {
  color: var(--color-accent);
}

.footer__colophon {
  color: var(--color-text-muted);
  font-size: 10px;
  line-height: 1.7;
  letter-spacing: 0.01em;
}

.footer__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
  margin-left: auto;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.footer__date {
  white-space: nowrap;
}

.footer__action {
  display: inline-flex;
  align-items: center;
  height: 1.75rem;
  padding: 0 8px;
  border-radius: var(--radius-xs);
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
  white-space: nowrap;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.footer__action:hover {
  color: var(--color-accent);
  background-color: var(--color-accent-subtle);
}

.footer__action.is-copied {
  color: var(--color-accent);
}

.footer__promo {
  min-width: 8.75rem;
  justify-content: flex-start;
  font-size: var(--text-xs);
}

.footer__kbd-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  border-radius: var(--radius-xs);
  transition: opacity var(--transition-fast);
}

.footer__kbd-btn:hover {
  opacity: 0.75;
}

.footer__kbd-label {
  white-space: nowrap;
}

@media (max-width: 640px) {
  .footer {
    margin-top: var(--space-12);
  }

  .footer__inner {
    gap: var(--space-3);
    padding: var(--space-5) 0 var(--space-6);
  }

  .footer__meta {
    margin-left: 0;
    gap: 6px 10px;
  }
}

@media (max-width: 400px) {
  .footer__links {
    gap: 6px;
  }

  .footer__btn {
    min-width: 8rem;
  }

  .footer__colophon {
    font-size: 9.5px;
    letter-spacing: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .footer__btn,
  .footer__btn-item,
  .footer__link,
  .footer__action,
  .footer__kbd-btn {
    transition: none;
  }
}
</style>
