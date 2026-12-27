<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    cover?: string
    title?: string
    variant?: 'detail' | 'thumb'
    figIndex?: string
    caption?: string
  }>(),
  {
    variant: 'detail',
    figIndex: '01',
    caption: undefined,
  },
)

const isChart = computed(() => Boolean(props.cover?.startsWith('adaptive-')))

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
  <figure v-if="imgSrc" class="figure cover">
    <img
      :src="imgSrc"
      :alt="caption || (title ? `${title} 配图` : '项目配图')"
      class="figure__body cover__img"
      :class="{ 'cover__img--chart': isChart }"
      loading="eager"
      decoding="sync"
    />
    <figcaption v-if="caption || variant === 'detail'" class="figure__caption">
      {{ caption || `${title ?? '项目'} · 界面或实验图` }}
    </figcaption>
  </figure>
</template>

<style scoped>
.cover {
  margin: var(--space-5) 0 var(--space-8);
}

.cover__img {
  width: 100%;
  max-height: 460px;
  object-fit: cover;
  object-position: top;
}

.cover__img--chart {
  object-fit: contain;
  object-position: center;
  background-color: #ffffff;
  padding: var(--space-3);
}
</style>
