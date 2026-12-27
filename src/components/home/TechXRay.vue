<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { ScanSearch } from 'lucide-vue-next'
import { projectSummaries } from 'virtual:content'
import {
  TECH_GROUPS,
  TECH_ITEMS,
  findTechItem,
  getMatchedSlugs,
} from '@/data/tech-evidence'
import { useSound } from '@/composables/useSound'

/**
 * 技术栈 X-Ray 聚光灯
 * - 4 组 12 项技术胶囊；点击激活 / 再次点击取消（aria-pressed）
 * - 状态由父级 ProjectGallery 持有（激活时父级自动把筛选切回 all）
 * - 激活后：状态变为「命中 N 个项目 · 证据链已展开」，胶囊下方展开证据索引单，
 *   每条可直达 `/projects/<slug>#<challengeAnchor>`；Esc 或点击空白处退出
 */
const props = withDefaults(
  defineProps<{
    /** 当前激活的技术名称；null 表示未点亮 */
    activeTech: string | null
    /** 当前页面真实渲染的项目 slug（用于核对点亮数量） */
    projectSlugs?: string[]
  }>(),
  {
    activeTech: null,
    projectSlugs: () => [],
  },
)

const emit = defineEmits<{
  (e: 'update:active-tech', value: string | null): void
}>()

const { playSound } = useSound()
const rootRef = ref<HTMLElement | null>(null)

const activeItem = computed(() => findTechItem(props.activeTech))
const isActive = computed(() => Boolean(activeItem.value))
const matchedCount = computed(
  () => new Set(getMatchedSlugs(props.activeTech, props.projectSlugs)).size,
)

const statusText = computed(() => {
  if (activeItem.value) {
    return `命中 ${matchedCount.value} 个项目 · 证据链已展开`
  }
  return `${TECH_ITEMS.length} 项技术 · 点击反查源码证据`
})

const projectTitleMap = computed(
  () => new Map(projectSummaries.map((project) => [project.slug, project.title])),
)

/** 证据索引单：只保留当前页面真实渲染的项目，每条写明项目名、核心机制与难点锚点 */
const indexEntries = computed(() => {
  const item = activeItem.value
  if (!item) return []
  const available = props.projectSlugs.length ? new Set(props.projectSlugs) : null
  const seen = new Set<string>()
  return item.evidence
    .filter((entry) => {
      if (available && !available.has(entry.slug)) return false
      if (seen.has(entry.slug)) return false
      seen.add(entry.slug)
      return true
    })
    .map((entry) => ({
      slug: entry.slug,
      note: entry.note,
      projectTitle: projectTitleMap.value.get(entry.slug) ?? entry.slug,
      to: {
        path: `/projects/${entry.slug}`,
        hash: entry.challengeAnchor ? `#${entry.challengeAnchor}` : undefined,
      },
    }))
})

const hintText = computed(() => {
  if (activeItem.value) {
    return `聚光灯锁在 ${activeItem.value.name}：亮起的 ${matchedCount.value} 张卡片已显示证据；下方索引单可直达对应难点。按 Esc 或点击空白处退出。`
  }
  return '点一颗技术胶囊展开证据索引单；再次点击同一胶囊或点击空白处退出。'
})

function toggle(name: string) {
  const next = props.activeTech === name ? null : name
  playSound('tick')
  emit('update:active-tech', next)
}

function resetSpotlight() {
  if (!props.activeTech) return
  playSound('confirm')
  emit('update:active-tech', null)
}

/* ---------- Esc / 空白处退出 ---------- */

function onDocumentKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !props.activeTech) return
  // 若页面上有打开的模态 / 命令面板，把 Esc 让给它
  if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
  if (event.defaultPrevented) return
  emit('update:active-tech', null)
}

function onDocumentClick(event: MouseEvent) {
  if (!props.activeTech) return
  const target = event.target
  if (!(target instanceof Element)) return
  // 点击 X-Ray 自身：胶囊 / 退出按钮 / 证据索引单各自处理
  if (target.closest('.xray')) return
  // 点击项目卡：交给卡片导航（外链同理），不必先清聚光灯
  if (target.closest('.bento-card')) return
  emit('update:active-tech', null)
}

function bindDocumentListeners(active: boolean) {
  if (typeof document === 'undefined') return
  if (active) {
    document.addEventListener('keydown', onDocumentKeydown)
    document.addEventListener('click', onDocumentClick)
  } else {
    document.removeEventListener('keydown', onDocumentKeydown)
    document.removeEventListener('click', onDocumentClick)
  }
}

watch(
  () => props.activeTech,
  (value) => bindDocumentListeners(Boolean(value)),
  { immediate: true },
)

onBeforeUnmount(() => bindDocumentListeners(false))
</script>

<template>
  <section
    ref="rootRef"
    class="xray"
    :class="{ 'is-active': isActive }"
    :data-active-tech="activeTech ?? ''"
    aria-labelledby="xray-title"
    data-xray
  >
    <div class="xray__top">
      <div class="xray__intro">
        <p class="xray__eyebrow">
          <ScanSearch :size="13" :stroke-width="1.75" aria-hidden="true" />
          <span>X-Ray Spotlight</span>
          <span class="xray__eyebrow-sep" aria-hidden="true">/</span>
          <span>技术栈透视</span>
        </p>
        <h3 id="xray-title" class="xray__title">点一颗技术胶囊，看它落在哪个项目里</h3>
      </div>

      <div class="xray__readout">
        <p
          class="xray__status"
          :data-count="matchedCount"
          aria-live="polite"
          aria-atomic="true"
        >
          {{ statusText }}
        </p>
        <button
          v-if="isActive"
          type="button"
          class="xray__reset"
          @click="resetSpotlight"
        >
          <span>✕ 退出透视 (Esc)</span>
        </button>
      </div>
    </div>

    <div class="xray__groups">
      <div
        v-for="group in TECH_GROUPS"
        :key="group.id"
        class="xray__group"
        role="group"
        :aria-label="group.label"
      >
        <span class="xray__group-label mono" aria-hidden="true">{{ group.label }}</span>
        <div class="xray__pills">
          <button
            v-for="tech in group.items"
            :key="tech.id"
            type="button"
            class="xray__pill"
            :class="{ 'is-active': activeTech === tech.name }"
            :data-tech="tech.name"
            :aria-pressed="activeTech === tech.name"
            @click="toggle(tech.name)"
          >
            <span class="xray__pill-name">{{ tech.name }}</span>
            <span class="xray__pill-count" aria-hidden="true">{{ tech.evidence.length }}</span>
          </button>
        </div>
      </div>
    </div>

    <Transition name="xray-index">
      <div
        v-if="isActive && activeItem"
        class="xray__index"
        data-xray-index
        :aria-label="`${activeItem.name} 证据索引单`"
      >
        <p class="xray__index-head">
          <span class="xray__index-title">证据索引单</span>
          <span class="xray__index-tech mono">{{ activeItem.name }}</span>
          <span class="xray__index-count mono">{{ indexEntries.length }} 条</span>
        </p>
        <ul class="xray__index-list">
          <li
            v-for="entry in indexEntries"
            :key="`${activeItem.name}-${entry.slug}`"
            class="xray__index-row"
            :data-evidence-slug="entry.slug"
          >
            <span class="xray__index-project">{{ entry.projectTitle }}</span>
            <span class="xray__index-note">{{ entry.note }}</span>
            <RouterLink
              class="xray__index-link"
              :to="entry.to"
              :aria-label="`直达 ${entry.projectTitle} 对应难点`"
            >
              直达难点 <span aria-hidden="true">→</span>
            </RouterLink>
          </li>
        </ul>
      </div>
    </Transition>

    <p class="xray__hint">
      <span v-if="isActive" class="xray__hint-key mono" aria-hidden="true">ESC</span>
      <span>{{ hintText }}</span>
    </p>
  </section>
</template>

<style scoped>
.xray {
  position: relative;
  margin: 0 0 22px;
  padding: 18px 20px 14px;
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: var(--color-surface);
  transition: border-color 220ms var(--ease-out), background-color 220ms var(--ease-out);
}

.xray.is-active {
  border-color: var(--color-accent-border);
}

.xray__top {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px 24px;
  flex-wrap: wrap;
}

.xray__intro {
  min-width: 0;
}

.xray__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin: 0 0 6px;
  color: var(--color-accent);
  font-family: var(--font-mono);
  font-size: 0.66rem;
  font-weight: 500;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  line-height: 1.4;
}

.xray__eyebrow-sep {
  color: var(--color-text-muted);
  opacity: 0.6;
}

.xray__title {
  margin: 0;
  color: var(--color-text-primary);
  font-size: 0.98rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.45;
}

.xray__readout {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  min-width: 0;
}

.xray__status {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: 0.78rem;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
  transition: color 180ms var(--ease-out);
}

.xray.is-active .xray__status {
  color: var(--color-accent);
  font-weight: 600;
}

.xray__reset {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--color-accent-border);
  border-radius: 8px;
  background: var(--color-card);
  color: var(--color-accent);
  font-family: inherit;
  font-size: 0.72rem;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    border-color 140ms var(--ease-out),
    color 140ms var(--ease-out),
    background-color 140ms var(--ease-out);
}

.xray__reset:hover {
  border-color: var(--color-accent);
  background: var(--color-card);
}

.xray__reset:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.xray__groups {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-top: 14px;
  padding-top: 13px;
  border-top: 1px solid var(--color-border);
}

.xray__group {
  display: flex;
  align-items: flex-start;
  gap: 4px 12px;
  flex-wrap: wrap;
  min-width: 0;
}

.xray__group-label {
  flex: 0 0 78px;
  padding-top: 7px;
  color: var(--color-text-muted);
  font-size: 0.62rem;
  letter-spacing: 0.04em;
  line-height: 1.4;
  white-space: nowrap;
}

.xray__pills {
  display: flex;
  flex: 1 1 0;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}

.xray__pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 11px;
  border: 1px solid var(--color-border-strong);
  border-radius: 9999px;
  background: var(--color-card);
  color: var(--color-text-secondary);
  font-family: inherit;
  font-size: 0.74rem;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  /* hover 只做颜色/边框变化，不做位移，避免抖动 */
  transition:
    background-color 140ms var(--ease-out),
    border-color 140ms var(--ease-out),
    color 140ms var(--ease-out);
}

.xray__pill:hover {
  border-color: var(--color-accent-border);
  color: var(--color-text-primary);
}

.xray__pill:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.xray__pill.is-active {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-accent-contrast);
}

.xray__pill.is-active:hover {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-accent-contrast);
}

.xray__pill-count {
  color: currentColor;
  font-family: var(--font-mono);
  font-size: 0.58rem;
  font-variant-numeric: tabular-nums;
  opacity: 0.52;
  line-height: 1;
  transform: translateY(0.5px);
}

.xray__pill.is-active .xray__pill-count {
  opacity: 0.78;
}

/* ---------- 证据索引单（激活后展开） ---------- */
.xray__index {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--color-border-strong);
  min-width: 0;
}

.xray__index-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
  margin: 0 0 8px;
  color: var(--color-text-muted);
  font-size: 0.66rem;
  line-height: 1.5;
}

.xray__index-title {
  color: var(--color-text-primary);
  font-weight: 600;
  letter-spacing: 0.02em;
}

.xray__index-tech {
  color: var(--color-accent);
  font-size: 0.62rem;
  letter-spacing: 0.03em;
}

.xray__index-count {
  margin-left: auto;
  font-size: 0.6rem;
  letter-spacing: 0.04em;
}

.xray__index-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.xray__index-row {
  display: grid;
  grid-template-columns: minmax(7rem, 0.42fr) minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 4px 12px;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-card);
}

.xray__index-project {
  min-width: 0;
  color: var(--color-text-primary);
  font-size: 0.76rem;
  font-weight: 600;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.xray__index-note {
  min-width: 0;
  color: var(--color-text-secondary);
  font-size: 0.74rem;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.xray__index-link {
  color: var(--color-accent);
  font-size: 0.72rem;
  font-weight: 600;
  line-height: 1.5;
  text-decoration: none;
  white-space: nowrap;
  justify-self: end;
  transition: color 140ms var(--ease-out);
}

.xray__index-link:hover {
  color: var(--color-text-primary);
}

.xray__index-link:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
  border-radius: 3px;
}

.xray-index-enter-active,
.xray-index-leave-active {
  transition:
    opacity 200ms var(--ease-out),
    transform 200ms var(--ease-out);
}

.xray-index-enter-from,
.xray-index-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.xray__hint {
  display: flex;
  align-items: baseline;
  gap: 7px;
  margin: 11px 0 0;
  color: var(--color-text-muted);
  font-size: 0.68rem;
  line-height: 1.55;
}

.xray__hint-key {
  flex: 0 0 auto;
  padding: 1px 5px;
  border: 1px solid var(--color-border-strong);
  border-radius: 4px;
  background: var(--color-card);
  color: var(--color-text-secondary);
  font-size: 0.56rem;
  letter-spacing: 0.04em;
  line-height: 1.3;
  transform: translateY(-1px);
}

@media (max-width: 560px) {
  .xray {
    padding: 15px 14px 12px;
  }

  .xray__top {
    align-items: flex-start;
  }

  .xray__readout {
    width: 100%;
    justify-content: space-between;
  }

  .xray__group {
    gap: 5px;
  }

  .xray__group-label {
    flex-basis: 100%;
    padding-top: 0;
  }

  .xray__pills {
    flex-basis: 100%;
  }

  .xray__index-row {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'project link'
      'note note';
  }

  .xray__index-project {
    grid-area: project;
  }

  .xray__index-link {
    grid-area: link;
  }

  .xray__index-note {
    grid-area: note;
  }
}

@media (prefers-reduced-motion: reduce) {
  .xray,
  .xray__pill,
  .xray__reset,
  .xray__index-link,
  .xray__status,
  .xray-index-enter-active,
  .xray-index-leave-active {
    transition: none;
  }

  .xray-index-enter-from,
  .xray-index-leave-to {
    transform: none;
  }
}
</style>
