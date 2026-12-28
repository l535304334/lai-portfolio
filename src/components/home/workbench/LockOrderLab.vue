<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RotateCcw, Zap } from 'lucide-vue-next'
import { useSound } from '@/composables/useSound'
import type { LabStatus } from '@/types/demo'

type LockStrategy = 'unordered' | 'ordered'
type LockPhase = 'idle' | 'running' | 'done'
type LockResult = 'deadlock' | 'ok' | null
type TelemetryTone = 'muted' | 'amber' | 'danger' | 'pine'
type EdgeId = 'holdOrder' | 'holdDriver' | 'waitDriver' | 'waitOrder'
type EdgeTone = 'pine' | 'amber' | 'danger' | 'muted'
type NodeKey = 't1' | 'order' | 'driver' | 't2'
type NodeState = 'idle' | 'active' | 'pine' | 'danger'

interface EdgeGeometry {
  x1: number
  y1: number
  x2: number
  y2: number
  labelX: number
  labelY: number
  labelAnchor: 'start' | 'middle' | 'end'
}

interface GraphEdge extends EdgeGeometry {
  id: EdgeId
  visible: boolean
  dashed: boolean
  tone: EdgeTone
  label: string
  cycle: boolean
}

interface GraphNode {
  id: string
  stateKey: NodeKey
  x: number
  y: number
  w: number
  h: number
}

interface Telemetry {
  state: 'idle' | 'running' | 'deadlock' | 'committed'
  text: string
  tone: TelemetryTone
}

const emit = defineEmits<{
  status: [value: LabStatus]
}>()

const { playSound } = useSound()

const LOCK_START_MS = 150
const LOCK_STEP_MS = 480
const LOCK_SETTLE_MS = 300
const LOCK_STEP_COUNT = 4

const NODES: GraphNode[] = [
  { id: 'T1', stateKey: 't1', x: 10, y: 6, w: 104, h: 40 },
  { id: 'driver:B', stateKey: 'driver', x: 246, y: 6, w: 104, h: 40 },
  { id: 'Order#102', stateKey: 'order', x: 10, y: 94, w: 104, h: 40 },
  { id: 'T2', stateKey: 't2', x: 246, y: 94, w: 104, h: 40 },
]

const EDGE_GEOMETRY: Record<EdgeId, EdgeGeometry> = {
  holdOrder: { x1: 62, y1: 94, x2: 62, y2: 46, labelX: 70, labelY: 75, labelAnchor: 'start' },
  holdDriver: { x1: 298, y1: 46, x2: 298, y2: 94, labelX: 290, labelY: 75, labelAnchor: 'end' },
  waitDriver: { x1: 114, y1: 26, x2: 246, y2: 26, labelX: 180, labelY: 18, labelAnchor: 'middle' },
  waitOrder: { x1: 246, y1: 114, x2: 114, y2: 114, labelX: 180, labelY: 131, labelAnchor: 'middle' },
}

const MARKER_TONES: EdgeTone[] = ['pine', 'amber', 'danger', 'muted']

const strategy = ref<LockStrategy>('unordered')
const phase = ref<LockPhase>('idle')
const result = ref<LockResult>(null)
const step = ref(0)
const hasRun = ref(false)

let timers: number[] = []

const isRunning = computed(() => phase.value === 'running')
const isDeadlock = computed(() => phase.value === 'done' && result.value === 'deadlock')
const isCommitted = computed(() => phase.value === 'done' && result.value === 'ok')

const runLabel = computed(() => {
  if (isRunning.value) return '正在推进时序，再次触发将从头演练'
  return strategy.value === 'unordered'
    ? '注入抢单（当前反向加锁，将触发死锁）'
    : '注入抢单（当前统一锁序，将提交成功）'
})

/** 单行遥测：按真实模拟状态输出，运行中带步数，结束给出结果。 */
const telemetry = computed<Telemetry>(() => {
  if (phase.value === 'idle') {
    return { state: 'idle', text: 'IDLE · 两笔抢单事务尚未加锁', tone: 'muted' }
  }
  if (phase.value === 'running') {
    const progress = `时序推进 ${step.value} / ${LOCK_STEP_COUNT}`
    if (strategy.value === 'unordered') {
      if (step.value <= 0) return { state: 'running', text: `准备加锁 · ${progress}`, tone: 'amber' }
      if (step.value === 1) return { state: 'running', text: `T1 持有 Order#102 · ${progress}`, tone: 'amber' }
      if (step.value === 2) return { state: 'running', text: `T1 持有 Order#102 ⇄ T2 持有 driver:B · ${progress}`, tone: 'amber' }
      if (step.value === 3) return { state: 'running', text: `T1 等待 driver:B ⇄ T2 持有 driver:B · ${progress}`, tone: 'danger' }
      return { state: 'running', text: `T1 等待 driver:B ⇄ T2 等待 Order#102 · ${progress}`, tone: 'danger' }
    }
    if (step.value <= 0) return { state: 'running', text: `准备加锁 · ${progress}`, tone: 'amber' }
    if (step.value === 1) return { state: 'running', text: `T1 持有 Order#102 · ${progress}`, tone: 'amber' }
    if (step.value === 2) return { state: 'running', text: `T1 持有 Order#102，T2 排队等待 Order#102 · ${progress}`, tone: 'amber' }
    if (step.value === 3) return { state: 'running', text: `T1 SKIP LOCKED 跳过 driver:B，锁定 driver:A · ${progress}`, tone: 'amber' }
    return { state: 'running', text: `T1 提交 TX COMMIT，再推 WS · ${progress}`, tone: 'amber' }
  }
  if (result.value === 'deadlock') {
    return {
      state: 'deadlock',
      text: 'T1 等待 driver:B ⇄ T2 等待 Order#102 · DEADLOCK · 循环等待已拦截',
      tone: 'danger',
    }
  }
  return {
    state: 'committed',
    text: 'T1 → SKIP LOCKED 跳过 driver:B → TX COMMIT → WS 推送 · 已提交',
    tone: 'pine',
  }
})

const graphLabel = computed(() => {
  if (strategy.value === 'unordered') {
    if (isDeadlock.value) {
      return '锁等待关系图：T1 等待 driver:B，driver:B 由 T2 持有；T2 等待 Order#102，Order#102 由 T1 持有，形成循环等待。'
    }
    if (phase.value === 'running') {
      return `锁等待关系图：演练中，已建立 ${step.value} / ${LOCK_STEP_COUNT} 条等待关系。`
    }
    return '锁等待关系图：T1、driver:B、Order#102、T2 四个节点，尚无等待边。'
  }
  if (phase.value !== 'idle') {
    return '锁等待关系图：统一锁序。T1 持有 Order#102，T2 在行锁队列等待；T1 跳过已锁的司机行、锁定 driver:A，提交后推送，没有循环等待。'
  }
  return '锁等待关系图：统一锁序。T1 与 T2 都先请求 Order#102，再请求司机行锁，不会形成环。'
})

const nodeLabels = computed<Record<NodeKey, string>>(() => ({
  t1: 'Driver A',
  driver: strategy.value === 'ordered' ? '其他事务持有' : '司机行锁',
  order: '订单行锁',
  t2: 'Driver B',
}))

/** 节点内的一词状态：由实际演练步数推导，和边标签一致。 */
const nodeTags = computed<Record<NodeKey, string>>(() => {
  const current = step.value
  const done = isCommitted.value
  if (strategy.value === 'unordered') {
    if (isDeadlock.value) return { t1: 'WAIT', order: 'HOLD', driver: 'HOLD', t2: 'WAIT' }
    return {
      t1: current >= 3 ? 'WAIT' : current >= 1 ? 'HOLD' : 'IDLE',
      order: current >= 1 ? 'HOLD' : 'IDLE',
      driver: current >= 2 ? 'HOLD' : 'IDLE',
      t2: current >= 2 ? 'HOLD' : 'IDLE',
    }
  }
  return {
    t1: done ? 'COMMIT' : current >= 1 ? 'HOLD' : 'IDLE',
    order: done ? 'REL' : current >= 1 ? 'LOCK' : 'IDLE',
    driver: current >= 3 ? 'SKIP' : 'IDLE',
    t2: current >= 2 ? 'QUEUE' : 'IDLE',
  }
})

const nodeStates = computed<Record<NodeKey, NodeState>>(() => {
  const current = step.value
  const dead = isDeadlock.value
  const done = isCommitted.value

  if (strategy.value === 'unordered') {
    return {
      t1: dead ? 'danger' : current >= 1 ? 'active' : 'idle',
      order: dead ? 'danger' : current >= 1 ? 'active' : 'idle',
      driver: dead ? 'danger' : current >= 2 ? 'active' : 'idle',
      t2: dead ? 'danger' : current >= 2 ? 'active' : 'idle',
    }
  }

  return {
    t1: done ? 'pine' : current >= 1 ? 'active' : 'idle',
    order: done ? 'idle' : current >= 1 ? 'pine' : 'idle',
    driver: current >= 3 ? 'active' : 'idle',
    t2: current >= 2 ? 'active' : 'idle',
  }
})

const edges = computed<GraphEdge[]>(() => {
  const current = step.value
  const dead = isDeadlock.value
  const done = isCommitted.value
  const geo = EDGE_GEOMETRY

  if (strategy.value === 'unordered') {
    return [
      { ...geo.holdOrder, id: 'holdOrder', visible: current >= 1, dashed: false, tone: dead ? 'danger' : 'pine', label: 'HOLD', cycle: dead },
      { ...geo.holdDriver, id: 'holdDriver', visible: current >= 2, dashed: false, tone: dead ? 'danger' : 'pine', label: 'HOLD', cycle: dead },
      { ...geo.waitDriver, id: 'waitDriver', visible: current >= 3, dashed: false, tone: 'danger', label: 'WAIT', cycle: dead },
      { ...geo.waitOrder, id: 'waitOrder', visible: current >= 4, dashed: false, tone: 'danger', label: 'WAIT', cycle: dead },
    ]
  }

  return [
    { ...geo.holdOrder, id: 'holdOrder', visible: current >= 1, dashed: done, tone: done ? 'muted' : 'pine', label: done ? 'RELEASED' : 'HOLD', cycle: false },
    { ...geo.holdDriver, id: 'holdDriver', visible: false, dashed: false, tone: 'muted', label: 'HOLD', cycle: false },
    { ...geo.waitDriver, id: 'waitDriver', visible: current >= 3, dashed: true, tone: 'amber', label: 'SKIP LOCKED', cycle: false },
    { ...geo.waitOrder, id: 'waitOrder', visible: current >= 2, dashed: false, tone: 'amber', label: 'QUEUE', cycle: false },
  ]
})

const visibleEdges = computed(() => edges.value.filter((edge) => edge.visible))

function clearTimers(): void {
  for (const timer of timers) window.clearTimeout(timer)
  timers = []
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function setStrategy(next: LockStrategy): void {
  if (next === strategy.value && phase.value === 'idle') return
  clearTimers()
  strategy.value = next
  phase.value = 'idle'
  result.value = null
  step.value = 0
  hasRun.value = false
  emit('status', 'idle')
  playSound('switch')
}

function finish(mode: LockStrategy): void {
  clearTimers()
  step.value = LOCK_STEP_COUNT
  phase.value = 'done'

  if (mode === 'unordered') {
    result.value = 'deadlock'
    emit('status', 'blocked')
    playSound('alert')
  } else {
    result.value = 'ok'
    emit('status', 'committed')
    playSound('confirm')
  }
}

function run(): void {
  clearTimers()
  const mode = strategy.value
  phase.value = 'running'
  result.value = null
  step.value = 0
  hasRun.value = true
  emit('status', 'running')
  playSound('relay')

  if (prefersReducedMotion()) {
    finish(mode)
    return
  }

  for (let index = 0; index < LOCK_STEP_COUNT; index += 1) {
    timers.push(
      window.setTimeout(() => {
        step.value = index + 1
        if (mode === 'unordered' && index === LOCK_STEP_COUNT - 1) {
          playSound('gate-block')
        }
      }, LOCK_START_MS + index * LOCK_STEP_MS),
    )
  }

  timers.push(
    window.setTimeout(
      () => finish(mode),
      LOCK_START_MS + LOCK_STEP_COUNT * LOCK_STEP_MS + LOCK_SETTLE_MS,
    ),
  )
}

function reset(): void {
  if (phase.value === 'idle' && !hasRun.value && step.value === 0) return
  clearTimers()
  phase.value = 'idle'
  result.value = null
  step.value = 0
  hasRun.value = false
  emit('status', 'idle')
}

/** 首页触发键 / ?demo= 点火：固定走反向加锁并推进，产出死锁。 */
function trigger(): void {
  clearTimers()
  strategy.value = 'unordered'
  run()
}

onMounted(() => {
  emit('status', 'idle')
})

onBeforeUnmount(clearTimers)

defineExpose({ trigger })
</script>

<template>
  <div class="lock-lab" data-lab="lock">
    <div class="lock-controls">
      <div class="lock-strategies" role="group" aria-label="加锁策略">
        <button
          type="button"
          class="lock-strategy"
          :class="{ 'is-active': strategy === 'unordered' }"
          data-strategy="unordered"
          :aria-pressed="strategy === 'unordered'"
          aria-label="反向加锁（造死锁）"
          @click="setStrategy('unordered')"
        >
          反向加锁
        </button>
        <button
          type="button"
          class="lock-strategy"
          :class="{ 'is-active': strategy === 'ordered' }"
          data-strategy="ordered"
          :aria-pressed="strategy === 'ordered'"
          aria-label="统一锁序 + SKIP LOCKED"
          @click="setStrategy('ordered')"
        >
          统一锁序
        </button>
      </div>

      <div class="lock-actions">
        <button
          type="button"
          class="lab-btn lab-btn--primary"
          data-demo-run
          data-demo-replay
          data-lab-trigger="lock"
          :aria-label="runLabel"
          @click="run"
        >
          <Zap :size="12" aria-hidden="true" />
          注入抢单
        </button>
        <button
          type="button"
          class="lab-btn lab-btn--ghost"
          data-demo-reset
          aria-label="复位锁序演练"
          @click="reset"
        >
          <RotateCcw :size="12" aria-hidden="true" />
          复位
        </button>
      </div>
    </div>

    <svg class="lock-svg" viewBox="0 0 360 140" role="img" :aria-label="graphLabel">
      <defs>
        <marker
          v-for="tone in MARKER_TONES"
          :id="`lock-arrow-${tone}`"
          :key="tone"
          viewBox="0 0 8 8"
          refX="7"
          refY="4"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M0,1 L7,4 L0,7 Z" :class="`lock-marker lock-marker--${tone}`" />
        </marker>
      </defs>

      <g class="lock-edges">
        <template v-for="edge in visibleEdges" :key="edge.id">
          <line
            :x1="edge.x1"
            :y1="edge.y1"
            :x2="edge.x2"
            :y2="edge.y2"
            :class="['lock-edge', `lock-edge--${edge.tone}`, { 'is-cycle': edge.cycle }]"
            :stroke-dasharray="edge.dashed ? '5 4' : undefined"
            :marker-end="`url(#lock-arrow-${edge.tone})`"
          />
          <text
            :x="edge.labelX"
            :y="edge.labelY"
            :text-anchor="edge.labelAnchor"
            :class="['lock-edge__label', `lock-edge__label--${edge.tone}`]"
          >
            {{ edge.label }}
          </text>
        </template>
      </g>

      <g
        v-for="node in NODES"
        :key="node.id"
        :class="['lock-node', `is-${nodeStates[node.stateKey]}`]"
        :transform="`translate(${node.x} ${node.y})`"
      >
        <rect class="lock-node__box" :width="node.w" :height="node.h" rx="8" />
        <text class="lock-node__title" x="11" y="17">{{ node.id }}</text>
        <text class="lock-node__sub" x="11" y="31">
          {{ nodeLabels[node.stateKey] }} · {{ nodeTags[node.stateKey] }}
        </text>
      </g>
    </svg>

    <p
      class="lock-telemetry"
      :class="`is-${telemetry.tone}`"
      data-lock-telemetry
      :data-lock-status="telemetry.state"
      :data-demo-result="result ?? undefined"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <span class="lock-telemetry__dot" aria-hidden="true" />
      <span class="lock-telemetry__text">{{ telemetry.text }}</span>
    </p>
  </div>
</template>

<style scoped>
.lock-lab {
  --lab-ink: #f3efe8;
  --lab-muted: rgba(243, 239, 232, 0.64);
  --lab-dim: rgba(243, 239, 232, 0.48);
  --lab-line: rgba(243, 239, 232, 0.13);
  --lab-line-strong: rgba(243, 239, 232, 0.26);
  --lab-amber: #e0b15c;
  --lab-pine: #7cc3a4;
  --lab-danger: #e9a08b;
  --lab-inset: #12110f;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.lab-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 1.75rem;
  padding: 0 0.6rem;
  border: 1px solid var(--lab-line-strong);
  border-radius: 5px;
  background: var(--lab-inset);
  color: var(--lab-ink);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 550;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.lab-btn:hover:not(:disabled) {
  border-color: var(--lab-ink);
  background: rgba(243, 239, 232, 0.08);
}

.lab-btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.lab-btn--primary {
  border-color: var(--lab-ink);
  background: var(--lab-ink);
  color: #171512;
}

.lab-btn--primary:hover:not(:disabled) {
  border-color: #fff;
  background: #fff;
  color: #171512;
}

.lab-btn--ghost {
  background: transparent;
}

.lab-btn:focus-visible {
  outline: 2px solid var(--lab-amber);
  outline-offset: 2px;
}

.lock-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 8px;
}

.lock-strategies {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.lock-strategy {
  appearance: none;
  height: 1.75rem;
  padding: 0 0.55rem;
  border: 1px solid var(--lab-line);
  border-radius: 5px;
  background: transparent;
  color: var(--lab-muted);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 550;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.lock-strategy:hover {
  border-color: var(--lab-line-strong);
  color: var(--lab-ink);
}

.lock-strategy.is-active {
  border-color: var(--lab-amber);
  background: rgba(224, 177, 92, 0.14);
  color: var(--lab-ink);
}

.lock-strategy:focus-visible {
  outline: 2px solid var(--lab-amber);
  outline-offset: 2px;
}

.lock-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.lock-svg {
  display: block;
  width: 100%;
  height: auto;
  max-height: 176px;
  overflow: visible;
}

.lock-edge {
  fill: none;
  stroke-width: 1.4;
  transition: stroke var(--transition-fast);
}

.lock-edge.is-cycle {
  stroke-width: 1.9;
}

.lock-edge--pine {
  stroke: var(--lab-pine);
}

.lock-edge--amber {
  stroke: var(--lab-amber);
}

.lock-edge--danger {
  stroke: var(--lab-danger);
}

.lock-edge--muted {
  stroke: rgba(243, 239, 232, 0.42);
}

.lock-marker--pine {
  fill: var(--lab-pine);
}

.lock-marker--amber {
  fill: var(--lab-amber);
}

.lock-marker--danger {
  fill: var(--lab-danger);
}

.lock-marker--muted {
  fill: rgba(243, 239, 232, 0.42);
}

.lock-edge__label {
  font-family: var(--font-mono);
  font-size: 6.4px;
  font-weight: 600;
  letter-spacing: 0.06em;
}

.lock-edge__label--pine {
  fill: var(--lab-pine);
}

.lock-edge__label--amber {
  fill: var(--lab-amber);
}

.lock-edge__label--danger {
  fill: var(--lab-danger);
}

.lock-edge__label--muted {
  fill: rgba(243, 239, 232, 0.6);
}

.lock-node__box {
  fill: rgba(243, 239, 232, 0.03);
  stroke: var(--lab-line-strong);
  stroke-width: 1;
  transition:
    fill var(--transition-fast),
    stroke var(--transition-fast);
}

.lock-node__title {
  fill: var(--lab-ink);
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.lock-node__sub {
  fill: var(--lab-dim);
  font-family: var(--font-body);
  font-size: 7.5px;
  letter-spacing: 0.01em;
}

.lock-node.is-idle .lock-node__title {
  fill: var(--lab-muted);
}

.lock-node.is-active .lock-node__box {
  fill: rgba(224, 177, 92, 0.12);
  stroke: var(--lab-amber);
}

.lock-node.is-active .lock-node__sub {
  fill: var(--lab-amber);
}

.lock-node.is-pine .lock-node__box {
  fill: rgba(124, 195, 164, 0.1);
  stroke: var(--lab-pine);
}

.lock-node.is-pine .lock-node__sub {
  fill: var(--lab-pine);
}

.lock-node.is-danger .lock-node__box {
  fill: rgba(233, 160, 139, 0.12);
  stroke: var(--lab-danger);
}

.lock-node.is-danger .lock-node__sub {
  fill: var(--lab-danger);
}

.lock-telemetry {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
  margin: 0;
  padding: 6px 9px;
  border: 1px solid var(--lab-line);
  border-left: 2px solid var(--lab-line-strong);
  border-radius: 5px;
  background: var(--lab-inset);
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  color: var(--lab-ink);
}

.lock-telemetry.is-amber {
  border-left-color: var(--lab-amber);
}

.lock-telemetry.is-danger {
  border-left-color: var(--lab-danger);
}

.lock-telemetry.is-pine {
  border-left-color: var(--lab-pine);
}

.lock-telemetry__dot {
  flex: none;
  width: 5px;
  height: 5px;
  margin-top: 0.42em;
  border-radius: 50%;
  background: var(--lab-dim);
}

.lock-telemetry.is-amber .lock-telemetry__dot {
  background: var(--lab-amber);
}

.lock-telemetry.is-danger .lock-telemetry__dot {
  background: var(--lab-danger);
}

.lock-telemetry.is-pine .lock-telemetry__dot {
  background: var(--lab-pine);
}

.lock-telemetry__text {
  min-width: 0;
  overflow-wrap: anywhere;
}

@media (max-width: 399px) {
  .lock-actions {
    flex: 1 1 100%;
    justify-content: flex-start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lock-edge,
  .lock-node__box,
  .lock-strategy,
  .lab-btn {
    transition: none;
  }
}
</style>
