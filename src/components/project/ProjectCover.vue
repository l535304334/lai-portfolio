<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-vue-next'

interface GalleryEntry {
  src: string
  caption?: string
}

interface LightboxItem {
  key: string
  src: string
  caption: string
}

const props = withDefaults(
  defineProps<{
    cover?: string
    title?: string
    variant?: 'detail' | 'thumb'
    figIndex?: string
    caption?: string
    eager?: boolean
    /** 首页 ↔ 详情页共享元素过渡的 slug；不传则不写 data-vt-* */
    vtSlug?: string
    /** 灯箱合集（封面 + 补充图表）；不传时灯箱仅展示当前图 */
    gallery?: GalleryEntry[]
    /** 灯箱初始索引；未传时按当前 cover 在合集里的位置推断 */
    lightboxIndex?: number
  }>(),
  {
    variant: 'detail',
    figIndex: '01',
    caption: undefined,
    eager: undefined,
    vtSlug: undefined,
    gallery: undefined,
    lightboxIndex: undefined,
  },
)

const isChart = computed(() => Boolean(props.cover?.startsWith('adaptive-')))
const isMobileShot = computed(() => props.cover === 'ldr-app-home')
const isSquareShot = computed(() =>
  props.cover === 'interactive-quiz-system-main-interface' ||
  props.cover === 'jiangnan-bus-plan' ||
  props.cover === 'jiangnan-passenger-home',
)
const isThumb = computed(() => props.variant === 'thumb')
const loadingMode = computed(() => {
  if (typeof props.eager === 'boolean') return props.eager ? 'eager' : 'lazy'
  return isThumb.value ? 'lazy' : 'eager'
})

const imgModules = import.meta.glob('../../assets/screenshots/*.{png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>
const imgKeys = Object.keys(imgModules)

function resolveImage(name?: string): string | undefined {
  if (!name) return undefined
  const webpKey = imgKeys.find((k) => k.endsWith(`/${name}.webp`))
  if (webpKey) return imgModules[webpKey]
  const pngKey = imgKeys.find((k) => k.endsWith(`/${name}.png`))
  return pngKey ? imgModules[pngKey] : undefined
}

const imgSrc = computed(() => resolveImage(props.cover))

const captionText = computed(() => props.caption || props.title || '')

const altText = computed(
  () => props.caption || (props.title ? `${props.title} 配图` : '项目配图'),
)

/**
 * 灯箱合集：封面 + 补充图表，按「传入 gallery 的顺序 → 当前图兜底在最前」去重。
 * 详情页把统一合集传给每个 ProjectCover，因此任意一张图打开都能左右翻看全部图。
 */
const lightboxItems = computed<LightboxItem[]>(() => {
  const items: LightboxItem[] = []
  const seen = new Set<string>()
  const push = (name?: string, caption?: string) => {
    if (!name || seen.has(name)) return
    const src = resolveImage(name)
    if (!src) return
    seen.add(name)
    items.push({ key: name, src, caption: caption ?? '' })
  }
  if (props.gallery?.length) {
    // 当前图不在合集里时补到最前，保证点击任意图都能看到它自己
    if (props.cover && !props.gallery.some((entry) => entry.src === props.cover)) {
      push(props.cover, props.caption)
    }
    for (const entry of props.gallery) push(entry.src, entry.caption)
  } else {
    push(props.cover, props.caption)
  }
  return items
})

const hasMultiple = computed(() => lightboxItems.value.length > 1)

const lightboxOpen = ref(false)
const activeIndex = ref(0)
const triggerRef = ref<HTMLButtonElement | null>(null)
const closeBtnRef = ref<HTMLButtonElement | null>(null)
const dialogRef = ref<HTMLElement | null>(null)
let lastFocusedEl: HTMLElement | null = null
let previousBodyOverflow = ''

const currentItem = computed(() => lightboxItems.value[activeIndex.value])
const currentFig = computed(() => String(activeIndex.value + 1).padStart(2, '0'))
const lightboxAlt = computed(() => currentItem.value?.caption || altText.value || '项目配图')

function openLightbox() {
  if (isThumb.value || !imgSrc.value) return
  const items = lightboxItems.value
  if (!items.length) return
  let index = props.cover ? items.findIndex((item) => item.key === props.cover) : -1
  if (index < 0) {
    const fallback =
      typeof props.lightboxIndex === 'number' && Number.isFinite(props.lightboxIndex)
        ? props.lightboxIndex
        : 0
    index = Math.min(Math.max(Math.round(fallback), 0), items.length - 1)
  }
  activeIndex.value = index
  lastFocusedEl =
    document.activeElement instanceof HTMLElement ? document.activeElement : triggerRef.value
  lightboxOpen.value = true
}

function closeLightbox() {
  lightboxOpen.value = false
}

function showAt(index: number) {
  const total = lightboxItems.value.length
  if (total === 0) return
  activeIndex.value = ((index % total) + total) % total
}

function prevImage() {
  if (!hasMultiple.value) return
  showAt(activeIndex.value - 1)
}

function nextImage() {
  if (!hasMultiple.value) return
  showAt(activeIndex.value + 1)
}

function focusableButtons(): HTMLElement[] {
  const root = dialogRef.value
  if (!root) return []
  return Array.from(root.querySelectorAll<HTMLElement>('button:not([disabled])'))
}

function onKeyDown(e: KeyboardEvent) {
  if (!lightboxOpen.value) return
  if (e.key === 'Escape') {
    e.preventDefault()
    e.stopPropagation()
    closeLightbox()
    return
  }
  if (e.key === 'ArrowLeft') {
    if (hasMultiple.value) {
      e.preventDefault()
      prevImage()
    }
    return
  }
  if (e.key === 'ArrowRight') {
    if (hasMultiple.value) {
      e.preventDefault()
      nextImage()
    }
    return
  }
  if (e.key === 'Tab') {
    e.preventDefault()
    const focusables = focusableButtons()
    if (!focusables.length) return
    const current =
      document.activeElement instanceof HTMLElement ? focusables.indexOf(document.activeElement) : -1
    const step = e.shiftKey ? -1 : 1
    const nextIndex = (current + step + focusables.length) % focusables.length
    focusables[nextIndex]?.focus()
  }
}

watch(lightboxOpen, async (open) => {
  if (open) {
    window.addEventListener('keydown', onKeyDown, true)
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    await nextTick()
    closeBtnRef.value?.focus()
  } else {
    window.removeEventListener('keydown', onKeyDown, true)
    document.body.style.overflow = previousBodyOverflow
    previousBodyOverflow = ''
    await nextTick()
    const target = lastFocusedEl ?? triggerRef.value
    lastFocusedEl = null
    if (target && target.isConnected) {
      target.focus()
    }
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown, true)
  if (lightboxOpen.value) {
    document.body.style.overflow = previousBodyOverflow
    previousBodyOverflow = ''
  }
  lastFocusedEl = null
})
</script>

<template>
  <!-- 首页统一画框预览 -->
  <figure
    v-if="imgSrc && isThumb"
    class="cover-stage"
    :class="{ 'cover-stage--mobile': isMobileShot }"
    :data-vt-home="vtSlug || undefined"
    data-tilt-frame
  >
    <div v-if="isMobileShot" class="device-phone">
      <span class="device-phone__notch" aria-hidden="true" />
      <img
        :src="imgSrc"
        :alt="altText"
        class="device-phone__img"
        :loading="loadingMode"
        decoding="async"
      />
    </div>
    <div v-else class="device-browser">
      <div class="device-browser__bar" aria-hidden="true">
        <span class="dot" />
        <span class="dot" />
        <span class="dot" />
      </div>
      <div
        class="device-browser__viewport"
        :class="{
          'device-browser__viewport--chart': isChart,
          'device-browser__viewport--contain': isSquareShot,
        }"
      >
        <img
          :src="imgSrc"
          :alt="altText"
          class="device-browser__img"
          :class="{
            'device-browser__img--chart': isChart,
            'device-browser__img--contain': isSquareShot,
          }"
          :loading="loadingMode"
          decoding="async"
        />
      </div>
    </div>
  </figure>

  <!-- 详情页图版（支持点击放大灯箱） -->
  <figure v-else-if="imgSrc" class="figure cover" :data-vt-detail="vtSlug || undefined">
    <button
      ref="triggerRef"
      type="button"
      class="cover__trigger"
      :aria-label="`放大查看：${altText}`"
      @click="openLightbox"
    >
      <img
        :src="imgSrc"
        :alt="altText"
        class="figure__body cover__img"
        :class="{
          'cover__img--chart': isChart,
          'cover__img--mobile': isMobileShot,
          'cover__img--square': isSquareShot,
        }"
        :loading="loadingMode"
        decoding="async"
      />
      <span class="cover__zoom-hint no-print" aria-hidden="true">
        <Maximize2 :size="12" :stroke-width="2" />
        <span>点击放大</span>
      </span>
    </button>
    <figcaption v-if="captionText" class="figure__caption cover__caption">
      <span class="cover__fig-num mono">FIG. {{ figIndex }}</span>
      <span class="cover__caption-text">{{ captionText }}</span>
    </figcaption>
  </figure>

  <Teleport to="body">
    <div
      v-if="lightboxOpen && currentItem"
      ref="dialogRef"
      class="lightbox"
      role="dialog"
      aria-modal="true"
      :aria-label="`图片预览：${lightboxAlt}`"
      @click.self="closeLightbox"
    >
      <button
        ref="closeBtnRef"
        type="button"
        class="lightbox__close"
        aria-label="关闭大图预览"
        @click="closeLightbox"
      >
        <X :size="20" :stroke-width="2" aria-hidden="true" />
      </button>
      <button
        v-if="hasMultiple"
        type="button"
        class="lightbox__nav lightbox__nav--prev"
        aria-label="上一张"
        @click="prevImage"
      >
        <ChevronLeft :size="22" :stroke-width="2" aria-hidden="true" />
      </button>
      <button
        v-if="hasMultiple"
        type="button"
        class="lightbox__nav lightbox__nav--next"
        aria-label="下一张"
        @click="nextImage"
      >
        <ChevronRight :size="22" :stroke-width="2" aria-hidden="true" />
      </button>
      <figure class="lightbox__figure">
        <img :src="currentItem.src" :alt="lightboxAlt" class="lightbox__img" />
        <figcaption class="lightbox__caption">
          <span class="lightbox__fig-num mono">FIG. {{ currentFig }}</span>
          <span class="lightbox__counter mono" aria-live="polite">
            {{ activeIndex + 1 }} / {{ lightboxItems.length }}
          </span>
          <span v-if="currentItem.caption" class="lightbox__caption-text">
            {{ currentItem.caption }}
          </span>
        </figcaption>
      </figure>
    </div>
  </Teleport>
</template>

<style scoped>
/* ===== 首页统一展台画框 ===== */
.cover-stage {
  margin: 0;
  width: 100%;
  aspect-ratio: 16 / 10;
  padding: 16px 18px 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: linear-gradient(180deg, var(--color-surface) 0%, var(--color-bg) 100%);
  overflow: hidden;
}

.cover-stage--mobile {
  padding-top: 14px;
}

.device-browser {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: var(--color-card);
  border: 1px solid var(--color-border-strong);
  border-bottom: none;
  border-radius: 10px 10px 0 0;
  box-shadow: 0 8px 20px -12px rgba(25, 24, 21, 0.22);
  overflow: hidden;
  transition: transform 280ms var(--ease-out);
}

.device-browser__bar {
  display: flex;
  align-items: center;
  gap: 5px;
  height: 20px;
  padding: 0 10px;
  background-color: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background-color: var(--color-border-strong);
}

.device-browser__viewport {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background-color: #ffffff;
}

.device-browser__viewport--chart,
.device-browser__viewport--contain {
  padding: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.device-browser__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}

.device-browser__img--chart,
.device-browser__img--contain {
  object-fit: contain;
  object-position: center;
}

.device-phone {
  position: relative;
  width: 52%;
  max-width: 196px;
  height: 100%;
  padding-top: 10px;
  background-color: var(--color-card);
  border: 3px solid var(--color-border-strong);
  border-bottom: none;
  border-radius: 18px 18px 0 0;
  box-shadow: 0 10px 24px -10px rgba(25, 24, 21, 0.28);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: transform 280ms var(--ease-out);
}

.device-phone__notch {
  width: 38px;
  height: 4px;
  border-radius: 9999px;
  background-color: var(--color-border-strong);
  margin: 0 auto 6px;
  flex-shrink: 0;
}

.device-phone__img {
  flex: 1;
  width: 100%;
  min-height: 0;
  object-fit: cover;
  object-position: top center;
}

/* ===== 详情页图版 + 灯箱 ===== */
.cover {
  margin: var(--space-5) 0 var(--space-6);
}

.cover__trigger {
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  background-color: var(--color-surface);
  cursor: zoom-in;
  overflow: hidden;
}

.cover__img {
  width: 100%;
  aspect-ratio: 16 / 9;
  max-height: 480px;
  object-fit: contain;
  object-position: center;
  background-color: #ffffff;
}

.cover__img--chart {
  aspect-ratio: 16 / 9;
  object-fit: contain;
  object-position: center;
  background-color: #ffffff;
  padding: var(--space-3);
}

.cover__img--square {
  aspect-ratio: 4 / 3;
  object-fit: contain;
  object-position: center;
  background-color: var(--color-surface);
  padding: var(--space-2);
}

.cover__img--mobile {
  aspect-ratio: 16 / 10;
  max-height: 500px;
  object-fit: contain;
  object-position: center;
  background-color: var(--color-surface);
  padding: var(--space-3);
}

.cover__caption {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  line-height: 1.5;
}

.cover__fig-num {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: var(--font-weight-medium);
  letter-spacing: 0.06em;
  color: var(--color-accent);
}

.cover__caption-text {
  color: var(--color-text-secondary);
}

/* 放大提示：放在右上角，避免遮住图表底部的 X 轴标签；
   桌面端仅 hover / 键盘 focus-visible 时出现，触屏（hover:none）常显柔和提示 */
.cover__zoom-hint {
  position: absolute;
  top: 10px;
  right: 10px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: 9999px;
  background-color: rgba(25, 24, 21, 0.78);
  color: #ffffff;
  font-size: 11px;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  opacity: 0;
  transform: translateY(-4px);
  transition:
    opacity var(--transition-fast),
    transform var(--transition-fast);
  pointer-events: none;
  z-index: 1;
}

.cover__trigger:hover .cover__zoom-hint,
.cover__trigger:focus-visible .cover__zoom-hint {
  opacity: 1;
  transform: translateY(0);
}

@media (hover: none) {
  .cover__zoom-hint {
    opacity: 0.9;
    transform: translateY(0);
  }
}

[data-theme='dark'] .device-browser__viewport,
[data-theme='dark'] .cover__trigger,
[data-theme='dark'] .cover__img,
[data-theme='dark'] .cover__img--chart,
[data-theme='dark'] .lightbox__img {
  background-color: #201f1c;
}

[data-theme='dark'] .device-browser__img,
[data-theme='dark'] .device-phone__img,
[data-theme='dark'] .cover__img,
[data-theme='dark'] .lightbox__img {
  filter: brightness(0.9) contrast(1.03);
}

@media (prefers-reduced-motion: reduce) {
  .device-browser,
  .device-phone,
  .cover__zoom-hint,
  .lightbox__close,
  .lightbox__nav {
    transition: none;
  }
}

.lightbox {
  position: fixed;
  inset: 0;
  z-index: 300;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-6);
  background-color: rgba(19, 19, 17, 0.94);
}

.lightbox__close {
  position: fixed;
  top: var(--space-5);
  right: var(--space-5);
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 9999px;
  background-color: rgba(255, 255, 255, 0.14);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.24);
  transition: background-color var(--transition-fast);
}

.lightbox__close:hover {
  background-color: rgba(255, 255, 255, 0.26);
}

.lightbox__close:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 2px;
}

.lightbox__nav {
  position: fixed;
  top: 50%;
  transform: translateY(-50%);
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 9999px;
  background-color: rgba(255, 255, 255, 0.14);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.24);
  transition:
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

.lightbox__nav--prev {
  left: var(--space-4);
}

.lightbox__nav--next {
  right: var(--space-4);
}

.lightbox__nav:hover {
  background-color: rgba(255, 255, 255, 0.26);
}

.lightbox__nav:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 2px;
}

.lightbox__figure {
  max-width: min(1120px, 94vw);
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
}

.lightbox__img {
  max-width: 100%;
  max-height: 82vh;
  object-fit: contain;
  border-radius: var(--radius-sm);
  background-color: #ffffff;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
}

.lightbox__caption {
  display: inline-flex;
  align-items: baseline;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-2);
  font-size: var(--text-xs);
  color: rgba(248, 250, 252, 0.88);
  text-align: center;
  max-width: 100%;
}

.lightbox__fig-num {
  flex-shrink: 0;
  font-size: 11px;
  letter-spacing: 0.06em;
  color: rgba(248, 250, 252, 0.68);
}

.lightbox__counter {
  flex-shrink: 0;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
  color: rgba(248, 250, 252, 0.86);
  padding: 1px 8px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 9999px;
}

.lightbox__caption-text {
  min-width: 0;
  overflow-wrap: anywhere;
}

@media (max-width: 640px) {
  .lightbox {
    padding: var(--space-4);
  }

  .lightbox__close {
    top: var(--space-3);
    right: var(--space-3);
    width: 2.25rem;
    height: 2.25rem;
  }

  .lightbox__nav {
    width: 2.25rem;
    height: 2.25rem;
  }

  .lightbox__nav--prev {
    left: var(--space-2);
  }

  .lightbox__nav--next {
    right: var(--space-2);
  }
}
</style>
