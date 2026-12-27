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
  overflow-wrap: break-word;
}

.prose :deep(h2) {
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin-top: var(--space-8);
  padding-top: var(--space-6);
  border-top: 1px solid var(--color-border);
  margin-bottom: var(--space-3);
  line-height: 1.4;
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

.prose :deep(:not(pre) > code) {
  padding: 0.12em 0.42em;
  margin: 0 0.1em;
  background-color: var(--color-surface);
  color: var(--color-text-primary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xs);
  font-family: var(--font-mono);
  font-size: 0.85em;
  overflow-wrap: break-word;
}

.prose :deep(table) {
  display: table;
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  margin: var(--space-5) 0;
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
  background-color: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.prose :deep(thead th) {
  text-align: left;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  background-color: var(--color-surface);
  padding: var(--space-2) var(--space-4);
  border-bottom: 1px solid var(--color-border-strong);
  white-space: nowrap;
}

.prose :deep(thead th:first-child) {
  border-top-left-radius: calc(var(--radius-sm) - 1px);
}

.prose :deep(thead th:last-child) {
  border-top-right-radius: calc(var(--radius-sm) - 1px);
}

.prose :deep(tbody td) {
  padding: var(--space-2) var(--space-4);
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text-secondary);
}

.prose :deep(tbody tr:nth-child(even) td) {
  background-color: var(--color-bg);
}

.prose :deep(tbody tr:last-child td) {
  border-bottom: none;
}

.prose :deep(tbody tr:last-child td:first-child) {
  border-bottom-left-radius: calc(var(--radius-sm) - 1px);
}

.prose :deep(tbody tr:last-child td:last-child) {
  border-bottom-right-radius: calc(var(--radius-sm) - 1px);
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

@media (max-width: 600px) {
  .prose :deep(ul),
  .prose :deep(ol) {
    padding: var(--space-3) var(--space-4) var(--space-3) var(--space-6);
  }

  .prose :deep(table) {
    display: block;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .prose :deep(thead th),
  .prose :deep(tbody td) {
    padding: var(--space-2) var(--space-3);
    white-space: nowrap;
  }
}

@media print {
  .prose :deep(:not(pre) > code) {
    background-color: #f4f4f4 !important;
    border-color: #d4d4d4 !important;
    color: #111111 !important;
  }

  .prose :deep(table) {
    display: table;
    width: 100%;
    overflow: visible;
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
  }

  .prose :deep(thead th) {
    background-color: #f4f4f4 !important;
    color: #111111 !important;
    border-bottom-color: #999999 !important;
  }

  .prose :deep(tbody tr:nth-child(even) td) {
    background-color: transparent !important;
  }
}
</style>
