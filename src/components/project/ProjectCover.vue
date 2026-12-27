<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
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
const isThumb = computed(() => props.variant === 'thumb')
const loadingMode = computed(() => {
  if (typeof props.eager === 'boolean') return props.eager ? 'eager' : 'lazy'
  return isThumb.value ? 'lazy' : 'eager'
})

const imgModules = import.meta.glob('../../assets/screenshots/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

const imgSrc = computed(() => {
  if (!props.cover) return undefined
  const key = Object.keys(imgModules).find((k) => k.endsWith(`/${props.cover}.png`))
  return key ? imgModules[key] : undefined
})

const altText = computed(
  () => props.caption || (props.title ? `${props.title} 配图` : '项目配图'),
)

const lightboxOpen = ref(false)

function openLightbox() {
  if (isThumb.value || !imgSrc.value) return
  lightboxOpen.value = true
}

function closeLightbox() {
  lightboxOpen.value = false
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && lightboxOpen.value) {
    e.stopPropagation()
    closeLightbox()
  }
}

watch(lightboxOpen, (open) => {
  if (open) {
    window.addEventListener('keydown', onKeyDown, true)
    document.body.style.overflow = 'hidden'
  } else {
    window.removeEventListener('keydown', onKeyDown, true)
    document.body.style.overflow = ''
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown, true)
  document.body.style.overflow = ''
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
      <div class="device-browser__viewport" :class="{ 'device-browser__viewport--chart': isChart }">
        <img
          :src="imgSrc"
          :alt="altText"
          class="device-browser__img"
          :class="{ 'device-browser__img--chart': isChart }"
          :loading="loadingMode"
          decoding="async"
        />
      </div>
    </div>
  </figure>

  <!-- 详情页图版（支持点击放大灯箱） -->
  <figure v-else-if="imgSrc" class="figure cover">
    <button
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
        }"
        :loading="loadingMode"
        decoding="async"
      />
      <span class="cover__zoom-hint" aria-hidden="true">
        <Maximize2 :size="12" :stroke-width="2" />
        <span>点击放大</span>
      </span>
    </button>
    <figcaption v-if="caption || variant === 'detail'" class="figure__caption">
      {{ caption || `${title ?? '项目'} · 界面或实验图` }}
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
        type="button"
        class="lightbox__close"
        aria-label="关闭大图预览"
        @click="closeLightbox"
      >
        <X :size="20" :stroke-width="2" aria-hidden="true" />
      </button>
      <figure class="lightbox__figure">
        <img :src="imgSrc" :alt="altText" class="lightbox__img" />
        <figcaption v-if="caption || title" class="lightbox__caption">
          {{ caption || `${title} · 界面或实验图` }}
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
  box-shadow: 0 8px 20px -12px rgba(15, 23, 42, 0.22);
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

.device-browser__viewport--chart {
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

.device-browser__img--chart {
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
  box-shadow: 0 10px 24px -10px rgba(15, 23, 42, 0.28);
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
  background-color: #ffffff;
  cursor: zoom-in;
  overflow: hidden;
}

.cover__img {
  width: 100%;
  min-height: 180px;
  max-height: 480px;
  object-fit: cover;
  object-position: top;
}

.cover__img--chart {
  object-fit: contain;
  object-position: center;
  background-color: #ffffff;
  padding: var(--space-3);
}

.cover__img--mobile {
  object-fit: contain;
  object-position: center;
  background-color: var(--color-surface);
  padding: var(--space-3);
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
  background-color: rgba(15, 23, 42, 0.72);
  color: #ffffff;
  font-size: 11px;
  font-weight: var(--font-weight-medium);
  opacity: 0;
  transform: translateY(4px);
  transition: opacity var(--transition-fast), transform var(--transition-fast);
  pointer-events: none;
}

.cover__trigger:hover .cover__zoom-hint,
.cover__trigger:focus-visible .cover__zoom-hint {
  opacity: 1;
  transform: translateY(0);
}

.lightbox {
  position: fixed;
  inset: 0;
  z-index: 300;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-6);
  background-color: rgba(11, 17, 32, 0.86);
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
  font-size: var(--text-xs);
  color: rgba(248, 250, 252, 0.88);
  text-align: center;
}
</style>
