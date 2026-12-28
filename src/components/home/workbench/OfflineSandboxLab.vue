<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Component } from 'vue'
import {
  Eraser,
  FileArchive,
  FileCheck,
  FileCode,
  Gauge as GaugeIcon,
  Send,
} from 'lucide-vue-next'
import { playSound } from '@/composables/useSound'
import type { LabStatus } from '@/types/demo'

/* ============================================================
 * Lab 04 · 离线沙箱（复刻 interactive-quiz-system 的四层安全纵深）
 * 纯前端仿真：四道闸门依次点亮，恶意载荷在对应闸门被拦下，不产生线上指标。
 * ============================================================ */

type SandboxPhase = 'idle' | 'running' | 'blocked' | 'committed'
type PayloadId = 'zip-slip' | 'bomb' | 'xxe' | 'legal'
type GateState = 'idle' | 'flow' | 'pass' | 'blocked' | 'skipped'

interface Payload {
  id: PayloadId
  /** 完整名称：用于 aria-label / title 与拦截播报。 */
  label: string
  /** 芯片上的短名。 */
  chipLabel: string
  blockAt: number | null
  icon: Component
  mechanism: string
}

interface Gate {
  num: string
  title: string
  shortTitle: string
  detail: string
}

const emit = defineEmits<{
  status: [value: LabStatus]
}>()

const GATE_MS = 420
const SANDBOX_METRIC = '~0.2s 冷加载 / 0 外网请求'

const GATES: readonly Gate[] = [
  {
    num: '01',
    title: '路径白名单',
    shortTitle: '路径白名单',
    detail: '解压前归一化并校验条目路径，越出允许目录立即拒绝',
  },
  {
    num: '02',
    title: '体积闸门（单≤2MB/总≤8MB）',
    shortTitle: '体积闸门',
    detail: '流式读取计数，超限即停，不把整包解压',
  },
  {
    num: '03',
    title: 'XML/正则线性解析',
    shortTitle: 'XML/正则',
    detail: '禁用外部实体与宏；线性扫描避免正则回溯',
  },
  {
    num: '04',
    title: '离线 CSP & IndexedDB',
    shortTitle: '离线 CSP',
    detail: '严格离线 CSP 禁止外链；IndexedDB 分片读写',
  },
]

const GATE_STATE_LABELS: Record<GateState, string> = {
  idle: '等待',
  flow: '检查中',
  pass: '通过',
  blocked: '拦截',
  skipped: '未触达',
}

const PAYLOADS: readonly Payload[] = [
  {
    id: 'zip-slip',
    label: '../evil.json（ZIP Slip 穿越）',
    chipLabel: 'ZIP Slip',
    blockAt: 0,
    icon: FileArchive,
    mechanism:
      '解压前校验路径白名单：条目路径归一化后仍含上级目录、落在允许目录之外，直接拒绝，不写入磁盘。',
  },
  {
    id: 'bomb',
    label: '50MB 炸弹（超体积上限）',
    chipLabel: '50MB 炸弹',
    blockAt: 1,
    icon: GaugeIcon,
    mechanism:
      '流式读取在完整解压前就触达单文件 2MB 上限；总解压体积 ≤8MB 再兜底，不会把整个 50MB 包展开。',
  },
  {
    id: 'xxe',
    label: '<!ENTITY xxe>（XXE 注入）',
    chipLabel: 'XXE 注入',
    blockAt: 2,
    icon: FileCode,
    mechanism:
      '检测到外部实体声明 <!ENTITY xxe>；XML 解析禁用外部实体与外部资源，不读取本地文件、不发起外部请求，直接拒绝。',
  },
  {
    id: 'legal',
    label: '合法 5,909 题 JSON（正常）',
    chipLabel: '5,909 合法题',
    blockAt: null,
    icon: FileCheck,
    mechanism: '',
  },
]

/* ============================================================
 * 状态与计时器
 * ============================================================ */

const selectedId = ref<PayloadId>('zip-slip')
const activeId = ref<PayloadId | null>(null)
const phase = ref<SandboxPhase>('idle')
const gateStates = ref<GateState[]>(GATES.map((): GateState => 'idle'))
const liveMessage = ref('沙箱待机。')

let gateTimer: number | null = null

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

const selectedPayload = computed<Payload>(() => {
  return PAYLOADS.find((payload) => payload.id === selectedId.value) ?? PAYLOADS[0]!
})

const activePayload = computed<Payload | null>(() => {
  if (activeId.value === null) return null
  return PAYLOADS.find((payload) => payload.id === activeId.value) ?? null
})

const blockedGate = computed<Gate | null>(() => {
  const payload = activePayload.value
  if (phase.value !== 'blocked' || !payload || payload.blockAt === null) return null
  return GATES[payload.blockAt] ?? null
})

const currentGate = computed<Gate | null>(() => {
  const index = gateStates.value.findIndex((state) => state === 'flow')
  return index >= 0 ? (GATES[index] ?? null) : null
})

const blockedMechanism = computed<string>(() => activePayload.value?.mechanism ?? '')

const statusText = computed<string>(() => {
  switch (phase.value) {
    case 'running':
      return currentGate.value
        ? `检查中 · ${currentGate.value.num} ${currentGate.value.shortTitle}`
        : '检查中 · 正在推进闸门'
    case 'blocked':
      return blockedGate.value
        ? `已拦截 · ${blockedGate.value.num} ${blockedGate.value.shortTitle}`
        : '已拦截'
    case 'committed':
      return '已入库 · 4 层闸门全部通过'
    default:
      return '待机 · 未发射'
  }
})

const resultBadge = computed<string>(() => {
  switch (phase.value) {
    case 'running':
      return 'RUNNING'
    case 'blocked':
      return 'BLOCKED'
    case 'committed':
      return 'COMMITTED'
    default:
      return 'IDLE'
  }
})

const outputBody = computed<string>(() => {
  switch (phase.value) {
    case 'running':
      return '正在按 01 → 04 顺序逐层检查；到达拒绝层即终止后续解析。'
    case 'blocked':
      return blockedMechanism.value
    case 'committed':
      return '合法 5,909 题 JSON 通过 01 → 04 全部闸门并入库：约 0.2 秒冷加载，0 外网请求。'
    default:
      return '四层闸门按 01 → 04 顺序检查；任一层拒绝即终止，后续层不触达。'
  }
})

function gateStateAt(index: number): GateState {
  return gateStates.value[index] ?? 'idle'
}

/* ============================================================
 * 交互与闸门推进
 * ============================================================ */

function clearGateTimer(): void {
  if (gateTimer !== null) {
    window.clearTimeout(gateTimer)
    gateTimer = null
  }
}

function setPhase(next: SandboxPhase): void {
  phase.value = next
  emit('status', next)
}

function resetGateStates(): void {
  gateStates.value = GATES.map((): GateState => 'idle')
}

function markGatePassed(index: number): void {
  if (!GATES[index]) return
  gateStates.value[index] = 'pass'
}

function applyBlocked(payload: Payload, index: number): void {
  const gate = GATES[index]
  if (!gate) return
  gateStates.value[index] = 'blocked'
  for (let i = index + 1; i < GATES.length; i += 1) {
    gateStates.value[i] = 'skipped'
  }
  setPhase('blocked')
  playSound('gate-block')
  liveMessage.value = `已拦截在第 ${gate.num} 道闸门：${gate.title}。${payload.mechanism}`
}

function finishCommit(): void {
  setPhase('committed')
  playSound('confirm')
  liveMessage.value = '合法载荷通过四层闸门并入库：约 0.2 秒冷加载，0 外网请求。'
}

function advanceGate(index: number): void {
  if (phase.value !== 'running' || !activePayload.value) return
  if (!GATES[index]) return
  gateStates.value[index] = 'flow'
  gateTimer = window.setTimeout(() => {
    gateTimer = null
    resolveGate(index)
  }, GATE_MS)
}

function resolveGate(index: number): void {
  const payload = activePayload.value
  if (!payload || phase.value !== 'running') return
  if (!GATES[index]) return
  if (payload.blockAt === index) {
    applyBlocked(payload, index)
    return
  }
  markGatePassed(index)
  if (index === GATES.length - 1) {
    finishCommit()
    return
  }
  advanceGate(index + 1)
}

/** reduced-motion：跳过逐层推进，直接落到拦截 / 入库终态。 */
function runInstant(payload: Payload): void {
  if (payload.blockAt === null) {
    GATES.forEach((_, index) => markGatePassed(index))
    finishCommit()
    return
  }
  for (let i = 0; i < payload.blockAt; i += 1) {
    markGatePassed(i)
  }
  applyBlocked(payload, payload.blockAt)
}

function startLaunch(payload: Payload): void {
  clearGateTimer()
  resetGateStates()
  activeId.value = payload.id
  setPhase('running')
  playSound('relay')
  liveMessage.value = `正在发射载荷：${payload.label}`

  if (prefersReducedMotion()) {
    runInstant(payload)
    return
  }
  advanceGate(0)
}

/** 点芯片 = 选中并立即发射。 */
function firePayload(payload: Payload): void {
  if (phase.value === 'running') return
  selectedId.value = payload.id
  startLaunch(payload)
}

/** 重放当前选中的载荷。 */
function launch(): void {
  if (phase.value === 'running') return
  startLaunch(selectedPayload.value)
}

function resetLab(): void {
  clearGateTimer()
  activeId.value = null
  resetGateStates()
  setPhase('idle')
  liveMessage.value = '沙箱已复位，回到待机。'
}

/** 首页触发键 / ?demo= 点火：向沙箱投一枚 ZIP Slip，首道闸门即拦截。 */
function trigger(): void {
  selectedId.value = 'zip-slip'
  startLaunch(PAYLOADS[0]!)
}

onMounted(() => {
  emit('status', 'idle')
})

onBeforeUnmount(() => {
  clearGateTimer()
})

defineExpose({ trigger })
</script>

<template>
  <div
    class="sb-lab"
    data-lab="sandbox"
    :data-sandbox-state="phase"
    :data-sandbox-selected="selectedId"
  >
    <p class="sr-only" role="status" aria-live="polite">{{ liveMessage }}</p>

    <div class="sb-payloads" role="group" aria-label="选择并发射载荷">
      <button
        v-for="payload in PAYLOADS"
        :key="payload.id"
        type="button"
        class="sb-payload"
        :class="{ 'is-active': selectedId === payload.id }"
        :aria-pressed="selectedId === payload.id"
        :data-payload="payload.id"
        :disabled="phase === 'running'"
        :aria-label="`${payload.label}：选中并立即发射`"
        :title="payload.label"
        @click="firePayload(payload)"
      >
        <component :is="payload.icon" :size="11" aria-hidden="true" />
        <span>{{ payload.chipLabel }}</span>
      </button>
    </div>

    <ol class="sb-gates" aria-label="四层安全闸门，按 01 到 04 顺序检查">
      <li
        v-for="(gate, index) in GATES"
        :key="gate.num"
        class="sb-gate"
        :class="`is-${gateStateAt(index)}`"
        :data-gate="gate.num"
        :data-gate-state="gateStateAt(index)"
        :aria-current="gateStateAt(index) === 'flow' ? 'step' : undefined"
        :title="`${gate.num} ${gate.title}：${gate.detail}`"
      >
        <span class="sb-gate__lamp" aria-hidden="true" />
        <span class="sb-gate__num">{{ gate.num }}</span>
        <span class="sb-gate__state">{{ GATE_STATE_LABELS[gateStateAt(index)] }}</span>
        <span class="sb-gate__title">{{ gate.shortTitle }}</span>
      </li>
    </ol>

    <div class="sb-output" :class="`is-${phase}`" :data-sandbox-result="phase">
      <div class="sb-output__head">
        <span class="sb-output__badge" aria-hidden="true">{{ resultBadge }}</span>
        <span class="sb-output__status" data-sandbox-status role="status" aria-live="polite" aria-atomic="true">
          {{ statusText }}
        </span>
        <span class="sb-output__metric" data-sandbox-metric>{{ SANDBOX_METRIC }}</span>
      </div>
      <p class="sb-output__body">{{ outputBody }}</p>
    </div>

    <div class="sb-actions">
      <button
        type="button"
        class="lab-btn lab-btn--primary"
        data-sandbox-run
        data-lab-trigger="sandbox"
        :disabled="phase === 'running'"
        :aria-busy="phase === 'running'"
        :aria-label="`重放当前载荷：${selectedPayload.label}`"
        @click="launch"
      >
        <Send :size="11" aria-hidden="true" />
        重放载荷
      </button>
      <button
        type="button"
        class="lab-btn lab-btn--ghost"
        data-sandbox-clear
        aria-label="复位沙箱"
        @click="resetLab"
      >
        <Eraser :size="11" aria-hidden="true" />
        复位
      </button>
    </div>
  </div>
</template>

<style scoped>
.sb-lab {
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

.sb-payloads {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.sb-payload {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 1.75rem;
  padding: 0 0.55rem;
  border: 1px solid var(--lab-line);
  border-radius: 5px;
  background: var(--lab-inset);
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

.sb-payload:hover:not(:disabled) {
  border-color: var(--lab-line-strong);
  color: var(--lab-ink);
}

.sb-payload.is-active {
  border-color: var(--lab-amber);
  background: rgba(224, 177, 92, 0.14);
  color: var(--lab-ink);
}

.sb-payload.is-active :deep(svg) {
  color: var(--lab-amber);
}

.sb-payload:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.sb-payload:focus-visible {
  outline: 2px solid var(--lab-amber);
  outline-offset: 2px;
}

.sb-gates {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
  min-width: 0;
}

.sb-gate {
  display: grid;
  grid-template-columns: auto auto 1fr;
  grid-template-areas:
    'lamp num state'
    'title title title';
  align-items: center;
  column-gap: 4px;
  row-gap: 1px;
  min-width: 0;
  padding: 4px 6px;
  border: 1px solid var(--lab-line);
  border-radius: 5px;
  background: var(--lab-inset);
  transition:
    background var(--transition-fast),
    border-color var(--transition-fast),
    opacity var(--transition-fast);
}

.sb-gate__lamp {
  grid-area: lamp;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(243, 239, 232, 0.22);
  transition: background var(--transition-fast);
}

.sb-gate__num {
  grid-area: num;
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  line-height: 1.2;
  color: var(--lab-dim);
}

.sb-gate__state {
  grid-area: state;
  justify-self: end;
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  line-height: 1.2;
  color: var(--lab-dim);
  white-space: nowrap;
}

.sb-gate__title {
  grid-area: title;
  min-width: 0;
  overflow: hidden;
  font-size: 0.625rem;
  font-weight: 550;
  line-height: 1.35;
  color: var(--lab-muted);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.sb-gate.is-flow {
  border-color: var(--lab-amber);
  background: rgba(224, 177, 92, 0.08);
}

.sb-gate.is-flow .sb-gate__lamp {
  background: var(--lab-amber);
  animation: sb-lamp-pulse 900ms ease-in-out infinite;
}

.sb-gate.is-flow .sb-gate__num,
.sb-gate.is-flow .sb-gate__state {
  color: var(--lab-amber);
}

.sb-gate.is-flow .sb-gate__title {
  color: var(--lab-ink);
}

.sb-gate.is-pass {
  border-color: rgba(124, 195, 164, 0.42);
}

.sb-gate.is-pass .sb-gate__lamp {
  background: var(--lab-pine);
}

.sb-gate.is-pass .sb-gate__state {
  color: var(--lab-pine);
}

.sb-gate.is-pass .sb-gate__title {
  color: var(--lab-ink);
}

.sb-gate.is-blocked {
  border-color: rgba(233, 160, 139, 0.62);
  background: rgba(233, 160, 139, 0.1);
}

.sb-gate.is-blocked .sb-gate__lamp {
  background: var(--lab-danger);
}

.sb-gate.is-blocked .sb-gate__num,
.sb-gate.is-blocked .sb-gate__state {
  color: var(--lab-danger);
}

.sb-gate.is-blocked .sb-gate__title {
  color: var(--lab-ink);
}

.sb-gate.is-skipped {
  opacity: 0.5;
}

@keyframes sb-lamp-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}

.sb-output {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 6px 8px;
  border: 1px solid var(--lab-line);
  border-left: 2px solid var(--lab-line-strong);
  border-radius: 5px;
  background: var(--lab-inset);
  transition: border-color var(--transition-fast);
}

.sb-output.is-running {
  border-left-color: var(--lab-amber);
}

.sb-output.is-blocked {
  border-left-color: var(--lab-danger);
}

.sb-output.is-committed {
  border-left-color: var(--lab-pine);
}

.sb-output__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 8px;
  min-width: 0;
}

.sb-output__badge {
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  line-height: 1.4;
  padding: 0 4px;
  border: 1px solid var(--lab-line-strong);
  border-radius: 3px;
  color: var(--lab-muted);
  white-space: nowrap;
}

.sb-output.is-running .sb-output__badge {
  border-color: rgba(224, 177, 92, 0.55);
  color: var(--lab-amber);
}

.sb-output.is-blocked .sb-output__badge {
  border-color: rgba(233, 160, 139, 0.62);
  color: var(--lab-danger);
}

.sb-output.is-committed .sb-output__badge {
  border-color: rgba(124, 195, 164, 0.55);
  color: var(--lab-pine);
}

.sb-output__status {
  font-family: var(--font-mono);
  font-size: 0.625rem;
  font-weight: 600;
  line-height: 1.45;
  color: var(--lab-ink);
  overflow-wrap: anywhere;
}

.sb-output__metric {
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  line-height: 1.45;
  color: var(--lab-dim);
  white-space: nowrap;
}

.sb-output__body {
  margin: 0;
  font-size: 0.625rem;
  line-height: 1.55;
  color: var(--lab-muted);
  overflow-wrap: anywhere;
}

.sb-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

@media (max-width: 399px) {
  .sb-gate {
    padding: 4px 5px;
    column-gap: 3px;
  }

  .sb-gate__title {
    font-size: 0.59375rem;
  }

  .sb-output__metric {
    margin-left: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sb-gate,
  .sb-gate__lamp,
  .sb-payload,
  .lab-btn,
  .sb-output {
    transition: none;
  }

  .sb-gate.is-flow .sb-gate__lamp {
    animation: none;
  }
}
</style>
