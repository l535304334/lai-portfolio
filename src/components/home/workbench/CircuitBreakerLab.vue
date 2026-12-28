<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowRight, Play, RotateCcw, ShieldCheck, Unplug } from 'lucide-vue-next'
import { playSound } from '@/composables/useSound'
import type { LabStatus } from '@/types/demo'

/* ============================================================
 * Lab 03 · AI 3s 断路器
 * 纯前端仿真：3.0s 超时后刀闸断开并切本地确定性比较；不产生任何线上指标。
 * ============================================================ */

type BreakerPhase = 'idle' | 'running' | 'tripped' | 'committed'
type BreakerAiState = 'idle' | 'model' | 'fallback'
type DialTone = 'pine' | 'amber' | 'danger'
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

/** 与既有演练保持同一组脱敏样本：只含 idx / price / duration / seats。 */
const SANITIZED_STOPS: readonly SanitizedStop[] = [
  { idx: 1, price: 38, duration: 95, seats: 4 },
  { idx: 2, price: 42, duration: 80, seats: 2 },
  { idx: 3, price: 36, duration: 110, seats: 6 },
]

/** 本地确定性比较口径（演示口径）：price 升序 → duration 升序 → seats 降序。 */
const LOCAL_RANKED_STOPS: readonly SanitizedStop[] = [...SANITIZED_STOPS].sort(
  (a, b) => a.price - b.price || a.duration - b.duration || b.seats - a.seats,
)

/** 逐行 JSON 仍可被 JSON.parse 读取，保留门禁对 [data-ai-input] 的断言。 */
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

/* 原生 SVG 物理断路器几何：上为倒计表盘，下为刀闸（紧凑版 340 × 208）。 */
const DIAL_CX = 170
const DIAL_CY = 68
const DIAL_START = 150
const DIAL_SWEEP = 240
const DIAL_TRACK_RADIUS = 40
const DIAL_TICK_COUNT = 8

const BLADE_PIVOT = { x: 92, y: 174 } as const
const BLADE_LENGTH = 140
const BLADE_OPEN_DEG = -28
const bladeOpenTip = polar(
  BLADE_PIVOT.x,
  BLADE_PIVOT.y,
  BLADE_LENGTH,
  BLADE_OPEN_DEG,
)
const bladeTravelPath = `M ${BLADE_PIVOT.x + BLADE_LENGTH} ${BLADE_PIVOT.y} A ${BLADE_LENGTH} ${BLADE_LENGTH} 0 0 0 ${bladeOpenTip.x} ${bladeOpenTip.y}`

const SCREW_POINTS = [
  { id: 'tl', x: 22, y: 20 },
  { id: 'tr', x: 318, y: 20 },
  { id: 'bl', x: 22, y: 190 },
  { id: 'br', x: 318, y: 190 },
] as const

function dialLabel(text: string, angleDeg: number): DialLabel {
  const point = polar(DIAL_CX, DIAL_CY, 59, angleDeg)
  return { text, x: point.x, y: point.y }
}

const dialTicks: readonly TickMark[] = Array.from(
  { length: DIAL_TICK_COUNT + 1 },
  (_, index) => {
    const angle = DIAL_START + (DIAL_SWEEP / DIAL_TICK_COUNT) * index
    const major = index % 2 === 0
    const outer = polar(DIAL_CX, DIAL_CY, 49, angle)
    const inner = polar(DIAL_CX, DIAL_CY, major ? 43 : 46, angle)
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
    typeof window.matchMedia === 'function' &&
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
const elapsedPercent = computed<number>(() =>
  Math.min(100, Math.max(0, (elapsedMs.value / TIMEOUT_MS) * 100)),
)

const dialProgress = computed<number>(() => {
  if (phase.value === 'tripped') return 1
  return Math.min(1, Math.max(0, elapsedMs.value / TIMEOUT_MS))
})

const dialTone = computed<DialTone>(() => {
  if (phase.value === 'tripped') return 'danger'
  if (phase.value === 'running') return injectFault.value ? 'amber' : 'pine'
  return 'pine'
})

const needleAngle = computed<number>(() => DIAL_START + DIAL_SWEEP * dialProgress.value)
const needlePoints = computed<string>(() => {
  const tip = polar(DIAL_CX, DIAL_CY, 31, needleAngle.value)
  const baseA = polar(DIAL_CX, DIAL_CY, 5, needleAngle.value + 90)
  const baseB = polar(DIAL_CX, DIAL_CY, 5, needleAngle.value - 90)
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

const sourceChip = computed<{ label: string; tone: ChipTone }>(() => {
  if (phase.value === 'tripped') return { label: 'FALLBACK', tone: 'danger' }
  if (phase.value === 'committed') return { label: 'MODEL', tone: 'pine' }
  if (phase.value === 'running') {
    return injectFault.value
      ? { label: 'WAITING · 已拔线', tone: 'amber' }
      : { label: 'WAITING · 模型在线', tone: 'pine' }
  }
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
      return '待机 · CLOSED · 合闸待命'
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
      return '超时阈值 3.0s，无重试；跳闸后切本地确定性比较，最多 3 轮 CHECK / COMPARE。'
  }
})

const resultKind = computed<'fallback' | 'model' | undefined>(() => {
  if (phase.value === 'tripped') return 'fallback'
  if (phase.value === 'committed') return 'model'
  return undefined
})

const runDisabled = computed<boolean>(
  () => phase.value === 'running' || phase.value === 'tripped',
)
const resetDisabled = computed<boolean>(
  () => phase.value === 'idle' && elapsedMs.value === 0,
)
const switchDisabled = computed<boolean>(
  () => phase.value === 'running' || phase.value === 'tripped',
)

const runLabel = computed<string>(() => {
  if (phase.value === 'running') return '等待模型响应中'
  if (phase.value === 'tripped') return '已跳闸，需先复位'
  return injectFault.value ? '发起推荐（模型已拔掉，3 秒后跳闸）' : '发起推荐（模型在线）'
})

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

/** 刀闸真实转动：0 = 水平闭合，1 = 抬起 28° 断开；reduced-motion 直接落终态。 */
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

function startRun(): void {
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

function runRecommendation(): void {
  if (runDisabled.value) return
  startRun()
}

function resetLab(): void {
  clearTimers()
  elapsedMs.value = 0
  setBlade(false, true)
  injectFault.value = false
  setPhase('idle')
  playSound('switch')
  announcement.value = '已重置，断路器回到 CLOSED 待机。'
}

/** 首页触发键 / ?demo= 点火：拔掉模型并立即发起推荐；reduced-motion 直接落终态。 */
function trigger(): void {
  injectFault.value = true
  startRun()
}

onMounted(() => {
  emit('status', 'idle')
  emit('ai-state', 'idle')
})

onBeforeUnmount(() => {
  clearTimers()
})

defineExpose({ trigger })
</script>

<template>
  <div class="breaker-lab" data-lab="fallback" :data-ai-state="aiState" :data-ai-phase="phase">
    <p class="sr-only" role="status" aria-live="polite">{{ announcement }}</p>

    <div class="ai-controls">
      <button
        type="button"
        role="switch"
        class="ai-switch"
        :class="{ 'is-on': injectFault }"
        :aria-checked="injectFault"
        :disabled="switchDisabled"
        data-fault-toggle
        aria-label="拔掉外部模型（3 秒超时无重试）"
        @click="toggleFault"
      >
        <span class="ai-switch__track" aria-hidden="true">
          <span class="ai-switch__thumb" />
        </span>
        <span class="ai-switch__label">
          <Unplug :size="11" aria-hidden="true" />
          拔掉模型
        </span>
      </button>

      <div class="ai-actions">
        <button
          type="button"
          class="lab-btn lab-btn--primary"
          data-ai-run
          data-lab-trigger="fallback"
          :disabled="runDisabled"
          :aria-label="runLabel"
          @click="runRecommendation"
        >
          <Play :size="12" aria-hidden="true" />
          发起推荐
        </button>
        <button
          type="button"
          class="lab-btn lab-btn--ghost"
          data-ai-replay
          :disabled="resetDisabled"
          aria-label="复位断路器演练"
          @click="resetLab"
        >
          <RotateCcw :size="12" aria-hidden="true" />
          复位
        </button>
      </div>
    </div>

    <div class="ai-grid">
      <section class="ai-cut" aria-label="脱敏切面">
        <div class="ai-subhead">
          <span class="ai-subhead__title">脱敏切面</span>
          <span class="ai-subhead__meta mono">3 字段已遮挡</span>
        </div>

        <ul class="ai-raw" aria-hidden="true">
          <li v-for="field in HIDDEN_FIELDS" :key="field.label" class="ai-raw__row">
            <span class="ai-raw__label">{{ field.label }}</span>
            <span class="ai-raw__value">{{ field.value }}</span>
          </li>
        </ul>

        <div class="ai-gate" aria-hidden="true">
          <span>服务端白名单切面</span>
          <ArrowRight :size="10" />
        </div>

        <pre class="ai-input" data-ai-input aria-label="传给模型的 4 字段 JSON">{{ aiInputJson }}</pre>
      </section>

      <section class="ai-breaker" aria-label="断路器">
        <div class="ai-subhead">
          <span class="ai-subhead__title">断路器</span>
          <span class="ai-chip mono" :class="`tone-${sourceChip.tone}`">{{ sourceChip.label }}</span>
        </div>

        <svg class="breaker-svg" viewBox="0 0 340 208" role="img" :aria-label="`断路器：${breakerLabel}，3 秒倒计时 ${elapsedText}`">
          <defs>
            <linearGradient id="breaker-plate" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#201d19" />
              <stop offset="1" stop-color="#15130f" />
            </linearGradient>
          </defs>

          <rect x="8" y="6" width="324" height="196" rx="10" class="breaker-plate" />
          <circle v-for="screw in SCREW_POINTS" :key="screw.id" :cx="screw.x" :cy="screw.y" r="2.4" class="breaker-screw" />

          <path :d="dialTrackPath" class="breaker-dial-track" />
          <path
            :d="dialProgressPath"
            :class="['breaker-dial-progress', `tone-${dialTone}`]"
          />
          <line
            v-for="tick in dialTicks"
            :key="tick.id"
            :x1="tick.x1"
            :y1="tick.y1"
            :x2="tick.x2"
            :y2="tick.y2"
            :class="['breaker-tick', { 'is-major': tick.major }]"
          />
          <text
            v-for="label in dialLabels"
            :key="label.text"
            :x="label.x"
            :y="label.y"
            class="breaker-dial-label"
            text-anchor="middle"
            dominant-baseline="middle"
          >
            {{ label.text }}
          </text>
          <polygon :points="needlePoints" :class="['breaker-needle', `tone-${dialTone}`]" />
          <circle :cx="DIAL_CX" :cy="DIAL_CY" r="5" class="breaker-needle-hub" />

          <rect x="40" y="128" width="260" height="66" rx="7" class="breaker-base" />
          <path :d="bladeTravelPath" class="breaker-travel" />

          <rect x="226" y="164" width="18" height="20" rx="3" class="breaker-terminal" />
          <circle cx="232" cy="174" r="3" class="breaker-contact" />

          <g :transform="`rotate(${bladeAngle} 92 174)`" class="breaker-blade-group">
            <line x1="92" y1="174" x2="232" y2="174" class="breaker-blade" />
            <circle cx="232" cy="174" r="3.6" class="breaker-tip" />
            <circle cx="92" cy="174" r="6.5" class="breaker-hinge" />
          </g>

          <text x="170" y="190" text-anchor="middle" :class="['breaker-state', { 'is-open': phase === 'tripped' }]">
            {{ breakerLabel }}
          </text>
        </svg>

        <div class="ai-readout">
          <span class="ai-readout__elapsed mono" data-ai-elapsed>{{ elapsedText }} / 3.0s</span>
          <span
            class="ai-meter"
            role="progressbar"
            :aria-valuenow="Math.round(elapsedPercent)"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label="3 秒熔断倒计时进度"
          >
            <span
              class="ai-meter__fill"
              :class="`tone-${dialTone}`"
              :style="{ width: `${elapsedPercent}%` }"
            />
          </span>
        </div>

        <p class="ai-status mono" :class="`tone-${sourceChip.tone}`" data-ai-status role="status" aria-live="polite" aria-atomic="true">
          {{ statusText }}
        </p>
        <p class="ai-note">{{ stateNote }}</p>
      </section>
    </div>

    <div
      class="ai-fallback"
      :class="{ 'is-fallback': phase === 'tripped', 'is-model': phase === 'committed' }"
      :data-ai-result="resultKind"
    >
      <span class="ai-fallback__label">
        <ShieldCheck :size="11" aria-hidden="true" />
        本地兜底序
      </span>
      <span v-if="resultKind" class="ai-fallback__tag mono" aria-hidden="true">
        {{ resultKind === 'fallback' ? 'FALLBACK · 3.0s' : `MODEL · ${elapsedText}` }}
      </span>
      <ol class="ai-fallback__rows" aria-label="本地确定性比较：price 升序、duration 升序、seats 降序">
        <li v-for="(stop, index) in LOCAL_RANKED_STOPS" :key="stop.idx" class="ai-fallback__item mono">
          <span class="ai-fallback__rank">{{ index + 1 }}</span>
          <span>G{{ stop.idx }}</span>
          <span>¥{{ stop.price }}</span>
          <span>{{ stop.duration }}分</span>
          <span>{{ stop.seats }}座</span>
        </li>
      </ol>
    </div>
  </div>
</template>

<style scoped>
.breaker-lab {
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

.ai-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 8px;
}

.ai-switch {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--lab-muted);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 550;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}

.ai-switch:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.ai-switch__track {
  position: relative;
  display: inline-block;
  flex: none;
  width: 28px;
  height: 15px;
  border: 1px solid var(--lab-line-strong);
  border-radius: 999px;
  background: rgba(243, 239, 232, 0.06);
  transition:
    background var(--transition-fast),
    border-color var(--transition-fast);
}

.ai-switch__thumb {
  position: absolute;
  top: 1px;
  left: 1px;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: var(--lab-muted);
  transition:
    transform var(--transition-fast),
    background var(--transition-fast);
}

.ai-switch.is-on {
  color: var(--lab-amber);
}

.ai-switch.is-on .ai-switch__track {
  border-color: var(--lab-amber);
  background: rgba(224, 177, 92, 0.24);
}

.ai-switch.is-on .ai-switch__thumb {
  transform: translateX(13px);
  background: var(--lab-amber);
}

.ai-switch__label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.ai-switch:focus-visible {
  outline: 2px solid var(--lab-amber);
  outline-offset: 2px;
  border-radius: 4px;
}

.ai-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.ai-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.16fr) minmax(0, 1fr);
  gap: 10px;
  min-width: 0;
}

.ai-cut {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.ai-breaker {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  padding-left: 10px;
  border-left: 1px solid var(--lab-line);
}

.ai-subhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-height: 16px;
}

.ai-subhead__title {
  font-family: var(--font-mono);
  font-size: 0.625rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--lab-muted);
  white-space: nowrap;
}

.ai-subhead__meta {
  font-size: 0.5625rem;
  color: var(--lab-dim);
  white-space: nowrap;
}

.ai-chip {
  display: inline-flex;
  align-items: center;
  padding: 1px 5px;
  border: 1px solid var(--lab-line-strong);
  border-radius: 3px;
  font-size: 0.5625rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  line-height: 1.4;
  white-space: nowrap;
  color: var(--lab-muted);
}

.ai-chip.tone-pine {
  border-color: rgba(124, 195, 164, 0.5);
  color: var(--lab-pine);
}

.ai-chip.tone-amber {
  border-color: rgba(224, 177, 92, 0.55);
  color: var(--lab-amber);
}

.ai-chip.tone-danger {
  border-color: rgba(233, 160, 139, 0.6);
  color: var(--lab-danger);
}

.ai-raw {
  display: flex;
  flex-direction: column;
  gap: 1px;
  margin: 0;
  padding: 4px 7px;
  list-style: none;
  border: 1px dashed var(--lab-line);
  border-radius: 5px;
  background: rgba(243, 239, 232, 0.02);
}

.ai-raw__row {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  font-size: 0.59375rem;
  line-height: 1.55;
}

.ai-raw__label {
  flex: none;
  color: var(--lab-dim);
}

.ai-raw__value {
  min-width: 0;
  color: var(--lab-muted);
  text-decoration: line-through;
  text-decoration-color: rgba(243, 239, 232, 0.34);
  overflow-wrap: anywhere;
}

.ai-gate {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  line-height: 1.4;
  letter-spacing: 0.04em;
  color: var(--lab-amber);
}

.ai-input {
  margin: 0;
  padding: 5px 6px;
  border: 1px solid var(--lab-line);
  border-left: 2px solid var(--lab-pine);
  border-radius: 5px;
  background: var(--lab-inset);
  font-family: var(--font-mono);
  font-size: 0.5rem;
  line-height: 1.5;
  color: var(--lab-ink);
  overflow-x: hidden;
  white-space: pre;
}

.breaker-svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

.breaker-plate {
  fill: url(#breaker-plate);
  stroke: var(--lab-line-strong);
  stroke-width: 1;
}

.breaker-screw {
  fill: rgba(243, 239, 232, 0.18);
}

.breaker-dial-track {
  fill: none;
  stroke: rgba(243, 239, 232, 0.16);
  stroke-width: 3;
  stroke-linecap: round;
}

.breaker-dial-progress {
  fill: none;
  stroke-width: 3;
  stroke-linecap: round;
  transition: stroke var(--transition-fast);
}

.breaker-dial-progress.tone-pine {
  stroke: var(--lab-pine);
}

.breaker-dial-progress.tone-amber {
  stroke: var(--lab-amber);
}

.breaker-dial-progress.tone-danger {
  stroke: var(--lab-danger);
}

.breaker-tick {
  stroke: rgba(243, 239, 232, 0.28);
  stroke-width: 1;
}

.breaker-tick.is-major {
  stroke: rgba(243, 239, 232, 0.52);
  stroke-width: 1.4;
}

.breaker-dial-label {
  fill: var(--lab-muted);
  font-family: var(--font-mono);
  font-size: 13px;
}

.breaker-needle.tone-pine {
  fill: var(--lab-pine);
}

.breaker-needle.tone-amber {
  fill: var(--lab-amber);
}

.breaker-needle.tone-danger {
  fill: var(--lab-danger);
}

.breaker-needle-hub {
  fill: #2b2723;
  stroke: rgba(243, 239, 232, 0.4);
  stroke-width: 1;
}

.breaker-base {
  fill: rgba(0, 0, 0, 0.3);
  stroke: rgba(243, 239, 232, 0.12);
  stroke-width: 1;
}

.breaker-travel {
  fill: none;
  stroke: rgba(243, 239, 232, 0.2);
  stroke-width: 1;
  stroke-dasharray: 3 3;
}

.breaker-terminal {
  fill: rgba(243, 239, 232, 0.1);
  stroke: var(--lab-line-strong);
  stroke-width: 1;
}

.breaker-contact {
  fill: var(--lab-pine);
}

.breaker-blade {
  stroke: var(--lab-ink);
  stroke-width: 3.6;
  stroke-linecap: round;
}

.breaker-tip {
  fill: var(--lab-amber);
}

.breaker-hinge {
  fill: #2b2723;
  stroke: var(--lab-ink);
  stroke-width: 1.6;
}

.breaker-state {
  fill: var(--lab-dim);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
}

.breaker-state.is-open {
  fill: var(--lab-danger);
}

.ai-readout {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.ai-readout__elapsed {
  flex: none;
  font-size: 0.625rem;
  font-weight: 600;
  line-height: 1.4;
  color: var(--lab-ink);
  white-space: nowrap;
}

.ai-meter {
  position: relative;
  flex: 1;
  min-width: 0;
  height: 4px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(243, 239, 232, 0.12);
}

.ai-meter__fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--lab-pine);
  transition: width 120ms linear;
}

.ai-meter__fill.tone-amber {
  background: var(--lab-amber);
}

.ai-meter__fill.tone-danger {
  background: var(--lab-danger);
}

.ai-status {
  margin: 0;
  font-size: 0.625rem;
  font-weight: 600;
  line-height: 1.45;
  color: var(--lab-muted);
  overflow-wrap: anywhere;
}

.ai-status.tone-pine {
  color: var(--lab-pine);
}

.ai-status.tone-amber {
  color: var(--lab-amber);
}

.ai-status.tone-danger {
  color: var(--lab-danger);
}

.ai-note {
  margin: 0;
  font-size: 0.625rem;
  line-height: 1.5;
  color: var(--lab-dim);
  overflow-wrap: anywhere;
}

.ai-fallback {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  min-width: 0;
  padding: 5px 8px;
  border: 1px solid var(--lab-line);
  border-radius: 5px;
  background: var(--lab-inset);
}

.ai-fallback.is-fallback {
  border-color: rgba(233, 160, 139, 0.45);
}

.ai-fallback.is-model {
  border-color: rgba(124, 195, 164, 0.45);
}

.ai-fallback__label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
  font-size: 0.59375rem;
  font-weight: 600;
  line-height: 1.4;
  color: var(--lab-muted);
  white-space: nowrap;
}

.ai-fallback.is-fallback .ai-fallback__label {
  color: var(--lab-danger);
}

.ai-fallback.is-model .ai-fallback__label {
  color: var(--lab-pine);
}

.ai-fallback__tag {
  flex: none;
  font-size: 0.5625rem;
  line-height: 1.4;
  letter-spacing: 0.04em;
  color: var(--lab-muted);
  white-space: nowrap;
}

.ai-fallback.is-fallback .ai-fallback__tag {
  color: var(--lab-danger);
}

.ai-fallback.is-model .ai-fallback__tag {
  color: var(--lab-pine);
}

.ai-fallback__rows {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 3px 8px;
  margin: 0;
  padding: 0;
  list-style: none;
  min-width: 0;
}

.ai-fallback__item {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  font-size: 0.5625rem;
  line-height: 1.4;
  color: var(--lab-muted);
  white-space: nowrap;
}

.ai-fallback__rank {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: rgba(243, 239, 232, 0.1);
  font-size: 0.5rem;
  font-weight: 600;
  color: var(--lab-ink);
}

.ai-fallback.is-fallback .ai-fallback__rank {
  background: rgba(233, 160, 139, 0.24);
  color: var(--lab-danger);
}

@media (max-width: 640px) {
  .ai-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }

  .ai-breaker {
    padding-left: 0;
    padding-top: 8px;
    border-left: 0;
    border-top: 1px solid var(--lab-line);
  }

  .breaker-svg {
    max-width: 320px;
    margin: 0 auto;
  }

  .ai-input {
    font-size: 0.5625rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ai-switch__track,
  .ai-switch__thumb,
  .lab-btn,
  .breaker-dial-progress,
  .ai-meter__fill {
    transition: none;
  }
}
</style>
