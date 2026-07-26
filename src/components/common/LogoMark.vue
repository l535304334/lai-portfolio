<script setup lang="ts">
/**
 * LogoMark — 品牌符号「光斑字母 L」
 *
 * 来源：Portfolio Design Review Phase 0 — logo-mark.html 候选 C
 * 规范：Portfolio Design Review Phase 8 — Brand System 全站复用
 *
 * 触点规格：
 * - nav: 36px 圆形 + Amber 光斑 + 白色 L 字母
 * - footer: 28px 版本
 * - favicon: 16px 极简版，纯 Amber 圆点 + L 剪影
 */
import { computed } from 'vue'

type LogoSize = 'nav' | 'footer' | 'favicon'

interface Props {
  size?: LogoSize
}

const props = withDefaults(defineProps<Props>(), {
  size: 'nav',
})

// 尺寸映射 — 容器直径 / 字母字号
const sizeConfig: Record<LogoSize, { container: number; fontSize: number }> = {
  nav: { container: 36, fontSize: 22 },
  footer: { container: 28, fontSize: 16 },
  favicon: { container: 16, fontSize: 10 },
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
    }"
    aria-label="赖睿轩"
    role="img"
  >
    <span class="logo-mark__spot" aria-hidden="true"></span>
    <span class="logo-mark__letter">L</span>
  </span>
</template>

<style scoped>
/* 光斑字母 L — 圆形容器 + Amber 光斑 + L 字母
 * 匹配画布原型 logo-mark.html 候选 C 的实现方式
 * 深色底（foreground 反转）增强 Amber 对比度 */
.logo-mark {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--logo-size);
  height: var(--logo-size);
  border-radius: 50%;
  background-color: var(--color-text-primary);
  flex-shrink: 0;
}

/* Amber 光斑层 — 半透明圆形背景，增强光斑浓度 */
.logo-mark__spot {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 70%;
  height: 70%;
  border-radius: 50%;
  background-color: var(--color-accent-light);
  transform: translate(-50%, -50%);
  pointer-events: none;
}

/* L 字母 — 白色（light 模式）/ 黑色（dark 模式，on-accent 反转） */
.logo-mark__letter {
  position: relative;
  z-index: 1;
  font-family: var(--font-sans);
  font-size: var(--logo-font-size);
  font-weight: var(--font-weight-medium);
  color: var(--color-bg);
  line-height: 1;
  letter-spacing: -0.04em;
}
</style>
