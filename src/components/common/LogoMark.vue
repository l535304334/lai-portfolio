<script setup lang="ts">
withDefaults(defineProps<{ size?: 'nav' | 'footer' }>(), {
  size: 'nav',
})
</script>

<template>
  <span class="logo-mark mono" :class="`logo-mark--${size}`" aria-hidden="true">L</span>
</template>

<style scoped>
.logo-mark {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background-color: var(--color-ink);
  color: var(--color-ink-contrast);
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  flex-shrink: 0;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    inset 0 -1px 0 rgba(0, 0, 0, 0.18);
}

.logo-mark::after {
  content: '';
  position: absolute;
  right: 4px;
  bottom: 4px;
  width: 4px;
  height: 4px;
  border-right: 1px solid var(--color-accent);
  border-bottom: 1px solid var(--color-accent);
  pointer-events: none;
  transition: border-color var(--transition-fast) var(--ease-in-out);
}

/* v8：30s 速审开启时，角落标记由深松绿切为暖铜高亮（细微模式反馈） */
:global(html[data-brief='true']) .logo-mark::after {
  border-color: var(--color-brief);
}

.logo-mark--footer {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  font-size: 11px;
}

.logo-mark--footer::after {
  right: 3px;
  bottom: 3px;
  width: 3px;
  height: 3px;
}
</style>
