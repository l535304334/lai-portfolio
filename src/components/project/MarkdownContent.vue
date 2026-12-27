<script setup lang="ts">
defineProps<{ html: string }>()
</script>

<template>
  <div class="prose" v-html="html" />
</template>

<style scoped>
.prose {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  line-height: var(--leading-prose);
}

.prose :deep(h2) {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin-top: var(--space-8);
  padding-top: var(--space-6);
  border-top: 1px solid var(--color-border);
  margin-bottom: var(--space-3);
  line-height: 1.4;
}

.prose :deep(h2::before) {
  content: '';
  display: inline-block;
  width: 3px;
  height: 1em;
  border-radius: 9999px;
  background-color: var(--color-accent);
  flex-shrink: 0;
}

.prose :deep(h2:first-child) {
  margin-top: 0;
  padding-top: 0;
  border-top: none;
}

.prose :deep(h3) {
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin-top: var(--space-6);
  margin-bottom: var(--space-2);
}

.prose :deep(p) {
  margin-bottom: var(--space-4);
}

.prose :deep(strong) {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-medium);
}

.prose :deep(ul),
.prose :deep(ol) {
  margin: var(--space-3) 0 var(--space-4);
  padding: var(--space-4) var(--space-5) var(--space-4) var(--space-8);
  background-color: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.prose :deep(ul li:last-child),
.prose :deep(ol li:last-child) {
  margin-bottom: 0;
}

.prose :deep(ul li) {
  list-style-type: disc;
  margin-bottom: var(--space-2);
}

.prose :deep(ol li) {
  list-style-type: decimal;
  margin-bottom: var(--space-2);
}

.prose :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: var(--space-5) 0;
  font-size: var(--text-sm);
  display: block;
  overflow-x: auto;
}

.prose :deep(thead th) {
  text-align: left;
  font-weight: var(--font-weight-medium);
  color: var(--color-text-muted);
  padding: var(--space-2) var(--space-3);
  border-bottom: 1px solid var(--color-border-strong);
  white-space: nowrap;
}

.prose :deep(tbody td) {
  padding: var(--space-2) var(--space-3);
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.prose :deep(blockquote) {
  margin: var(--space-5) 0;
  padding-left: var(--space-4);
  border-left: 2px solid var(--color-border-strong);
  color: var(--color-text-secondary);
}

.prose :deep(blockquote p:last-child) {
  margin-bottom: 0;
}

.prose :deep(hr) {
  margin: var(--space-8) 0;
  border: none;
  border-top: 1px solid var(--color-border);
}

.prose :deep(img) {
  max-width: 100%;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  margin: var(--space-5) 0;
}
</style>
