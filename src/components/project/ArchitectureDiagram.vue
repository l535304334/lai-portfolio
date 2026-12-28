<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { architectureDiagrams } from '@/data/architecture'
import type { ArchFaultRole } from '@/data/architecture'

/**
 * ArchitectureDiagram — 分层架构与故障注入视角（v8 案卷页 03 分层架构）
 * - 正常脉冲：按 dataFlow 真实调用链逐节点点亮，只做视觉节奏，不改数据。
 * - 故障注入：按 faultInjection 真实路径高亮起点 / 守卫 / 拦截 / 降级 / 未触达节点。
 * - active 由父级传入当前视窗是否可见；隐藏时暂停计时器，进入时从头播放。
 */
const props = withDefaults(
  defineProps<{
    architecture?: string
    projectTitle?: string
    /** 所在视窗是否可见；隐藏时暂停自动脉冲 */
    active?: boolean
  }>(),
  {
    architecture: undefined,
    projectTitle: undefined,
    active: true,
  },
)

type ArchMode = 'normal' | 'fault'
const FLOW_STEP_MS = 720

const data = computed(() => (props.architecture ? architectureDiagrams[props.architecture] : undefined))
const mode = ref<ArchMode>('normal')

/* ===== 正常脉冲 ===== */
const flowSteps = computed(() => data.value?.dataFlow.steps ?? [])
const flowTotal = computed(() => flowSteps.value.length)
const flowIndex = ref<number | null>(null)
let flowTimer: ReturnType<typeof setTimeout> | null = null

const currentStep = computed(() => (flowIndex.value === null ? undefined : flowSteps.value[flowIndex.value]))
/** 未开始或隐藏时展示首步，保证当前态说明与打印态都有真实链路文案 */
const statusStep = computed(() => currentStep.value ?? flowSteps.value[0])
const flowCounter = computed(() => `${(flowIndex.value ?? 0) + 1} / ${flowTotal.value}`)
const flowActiveNode = computed(() => (mode.value === 'normal' ? currentStep.value?.node : undefined))
const flowDoneNodes = computed(() => {
  const done = new Set<string>()
  if (mode.value !== 'normal' || flowIndex.value === null) return done
  for (const step of flowSteps.value.slice(0, flowIndex.value)) done.add(step.node)
  return done
})

function clearFlowTimer(): void {
  if (flowTimer !== null) {
    clearTimeout(flowTimer)
    flowTimer = null
  }
}

function scheduleFlowStep(index: number): void {
  clearFlowTimer()
  flowTimer = setTimeout(() => {
    flowTimer = null
    if (!props.active || mode.value !== 'normal') return
    const next = index + 1
    if (next >= flowTotal.value) return
    flowIndex.value = next
    scheduleFlowStep(next)
  }, FLOW_STEP_MS)
}

function startNormal(): void {
  clearFlowTimer()
  if (!data.value || flowTotal.value === 0) {
    flowIndex.value = null
    return
  }
  flowIndex.value = 0
  scheduleFlowStep(0)
}

/* ===== 故障注入 ===== */
const fault = computed(() => data.value?.faultInjection)
const faultRoleByNode = computed(() => {
  const map = new Map<string, ArchFaultRole>()
  if (!fault.value) return map
  for (const step of fault.value.steps) {
    if (!map.has(step.node)) map.set(step.node, step.role)
  }
  return map
})
const faultRoleLabels: Record<ArchFaultRole, string> = {
  origin: '故障起点',
  guard: '事务守卫',
  blocked: '拦住',
  fallback: '降级接管',
  bypass: '未触达',
}

function selectMode(next: ArchMode): void {
  if (next === 'fault') {
    if (!fault.value) return
    clearFlowTimer()
    mode.value = 'fault'
    flowIndex.value = null
    return
  }
  mode.value = 'normal'
  startNormal()
}

function nodesGridClass(count: number): string {
  if (count === 4) return 'arch__nodes--4'
  if (count === 3 || count === 5 || count === 6) return 'arch__nodes--3'
  return ''
}

function nodeClasses(label: string): Record<string, boolean> {
  const classes: Record<string, boolean> = {}
  if (mode.value === 'fault') {
    const role = faultRoleByNode.value.get(label)
    if (role) classes[`arch__node--fault-${role}`] = true
    else classes['arch__node--fault-dim'] = true
    return classes
  }
  if (flowActiveNode.value === label) classes['arch__node--flow-active'] = true
  else if (flowDoneNodes.value.has(label)) classes['arch__node--flow-done'] = true
  return classes
}

watch(
  () => props.active,
  (visible) => {
    if (!visible) {
      clearFlowTimer()
      return
    }
    if (mode.value === 'normal') startNormal()
  },
)

watch(
  () => props.architecture,
  () => {
    clearFlowTimer()
    mode.value = 'normal'
    flowIndex.value = null
    if (props.active) startNormal()
  },
)

onMounted(() => {
  if (props.active) startNormal()
})

onBeforeUnmount(clearFlowTimer)
</script>

<template>
  <section
    v-if="data"
    :id="architecture"
    class="arch"
    :aria-label="`${projectTitle || data.title} 分层架构`"
  >
    <div class="arch__head">
      <div class="arch__head-text">
        <h2 class="section-title arch__title">系统分层</h2>
        <p v-if="data.subtitle" class="arch__sub mono">{{ data.subtitle }}</p>
      </div>
      <div class="arch__modes no-print" role="group" aria-label="架构视图">
        <button
          type="button"
          class="arch__mode-btn"
          :class="{ 'is-active': mode === 'normal' }"
          data-arch-mode="normal"
          :aria-pressed="mode === 'normal' ? 'true' : 'false'"
          @click="selectMode('normal')"
        >
          正常脉冲
        </button>
        <button
          type="button"
          class="arch__mode-btn"
          :class="{ 'is-active': mode === 'fault' }"
          data-arch-mode="fault"
          :aria-pressed="mode === 'fault' ? 'true' : 'false'"
          :disabled="!fault"
          @click="selectMode('fault')"
        >
          故障注入
        </button>
      </div>
    </div>

    <!-- 当前态说明：正常态给当前步骤，故障态给真实注入路径 -->
    <div v-if="mode === 'normal'" class="arch__flow-bar" data-arch-state="normal">
      <span class="arch__flow-tag mono">正常脉冲 · 步骤 {{ flowCounter }}</span>
      <p v-if="statusStep" class="arch__flow-caption">{{ statusStep.caption }}</p>
    </div>
    <div v-else-if="fault" class="arch__fault" data-arch-state="fault">
      <div class="arch__fault-head">
        <span class="arch__fault-tag mono">故障注入</span>
        <h3 class="arch__fault-title">{{ fault.title }}</h3>
        <span class="arch__fault-verdict mono">{{ fault.verdict }}</span>
      </div>
      <p class="arch__fault-desc">{{ fault.description }}</p>
      <ol class="arch__fault-steps">
        <li
          v-for="(step, index) in fault.steps"
          :key="`${step.node}-${index}`"
          class="arch__fault-step"
          :class="`is-${step.role}`"
        >
          <span class="arch__fault-num mono">{{ String(index + 1).padStart(2, '0') }}</span>
          <span class="arch__fault-node">{{ step.node }}</span>
          <span class="arch__fault-role mono">{{ faultRoleLabels[step.role] }}</span>
          <span v-if="step.caption" class="arch__fault-caption">{{ step.caption }}</span>
        </li>
      </ol>
      <p class="arch__fault-result">
        <span class="arch__fault-result-tag mono">结果</span>
        <span>{{ fault.result }}</span>
      </p>
    </div>

    <div class="arch__layers">
      <section v-for="(layer, layerIndex) in data.layers" :key="layer.id" class="arch__layer">
        <div class="arch__layer-head">
          <span class="arch__layer-num mono">{{ String(layerIndex + 1).padStart(2, '0') }}</span>
          <h3 class="arch__layer-title">{{ layer.title }}</h3>
          <span v-if="layer.subtitle" class="arch__layer-sub mono">{{ layer.subtitle }}</span>
        </div>
        <ul class="arch__nodes" :class="nodesGridClass(layer.nodes.length)">
          <li
            v-for="node in layer.nodes"
            :key="node.label"
            class="arch__node"
            :class="nodeClasses(node.label)"
          >
            <span class="arch__node-name">{{ node.label }}</span>
            <span v-if="node.sublabel" class="arch__node-sub mono" :title="node.sublabel">
              {{ node.sublabel }}
            </span>
          </li>
        </ul>
      </section>
    </div>

    <div v-if="data.sideNotes?.length" class="arch__notes">
      <section
        v-for="note in data.sideNotes"
        :key="note.title"
        class="arch__note"
        :class="`arch__note--${note.variant}`"
      >
        <h3 class="arch__note-title">{{ note.title }}</h3>
        <ul class="arch__note-list">
          <li v-for="item in note.items" :key="item">{{ item }}</li>
        </ul>
      </section>
    </div>
  </section>
</template>

<style scoped>
.arch {
  min-width: 0;
  scroll-margin-top: 5rem;
}

.arch__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
  margin-bottom: var(--space-3);
}

.arch__head-text {
  min-width: 0;
}

.arch__title {
  display: block;
}

.arch__sub {
  margin-top: 3px;
  font-size: 10.5px;
  line-height: 1.5;
  color: var(--color-text-muted);
  overflow-wrap: anywhere;
}

.arch__modes {
  display: inline-flex;
  gap: 4px;
  padding: 3px;
  border: 1px solid var(--color-border);
  border-radius: 9999px;
  background-color: var(--color-surface);
  flex-shrink: 0;
}

.arch__mode-btn {
  height: 1.75rem;
  padding: 0 12px;
  border: 0;
  border-radius: 9999px;
  background-color: transparent;
  color: var(--color-text-secondary);
  font-family: inherit;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.arch__mode-btn:hover {
  color: var(--color-text-primary);
}

.arch__mode-btn.is-active {
  background-color: var(--color-ink);
  color: var(--color-ink-contrast);
}

.arch__mode-btn[data-arch-mode='fault'].is-active {
  background-color: var(--color-danger);
  color: var(--color-ink-contrast);
}

.arch__mode-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.arch__mode-btn:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.arch__flow-bar {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 10px;
  margin-bottom: var(--space-3);
  padding: 7px 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xs);
  background-color: var(--color-card);
  font-size: var(--text-xs);
  line-height: 1.55;
}

.arch__flow-tag {
  flex-shrink: 0;
  font-size: 10.5px;
  letter-spacing: 0.04em;
  color: var(--color-accent);
}

.arch__flow-caption {
  min-width: 0;
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

.arch__fault {
  margin-bottom: var(--space-3);
  padding: 10px 12px;
  border: 1px solid var(--color-danger-border);
  border-left: 3px solid var(--color-danger);
  border-radius: var(--radius-xs);
  background-color: var(--color-card);
}

.arch__fault-head {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 8px;
}

.arch__fault-tag {
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--color-danger);
}

.arch__fault-title {
  min-width: 0;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--color-text-primary);
}

.arch__fault-verdict {
  font-size: 10px;
  letter-spacing: 0.04em;
  color: var(--color-danger);
  overflow-wrap: anywhere;
}

.arch__fault-desc {
  margin-top: 4px;
  font-size: var(--text-xs);
  line-height: 1.6;
  color: var(--color-text-secondary);
}

.arch__fault-steps {
  display: grid;
  gap: 5px;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}

.arch__fault-step {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 8px;
  padding: 5px 8px;
  border-left: 2px solid var(--color-border-strong);
  border-radius: var(--radius-xs);
  background-color: var(--color-surface);
  font-size: var(--text-xs);
  line-height: 1.5;
}

.arch__fault-step.is-origin {
  border-left-color: var(--color-danger);
  background-color: var(--color-danger-bg);
}

.arch__fault-step.is-guard {
  border-left-color: var(--color-brass);
  background-color: var(--color-brass-subtle);
}

.arch__fault-step.is-blocked {
  border-left-color: var(--color-danger);
  background-color: var(--color-danger-bg);
}

.arch__fault-step.is-fallback {
  border-left-color: var(--color-accent);
  background-color: var(--color-accent-subtle);
}

.arch__fault-step.is-bypass {
  border-left-color: var(--color-border-strong);
  background-color: transparent;
  color: var(--color-text-muted);
}

.arch__fault-num {
  flex-shrink: 0;
  font-size: 10px;
  color: var(--color-text-muted);
}

.arch__fault-node {
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
}

.arch__fault-role {
  flex-shrink: 0;
  font-size: 10px;
  padding: 0 5px;
  border: 1px solid var(--color-border-strong);
  border-radius: 9999px;
  color: var(--color-text-secondary);
}

.arch__fault-step.is-origin .arch__fault-role,
.arch__fault-step.is-blocked .arch__fault-role {
  border-color: var(--color-danger-border);
  color: var(--color-danger);
}

.arch__fault-step.is-guard .arch__fault-role {
  border-color: var(--color-brass-border);
  color: var(--color-brass);
}

.arch__fault-step.is-fallback .arch__fault-role {
  border-color: var(--color-accent-border);
  color: var(--color-accent);
}

.arch__fault-caption {
  flex: 1 1 100%;
  min-width: 0;
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

.arch__fault-result {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-top: 8px;
  font-size: var(--text-xs);
  line-height: 1.55;
  color: var(--color-text-secondary);
}

.arch__fault-result-tag {
  flex-shrink: 0;
  font-size: 10px;
  letter-spacing: 0.04em;
  color: var(--color-danger);
}

.arch__layers {
  display: grid;
  gap: 10px;
}

.arch__layer {
  min-width: 0;
  padding: 10px 12px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background-color: var(--color-card);
}

.arch__layer-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.arch__layer-num {
  flex-shrink: 0;
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--color-accent);
}

.arch__layer-title {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  line-height: 1.35;
  color: var(--color-text-primary);
}

.arch__layer-sub {
  min-width: 0;
  font-size: 10.5px;
  line-height: 1.4;
  color: var(--color-text-muted);
  overflow-wrap: anywhere;
}

.arch__nodes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.arch__nodes--3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.arch__nodes--4 {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.arch__node {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 6px 8px;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-xs);
  background-color: var(--color-card);
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    opacity var(--transition-fast);
}

.arch__node-name {
  font-size: 12.5px;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.arch__node-sub {
  font-size: 10.5px;
  line-height: 1.4;
  color: var(--color-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.arch__node--flow-done {
  border-color: var(--color-accent-border);
  background-color: var(--color-accent-subtle);
}

.arch__node--flow-active {
  --arch-pulse-color: var(--color-accent-border);
  border-color: var(--color-accent);
  background-color: var(--color-accent-subtle);
  animation: archPulse 1.15s ease-out infinite;
}

.arch__node--fault-origin {
  --arch-pulse-color: var(--color-danger-border);
  border-color: var(--color-danger);
  background-color: var(--color-danger-bg);
  animation: archPulse 1.15s ease-out infinite;
}

.arch__node--fault-guard {
  border-color: var(--color-brass);
  background-color: var(--color-brass-subtle);
}

.arch__node--fault-blocked {
  --arch-pulse-color: var(--color-danger-border);
  border-color: var(--color-danger);
  background-color: var(--color-danger-bg);
  animation: archPulse 1.15s ease-out infinite;
}

.arch__node--fault-fallback {
  --arch-pulse-color: var(--color-accent-border);
  border-color: var(--color-accent);
  background-color: var(--color-accent-subtle);
  animation: archPulse 1.15s ease-out infinite;
}

.arch__node--fault-bypass {
  border-style: dashed;
  border-color: var(--color-border-strong);
  background-color: var(--color-surface);
  color: var(--color-text-muted);
}

.arch__node--fault-bypass .arch__node-name {
  color: var(--color-text-secondary);
}

.arch__node--fault-dim {
  opacity: 0.34;
}

@keyframes archPulse {
  0% {
    box-shadow: 0 0 0 0 var(--arch-pulse-color, var(--color-accent-border));
  }
  100% {
    box-shadow: 0 0 0 5px transparent;
  }
}

.arch__notes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
  gap: 10px;
  margin-top: var(--space-3);
}

.arch__note {
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background-color: var(--color-card);
}

.arch__note--highlight {
  border-left: 3px solid var(--color-accent);
}

.arch__note--security {
  border-left: 3px solid var(--color-danger);
}

.arch__note--decision {
  border-left: 3px solid var(--color-brass);
}

.arch__note-title {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--color-text-primary);
}

.arch__note-list {
  display: grid;
  gap: 4px;
  margin: 6px 0 0;
  padding: 0;
  list-style: none;
  font-size: var(--text-xs);
  line-height: 1.6;
  color: var(--color-text-secondary);
}

.arch__note-list li {
  position: relative;
  padding-left: 10px;
}

.arch__note-list li::before {
  content: '';
  position: absolute;
  top: 0.62em;
  left: 0;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background-color: var(--color-border-strong);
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
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .arch__mode-btn,
  .arch__node {
    transition: none;
  }

  .arch__node--flow-active,
  .arch__node--fault-origin,
  .arch__node--fault-blocked,
  .arch__node--fault-fallback {
    animation: none;
    box-shadow: 0 0 0 2px var(--arch-pulse-color, var(--color-accent-border));
  }
}

@media print {
  .arch__modes,
  .arch__flow-bar,
  .arch__fault {
    display: none !important;
  }

  .arch__layer,
  .arch__node,
  .arch__note,
  .arch__flow-bar,
  .arch__fault {
    background-color: #ffffff !important;
    box-shadow: none !important;
    animation: none !important;
  }

  .arch__layer,
  .arch__node,
  .arch__note,
  .arch__flow-bar {
    border-color: #d1d5db !important;
  }

  .arch__node--fault-dim {
    opacity: 1 !important;
  }

  .arch__node--flow-active,
  .arch__node--flow-done,
  .arch__node--fault-origin,
  .arch__node--fault-guard,
  .arch__node--fault-blocked,
  .arch__node--fault-fallback,
  .arch__node--fault-bypass {
    border-color: #111111 !important;
    border-width: 1.5px !important;
  }

  .arch__note,
  .arch__fault {
    break-inside: avoid;
  }
}
</style>
