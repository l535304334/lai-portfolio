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
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 5px;
  background-color: var(--color-ink);
  color: var(--color-ink-contrast);
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  flex-shrink: 0;
}

.logo-mark--footer {
  width: 22px;
  height: 22px;
  border-radius: 4px;
  font-size: 11px;
}
</style>
