<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import LogoMark from './LogoMark.vue'

const EMAIL = '535304334@qq.com'
const lastUpdated = __LAST_UPDATED__.substring(0, 10)
const copied = ref(false)

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(EMAIL)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 1500)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <footer class="footer">
    <div class="container footer__inner">
      <div class="footer__links">
        <LogoMark size="footer" />
        <button type="button" class="footer__btn" @click="copyEmail">
          {{ copied ? '已复制邮箱' : EMAIL }}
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
