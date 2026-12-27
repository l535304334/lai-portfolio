<script setup lang="ts">
/**
 * ProjectCover — 项目封面 / 图版组件（Portfolio v5.0）
 *
 * 使用 eager glob 映射图片 URL（零异步闪白），并默认 eager 加载避免快速滚动/打印白框。
 * 自动识别图表类 PNG（adaptive-*）：使用 contain + 白色衬底避免裁切坐标轴与图例。
 */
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
  <figure
    v-if="imgSrc"
    class="figure project-cover"
    :class="[
      `project-cover--${variant}`,
      { 'project-cover--chart': isChart },
    ]"
  >
    <img
      :src="imgSrc"
      :alt="caption || (title ? `${title} 截图或实验图` : '项目配图')"
      class="figure__body project-cover__image"
      :class="{ 'project-cover__image--chart': isChart }"
      loading="eager"
      decoding="sync"
    />
    <figcaption v-if="variant === 'detail'" class="figure__caption">
      <span class="figure__index">fig. {{ figIndex }}</span>
      <span>{{ caption || (title ? `${title} · 实机预览 / 实验数据` : '界面预览') }}</span>
    </figcaption>
  </figure>
</template>

<style scoped>
.project-cover--detail {
  margin-top: var(--space-5);
  margin-bottom: var(--space-6);
}

.project-cover__image {
  aspect-ratio: 16 / 9;
  object-fit: cover;
  object-position: top;
}

.project-cover__image--chart {
  object-fit: contain;
  object-position: center;
  background-color: #ffffff;
  padding: var(--space-3);
}

.project-cover--thumb {
  border-radius: var(--radius-sm);
  border-color: var(--color-border);
}

.project-cover--thumb.project-cover--chart {
  background-color: #ffffff;
}

:global([data-theme='dark']) .project-cover__image:not(.project-cover__image--chart) {
  filter: brightness(0.95);
}
</style>
