<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Component } from 'vue'
import {
  Eraser,
  FileArchive,
  FileCheck,
  FileCode,
  Gauge as GaugeIcon,
  PackageOpen,
  ScanLine,
  Send,
  ShieldAlert,
  ShieldCheck,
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
type LinkState = 'idle' | 'flow' | 'pass'
type LogTone = 'info' | 'pass' | 'block'

interface Payload {
  id: PayloadId
  label: string
  shortLabel: string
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

interface LogEntry {
  id: number
  tone: LogTone
  tag: string
  text: string
}

const emit = defineEmits<{
  status: [value: LabStatus]
}>()

const GATE_MS = 420
const MAX_LOGS = 5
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
    shortTitle: 'XML/正则线性解析',
    detail: '禁用外部实体与宏；线性扫描避免正则回溯',
  },
  {
    num: '04',
    title: '离线 CSP & IndexedDB',
    shortTitle: '离线 CSP & IndexedDB',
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
    shortLabel: '../evil.json',
    blockAt: 0,
    icon: FileArchive,
    mechanism:
      '解压前校验路径白名单：条目路径归一化后仍含上级目录、落在允许目录之外，直接拒绝，不写入磁盘。',
  },
  {
    id: 'bomb',
    label: '50MB 炸弹（超体积上限）',
    shortLabel: '50MB 炸弹',
    blockAt: 1,
    icon: GaugeIcon,
    mechanism:
      '流式读取在完整解压前就触达单文件 2MB 上限；总解压体积 ≤8MB 再兜底，不会把整个 50MB 包展开。',
  },
  {
    id: 'xxe',
    label: '<!ENTITY xxe>（XXE 注入）',
    shortLabel: '<!ENTITY xxe>',
    blockAt: 2,
    icon: FileCode,
    mechanism:
      '检测到外部实体声明 <!ENTITY xxe>；XML 解析禁用外部实体与外部资源，不读取本地文件、不发起外部请求，直接拒绝。',
  },
  {
    id: 'legal',
    label: '合法 5,909 题 JSON（正常）',
    shortLabel: '合法 5,909 题 JSON',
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
const logs = ref<LogEntry[]>([])
const liveMessage = ref('沙箱待机，选择载荷后发射。')

let gateTimer: number | null = null
let logSeq = 0

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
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

const linkStates = computed<LinkState[]>(() =>
  gateStates.value
    .slice(0, GATES.length - 1)
    .map((state) => (state === 'pass' ? 'pass' : state === 'flow' ? 'flow' : 'idle')),
)

const blockedTitle = computed<string>(() => {
  const gate = blockedGate.value
  return gate ? `${gate.num} ${gate.title}` : ''
})

const blockedMechanism = computed<string>(() => activePayload.value?.mechanism ?? '')
const currentGateNum = computed<string>(() => currentGate.value?.num ?? '—')

const statusText = computed<string>(() => {
  switch (phase.value) {
    case 'running':
      return currentGate.value
        ? `检查中 · ${currentGate.value.num} ${currentGate.value.title}`
        : '检查中 · 正在推进闸门'
    case 'blocked':
      return blockedGate.value
        ? `已拦截 · ${blockedGate.value.num} ${blockedGate.value.title}`
        : '已拦截'
    case 'committed':
      return '已入库 · 4 层闸门全部通过'
    default:
      return '待机 · 选择载荷后发射'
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

function appendLog(tone: LogTone, tag: string, text: string): void {
  logSeq += 1
  logs.value.push({ id: logSeq, tone, tag, text })
  if (logs.value.length > MAX_LOGS) {
    logs.value.splice(0, logs.value.length - MAX_LOGS)
  }
}

function markGatePassed(index: number): void {
  const gate = GATES[index]
  if (!gate) return
  gateStates.value[index] = 'pass'
  const text =
    index === GATES.length - 1
      ? '离线 CSP & IndexedDB · 入库完成'
      : `${gate.shortTitle} · 通过`
  appendLog('pass', gate.num, text)
}

function applyBlocked(payload: Payload, index: number): void {
  const gate = GATES[index]
  if (!gate) return
  gateStates.value[index] = 'blocked'
  for (let i = index + 1; i < GATES.length; i += 1) {
    gateStates.value[i] = 'skipped'
  }
  appendLog('block', gate.num, `${gate.shortTitle} · 拦截 ${payload.shortLabel}`)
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

function launch(): void {
  if (phase.value === 'running') return
  const payload = selectedPayload.value
  clearGateTimer()
  resetGateStates()
  activeId.value = payload.id
  setPhase('running')
  appendLog('info', 'LOAD', `发射载荷 · ${payload.label}`)
  playSound('relay')
  liveMessage.value = `正在发射载荷：${payload.label}`

  if (prefersReducedMotion()) {
    runInstant(payload)
    return
  }
  advanceGate(0)
}

function selectPayload(payload: Payload): void {
  if (phase.value === 'running' || selectedId.value === payload.id) return
  clearGateTimer()
  selectedId.value = payload.id
  activeId.value = null
  resetGateStates()
  setPhase('idle')
  liveMessage.value = `已选择载荷：${payload.label}`
}

function clearLogs(): void {
  clearGateTimer()
  logs.value = []
  activeId.value = null
  resetGateStates()
  setPhase('idle')
  liveMessage.value = '日志已清空，沙箱回到待机。'
}

onMounted(() => {
  emit('status', 'idle')
})

onBeforeUnmount(() => {
  clearGateTimer()
})
</script>

<template>
  <div
    class="lab lab04"
    :data-sandbox-state="phase"
    :data-sandbox-selected="selectedId"
  >
    <p class="sr-only" role="status" aria-live="polite">{{ liveMessage }}</p>

    <!-- 载荷选择 + 发射 -->
    <section class="lab-section" aria-label="载荷投掷">
      <header class="section-head">
        <div class="section-head__title">
          <span class="section-head__index mono">FIG. 04-A</span>
          <h4>载荷投掷</h4>
        </div>
        <span class="section-head__meta mono">UNTRUSTED INPUT · 4 PAYLOADS</span>
      </header>

      <div class="payloads" role="group" aria-label="选择要发射的载荷">
        <button
          v-for="payload in PAYLOADS"
          :key="payload.id"
          type="button"
          class="payload"
          :aria-pressed="selectedId === payload.id"
          :disabled="phase === 'running'"
          :data-payload="payload.id"
          @click="selectPayload(payload)"
        >
          <span class="payload__icon" aria-hidden="true">
            <component :is="payload.icon" :size="17" :stroke-width="1.7" />
          </span>
          <span class="payload__label">{{ payload.label }}</span>
          <span class="payload__radio" aria-hidden="true" />
        </button>
      </div>

      <div class="controls">
        <p class="status" data-sandbox-status>{{ statusText }}</p>
        <div class="actions">
          <button
            type="button"
            class="lab-btn lab-btn--primary"
            data-sandbox-run
            :disabled="phase === 'running'"
            :aria-busy="phase === 'running'"
            @click="launch"
          >
            <Send :size="13" aria-hidden="true" />
            <span>发射载荷</span>
          </button>
          <button
            type="button"
            class="lab-btn"
            data-sandbox-clear
            @click="clearLogs"
          >
            <Eraser :size="13" aria-hidden="true" />
            <span>清空日志</span>
          </button>
        </div>
      </div>
    </section>

    <!-- 四层安全闸门管线 -->
    <section class="lab-section" aria-label="四层安全纵深">
      <header class="section-head">
        <div class="section-head__title">
          <span class="section-head__index mono">FIG. 04-B</span>
          <h4>四层安全纵深</h4>
        </div>
        <span class="section-head__meta mono">GATE 01 → 04</span>
      </header>

      <div
        class="pipeline dot-grid instrument-frame"
        role="list"
        aria-label="四层安全闸门，按 01 到 04 顺序检查"
      >
        <template v-for="(gate, index) in GATES" :key="gate.num">
          <div
            class="gate"
            role="listitem"
            :data-gate="gate.num"
            :data-gate-state="gateStateAt(index)"
            :aria-current="gateStateAt(index) === 'flow' ? 'step' : undefined"
          >
            <div class="gate__head">
              <span class="gate__num mono">{{ gate.num }}</span>
              <span class="gate__lamp" aria-hidden="true" />
            </div>
            <p class="gate__title">{{ gate.title }}</p>
            <p class="gate__detail">{{ gate.detail }}</p>
            <p class="gate__state mono">{{ GATE_STATE_LABELS[gateStateAt(index)] }}</p>
          </div>

          <div
            v-if="index < GATES.length - 1"
            class="link"
            :data-link-state="linkStates[index] ?? 'idle'"
            aria-hidden="true"
          >
            <svg class="link__svg" viewBox="0 0 32 16" focusable="false">
              <line x1="2" y1="8" x2="25" y2="8" />
              <path d="M24 4 L30 8 L24 12" />
            </svg>
          </div>
        </template>
      </div>
    </section>

    <!-- 结果 -->
      <div
        v-if="phase === 'idle'"
        key="idle"
        class="result result--neutral"
        data-sandbox-result="idle"
      >
        <p class="result__head">
          <PackageOpen :size="16" aria-hidden="true" />
          <strong>沙箱待机</strong>
          <code class="result__code mono">IDLE</code>
        </p>
        <p class="result__body">
          选择任意载荷后按「发射载荷」；恶意载荷会在对应闸门被拦截，后续层不会被触达。
        </p>
      </div>

      <div
        v-else-if="phase === 'running'"
        key="running"
        class="result result--neutral"
        data-sandbox-result="running"
      >
        <p class="result__head">
          <ScanLine :size="16" aria-hidden="true" />
          <strong>逐层检查中</strong>
          <code class="result__code mono">{{ currentGateNum }} / 04</code>
        </p>
        <p class="result__body">
          载荷正在按 01 → 04 顺序通过四层闸门；任一层拒绝即终止后续解析。
        </p>
      </div>

      <div
        v-else-if="phase === 'blocked'"
        key="blocked"
        class="result result--danger"
        data-sandbox-result="blocked"
      >
        <p class="result__head">
          <ShieldAlert :size="16" aria-hidden="true" />
          <strong>已拦截 · {{ blockedTitle }}</strong>
          <code class="result__code mono">BLOCKED</code>
        </p>
        <p class="result__body">{{ blockedMechanism }}</p>
        <p class="result__foot">被拦截后不触达后续闸门；不生成额外报错码。</p>
      </div>

      <div
        v-else
        key="committed"
        class="result result--ok"
        data-sandbox-result="committed"
      >
        <p class="result__head">
          <ShieldCheck :size="16" aria-hidden="true" />
          <strong>已入库 · 4 层闸门全部通过</strong>
          <code class="result__code mono">COMMITTED</code>
        </p>
        <p class="result__metric mono" data-sandbox-metric>{{ SANDBOX_METRIC }}</p>
        <p class="result__body">
          合法 5,909 题 JSON 通过四层安全纵深：路径白名单、流式体积上限、XXE 禁用与线性解析、离线 CSP 与 IndexedDB 分片读写。
        </p>
        <p class="result__foot">
          ~0.2s 冷加载为开发机实测；0 外网请求来自自动化测试，并非线上实时指标。
        </p>
      </div>

    <!-- 最近 5 条终端日志 -->
    <section class="lab-section" aria-label="拦截日志">
      <header class="section-head">
        <div class="section-head__title">
          <span class="section-head__index mono">FIG. 04-C</span>
          <h4>拦截日志</h4>
        </div>
        <span class="section-head__meta mono">TERMINAL · 最近 5 条</span>
      </header>

      <div
        class="terminal"
        data-sandbox-log
        role="log"
        aria-label="拦截日志，最近 5 条"
        aria-live="off"
      >
        <div class="terminal__bar" aria-hidden="true">
          <span class="terminal__dots"><i /><i /><i /></span>
          <span class="mono">interactive-quiz-system / sandbox</span>
        </div>
        <div class="terminal__body">
          <p v-if="logs.length === 0" class="terminal__empty">› 等待载荷发射…</p>
          <p
            v-for="entry in logs"
            :key="entry.id"
            class="terminal__line"
            :class="`is-${entry.tone}`"
            data-log-entry
          >
            <span class="terminal__prompt" aria-hidden="true">›</span>
            <span class="terminal__tag mono">{{ entry.tag }}</span>
            <span class="terminal__text">{{ entry.text }}</span>
          </p>
        </div>
      </div>
    </section>

    <p class="lab-caption">
      复核 interactive-quiz-system 的四层安全纵深；~0.2s 冷加载为开发机实测，0 外网请求来自自动化测试。演示按闸门顺序仿真推进，不生成额外报错码。
    </p>
  </div>
</template>

<style scoped>
/* ============================================================
 * 恒深色暖炭仪器面板：消费外壳 --wb-*，并带深色 fallback
 * ============================================================ */
.lab {
  --lab-bar: var(--wb-bar, #111110);
  --lab-elev: var(--wb-elev, #221f1b);
  --lab-ink: var(--wb-ink, #f3efe8);
  --lab-ink-soft: var(--wb-ink-soft, #cfc9bd);
  --lab-ink-muted: var(--wb-ink-muted, #a09a8e);
  --lab-line: var(--wb-line, rgba(243, 239, 232, 0.13));
  --lab-line-strong: var(--wb-line-strong, rgba(243, 239, 232, 0.26));
  --lab-pine: var(--wb-pine, #7cc3a4);
  --lab-pine-bg: var(--wb-pine-bg, rgba(110, 184, 155, 0.12));
  --lab-pine-line: var(--wb-pine-line, rgba(110, 184, 155, 0.4));
  --lab-amber: var(--wb-amber, #e0b15c);
  --lab-amber-bg: var(--wb-amber-bg, rgba(224, 177, 92, 0.12));
  --lab-amber-line: var(--wb-amber-line, rgba(224, 177, 92, 0.42));
  --lab-danger: var(--wb-danger, #e9a08b);
  --lab-danger-bg: var(--wb-danger-bg, rgba(190, 89, 66, 0.16));
  --lab-danger-line: var(--wb-danger-line, rgba(233, 160, 139, 0.45));
  --lab-brass: var(--wb-brass, var(--wb-amber, #e0b15c));
  --lab-soft: rgba(243, 239, 232, 0.035);
  --lab-soft-2: rgba(243, 239, 232, 0.065);
  --lab-primary-ink: #131311;

  display: grid;
  gap: 1rem;
  min-width: 0;
  color: var(--lab-ink);
  font-size: 13px;
  line-height: 1.5;
}

.lab p,
.lab h4 {
  margin: 0;
}

.lab-section {
  display: grid;
  gap: 0.55rem;
  min-width: 0;
}

.section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.35rem 0.75rem;
}

.section-head__title {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem;
  min-width: 0;
}

.section-head__index {
  color: var(--lab-brass);
  font-size: 10px;
  letter-spacing: 0.1em;
}

.section-head h4 {
  color: var(--lab-ink);
  font-size: 13px;
  font-weight: 650;
  letter-spacing: 0.01em;
}

.section-head__meta {
  color: var(--lab-ink-muted);
  font-size: 9.5px;
  letter-spacing: 0.08em;
  overflow-wrap: anywhere;
}

/* ============================================================
 * 载荷按钮
 * ============================================================ */
.payloads {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
  min-width: 0;
}

.payload {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  width: 100%;
  min-width: 0;
  padding: 0.55rem 0.65rem;
  border: 1px solid var(--lab-line);
  border-radius: 8px;
  background: var(--lab-soft);
  color: var(--lab-ink);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--transition-fast, 140ms ease),
    background var(--transition-fast, 140ms ease);
}

.payload:hover:not(:disabled) {
  border-color: var(--lab-line-strong);
  background: var(--lab-soft-2);
}

.payload:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.payload[aria-pressed='true'] {
  border-color: var(--lab-pine-line);
  background: var(--lab-pine-bg);
}

.payload:focus-visible {
  outline: 2px solid var(--lab-amber);
  outline-offset: 2px;
}

.payload__icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: 1px solid var(--lab-line);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.18);
  color: var(--lab-brass);
}

.payload[aria-pressed='true'] .payload__icon {
  border-color: var(--lab-pine-line);
  color: var(--lab-pine);
}

.payload__label {
  flex: 1 1 auto;
  min-width: 0;
  color: var(--lab-ink);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.payload__radio {
  position: relative;
  flex: none;
  width: 12px;
  height: 12px;
  border: 1px solid var(--lab-line-strong);
  border-radius: 50%;
  background: transparent;
}

.payload[aria-pressed='true'] .payload__radio {
  border-color: var(--lab-pine);
}

.payload[aria-pressed='true'] .payload__radio::after {
  content: '';
  position: absolute;
  inset: 2px;
  border-radius: 50%;
  background: var(--lab-pine);
}

/* ============================================================
 * 控制条
 * ============================================================ */
.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem 0.75rem;
}

.status {
  flex: 1 1 200px;
  min-width: 0;
  color: var(--lab-ink-muted);
  font-family: var(--font-mono);
  font-size: 10.5px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin-left: auto;
}

.lab-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 12px;
  border: 1px solid var(--lab-line-strong);
  border-radius: 6px;
  background: transparent;
  color: var(--lab-ink);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  transition:
    background var(--transition-fast, 140ms ease),
    border-color var(--transition-fast, 140ms ease),
    transform var(--transition-fast, 140ms ease);
}

.lab-btn:hover:not(:disabled) {
  border-color: rgba(243, 239, 232, 0.4);
  background: var(--lab-soft-2);
}

.lab-btn:active:not(:disabled) {
  transform: translateY(1px) scale(0.985);
}

.lab-btn:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}

.lab-btn--primary {
  border-color: var(--lab-pine);
  background: var(--lab-pine);
  color: var(--lab-primary-ink);
}

.lab-btn--primary:hover:not(:disabled) {
  border-color: var(--lab-pine);
  background: var(--lab-pine);
  filter: brightness(1.08);
}

.lab-btn:focus-visible {
  outline: 2px solid var(--lab-amber);
  outline-offset: 2px;
}

/* ============================================================
 * 四层闸门管线
 * ============================================================ */
.pipeline {
  position: relative;
  display: grid;
  grid-template-columns:
    minmax(0, 1fr) 26px minmax(0, 1fr) 26px
    minmax(0, 1fr) 26px minmax(0, 1fr);
  align-items: stretch;
  min-width: 0;
  padding: 1rem;
  overflow: hidden;
  border: 1px solid var(--lab-line);
  border-radius: 10px;
  background-color: rgba(17, 17, 16, 0.52);
  --color-dot: rgba(243, 239, 232, 0.09);
  --color-mark: rgba(243, 239, 232, 0.34);
}

.gate {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-width: 0;
  min-height: 148px;
  padding: 0.65rem 0.7rem;
  border: 1px solid var(--lab-line);
  border-radius: 8px;
  background: rgba(17, 17, 16, 0.62);
  transition:
    border-color var(--transition-fast, 140ms ease),
    background var(--transition-fast, 140ms ease),
    opacity var(--transition-fast, 140ms ease);
}

.gate__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.gate__num {
  color: var(--lab-brass);
  font-size: 11px;
  letter-spacing: 0.08em;
  line-height: 1.3;
}

.gate__lamp {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--lab-line-strong);
  transition: background var(--transition-fast, 140ms ease);
}

.gate[data-gate-state='flow'] {
  border-color: var(--lab-amber-line);
  background: var(--lab-amber-bg);
}

.gate[data-gate-state='flow'] .gate__lamp {
  background: var(--lab-brass);
  animation: gate-lamp 1.1s ease-in-out infinite;
}

.gate[data-gate-state='pass'] {
  border-color: var(--lab-pine-line);
  background: var(--lab-pine-bg);
}

.gate[data-gate-state='pass'] .gate__lamp {
  background: var(--lab-pine);
}

.gate[data-gate-state='blocked'] {
  border-color: var(--lab-danger-line);
  background: var(--lab-danger-bg);
}

.gate[data-gate-state='blocked'] .gate__lamp {
  background: var(--lab-danger);
}

.gate[data-gate-state='skipped'] {
  opacity: 0.5;
}

.gate__title {
  color: var(--lab-ink);
  font-size: 12px;
  font-weight: 650;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.gate__detail {
  color: var(--lab-ink-muted);
  font-size: 10.5px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.gate__state {
  margin-top: auto;
  color: var(--lab-brass);
  font-size: 10px;
  letter-spacing: 0.06em;
  line-height: 1.4;
}

.gate[data-gate-state='pass'] .gate__state {
  color: var(--lab-pine);
}

.gate[data-gate-state='blocked'] .gate__state {
  color: var(--lab-danger);
}

.gate[data-gate-state='skipped'] .gate__state {
  color: var(--lab-ink-muted);
}

.link {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  color: var(--lab-line-strong);
  transition: color var(--transition-fast, 140ms ease);
}

.link__svg {
  display: block;
  width: 26px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.link[data-link-state='flow'] {
  color: var(--lab-brass);
}

.link[data-link-state='pass'] {
  color: var(--lab-pine);
}

@keyframes gate-lamp {
  0%,
  100% {
    opacity: 0.45;
  }
  50% {
    opacity: 1;
  }
}

/* ============================================================
 * 结果
 * ============================================================ */
.result {
  display: grid;
  gap: 0.55rem;
  min-width: 0;
  padding: 0.85rem 0.9rem;
  border: 1px solid var(--lab-line);
  border-left: 3px solid var(--lab-line-strong);
  border-radius: 8px;
  background: var(--lab-soft);
}

.result--danger {
  border-color: var(--lab-danger-line);
  border-left-color: var(--lab-danger);
  background: var(--lab-danger-bg);
}

.result--ok {
  border-color: var(--lab-pine-line);
  border-left-color: var(--lab-pine);
  background: var(--lab-pine-bg);
}

.result--neutral {
  border-color: var(--lab-line);
  border-left-color: var(--lab-line-strong);
  background: var(--lab-soft);
}

.result__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
}

.result__head strong {
  font-size: 12.5px;
  font-weight: 650;
  letter-spacing: 0.01em;
}

.result--danger .result__head {
  color: var(--lab-danger);
}

.result--ok .result__head {
  color: var(--lab-pine);
}

.result--neutral .result__head {
  color: var(--lab-ink-soft);
}

.result__code {
  margin-left: auto;
  color: inherit;
  font-size: 10.5px;
  opacity: 0.82;
}

.result__metric {
  color: var(--lab-pine);
  font-size: clamp(1rem, 0.85rem + 1vw, 1.25rem);
  font-weight: 600;
  letter-spacing: 0.02em;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.result__body {
  color: var(--lab-ink-soft);
  font-size: 12px;
  line-height: 1.68;
}

.result__foot {
  color: var(--lab-ink-muted);
  font-size: 10px;
  line-height: 1.55;
}

/* ============================================================
 * 终端日志
 * ============================================================ */
.terminal {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--lab-line);
  border-radius: 8px;
  background: var(--lab-bar);
}

.terminal__bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border-bottom: 1px solid var(--lab-line);
  background: rgba(243, 239, 232, 0.02);
  color: var(--lab-ink-muted);
  font-size: 9.5px;
  letter-spacing: 0.04em;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.terminal__dots {
  display: inline-flex;
  flex: none;
  gap: 4px;
}

.terminal__dots i {
  display: block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--lab-line-strong);
}

.terminal__body {
  display: grid;
  align-content: start;
  gap: 3px;
  min-height: 8.2rem;
  padding: 10px 12px;
  font-family: var(--font-mono);
  font-size: 10.5px;
  line-height: 1.6;
}

.terminal__empty {
  color: var(--lab-ink-muted);
}

.terminal__line {
  display: grid;
  grid-template-columns: 8px 32px minmax(0, 1fr);
  gap: 6px;
  align-items: baseline;
}

.terminal__prompt {
  color: var(--lab-ink-muted);
}

.terminal__tag {
  color: var(--lab-ink-muted);
  font-size: 10px;
  letter-spacing: 0.02em;
}

.terminal__text {
  min-width: 0;
  color: var(--lab-ink-soft);
  overflow-wrap: anywhere;
}

.terminal__line.is-info .terminal__tag {
  color: var(--lab-brass);
}

.terminal__line.is-pass .terminal__tag {
  color: var(--lab-pine);
}

.terminal__line.is-block .terminal__tag,
.terminal__line.is-block .terminal__text {
  color: var(--lab-danger);
}

.lab-caption {
  color: var(--lab-ink-muted);
  font-size: 10px;
  line-height: 1.6;
}

/* ============================================================
 * 响应式：375px 不产生页面级横向溢出
 * ============================================================ */
@media (max-width: 900px) {
  .pipeline {
    grid-template-columns: minmax(0, 1fr);
    padding: 0.85rem;
  }

  .gate {
    min-height: 0;
  }

  .link {
    min-height: 30px;
  }

  .link__svg {
    transform: rotate(90deg);
  }
}

@media (max-width: 700px) {
  .payloads {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 560px) {
  .actions {
    width: 100%;
    margin-left: 0;
  }

  .actions .lab-btn {
    flex: 1 1 0;
    padding-inline: 8px;
  }

  .result__code {
    margin-left: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lab-btn:active:not(:disabled) {
    transform: none;
  }

  .gate[data-gate-state='flow'] .gate__lamp {
    animation: none;
    opacity: 1;
  }
}
</style>
