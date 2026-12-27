<script lang="ts">
export interface PillItem {
  value: string
  label: string
  count?: string | number
}
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type CSSProperties } from 'vue'
import { playSound } from '@/composables/useSound'

/**
 * SlidingPill — 单指示块滑动 Tab（v6 契约 §3.2）
 *
 * - 受控组件：v-model + :items + aria-label，切换时 emit `update:modelValue` 与 `change`。
 * - 指示块用 transform: translateX + width 平滑移动；首帧通过 `is-ready` 延后启用过渡，
 *   避免挂载时从 0 位滑入造成闪烁；ResizeObserver / 字体加载 / 窗口 resize 重算。
 * - 根内 overflow-x:auto，窄屏（375px）不撑破页面，键盘切换时自动把激活项滚入可视区。
 * - 仅用户交互（点击 / 键盘）播放 `tick`；外部 modelValue 变化不发声。
 */
const props = withDefaults(
  defineProps<{
    modelValue: string
    items: PillItem[]
    /** 无障碍名称；推荐用法 `aria-label="..."`（等价于本 prop），也兼容 `:aria-label` / `ariaLabel` */
    ariaLabel?: string
    'aria-label'?: string
    size?: 'sm' | 'md'
    tone?: 'ink' | 'accent'
    /** tablist 用于真正的 Tab 面板；筛选/视角切换用 group 或 toolbar。 */
    role?: 'tablist' | 'toolbar' | 'group'
    /** 仅 tablist 使用：为每个 tab 生成 aria-controls="<prefix><value>"。 */
    panelPrefix?: string
  }>(),
  {
    size: 'sm',
    tone: 'ink',
    role: 'tablist',
    panelPrefix: '',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  change: [value: string]
}>()

const rootRef = ref<HTMLElement | null>(null)
const ready = ref(false)
const indicatorStyle = ref<CSSProperties>({
  transform: 'translateX(0px)',
  width: '0px',
  top: '0px',
  height: '0px',
})

const activeIndex = computed(() => {
  const index = props.items.findIndex((item) => item.value === props.modelValue)
  return index >= 0 ? index : 0
})

/**
 * 同时接受 `aria-label="..."`（契约用法、模板属性）与 `ariaLabel` / `:aria-label`。
 * Vue 运行时会把 `aria-label` 归一到 `ariaLabel` prop；这里再兜底一次，保证两者都生效。
 */
const resolvedAriaLabel = computed(() => props.ariaLabel ?? props['aria-label'] ?? '')
const resolvedRole = computed(() => props.role)
const isTablist = computed(() => resolvedRole.value === 'tablist')

function hasCount(item: PillItem): boolean {
  return item.count !== undefined && item.count !== null && item.count !== ''
}

function getItemEls(): HTMLElement[] {
  const root = rootRef.value
  if (!root) return []
  return Array.from(root.querySelectorAll<HTMLElement>('.sliding-pill__item'))
}

function measure(): void {
  const root = rootRef.value
  if (!root) return
  const items = getItemEls()
  if (items.length === 0) return
  const target = items[activeIndex.value] ?? items[0]
  if (!target) return
  // 用 getBoundingClientRect 计算相对根 padding 边的坐标（兼容边框/横向滚动，
  // 不依赖 offsetLeft 在不同浏览器中对 offsetParent 边界的定义差异）。
  const rootRect = root.getBoundingClientRect()
  const itemRect = target.getBoundingClientRect()
  const x = itemRect.left - rootRect.left - root.clientLeft + root.scrollLeft
  const y = itemRect.top - rootRect.top - root.clientTop + root.scrollTop
  indicatorStyle.value = {
    transform: `translateX(${x}px)`,
    width: `${itemRect.width}px`,
    top: `${y}px`,
    height: `${itemRect.height}px`,
  }
}

let measureRaf: number | null = null

function cancelMeasureRaf(): void {
  if (measureRaf === null) return
  try {
    cancelAnimationFrame(measureRaf)
  } catch {
    // 忽略
  }
  measureRaf = null
}

function scheduleMeasure(): void {
  if (typeof requestAnimationFrame !== 'function') {
    measure()
    return
  }
  if (measureRaf !== null) return
  measureRaf = requestAnimationFrame(() => {
    measureRaf = null
    measure()
  })
}

let resizeObserver: ResizeObserver | null = null

function observeItems(): void {
  if (!resizeObserver) return
  try {
    resizeObserver.disconnect()
    if (rootRef.value) resizeObserver.observe(rootRef.value)
    for (const item of getItemEls()) resizeObserver.observe(item)
  } catch {
    // 忽略
  }
}

function setupResizeObserver(): void {
  if (typeof ResizeObserver === 'undefined') return
  try {
    resizeObserver = new ResizeObserver(() => {
      scheduleMeasure()
    })
  } catch {
    resizeObserver = null
  }
}

const onWindowResize = () => {
  scheduleMeasure()
}

let fontsListenerAttached = false

function onFontsDone(): void {
  scheduleMeasure()
}

function attachFontListeners(): void {
  if (typeof document === 'undefined') return
  try {
    const fonts = document.fonts
    if (!fonts) return
    void fonts.ready.then(() => {
      scheduleMeasure()
    }).catch(() => {})
    fonts.addEventListener('loadingdone', onFontsDone)
    fontsListenerAttached = true
  } catch {
    fontsListenerAttached = false
  }
}

function detachFontListeners(): void {
  if (!fontsListenerAttached || typeof document === 'undefined') return
  fontsListenerAttached = false
  try {
    document.fonts.removeEventListener('loadingdone', onFontsDone)
  } catch {
    // 忽略
  }
}

let bootRafA: number | null = null
let bootRafB: number | null = null

function cancelBootRafs(): void {
  if (bootRafA !== null) {
    try {
      cancelAnimationFrame(bootRafA)
    } catch {
      // 忽略
    }
    bootRafA = null
  }
  if (bootRafB !== null) {
    try {
      cancelAnimationFrame(bootRafB)
    } catch {
      // 忽略
    }
    bootRafB = null
  }
}

/** 首帧先定位（不带过渡），两次 rAF 后再启用过渡，避免首帧闪烁/滑入 */
function enableReadyAfterPaint(): void {
  if (typeof requestAnimationFrame !== 'function') {
    ready.value = true
    return
  }
  bootRafA = requestAnimationFrame(() => {
    bootRafA = null
    bootRafB = requestAnimationFrame(() => {
      bootRafB = null
      ready.value = true
    })
  })
}

onMounted(() => {
  measure()
  setupResizeObserver()
  observeItems()
  attachFontListeners()
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', onWindowResize, { passive: true })
  }
  enableReadyAfterPaint()
})

onBeforeUnmount(() => {
  cancelMeasureRaf()
  cancelBootRafs()
  if (resizeObserver) {
    try {
      resizeObserver.disconnect()
    } catch {
      // 忽略
    }
    resizeObserver = null
  }
  detachFontListeners()
  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', onWindowResize)
  }
})

function focusItem(index: number): void {
  const el = getItemEls()[index]
  if (!el) return
  try {
    el.focus({ preventScroll: true })
  } catch {
    try {
      el.focus()
    } catch {
      // 忽略
    }
  }
}

/** 键盘切换时只滚动根容器内部，不滚动页面 */
function ensureActiveVisible(): void {
  const root = rootRef.value
  if (!root) return
  const item = getItemEls()[activeIndex.value]
  if (!item) return
  const pad = 8
  const rootRect = root.getBoundingClientRect()
  const itemRect = item.getBoundingClientRect()
  const left = itemRect.left - rootRect.left - root.clientLeft + root.scrollLeft
  const right = left + itemRect.width
  const viewLeft = root.scrollLeft
  const viewRight = viewLeft + root.clientWidth
  if (left < viewLeft + pad) {
    root.scrollLeft = Math.max(0, left - pad)
  } else if (right > viewRight - pad) {
    root.scrollLeft = Math.max(0, right - root.clientWidth + pad)
  }
}

function choose(index: number, moveFocus = false): void {
  const items = props.items
  if (items.length === 0) return
  const normalized = ((index % items.length) + items.length) % items.length
  const item = items[normalized]
  if (!item) return

  if (moveFocus) focusItem(normalized)

  if (item.value === props.modelValue) {
    if (moveFocus) ensureActiveVisible()
    return
  }

  emit('update:modelValue', item.value)
  emit('change', item.value)
  playSound('tick')
  // 受控组件由父组件更新 modelValue 后，watch 会重算并滚动；这里先等一拍
  if (moveFocus) {
    void nextTick(() => {
      ensureActiveVisible()
    })
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
  const count = props.items.length
  if (count === 0) return
  const key = event.key
  if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Home' && key !== 'End') return

  const target = event.target as HTMLElement | null
  const itemEl = target?.closest?.('.sliding-pill__item') as HTMLElement | null
  if (!itemEl || !rootRef.value?.contains(itemEl)) return

  event.preventDefault()

  const itemEls = getItemEls()
  const focusedIndex = itemEls.indexOf(itemEl)
  const current = focusedIndex >= 0 ? focusedIndex : activeIndex.value
  let next = current
  if (key === 'ArrowLeft') next = (current - 1 + count) % count
  else if (key === 'ArrowRight') next = (current + 1) % count
  else if (key === 'Home') next = 0
  else next = count - 1

  choose(next, true)
}

watch(
  () => props.modelValue,
  () => {
    void nextTick(() => {
      scheduleMeasure()
      ensureActiveVisible()
    })
  },
)

watch(
  () => props.items,
  () => {
    void nextTick(() => {
      observeItems()
      scheduleMeasure()
    })
  },
  { deep: true },
)
</script>

<template>
  <div
    ref="rootRef"
    class="sliding-pill"
    :class="[`sliding-pill--${size}`, `sliding-pill--${tone}`, { 'is-ready': ready }]"
    :role="resolvedRole"
    :aria-label="resolvedAriaLabel"
    @keydown="onKeydown"
  >
    <span
      class="sliding-pill__indicator"
      :style="indicatorStyle"
      role="presentation"
      aria-hidden="true"
    />
    <button
      v-for="(item, index) in items"
      :key="item.value"
      type="button"
      class="sliding-pill__item"
      :class="{ 'is-active': item.value === modelValue }"
      :role="isTablist ? 'tab' : undefined"
      :data-value="item.value"
      :aria-selected="isTablist ? (item.value === modelValue ? 'true' : 'false') : undefined"
      :aria-pressed="!isTablist ? (item.value === modelValue ? 'true' : 'false') : undefined"
      :aria-controls="isTablist && panelPrefix ? `${panelPrefix}${item.value}` : undefined"
      :tabindex="index === activeIndex ? 0 : -1"
      @click="choose(index)"
    >
      <span class="sliding-pill__label">{{ item.label }}</span>
      <span v-if="hasCount(item)" class="sliding-pill__count"> ({{ item.count }})</span>
    </button>
  </div>
</template>

<style scoped>
.sliding-pill {
  --pill-item-height: 1.75rem;
  --pill-pad-x: 10px;
  --pill-font-size: 0.8125rem;

  position: relative;
  display: inline-flex;
  align-items: stretch;
  max-width: 100%;
  min-width: 0;
  padding: 3px;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-x: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  -ms-overflow-style: none;
  vertical-align: middle;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md, 8px);
  isolation: isolate;
  -webkit-tap-highlight-color: transparent;
}

.sliding-pill::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}

.sliding-pill--md {
  --pill-item-height: 2rem;
  --pill-pad-x: 13px;
  --pill-font-size: 0.875rem;
}

.sliding-pill__indicator {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 0;
  width: 0;
  height: 0;
  border-radius: var(--radius-sm, 6px);
  background-color: var(--color-ink);
  box-shadow: var(--shadow-sm);
  pointer-events: none;
  will-change: transform, width;
}

/* 首帧仅定位不播放过渡；就绪后才开启滑动动画 */
.sliding-pill.is-ready .sliding-pill__indicator {
  transition:
    transform 360ms cubic-bezier(0.34, 1.4, 0.64, 1),
    width 360ms cubic-bezier(0.34, 1.4, 0.64, 1);
}

.sliding-pill--accent .sliding-pill__indicator {
  background-color: var(--color-accent);
}

.sliding-pill__item {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  height: var(--pill-item-height);
  padding: 0 var(--pill-pad-x);
  border: 0;
  border-radius: var(--radius-sm, 6px);
  background-color: transparent;
  color: var(--color-text-secondary);
  font-family: inherit;
  font-size: var(--pill-font-size);
  font-weight: var(--font-weight-medium, 500);
  line-height: 1;
  letter-spacing: 0.01em;
  white-space: nowrap;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
  transition:
    color var(--transition-fast, 140ms ease),
    background-color var(--transition-fast, 140ms ease);
}

.sliding-pill__item:not(.is-active):hover {
  color: var(--color-text-primary);
  background-color: var(--color-surface-hover);
}

.sliding-pill__item.is-active {
  color: var(--color-ink-contrast);
}

.sliding-pill--accent .sliding-pill__item.is-active {
  color: var(--color-accent-contrast);
}

.sliding-pill__item:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: -2px;
}

.sliding-pill__item.is-active:focus-visible {
  outline-color: var(--color-ink-contrast);
}

.sliding-pill--accent .sliding-pill__item.is-active:focus-visible {
  outline-color: var(--color-accent-contrast);
}

.sliding-pill__label {
  display: inline-block;
  white-space: nowrap;
}

.sliding-pill__count {
  display: inline-block;
  font-size: 0.9em;
  font-variant-numeric: tabular-nums;
  white-space: pre;
  opacity: 0.72;
}

@media (prefers-reduced-motion: reduce) {
  .sliding-pill.is-ready .sliding-pill__indicator {
    transition: none !important;
  }
}
</style>
