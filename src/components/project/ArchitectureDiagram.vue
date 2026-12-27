<script setup lang="ts">
import { computed } from 'vue'
import { architectureDiagrams } from '@/data/architecture'

const props = defineProps<{
  architecture?: string
  projectTitle?: string
}>()

const data = computed(() =>
  props.architecture ? architectureDiagrams[props.architecture] : undefined,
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

    <div class="arch__layers">
      <div v-for="(layer, i) in data.layers" :key="layer.id" class="arch__layer">
        <div class="arch__layer-head">
          <span class="arch__layer-num mono">{{ String(i + 1).padStart(2, '0') }}</span>
          <div>
            <h3 class="arch__layer-title">{{ layer.title }}</h3>
            <p v-if="layer.subtitle" class="arch__layer-sub">{{ layer.subtitle }}</p>
          </div>
        </div>
        <ul class="arch__nodes">
          <li v-for="node in layer.nodes" :key="node.label" class="arch__node">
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
  margin-bottom: var(--space-5);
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
}

.arch__nodes {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: var(--space-2);
}

.arch__node {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-2) var(--space-3);
  background-color: var(--color-card);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-xs);
}

.arch__node-name {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.arch__node-sub {
  font-size: 11px;
  color: var(--color-text-secondary);
  overflow-wrap: break-word;
}

.arch__notes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.arch__note {
  padding: var(--space-4);
  border-radius: var(--radius-sm);
  background-color: var(--color-bg);
  border: 1px solid var(--color-border);
  border-top: 2px solid var(--color-accent);
}

.arch__note--decision {
  border-top-color: var(--color-border-strong);
}

.arch__note-title {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin-bottom: var(--space-2);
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
</style>
