<script setup lang="ts">
import { personal } from 'virtual:personal-content'
import MarkdownContent from '@/components/project/MarkdownContent.vue'
</script>

<template>
  <div v-if="personal" class="about container container--article">
    <div class="about__card surface-card">
      <h1 class="section-title about__title">{{ personal.title }}</h1>
      <MarkdownContent :html="personal.html" />
    </div>
  </div>
</template>

<style scoped>
.about__card {
  padding: var(--space-8);
}

.about__title {
  font-size: var(--text-xl);
  font-weight: var(--font-weight-semibold);
  padding-bottom: var(--space-4);
  margin-bottom: var(--space-5);
  border-bottom: 1px solid var(--color-border);
}

@media (max-width: 768px) {
  .about__card {
    padding: var(--space-6);
  }
}

@media (max-width: 600px) {
  .about__card {
    padding: var(--space-5);
  }

  .about__title {
    font-size: var(--text-lg);
    margin-bottom: var(--space-4);
  }
}

@media print {
  .about__card {
    padding: 0 !important;
  }

  .about__title {
    color: #111111 !important;
    border-bottom-color: #d4d4d4 !important;
  }
}
</style>
