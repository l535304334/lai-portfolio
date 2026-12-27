<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  ArrowRight,
  CircleCheck,
  CircleStop,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
  TriangleAlert,
  Unplug,
} from 'lucide-vue-next'
import { playSound } from '@/composables/useSound'
import type { LabStatus } from '@/types/demo'

/* ============================================================
 * Lab 03 · AI 3s 断路器
 * 纯前端仿真：3.0s 超时后刀闸断开并切本地确定性比较；不产生任何线上指标。
 * ============================================================ */

type BreakerPhase = 'idle' | 'running' | 'tripped' | 'committed'
type BreakerAiState = 'idle' | 'model' | 'fallback'
type DialTone = 'pine' | 'amber' | 'danger' | 'neutral'
type BreakerTone = 'closed' | 'open' | 'interrupted'
type ChipTone = 'neutral' | 'pine' | 'amber' | 'danger'

interface SanitizedStop {
  idx: number
  price: number
  duration: number
  seats: number
}

interface Point {
  x: number
  y: number
}

interface TickMark {
  id: number
  major: boolean
  x1: number
  y1: number
  x2: number
  y2: number
}

interface DialLabel {
  text: string
  x: number
  y: number
}

const emit = defineEmits<{
  status: [value: LabStatus]
  'ai-state': [value: BreakerAiState]
}>()

/** 与 v6 演练保持同一组脱敏样本：只含 idx / price / duration / seats。 */
const SANITIZED_STOPS: readonly SanitizedStop[] = [
  { idx: 1, price: 38, duration: 95, seats: 4 },
  { idx: 2, price: 42, duration: 80, seats: 2 },
  { idx: 3, price: 36, duration: 110, seats: 6 },
]

/** 本地确定性比较口径（演示口径）：price 升序 → duration 升序 → seats 降序。 */
const LOCAL_RANKED_STOPS: readonly SanitizedStop[] = [...SANITIZED_STOPS].sort(
  (a, b) => a.price - b.price || a.duration - b.duration || b.seats - a.seats,
)

/** 逐行 JSON 仍可被 JSON.parse 读取，保留 v6 门禁对 [data-ai-input] 的断言。 */
const aiInputJson = `[\n${SANITIZED_STOPS.map((row) => `  ${JSON.stringify(row)}`).join(',\n')}\n]`

/** 左侧原文只用于展示“出机前遮挡”，均为虚构演示数据，带 aria-hidden。 */
const HIDDEN_FIELDS = [
  { label: '姓名', value: '陈可欣' },
  { label: '手机', value: '已脱敏' },
  { label: '真实线路', value: '南昌客运站 → 九江客运站 · 07:40' },
] as const

const TIMEOUT_MS = 3000
const MODEL_MS = 700
const CONFIRM_DELAY_MS = 260
const BLADE_SWING_MS = 420

function polar(cx: number, cy: number, radius: number, angleDeg: number): Point {
  const rad = (angleDeg * Math.PI) / 180
  return {
    x: Number((cx + radius * Math.cos(rad)).toFixed(2)),
    y: Number((cy + radius * Math.sin(rad)).toFixed(2)),
  }
}

function arcPath(
  cx: number,
  cy: number,
  radius: number,
  startDeg: number,
  endDeg: number,
): string {
  const start = polar(cx, cy, radius, startDeg)
  const end = polar(cx, cy, radius, endDeg)
  const largeArc = endDeg - startDeg > 180 ? 1 : 0
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`
}

/* 原生 SVG 物理断路器几何：上为倒计表盘，下为刀闸。 */
const DIAL_CX = 170
const DIAL_CY = 112
const DIAL_START = 150
const DIAL_SWEEP = 240
const DIAL_TRACK_RADIUS = 64
const DIAL_TICK_COUNT = 8

const BLADE_PIVOT = { x: 92, y: 318 } as const
const BLADE_LENGTH = 150
const BLADE_OPEN_DEG = -32
const bladeOpenTip = polar(
  BLADE_PIVOT.x,
  BLADE_PIVOT.y,
  BLADE_LENGTH,
  BLADE_OPEN_DEG,
)
const bladeTravelPath = `M ${BLADE_PIVOT.x + BLADE_LENGTH} ${BLADE_PIVOT.y} A ${BLADE_LENGTH} ${BLADE_LENGTH} 0 0 0 ${bladeOpenTip.x} ${bladeOpenTip.y}`

const SCREW_POINTS = [
  { id: 'tl', x: 28, y: 28 },
  { id: 'tr', x: 312, y: 28 },
  { id: 'bl', x: 28, y: 392 },
  { id: 'br', x: 312, y: 392 },
] as const

function dialLabel(text: string, angleDeg: number): DialLabel {
  const point = polar(DIAL_CX, DIAL_CY, 80, angleDeg)
  return { text, x: point.x, y: point.y }
}

const dialTicks: readonly TickMark[] = Array.from(
  { length: DIAL_TICK_COUNT + 1 },
  (_, index) => {
    const angle = DIAL_START + (DIAL_SWEEP / DIAL_TICK_COUNT) * index
    const major = index % 2 === 0
    const outer = polar(DIAL_CX, DIAL_CY, 76, angle)
    const inner = polar(DIAL_CX, DIAL_CY, major ? 69 : 72, angle)
    return {
      id: index,
      major,
      x1: inner.x,
      y1: inner.y,
      x2: outer.x,
      y2: outer.y,
    }
  },
)

const dialLabels: readonly DialLabel[] = [
  dialLabel('0', DIAL_START),
  dialLabel('1', DIAL_START + DIAL_SWEEP / 3),
  dialLabel('2', DIAL_START + (DIAL_SWEEP * 2) / 3),
  dialLabel('3s', DIAL_START + DIAL_SWEEP),
]

const dialTrackPath = arcPath(
  DIAL_CX,
  DIAL_CY,
  DIAL_TRACK_RADIUS,
  DIAL_START,
  DIAL_START + DIAL_SWEEP,
)

/* ============================================================
 * 状态与计时器
 * ============================================================ */

const injectFault = ref(false)
const phase = ref<BreakerPhase>('idle')
const elapsedMs = ref(0)
const bladeAmount = ref(0)
const announcement = ref('')

let sweepTimer: number | null = null
let endTimer: number | null = null
let confirmTimer: number | null = null
let bladeFrame: number | null = null

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

const aiState = computed<BreakerAiState>(() => {
  if (phase.value === 'tripped') return 'fallback'
  if (phase.value === 'committed') return 'model'
  return 'idle'
})

function setPhase(next: BreakerPhase): void {
  phase.value = next
  emit('status', next)
  emit('ai-state', next === 'tripped' ? 'fallback' : next === 'committed' ? 'model' : 'idle')
}

const elapsedText = computed<string>(() => `${(elapsedMs.value / 1000).toFixed(1)}s`)
const elapsedSeconds = computed<number>(() => Number((elapsedMs.value / 1000).toFixed(1)))
const elapsedPercent = computed<number>(() =>
  Math.min(100, Math.max(0, (elapsedMs.value / TIMEOUT_MS) * 100)),
)

const isInterrupted = computed<boolean>(
  () => phase.value === 'idle' && elapsedMs.value > 0,
)

const dialProgress = computed<number>(() => {
  if (phase.value === 'tripped') return 1
  return Math.min(1, Math.max(0, elapsedMs.value / TIMEOUT_MS))
})

const dialTone = computed<DialTone>(() => {
  if (phase.value === 'tripped') return 'danger'
  if (phase.value === 'running') return injectFault.value ? 'amber' : 'pine'
  if (phase.value === 'committed') return 'pine'
  if (isInterrupted.value) return 'amber'
  return 'pine'
})

const needleAngle = computed<number>(() => DIAL_START + DIAL_SWEEP * dialProgress.value)
const needlePoints = computed<string>(() => {
  const tip = polar(DIAL_CX, DIAL_CY, 50, needleAngle.value)
  const baseA = polar(DIAL_CX, DIAL_CY, 7, needleAngle.value + 90)
  const baseB = polar(DIAL_CX, DIAL_CY, 7, needleAngle.value - 90)
  return `${tip.x},${tip.y} ${baseA.x},${baseA.y} ${baseB.x},${baseB.y}`
})

const dialProgressPath = computed<string>(() =>
  arcPath(
    DIAL_CX,
    DIAL_CY,
    DIAL_TRACK_RADIUS,
    DIAL_START,
    DIAL_START + Math.max(0.6, DIAL_SWEEP * dialProgress.value),
  ),
)

const bladeAngle = computed<number>(() => BLADE_OPEN_DEG * bladeAmount.value)

const breakerLabel = computed<string>(() =>
  phase.value === 'tripped' ? 'OPEN · 跳闸' : 'CLOSED',
)

const breakerTone = computed<BreakerTone>(() => {
  if (phase.value === 'tripped') return 'open'
  if (isInterrupted.value) return 'interrupted'
  return 'closed'
})

const sourceChip = computed<{ label: string; tone: ChipTone }>(() => {
  if (phase.value === 'tripped') return { label: 'FALLBACK', tone: 'danger' }
  if (phase.value === 'committed') return { label: 'MODEL', tone: 'pine' }
  if (phase.value === 'running') {
    return injectFault.value
      ? { label: 'WAITING · 已拔线', tone: 'amber' }
      : { label: 'WAITING · 模型在线', tone: 'pine' }
  }
  if (isInterrupted.value) return { label: 'IDLE · 未跳闸', tone: 'amber' }
  return { label: 'IDLE · 合闸', tone: 'neutral' }
})

const statusText = computed<string>(() => {
  switch (phase.value) {
    case 'running':
      return `等待外部模型响应 · ${elapsedText.value} / 3.0s`
    case 'tripped':
      return '已跳闸 · 3.0s · FALLBACK 本地确定性比较'
    case 'committed':
      return `模型已返回 · ${elapsedText.value} · MODEL`
    default:
      return isInterrupted.value
        ? `已中断 · ${elapsedText.value} · 未跳闸`
        : '待机 · CLOSED · 等待发起推荐'
  }
})

const stateNote = computed<string>(() => {
  switch (phase.value) {
    case 'running':
      return injectFault.value
        ? '外部模型已拔掉：倒计表盘扫满 3.0s 即跳闸，关闭自动重试'
        : '模型在线：超时前返回则保持 CLOSED，推荐仅作为建议'
    case 'tripped':
      return '刀闸已断开：切本地规则 FALLBACK；最多 3 轮 CHECK / COMPARE 不再自动重试'
    case 'committed':
      return '模型在超时前返回：响应来源标记 MODEL，推荐不占座'
    default:
      return isInterrupted.value
        ? '已中断：刀闸保持 CLOSED，未触发跳闸'
        : '合闸待机：打开「拔掉外部模型」再发起推荐，等满 3.0s 即跳闸'
  }
})

const runDisabled = computed<boolean>(
  () => phase.value === 'running' || phase.value === 'tripped',
)
const stopDisabled = computed<boolean>(() => phase.value !== 'running')
const resetDisabled = computed<boolean>(
  () => phase.value === 'idle' && elapsedMs.value === 0,
)
const switchDisabled = computed<boolean>(
  () => phase.value === 'running' || phase.value === 'tripped',
)

/* ============================================================
 * 计时器 / 刀闸动画 / 交互
 * ============================================================ */

function clearBladeFrame(): void {
  if (bladeFrame !== null) {
    window.cancelAnimationFrame(bladeFrame)
    bladeFrame = null
  }
}

function clearTimers(): void {
  if (sweepTimer !== null) {
    window.clearInterval(sweepTimer)
    sweepTimer = null
  }
  if (endTimer !== null) {
    window.clearTimeout(endTimer)
    endTimer = null
  }
  if (confirmTimer !== null) {
    window.clearTimeout(confirmTimer)
    confirmTimer = null
  }
  clearBladeFrame()
}

/** 刀闸真实转动：0 = 水平闭合，1 = 抬起 32° 断开；reduced-motion 直接落终态。 */
function setBlade(open: boolean, instant = false): void {
  clearBladeFrame()
  const target = open ? 1 : 0
  if (instant || prefersReducedMotion()) {
    bladeAmount.value = target
    return
  }
  const from = bladeAmount.value
  if (from === target) return
  const startedAt = performance.now()
  const step = (now: number): void => {
    const ratio = Math.min(1, (now - startedAt) / BLADE_SWING_MS)
    const eased = 1 - Math.pow(1 - ratio, 3)
    bladeAmount.value = from + (target - from) * eased
    if (ratio < 1) {
      bladeFrame = window.requestAnimationFrame(step)
    } else {
      bladeAmount.value = target
      bladeFrame = null
    }
  }
  bladeFrame = window.requestAnimationFrame(step)
}

function toggleFault(): void {
  if (switchDisabled.value) return
  injectFault.value = !injectFault.value
  playSound('switch')
  announcement.value = injectFault.value
    ? '已拔掉外部模型：下次发起将等待满 3.0 秒并触发跳闸。'
    : '已接回外部模型：下次发起由模型在超时前返回。'
}

function runRecommendation(): void {
  if (runDisabled.value) return
  clearTimers()
  setBlade(false, true)
  elapsedMs.value = 0
  setPhase('running')
  playSound('relay')

  const fault = injectFault.value
  announcement.value = fault
    ? '已发起班线推荐。外部模型已拔掉，等待 3.0 秒后跳闸。'
    : '已发起班线推荐，等待外部模型响应。'

  if (prefersReducedMotion()) {
    if (fault) {
      elapsedMs.value = TIMEOUT_MS
      setBlade(true, true)
      setPhase('tripped')
      playSound('alert')
      playSound('confirm')
      announcement.value =
        '3.0 秒无响应，断路器跳闸，已切换到 FALLBACK 本地确定性比较。'
    } else {
      elapsedMs.value = MODEL_MS
      setPhase('committed')
      playSound('confirm')
      announcement.value = '模型已返回，响应来源 MODEL。'
    }
    return
  }

  const startedAt = performance.now()
  sweepTimer = window.setInterval(() => {
    elapsedMs.value = Math.min(
      Math.floor((performance.now() - startedAt) / 100) * 100,
      TIMEOUT_MS,
    )
  }, 100)

  if (fault) {
    endTimer = window.setTimeout(() => {
      endTimer = null
      if (sweepTimer !== null) {
        window.clearInterval(sweepTimer)
        sweepTimer = null
      }
      elapsedMs.value = TIMEOUT_MS
      setPhase('tripped')
      setBlade(true)
      playSound('alert')
      announcement.value =
        '3.0 秒无响应，断路器跳闸，已切换到 FALLBACK 本地确定性比较。'
      confirmTimer = window.setTimeout(() => {
        confirmTimer = null
        playSound('confirm')
      }, CONFIRM_DELAY_MS)
    }, TIMEOUT_MS)
  } else {
    endTimer = window.setTimeout(() => {
      endTimer = null
      if (sweepTimer !== null) {
        window.clearInterval(sweepTimer)
        sweepTimer = null
      }
      elapsedMs.value = MODEL_MS
      setPhase('committed')
      playSound('confirm')
      announcement.value = '模型已返回，响应来源 MODEL。'
    }, MODEL_MS)
  }
}

function stopRun(): void {
  if (phase.value !== 'running') return
  clearTimers()
  setPhase('idle')
  playSound('switch')
  announcement.value = `已中断，计时停在 ${elapsedText.value}，断路器保持 CLOSED。`
}

function resetLab(): void {
  clearTimers()
  elapsedMs.value = 0
  setBlade(false, true)
  setPhase('idle')
  playSound('switch')
  announcement.value = '已重置，断路器回到 CLOSED 待机。'
}

onMounted(() => {
  emit('status', 'idle')
  emit('ai-state', 'idle')
})

onBeforeUnmount(() => {
  clearTimers()
})
</script>

<template>
  <div class="lab lab03" :data-ai-state="aiState" :data-ai-phase="phase">
    <p class="sr-only" role="status" aria-live="polite">{{ announcement }}</p>

    <!-- 上方：脱敏切面对比 -->
    <section class="lab-section" aria-label="脱敏切面对比">
      <header class="section-head">
        <div class="section-head__title">
          <span class="section-head__index mono">FIG. 03-A</span>
          <h4>脱敏切面对比</h4>
        </div>
        <span class="section-head__meta mono">SERVER-SIDE SCRUB · ALLOW-LIST</span>
      </header>

      <div class="scrub">
        <div class="scrub__raw">
          <div class="scrub__label-row">
            <span class="micro-label">原始订单 · 留在服务端</span>
            <span class="chip chip--neutral">
              <Lock :size="11" aria-hidden="true" />
              已遮挡
            </span>
          </div>
          <dl class="raw-list">
            <div v-for="field in HIDDEN_FIELDS" :key="field.label" class="raw-row">
              <dt>{{ field.label }}</dt>
              <dd>
                <span class="raw-value" aria-hidden="true">{{ field.value }}</span>
              </dd>
            </div>
          </dl>
          <p class="sr-only">姓名、手机与真实线路已在出机前遮挡，不进入模型上下文。</p>
        </div>

        <div class="scrub__gate" aria-hidden="true">
          <ShieldCheck :size="18" :stroke-width="1.6" />
          <span class="scrub__gate-label">脱敏切面</span>
          <ArrowRight :size="14" class="scrub__arrow" />
        </div>

        <div class="scrub__plane">
          <div class="scrub__label-row">
            <span class="micro-label">入模数据面</span>
            <span class="chip chip--pine">4 字段白名单</span>
          </div>
          <p class="plane__schema mono">{ idx, price, duration, seats }</p>
          <pre class="plane__json mono" data-ai-input><code>{{ aiInputJson }}</code></pre>
          <p class="plane__note">其余字段在服务端剥离，未进入模型上下文。</p>
        </div>
      </div>
    </section>

    <!-- 控制条 -->
    <div class="controls">
      <button
        type="button"
        class="lab-switch"
        role="switch"
        :aria-checked="injectFault"
        :disabled="switchDisabled"
        data-fault-toggle
        @click="toggleFault"
      >
        <span class="lab-switch__track" aria-hidden="true">
          <span class="lab-switch__thumb" />
        </span>
        <span class="lab-switch__text">
          <span class="lab-switch__label">
            <Unplug :size="13" aria-hidden="true" />
            拔掉外部模型（注入 3s 超时）
          </span>
          <span class="lab-switch__hint">打开后等满 3.0s → OPEN · 跳闸</span>
        </span>
      </button>

      <div class="actions">
        <button
          type="button"
          class="lab-btn lab-btn--primary"
          data-ai-run
          :disabled="runDisabled"
          :aria-busy="phase === 'running'"
          @click="runRecommendation"
        >
          <Play :size="13" aria-hidden="true" />
          <span>发起班线推荐</span>
        </button>
        <button
          type="button"
          class="lab-btn"
          data-ai-stop
          :disabled="stopDisabled"
          @click="stopRun"
        >
          <Square :size="12" aria-hidden="true" />
          <span>中断</span>
        </button>
        <button
          type="button"
          class="lab-btn"
          data-ai-replay
          :disabled="resetDisabled"
          @click="resetLab"
        >
          <RotateCcw :size="13" aria-hidden="true" />
          <span>重置</span>
        </button>
      </div>
    </div>
    <p class="status" data-ai-status>{{ statusText }}</p>

    <!-- 下方：物理断路器闸刀（原生 SVG） -->
    <section class="lab-section" aria-label="物理断路器">
      <header class="section-head">
        <div class="section-head__title">
          <span class="section-head__index mono">FIG. 03-B</span>
          <h4>物理断路器</h4>
        </div>
        <span class="section-head__meta mono">CLOSED → ∅3.0s → OPEN · TRIP</span>
      </header>

      <div class="breaker dot-grid instrument-frame" :class="`breaker--${dialTone}`">
        <div class="breaker__layout">
          <div class="breaker__device">
            <svg
              class="breaker-svg"
              :class="[`is-${dialTone}`, { 'is-open': phase === 'tripped' }]"
              viewBox="0 0 340 420"
              role="presentation"
              aria-hidden="true"
              focusable="false"
            >
              <rect class="plate" x="10" y="10" width="320" height="400" rx="16" />
              <g class="plate-screws">
                <circle
                  v-for="screw in SCREW_POINTS"
                  :key="screw.id"
                  :cx="screw.x"
                  :cy="screw.y"
                  r="5.5"
                />
              </g>

              <!-- 倒计表盘 -->
              <g class="dial">
                <circle class="dial__face" :cx="DIAL_CX" :cy="DIAL_CY" r="86" />
                <path class="dial__track" :d="dialTrackPath" />
                <path class="dial__progress" :d="dialProgressPath" />
                <line
                  v-for="tick in dialTicks"
                  :key="tick.id"
                  class="dial__tick"
                  :class="{ 'is-major': tick.major }"
                  :x1="tick.x1"
                  :y1="tick.y1"
                  :x2="tick.x2"
                  :y2="tick.y2"
                />
                <text
                  v-for="label in dialLabels"
                  :key="label.text"
                  class="dial__label"
                  :x="label.x"
                  :y="label.y"
                  text-anchor="middle"
                  dominant-baseline="central"
                >
                  {{ label.text }}
                </text>
                <polygon class="dial__needle" :points="needlePoints" />
                <circle class="dial__hub" :cx="DIAL_CX" :cy="DIAL_CY" r="8" />
                <circle class="dial__hub-core" :cx="DIAL_CX" :cy="DIAL_CY" r="3" />
              </g>

              <line class="plate-divider" x1="56" y1="216" x2="284" y2="216" />

              <!-- 刀闸本体：左端为转轴，右端为静触头，OPEN 时绕左端抬起 -->
              <g class="knife-base">
                <rect class="knife-base__plate" x="44" y="236" width="252" height="162" rx="14" />
                <path class="knife-travel" :d="bladeTravelPath" />
                <circle class="terminal terminal--left" :cx="BLADE_PIVOT.x" :cy="BLADE_PIVOT.y" r="16" />
                <circle class="terminal terminal--right" cx="248" cy="318" r="16" />

                <g
                  class="knife"
                  :transform="`rotate(${bladeAngle} ${BLADE_PIVOT.x} ${BLADE_PIVOT.y})`"
                >
                  <line
                    class="knife__bar"
                    :x1="BLADE_PIVOT.x"
                    :y1="BLADE_PIVOT.y"
                    x2="242"
                    y2="318"
                  />
                  <rect class="knife__handle" x="198" y="302" width="46" height="32" rx="8" />
                  <line class="knife__grip" x1="210" y1="308" x2="210" y2="328" />
                  <line class="knife__grip" x1="221" y1="308" x2="221" y2="328" />
                  <line class="knife__grip" x1="232" y1="308" x2="232" y2="328" />
                </g>

                <circle class="terminal__pivot" :cx="BLADE_PIVOT.x" :cy="BLADE_PIVOT.y" r="7" />
                <circle class="terminal__core" cx="248" cy="318" r="7" />
                <circle class="trip-led" cx="170" cy="374" r="4.5" />
              </g>
            </svg>
          </div>

          <div class="readout" :class="`readout--${breakerTone}`">
            <p class="readout__kicker mono">PHYSICAL BREAKER · 3.0s</p>
            <p class="readout__state">{{ breakerLabel }}</p>
            <div class="readout__chips">
              <span class="chip" :class="`chip--${sourceChip.tone}`">{{ sourceChip.label }}</span>
              <span class="chip chip--neutral">自动重试 关</span>
              <span class="chip chip--neutral">CHECK / COMPARE ≤ 3 轮</span>
            </div>
            <div class="readout__timer">
              <span class="mono readout__elapsed" data-ai-elapsed>{{ elapsedText }}</span>
              <span class="mono readout__limit">/ 3.0s</span>
            </div>
            <div
              class="meter"
              role="progressbar"
              aria-label="模型响应等待计时"
              aria-valuemin="0"
              aria-valuemax="3"
              :aria-valuenow="elapsedSeconds"
              :aria-valuetext="elapsedText"
            >
              <span
                class="meter__fill"
                :class="`meter__fill--${dialTone}`"
                :style="{ width: `${elapsedPercent}%` }"
              />
            </div>
            <p class="readout__note">{{ stateNote }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- 结果区：保留 v6 data-ai-result 选择器 -->
    <div class="result-wrap">
        <div
          v-if="phase === 'tripped'"
          key="fallback"
          class="result result--danger"
          data-ai-result="fallback"
        >
          <p class="result__head">
            <TriangleAlert :size="16" aria-hidden="true" />
            <strong>FALLBACK · 本地确定性比较</strong>
            <code class="result__code mono">3.0s</code>
          </p>
          <p class="result__body">
            等满 3.0 秒仍无响应：断路器跳闸并切到本地规则；本次调用不再自动重试（最多 3 轮
            CHECK / COMPARE 也不再继续）。推荐照常返回，不占座。
          </p>
          <div class="local-table-wrap">
            <table class="local-table">
              <caption class="sr-only">
                本地确定性比较结果，按价格升序、耗时升序、余票降序排列（演示样本）
              </caption>
              <thead>
                <tr>
                  <th scope="col">本地序</th>
                  <th scope="col">idx</th>
                  <th scope="col">price</th>
                  <th scope="col">duration</th>
                  <th scope="col">seats</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(row, index) in LOCAL_RANKED_STOPS"
                  :key="row.idx"
                  :class="{ 'is-first': index === 0 }"
                >
                  <th scope="row">{{ index + 1 }}</th>
                  <td>{{ row.idx }}</td>
                  <td>{{ row.price }}</td>
                  <td>{{ row.duration }}</td>
                  <td>{{ row.seats }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="result__summary">
            本地首位：<code class="mono">idx {{ LOCAL_RANKED_STOPS[0]?.idx ?? '—' }}</code>
            · 演示口径 price ↑ → duration ↑ → seats ↓
          </p>
          <p class="result__foot">
            3 条脱敏演示样本 · 非线上指标；3 轮 CHECK / COMPARE 上限与自动重试关闭均为机制说明。
          </p>
        </div>

        <div
          v-else-if="phase === 'committed'"
          key="model"
          class="result result--ok"
          data-ai-result="model"
        >
          <p class="result__head">
            <CircleCheck :size="16" aria-hidden="true" />
            <strong>MODEL · 模型返回</strong>
            <code class="result__code mono">{{ elapsedText }}</code>
          </p>
          <p class="result__body">
            外部模型在超时前返回，响应来源标记 MODEL。推荐只作为建议，不占座、不越过预订事务的余票校验。
          </p>
        </div>

        <div
          v-else-if="isInterrupted"
          key="stopped"
          class="result result--neutral"
          data-ai-result="stopped"
        >
          <p class="result__head">
            <CircleStop :size="16" aria-hidden="true" />
            <strong>已中断 · 未跳闸</strong>
            <code class="result__code mono">{{ elapsedText }}</code>
          </p>
          <p class="result__body">
            计时停在 {{ elapsedText }}，断路器保持 CLOSED；点「重置」回到待机，或直接重新发起推荐。
          </p>
        </div>
    </div>

    <p class="lab-caption">
      计时为仿真时钟，3.0s 是配置的单次调用超时；3 轮 CHECK / COMPARE 为 BusAgent 的工具循环上限。脱敏样本为演示数据，不代表线上指标。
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
.lab h4,
.lab dl,
.lab dd {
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

.micro-label {
  color: var(--lab-ink-muted);
  font-family: var(--font-mono);
  font-size: 9.5px;
  letter-spacing: 0.08em;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

/* 通用小标签 */
.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border: 1px solid var(--lab-line);
  border-radius: 999px;
  background: var(--lab-soft);
  color: var(--lab-ink-soft);
  font-size: 10px;
  line-height: 1.5;
  white-space: nowrap;
}

.chip--pine {
  border-color: var(--lab-pine-line);
  background: var(--lab-pine-bg);
  color: var(--lab-pine);
}

.chip--amber {
  border-color: var(--lab-amber-line);
  background: var(--lab-amber-bg);
  color: var(--lab-amber);
}

.chip--danger {
  border-color: var(--lab-danger-line);
  background: var(--lab-danger-bg);
  color: var(--lab-danger);
}

.chip--neutral {
  color: var(--lab-ink-muted);
}

/* ============================================================
 * 脱敏切面对比
 * ============================================================ */
.scrub {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 76px minmax(0, 1.15fr);
  overflow: hidden;
  border: 1px solid var(--lab-line);
  border-radius: 8px;
  background: var(--lab-soft);
}

.scrub__raw,
.scrub__plane {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  min-width: 0;
  padding: 0.8rem 0.85rem;
}

.scrub__label-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.35rem 0.5rem;
}

.raw-list {
  display: grid;
  gap: 0.45rem;
}

.raw-row {
  display: grid;
  grid-template-columns: 66px minmax(0, 1fr);
  align-items: center;
  gap: 0.5rem;
  padding: 0.32rem 0.45rem;
  border: 1px dashed var(--lab-line);
  border-radius: 5px;
  background: rgba(0, 0, 0, 0.14);
}

.raw-row dt {
  color: var(--lab-ink-muted);
  font-size: 10.5px;
  line-height: 1.4;
}

.raw-row dd {
  min-width: 0;
}

.raw-value {
  display: block;
  color: var(--lab-ink-soft);
  font-size: 11.5px;
  letter-spacing: 0.04em;
  line-height: 1.5;
  overflow-wrap: anywhere;
  filter: blur(3.6px);
  opacity: 0.85;
  pointer-events: none;
  user-select: none;
}

.scrub__gate {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  padding: 0.5rem 0.25rem;
  border-right: 1px dashed var(--lab-line);
  border-left: 1px dashed var(--lab-line);
  background: rgba(243, 239, 232, 0.02);
  color: var(--lab-brass);
  text-align: center;
}

.scrub__gate-label {
  font-size: 10px;
  letter-spacing: 0.08em;
  line-height: 1.4;
}

.scrub__arrow {
  color: var(--lab-ink-muted);
}

.scrub__plane {
  background: var(--lab-bar);
}

.plane__schema {
  color: var(--lab-pine);
  font-size: 11px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.plane__json {
  max-width: 100%;
  margin: 0;
  padding: 0.55rem 0.6rem;
  overflow-x: auto;
  border: 1px solid var(--lab-line);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.28);
  color: var(--lab-ink-soft);
  font-size: 11px;
  line-height: 1.55;
  white-space: pre;
}

.plane__json code {
  font: inherit;
}

.plane__note {
  color: var(--lab-ink-muted);
  font-size: 10px;
  line-height: 1.55;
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

.lab-switch {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  max-width: 100%;
  min-height: 38px;
  padding: 0.4rem 0.7rem 0.4rem 0.5rem;
  border: 1px solid var(--lab-line);
  border-radius: 7px;
  background: var(--lab-soft);
  color: var(--lab-ink);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--transition-fast, 140ms ease),
    background var(--transition-fast, 140ms ease);
}

.lab-switch:hover:not(:disabled) {
  border-color: var(--lab-line-strong);
  background: var(--lab-soft-2);
}

.lab-switch:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.lab-switch[aria-checked='true'] {
  border-color: var(--lab-amber-line);
  background: var(--lab-amber-bg);
}

.lab-switch__track {
  position: relative;
  flex: none;
  width: 30px;
  height: 16px;
  border: 1px solid var(--lab-line-strong);
  border-radius: 999px;
  background: rgba(243, 239, 232, 0.1);
  transition:
    background var(--transition-fast, 140ms ease),
    border-color var(--transition-fast, 140ms ease);
}

.lab-switch__thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--lab-ink-muted);
  transition:
    transform var(--transition-fast, 140ms ease),
    background var(--transition-fast, 140ms ease);
}

.lab-switch[aria-checked='true'] .lab-switch__thumb {
  background: var(--lab-amber);
  transform: translateX(14px);
}

.lab-switch__text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.lab-switch__label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--lab-ink);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
}

.lab-switch__hint {
  color: var(--lab-ink-muted);
  font-size: 10px;
  line-height: 1.4;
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

.lab-switch:focus-visible,
.lab-btn:focus-visible {
  outline: 2px solid var(--lab-amber);
  outline-offset: 2px;
}

.status {
  color: var(--lab-ink-muted);
  font-family: var(--font-mono);
  font-size: 10.5px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

/* ============================================================
 * 物理断路器舞台
 * ============================================================ */
.breaker {
  position: relative;
  overflow: hidden;
  min-width: 0;
  border: 1px solid var(--lab-line);
  border-radius: 10px;
  background-color: rgba(17, 17, 16, 0.62);
  --color-dot: rgba(243, 239, 232, 0.1);
  --color-mark: rgba(243, 239, 232, 0.36);
}

.breaker__layout {
  display: grid;
  grid-template-columns: minmax(0, 340px) minmax(0, 1fr);
  align-items: center;
  gap: 1rem 1.25rem;
  padding: 1rem;
}

.breaker__device {
  width: 100%;
  max-width: 340px;
  min-width: 0;
  margin-inline: auto;
}

.breaker-svg {
  display: block;
  width: 100%;
  height: auto;
  color: var(--lab-ink);
}

.breaker-svg .plate {
  fill: var(--lab-elev);
  stroke: var(--lab-line-strong);
  stroke-width: 1.5;
}

.breaker-svg .plate-screws circle {
  fill: var(--lab-bar);
  stroke: var(--lab-line-strong);
  stroke-width: 1.2;
}

.breaker-svg .plate-divider {
  stroke: var(--lab-line);
  stroke-width: 1;
  stroke-dasharray: 2 4;
}

.breaker-svg .dial__face {
  fill: var(--lab-bar);
  stroke: var(--lab-line);
  stroke-width: 1.2;
}

.breaker-svg .dial__track {
  fill: none;
  stroke: var(--lab-line-strong);
  stroke-width: 5;
  stroke-linecap: round;
}

.breaker-svg .dial__progress {
  fill: none;
  stroke: var(--lab-pine);
  stroke-width: 5;
  stroke-linecap: round;
  transition: stroke var(--transition-fast, 140ms ease);
}

.breaker-svg.is-amber .dial__progress {
  stroke: var(--lab-amber);
}

.breaker-svg.is-neutral .dial__progress {
  stroke: var(--lab-ink-muted);
}

.breaker-svg.is-danger .dial__progress {
  stroke: var(--lab-danger);
}

.breaker-svg .dial__tick {
  stroke: var(--lab-ink-muted);
  stroke-width: 1;
  opacity: 0.65;
}

.breaker-svg .dial__tick.is-major {
  stroke-width: 1.6;
  opacity: 0.95;
}

.breaker-svg .dial__label {
  fill: var(--lab-ink-muted);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.02em;
}

.breaker-svg .dial__needle {
  fill: var(--lab-ink-soft);
  transition: fill var(--transition-fast, 140ms ease);
}

.breaker-svg.is-pine .dial__needle {
  fill: var(--lab-pine);
}

.breaker-svg.is-amber .dial__needle {
  fill: var(--lab-amber);
}

.breaker-svg.is-danger .dial__needle {
  fill: var(--lab-danger);
}

.breaker-svg.is-neutral .dial__needle {
  fill: var(--lab-ink-muted);
}

.breaker-svg .dial__hub {
  fill: var(--lab-elev);
  stroke: var(--lab-line-strong);
  stroke-width: 1.5;
}

.breaker-svg .dial__hub-core {
  fill: var(--lab-ink-muted);
}

.breaker-svg .knife-base__plate {
  fill: var(--lab-bar);
  stroke: var(--lab-line);
  stroke-width: 1.5;
}

.breaker-svg .knife-travel {
  fill: none;
  stroke: var(--lab-line-strong);
  stroke-width: 1.2;
  stroke-dasharray: 3 4;
}

.breaker-svg .terminal {
  fill: var(--lab-elev);
  stroke: var(--lab-line-strong);
  stroke-width: 1.5;
}

.breaker-svg .terminal__pivot,
.breaker-svg .terminal__core {
  fill: var(--lab-bar);
  stroke: var(--lab-brass);
  stroke-width: 1.5;
}

.breaker-svg .knife__bar {
  stroke: var(--lab-pine);
  stroke-width: 9;
  stroke-linecap: round;
  transition: stroke var(--transition-fast, 140ms ease);
}

.breaker-svg .knife__handle {
  fill: var(--lab-elev);
  stroke: var(--lab-pine);
  stroke-width: 2;
  transition: stroke var(--transition-fast, 140ms ease);
}

.breaker-svg .knife__grip {
  stroke: var(--lab-line-strong);
  stroke-width: 1.2;
  stroke-linecap: round;
}

.breaker-svg .trip-led {
  fill: var(--lab-line-strong);
  transition: fill var(--transition-fast, 140ms ease);
}

.breaker-svg.is-open .knife__bar {
  stroke: var(--lab-danger);
}

.breaker-svg.is-open .knife__handle {
  stroke: var(--lab-danger);
}

.breaker-svg.is-open .trip-led {
  fill: var(--lab-danger);
}

/* 右侧读数 */
.readout {
  display: grid;
  gap: 0.55rem;
  align-content: center;
  min-width: 0;
}

.readout__kicker {
  color: var(--lab-ink-muted);
  font-family: var(--font-mono);
  font-size: 9.5px;
  letter-spacing: 0.1em;
}

.readout__state {
  color: var(--lab-pine);
  font-family: var(--font-mono);
  font-size: clamp(1.35rem, 1rem + 2vw, 1.85rem);
  font-weight: 700;
  letter-spacing: 0.02em;
  line-height: 1.15;
  overflow-wrap: anywhere;
}

.readout--open .readout__state {
  color: var(--lab-danger);
}

.readout--interrupted .readout__state {
  color: var(--lab-amber);
}

.readout__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.readout__timer {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-top: 0.1rem;
}

.readout__elapsed {
  color: var(--lab-ink);
  font-size: 1.35rem;
  font-weight: 600;
}

.readout__limit {
  color: var(--lab-ink-muted);
  font-size: 10.5px;
}

.meter {
  height: 6px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(243, 239, 232, 0.1);
}

.meter__fill {
  display: block;
  width: 0;
  height: 100%;
  border-radius: inherit;
  background: var(--lab-pine);
  transition:
    width 100ms linear,
    background var(--transition-fast, 140ms ease);
}

.meter__fill--amber {
  background: var(--lab-amber);
}

.meter__fill--danger {
  background: var(--lab-danger);
}

.meter__fill--neutral {
  background: var(--lab-ink-muted);
}

.readout__note {
  color: var(--lab-ink-soft);
  font-size: 11px;
  line-height: 1.6;
}

/* ============================================================
 * 结果区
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
  border-color: var(--lab-amber-line);
  border-left-color: var(--lab-amber);
  background: var(--lab-amber-bg);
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
  color: var(--lab-amber);
}

.result__code {
  margin-left: auto;
  color: inherit;
  font-size: 10.5px;
  opacity: 0.82;
}

.result__body {
  color: var(--lab-ink-soft);
  font-size: 12px;
  line-height: 1.68;
}

.result__summary {
  color: var(--lab-ink-soft);
  font-size: 11px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.result__summary code {
  color: var(--lab-pine);
  font-weight: 600;
}

.result__foot {
  color: var(--lab-ink-muted);
  font-size: 10px;
  line-height: 1.55;
}

.local-table-wrap {
  min-width: 0;
  overflow-x: auto;
  border: 1px solid var(--lab-line);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.16);
}

.local-table {
  width: 100%;
  border-collapse: collapse;
  color: var(--lab-ink-soft);
  font-family: var(--font-mono);
  font-size: 10.5px;
  line-height: 1.5;
}

.local-table th,
.local-table td {
  padding: 5px 8px;
  text-align: left;
  white-space: nowrap;
}

.local-table thead th {
  border-bottom: 1px solid var(--lab-line);
  color: var(--lab-ink-muted);
  font-size: 9.5px;
  font-weight: 500;
  letter-spacing: 0.04em;
}

.local-table tbody th {
  color: var(--lab-ink-muted);
  font-weight: 500;
}

.local-table tbody tr + tr th,
.local-table tbody tr + tr td {
  border-top: 1px solid rgba(243, 239, 232, 0.06);
}

.local-table tr.is-first th,
.local-table tr.is-first td {
  color: var(--lab-pine);
  font-weight: 700;
}

.lab-caption {
  color: var(--lab-ink-muted);
  font-size: 10px;
  line-height: 1.6;
}

/* ============================================================
 * 响应式：375px 不产生页面级横向溢出
 * ============================================================ */
@media (max-width: 760px) {
  .breaker__layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.75rem;
    padding: 0.9rem;
  }

  .breaker__device {
    max-width: 300px;
  }
}

@media (max-width: 640px) {
  .scrub {
    grid-template-columns: minmax(0, 1fr);
  }

  .scrub__gate {
    flex-direction: row;
    gap: 0.5rem;
    padding: 0.4rem;
    border-top: 1px dashed var(--lab-line);
    border-right: 0;
    border-bottom: 1px dashed var(--lab-line);
    border-left: 0;
  }

  .scrub__arrow {
    transform: rotate(90deg);
  }

  .raw-row {
    grid-template-columns: 62px minmax(0, 1fr);
  }
}

@media (max-width: 560px) {
  .plane__json {
    font-size: 10px;
  }

  .controls {
    align-items: stretch;
  }

  .lab-switch {
    width: 100%;
  }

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

  .meter__fill {
    transition: none;
  }
}
</style>
