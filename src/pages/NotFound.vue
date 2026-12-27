<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ArrowLeft, ArrowRight, Search, Terminal } from 'lucide-vue-next'
import { useCommandBar } from '@/composables/useCommandBar'

const route = useRoute()
const { open } = useCommandBar()

interface Suggestion {
  id: string
  title: string
  meta: string
  to: string
}

const SUGGESTIONS: Record<string, Suggestion> = {
  home: {
    id: 'home',
    title: '首页',
    meta: '精选项目与工程方法，重新开始浏览',
    to: '/',
  },
  adaptive: {
    id: 'adaptive',
    title: '自适应刷题系统',
    meta: '热门项目 · 7 维 LinUCB · 72 万次仿真',
    to: '/projects/adaptive-quiz-system',
  },
  jiangnan: {
    id: 'jiangnan',
    title: '江南出行智慧服务平台',
    meta: '项目详情 · Java 后端 / 并发锁序 / BusAgent',
    to: '/projects/jiangnan-travel',
  },
  love: {
    id: 'love',
    title: '两地 Love 微信小程序',
    meta: '项目详情 · 26 云函数 / 9 个 DeepSeek AI 云函数',
    to: '/projects/love-letter',
  },
  'ai-engineering': {
    id: 'ai-engineering',
    title: '开源与 Agent Skills',
    meta: '8 模式报告工作流 · AI 治理矩阵',
    to: '/ai-engineering',
  },
  resume: {
    id: 'resume',
    title: '在线简历',
    meta: '2027 届春招 · Java 后端 / 全栈 · AI 双视角 · 可打印',
    to: '/resume',
  },
  'resume-backend': {
    id: 'resume-backend',
    title: '在线简历 · Java 后端视角',
    meta: '并发锁序 / 事务 / 幂等 / 乐观锁重点高亮',
    to: '/resume?lens=backend',
  },
  about: {
    id: 'about',
    title: '关于我',
    meta: '工程信条 · 项目跃迁时间轴 · 联系方式',
    to: '/about',
  },
}

interface MatchRule {
  label: string
  pattern: RegExp
  targets: string[]
}

/** 关键词规则：按词边界匹配，避免 /home 命中 me 这类误伤 */
const MATCH_RULES: MatchRule[] = [
  {
    label: 'java / bus / car / driver / order',
    pattern: /\b(java|bus|car|driver|order|jiangnan)\b/i,
    targets: ['jiangnan', 'resume-backend'],
  },
  {
    label: 'ai / agent / skill / prompt / deepseek',
    pattern: /\b(ai|agent|skill|skills|prompt|deepseek|llm|agent-?skill)\b/i,
    targets: ['ai-engineering', 'jiangnan'],
  },
  {
    label: 'cv / pdf / resume / job',
    pattern: /\b(cv|pdf|resume|job|jobs|recruit|hire)\b/i,
    targets: ['resume', 'about'],
  },
  {
    label: 'about / me / profile',
    pattern: /\b(about|me|profile|contact|bio)\b/i,
    targets: ['about', 'resume'],
  },
  {
    label: 'love / letter',
    pattern: /\b(love|letter|miniprogram)\b/i,
    targets: ['love', 'ai-engineering'],
  },
]

const DEFAULT_TARGETS = ['home', 'adaptive', 'jiangnan']

const decodedPath = computed(() => {
  try {
    return decodeURIComponent(route.fullPath)
  } catch {
    return route.fullPath
  }
})

const matchedRule = computed<MatchRule | null>(() => {
  const path = decodedPath.value.toLowerCase()
  return MATCH_RULES.find((rule) => rule.pattern.test(path)) ?? null
})

const suggestions = computed<Suggestion[]>(() => {
  const ids = matchedRule.value?.targets ?? DEFAULT_TARGETS
  return ids.map((id) => SUGGESTIONS[id]).filter((item): item is Suggestion => Boolean(item))
})

function openSearch() {
  open()
}
</script>

<template>
  <section class="nf container" aria-labelledby="nf-title">
    <p class="nf__eyebrow mono">
      <Terminal :size="13" :stroke-width="2" aria-hidden="true" />
      HTTP 404 · ROUTE NOT FOUND
    </p>

    <div class="nf__top">
      <!-- 大幅 404 视觉 -->
      <div class="nf__hero">
        <span class="nf__code mono" aria-hidden="true">404</span>
        <h1 id="nf-title" class="nf__title">页面未找到</h1>
        <p class="nf__text">
          你访问的地址没有对应页面，可能已被移动、改名或输入有误。终端里留了一条诊断记录，
          下面按路径关键词给你找了最接近的入口。
        </p>
        <div class="nf__actions">
          <RouterLink to="/" class="btn btn--primary nf__home">
            <ArrowLeft :size="15" :stroke-width="2" aria-hidden="true" />
            回到首页
          </RouterLink>
          <button type="button" class="btn btn--secondary nf__search" @click="openSearch">
            <Search :size="15" :stroke-width="2" aria-hidden="true" />
            打开搜索 (Ctrl K)
          </button>
        </div>
        <p class="nf__kbd-hint mono">提示：按 Ctrl K 可在任意页面唤起命令面板</p>
      </div>

      <!-- HTTP 诊断终端卡 -->
      <div class="nf__diag" aria-label="HTTP 诊断终端">
        <div class="nf__diag-bar" aria-hidden="true">
          <span class="nf__dots">
            <i></i>
            <i></i>
            <i></i>
          </span>
          <span class="nf__diag-path mono">lai-portfolio — zsh</span>
        </div>
        <pre class="nf__screen" tabindex="0" aria-label="HTTP 诊断输出"><code><span class="nf__cmd">$ curl -i https://lai-portfolio-xi.vercel.app{{ route.fullPath }}</span>{{ '\n' }}<span class="nf__status">HTTP/1.1 404 Not Found</span>{{ '\n' }}<span class="nf__header">x-suggestion: matching routes found below</span></code></pre>
      </div>
    </div>

    <!-- 关键词匹配推荐 -->
    <section class="nf__suggest" aria-labelledby="nf-suggest-title" aria-live="polite">
      <div class="nf__suggest-head">
        <p class="nf__eyebrow mono">MATCHED ROUTES</p>
        <h2 id="nf-suggest-title" class="nf__suggest-title">
          可能想去的页面
          <span class="mono nf__count">({{ suggestions.length }})</span>
        </h2>
        <p class="nf__suggest-note">
          <template v-if="matchedRule">
            根据路径关键词
            <code class="mono">{{ matchedRule.label }}</code>
            匹配；也可以回到首页或打开搜索。
          </template>
          <template v-else>
            没有识别到具体关键词，先给出首页与热门项目；也可以在搜索面板里输入项目名或技术词。
          </template>
        </p>
      </div>

      <ul class="nf__suggest-list" role="list">
        <li v-for="(item, index) in suggestions" :key="item.id" class="nf__suggest-cell">
          <RouterLink :to="item.to" class="nf__suggest-item" :data-suggestion="item.id">
            <span class="nf__suggest-idx mono" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="nf__suggest-body">
              <span class="nf__suggest-name">{{ item.title }}</span>
              <span class="nf__suggest-meta">{{ item.meta }}</span>
            </span>
            <span class="nf__suggest-go mono" aria-hidden="true">
              打开
              <ArrowRight :size="14" :stroke-width="2" />
            </span>
          </RouterLink>
        </li>
      </ul>
    </section>

    <footer class="nf__footer">
      <p class="nf__footer-text">
        如果这是站内链接失效，可以
        <RouterLink to="/about" class="nf__inline-link">告诉我</RouterLink>
        ；也可以在搜索面板里输入项目名、技术词，或到
        <a
          href="https://github.com/l535304334"
          target="_blank"
          rel="noopener noreferrer"
          class="nf__inline-link"
        >GitHub</a>
        看看源码。
      </p>
    </footer>
  </section>
</template>

<style scoped>
.nf {
  max-width: 880px;
  padding-top: var(--space-8);
  padding-bottom: var(--space-12);
}

.nf__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 var(--space-4);
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-accent);
}

.nf__top {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  gap: var(--space-6);
  align-items: stretch;
}

/* ---------- 大幅 404 视觉 ---------- */
.nf__hero {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  min-width: 0;
}

.nf__code {
  display: block;
  font-size: clamp(4.2rem, 11vw, 6.5rem);
  font-weight: var(--font-weight-semibold);
  line-height: 0.86;
  letter-spacing: -0.04em;
  color: var(--color-accent);
  margin-bottom: var(--space-4);
  user-select: none;
  text-shadow: 3px 3px 0 var(--color-accent-subtle);
}

.nf__title {
  margin: 0 0 var(--space-3);
  font-size: var(--text-xl);
  font-weight: var(--font-weight-semibold);
  letter-spacing: -0.015em;
  line-height: 1.25;
  color: var(--color-text-primary);
}

.nf__text {
  margin: 0 0 var(--space-5);
  max-width: 40ch;
  font-size: var(--text-sm);
  line-height: var(--leading-prose);
  color: var(--color-text-secondary);
}

.nf__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.nf__home,
.nf__search {
  gap: 6px;
  font-size: var(--text-xs);
  padding: 9px 14px;
}

.nf__kbd-hint {
  margin: 0;
  font-size: 10px;
  letter-spacing: 0.02em;
  color: var(--color-text-muted);
}

/* ---------- 终端卡 ---------- */
.nf__diag {
  min-width: 0;
  display: flex;
  flex-direction: column;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border-strong);
  background-color: #131311;
  color: #e8e3d8;
  overflow: hidden;
  box-shadow: 0 10px 26px rgba(25, 24, 21, 0.18);
}

.nf__diag-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 14px;
  border-bottom: 1px solid rgba(232, 227, 216, 0.12);
  background-color: #1b1a17;
}

.nf__dots {
  display: inline-flex;
  gap: 5px;
  flex-shrink: 0;
}

.nf__dots i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #4b4841;
}

.nf__dots i:first-child {
  background-color: #9a3f2f;
}

.nf__dots i:nth-child(2) {
  background-color: #b98a3e;
}

.nf__dots i:nth-child(3) {
  background-color: #4f7a5c;
}

.nf__diag-path {
  font-size: 10px;
  letter-spacing: 0.06em;
  color: #9f988c;
}

.nf__screen {
  margin: 0;
  padding: var(--space-4) var(--space-4);
  font-family: var(--font-mono);
  font-size: 11.5px;
  line-height: 1.85;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  word-break: break-word;
  color: #e8e3d8;
  overflow: auto;
  min-height: 100%;
}

.nf__screen:focus-visible {
  outline: 2px solid #8acbb1;
  outline-offset: -2px;
}

.nf__screen code {
  font-family: inherit;
  display: block;
}

.nf__cmd {
  color: #f3efe8;
}

.nf__status {
  color: #f0a08c;
  font-weight: var(--font-weight-semibold);
}

.nf__header {
  color: #8acbb1;
  font-weight: var(--font-weight-medium);
}

/* ---------- 推荐 ---------- */
.nf__suggest {
  margin-top: var(--space-8);
}

.nf__suggest-head {
  margin-bottom: var(--space-4);
}

.nf__suggest-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  letter-spacing: -0.01em;
  line-height: 1.3;
  color: var(--color-text-primary);
}

.nf__count {
  font-size: 12px;
  font-weight: var(--font-weight-regular);
  color: var(--color-text-muted);
  letter-spacing: 0;
}

.nf__suggest-note {
  margin: 0;
  max-width: 72ch;
  font-size: var(--text-xs);
  line-height: 1.7;
  color: var(--color-text-secondary);
}

.nf__suggest-note code {
  font-family: var(--font-mono);
  font-size: 0.94em;
  padding: 1px 5px;
  border-radius: var(--radius-xs);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.nf__suggest-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
  gap: var(--space-3);
}

.nf__suggest-cell {
  min-width: 0;
  display: flex;
}

.nf__suggest-item {
  width: 100%;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-left: 2px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background-color: var(--color-card);
  color: var(--color-text-primary);
  text-decoration: none;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    transform 0.18s ease;
}

.nf__suggest-item:hover {
  background-color: var(--color-surface);
  border-color: var(--color-accent-border);
  border-left-color: var(--color-accent);
}

.nf__suggest-item:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.nf__suggest-item:active {
  transform: translateY(1px);
}

.nf__suggest-idx {
  flex-shrink: 0;
  align-self: flex-start;
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--color-accent);
  padding-top: 2px;
}

.nf__suggest-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.nf__suggest-name {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  line-height: 1.45;
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.nf__suggest-meta {
  font-size: var(--text-xs);
  line-height: 1.6;
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

.nf__suggest-go {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 10px;
  letter-spacing: 0.04em;
  color: var(--color-accent);
  white-space: nowrap;
}

.nf__suggest-item:hover .nf__suggest-go {
  color: var(--color-accent-hover);
}

/* ---------- 页脚 ---------- */
.nf__footer {
  margin-top: var(--space-8);
  padding-top: var(--space-4);
  border-top: 1px dashed var(--color-border);
}

.nf__footer-text {
  margin: 0;
  font-size: var(--text-xs);
  line-height: 1.75;
  color: var(--color-text-secondary);
  overflow-wrap: break-word;
}

.nf__inline-link {
  color: var(--color-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: var(--color-accent-border);
  overflow-wrap: anywhere;
}

.nf__inline-link:hover {
  color: var(--color-accent-hover);
}

/* ---------- 响应式 ---------- */
@media (max-width: 760px) {
  .nf__top {
    grid-template-columns: 1fr;
    gap: var(--space-5);
  }

  .nf__hero {
    justify-content: flex-start;
  }

  .nf__code {
    margin-bottom: var(--space-3);
  }
}

@media (max-width: 480px) {
  .nf {
    padding-top: var(--space-5);
    padding-bottom: var(--space-8);
  }

  .nf__screen {
    font-size: 11px;
    padding: var(--space-3);
    line-height: 1.8;
  }

  .nf__suggest {
    margin-top: var(--space-6);
  }

  .nf__suggest-item {
    padding: var(--space-3);
    gap: 10px;
  }

  .nf__suggest-go {
    display: none;
  }

  .nf__footer {
    margin-top: var(--space-6);
  }
}

@media (prefers-reduced-motion: reduce) {
  .nf__suggest-item {
    transition: none;
  }

  .nf__suggest-item:active {
    transform: none;
  }
}

@media print {
  .nf {
    padding: 0 !important;
  }

  .nf__actions,
  .nf__kbd-hint,
  .nf__footer {
    display: none;
  }

  .nf__diag {
    background-color: #ffffff !important;
    border-color: #999999 !important;
    box-shadow: none !important;
  }

  .nf__diag-bar {
    display: none;
  }

  .nf__screen,
  .nf__cmd {
    color: #222222 !important;
  }

  .nf__status {
    color: #9a3f2f !important;
  }

  .nf__header {
    color: #1e4e3d !important;
  }

  .nf__suggest-item {
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
  }
}
</style>
