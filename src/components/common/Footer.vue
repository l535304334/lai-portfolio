<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Check, Copy } from 'lucide-vue-next'
import LogoMark from './LogoMark.vue'

const EMAIL = '535304334@qq.com'
const lastUpdated = __LAST_UPDATED__.substring(0, 10)
const copied = ref(false)
let copyTimer: number | null = null

async function copyEmail() {
  if (copyTimer !== null) {
    window.clearTimeout(copyTimer)
    copyTimer = null
  }
  try {
    await navigator.clipboard.writeText(EMAIL)
    copied.value = true
    copyTimer = window.setTimeout(() => {
      copied.value = false
      copyTimer = null
    }, 1500)
  } catch {
    copied.value = false
  }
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
      <div class="footer__links">
        <LogoMark size="footer" />
        <button
          type="button"
          class="footer__btn"
          title="点击复制邮箱"
          aria-label="点击复制邮箱 535304334@qq.com"
          @click="copyEmail"
        >
          <span class="footer__btn-stack">
            <span class="footer__btn-item" :class="{ 'is-hidden': copied }" :aria-hidden="copied">{{ EMAIL }}</span>
            <span class="footer__btn-item" :class="{ 'is-hidden': !copied }" :aria-hidden="!copied">已复制邮箱</span>
          </span>
          <Check v-if="copied" :size="12" :stroke-width="2.2" aria-hidden="true" />
          <Copy v-else :size="12" :stroke-width="1.8" aria-hidden="true" />
        </button>
        <span class="footer__sep" aria-hidden="true">·</span>
        <a
          href="https://github.com/l535304334"
          target="_blank"
          rel="noopener noreferrer"
          class="footer__link plain-link"
        >
          GitHub
        </a>
        <span class="footer__sep" aria-hidden="true">·</span>
        <RouterLink to="/resume" class="footer__link plain-link">简历</RouterLink>
      </div>
      <span class="footer__date mono">更新于 {{ lastUpdated }}</span>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  margin-top: var(--space-16);
  padding-bottom: var(--space-10);
}

.footer__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
  padding-top: var(--space-6);
  border-top: 1px solid var(--color-border-strong);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.footer__links {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.footer__link,
.footer__btn {
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  transition: color var(--transition-fast);
}

.footer__btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 8.75rem;
}

.footer__btn-stack {
  display: inline-grid;
  place-items: center start;
}

.footer__btn-item {
  grid-area: 1 / 1;
}

.footer__btn-item.is-hidden {
  visibility: hidden;
}

.footer__link:hover,
.footer__btn:hover {
  color: var(--color-accent);
}

.footer__sep {
  color: var(--color-border-strong);
}

.footer__date {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
</style>
