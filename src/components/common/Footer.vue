<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { Github, Mail } from 'lucide-vue-next'
import LogoMark from './LogoMark.vue'

const lastUpdated = __LAST_UPDATED__
const lastUpdatedDisplay = lastUpdated.substring(0, 10)
const gitCommit = __GIT_COMMIT__
const year = new Date().getFullYear()

const sitemap = [
  { label: '首页', to: '/' },
  { label: '项目', to: '/#projects' },
  { label: 'AI 与开源', to: '/ai-engineering' },
  { label: '技术栈', to: '/#stack' },
  { label: '简历', to: '/resume' },
  { label: '关于', to: '/about' },
]
</script>

<template>
  <footer class="footer bg-grid">
    <div class="footer__inner container">
      <div class="footer__main">
        <div class="footer__brand">
          <div class="footer__head">
            <LogoMark size="footer" />
            <span class="footer__name">赖睿轩</span>
          </div>
          <p class="footer__role">
            南昌大学软件工程（2027 届春招）· Java 后端 / 全栈 / AI 应用落地
          </p>
          <div class="footer__links">
            <a
              href="https://github.com/l535304334"
              target="_blank"
              rel="noopener noreferrer"
              class="footer__social"
            >
              <Github :size="15" aria-hidden="true" />
              <span>GitHub</span>
            </a>
            <a href="mailto:535304334@qq.com" class="footer__social">
              <Mail :size="15" aria-hidden="true" />
              <span>535304334@qq.com</span>
            </a>
          </div>
        </div>

        <nav class="footer__nav" aria-label="页脚导航">
          <p class="footer__col-title mono">// Navigation</p>
          <ul class="footer__list">
            <li v-for="item in sitemap" :key="item.to">
              <RouterLink :to="item.to" class="footer__link link-underline">
                {{ item.label }}
              </RouterLink>
            </li>
          </ul>
        </nav>
      </div>

      <div class="footer__bottom mono">
        <span>© {{ year }} 赖睿轩</span>
        <span aria-hidden="true">·</span>
        <span>Updated <time :datetime="lastUpdated">{{ lastUpdatedDisplay }}</time></span>
        <span aria-hidden="true">·</span>
        <span>Vue 3 + TS + Vite</span>
        <span aria-hidden="true">·</span>
        <span>commit {{ gitCommit }}</span>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  border-top: 1px solid var(--color-border);
  background-color: var(--color-bg);
  padding: var(--space-12) 0 var(--space-6);
  margin-top: auto;
}

.footer__inner {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

.footer__main {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: var(--space-10);
}

.footer__head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.footer__name {
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.footer__role {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--space-4);
  max-width: 28rem;
}

.footer__links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
}

.footer__social {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
}

.footer__social:hover {
  color: var(--color-accent);
}

.footer__col-title {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: var(--tracking-micro);
  margin-bottom: var(--space-3);
}

.footer__list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2) var(--space-6);
}

.footer__link {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
}

.footer__link:hover {
  color: var(--color-text-primary);
}

.footer__bottom {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
  padding-top: var(--space-5);
  border-top: 1px solid var(--color-border);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

@media (max-width: 640px) {
  .footer__main {
    grid-template-columns: 1fr;
    gap: var(--space-8);
  }
}
</style>
