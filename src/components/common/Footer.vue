<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { Github } from 'lucide-vue-next'
import LogoMark from './LogoMark.vue'

// Git Last Updated 时间戳（vite define 注入）
const lastUpdated = __LAST_UPDATED__
const lastUpdatedDisplay = lastUpdated.substring(0, 10)

// Git Commit Hash（短 hash）
const gitCommit = __GIT_COMMIT__

const year = new Date().getFullYear()

// Sitemap 链接列表
const sitemap = [
  { label: '首页', to: '/' },
  { label: '项目', to: '/#projects' },
  { label: '能力', to: '/skills' },
  { label: '面试', to: '/interview' },
  { label: 'AI 实践', to: '/ai-practice' },
  { label: '简历', to: '/resume' },
  { label: '关于', to: '/about' },
]
</script>

<template>
  <footer class="footer">
    <div class="footer__inner container">
      <!-- 2 列布局（Sitemap + About） -->
      <div class="footer__main">
        <nav class="footer__col footer__sitemap" aria-label="站点导航">
          <p class="footer__col-title mono">// Sitemap</p>
          <ul class="footer__link-list">
            <li v-for="item in sitemap" :key="item.to">
              <RouterLink :to="item.to" class="footer__link">{{ item.label }}</RouterLink>
            </li>
          </ul>
        </nav>

        <div class="footer__col footer__about">
          <p class="footer__col-title mono">// About</p>
          <div class="footer__about-head">
            <LogoMark size="footer" />
            <p class="footer__about-name">赖睿轩</p>
          </div>
          <p class="footer__about-role">软件工程学生 · 后端开发 · 分布式系统</p>
          <a
            href="https://github.com/l535304334"
            target="_blank"
            rel="noopener noreferrer"
            class="footer__link footer__github"
            aria-label="GitHub"
          >
            <Github :size="16" :stroke-width="1.75" aria-hidden="true" />
            <span>GitHub</span>
          </a>
        </div>
      </div>

      <!-- 底部版权栏 + 最后更新时间戳 -->
      <div class="footer__bottom mono">
        <span class="footer__copyright">© {{ year }} 赖睿轩</span>
        <span class="footer__separator" aria-hidden="true">·</span>
        <span class="footer__updated">
          最后更新
          <time :datetime="lastUpdated">{{ lastUpdatedDisplay }}</time>
        </span>
        <span class="footer__separator" aria-hidden="true">·</span>
        <span class="footer__tech">Built with Vue 3 + TypeScript + Vite</span>
        <span class="footer__separator" aria-hidden="true">·</span>
        <span class="footer__commit">commit {{ gitCommit }}</span>
      </div>
    </div>
  </footer>
</template>

<style scoped>
/* System as Artifact — Footer
 * Kimi 网格背景 + 编辑级排版 + 发丝边分层 */
.footer {
  border-top: 1px solid var(--color-border);
  background-color: var(--color-bg);
  background-image:
    linear-gradient(to right, var(--grid-pattern-color) 1px, transparent 1px),
    linear-gradient(to bottom, var(--grid-pattern-color) 1px, transparent 1px);
  background-size: var(--grid-pattern-size) var(--grid-pattern-size);
  padding: var(--space-12) 0 var(--space-6);
  margin-top: auto;
}

.footer__inner {
  display: flex;
  flex-direction: column;
  gap: var(--space-10);
}

/* 2 列布局（Sitemap + About） */
.footer__main {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-12);
}

/* 列标题 — mono + 大写字距，Kimi 风格 */
.footer__col-title {
  font-size: var(--text-caption);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  margin-bottom: var(--space-4);
  font-weight: var(--font-weight-medium);
}

/* --- Sitemap --- */
.footer__link-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  gap: var(--space-2) var(--space-4);
}

/* --- About --- */
.footer__about-head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-1);
}

.footer__about-name {
  font-size: var(--text-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  margin: 0;
}

.footer__about-role {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
  margin-bottom: var(--space-4);
}

.footer__github {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
}

/* Underline Reveal — hover 时下划线从左展开 */
.footer__link {
  position: relative;
  display: inline-block;
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  text-decoration: none;
  letter-spacing: var(--tracking-body);
  transition: color var(--transition-fast);
}

.footer__link::after {
  content: '';
  position: absolute;
  left: 0;
  bottom: -2px;
  width: 100%;
  height: 1px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: left;
  transition: transform var(--transition-fast) var(--ease-out);
}

.footer__link:hover,
.footer__link:focus-visible {
  color: var(--color-text-primary);
}

.footer__link:hover::after,
.footer__link:focus-visible::after {
  transform: scaleX(1);
}

/* --- 底部版权栏 --- */
.footer__bottom {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
  font-size: var(--text-caption);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
  padding-top: var(--space-6);
  border-top: 1px solid var(--color-border);
}

.footer__separator {
  color: var(--color-text-muted);
  opacity: 0.5;
}

.footer__tech {
  color: var(--color-text-muted);
}

.footer__commit {
  color: var(--color-text-muted);
  opacity: 0.75;
}

/* 响应式 — 移动端单列 */
@media (max-width: 640px) {
  .footer__main {
    grid-template-columns: 1fr;
    gap: var(--space-8);
  }

  .footer__link-list {
    grid-template-columns: repeat(auto-fill, minmax(70px, 1fr));
  }

  .footer__bottom {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-1);
  }
}
</style>
