<script setup lang="ts">
import { personal } from 'virtual:personal-content'
import MarkdownContent from '@/components/project/MarkdownContent.vue'
</script>

<template>
  <main v-if="personal" class="about container">
    <h1 class="about__title">{{ personal.title }}</h1>
    <MarkdownContent :html="personal.html" />
  </main>
</template>

<style scoped>
.about__title {
  font-size: var(--text-xl);
  font-weight: var(--font-weight-semibold);
  margin-bottom: var(--space-6);
}
</style>
