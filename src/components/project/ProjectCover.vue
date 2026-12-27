<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { Maximize2, X } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    cover?: string
    title?: string
    variant?: 'detail' | 'thumb'
    figIndex?: string
    caption?: string
    eager?: boolean
  }>(),
  {
    variant: 'detail',
    figIndex: '01',
    caption: undefined,
    eager: undefined,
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

const imgSrc = computed(() => {
  if (!props.cover) return undefined
  const keys = Object.keys(imgModules)
  const webpKey = keys.find((k) => k.endsWith(`/${props.cover}.webp`))
  if (webpKey) return imgModules[webpKey]
  const pngKey = keys.find((k) => k.endsWith(`/${props.cover}.png`))
  return pngKey ? imgModules[pngKey] : undefined
})

const captionText = computed(() => props.caption || props.title || '')

const altText = computed(
  () => props.caption || (props.title ? `${props.title} 配图` : '项目配图'),
)

const lightboxOpen = ref(false)
const triggerRef = ref<HTMLButtonElement | null>(null)
const closeBtnRef = ref<HTMLButtonElement | null>(null)
let lastFocusedEl: HTMLElement | null = null

function openLightbox() {
  if (isThumb.value || !imgSrc.value) return
  lastFocusedEl =
    document.activeElement instanceof HTMLElement ? document.activeElement : triggerRef.value
  lightboxOpen.value = true
}

function closeLightbox() {
  lightboxOpen.value = false
}

function onKeyDown(e: KeyboardEvent) {
  if (!lightboxOpen.value) return
  if (e.key === 'Escape') {
    e.stopPropagation()
    closeLightbox()
  } else if (e.key === 'Tab') {
    e.preventDefault()
    closeBtnRef.value?.focus()
  }
}

watch(lightboxOpen, async (open) => {
  if (open) {
    window.addEventListener('keydown', onKeyDown, true)
    document.body.style.overflow = 'hidden'
    await nextTick()
    closeBtnRef.value?.focus()
  } else {
    window.removeEventListener('keydown', onKeyDown, true)
    document.body.style.overflow = ''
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
  document.body.style.overflow = ''
  lastFocusedEl = null
})
</script>

<template>
  <!-- 首页统一画框预览 -->
  <figure
    v-if="imgSrc && isThumb"
    class="cover-stage"
    :class="{ 'cover-stage--mobile': isMobileShot }"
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
  <figure v-else-if="imgSrc" class="figure cover">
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
      v-if="lightboxOpen && imgSrc"
      class="lightbox"
      role="dialog"
      aria-modal="true"
      :aria-label="altText"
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
      <figure class="lightbox__figure">
        <img :src="imgSrc" :alt="altText" class="lightbox__img" />
        <figcaption v-if="captionText" class="lightbox__caption">
          <span class="lightbox__fig-num mono">FIG. {{ figIndex }}</span>
          <span>{{ captionText }}</span>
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

.cover__zoom-hint {
  position: absolute;
  right: 10px;
  bottom: 10px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: 9999px;
  background-color: rgba(25, 24, 21, 0.78);
  color: #ffffff;
  font-size: 11px;
  font-weight: var(--font-weight-medium);
  opacity: 0;
  transform: translateY(4px);
  transition: opacity var(--transition-fast), transform var(--transition-fast);
  pointer-events: none;
}

.cover__trigger:hover .cover__zoom-hint,
.cover__trigger:focus-visible .cover__caption {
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

.cover__zoom-hint {
  opacity: 1;
  transform: translateY(0);
}

@media (hover: none) {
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
  .lightbox__close {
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
  background-color: rgba(19, 19, 17, 0.88);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.lightbox__close {
  position: fixed;
  top: var(--space-5);
  right: var(--space-5);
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

.lightbox__figure {
  max-width: min(1120px, 94vw);
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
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
  gap: var(--space-2);
  font-size: var(--text-xs);
  color: rgba(248, 250, 252, 0.88);
  text-align: center;
}

.lightbox__fig-num {
  flex-shrink: 0;
  font-size: 11px;
  letter-spacing: 0.06em;
  color: rgba(248, 250, 252, 0.68);
}
</style>
