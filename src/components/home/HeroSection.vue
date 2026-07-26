<script setup lang="ts">
import { ArrowRight, ArrowDown, Github } from 'lucide-vue-next'
import { useScrollReveal } from '@/composables/useScrollReveal'
// Hero 代码片段构建时预渲染 HTML（virtual:hero-snippet 虚拟模块）
// 必须构建时预渲染，禁止运行时调用 Shiki（避免 WASM 下载威胁 LCP）
import heroSnippetHtml from 'virtual:hero-snippet'

interface HeroStat {
  value: string
  label: string
}

// Hero stats 传递「我是什么人」而非项目指标
const stats: HeroStat[] = [
  { value: '3', label: '完整项目' },
  { value: '4', label: '周企业实习' },
  { value: '408', label: '考研方向' },
  { value: '0', label: 'UI 框架依赖' },
]

// 仅 stats grid 应用 Scroll Reveal（stagger group）
// Hero 首屏核心内容（eyebrow / title / subtitle / actions / snippet）不应用，避免影响 LCP
const { target: statsGrid } = useScrollReveal()
</script>

<template>
  <section class="hero bg-grid" aria-labelledby="hero-title">
    <div class="container hero__grid">
      <div class="hero__main">
        <p class="hero__eyebrow mono hero__anim" style="--anim-i: 0">// 赖睿轩 · 软件工程学生</p>

        <h1 id="hero-title" class="hero__title hero__anim" style="--anim-i: 1">
          把并发问题变成<span class="hero__title-highlight">可验证</span>的工程方案
        </h1>

        <p class="hero__subtitle hero__anim" style="--anim-i: 2">
          三个完整项目，覆盖客户端存储、AI 工程化、并发控制。从需求到测试，独立完成全流程。
        </p>

        <div class="hero__actions hero__anim" style="--anim-i: 3">
          <a href="#projects" class="btn btn--primary">
            浏览项目
            <ArrowRight :size="16" :stroke-width="2" aria-hidden="true" />
          </a>
          <a
            href="https://github.com/l535304334"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn--ghost"
          >
            <Github :size="16" :stroke-width="1.75" aria-hidden="true" />
            GitHub
          </a>
        </div>
      </div>

      <aside class="hero__aside hero__anim" style="--anim-i: 4">
        <figure class="hero__snippet">
          <figcaption class="hero__snippet-header mono">// distributed-lock.ts</figcaption>
          <div class="hero__snippet-code" v-html="heroSnippetHtml"></div>
        </figure>

        <div class="hero__stats">
          <p class="hero__stats-label mono">// 工程规模</p>
          <dl ref="statsGrid" class="hero__stats-grid" data-stagger-group>
            <div
              v-for="(stat, i) in stats"
              :key="stat.label"
              class="hero__stat"
              :data-stagger-index="i"
            >
              <dt class="hero__stat-value mono">{{ stat.value }}</dt>
              <dd class="hero__stat-label">{{ stat.label }}</dd>
            </div>
          </dl>
        </div>
      </aside>
    </div>

    <a href="#projects" class="hero__scroll" aria-label="向下滚动到项目">
      <ArrowDown :size="14" :stroke-width="2" aria-hidden="true" />
    </a>
  </section>
</template>

<style scoped>
/* Hero — 全站视觉中心
 * 编辑级工程感：网格底纹（全站仅此一处）+ 深色代码卡 + 排版层级
 * 无极光 / 无光斑 / 无玻璃；入场动画与全站 reveal 体系同语言（fade + translateY） */
.hero {
  position: relative;
  padding: var(--hero-padding-y) 0 var(--space-20);
  min-height: calc(100vh - var(--nav-height));
  display: flex;
  flex-direction: column;
  justify-content: center;
  overflow: hidden;
}

.hero__grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-12);
  align-items: center;
  flex: 1;
}

/* ===== 入场动画 — 与 reveal 体系同语言：opacity + translateY，stagger 100ms ===== */
.hero__anim {
  opacity: 0;
  transform: translateY(16px);
  animation: hero-enter var(--duration-slow) var(--ease-out) forwards;
  animation-delay: calc(var(--anim-i, 0) * 100ms);
}

@keyframes hero-enter {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Eyebrow — mono + 大写字距 */
.hero__eyebrow {
  font-size: var(--text-caption);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  margin-bottom: var(--space-5);
  font-weight: var(--font-weight-medium);
}

.hero__title {
  font-size: var(--text-4xl);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--tracking-hero);
  line-height: var(--leading-hero);
  margin-bottom: var(--space-6);
  color: var(--color-text-primary);
  max-width: 36rem;
}

/* 金句高亮 — 全页唯一的强调色装饰使用
 * S-2 记号笔划线（签名动效 ②）：入场后 Amber 下划线从左绘出 */
.hero__title-highlight {
  position: relative;
  color: var(--color-accent);
  white-space: nowrap;
}

.hero__title-highlight::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0.04em;
  height: 0.09em;
  background-color: var(--color-accent-mark);
  opacity: 0.35;
  border-radius: var(--radius-xs);
  transform-origin: left;
  animation: hero-marker var(--duration-draw) var(--ease-out) 900ms backwards;
  pointer-events: none;
}

@keyframes hero-marker {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

.hero__subtitle {
  font-size: var(--text-lg);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
  max-width: 32rem;
  margin-bottom: var(--space-8);
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

/* 右侧 aside — 代码卡 + Stats */
.hero__aside {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* Code Snippet Card — 深色实卡（代码块全站始终深色），无玻璃 */
.hero__snippet {
  position: relative;
  margin: 0;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-lg);
}

.hero__snippet-header {
  padding: var(--space-2) var(--space-4);
  font-size: var(--text-caption);
  color: var(--code-line-number);
  background-color: var(--code-bg);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
}

.hero__snippet-code {
  overflow-x: auto;
}

.hero__snippet-code :deep(.shiki) {
  margin: 0;
  padding: var(--space-3) var(--space-4);
  font-size: var(--text-xs);
  border-radius: 0;
  box-shadow: none;
  border: none;
  background-color: var(--code-bg) !important;
}

/* 代码逐行入场 — 与 reveal 同语言（fade + 8px 位移），reduced-motion 直接显示 */
.hero__snippet-code :deep(.shiki .line) {
  opacity: 0;
}

@media (prefers-reduced-motion: no-preference) {
  .hero__snippet-code :deep(.shiki .line) {
    animation: code-line-in 500ms var(--ease-out) forwards;
  }

  .hero__snippet-code :deep(.shiki .line:nth-child(1)) { animation-delay: 300ms; }
  .hero__snippet-code :deep(.shiki .line:nth-child(2)) { animation-delay: 500ms; }
  .hero__snippet-code :deep(.shiki .line:nth-child(3)) { animation-delay: 700ms; }
  .hero__snippet-code :deep(.shiki .line:nth-child(4)) { animation-delay: 900ms; }
  .hero__snippet-code :deep(.shiki .line:nth-child(5)) { animation-delay: 1100ms; }
  .hero__snippet-code :deep(.shiki .line:nth-child(6)) { animation-delay: 1300ms; }
  .hero__snippet-code :deep(.shiki .line:nth-child(7)) { animation-delay: 1500ms; }
  .hero__snippet-code :deep(.shiki .line:nth-child(8)) { animation-delay: 1700ms; }
  .hero__snippet-code :deep(.shiki .line:nth-child(9)) { animation-delay: 1900ms; }
  .hero__snippet-code :deep(.shiki .line:nth-child(10)) { animation-delay: 2100ms; }
}

@media (prefers-reduced-motion: reduce) {
  .hero__snippet-code :deep(.shiki .line) {
    opacity: 1;
  }
}

@keyframes code-line-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Stats panel — 静态 surface 卡 */
.hero__stats {
  padding: var(--space-6);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
}

.hero__stats-label {
  font-size: var(--text-caption);
  color: var(--color-text-muted);
  margin-bottom: var(--space-4);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
}

.hero__stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-4) var(--space-6);
  --stagger-step: var(--stagger-step-tight);
}

.hero__stat-value {
  font-size: var(--text-3xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.2;
  letter-spacing: var(--tracking-display);
}

.hero__stat-label {
  font-size: var(--text-caption);
  color: var(--color-text-muted);
  margin-top: var(--space-1);
  letter-spacing: var(--tracking-body);
}

/* Scroll hint — 导航提示性微动（非装饰），reduced-motion 静止 */
.hero__scroll {
  position: absolute;
  bottom: var(--space-6);
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: var(--radius-pill);
  color: var(--color-text-muted);
  transition: color var(--transition-fast) var(--ease-in-out);
  animation: heroScrollBob 2s ease-in-out infinite;
  z-index: 1;
}

.hero__scroll:hover {
  color: var(--color-accent);
}

@keyframes heroScrollBob {
  0%, 100% { transform: translateX(-50%) translateY(0); }
  50% { transform: translateX(-50%) translateY(4px); }
}

@media (min-width: 768px) {
  .hero__grid {
    grid-template-columns: 6fr 4fr;
    gap: var(--space-16);
  }

  .hero__title {
    font-size: var(--text-5xl);
  }

  .hero__snippet {
    display: block;
  }
}

@media (min-width: 1024px) {
  .hero__snippet-code :deep(.shiki) {
    font-size: var(--text-sm);
  }
}

@media (min-width: 1280px) {
  .hero__title {
    font-size: var(--text-hero);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero__anim {
    opacity: 1;
    transform: none;
    animation: none;
  }

  .hero__scroll {
    animation: none;
  }
}
</style>
