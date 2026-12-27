<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ArrowRight, Check } from 'lucide-vue-next'
import EngineeringWorkbench from '@/components/home/EngineeringWorkbench.vue'
import ProjectGallery from '@/components/home/ProjectGallery.vue'
import { isDemoKind, DEMO_LABELS, type DemoKind } from '@/types/demo'
import { useRoleLens } from '@/composables/useRoleLens'
import { useSound } from '@/composables/useSound'

/**
 * Home — v7 首页
 *
 * 仅保留：Hero 双栏（左文案 + 右演练台，4 个 DemoKind 联动）+ 三个 CTA + ProjectGallery。
 * 首屏不挂 v-reveal，Hero 与演练台零延迟可读。
 */

const EMAIL = '535304334@qq.com'
const GITHUB_URL = 'https://github.com/l535304334'

const LEAD_ROTATE_MS = 3200
const LEAD_TICK_MS = 50
const COPY_TOAST_MS = 1800
const SCROLL_DEBOUNCE_MS = 80

interface LeadItem {
  tab: DemoKind
  text: string
}

const LEADS: LeadItem[] = [
  {
    tab: 'lock',
    text: '两笔事务反向加锁，循环等待就会把抢单拖进死锁 → 现场造一次',
  },
  {
    tab: 'linucb',
    text: '默认 α=1.0 只提 7.1%，72 万次仿真抓出了覆盖收缩 → 亲手调参',
  },
  {
    tab: 'fallback',
    text: 'DeepSeek 超时 3 秒，订票页照常返回本地比价 → 拔掉模型线',
  },
  {
    tab: 'sandbox',
    text: '六种导入全当不可信输入，恶意压缩包挡在解压层 → 投掷载荷',
  },
]

const route = useRoute()
const { playSound } = useSound()
const { lens, option: lensOption } = useRoleLens()

const initialTab = normalizeDemo(route.query.demo) ?? 'lock'
const activeTab = ref<DemoKind>(initialTab)
const leadIndex = ref(Math.max(0, LEADS.findIndex((item) => item.tab === initialTab)))
const activeLead = computed<LeadItem>(() => LEADS[leadIndex.value] ?? LEADS[0]!)
const leadProgress = ref(0)
const leadHover = ref(false)
const leadFocus = ref(false)
const leadPaused = computed(() => leadHover.value || leadFocus.value)
const isLensActive = computed(() => lens.value !== 'all')
const resumeTo = computed(() => ({
  path: '/resume',
  query: { lens: lens.value },
}))

const copied = ref(false)

let leadTimer: number | null = null
let leadLastTick = 0
let scrollTimer: number | null = null
let copyTimer: number | null = null

/* ============================================================
 * 演练台联动：?demo= / workbench:demo 事件 / 导语与刻度点击
 * ============================================================ */

function normalizeDemo(value: unknown): DemoKind | null {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return null
  const normalized = raw.trim().toLowerCase()
  return isDemoKind(normalized) ? normalized : null
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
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

function resetLeadProgress(): void {
  leadProgress.value = 0
  leadLastTick = typeof performance !== 'undefined' ? performance.now() : 0
}

function syncLeadToTab(tab: DemoKind): void {
  const index = LEADS.findIndex((item) => item.tab === tab)
  if (index >= 0) {
    leadIndex.value = index
    resetLeadProgress()
  }
}

function activateDemo(tab: DemoKind, options: { scroll?: boolean } = {}): void {
  activeTab.value = tab
  // tab 未变化时 watch(activeTab) 不会触发，这里直接同步导语与进度。
  syncLeadToTab(tab)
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
 * 4 句导语：3.2s 轮换 + 2px 进度条 + 悬停/聚焦暂停 + 4 个刻度点
 * ============================================================ */

function clearLeadTimer(): void {
  if (leadTimer !== null) {
    window.clearInterval(leadTimer)
    leadTimer = null
  }
}

function advanceLead(): void {
  leadIndex.value = (leadIndex.value + 1) % LEADS.length
  leadProgress.value = 0
}

function tickLeadRotation(): void {
  if (leadPaused.value) {
    leadLastTick = performance.now()
    return
  }
  const now = performance.now()
  // 后台标签页可能长时间不触发定时器；最多只前进一个导语，避免一次跳多格。
  const delta = Math.min(Math.max(now - leadLastTick, 0), LEAD_ROTATE_MS)
  leadLastTick = now
  leadProgress.value = Math.min(1, leadProgress.value + delta / LEAD_ROTATE_MS)
  if (leadProgress.value >= 1) advanceLead()
}

function startLeadRotation(): void {
  clearLeadTimer()
  if (typeof window === 'undefined' || prefersReducedMotion()) return
  leadLastTick = performance.now()
  leadTimer = window.setInterval(tickLeadRotation, LEAD_TICK_MS)
}

function onLeadClick(): void {
  playSound('tick')
  activateDemo(activeLead.value.tab)
}

function onLeadTick(tab: DemoKind): void {
  playSound('tick')
  activateDemo(tab)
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
  syncLeadToTab(tab)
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
            <span class="hero__badge-text">赖睿轩 · 2027 届春招 · Java 后端 / 全栈 / AI 工程</span>
          </p>

          <h1 id="hero-title" class="hero__title">
            写能扛并发、敢注入故障的 <span class="hero__title-accent">Java 后端</span>。
          </h1>

          <div
            class="hero__lead"
            :class="{ 'is-paused': leadPaused }"
            data-hero-lead
            @mouseenter="leadHover = true"
            @mouseleave="leadHover = false"
            @focusin="leadFocus = true"
            @focusout="leadFocus = false"
          >
            <p class="hero__lead-meta">
              <span class="hero__lead-count mono" aria-hidden="true">
                {{ pad2(leadIndex + 1) }} / 04
              </span>
              <span class="hero__lead-hint">点击句子或刻度 · 悬停暂停</span>
              <span
                class="hero__lead-status mono"
                :data-paused="leadPaused ? 'true' : 'false'"
                aria-hidden="true"
              >
                {{ leadPaused ? '暂停' : '轮播' }}
              </span>
              <span v-if="isLensActive" class="lens-badge hero__lens-badge" data-home-lens>
                当前视角：{{ lensOption.label }}
              </span>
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

            <div class="hero__lead-progress" aria-hidden="true">
              <span
                class="hero__lead-progress-bar"
                :style="{ transform: `scaleX(${leadProgress})` }"
              ></span>
            </div>

            <div class="hero__lead-ticks" role="group" aria-label="4 个演练台刻度">
              <button
                v-for="(lead, index) in LEADS"
                :key="lead.tab"
                type="button"
                class="hero__lead-tick"
                :class="{ 'is-active': index === leadIndex }"
                :data-lead-tick="lead.tab"
                :aria-pressed="index === leadIndex"
                :aria-label="`${pad2(index + 1)} ${DEMO_LABELS[lead.tab]}`"
                :title="DEMO_LABELS[lead.tab]"
                @click="onLeadTick(lead.tab)"
              >
                <span class="hero__lead-tick-dot" aria-hidden="true"></span>
                <span class="hero__lead-tick-num mono">{{ pad2(index + 1) }}</span>
              </button>
            </div>
          </div>

          <p class="hero__resume">
            南昌大学软件工程 · 2027.06 毕业 · 江南出行全栈实习 · CET-4 516 · 4 项真实交付
          </p>

          <div class="hero__actions">
            <RouterLink :to="resumeTo" class="btn btn--primary hero__cta">
              阅览在线简历 →
            </RouterLink>
            <a
              :href="GITHUB_URL"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn--secondary hero__github"
            >
              GitHub 源码 ↗
            </a>
            <button
              type="button"
              class="btn btn--secondary hero__email btn--email-hero"
              data-copy-email
              :aria-label="copied ? '已复制邮箱' : `复制邮箱 ${EMAIL}`"
              @click="copyEmail"
            >
              <span class="copy-label-stack" aria-hidden="true">
                <span class="copy-label-stack__item" :class="{ 'is-hidden': copied }">
                  复制邮箱 · {{ EMAIL }}
                </span>
                <span class="copy-label-stack__item" :class="{ 'is-hidden': !copied }">
                  ✓ 已复制
                </span>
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
  gap: 1rem;
  min-width: 0;
}

/* 仪器铭牌：静态松绿圆点 + 微边框 */
.hero__badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  max-width: 100%;
  margin: 0;
  padding: 5px 10px;
  border: 1px solid var(--color-border-strong);
  border-radius: 8px;
  background-color: var(--color-card);
  color: var(--color-text-secondary);
  font-size: 0.72rem;
  font-weight: var(--font-weight-medium, 500);
  line-height: 1.5;
  letter-spacing: 0.01em;
}

.hero__badge-text {
  min-width: 0;
  overflow-wrap: anywhere;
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
  max-width: 32rem;
  font-size: clamp(2.15rem, 1.45rem + 2.5vw, 3.15rem);
  font-weight: var(--font-weight-semibold, 600);
  line-height: 1.14;
  letter-spacing: -0.025em;
  color: var(--color-text-primary);
  text-wrap: balance;
}

.hero__title-accent {
  color: var(--color-accent);
}

/* 4 句导语：2px 进度条 + 4 个刻度点 */
.hero__lead {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  width: 100%;
  max-width: 34rem;
  padding: 0.75rem 0.9rem 0.65rem;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background-color: var(--color-card);
  transition: border-color 180ms var(--ease-out);
}

.hero__lead.is-paused {
  border-color: var(--color-accent-border);
}

.hero__lead-meta {
  display: flex;
  align-items: center;
  gap: 0.25rem 0.55rem;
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
  font-variant-numeric: tabular-nums;
}

.hero__lead-hint {
  letter-spacing: 0.01em;
}

.hero__lead-status {
  padding: 1px 5px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  font-size: 0.56rem;
  letter-spacing: 0.04em;
  line-height: 1.35;
  color: var(--color-text-muted);
}

.hero__lead-status[data-paused='true'] {
  border-color: var(--color-accent-border);
  color: var(--color-accent);
}

.hero__lens-badge {
  margin-left: auto;
}

.hero__lead-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
  min-height: 4.3rem;
  margin: 0;
  padding: 0.25rem 0;
  border: 0;
  border-radius: 6px;
  background-color: transparent;
  color: var(--color-text-primary);
  font: inherit;
  font-size: 0.875rem;
  line-height: 1.6;
  text-align: left;
  cursor: pointer;
  transition: color 140ms var(--ease-out);
  -webkit-appearance: none;
  appearance: none;
}

.hero__lead-btn:hover {
  color: var(--color-accent);
}

.hero__lead-btn:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 3px;
  border-radius: 4px;
}

.hero__lead-btn > svg {
  flex: none;
  color: var(--color-accent);
  transition: transform 180ms var(--ease-out);
}

.hero__lead-btn:hover > svg {
  transform: translateX(3px);
}

.hero__lead-text {
  display: block;
  flex: 1;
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

.hero__lead-progress {
  position: relative;
  height: 2px;
  border-radius: 9999px;
  background-color: var(--color-border);
  overflow: hidden;
}

.hero__lead-progress-bar {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  background-color: var(--color-accent);
  transform: scaleX(0);
  transform-origin: left center;
  will-change: transform;
}

.hero__lead-ticks {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  margin-top: 1px;
}

.hero__lead-tick {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 2px;
  border: 0;
  border-radius: 5px;
  background-color: transparent;
  color: var(--color-text-muted);
  font: inherit;
  cursor: pointer;
  transition: color 140ms var(--ease-out);
}

.hero__lead-tick:hover {
  color: var(--color-text-primary);
}

.hero__lead-tick:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 1px;
}

.hero__lead-tick-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border: 1px solid var(--color-border-strong);
  border-radius: 50%;
  background-color: transparent;
  transition:
    background-color 140ms var(--ease-out),
    border-color 140ms var(--ease-out),
    box-shadow 140ms var(--ease-out);
}

.hero__lead-tick:hover .hero__lead-tick-dot {
  border-color: var(--color-accent);
}

.hero__lead-tick-num {
  font-size: 0.6rem;
  letter-spacing: 0.04em;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.hero__lead-tick.is-active {
  color: var(--color-accent);
}

.hero__lead-tick.is-active .hero__lead-tick-dot {
  border-color: var(--color-accent);
  background-color: var(--color-accent);
  box-shadow: 0 0 0 2px var(--color-accent-subtle);
}

/* 单行履历条 */
.hero__resume {
  margin: 0.05rem 0 0;
  font-size: 0.6875rem;
  line-height: 1.75;
  letter-spacing: 0.01em;
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

/* CTA 三按钮 */
.hero__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem 0.6rem;
  width: 100%;
  margin-top: 0.1rem;
}

.hero__actions .btn {
  font-size: 0.8125rem;
}

.hero__email {
  font-variant-numeric: tabular-nums;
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
    gap: 0.85rem;
  }

  .hero__badge {
    font-size: 0.68rem;
    padding: 4px 9px;
  }

  .hero__lead {
    padding: 0.65rem 0.75rem 0.55rem;
  }

  .hero__lead-btn {
    min-height: 4.1rem;
    font-size: 0.8125rem;
  }

  .hero__actions .btn {
    font-size: 0.8125rem;
  }

  .hero__lens-badge {
    margin-left: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero__lead-text {
    animation: none;
  }

  .hero__lead,
  .hero__lead-btn,
  .hero__lead-btn > svg,
  .hero__lead-tick,
  .hero__lead-tick-dot,
  .copy-toast-enter-active,
  .copy-toast-leave-active {
    transition: none;
  }

  .hero__lead-btn:hover > svg {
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
  .hero__lead-progress,
  .hero__lead-ticks,
  .hero__actions,
  .copy-toast-wrap {
    display: none !important;
  }

  .hero__lead {
    padding: 0;
    border: 0;
    background: none;
  }

  .hero__lead-btn {
    min-height: 0;
    padding: 0;
  }
}
</style>
