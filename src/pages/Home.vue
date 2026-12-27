<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ArrowRight, Check, FileText, Mail } from 'lucide-vue-next'
import EngineeringWorkbench from '@/components/home/EngineeringWorkbench.vue'
import ProjectGallery from '@/components/home/ProjectGallery.vue'
import { useSound } from '@/composables/useSound'

/**
 * Home — v6 首页（契约 §5）
 *
 * 仅保留：Hero 双栏（左文案 + 右演练台）+ 三个 CTA + ProjectGallery。
 * 旧版的 4 facts、独立实习区块、首页开源入口、底部联系横幅均已移除；
 * 首屏不挂 v-reveal，Hero 与演练台零延迟可读。
 */

type DemoKey = 'lock' | 'linucb' | 'fallback'

const EMAIL = '535304334@qq.com'
const GITHUB_URL = 'https://github.com/l535304334'

const LEAD_ROTATE_MS = 3200
const COPY_TOAST_MS = 1800
const SCROLL_DEBOUNCE_MS = 80

interface LeadItem {
  tab: DemoKey
  text: string
}

const LEADS: LeadItem[] = [
  { tab: 'lock', text: '两笔事务反向加锁，循环等待就会把抢单拖进死锁。' },
  { tab: 'linucb', text: '默认 α=1.0 只提升 7.1 个百分点，问题出在覆盖收缩。' },
  { tab: 'fallback', text: 'DeepSeek 超时 3 秒，班线推荐照常返回，只是换了一条降级路径。' },
]

const route = useRoute()
const { playSound } = useSound()

const initialTab = normalizeDemo(route.query.demo) ?? 'lock'
const activeTab = ref<DemoKey>(initialTab)
const leadIndex = ref(Math.max(0, LEADS.findIndex((item) => item.tab === initialTab)))
const activeLead = computed<LeadItem>(() => LEADS[leadIndex.value] ?? LEADS[0]!)

const copied = ref(false)

let leadTimer: number | null = null
let scrollTimer: number | null = null
let copyTimer: number | null = null

/* ============================================================
 * 演练台联动：?demo= / workbench:demo 事件 / 导语点击
 * ============================================================ */

function normalizeDemo(value: unknown): DemoKey | null {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return null
  const normalized = raw.trim().toLowerCase()
  if (normalized === 'lock' || normalized === 'linucb' || normalized === 'fallback') return normalized
  return null
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

function clearScrollTimer(): void {
  if (scrollTimer !== null) {
    window.clearTimeout(scrollTimer)
    scrollTimer = null
  }
}

/** 80ms 防抖：路由 query、window 事件、导语点击可能同时触发，只滚动一次。 */
function scheduleWorkbenchScroll(): void {
  clearScrollTimer()
  scrollTimer = window.setTimeout(() => {
    scrollTimer = null
    const target = document.getElementById('workbench')
    if (!target) return
    target.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
  }, SCROLL_DEBOUNCE_MS)
}

function activateDemo(tab: DemoKey, options: { scroll?: boolean } = {}): void {
  activeTab.value = tab
  // tab 未变化时 watch(activeTab) 不会触发，这里直接同步导语与轮换计时。
  const index = LEADS.findIndex((item) => item.tab === tab)
  if (index >= 0) {
    leadIndex.value = index
    restartLeadRotation()
  }
  if (options.scroll !== false) scheduleWorkbenchScroll()
}

function onWorkbenchDemo(event: Event): void {
  const detail = (event as CustomEvent<unknown>).detail
  let raw: unknown = detail
  if (detail && typeof detail === 'object') {
    if ('tab' in detail) raw = (detail as { tab?: unknown }).tab
    else if ('demo' in detail) raw = (detail as { demo?: unknown }).demo
  }
  const tab = normalizeDemo(raw)
  if (tab) activateDemo(tab)
}

/* ============================================================
 * 3 句导语：3.2s 轮换；点击切到对应 Tab 并滚动演练台
 * ============================================================ */

function clearLeadTimer(): void {
  if (leadTimer !== null) {
    window.clearInterval(leadTimer)
    leadTimer = null
  }
}

function startLeadRotation(): void {
  clearLeadTimer()
  if (typeof window === 'undefined') return
  leadTimer = window.setInterval(() => {
    leadIndex.value = (leadIndex.value + 1) % LEADS.length
  }, LEAD_ROTATE_MS)
}

function restartLeadRotation(): void {
  startLeadRotation()
}

function onLeadClick(): void {
  const lead = activeLead.value
  restartLeadRotation()
  playSound('tick')
  activateDemo(lead.tab)
}

/* ============================================================
 * 邮箱复制：叠放防抖 + 暖炭 Toast + copy 音
 * ============================================================ */

function fallbackCopyText(text: string): boolean {
  if (typeof document === 'undefined') return false
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.setAttribute('aria-hidden', 'true')
  textarea.style.position = 'fixed'
  textarea.style.top = '0'
  textarea.style.left = '-9999px'
  textarea.style.opacity = '0'
  const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
  document.body.appendChild(textarea)
  try {
    textarea.focus()
    textarea.select()
    textarea.setSelectionRange(0, text.length)
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    document.body.removeChild(textarea)
    previous?.focus()
  }
}

function clearCopyTimer(): void {
  if (copyTimer !== null) {
    window.clearTimeout(copyTimer)
    copyTimer = null
  }
}

async function copyEmail(): Promise<void> {
  let ok = false
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(EMAIL)
      ok = true
    }
  } catch {
    ok = false
  }
  if (!ok) ok = fallbackCopyText(EMAIL)
  if (!ok) return

  playSound('copy')
  copied.value = true
  clearCopyTimer()
  copyTimer = window.setTimeout(() => {
    copied.value = false
    copyTimer = null
  }, COPY_TOAST_MS)
}

/* ============================================================
 * 路由 / 生命周期
 * ============================================================ */

// 路由 query → 演练台；immediate 保证带 ?demo= 首屏即选中并滚动。
watch(
  () => route.query.demo,
  (value) => {
    const tab = normalizeDemo(value)
    if (tab) activateDemo(tab)
  },
  { immediate: true },
)

// 用户直接点 Tab / 导语时，让导语同步到当前主题（轮换本身只改 leadIndex）。
watch(activeTab, (tab) => {
  const index = LEADS.findIndex((item) => item.tab === tab)
  if (index >= 0) {
    leadIndex.value = index
    restartLeadRotation()
  }
})

onMounted(() => {
  window.addEventListener('workbench:demo', onWorkbenchDemo)
  startLeadRotation()
})

onBeforeUnmount(() => {
  window.removeEventListener('workbench:demo', onWorkbenchDemo)
  clearLeadTimer()
  clearScrollTimer()
  clearCopyTimer()
})
</script>

<template>
  <div class="home">
    <section class="hero" aria-labelledby="hero-title">
      <div class="container hero__grid">
        <div class="hero__intro">
          <p class="hero__badge">
            <span class="hero__badge-dot" aria-hidden="true"></span>
            赖睿轩 · 2027 届春招
          </p>

          <h1 id="hero-title" class="hero__title">
            写能扛并发、敢注入故障的 <span class="hero__title-accent">Java 后端</span>。
          </h1>

          <div class="hero__lead" data-hero-lead>
            <p class="hero__lead-meta">
              <span class="hero__lead-count mono" aria-hidden="true">0{{ leadIndex + 1 }} / 03</span>
              <span class="hero__lead-hint">点击句子 · 到演练台亲手跑</span>
            </p>
            <button
              type="button"
              class="hero__lead-btn"
              :data-hero-slogan="activeLead.tab"
              :data-lead-tab="activeLead.tab"
              :aria-label="`到演练台查看：${activeLead.text}`"
              @click="onLeadClick"
            >
              <span :key="leadIndex" class="hero__lead-text">{{ activeLead.text }}</span>
              <ArrowRight :size="15" aria-hidden="true" />
            </button>
          </div>

          <ul class="hero__resume" aria-label="履历速览">
            <li>南昌大学 · 软件工程</li>
            <li>2027.06 毕业</li>
            <li>江南出行 · 全栈实习</li>
            <li>CET-4 516</li>
          </ul>

          <div class="hero__actions">
            <RouterLink to="/resume" class="btn btn--primary hero__cta">
              <FileText :size="15" aria-hidden="true" />
              <span>打开在线简历</span>
            </RouterLink>
            <a
              :href="GITHUB_URL"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn--secondary hero__github"
            >
              GitHub ↗
            </a>
            <button
              type="button"
              class="btn btn--secondary hero__email btn--email-hero"
              data-copy-email
              @click="copyEmail"
            >
              <Check v-if="copied" :size="15" aria-hidden="true" />
              <Mail v-else :size="15" aria-hidden="true" />
              <span class="copy-label-stack">
                <span class="copy-label-stack__item" :class="{ 'is-hidden': copied }">{{ EMAIL }}</span>
                <span class="copy-label-stack__item" :class="{ 'is-hidden': !copied }">已复制邮箱</span>
              </span>
            </button>
          </div>
        </div>

        <div class="hero__workbench">
          <EngineeringWorkbench v-model="activeTab" />
        </div>
      </div>
    </section>

    <ProjectGallery />

    <Teleport to="body">
      <div class="copy-toast-wrap" aria-live="polite">
        <Transition name="copy-toast">
          <div v-if="copied" class="copy-toast" role="status">
            <Check :size="13" aria-hidden="true" />
            <span>已复制邮箱</span>
          </div>
        </Transition>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.home {
  position: relative;
}

.hero {
  padding: clamp(1.75rem, 3.4vw, 3rem) 0 clamp(2.25rem, 4vw, 3.5rem);
}

.hero__grid {
  display: grid;
  grid-template-columns: minmax(0, 0.94fr) minmax(0, 1.06fr);
  gap: clamp(1.75rem, 2.8vw, 2.5rem);
  align-items: center;
}

.hero__intro {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.05rem;
  min-width: 0;
}

.hero__badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin: 0;
  padding: 4px 11px;
  border: 1px solid var(--color-border-strong);
  border-radius: 999px;
  background-color: var(--color-card);
  color: var(--color-text-secondary);
  font-size: 0.75rem;
  font-weight: var(--font-weight-medium, 500);
  line-height: 1.5;
  letter-spacing: 0.01em;
}

.hero__badge-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--color-accent);
}

.hero__title {
  margin: 0;
  max-width: 30rem;
  font-size: clamp(1.65rem, 1.25rem + 1.7vw, 2.1rem);
  font-weight: var(--font-weight-semibold, 600);
  line-height: 1.22;
  letter-spacing: -0.03em;
  color: var(--color-text-primary);
  text-wrap: balance;
}

.hero__title-accent {
  color: var(--color-accent);
}

/* 3 句轮换导语 */
.hero__lead {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  width: 100%;
  max-width: 31rem;
}

.hero__lead-meta {
  display: flex;
  align-items: center;
  gap: 0.3rem 0.6rem;
  flex-wrap: wrap;
  margin: 0;
  font-size: 0.6875rem;
  line-height: 1.5;
  color: var(--color-text-muted);
}

.hero__lead-count {
  font-size: 0.625rem;
  letter-spacing: 0.08em;
  color: var(--color-accent);
}

.hero__lead-hint {
  letter-spacing: 0.01em;
}

.hero__lead-btn {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
  margin: 0;
  padding: 0.7rem 0.85rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm, 6px);
  background-color: var(--color-card);
  color: var(--color-text-primary);
  font: inherit;
  font-size: 0.875rem;
  line-height: 1.6;
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--transition-fast, 140ms ease),
    background-color var(--transition-fast, 140ms ease),
    box-shadow var(--transition-fast, 140ms ease),
    transform var(--transition-fast, 140ms ease);
  -webkit-appearance: none;
  appearance: none;
}

.hero__lead-btn:hover {
  border-color: var(--color-border-strong);
  background-color: var(--color-bg);
}

.hero__lead-btn:active {
  transform: scale(0.985);
}

.hero__lead-btn > svg {
  flex: none;
  margin-top: 0.24em;
  color: var(--color-accent);
}

.hero__lead-text {
  display: block;
  min-width: 0;
  overflow-wrap: anywhere;
  animation: hero-lead-in 320ms var(--ease-spring-soft, ease) both;
}

@keyframes hero-lead-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 单行履历条 */
.hero__resume {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.25rem 0.35rem;
  margin: 0.1rem 0 0;
  padding: 0;
  list-style: none;
  font-size: 0.6875rem;
  line-height: 1.6;
  letter-spacing: 0.01em;
  color: var(--color-text-muted);
}

.hero__resume li {
  display: inline-flex;
  align-items: center;
  gap: 0.32rem;
  white-space: nowrap;
}

.hero__resume li:not(:last-child)::after {
  content: '/';
  font-family: var(--font-mono);
  font-size: 0.625rem;
  color: var(--color-border-strong);
}

/* CTA 三按钮 */
.hero__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem 0.6rem;
  width: 100%;
  margin-top: 0.15rem;
}

.hero__actions .btn {
  font-size: 0.8125rem;
}

.hero__email {
  font-variant-numeric: tabular-nums;
}

.btn--email-hero {
  min-width: 11.75rem;
}

.copy-label-stack {
  display: inline-grid;
  place-items: center;
}

.copy-label-stack__item {
  grid-area: 1 / 1;
  white-space: nowrap;
}

.copy-label-stack__item.is-hidden {
  visibility: hidden;
}

.hero__workbench {
  min-width: 0;
}

/* 暖炭 Toast（Teleport 到 body，仍受 scoped 作用域属性约束） */
.copy-toast-wrap {
  position: fixed;
  left: 50%;
  bottom: var(--space-6, 1.5rem);
  z-index: 250;
  transform: translateX(-50%);
  pointer-events: none;
}

.copy-toast {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 16px;
  border: 1px solid #3b3831;
  border-radius: var(--radius-sm, 6px);
  background-color: #191815;
  color: #fcfbf8;
  box-shadow: var(--shadow-card-hover);
  font-size: var(--text-xs, 0.75rem);
  font-weight: var(--font-weight-medium, 500);
  line-height: 1.4;
  white-space: nowrap;
}

.copy-toast > svg {
  color: #7cc3a4;
}

:global([data-theme='dark']) .copy-toast {
  background-color: #25231f;
  border-color: #423e37;
  color: #f3efe8;
}

.copy-toast-enter-active,
.copy-toast-leave-active {
  transition:
    opacity 200ms ease,
    transform 200ms var(--ease-spring-soft, ease);
}

.copy-toast-enter-from,
.copy-toast-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

/* 响应式：≤1059px 单列，演练台落在 Hero 下方 */
@media (max-width: 1059px) {
  .hero__grid {
    grid-template-columns: minmax(0, 1fr);
    align-items: stretch;
    gap: clamp(1.5rem, 3vw, 2rem);
  }

  .hero__workbench {
    width: 100%;
  }
}

@media (max-width: 479px) {
  .hero {
    padding-top: 1.4rem;
    padding-bottom: 2rem;
  }

  .hero__intro {
    gap: 0.9rem;
  }

  .hero__lead-btn {
    padding: 0.65rem 0.75rem;
    font-size: 0.8125rem;
  }

  .hero__actions .btn {
    font-size: 0.8125rem;
  }

  .btn--email-hero {
    min-width: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero__lead-text {
    animation: none;
  }

  .hero__lead-btn,
  .copy-toast-enter-active,
  .copy-toast-leave-active {
    transition: none;
  }

  .hero__lead-btn:active {
    transform: none;
  }

  .copy-toast-enter-from,
  .copy-toast-leave-to {
    transform: none;
  }
}

@media print {
  .hero {
    padding: 0 0 1.25rem;
  }

  .hero__grid {
    display: block;
  }

  .hero__workbench,
  .hero__lead-meta,
  .hero__actions,
  .copy-toast-wrap {
    display: none !important;
  }
}
</style>
