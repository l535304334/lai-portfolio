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
  width: 24px;
  height: 24px;
  border-radius: 4px;
  background-color: var(--color-text-primary);
  color: var(--color-bg);
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  flex-shrink: 0;
}

.logo-mark--footer {
  width: 20px;
  height: 20px;
  font-size: 11px;
}
</style>
