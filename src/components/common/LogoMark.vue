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
  border-radius: 7px;
  background: linear-gradient(135deg, var(--color-accent), #2563eb);
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  flex-shrink: 0;
  box-shadow: 0 2px 6px rgba(29, 78, 216, 0.28);
}

.logo-mark--footer {
  width: 22px;
  height: 22px;
  border-radius: 5px;
  font-size: 11px;
}
</style>
