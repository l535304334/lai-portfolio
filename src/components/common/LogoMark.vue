<script setup lang="ts">
/**
 * LogoMark — 品牌符号「L · 轨迹节点」（Dossier v4）
 *
 * 定义：墨色圆形容器 + on-ink 字母 L + 右下角一枚 Amber 节点。
 * 节点与全站"轨迹线"母题（R1）同构 —— Logo 即轨迹上的一个点。
 * v4 变更：删除 v4-era「光斑」概念（与反发光纪律冲突），改为实色节点。
 *
 * 触点规格：
 * - nav: 32px / footer: 28px / favicon: 16px（public/favicon.svg 同构实现）
 */
import { computed } from 'vue'

type LogoSize = 'nav' | 'footer' | 'favicon'

interface Props {
  size?: LogoSize
}

const props = withDefaults(defineProps<Props>(), {
  size: 'nav',
})

// 尺寸映射 — 容器直径 / 字母字号 / 节点直径
const sizeConfig: Record<LogoSize, { container: number; fontSize: number; node: number }> = {
  nav: { container: 32, fontSize: 18, node: 8 },
  footer: { container: 28, fontSize: 16, node: 7 },
  favicon: { container: 16, fontSize: 10, node: 5 },
}

const config = computed(() => sizeConfig[props.size])
</script>

<template>
  <span
    class="logo-mark"
    :class="`logo-mark--${size}`"
    :style="{
      '--logo-size': `${config.container}px`,
      '--logo-font-size': `${config.fontSize}px`,
      '--logo-node-size': `${config.node}px`,
    }"
    aria-label="赖睿轩"
    role="img"
  >
    <span class="logo-mark__letter">L</span>
    <span class="logo-mark__node" aria-hidden="true"></span>
  </span>
</template>

<style scoped>
/* 墨色圆 + 轨迹节点 — 与主按钮同为 ink 语言，节点用 accent-mark */
.logo-mark {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--logo-size);
  height: var(--logo-size);
  border-radius: 50%;
  background-color: var(--color-ink);
  flex-shrink: 0;
}

.logo-mark__letter {
  font-family: var(--font-mono);
  font-size: var(--logo-font-size);
  font-weight: var(--font-weight-medium);
  color: var(--color-on-ink);
  line-height: 1;
  letter-spacing: 0;
  /* 视觉居中微调：mono 大写 L 重心偏左下 */
  transform: translateX(1px);
}

/* 轨迹节点 — 圆边右下角，带画布色描边（与背景分离） */
.logo-mark__node {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: var(--logo-node-size);
  height: var(--logo-node-size);
  border-radius: 50%;
  background-color: var(--color-accent-mark);
  box-shadow: 0 0 0 2px var(--color-bg);
}
</style>
