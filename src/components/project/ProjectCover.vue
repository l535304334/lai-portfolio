<script setup lang="ts">
import { ref, watchEffect } from 'vue'

const props = withDefaults(defineProps<{
  /** 截图标识（对应 frontmatter.cover，匹配 src/assets/screenshots/{cover}.png） */
  cover?: string
  /** 项目标题，用于生成无障碍 alt 文本 */
  title?: string
  /** 显示模式：detail 详情页大图 / thumb 卡片缩略 */
  variant?: 'detail' | 'thumb'
}>(), {
  variant: 'detail',
})

/**
 * 批次4-P1: 按需加载 src/assets/screenshots/ 下 PNG 截图
 * 复用 ArchitectureDiagram 的 glob 模式，仅当 cover prop 存在时触发 import()
 * URL 不进入主 bundle，避免 eager 收集所有截图 URL
 */
const imgLoaders = import.meta.glob('../../assets/screenshots/*.png', {
  query: '?url',
  import: 'default',
}) as Record<string, () => Promise<string>>

/** 当前匹配到的截图 URL（异步加载，初始为 undefined） */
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
    :class="['project-cover', `project-cover--${variant}`]"
  >
    <figcaption v-if="variant === 'detail'" class="project-cover__caption mono">界面预览</figcaption>
    <img
      :src="imgSrc"
      :alt="title ? `${title} 项目界面截图` : '项目界面截图'"
      class="project-cover__image"
      loading="lazy"
      decoding="async"
    />
  </figure>
</template>

<style scoped>
/*
 * 批次4-P1: 项目封面截图（方案文档 P1.1）
 * Glass/Glow 重构：玻璃拟态外框包裹图片 + caption 发光 + 图片 hover 微光晕
 * - detail 模式：figure 玻璃外框 + caption glow + image hover glow
 * - thumb 模式：融入卡片，无 shadow（保持不变）
 * - 统一 aspect-ratio 16/9 + object-fit cover + object-position top
 * - loading="lazy" + decoding="async"，首屏不阻塞 LCP
 */

/* detail 模式 — 详情页封面：figure 玻璃拟态外框 */
.project-cover--detail {
  margin-top: var(--space-8);
  margin-bottom: var(--space-10);
  padding: var(--space-4);
  background-color: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-md);
  box-shadow: var(--inset-bevel), var(--shadow-md);
}

.project-cover__caption {
  display: block;
  font-size: var(--text-caption);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
  margin-bottom: var(--space-3);
  /* Amber 光晕，呼应玻璃外框 */
  text-shadow: 0 0 12px var(--glow-accent);
}

.project-cover__image {
  display: block;
  width: 100%;
  height: auto;
  /* 统一 16:9 宽屏比例，3 张图比例不同但视觉一致 */
  aspect-ratio: 16 / 9;
  object-fit: cover;
  /* 保留顶部核心 UI（竖长截图底部通常是列表，顶部是 header/功能入口） */
  object-position: top;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  /* 内描边建立深度，hover 叠加 Amber 微光晕 */
  box-shadow: var(--inset-ring);
  transition:
    filter var(--transition-fast),
    box-shadow var(--transition-fast) var(--ease-in-out);
}

/* detail 模式图片 hover 微光晕（thumb 模式不触发） */
.project-cover--detail .project-cover__image:hover {
  box-shadow: var(--inset-ring), 0 0 16px var(--glow-accent);
}

/* thumb 模式 — featured 卡片缩略 */
.project-cover--thumb {
  margin: 0;
}

.project-cover--thumb .project-cover__image {
  /* 卡片已有 elevation，缩略图不加 shadow，融入卡片 */
  border-radius: var(--radius-md);
  box-shadow: none;
  margin-bottom: var(--space-4);
}

/* 暗色模式：截图微降亮度，避免亮屏刺眼 */
:global([data-theme='dark']) .project-cover__image {
  filter: brightness(0.9);
}

@media (prefers-reduced-motion: reduce) {
  .project-cover__image {
    transition: none;
  }
  /* 保留基础玻璃阴影，移除 hover glow */
  .project-cover--detail .project-cover__image:hover {
    box-shadow: var(--inset-ring);
  }
}
</style>
