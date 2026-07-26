<script setup lang="ts">
/**
 * ProjectCover — 项目封面图版（Dossier v4）
 *
 * 接入全局图版系统（global.css .figure）：截图作为"档案图版"呈现 ——
 * 发丝框 + surface 底 + `fig. NN` mono 图注，与论文图版同构。
 * 懒加载策略保留（import.meta.glob 按需 import，不进主 bundle）。
 */
import { ref, watchEffect } from 'vue'

const props = withDefaults(defineProps<{
  /** 截图标识（对应 frontmatter.cover，匹配 src/assets/screenshots/{cover}.png） */
  cover?: string
  /** 项目标题，用于 alt 与图注 */
  title?: string
  /** 显示模式：detail 详情页图版 / thumb 卡片缩略 */
  variant?: 'detail' | 'thumb'
  /** 图版编号（"01" 起），detail 模式图注显示 */
  figIndex?: string
}>(), {
  variant: 'detail',
  figIndex: '01',
})

const imgLoaders = import.meta.glob('../../assets/screenshots/*.png', {
  query: '?url',
  import: 'default',
}) as Record<string, () => Promise<string>>

const imgSrc = ref<string | undefined>(undefined)

watchEffect(async () => {
  const cover = props.cover
  if (!cover) {
    imgSrc.value = undefined
    return
  }
  const key = Object.keys(imgLoaders).find((k) => k.endsWith(`/${cover}.png`))
  const loader = key ? imgLoaders[key] : undefined
  if (!loader) {
    imgSrc.value = undefined
    return
  }
  imgSrc.value = await loader()
})
</script>

<template>
  <figure
    v-if="imgSrc"
    :class="['figure', 'project-cover', `project-cover--${variant}`]"
  >
    <img
      :src="imgSrc"
      :alt="title ? `${title} 项目界面截图` : '项目界面截图'"
      class="figure__body project-cover__image"
      loading="lazy"
      decoding="async"
    />
    <figcaption v-if="variant === 'detail'" class="figure__caption">
      <span class="figure__index">fig. {{ figIndex }}</span>
      <span>{{ title ? `${title} · 界面预览` : '界面预览' }}</span>
    </figcaption>
  </figure>
</template>

<style scoped>
.project-cover--detail {
  margin-top: var(--space-8);
  margin-bottom: var(--space-10);
}

.project-cover__image {
  /* 统一 16:9 宽屏比例，3 张图比例不同但视觉一致 */
  aspect-ratio: 16 / 9;
  object-fit: cover;
  /* 保留顶部核心 UI（竖长截图底部通常是列表，顶部是 header/功能入口） */
  object-position: top;
}

/* thumb 模式 — 卡片内缩略：无图注，融入宿主卡片 */
.project-cover--thumb {
  border: none;
  border-radius: var(--radius-md);
  background: none;
}

/* 暗色模式：截图微降亮度，避免亮屏刺眼 */
:global([data-theme='dark']) .project-cover__image {
  filter: brightness(0.9);
}
</style>
