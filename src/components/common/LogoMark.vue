<script setup lang="ts">
/**
 * LogoMark — Portfolio v5 品牌标
 * 精密圆角方块 + mono L + 右下电光青蓝节点（与 favicon.svg 同构）
 */
import { computed } from 'vue'

type LogoSize = 'nav' | 'footer'

const props = withDefaults(defineProps<{ size?: LogoSize }>(), {
  size: 'nav',
})

const sizeConfig: Record<LogoSize, { container: number; fontSize: number; node: number }> = {
  nav: { container: 30, fontSize: 16, node: 7 },
  footer: { container: 26, fontSize: 14, node: 6 },
}

const config = computed(() => sizeConfig[props.size])
</script>

<template>
  <span
    class="logo-mark"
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
.logo-mark {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--logo-size);
  height: var(--logo-size);
  border-radius: var(--radius-sm);
  background-color: var(--color-ink);
  flex-shrink: 0;
}

.logo-mark__letter {
  font-family: var(--font-mono);
  font-size: var(--logo-font-size);
  font-weight: var(--font-weight-semibold);
  color: var(--color-on-ink);
  line-height: 1;
}

.logo-mark__node {
  position: absolute;
  right: -2px;
  bottom: -2px;
  width: var(--logo-node-size);
  height: var(--logo-node-size);
  border-radius: 50%;
  background-color: var(--color-accent-mark);
  box-shadow: 0 0 0 2px var(--color-bg);
}
</style>
