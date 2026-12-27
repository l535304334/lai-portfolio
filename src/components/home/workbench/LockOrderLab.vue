<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  ArrowRight,
  CircleCheck,
  LockKeyhole,
  Play,
  RefreshCw,
  RotateCcw,
  TriangleAlert,
} from 'lucide-vue-next'
import { useSound } from '@/composables/useSound'
import type { LabStatus } from '@/types/demo'

type LockStrategy = 'unordered' | 'ordered'
type LockPhase = 'idle' | 'running' | 'done'
type LockResult = 'deadlock' | 'ok' | null
type StepTone = 'pine' | 'amber' | 'danger'
type EdgeId = 'holdOrder' | 'holdDriver' | 'waitDriver' | 'waitOrder'
type EdgeTone = 'pine' | 'amber' | 'danger' | 'muted'
type NodeKey = 't1' | 'order' | 'driver' | 't2'
type NodeState = 'idle' | 'active' | 'pine' | 'danger'

interface LockStep {
  actor: string
  action: string
  resource: string
  note: string
  tag: string
  tone: StepTone
}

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

const emit = defineEmits<{
  status: [value: LabStatus]
}>()

const { playSound } = useSound()

const STRATEGIES: { value: LockStrategy; label: string }[] = [
  { value: 'unordered', label: '反向加锁（造死锁）' },
  { value: 'ordered', label: '统一锁序 + SKIP LOCKED' },
]

const LOCK_START_MS = 150
const LOCK_STEP_MS = 480
const LOCK_SETTLE_MS = 300
const LOCK_STEP_COUNT = 4

const STEPS: Record<LockStrategy, LockStep[]> = {
  unordered: [
    {
      actor: 'T1 · Driver A',
      action: '持有',
      resource: 'Order#102',
      note: '事务 T1 先锁订单行',
      tag: 'HOLD',
      tone: 'pine',
    },
    {
      actor: 'T2 · Driver B',
      action: '持有',
      resource: 'driver:B',
      note: '事务 T2 先锁司机行',
      tag: 'HOLD',
      tone: 'pine',
    },
    {
      actor: 'T1 · Driver A',
      action: '等待',
      resource: 'driver:B',
      note: 'driver:B 被 T2 持有',
      tag: 'WAIT',
      tone: 'danger',
    },
    {
      actor: 'T2 · Driver B',
      action: '等待',
      resource: 'Order#102',
      note: 'Order#102 被 T1 持有，闭环形成',
      tag: 'WAIT',
      tone: 'danger',
    },
  ],
  ordered: [
    {
      actor: 'T1 · Driver A',
      action: '先锁',
      resource: 'Order#102',
      note: '统一锁序第一步：订单',
      tag: 'LOCK',
      tone: 'pine',
    },
    {
      actor: 'T2 · Driver B',
      action: '排队',
      resource: 'Order#102',
      note: '同样先锁订单，不占其他资源',
      tag: 'QUEUE',
      tone: 'amber',
    },
    {
      actor: 'T1 · Driver A',
      action: '锁定',
      resource: 'driver:A',
      note: '筛选空闲司机时跳过已锁行',
      tag: 'SKIP LOCKED',
      tone: 'pine',
    },
    {
      actor: 'T1 · Driver A',
      action: '提交',
      resource: 'TX COMMIT',
      note: '提交后才向两端 WS 推送',
      tag: 'WS 推送',
      tone: 'pine',
    },
  ],
}

const NODES: GraphNode[] = [
  { id: 'T1', stateKey: 't1', x: 14, y: 14, w: 104, h: 54 },
  { id: 'driver:B', stateKey: 'driver', x: 242, y: 14, w: 104, h: 54 },
  { id: 'Order#102', stateKey: 'order', x: 14, y: 170, w: 104, h: 54 },
  { id: 'T2', stateKey: 't2', x: 242, y: 170, w: 104, h: 54 },
]

const EDGE_GEOMETRY: Record<EdgeId, EdgeGeometry> = {
  holdOrder: { x1: 66, y1: 170, x2: 66, y2: 71, labelX: 75, labelY: 124, labelAnchor: 'start' },
  holdDriver: { x1: 302, y1: 68, x2: 302, y2: 167, labelX: 293, labelY: 124, labelAnchor: 'end' },
  waitDriver: { x1: 118, y1: 41, x2: 238, y2: 41, labelX: 180, labelY: 32, labelAnchor: 'middle' },
  waitOrder: { x1: 242, y1: 197, x2: 122, y2: 197, labelX: 180, labelY: 188, labelAnchor: 'middle' },
}

const MARKER_TONES: EdgeTone[] = ['pine', 'amber', 'danger', 'muted']

const strategy = ref<LockStrategy>('unordered')
const phase = ref<LockPhase>('idle')
const result = ref<LockResult>(null)
const step = ref(0)
const hasRun = ref(false)

let timers: number[] = []

const steps = computed<LockStep[]>(() => STEPS[strategy.value])
const isRunning = computed(() => phase.value === 'running')
const isDeadlock = computed(() => phase.value === 'done' && result.value === 'deadlock')
const isCommitted = computed(() => phase.value === 'done' && result.value === 'ok')

const statusText = computed(() => {
  if (phase.value === 'running') return `时序推进 ${step.value} / ${LOCK_STEP_COUNT}`
  if (phase.value === 'done') {
    return result.value === 'deadlock'
      ? '模拟结束 · 等待图闭合成环，已拦截本次抢单'
      : '模拟结束 · 提交成功，已推送两端刷新'
  }
  return '待机 · 先选策略，再点「注入并发抢单」'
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
      {
        ...geo.holdOrder,
        id: 'holdOrder',
        visible: current >= 1,
        dashed: false,
        tone: dead ? 'danger' : 'pine',
        label: 'HOLD',
        cycle: dead,
      },
      {
        ...geo.holdDriver,
        id: 'holdDriver',
        visible: current >= 2,
        dashed: false,
        tone: dead ? 'danger' : 'pine',
        label: 'HOLD',
        cycle: dead,
      },
      {
        ...geo.waitDriver,
        id: 'waitDriver',
        visible: current >= 3,
        dashed: false,
        tone: 'danger',
        label: 'WAIT',
        cycle: dead,
      },
      {
        ...geo.waitOrder,
        id: 'waitOrder',
        visible: current >= 4,
        dashed: false,
        tone: 'danger',
        label: 'WAIT',
        cycle: dead,
      },
    ]
  }

  return [
    {
      ...geo.holdOrder,
      id: 'holdOrder',
      visible: current >= 1,
      dashed: done,
      tone: done ? 'muted' : 'pine',
      label: done ? 'RELEASED' : 'HOLD',
      cycle: false,
    },
    {
      ...geo.holdDriver,
      id: 'holdDriver',
      visible: false,
      dashed: false,
      tone: 'muted',
      label: 'HOLD',
      cycle: false,
    },
    {
      ...geo.waitDriver,
      id: 'waitDriver',
      visible: current >= 3,
      dashed: true,
      tone: 'amber',
      label: 'SKIP LOCKED',
      cycle: false,
    },
    {
      ...geo.waitOrder,
      id: 'waitOrder',
      visible: current >= 2,
      dashed: false,
      tone: 'amber',
      label: 'QUEUE',
      cycle: false,
    },
  ]
})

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

function replay(): void {
  if (!hasRun.value || isRunning.value) return
  run()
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

onMounted(() => {
  emit('status', 'idle')
})

onBeforeUnmount(clearTimers)
</script>

<template>
  <div class="lock-lab">
    <div class="lock-controls">
      <div class="lock-seg" role="group" aria-label="加锁策略">
        <button
          v-for="item in STRATEGIES"
          :key="item.value"
          type="button"
          class="lock-seg__btn"
          :class="{ 'is-active': strategy === item.value }"
          :data-strategy="item.value"
          :aria-pressed="strategy === item.value"
          @click="setStrategy(item.value)"
        >
          {{ item.label }}
        </button>
      </div>

      <div class="lock-actions">
        <button type="button" class="lab-btn lab-btn--primary" data-demo-run @click="run">
          <Play :size="13" :stroke-width="2.2" aria-hidden="true" />
          注入并发抢单
        </button>
        <button
          type="button"
          class="lab-btn lab-btn--ghost"
          data-demo-replay
          :disabled="!hasRun || isRunning"
          @click="replay"
        >
          <RefreshCw :size="13" aria-hidden="true" />
          重播
        </button>
        <button
          type="button"
          class="lab-btn lab-btn--ghost"
          data-demo-reset
          :disabled="phase === 'idle' && !hasRun"
          @click="reset"
        >
          <RotateCcw :size="13" aria-hidden="true" />
          复位
        </button>
      </div>
    </div>

    <p class="lock-status" data-lock-status role="status" aria-live="polite">{{ statusText }}</p>

    <div class="lock-graph">
      <div class="lock-graph__meta">
        <span class="lock-graph__title">
          <LockKeyhole :size="12" aria-hidden="true" />
          LOCK-WAIT GRAPH
        </span>
        <span class="lock-graph__legend" aria-hidden="true">
          <span class="lock-graph__key"><i class="is-hold" />HOLD 持有</span>
          <span class="lock-graph__key"><i class="is-wait" />WAIT 等待</span>
          <span class="lock-graph__key"><i class="is-skip" />SKIP 跳过</span>
        </span>
      </div>

      <svg
        class="lock-graph__svg"
        viewBox="0 0 360 238"
        role="img"
        :aria-label="graphLabel"
        focusable="false"
      >
        <defs>
          <marker
            v-for="tone in MARKER_TONES"
            :id="`lock-arrow-${tone}`"
            :key="tone"
            :class="`lock-arrow--${tone}`"
            viewBox="0 0 8 8"
            markerUnits="userSpaceOnUse"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M0,0 L8,4 L0,8 Z" class="lock-arrow__shape" />
          </marker>
        </defs>

        <g
          v-for="node in NODES"
          :key="node.id"
          class="lock-node"
          :class="`is-${nodeStates[node.stateKey]}`"
        >
          <rect :x="node.x" :y="node.y" :width="node.w" :height="node.h" rx="9" />
          <text class="lock-node__id" :x="node.x + 12" :y="node.y + 24">{{ node.id }}</text>
          <text class="lock-node__label" :x="node.x + 12" :y="node.y + 42">
            {{ nodeLabels[node.stateKey] }}
          </text>
        </g>

        <g
          v-for="edge in edges"
          v-show="edge.visible"
          :key="edge.id"
          class="lock-edge"
          :class="[
            `lock-edge--${edge.tone}`,
            { 'is-dashed': edge.dashed, 'is-cycle': edge.cycle },
          ]"
        >
          <line
            :x1="edge.x1"
            :y1="edge.y1"
            :x2="edge.x2"
            :y2="edge.y2"
            :marker-end="`url(#lock-arrow-${edge.tone})`"
          />
          <text
            class="lock-edge__label"
            :x="edge.labelX"
            :y="edge.labelY"
            :text-anchor="edge.labelAnchor"
          >
            {{ edge.label }}
          </text>
        </g>

        <g v-if="isDeadlock" class="lock-cycle" aria-hidden="true">
          <text x="180" y="128">CYCLE WAIT · DEADLOCK</text>
        </g>
      </svg>
    </div>

    <div v-if="strategy === 'ordered'" class="lock-queue" aria-label="有序模式行锁队列">
      <div class="lock-queue__head">
        <span class="lock-queue__title">ROW LOCK QUEUE</span>
        <span class="lock-queue__hint">行锁队列 · 统一锁序</span>
      </div>

      <div class="lock-queue__row">
        <span class="lock-queue__key">Order#102</span>
        <div class="lock-queue__slots">
          <span
            class="lock-slot"
            :class="{ 'is-on': step >= 1, 'is-released': isCommitted }"
          >
            {{ isCommitted ? 'T1 · 已提交释放' : 'T1 · 持有' }}
          </span>
          <span class="lock-slot lock-slot--queue" :class="{ 'is-on': step >= 2 }">
            T2 · 排队
          </span>
        </div>
      </div>

      <div class="lock-queue__row">
        <span class="lock-queue__key">driver:B</span>
        <div class="lock-queue__slots">
          <span class="lock-slot lock-slot--muted" :class="{ 'is-on': step >= 3 }">
            其他事务 · 持有
          </span>
          <span class="lock-slot lock-slot--skip" :class="{ 'is-on': step >= 3 }">
            T1 · SKIP LOCKED
          </span>
        </div>
      </div>

      <div class="lock-queue__row">
        <span class="lock-queue__key">driver:A</span>
        <div class="lock-queue__slots">
          <span class="lock-slot" :class="{ 'is-on': step >= 3 }">T1 · 锁定</span>
        </div>
      </div>

      <div class="lock-queue__flow" aria-label="提交与推送顺序">
        <span class="lock-flow-chip" :class="{ 'is-on': step >= 4 }">TX COMMIT</span>
        <ArrowRight :size="12" aria-hidden="true" />
        <span class="lock-flow-chip" :class="{ 'is-on': isCommitted }">WS 推送</span>
      </div>
    </div>

    <div
      v-if="isDeadlock"
      class="lock-result lock-result--danger"
      data-demo-result="deadlock"
      role="region"
      aria-label="演练结果：死锁"
    >
      <div class="lock-result__head">
        <TriangleAlert :size="15" aria-hidden="true" />
        <span>CYCLE WAIT · DEADLOCK</span>
        <span class="lock-result__code">BLOCKED</span>
      </div>
      <p class="lock-result__body">
        循环等待：T1 等待 driver:B（被 T2 持有），T2 等待 Order#102（被 T1 持有）。两条反向锁序在等待图中形成闭环，MySQL/InnoDB
        会检测到死锁并回滚其中一个事务。
      </p>
      <p class="lock-result__foot">
        本页用浏览器内状态机复现等待关系，不连接数据库；真实机制：反向加锁 → 等待图成环 → 死锁检测。
      </p>
    </div>

    <div
      v-if="isCommitted"
      class="lock-result lock-result--ok"
      data-demo-result="ok"
      role="region"
      aria-label="演练结果：提交成功"
    >
      <div class="lock-result__head">
        <CircleCheck :size="15" aria-hidden="true" />
        <span>LOCK ORDER · COMMITTED</span>
        <span class="lock-result__code">TX COMMIT</span>
      </div>
      <p class="lock-result__body">
        统一先锁 Order#102：T2 在行锁队列排队；T1 在筛选空闲司机时用 SKIP LOCKED 跳过已锁行、锁定 driver:A；TX COMMIT
        之后才发 WS 推送。
      </p>
      <p class="lock-result__foot">
        先提交、后推送：提交前失败不会把脏状态推给两端；提交后通知刷新，避免重复接单。
      </p>
    </div>

    <ol class="lock-track" aria-label="并发抢单时序">
      <li
        v-for="(item, index) in steps"
        :key="index"
        class="lock-step"
        :class="[
          `is-tone-${item.tone}`,
          { 'is-live': index < step, 'is-current': index === step - 1 && isRunning },
        ]"
        :data-step="index + 1"
      >
        <div class="lock-step__top">
          <span class="lock-step__num">0{{ index + 1 }}</span>
          <span class="lock-step__tag">{{ item.tag }}</span>
        </div>
        <p class="lock-step__actor">{{ item.actor }}</p>
        <p class="lock-step__action">
          <span class="lock-step__verb">{{ item.action }}</span>
          <span class="lock-step__res">{{ item.resource }}</span>
        </p>
        <p class="lock-step__note">{{ item.note }}</p>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.lock-lab {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  min-width: 0;
}

.lock-lab :focus-visible {
  outline: 2px solid var(--wb-amber);
  outline-offset: 2px;
}

.lock-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.55rem;
  min-width: 0;
}

.lock-seg {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 2px;
  min-width: 0;
  max-width: 100%;
  padding: 3px;
  border: 1px solid var(--wb-line);
  border-radius: 7px;
  background-color: var(--wb-bar);
}

.lock-seg__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 30px;
  padding: 0.34rem 0.62rem;
  border: 0;
  border-radius: 5px;
  background-color: transparent;
  color: var(--wb-ink-muted);
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: var(--font-weight-medium, 500);
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color 140ms ease,
    color 140ms ease;
  -webkit-appearance: none;
  appearance: none;
}

.lock-seg__btn:hover {
  color: var(--wb-ink);
}

.lock-seg__btn.is-active {
  background-color: var(--wb-amber);
  color: #14120f;
}

.lock-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  min-width: 0;
}

.lab-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.38rem;
  min-height: 34px;
  padding: 0 0.8rem;
  border: 1px solid transparent;
  border-radius: var(--radius-sm, 6px);
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: var(--font-weight-medium, 500);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    transform 140ms var(--ease-spring, ease),
    background-color 140ms ease,
    border-color 140ms ease,
    color 140ms ease,
    opacity 140ms ease;
  -webkit-appearance: none;
  appearance: none;
}

.lab-btn:active:not(:disabled) {
  transform: scale(0.97);
}

.lab-btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.lab-btn--primary {
  background-color: var(--wb-amber);
  color: #14120f;
}

.lab-btn--primary:hover:not(:disabled) {
  background-color: #edc47c;
}

.lab-btn--ghost {
  background-color: transparent;
  border-color: var(--wb-line-strong);
  color: var(--wb-ink-soft);
}

.lab-btn--ghost:hover:not(:disabled) {
  background-color: rgba(243, 239, 232, 0.06);
  color: var(--wb-ink);
}

.lock-status {
  margin: 0;
  min-height: 1.1em;
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  letter-spacing: 0.01em;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

.lock-graph {
  min-width: 0;
  padding: 0.6rem 0.7rem 0.5rem;
  border: 1px solid var(--wb-line);
  border-radius: 8px;
  background-color: rgba(17, 17, 16, 0.4);
}

.lock-graph__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.3rem 0.7rem;
  margin-bottom: 0.2rem;
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  line-height: 1.4;
  letter-spacing: 0.06em;
  color: var(--wb-ink-muted);
}

.lock-graph__title {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--wb-ink-soft);
  white-space: nowrap;
}

.lock-graph__title svg {
  color: var(--wb-amber);
}

.lock-graph__legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.7rem;
}

.lock-graph__key {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  white-space: nowrap;
}

.lock-graph__key i {
  display: inline-block;
  width: 14px;
  height: 0;
  border-top: 2px solid var(--wb-ink-muted);
}

.lock-graph__key .is-hold {
  border-top-color: var(--wb-pine);
}

.lock-graph__key .is-wait {
  border-top-color: var(--wb-danger);
}

.lock-graph__key .is-skip {
  border-top: 2px dashed var(--wb-amber);
}

.lock-graph__svg {
  display: block;
  width: 100%;
  max-width: 480px;
  height: auto;
  margin: 0 auto;
  overflow: visible;
}

.lock-graph__svg text {
  font-family: var(--font-mono);
}

.lock-node {
  transition: opacity 200ms ease;
}

.lock-node.is-idle {
  opacity: 0.78;
}

.lock-node rect {
  fill: rgba(17, 17, 16, 0.72);
  stroke: var(--wb-line-strong);
  stroke-width: 1.2;
  transition:
    fill 200ms ease,
    stroke 200ms ease;
}

.lock-node__id {
  fill: var(--wb-ink);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0;
}

.lock-node__label {
  fill: var(--wb-ink-muted);
  font-size: 11px;
  letter-spacing: 0.02em;
}

.lock-node.is-active rect {
  stroke: var(--wb-amber);
  fill: rgba(224, 177, 92, 0.07);
}

.lock-node.is-pine rect {
  stroke: var(--wb-pine);
  fill: var(--wb-pine-bg);
}

.lock-node.is-pine .lock-node__id {
  fill: var(--wb-pine);
}

.lock-node.is-danger rect {
  stroke: var(--wb-danger);
  fill: var(--wb-danger-bg);
}

.lock-node.is-danger .lock-node__id {
  fill: var(--wb-danger);
}

.lock-edge {
  animation: lock-edge-in 200ms ease-out both;
}

.lock-edge line {
  fill: none;
  stroke-width: 1.6;
  stroke-linecap: round;
}

.lock-edge--pine line {
  stroke: var(--wb-pine);
}

.lock-edge--amber line {
  stroke: var(--wb-amber);
}

.lock-edge--danger line {
  stroke: var(--wb-danger);
}

.lock-edge--muted line {
  stroke: rgba(160, 154, 142, 0.65);
}

.lock-edge.is-dashed line {
  stroke-dasharray: 5 5;
}

.lock-edge__label {
  font-size: 11px;
  letter-spacing: 0.05em;
  fill: var(--wb-ink-muted);
}

.lock-edge--pine .lock-edge__label {
  fill: var(--wb-pine);
}

.lock-edge--amber .lock-edge__label {
  fill: var(--wb-amber);
}

.lock-edge--danger .lock-edge__label {
  fill: var(--wb-danger);
}

.lock-edge--muted .lock-edge__label {
  fill: var(--wb-ink-muted);
}

.lock-edge.is-cycle line {
  animation: lock-edge-pulse 1100ms ease-out 1;
}

.lock-arrow--pine .lock-arrow__shape {
  fill: var(--wb-pine);
}

.lock-arrow--amber .lock-arrow__shape {
  fill: var(--wb-amber);
}

.lock-arrow--danger .lock-arrow__shape {
  fill: var(--wb-danger);
}

.lock-arrow--muted .lock-arrow__shape {
  fill: rgba(160, 154, 142, 0.65);
}

.lock-cycle text {
  fill: var(--wb-danger);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.07em;
  text-anchor: middle;
  opacity: 0;
  animation: lock-cycle-pulse 950ms ease-out 140ms 1 both;
}

@keyframes lock-edge-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes lock-edge-pulse {
  0%,
  100% {
    opacity: 1;
    stroke-width: 1.6;
  }
  50% {
    opacity: 0.55;
    stroke-width: 2.6;
  }
}

@keyframes lock-cycle-pulse {
  0% {
    opacity: 0;
  }
  20% {
    opacity: 1;
  }
  45% {
    opacity: 0.35;
  }
  65% {
    opacity: 1;
  }
  100% {
    opacity: 1;
  }
}

.lock-queue {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  min-width: 0;
  padding: 0.65rem 0.7rem;
  border: 1px solid var(--wb-line);
  border-radius: 8px;
  background-color: rgba(17, 17, 16, 0.32);
}

.lock-queue__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.3rem 0.6rem;
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  line-height: 1.4;
  letter-spacing: 0.07em;
  color: var(--wb-ink-muted);
}

.lock-queue__title {
  color: var(--wb-ink-soft);
}

.lock-queue__row {
  display: grid;
  grid-template-columns: 5.2rem minmax(0, 1fr);
  align-items: center;
  gap: 0.45rem;
  min-width: 0;
}

.lock-queue__key {
  font-family: var(--font-mono);
  font-size: 0.625rem;
  line-height: 1.5;
  color: var(--wb-ink-muted);
  white-space: nowrap;
}

.lock-queue__slots {
  display: flex;
  flex-wrap: wrap;
  gap: 0.32rem;
  min-width: 0;
}

.lock-slot,
.lock-flow-chip {
  display: inline-flex;
  align-items: center;
  padding: 2px 6px;
  border: 1px dashed var(--wb-line);
  border-radius: 4px;
  background-color: transparent;
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  line-height: 1.45;
  letter-spacing: 0.03em;
  color: var(--wb-ink-muted);
  white-space: nowrap;
  opacity: 0.55;
  transition:
    opacity 180ms ease,
    border-color 180ms ease,
    background-color 180ms ease,
    color 180ms ease;
}

.lock-slot.is-on {
  opacity: 1;
  border-style: solid;
  border-color: var(--wb-amber-line);
  background-color: var(--wb-amber-bg);
  color: var(--wb-amber);
}

.lock-slot.is-released {
  border-color: var(--wb-pine-line);
  background-color: var(--wb-pine-bg);
  color: var(--wb-pine);
}

.lock-slot--queue.is-on {
  border-color: var(--wb-line-strong);
  background-color: rgba(243, 239, 232, 0.06);
  color: var(--wb-ink-soft);
}

.lock-slot--muted.is-on {
  border-color: var(--wb-line-strong);
  background-color: rgba(243, 239, 232, 0.05);
  color: var(--wb-ink-muted);
}

.lock-slot--skip.is-on {
  border-color: var(--wb-amber);
  background-color: var(--wb-amber);
  color: #14120f;
}

.lock-queue__flow {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.35rem;
  padding-top: 0.12rem;
  color: var(--wb-ink-muted);
}

.lock-flow-chip.is-on {
  opacity: 1;
  border-style: solid;
  border-color: var(--wb-pine-line);
  background-color: var(--wb-pine-bg);
  color: var(--wb-pine);
}

.lock-result {
  display: flex;
  flex-direction: column;
  gap: 0.38rem;
  min-width: 0;
  padding: 0.65rem 0.75rem;
  border: 1px solid var(--wb-line);
  border-radius: 8px;
  background-color: rgba(243, 239, 232, 0.03);
  animation: lock-result-in 220ms ease-out both;
}

.lock-result--danger {
  border-color: var(--wb-danger-line);
  background-color: var(--wb-danger-bg);
  animation:
    lock-result-in 220ms ease-out both,
    lock-result-pulse 1000ms ease-out 140ms 1;
}

.lock-result--ok {
  border-color: var(--wb-pine-line);
  background-color: var(--wb-pine-bg);
}

.lock-result__head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.04em;
  color: var(--wb-ink);
}

.lock-result--danger .lock-result__head {
  color: var(--wb-danger);
}

.lock-result--ok .lock-result__head {
  color: var(--wb-pine);
}

.lock-result__head svg {
  flex: none;
}

.lock-result__code {
  margin-left: auto;
  padding: 2px 6px;
  border: 1px solid currentColor;
  border-radius: 3px;
  font-size: 0.5625rem;
  letter-spacing: 0.06em;
  opacity: 0.82;
  white-space: nowrap;
}

.lock-result__body {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.7;
  color: var(--wb-ink-soft);
  overflow-wrap: anywhere;
}

.lock-result__foot {
  margin: 0;
  font-size: 0.6875rem;
  line-height: 1.6;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

@keyframes lock-result-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes lock-result-pulse {
  0% {
    box-shadow: 0 0 0 0 rgba(233, 160, 139, 0.34);
  }
  70% {
    box-shadow: 0 0 0 6px rgba(233, 160, 139, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(233, 160, 139, 0);
  }
}

.lock-track {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
  min-width: 0;
}

.lock-step {
  display: flex;
  flex-direction: column;
  gap: 0.28rem;
  min-width: 0;
  padding: 0.55rem 0.55rem 0.6rem;
  border: 1px solid var(--wb-line);
  border-radius: 7px;
  background-color: rgba(243, 239, 232, 0.025);
  opacity: 0.55;
  transition:
    opacity 200ms ease,
    border-color 200ms ease,
    background-color 200ms ease,
    transform 200ms var(--ease-spring-soft, ease);
}

.lock-step.is-live {
  opacity: 1;
}

.lock-step.is-current {
  transform: translateY(-2px);
}

.lock-step.is-tone-pine.is-live {
  border-color: var(--wb-pine-line);
  background-color: var(--wb-pine-bg);
}

.lock-step.is-tone-amber.is-live {
  border-color: var(--wb-amber-line);
  background-color: var(--wb-amber-bg);
}

.lock-step.is-tone-danger.is-live {
  border-color: var(--wb-danger-line);
  background-color: var(--wb-danger-bg);
}

.lock-step__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.3rem;
  min-width: 0;
}

.lock-step__num {
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  letter-spacing: 0.08em;
  color: var(--wb-ink-muted);
}

.lock-step__tag {
  padding: 1px 4px;
  border: 1px solid var(--wb-line);
  border-radius: 3px;
  font-family: var(--font-mono);
  font-size: 0.5rem;
  line-height: 1.5;
  letter-spacing: 0.04em;
  color: var(--wb-ink-soft);
  white-space: nowrap;
}

.lock-step.is-tone-pine.is-live .lock-step__tag {
  border-color: var(--wb-pine-line);
  color: var(--wb-pine);
}

.lock-step.is-tone-amber.is-live .lock-step__tag {
  border-color: var(--wb-amber-line);
  color: var(--wb-amber);
}

.lock-step.is-tone-danger.is-live .lock-step__tag {
  border-color: var(--wb-danger-line);
  color: var(--wb-danger);
}

.lock-step__actor {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.625rem;
  line-height: 1.5;
  letter-spacing: 0.01em;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

.lock-step__action {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.45;
  color: var(--wb-ink);
  overflow-wrap: anywhere;
}

.lock-step__verb {
  color: var(--wb-ink-soft);
}

.lock-step__res {
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  color: var(--wb-ink);
  overflow-wrap: anywhere;
}

.lock-step__note {
  margin: 0;
  font-size: 0.6875rem;
  line-height: 1.55;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

@media (max-width: 979px) {
  .lock-track {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 479px) {
  .lock-controls {
    align-items: stretch;
  }

  .lock-seg {
    width: 100%;
  }

  .lock-seg__btn {
    flex: 1 1 auto;
  }

  .lock-actions {
    width: 100%;
  }

  .lock-actions .lab-btn {
    flex: 1 1 auto;
  }

  .lock-track {
    grid-template-columns: 1fr;
  }

  .lock-graph {
    padding: 0.5rem 0.45rem 0.35rem;
  }

  .lock-queue {
    padding: 0.55rem 0.55rem;
  }

  .lock-queue__row {
    grid-template-columns: 4.6rem minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .lock-edge,
  .lock-edge.is-cycle line,
  .lock-cycle text,
  .lock-result,
  .lock-result--danger {
    animation: none !important;
  }

  .lock-cycle text {
    opacity: 1;
  }

  .lock-node rect,
  .lock-slot,
  .lock-flow-chip,
  .lock-step,
  .lab-btn,
  .lock-seg__btn {
    transition: none !important;
  }
}
</style>
