<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { Check } from 'lucide-vue-next'
import EngineeringWorkbench from '@/components/home/EngineeringWorkbench.vue'
import ProjectGallery from '@/components/home/ProjectGallery.vue'
import { isDemoKind, type DemoKind } from '@/types/demo'
import { useRoleLens } from '@/composables/useRoleLens'
import { useSound } from '@/composables/useSound'

/**
 * Home — v8 首页（Tactile Blueprint）
 *
 * 首屏双栏：左 Hero（徽章 + H1 + 4 枚现场演练触发键 + 履历条 + 3 CTA），右工程实证台。
 * 触发键 = 切 Tab + 自动点火对应 Lab；?demo= 与 workbench:demo 事件同样切 Tab 并点火。
 */

const EMAIL = '535304334@qq.com'
const GITHUB_URL = 'https://github.com/l535304334'
const COPY_TOAST_MS = 1800
const SCROLL_DEBOUNCE_MS = 80
const SINGLE_COLUMN_MAX = 1059

interface HeroTrigger {
  tab: DemoKind
  icon: string
  label: string
  hint: string
}

const HERO_TRIGGERS: HeroTrigger[] = [
  { tab: 'lock', icon: '⚡', label: '造一次死锁', hint: 'Lab 01：两笔事务反向加锁，现场看循环等待' },
  { tab: 'linucb', icon: '📈', label: '抓覆盖收缩', hint: 'Lab 02：重放 72 万次仿真，看默认 α=1.0 的覆盖收缩' },
  { tab: 'fallback', icon: '🔌', label: '拔掉大模型', hint: 'Lab 03：拔掉模型，3 秒超时无重试切本地' },
  { tab: 'sandbox', icon: '🛡', label: '投掷恶意包', hint: 'Lab 04：向 4 层沙箱投一枚 ZIP Slip' },
]

const route = useRoute()
const { playSound } = useSound()
const { lens, option: lensOption } = useRoleLens()

const activeTab = ref<DemoKind>(normalizeDemo(route.query.demo) ?? 'lock')
const workbenchRef = ref<InstanceType<typeof EngineeringWorkbench> | null>(null)
const copied = ref(false)
const isLensActive = computed(() => lens.value !== 'all')
const resumeTo = computed(() => ({ path: '/resume', query: { lens: lens.value } }))

let scrollTimer: number | null = null
let copyTimer: number | null = null
/** 最近一次点火记录：同一次「路由 ?demo= + workbench:demo 广播」只点火一次。 */
let lastIgnite: { tab: DemoKind | null; at: number } = { tab: null, at: 0 }
const IGNITE_DEDUPE_MS = 400

/* ============================================================
 * 演练台联动：?demo= / workbench:demo 事件 / 首屏 4 枚触发键
 * ============================================================ */

function normalizeDemo(value: unknown): DemoKind | null {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return null
  const normalized = raw.trim().toLowerCase()
  return isDemoKind(normalized) ? normalized : null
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

/** 80ms 防抖：路由 query、window 事件、触发键可能同时触发，只滚动一次。 */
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

/** 切 Tab；ignite 时等子组件挂载后点火对应 Lab（可重复触发）。 */
async function activateDemo(
  tab: DemoKind,
  options: { ignite?: boolean; scroll?: boolean } = {},
): Promise<void> {
  activeTab.value = tab
  if (options.scroll !== false) scheduleWorkbenchScroll()
  if (options.ignite === false) return
  lastIgnite = { tab, at: Date.now() }
  await nextTick()
  workbenchRef.value?.triggerDemo(tab)
}

function onHeroTrigger(tab: DemoKind): void {
  playSound('tick')
  // 双栏桌面端演练台就在右侧，不强制滚动；单列布局滚到演练台。
  const shouldScroll = typeof window !== 'undefined' && window.innerWidth <= SINGLE_COLUMN_MAX
  void activateDemo(tab, { ignite: true, scroll: shouldScroll })
}

function onWorkbenchDemo(event: Event): void {
  const detail = (event as CustomEvent<unknown>).detail
  let raw: unknown = detail
  if (detail && typeof detail === 'object') {
    if ('tab' in detail) raw = (detail as { tab?: unknown }).tab
    else if ('demo' in detail) raw = (detail as { demo?: unknown }).demo
  }
  const tab = normalizeDemo(raw)
  if (!tab) return
  // CommandBar 先 router.push('/?demo=') 再广播事件：路由监听刚点过火就不再重复点火。
  if (lastIgnite.tab === tab && Date.now() - lastIgnite.at < IGNITE_DEDUPE_MS) return
  void activateDemo(tab, { ignite: true, scroll: true })
}

/* ============================================================
 * 邮箱复制：clipboard 优先，失败降级 execCommand，原位 ✓ 已复制 + Toast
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

watch(
  () => route.query.demo,
  (value) => {
    const tab = normalizeDemo(value)
    if (tab) void activateDemo(tab, { ignite: true, scroll: true })
  },
)

onMounted(() => {
  window.addEventListener('workbench:demo', onWorkbenchDemo)
  // 首屏带 ?demo=：挂载后切 Tab 并自动点火。
  const initial = normalizeDemo(route.query.demo)
  if (initial) void activateDemo(initial, { ignite: true, scroll: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('workbench:demo', onWorkbenchDemo)
  clearScrollTimer()
  clearCopyTimer()
})
</script>

<template>
  <div class="home">
    <section class="hero" aria-labelledby="hero-title">
      <div class="container hero__grid">
        <div class="hero__intro">
          <div class="hero__meta">
            <p class="hero__badge">
              <span class="hero__badge-dot" aria-hidden="true"></span>
              <span class="hero__badge-text">赖睿轩 · 南昌大学 2027 届</span>
            </p>
            <span v-if="isLensActive" class="lens-badge" data-home-lens>
              当前视角：{{ lensOption.label }}
            </span>
          </div>

          <h1 id="hero-title" class="hero__title">
            写能扛并发、敢注入故障的 <span class="hero__title-accent">Java 后端</span>。
          </h1>

          <div
            class="hero__triggers"
            role="group"
            aria-label="现场演练：切换演练台并立即运行"
          >
            <button
              v-for="trigger in HERO_TRIGGERS"
              :key="trigger.tab"
              type="button"
              class="hero__trigger"
              :class="{ 'is-active': activeTab === trigger.tab }"
              :data-hero-trigger="trigger.tab"
              :aria-pressed="activeTab === trigger.tab"
              aria-controls="workbench"
              :aria-label="`${trigger.label}：${trigger.hint}`"
              @click="onHeroTrigger(trigger.tab)"
            >
              <span class="hero__trigger-icon" aria-hidden="true">{{ trigger.icon }}</span>
              <span class="hero__trigger-label">{{ trigger.label }}</span>
            </button>
          </div>

          <p class="hero__resume">江南出行实习 · 4 项交付 · 源码可验</p>

          <div class="hero__actions">
            <RouterLink :to="resumeTo" class="btn btn--primary hero__cta">
              在线简历 →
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
              :title="EMAIL"
              :aria-label="copied ? '已复制邮箱' : `复制邮箱 ${EMAIL}`"
              @click="copyEmail"
            >
              <span class="copy-label-stack" aria-hidden="true">
                <span class="copy-label-stack__item" :class="{ 'is-hidden': copied }">
                  复制邮箱
                </span>
                <span class="copy-label-stack__item" :class="{ 'is-hidden': !copied }">
                  ✓ 已复制
                </span>
              </span>
            </button>
          </div>
        </div>

        <div class="hero__workbench">
          <EngineeringWorkbench ref="workbenchRef" v-model="activeTab" />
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
.hero {
  padding: clamp(1.35rem, 2.6vw, 2.25rem) 0 clamp(1.75rem, 2.8vw, 2.25rem);
}

.hero__grid {
  display: grid;
  grid-template-columns: minmax(0, 0.94fr) minmax(0, 1.06fr);
  gap: clamp(1.5rem, 2.8vw, 2.25rem);
  align-items: start;
}

.hero__intro {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
}

.hero__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.9rem;
}

.hero__badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  padding: 0.25rem 0.7rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-card);
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
  font-weight: 500;
  line-height: 1.5;
}

.hero__badge-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-accent);
  box-shadow: 0 0 0 3px var(--color-accent-subtle);
}

.hero__title {
  margin: 0 0 1rem;
  font-size: clamp(2.1rem, 1.4rem + 2vw, 2.9rem);
  line-height: 1.16;
  letter-spacing: -0.025em;
  font-weight: 650;
  color: var(--color-text-primary);
  text-wrap: balance;
}

.hero__title-accent {
  color: var(--color-accent);
}

.hero__triggers {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.4rem;
  width: 100%;
  margin: 0 0 0.9rem;
}

.hero__trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.28rem;
  min-width: 0;
  min-height: 2.125rem;
  padding: 0.25rem 0.4rem;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-card);
  color: var(--color-text-primary);
  font: inherit;
  font-size: 0.78rem;
  font-weight: 550;
  line-height: 1.1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast),
    transform var(--transition-fast);
}

.hero__trigger:hover {
  border-color: var(--color-text-primary);
  background: var(--color-surface);
}

.hero__trigger:active {
  transform: translateY(1px);
}

.hero__trigger.is-active {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-accent-contrast);
}

.hero__trigger.is-active:hover {
  border-color: var(--color-accent-hover);
  background: var(--color-accent-hover);
}

.hero__trigger-icon {
  font-size: 0.85rem;
  line-height: 1;
}

.hero__trigger-label {
  overflow: hidden;
  text-overflow: ellipsis;
}

.hero__resume {
  margin: 0 0 0.95rem;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  font-weight: 500;
  letter-spacing: 0.01em;
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.hero__actions .btn {
  white-space: nowrap;
}

.hero__email {
  position: relative;
}

.copy-label-stack {
  display: inline-grid;
  place-items: center;
}

.copy-label-stack__item {
  grid-area: 1 / 1;
  transition: opacity var(--transition-fast);
}

.copy-label-stack__item.is-hidden {
  opacity: 0;
  visibility: hidden;
}

.hero__workbench {
  min-width: 0;
}

.copy-toast-wrap {
  position: fixed;
  left: 50%;
  bottom: 1.5rem;
  z-index: 90;
  transform: translateX(-50%);
  pointer-events: none;
}

.copy-toast {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5rem 0.9rem;
  border-radius: 999px;
  background: var(--color-ink);
  color: var(--color-ink-contrast);
  font-size: var(--text-sm);
  font-weight: 500;
  box-shadow: var(--shadow-card-hover);
  white-space: nowrap;
}

.copy-toast-enter-active,
.copy-toast-leave-active {
  transition:
    opacity var(--transition-normal),
    transform var(--transition-normal);
}

.copy-toast-enter-from,
.copy-toast-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media (max-width: 1059px) {
  .hero__grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.5rem;
  }
}

@media (max-width: 639px) {
  .hero {
    padding-top: 1.1rem;
  }

  .hero__triggers {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .hero__trigger {
    min-height: 2.25rem;
    font-size: 0.8125rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero__trigger {
    transition: none;
  }

  .hero__trigger:active {
    transform: none;
  }

  .copy-toast-enter-active,
  .copy-toast-leave-active {
    transition: none;
  }
}

@media print {
  .hero {
    padding: 0 0 1rem;
  }

  .hero__triggers,
  .hero__actions,
  .hero__workbench,
  .copy-toast-wrap {
    display: none !important;
  }

  .hero__grid {
    display: block;
  }
}
</style>
