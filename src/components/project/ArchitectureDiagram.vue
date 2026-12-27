<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  architectureDiagrams,
  type ArchFaultRole,
  type ArchNodeCategory,
} from '@/data/architecture'
import SlidingPill from '@/components/common/SlidingPill.vue'

const props = defineProps<{
  architecture?: string
  projectTitle?: string
}>()

const data = computed(() =>
  props.architecture ? architectureDiagrams[props.architecture] : undefined,
)

/* ===== 图例筛选（SlidingPill，单指示块滑动） ===== */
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

const filterItems = computed(() => [
  { value: 'all', label: '全部' },
  ...legendItems.value.map((item) => ({ value: item.category as string, label: item.label })),
])

const activeFilter = computed<string>({
  get: () => activeCategory.value ?? 'all',
  set: (value: string) => {
    stopFlow()
    faultActive.value = false
    activeCategory.value = value === 'all' ? null : (value as ArchNodeCategory)
  },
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

/* ===== 数据链路演示（650ms / 步，节点脉冲 + 底部流程条） ===== */
const FLOW_STEP_MS = 650

const flow = computed(() => data.value?.dataFlow)
const flowSteps = computed(() => flow.value?.steps ?? [])
const flowIndex = ref<number | null>(null)
const flowPlaying = ref(false)
let flowTimer: ReturnType<typeof setTimeout> | null = null

const currentStep = computed(() => {
  if (flowIndex.value === null) return undefined
  return flowSteps.value[flowIndex.value]
})

const flowActiveNode = computed(() => currentStep.value?.node ?? '')

const flowDoneNodes = computed(() => {
  const index = flowIndex.value
  if (index === null) return new Set<string>()
  return new Set(flowSteps.value.slice(0, index).map((step) => step.node))
})

const flowCounter = computed(() => `${(flowIndex.value ?? 0) + 1}/${flowSteps.value.length}`)

function clearFlowTimer() {
  if (flowTimer !== null) {
    clearTimeout(flowTimer)
    flowTimer = null
  }
}

function stopFlow() {
  clearFlowTimer()
  flowPlaying.value = false
  flowIndex.value = null
}

function scheduleStep() {
  clearFlowTimer()
  const index = flowIndex.value
  if (index === null) return
  if (index >= flowSteps.value.length - 1) {
    flowPlaying.value = false
    return
  }
  flowTimer = setTimeout(() => {
    flowTimer = null
    const current = flowIndex.value
    if (current === null) return
    const nextIndex = current + 1
    if (nextIndex < flowSteps.value.length) {
      flowIndex.value = nextIndex
      if (nextIndex >= flowSteps.value.length - 1) {
        flowPlaying.value = false
      } else {
        scheduleStep()
      }
    } else {
      flowPlaying.value = false
    }
  }, FLOW_STEP_MS)
}

function startFlow() {
  if (!flowSteps.value.length) return
  clearFlowTimer()
  // 演示与类别筛选互斥：启动时回到「全部」
  faultActive.value = false
  activeCategory.value = null
  flowIndex.value = 0
  flowPlaying.value = flowSteps.value.length > 1
  if (flowSteps.value.length > 1) scheduleStep()
}

function stepFlow(delta: number) {
  if (!flowSteps.value.length) return
  clearFlowTimer()
  flowPlaying.value = false
  const current = flowIndex.value ?? (delta > 0 ? -1 : flowSteps.value.length)
  const next = Math.min(flowSteps.value.length - 1, Math.max(0, current + delta))
  flowIndex.value = next
}

function replayFlow() {
  startFlow()
}

/* ===== 故障注入视角：高亮一条故障路径与守卫节点 ===== */
const faultActive = ref(false)
const fault = computed(() => data.value?.faultInjection)

const faultRoleByNode = computed(() => {
  const map = new Map<string, ArchFaultRole>()
  for (const step of fault.value?.steps ?? []) map.set(step.node, step.role)
  return map
})

const faultRoleLabels: Record<ArchFaultRole, string> = {
  origin: '故障起点',
  guard: '事务守卫',
  blocked: '拦住',
  fallback: '降级接管',
  bypass: '未触达',
}

function faultRoleFor(node: string): ArchFaultRole | undefined {
  return faultActive.value ? faultRoleByNode.value.get(node) : undefined
}

function toggleFault() {
  if (!fault.value) return
  stopFlow()
  activeCategory.value = null
  faultActive.value = !faultActive.value
}

watch(
  () => props.architecture,
  () => {
    stopFlow()
    activeCategory.value = null
    faultActive.value = false
  },
)

onBeforeUnmount(() => {
  clearFlowTimer()
})
</script>

<template>
  <section
    v-if="data"
    id="architecture"
    class="arch"
    :aria-label="projectTitle ? `${projectTitle} 架构图` : '系统架构'"
  >
    <div class="arch__head">
      <div class="arch__head-text">
        <h2 class="section-title arch__title">系统分层</h2>
        <p v-if="data.subtitle" class="arch__sub mono">{{ data.subtitle }}</p>
      </div>
      <div v-if="flow || fault" class="arch__modes no-print">
        <button
          v-if="flow"
          type="button"
          class="arch__demo arch__mode-btn"
          :class="{ 'is-playing': flowPlaying }"
          @click="startFlow"
        >
          {{ flow.buttonLabel }}
        </button>
        <button
          v-if="fault"
          type="button"
          class="arch__mode-btn arch__fault-toggle"
          :class="{ 'is-playing': faultActive }"
          :aria-pressed="faultActive ? 'true' : 'false'"
          @click="toggleFault"
        >
          故障注入视角
        </button>
      </div>
    </div>

    <div v-if="legendItems.length" class="arch__filter no-print">
      <SlidingPill
        v-model="activeFilter"
        :items="filterItems"
        aria-label="按模块类别筛选"
        size="sm"
        role="group"
      />
    </div>

    <p class="sr-only" aria-live="polite">
      {{
        faultActive && fault
          ? `故障注入：${fault.title}，${fault.verdict}`
          : activeCategory
            ? `已筛选「${activeLabel}」，高亮 ${matchedCount} 个节点`
            : `显示全部 ${matchedCount} 个节点`
      }}
    </p>

    <div v-if="faultActive && fault" class="arch__fault no-print" aria-live="polite">
      <div class="arch__fault-head">
        <span class="arch__fault-tag mono">FAULT INJECTION</span>
        <h3 class="arch__fault-title">{{ fault.title }}</h3>
        <span class="arch__fault-verdict mono">{{ fault.verdict }}</span>
      </div>
      <p class="arch__fault-desc">{{ fault.description }}</p>
      <ol class="arch__fault-steps">
        <li
          v-for="(step, stepIndex) in fault.steps"
          :key="`${step.node}-${stepIndex}`"
          class="arch__fault-step"
          :class="`is-${step.role}`"
        >
          <span class="arch__fault-num mono">{{ String(stepIndex + 1).padStart(2, '0') }}</span>
          <div class="arch__fault-step-body">
            <div class="arch__fault-step-head">
              <span class="arch__fault-node">{{ step.node }}</span>
              <span class="arch__fault-role mono">{{ faultRoleLabels[step.role] }}</span>
            </div>
            <p v-if="step.caption" class="arch__fault-caption">{{ step.caption }}</p>
          </div>
        </li>
      </ol>
      <p class="arch__fault-result">
        <span class="arch__fault-result-label mono">结果</span>
        <span>{{ fault.result }}</span>
      </p>
    </div>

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
              'arch__node--flow-active': flowIndex !== null && node.label === flowActiveNode,
              'arch__node--flow-done': flowIndex !== null && flowDoneNodes.has(node.label),
              'arch__node--fault-origin': faultRoleFor(node.label) === 'origin',
              'arch__node--fault-guard': faultRoleFor(node.label) === 'guard',
              'arch__node--fault-blocked': faultRoleFor(node.label) === 'blocked',
              'arch__node--fault-fallback': faultRoleFor(node.label) === 'fallback',
              'arch__node--fault-bypass': faultRoleFor(node.label) === 'bypass',
              'arch__node--fault-dim': faultActive && !faultRoleByNode.has(node.label),
            }"
          >
            <span class="arch__node-name">{{ node.label }}</span>
            <span v-if="node.sublabel" class="arch__node-sub mono">{{ node.sublabel }}</span>
          </li>
        </ul>
      </div>
    </div>

    <div
      v-if="flowIndex !== null && currentStep"
      class="arch__flow-bar no-print"
      aria-live="polite"
    >
      <div class="arch__flow-info">
        <span class="arch__flow-count mono">步骤 {{ flowCounter }}</span>
        <p class="arch__flow-caption">{{ currentStep.caption }}</p>
      </div>
      <div class="arch__flow-controls">
        <button
          type="button"
          class="arch__flow-btn"
          :disabled="flowIndex === 0"
          @click="stepFlow(-1)"
        >
          上一步
        </button>
        <button
          type="button"
          class="arch__flow-btn"
          :disabled="flowIndex >= flowSteps.length - 1"
          @click="stepFlow(1)"
        >
          下一步
        </button>
        <button type="button" class="arch__flow-btn arch__flow-btn--accent" @click="replayFlow">
          重播
        </button>
        <button type="button" class="arch__flow-btn" @click="stopFlow">停止</button>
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
  min-width: 0;
}

.arch__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.arch__head-text {
  min-width: 0;
}

.arch__title {
  margin-bottom: var(--space-1);
}

.arch__sub {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  overflow-wrap: break-word;
}

.arch__modes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.arch__mode-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex-shrink: 0;
  height: 2rem;
  padding: 0 12px;
  border-radius: 9999px;
  border: 1px solid var(--color-accent-border);
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
  font-family: inherit;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.arch__mode-btn:hover {
  border-color: var(--color-accent);
  background-color: var(--color-accent-border);
}

.arch__mode-btn:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.arch__mode-btn.is-playing {
  border-color: var(--color-accent);
}

.arch__filter {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
  margin-bottom: var(--space-5);
}

.arch__filter :deep(.sliding-pill) {
  max-width: 100%;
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
  margin: 0;
  padding: 0;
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
  min-width: 0;
  padding: var(--space-2) var(--space-3);
  background-color: var(--color-card);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-xs);
  transition:
    opacity var(--transition-fast),
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.arch__node--match {
  border-color: var(--color-accent);
  background-color: var(--color-accent-subtle);
}

.arch__node--dim {
  opacity: 0.32;
}

/* 演示：当前节点脉冲点亮，已走过节点保留高亮 */
.arch__node--flow-active {
  border-color: var(--color-accent);
  background-color: var(--color-accent-subtle);
  animation: archFlowPulse 1.15s ease-in-out infinite;
}

.arch__node--flow-done {
  border-color: var(--color-accent-border);
  background-color: var(--color-accent-subtle);
  opacity: 0.9;
}

/* 故障注入：起点 / 守卫 / 拦截 / 降级 / 未触达 */
.arch__node--fault-origin {
  border-color: var(--color-danger-border);
  background-color: var(--color-danger-bg);
}

.arch__node--fault-guard {
  border-color: var(--color-accent-border);
  background-color: var(--color-accent-subtle);
}

.arch__node--fault-blocked {
  border-color: var(--color-danger);
  background-color: var(--color-danger-bg);
  animation: archFaultPulse 1.15s ease-in-out infinite;
}

.arch__node--fault-fallback {
  border-color: var(--color-accent);
  background-color: var(--color-accent-subtle);
  animation: archFallbackPulse 1.15s ease-in-out infinite;
}

.arch__node--fault-bypass {
  border-style: dashed;
  border-color: var(--color-border-strong);
  opacity: 0.78;
}

.arch__node--fault-dim {
  opacity: 0.3;
}

@keyframes archFlowPulse {
  0%,
  100% {
    box-shadow: 0 0 0 2px var(--color-accent-subtle);
  }

  50% {
    box-shadow: 0 0 0 5px var(--color-accent-subtle);
  }
}

@keyframes archFaultPulse {
  0%,
  100% {
    box-shadow: 0 0 0 2px var(--color-danger-bg);
  }

  50% {
    box-shadow: 0 0 0 5px var(--color-danger-bg);
  }
}

@keyframes archFallbackPulse {
  0%,
  100% {
    box-shadow: 0 0 0 2px var(--color-accent-subtle);
  }

  50% {
    box-shadow: 0 0 0 5px var(--color-accent-subtle);
  }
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

/* 故障注入说明面板 */
.arch__fault {
  margin-bottom: var(--space-4);
  padding: var(--space-4);
  border: 1px solid var(--color-danger-border);
  border-left: 3px solid var(--color-danger);
  border-radius: var(--radius-sm);
  background-color: var(--color-card);
  min-width: 0;
}

.arch__fault-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 10px;
  margin-bottom: 6px;
}

.arch__fault-tag {
  font-size: 10px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.1em;
  color: var(--color-danger);
  flex-shrink: 0;
}

.arch__fault-title {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin: 0;
  min-width: 0;
}

.arch__fault-verdict {
  margin-left: auto;
  padding: 2px 7px;
  border-radius: 9999px;
  border: 1px solid var(--color-danger-border);
  background-color: var(--color-danger-bg);
  color: var(--color-danger);
  font-size: 10.5px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.arch__fault-desc {
  margin-bottom: var(--space-3);
  font-size: var(--text-xs);
  line-height: 1.6;
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

.arch__fault-steps {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--color-border);
}

.arch__fault-step {
  display: flex;
  gap: 10px;
  min-width: 0;
  padding: 9px 0;
  border-bottom: 1px solid var(--color-border);
}

.arch__fault-num {
  flex-shrink: 0;
  padding-top: 2px;
  font-size: 10px;
  color: var(--color-text-muted);
}

.arch__fault-step-body {
  flex: 1;
  min-width: 0;
}

.arch__fault-step-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
}

.arch__fault-node {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.arch__fault-role {
  flex-shrink: 0;
  padding: 1px 6px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  font-size: 10px;
  line-height: 1.5;
}

.arch__fault-step.is-blocked .arch__fault-role {
  border-color: var(--color-danger-border);
  background-color: var(--color-danger-bg);
  color: var(--color-danger);
}

.arch__fault-step.is-origin .arch__fault-role {
  border-color: var(--color-danger-border);
  color: var(--color-danger);
}

.arch__fault-step.is-guard .arch__fault-role,
.arch__fault-step.is-fallback .arch__fault-role {
  border-color: var(--color-accent-border);
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
}

.arch__fault-caption {
  margin-top: 3px;
  font-size: 11.5px;
  line-height: 1.55;
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

.arch__fault-result {
  display: flex;
  gap: 8px;
  margin-top: var(--space-3);
  font-size: var(--text-xs);
  line-height: 1.6;
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

.arch__fault-result-label {
  flex-shrink: 0;
  padding-top: 2px;
  font-size: 10px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.08em;
  color: var(--color-danger);
}

/* 底部流程条 */
.arch__flow-bar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-4);
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-card);
  border: 1px solid var(--color-accent-border);
  border-left: 3px solid var(--color-accent);
  border-radius: var(--radius-sm);
}

.arch__flow-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1 1 240px;
  min-width: 0;
}

.arch__flow-count {
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.04em;
  color: var(--color-accent);
}

.arch__flow-caption {
  margin: 0;
  font-size: var(--text-xs);
  line-height: 1.6;
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

.arch__flow-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.arch__flow-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 1.875rem;
  padding: 0 10px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--color-border-strong);
  background-color: var(--color-surface);
  color: var(--color-text-secondary);
  font-family: inherit;
  font-size: 11px;
  font-weight: var(--font-weight-medium);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.arch__flow-btn:hover:not(:disabled) {
  border-color: var(--color-accent-border);
  color: var(--color-accent);
}

.arch__flow-btn:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.arch__flow-btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.arch__flow-btn--accent {
  border-color: var(--color-accent-border);
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
  font-weight: var(--font-weight-semibold);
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

@media (max-width: 480px) {
  .arch__head {
    gap: var(--space-2);
  }

  .arch__mode-btn {
    height: 1.875rem;
    padding: 0 10px;
  }

  .arch__flow-bar {
    padding: var(--space-3);
  }

  .arch__flow-controls {
    width: 100%;
  }

  .arch__fault {
    padding: var(--space-3);
  }

  .arch__fault-verdict {
    margin-left: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .arch__mode-btn,
  .arch__node,
  .arch__flow-btn {
    transition: none;
  }

  .arch__node--flow-active,
  .arch__node--fault-blocked,
  .arch__node--fault-fallback {
    animation: none;
  }
}

@media print {
  .arch__filter,
  .arch__mode-btn,
  .arch__modes,
  .arch__fault,
  .arch__flow-bar {
    display: none !important;
  }

  .arch__layer,
  .arch__node,
  .arch__note {
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
  }

  .arch__node--flow-active,
  .arch__node--flow-done,
  .arch__node--fault-origin,
  .arch__node--fault-guard,
  .arch__node--fault-blocked,
  .arch__node--fault-fallback,
  .arch__node--fault-bypass {
    background-color: #ffffff !important;
    border-color: #999999 !important;
    animation: none !important;
    box-shadow: none !important;
  }

  .arch__note-title::before {
    background-color: #555555 !important;
  }

  .arch__node--dim,
  .arch__node--fault-dim {
    opacity: 1 !important;
  }

  .arch__layer-num {
    background-color: transparent !important;
    border-color: #999999 !important;
    color: #111111 !important;
  }
}
</style>
