<script setup lang="ts">
import { computed } from 'vue'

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
</script>

<template>
  <figure v-if="imgSrc" class="figure cover" :class="{ 'cover--thumb': isThumb }">
    <img
      :src="imgSrc"
      :alt="caption || (title ? `${title} 配图` : '项目配图')"
      class="figure__body cover__img"
      :class="{
        'cover__img--chart': isChart,
        'cover__img--thumb': isThumb,
      }"
      :loading="loadingMode"
      decoding="async"
    />
    <figcaption v-if="!isThumb && (caption || variant === 'detail')" class="figure__caption">
      {{ caption || `${title ?? '项目'} · 界面或实验图` }}
    </figcaption>
  </figure>
</template>

<style scoped>
.cover {
  margin: var(--space-5) 0 var(--space-8);
}

.cover--thumb {
  margin: 0;
  width: 100%;
  aspect-ratio: 16 / 10;
  border: none;
  border-radius: 0;
  background-color: var(--color-surface);
  overflow: hidden;
}

.cover__img {
  width: 100%;
  min-height: 180px;
  max-height: 460px;
  object-fit: cover;
  object-position: top;
}

.cover__img--thumb {
  height: 100%;
  min-height: 0;
  max-height: none;
  transition: transform 280ms var(--ease-out);
}

.cover__img--chart {
  object-fit: contain;
  object-position: center;
  background-color: #ffffff;
  padding: var(--space-3);
}

.cover__img--thumb.cover__img--chart {
  padding: var(--space-2);
}
</style>
