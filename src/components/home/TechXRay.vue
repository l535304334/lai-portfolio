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
  type TechEvidenceItem,
  type TechItem,
} from '@/data/tech-evidence'
import { useSound } from '@/composables/useSound'

/**
 * 技术栈 X-Ray（v8 紧凑反查条）
 * - 默认态：44px 单行，只露 6 项高频胶囊 + 「全部 12 项 ▾」；不写说明书文案
 * - 展开态：12 项技术 + 18 条证据索引（项目 × 证据 × 难点直达），并显示 4 个分组标签
 * - 点击胶囊 / 展开后的技术名：锁定聚光灯（aria-pressed），再次点击或 Esc / 空白处退出
 * - 悬停胶囊 / 证据行：未锁定技术时预览聚光（emit preview-tech），不改变 X-Ray 自身状态
 * - 状态由父级 ProjectGallery 持有；激活时父级让卡片亮起并显示证据微标
 */
interface EvidenceRow {
  slug: string
  note: string
  projectTitle: string
  to: { path: string; hash?: string }
}

interface PanelItemView {
  id: string
  name: string
  rows: EvidenceRow[]
}

interface GroupView {
  id: string
  label: string
  /** 高频项排在组内前面，展开时不会把已点击的胶囊挤离指针 */
  hot: TechItem[]
  extra: TechItem[]
}

const props = withDefaults(
  defineProps<{
    /** 当前锁定的技术名称；null 表示未点亮 */
    activeTech: string | null
    /** 当前页面真实渲染的项目 slug（用于核对命中数量） */
    projectSlugs?: string[]
  }>(),
  {
    activeTech: null,
    projectSlugs: () => [],
  },
)

const emit = defineEmits<{
  (e: 'update:active-tech', value: string | null): void
  (e: 'preview-tech', value: string | null): void
}>()

const { playSound } = useSound()
const rootRef = ref<HTMLElement | null>(null)

/** 证据抽屉是否展开 */
const panelOpen = ref(false)
/** 悬停预览的技术（仅在未锁定技术时生效） */
const previewTech = ref<string | null>(null)
/** 程序化清空后短暂抑制悬停预览，避免重排把指针下的胶囊误点亮 */
const suppressHover = ref(false)

const activeItem = computed(() => findTechItem(props.activeTech))
const isActive = computed(() => Boolean(activeItem.value))
const matchedCount = computed(
  () => new Set(getMatchedSlugs(props.activeTech, props.projectSlugs)).size,
)
const statusText = computed(() => {
  if (activeItem.value) return '命中 ' + matchedCount.value + ' 个项目 · 证据链已展开'
  return TECH_ITEMS.length + ' 项技术'
})

const groups = computed<GroupView[]>(() =>
  TECH_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    hot: group.items.filter((item) => item.hot === true),
    extra: group.items.filter((item) => item.hot !== true),
  })),
)

const projectTitleMap = computed(
  () => new Map(projectSummaries.map((project) => [project.slug, project.title])),
)

/** 证据索引行：只保留当前页面真实渲染的项目，每条写明项目名、证据与难点锚点 */
function buildRows(evidence: TechEvidenceItem[]): EvidenceRow[] {
  const available = props.projectSlugs.length ? new Set(props.projectSlugs) : null
  const seen = new Set<string>()
  const rows: EvidenceRow[] = []
  for (const entry of evidence) {
    if (available && !available.has(entry.slug)) continue
    if (seen.has(entry.slug)) continue
    seen.add(entry.slug)
    rows.push({
      slug: entry.slug,
      note: entry.note,
      projectTitle: projectTitleMap.value.get(entry.slug) ?? entry.slug,
      to: {
        path: '/projects/' + entry.slug,
        hash: entry.challengeAnchor ? '#' + entry.challengeAnchor : undefined,
      },
    })
  }
  return rows
}

const panelItems = computed<PanelItemView[]>(() =>
  TECH_ITEMS.map((item) => ({
    id: item.id,
    name: item.name,
    rows: buildRows(item.evidence),
  })).filter((item) => item.rows.length > 0),
)
const evidenceCount = computed(() =>
  panelItems.value.reduce((sum, item) => sum + item.rows.length, 0),
)

/* ---------- 悬停预览：与项目卡联动，不改变锁定状态 ---------- */

function setPreview(name: string | null) {
  if (previewTech.value === name) return
  previewTech.value = name
  emit('preview-tech', name)
}

function onHoverEnter(name: string) {
  if (suppressHover.value) {
    suppressHover.value = false
    return
  }
  // 已有锁定技术时不预览，保证门禁 / 键盘锁定的证据链稳定
  if (props.activeTech) return
  setPreview(name)
}

function onHoverLeave(name: string) {
  if (previewTech.value === name) setPreview(null)
}

function onRootMove() {
  if (suppressHover.value) suppressHover.value = false
}

function onRootLeave() {
  suppressHover.value = false
  setPreview(null)
}

function releasePreview() {
  suppressHover.value = true
  setPreview(null)
}

/* ---------- 点亮 / 展开 ---------- */

function toggle(name: string) {
  playSound('tick')
  if (props.activeTech === name) {
    // 再次点击同一技术：取消锁定并收起证据
    panelOpen.value = false
    releasePreview()
    emit('update:active-tech', null)
    return
  }
  suppressHover.value = false
  setPreview(null)
  panelOpen.value = true
  emit('update:active-tech', name)
}

function togglePanel() {
  playSound('tick')
  panelOpen.value = !panelOpen.value
  suppressHover.value = false
  setPreview(null)
}

function resetSpotlight() {
  if (!props.activeTech && !panelOpen.value) return
  playSound('confirm')
  panelOpen.value = false
  releasePreview()
  if (props.activeTech) emit('update:active-tech', null)
}

/* ---------- Esc / 点击空白退出 ---------- */

function closeAll() {
  panelOpen.value = false
  releasePreview()
  if (props.activeTech) emit('update:active-tech', null)
}

function onDocumentKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (!props.activeTech && !panelOpen.value) return
  // 若页面上有打开的模态 / 命令面板，把 Esc 让给它
  if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
  if (event.defaultPrevented) return
  closeAll()
}

function onDocumentClick(event: MouseEvent) {
  if (!props.activeTech && !panelOpen.value) return
  const target = event.target
  if (!(target instanceof Element)) return
  // X-Ray 自身（胶囊 / 展开 / 退出 / 证据行）各自处理
  if (target.closest('.xray')) return
  // 项目卡与雷达表行有自己的导航，不必先清聚光灯
  if (target.closest('.bento-card, .radar')) return
  closeAll()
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
  () => Boolean(props.activeTech) || panelOpen.value,
  (active) => bindDocumentListeners(active),
  { immediate: true },
)

// 父级从外部清空锁定技术时，同步收起证据并清掉预览
watch(
  () => props.activeTech,
  (value) => {
    if (!value) {
      panelOpen.value = false
      setPreview(null)
    }
  },
)

onBeforeUnmount(() => {
  bindDocumentListeners(false)
  emit('preview-tech', null)
})
</script>

<template>
  <section
    id="stack"
    ref="rootRef"
    class="xray"
    :class="{ 'is-active': isActive, 'is-open': panelOpen }"
    :data-active-tech="activeTech ?? ''"
    aria-labelledby="xray-title"
    data-xray
    @pointermove="onRootMove"
    @pointerleave="onRootLeave"
  >
    <div class="xray__bar">
      <h3 id="xray-title" class="xray__label">
        <ScanSearch :size="15" :stroke-width="1.9" aria-hidden="true" />
        <span class="xray__label-text">
          <span class="xray__label-main mono">X-RAY</span>
          <span class="xray__label-sub">技术反查</span>
        </span>
      </h3>

      <div class="xray__groups">
        <div
          v-for="group in groups"
          :key="group.id"
          class="xray__group"
          role="group"
          :aria-label="group.label"
        >
          <span class="xray__group-label mono" aria-hidden="true">{{ group.label }}</span>
          <button
            v-for="tech in group.hot"
            :key="tech.id"
            type="button"
            class="xray__pill"
            :class="{
              'is-active': activeTech === tech.name,
              'is-preview': !activeTech && previewTech === tech.name,
            }"
            :data-tech="tech.name"
            :aria-pressed="activeTech === tech.name"
            @click="toggle(tech.name)"
            @pointerenter="onHoverEnter(tech.name)"
            @pointerleave="onHoverLeave(tech.name)"
          >
            {{ tech.name }}
          </button>
          <button
            v-for="tech in group.extra"
            :key="tech.id"
            type="button"
            class="xray__pill is-extra"
            :class="{
              'is-active': activeTech === tech.name,
              'is-preview': !activeTech && previewTech === tech.name,
            }"
            :data-tech="tech.name"
            :aria-pressed="activeTech === tech.name"
            @click="toggle(tech.name)"
            @pointerenter="onHoverEnter(tech.name)"
            @pointerleave="onHoverLeave(tech.name)"
          >
            {{ tech.name }}
          </button>
        </div>
      </div>

      <button
        type="button"
        class="xray__all"
        :aria-expanded="panelOpen"
        aria-controls="xray-panel"
        @click="togglePanel"
      >
        <span>全部 {{ TECH_ITEMS.length }} 项</span>
        <span class="xray__all-caret" :class="{ 'is-open': panelOpen }" aria-hidden="true">▾</span>
      </button>

      <p
        class="xray__status mono"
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
        aria-label="退出技术透视"
        @click="resetSpotlight"
      >
        <span aria-hidden="true">✕</span>
        <span class="xray__reset-text">退出</span>
      </button>
    </div>

    <Transition name="xray-panel">
      <div v-if="panelOpen" id="xray-panel" class="xray__panel" data-xray-panel>
        <p class="xray__panel-head mono">
          <span>{{ panelItems.length }} 项技术</span>
          <span aria-hidden="true">·</span>
          <span>{{ evidenceCount }} 条证据</span>
        </p>
        <ol class="xray__list">
          <li
            v-for="item in panelItems"
            :key="item.id"
            class="xray__item"
            :class="{
              'is-active': activeTech === item.name,
              'is-preview': !activeTech && previewTech === item.name,
            }"
            :data-tech="item.name"
          >
            <button
              type="button"
              class="xray__item-tech"
              :aria-pressed="activeTech === item.name"
              @click="toggle(item.name)"
              @pointerenter="onHoverEnter(item.name)"
              @pointerleave="onHoverLeave(item.name)"
            >
              <span class="xray__item-name">{{ item.name }}</span>
              <span class="xray__item-count" aria-hidden="true">{{ item.rows.length }}</span>
            </button>
            <ul class="xray__item-evidence">
              <li
                v-for="row in item.rows"
                :key="row.slug"
                class="xray__index-row"
                :data-evidence-slug="row.slug"
                @pointerenter="onHoverEnter(item.name)"
                @pointerleave="onHoverLeave(item.name)"
              >
                <RouterLink class="xray__item-link" :to="row.to">
                  <span class="xray__item-project">{{ row.projectTitle }}</span>
                  <span class="xray__item-note">{{ row.note }}</span>
                  <span class="xray__item-arrow" aria-hidden="true">→</span>
                </RouterLink>
              </li>
            </ul>
          </li>
        </ol>
      </div>
    </Transition>
  </section>
</template>

<style scoped>
/* ===== 折叠态：44px 单行（border 2px → 总高 46px ≤ 48px） ===== */
.xray {
  position: relative;
  margin: 0 0 14px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-card);
  transition: border-color var(--transition-normal);
}

.xray.is-active {
  border-color: var(--color-accent-border);
}

.xray__bar {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 10px 0 12px;
}

.xray__label {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  color: var(--color-text-primary);
  font-size: 0.72rem;
  font-weight: var(--font-weight-semibold);
  line-height: 1;
}

.xray__label svg {
  flex: none;
  color: var(--color-accent);
}

.xray__label-text {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  white-space: nowrap;
}

.xray__label-main {
  font-size: 0.7rem;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.08em;
  color: var(--color-text-primary);
}

.xray__label-sub {
  font-size: 0.7rem;
  color: var(--color-text-muted);
}

.xray__groups {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 3px;
  margin: -6px -3px;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.xray__groups::-webkit-scrollbar {
  display: none;
}

.xray__group {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
}

.xray__group-label {
  display: none;
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.xray__pill {
  flex: none;
  padding: 4px 9px;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background-color: var(--color-surface);
  color: var(--color-text-secondary);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: var(--font-weight-medium);
  line-height: 1.35;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.xray__pill:hover {
  border-color: var(--color-border-strong);
  background-color: var(--color-surface-hover);
  color: var(--color-text-primary);
}

.xray__pill.is-preview {
  border-color: var(--color-accent-border);
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
}

.xray__pill.is-active,
.xray__pill[aria-pressed='true'] {
  border-color: var(--color-accent);
  background-color: var(--color-accent);
  color: var(--color-accent-contrast);
}

/* 折叠时只露 6 项高频：其余胶囊与组标签保留在 DOM，展开后可见 */
.xray:not(.is-open) .xray__pill.is-extra,
.xray:not(.is-open) .xray__group-label {
  display: none;
}

.xray__all {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 9px;
  border: 1px solid var(--color-border-strong);
  border-radius: 999px;
  background-color: transparent;
  color: var(--color-text-primary);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: var(--font-weight-medium);
  line-height: 1.35;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.xray__all:hover {
  border-color: var(--color-text-muted);
  background-color: var(--color-surface);
}

.xray__all[aria-expanded='true'] {
  border-color: var(--color-ink);
  background-color: var(--color-ink);
  color: var(--color-ink-contrast);
}

.xray__all-caret {
  display: inline-block;
  font-size: 9px;
  line-height: 1;
  transition: transform var(--transition-fast) var(--ease-out);
}

.xray__all-caret.is-open {
  transform: rotate(180deg);
}

.xray__status {
  flex: none;
  margin: 0;
  font-size: 0.66rem;
  line-height: 1.2;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.xray.is-active .xray__status {
  color: var(--color-accent);
}

.xray__reset {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 8px;
  border: 1px solid var(--color-accent-border);
  border-radius: 999px;
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
  font-family: var(--font-mono);
  font-size: 0.66rem;
  line-height: 1.3;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.xray__reset:hover {
  border-color: var(--color-accent);
  background-color: var(--color-accent);
  color: var(--color-accent-contrast);
}

/* ===== 展开态：控件行 + 全部 12 项分组 ===== */
.xray.is-open .xray__bar {
  flex-wrap: wrap;
  row-gap: 6px;
  padding-top: 7px;
  padding-bottom: 7px;
}

.xray.is-open .xray__label {
  order: 1;
}

.xray.is-open .xray__all {
  order: 2;
  margin-left: auto;
}

.xray.is-open .xray__status {
  order: 3;
}

.xray.is-open .xray__reset {
  order: 4;
}

.xray.is-open .xray__groups {
  order: 6;
  flex: 1 1 100%;
  flex-wrap: wrap;
  row-gap: 6px;
  column-gap: 10px;
  padding: 0;
  margin: 0;
  overflow: visible;
}

.xray.is-open .xray__group {
  flex-wrap: wrap;
  row-gap: 5px;
}

.xray.is-open .xray__group-label {
  display: inline-flex;
  align-items: center;
}

/* ===== 紧凑证据索引：12 项 × 证据行（项目 · 证据 →） ===== */
.xray__panel {
  padding: 8px 10px 10px 12px;
  border-top: 1px solid var(--color-border);
}

.xray__panel-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 0 4px;
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
}

.xray__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.xray__item {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 2px 10px;
  padding: 4px 6px 4px 4px;
  border-radius: var(--radius-sm);
  transition: background-color var(--transition-fast);
}

.xray__item + .xray__item {
  border-top: 1px solid var(--color-border);
}

.xray__item.is-preview {
  background-color: var(--color-accent-subtle);
}

.xray__item.is-active {
  background-color: var(--color-accent-subtle);
  box-shadow: inset 2px 0 0 var(--color-accent);
}

.xray__item-tech {
  flex: 0 0 148px;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 3px 6px;
  border: 1px solid transparent;
  border-radius: var(--radius-xs);
  background-color: transparent;
  color: var(--color-text-primary);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.xray__item-tech:hover {
  border-color: var(--color-border);
  background-color: var(--color-surface);
}

.xray__item.is-preview .xray__item-tech {
  color: var(--color-accent);
}

.xray__item.is-active .xray__item-tech {
  border-color: var(--color-accent);
  background-color: var(--color-accent);
  color: var(--color-accent-contrast);
}

.xray__item-count {
  flex: none;
  font-size: 0.62rem;
  opacity: 0.72;
}

.xray__item-evidence {
  flex: 1 1 220px;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.xray__index-row {
  min-width: 0;
}

.xray__item-link {
  display: inline-flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0 5px;
  padding: 3px 0;
  border-radius: var(--radius-xs);
  color: var(--color-text-secondary);
  font-size: 0.74rem;
  line-height: 1.45;
  text-decoration: none;
  transition: color var(--transition-fast);
}

.xray__item-project {
  color: var(--color-text-muted);
  font-size: 0.68rem;
  white-space: nowrap;
}

.xray__item-note {
  color: inherit;
}

.xray__item-arrow {
  color: var(--color-accent);
  font-family: var(--font-mono);
  font-size: 0.7rem;
  transition: transform var(--transition-fast) var(--ease-out);
}

.xray__item-link:hover .xray__item-note,
.xray__item-link:focus-visible .xray__item-note {
  color: var(--color-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.xray__item-link:hover .xray__item-arrow {
  transform: translateX(2px);
}

/* 抽屉过渡：减弱动效时瞬时切换，机制照常执行 */
.xray-panel-enter-active,
.xray-panel-leave-active {
  transition:
    opacity var(--transition-fast) var(--ease-out),
    transform var(--transition-fast) var(--ease-out);
}

.xray-panel-enter-from,
.xray-panel-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

/* ===== 响应式 ===== */
@media (max-width: 1080px) {
  .xray__label-sub {
    display: none;
  }
}

@media (max-width: 640px) {
  .xray__item {
    flex-direction: column;
    align-items: stretch;
    gap: 2px;
  }

  .xray__item-tech {
    flex: 0 0 auto;
  }

  .xray__item-evidence {
    flex: 0 0 auto;
    flex-direction: column;
    align-items: stretch;
    gap: 0;
    padding-left: 6px;
  }
}

@media (max-width: 520px) {
  .xray__bar {
    gap: 6px;
    padding: 0 8px 0 10px;
  }

  .xray.is-open .xray__bar {
    padding-left: 10px;
    padding-right: 8px;
  }

  /* 小屏只留图标，标题文本移入无障碍树（aria-labelledby 仍可读） */
  .xray__label-text {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .xray__reset-text {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .xray__pill,
  .xray__all {
    padding-left: 8px;
    padding-right: 8px;
  }

  .xray__item-tech {
    width: 100%;
  }

  .xray__panel {
    padding: 8px 8px 10px 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .xray-panel-enter-active,
  .xray-panel-leave-active {
    transition: none;
  }

  .xray-panel-enter-from,
  .xray-panel-leave-to {
    opacity: 1;
    transform: none;
  }
}

/* 打印：交互式技术选择器不随纸面输出，聚光与索引由卡片完整态承接 */
@media print {
  .xray {
    display: none !important;
  }
}
</style>
