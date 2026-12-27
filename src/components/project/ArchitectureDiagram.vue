<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { architectureDiagrams, type ArchNodeCategory } from '@/data/architecture'

const props = defineProps<{
  architecture?: string
  projectTitle?: string
}>()

const data = computed(() =>
  props.architecture ? architectureDiagrams[props.architecture] : undefined,
)

const activeCategory = ref<ArchNodeCategory | null>(null)

const legendItems = computed(() => {
  const legend = data.value?.legend ?? []
  const seen = new Set<ArchNodeCategory>()
  return legend.filter((item) => {
    if (seen.has(item.category)) return false
    seen.add(item.category)
    return true
  })
})

const activeLabel = computed(() => {
  if (!activeCategory.value) return '全部'
  return legendItems.value.find((item) => item.category === activeCategory.value)?.label ?? '全部'
})

const matchedCount = computed(() => {
  if (!data.value) return 0
  let count = 0
  for (const layer of data.value.layers) {
    for (const node of layer.nodes) {
      if (!activeCategory.value || node.category === activeCategory.value) {
        count += 1
      }
    }
  }
  return count
})

function nodesGridClass(count: number): string {
  if (count === 4) return 'arch__nodes--4'
  if (count === 3 || count === 5 || count === 6) return 'arch__nodes--3'
  return ''
}

function selectCategory(category: ArchNodeCategory | null) {
  if (category === null) {
    activeCategory.value = null
    return
  }
  activeCategory.value = activeCategory.value === category ? null : category
}

watch(
  () => props.architecture,
  () => {
    activeCategory.value = null
  },
)
</script>

<template>
  <section
    v-if="data"
    id="architecture"
    class="arch"
    :aria-label="projectTitle ? `${projectTitle} 架构图` : '系统架构'"
  >
    <h2 class="section-title arch__title">系统分层</h2>
    <p v-if="data.subtitle" class="arch__sub mono">{{ data.subtitle }}</p>

    <div
      v-if="legendItems.length"
      class="arch__filter no-print"
      role="group"
      aria-label="按模块类别筛选"
    >
      <button
        type="button"
        class="arch__chip"
        :class="{ 'arch__chip--active': activeCategory === null }"
        :aria-pressed="activeCategory === null"
        @click="selectCategory(null)"
      >
        全部
      </button>
      <button
        v-for="item in legendItems"
        :key="item.category"
        type="button"
        class="arch__chip"
        :class="{ 'arch__chip--active': activeCategory === item.category }"
        :aria-pressed="activeCategory === item.category"
        @click="selectCategory(item.category)"
      >
        {{ item.label }}
      </button>
    </div>

    <p class="sr-only" aria-live="polite">
      {{ activeCategory ? `已筛选「${activeLabel}」，高亮 ${matchedCount} 个节点` : `显示全部 ${matchedCount} 个节点` }}
    </p>

    <div class="arch__layers">
      <div v-for="(layer, i) in data.layers" :key="layer.id" class="arch__layer">
        <div class="arch__layer-head">
          <span class="arch__layer-num mono">{{ String(i + 1).padStart(2, '0') }}</span>
          <div>
            <h3 class="arch__layer-title">{{ layer.title }}</h3>
            <p v-if="layer.subtitle" class="arch__layer-sub">{{ layer.subtitle }}</p>
          </div>
        </div>
        <ul class="arch__nodes" :class="nodesGridClass(layer.nodes.length)">
          <li
            v-for="node in layer.nodes"
            :key="node.label"
            class="arch__node"
            :class="{
              'arch__node--match': activeCategory !== null && node.category === activeCategory,
              'arch__node--dim': activeCategory !== null && node.category !== activeCategory,
            }"
          >
            <span class="arch__node-name">{{ node.label }}</span>
            <span v-if="node.sublabel" class="arch__node-sub mono">{{ node.sublabel }}</span>
          </li>
        </ul>
      </div>
    </div>

    <div v-if="data.sideNotes?.length" class="arch__notes">
      <div
        v-for="note in data.sideNotes"
        :key="note.title"
        class="arch__note"
        :class="`arch__note--${note.variant}`"
      >
        <h3 class="arch__note-title">{{ note.title }}</h3>
        <ul class="arch__note-list">
          <li v-for="item in note.items" :key="item">{{ item }}</li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.arch {
  scroll-margin-top: 5rem;
  margin-top: var(--space-10);
  padding-top: var(--space-8);
  border-top: 1px solid var(--color-border);
}

.arch__title {
  margin-bottom: var(--space-1);
}

.arch__sub {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  margin-bottom: var(--space-4);
  overflow-wrap: break-word;
}

.arch__filter {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: var(--space-5);
}

.arch__chip {
  padding: 4px 10px;
  border-radius: 9999px;
  font-size: 11px;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  color: var(--color-text-secondary);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  white-space: nowrap;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.arch__chip:hover {
  border-color: var(--color-accent-border);
  color: var(--color-accent);
}

.arch__chip--active {
  background-color: var(--color-accent-subtle);
  border-color: var(--color-accent);
  color: var(--color-accent);
  font-weight: var(--font-weight-semibold);
}

.arch__layers {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.arch__layer {
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background-color: var(--color-bg);
}

.arch__layer-head {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.arch__layer-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.75rem;
  height: 1.5rem;
  padding: 0 6px;
  border-radius: var(--radius-xs);
  background-color: var(--color-accent-subtle);
  border: 1px solid var(--color-accent-border);
  color: var(--color-accent);
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  flex-shrink: 0;
}

.arch__layer-title {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.arch__layer-sub {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  margin-top: 2px;
  overflow-wrap: break-word;
}

.arch__nodes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(170px, 100%), 1fr));
  gap: var(--space-2);
}

.arch__nodes--3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.arch__nodes--4 {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

@media (max-width: 720px) {
  .arch__nodes--3,
  .arch__nodes--4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 480px) {
  .arch__nodes--3,
  .arch__nodes--4 {
    grid-template-columns: 1fr;
  }
}

.arch__node {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-2) var(--space-3);
  background-color: var(--color-card);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-xs);
  transition:
    opacity var(--transition-fast),
    border-color var(--transition-fast),
    background-color var(--transition-fast);
}

.arch__node--match {
  border-color: var(--color-accent);
  background-color: var(--color-accent-subtle);
}

.arch__node--dim {
  opacity: 0.32;
}

.arch__node-name {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  overflow-wrap: break-word;
}

.arch__node-sub {
  font-size: 11px;
  color: var(--color-text-secondary);
  overflow-wrap: break-word;
}

.arch__notes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(210px, 100%), 1fr));
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.arch__note {
  padding: var(--space-4);
  border-radius: var(--radius-sm);
  background-color: var(--color-bg);
  border: 1px solid var(--color-border-strong);
  border-left: 3px solid var(--color-border-strong);
}

.arch__note--highlight {
  border-left-color: var(--color-accent);
}

.arch__note--security {
  border-left-color: var(--color-ink);
}

.arch__note--decision {
  border-color: var(--color-border);
  border-left-color: var(--color-text-muted);
}

.arch__note-title {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin-bottom: var(--space-2);
}

.arch__note-title::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background-color: var(--color-border-strong);
  flex-shrink: 0;
}

.arch__note--highlight .arch__note-title::before {
  background-color: var(--color-accent);
}

.arch__note--security .arch__note-title::before {
  background-color: var(--color-ink);
}

.arch__note--decision .arch__note-title::before {
  background-color: var(--color-text-muted);
}

.arch__note-list {
  padding-left: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.arch__note-list li {
  list-style-type: disc;
  font-size: 12px;
  color: var(--color-text-secondary);
  line-height: 1.55;
}

@media (prefers-reduced-motion: reduce) {
  .arch__chip,
  .arch__node {
    transition: none;
  }
}

@media print {
  .arch__filter {
    display: none !important;
  }

  .arch__layer,
  .arch__node,
  .arch__note {
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
  }

  .arch__note-title::before {
    background-color: #555555 !important;
  }

  .arch__node--dim {
    opacity: 1 !important;
  }

  .arch__layer-num {
    background-color: transparent !important;
    border-color: #999999 !important;
    color: #111111 !important;
  }
}
</style>
