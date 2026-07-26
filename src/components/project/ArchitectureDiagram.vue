<script setup lang="ts">
import { computed } from 'vue'
import { useScrollReveal } from '@/composables/useScrollReveal'
import { architectureDiagrams } from '@/data/architecture'

/**
 * ArchitectureDiagram — System as Artifact
 *
 * 用 HTML/CSS 组件替代固定宽度 SVG，解决两大痛点：
 *   1. 横向滚动条溢出 — 完全响应式 grid + flex-wrap，max-width: 100%
 *   2. Light/Dark 双模式 — 全部颜色走 CSS 变量，category 色在组件内定义并 dark 覆盖
 *
 * API（保持不变）：接收 architecture 标识（= 项目 frontmatter.architecture，与 slug 同值）
 * 与可选 projectTitle（用于 aria-label）。若 architecture 未匹配数据，组件整体不渲染。
 */
const props = defineProps<{
  /** 架构图标识（对应 frontmatter.architecture，匹配 src/data/architecture 键） */
  architecture?: string
  /** 项目标题，用于生成无障碍 aria-label */
  projectTitle?: string
}>()

/** 同步查找架构数据；未匹配时返回 undefined，组件 v-if 自动隐藏 */
const data = computed(() =>
  props.architecture ? architectureDiagrams[props.architecture] : undefined,
)

/** 层级容器作为 Scroll Reveal target — 驱动层级 stagger 入场 */
const { target: diagramLayers } = useScrollReveal()

/** 节点入场延迟（基于层级序号 + 节点序号，形成跨层级的连续错峰波） */
function nodeDelay(layerIndex: number, nodeIndex: number): string {
  return `calc(var(--stagger-step) * ${layerIndex + nodeIndex})`
}
</script>

<template>
  <section
    v-if="data"
    class="arch-diagram"
    :aria-label="projectTitle ? `${projectTitle} 架构图` : '项目架构图'"
  >
    <!-- Eyebrow caption -->
    <p class="arch-diagram__caption mono">架构图</p>
    <header class="arch-diagram__header">
      <h2 class="arch-diagram__title">{{ data.title }}</h2>
      <p v-if="data.subtitle" class="arch-diagram__subtitle">{{ data.subtitle }}</p>
    </header>

    <!-- 层级栈：垂直堆叠，层间向下箭头表示数据流 -->
    <div
      ref="diagramLayers"
      class="arch-layers"
      data-stagger-group
    >
      <template v-for="(layer, li) in data.layers" :key="layer.id">
        <article
          class="arch-layer glass"
          :data-stagger-index="Math.min(li, 5)"
        >
          <header class="arch-layer__head">
            <div class="arch-layer__head-text">
              <h3 class="arch-layer__title">{{ layer.title }}</h3>
              <p v-if="layer.subtitle" class="arch-layer__subtitle mono">{{ layer.subtitle }}</p>
            </div>
            <span class="arch-layer__index mono">{{ String(li + 1).padStart(2, '0') }}</span>
          </header>

          <ul class="arch-layer__nodes">
            <li
              v-for="(node, ni) in layer.nodes"
              :key="node.label"
              class="arch-node glass"
              :class="[`arch-node--${node.category}`]"
              :style="{ animationDelay: nodeDelay(li, ni) }"
            >
              <span class="arch-node__label">{{ node.label }}</span>
              <span v-if="node.sublabel" class="arch-node__sublabel mono">{{ node.sublabel }}</span>
            </li>
          </ul>
        </article>

        <!-- 层间数据流箭头（最后一层之后不渲染） -->
        <div v-if="li < data.layers.length - 1" class="arch-flow" aria-hidden="true">
          <span class="arch-flow__chevron"></span>
        </div>
      </template>
    </div>

    <!-- 侧边注释：主架构图下方水平排列 -->
    <div v-if="data.sideNotes?.length" class="arch-side-notes">
      <aside
        v-for="note in data.sideNotes"
        :key="note.title"
        class="arch-side-note glass"
        :class="[`arch-side-note--${note.variant}`]"
      >
        <h4 class="arch-side-note__title">{{ note.title }}</h4>
        <ul class="arch-side-note__items">
          <li v-for="item in note.items" :key="item" class="arch-side-note__item">{{ item }}</li>
        </ul>
      </aside>
    </div>

    <!-- 图例 -->
    <footer class="arch-legend glass">
      <ul class="arch-legend__list">
        <li
          v-for="item in data.legend"
          :key="item.category"
          class="arch-legend__item"
        >
          <span
            class="arch-legend__dot"
            :class="[`arch-legend__dot--${item.category}`]"
            aria-hidden="true"
          ></span>
          <span class="arch-legend__label">{{ item.label }}</span>
        </li>
      </ul>
    </footer>
  </section>
</template>

<style scoped>
/*
 * System as Artifact — ArchitectureDiagram (HTML/CSS 重构)
 *
 * 设计语言：Kimi 克制 + 玻璃拟态 + Amber accent + 内阴影斜切材质
 * 关键约束：max-width 100% / 节点 flex-wrap / 零横向溢出 / Light-Dark 自适配
 */

/* ===== Category 色 CSS 变量（组件级，Light/Dark 自适配）=====
 * core/support/security/infra 复用全局 token（自动跟随主题）
 * advanced/cache/audit/data 为本组件独有色，light 给原色，dark 提亮 */
.arch-diagram {
  --cat-core: var(--color-accent);
  --cat-support: var(--color-text-secondary);
  --cat-security: var(--color-accent-strong);
  --cat-infra: var(--color-text-muted);
  --cat-advanced: #8b5cf6;
  --cat-cache: #ef4444;
  --cat-audit: #14b8a6;
  --cat-data: #3b82f6;

  /* sideNote variant 色 */
  --note-highlight: var(--color-accent);
  --note-security: #ef4444;
  --note-decision: #8b5cf6;

  position: relative;
  margin-top: var(--space-10);
  margin-bottom: var(--space-10);
  padding: var(--space-6);
  max-width: 100%;
  min-width: 0;
}

/* Dark 模式：独有色提亮以保证对比度，token 映射色自动跟随 */
:global([data-theme='dark']) .arch-diagram {
  --cat-advanced: #a78bfa;
  --cat-cache: #f87171;
  --cat-audit: #2dd4bf;
  --cat-data: #60a5fa;
  --note-security: #f87171;
  --note-decision: #a78bfa;
}

/* ===== Eyebrow / Header ===== */
.arch-diagram__caption {
  font-size: var(--text-caption);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
  margin-bottom: var(--space-2);
  text-shadow: 0 0 12px var(--glow-accent);
}

.arch-diagram__header {
  margin-bottom: var(--space-6);
}

.arch-diagram__title {
  font-size: var(--text-2xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
}

.arch-diagram__subtitle {
  margin-top: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-snug);
}

/* ===== 层级栈 ===== */
.arch-layers {
  display: flex;
  flex-direction: column;
  gap: 0; /* 层间间距由 arch-flow 提供 */
  min-width: 0;
}

/* 单个层级卡片 — glass + Amber accent line */
.arch-layer {
  position: relative;
  padding: var(--space-4);
  border-radius: var(--radius-md);
  min-width: 0;
}

/* header 左侧 Amber accent 竖线 */
.arch-layer__head {
  position: relative;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  padding-bottom: var(--space-3);
  margin-bottom: var(--space-3);
  border-bottom: 1px solid var(--color-border);
}

.arch-layer__head::before {
  content: '';
  position: absolute;
  left: 0;
  top: 2px;
  bottom: calc(var(--space-3) + 1px);
  width: 3px;
  background: var(--color-accent);
  border-radius: var(--radius-xs);
  box-shadow: 0 0 10px var(--glow-accent);
}

.arch-layer__head-text {
  padding-left: var(--space-3);
  min-width: 0;
}

.arch-layer__title {
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-body);
  line-height: var(--leading-snug);
}

.arch-layer__subtitle {
  margin-top: var(--space-1);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: 0;
  overflow-wrap: break-word;
}

.arch-layer__index {
  flex-shrink: 0;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-micro);
  opacity: 0.7;
}

/* 节点网格 — auto-fill minmax，小屏自动换行，永不溢出 */
.arch-layer__nodes {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: var(--space-2);
  min-width: 0;
}

/* ===== 节点卡片（.glass 提供背景/模糊/边框/阴影，此处仅加 category 左边框 + hover）===== */
.arch-node {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-3);
  border-left: 3px solid var(--cat-color, var(--color-border-strong));
  border-radius: var(--radius-sm);
  min-width: 0;
  overflow: hidden;
  transition:
    transform var(--transition-fast) var(--ease-out),
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out);
}

.arch-node__label {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  line-height: var(--leading-snug);
  overflow-wrap: break-word;
}

.arch-node__sublabel {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: 0;
  line-height: var(--leading-snug);
  overflow-wrap: break-word;
}

/* category → 颜色变量映射 */
.arch-node--core {
  --cat-color: var(--cat-core);
  /* Phase 3: core 节点持续 Amber glow — 架构图品牌锚点 */
  box-shadow:
    var(--inset-bevel),
    0 0 12px color-mix(in srgb, var(--cat-core) 25%, transparent),
    var(--shadow-sm);
}
.arch-node--support { --cat-color: var(--cat-support); }
.arch-node--advanced { --cat-color: var(--cat-advanced); }
.arch-node--cache { --cat-color: var(--cat-cache); }
.arch-node--audit { --cat-color: var(--cat-audit); }
.arch-node--data { --cat-color: var(--cat-data); }
.arch-node--security { --cat-color: var(--cat-security); }
.arch-node--infra { --cat-color: var(--cat-infra); }

/* hover：scale + glow + border-strong（compositor 友好属性）*/
.arch-node:hover {
  transform: translateY(-2px) scale(1.03);
  border-color: var(--cat-color, var(--color-border-strong));
  border-left-color: var(--cat-color, var(--color-border-strong));
  box-shadow:
    var(--inset-bevel),
    0 0 var(--glow-spread) color-mix(in srgb, var(--cat-color, var(--color-accent)) 45%, transparent),
    var(--shadow-md);
  z-index: 1;
}

/* ===== 层间数据流箭头 ===== */
.arch-flow {
  display: flex;
  justify-content: center;
  align-items: center;
  height: var(--space-6);
  margin: var(--space-1) 0;
}

.arch-flow__chevron {
  width: 9px;
  height: 9px;
  border-right: 2px solid var(--color-text-muted);
  border-bottom: 2px solid var(--color-text-muted);
  transform: rotate(45deg);
  opacity: 0.5;
  transition: opacity var(--transition-fast) var(--ease-in-out);
}

.arch-layer:hover + .arch-flow .arch-flow__chevron,
.arch-flow:hover .arch-flow__chevron {
  opacity: 0.85;
  border-color: var(--color-accent);
}

/* ===== 侧边注释 ===== */
.arch-side-notes {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-3);
  margin-top: var(--space-6);
}

.arch-side-note {
  position: relative;
  padding: var(--space-4) var(--space-4) var(--space-4) var(--space-5);
  border-radius: var(--radius-md);
  min-width: 0;
}

/* variant 左侧 accent 线 */
.arch-side-note::before {
  content: '';
  position: absolute;
  left: 0;
  top: var(--space-3);
  bottom: var(--space-3);
  width: 3px;
  border-radius: var(--radius-xs);
}

.arch-side-note--highlight::before {
  background: var(--note-highlight);
  box-shadow: 0 0 10px var(--glow-accent);
}
.arch-side-note--security::before {
  background: var(--note-security);
  box-shadow: 0 0 10px color-mix(in srgb, var(--note-security) 50%, transparent);
}
.arch-side-note--decision::before {
  background: var(--note-decision);
  box-shadow: 0 0 10px color-mix(in srgb, var(--note-decision) 50%, transparent);
}

.arch-side-note__title {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-caption);
  margin-bottom: var(--space-2);
}

.arch-side-note__items {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.arch-side-note__item {
  position: relative;
  padding-left: var(--space-4);
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  line-height: var(--leading-snug);
  overflow-wrap: break-word;
}

.arch-side-note__item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.55em;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-text-muted);
}

/* ===== 图例 ===== */
.arch-legend {
  margin-top: var(--space-6);
  padding: var(--space-4);
  border-radius: var(--radius-md);
}

.arch-legend__list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-4);
}

.arch-legend__item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.arch-legend__dot {
  width: 10px;
  height: 10px;
  border-radius: var(--radius-xs);
  flex-shrink: 0;
  box-shadow: 0 0 8px color-mix(in srgb, var(--cat-color, var(--color-accent)) 45%, transparent);
}

.arch-legend__dot--core { background: var(--cat-core); --cat-color: var(--cat-core); }
.arch-legend__dot--support { background: var(--cat-support); --cat-color: var(--cat-support); }
.arch-legend__dot--advanced { background: var(--cat-advanced); --cat-color: var(--cat-advanced); }
.arch-legend__dot--cache { background: var(--cat-cache); --cat-color: var(--cat-cache); }
.arch-legend__dot--audit { background: var(--cat-audit); --cat-color: var(--cat-audit); }
.arch-legend__dot--data { background: var(--cat-data); --cat-color: var(--cat-data); }
.arch-legend__dot--security { background: var(--cat-security); --cat-color: var(--cat-security); }
.arch-legend__dot--infra { background: var(--cat-infra); --cat-color: var(--cat-infra); }

.arch-legend__label {
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  letter-spacing: var(--tracking-caption);
}

/* ===== 节点入场动画（层级 stagger 的二级波）=====
 * 由 .arch-layers 上的 data-reveal 状态驱动（复用 useScrollReveal）：
 *   ready   → 节点下沉等待（layer 自身的 opacity:0 会遮罩，这里只加 transform）
 *   visible → 节点上浮入场，按 inline animation-delay 错峰
 * 未挂载 / 无 IO / reduced-motion → data-reveal 不被设置 → 节点保持可见，无动画 */
.arch-layers[data-reveal='ready'] .arch-node {
  transform: translateY(8px);
  will-change: transform;
}

.arch-layers[data-reveal='visible'] .arch-node {
  animation: archNodeRise var(--duration-reveal) var(--ease-out) backwards;
}

@keyframes archNodeRise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* ===== 响应式 ===== */
@media (min-width: 768px) {
  .arch-diagram {
    padding: var(--space-8);
  }
  .arch-layer {
    padding: var(--space-5);
  }
  .arch-side-notes {
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  }
}

@media (max-width: 480px) {
  .arch-layer__nodes {
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  }
  .arch-diagram {
    padding: var(--space-4);
  }
}

/* ===== 无障碍：降低动效偏好 ===== */
@media (prefers-reduced-motion: reduce) {
  .arch-node {
    transition: none;
  }
  .arch-node:hover {
    transform: none;
  }
  .arch-layers[data-reveal='ready'] .arch-node,
  .arch-layers[data-reveal='visible'] .arch-node {
    transform: none;
    animation: none;
    opacity: 1;
  }
  .arch-flow__chevron {
    transition: none;
  }
}
</style>
