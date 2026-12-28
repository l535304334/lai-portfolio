<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Activity, RefreshCw } from 'lucide-vue-next'
import { useSound } from '@/composables/useSound'
import type { LabStatus } from '@/types/demo'

type AlphaKey = '0.25' | '1.0' | '2.0'
type UcbMode = AlphaKey | 'mixed'
type UcbKey = 'alpha-0.25' | 'alpha-1' | 'alpha-2' | 'mixed'
type ScaleKey = 'default' | 'tuned' | 'mixed'

interface AlphaMeta {
  id: UcbKey
  label: string
  short: string
}

interface ScaleTick {
  key: ScaleKey
  value: number
  label: string
  caption: string
  alpha: AlphaKey
  mixed: boolean
}

const emit = defineEmits<{
  status: [value: LabStatus]
}>()

const { playSound } = useSound()

/** 72 万次离线仿真记录里的真实读数（百分点 pp）；α = 0.25 未单独报告，不编造数值。 */
const SIM_RECORD = {
  defaultGain: 7.1,
  tunedGain: 8.9,
  mixedBoost: 1.1,
  randomBaseline: 10.1,
  weakestFirstBaseline: 10.7,
} as const

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function fmtPct(value: number): string {
  return `${value.toFixed(1)}%`
}

function fmtPp(value: number): string {
  return `${value.toFixed(1)} pp`
}

/** 混合反馈的读数 = 调优后的 8.9 pp 再叠加 +1.1 pp（由记录计算，不写死 10.0）。 */
const MIXED_GAIN = round1(SIM_RECORD.tunedGain + SIM_RECORD.mixedBoost)

const ALPHA_KEYS: AlphaKey[] = ['0.25', '1.0', '2.0']

const ALPHA_META: Record<AlphaKey, AlphaMeta> = {
  '0.25': { id: 'alpha-0.25', label: 'α = 0.25（贪婪）', short: 'α=0.25' },
  '1.0': { id: 'alpha-1', label: 'α = 1.0（默认）', short: 'α=1.0' },
  '2.0': { id: 'alpha-2', label: 'α = 2.0（均衡）', short: 'α=2.0' },
}

/** 调优标尺三刻度：7.1%（默认）→ 8.9%（调优）→ 10.0%（混合反馈）。 */
const SCALE_TICKS: ScaleTick[] = [
  {
    key: 'default',
    value: SIM_RECORD.defaultGain,
    label: fmtPct(SIM_RECORD.defaultGain),
    caption: 'α 1.0 默认',
    alpha: '1.0',
    mixed: false,
  },
  {
    key: 'tuned',
    value: SIM_RECORD.tunedGain,
    label: fmtPct(SIM_RECORD.tunedGain),
    caption: 'α 2.0 / λ 0.1',
    alpha: '2.0',
    mixed: false,
  },
  {
    key: 'mixed',
    value: MIXED_GAIN,
    label: fmtPct(MIXED_GAIN),
    caption: `混合反馈 +${SIM_RECORD.mixedBoost.toFixed(1)} pp`,
    alpha: '2.0',
    mixed: true,
  },
]

const CHAPTERS = ['DS01', 'DS02', 'DS03', 'DS04', 'DS05', 'DS06', 'DS07', 'DS08'] as const

/**
 * 章节选择强度（0–100，纯视觉示意，不对外标注数值）：
 * α 越高、混合反馈开启后，薄弱章节获得更多尝试。
 * 这些高度不是逐章实测导出值；真实结论只来自页面上标注的离线仿真记录。
 */
const BAR_HEIGHTS: Record<UcbMode, number[]> = {
  '0.25': [94, 12, 98, 10, 88, 8, 90, 6],
  '1.0': [86, 30, 92, 24, 78, 18, 84, 16],
  '2.0': [72, 58, 78, 52, 68, 46, 74, 44],
  mixed: [62, 70, 64, 74, 60, 78, 58, 80],
}

const alpha = ref<AlphaKey>('1.0')
const mixed = ref(false)
const replayKey = ref(0)
const replayNotice = ref('')

let statusTimer: number | null = null

const activeMode = computed<UcbMode>(() => (mixed.value ? 'mixed' : alpha.value))
const activeKey = computed<UcbKey>(() => (mixed.value ? 'mixed' : ALPHA_META[alpha.value].id))
const paramLabel = computed(() => (mixed.value ? 'α = 2.0 + 混合反馈' : ALPHA_META[alpha.value].short))

/** 当前参数对应的真实读数；α = 0.25 未单独报告 → null。 */
const currentGain = computed<number | null>(() => {
  if (mixed.value) return MIXED_GAIN
  if (alpha.value === '1.0') return SIM_RECORD.defaultGain
  if (alpha.value === '2.0') return SIM_RECORD.tunedGain
  return null
})

const currentGainLabel = computed(() => (currentGain.value === null ? '未报告' : fmtPct(currentGain.value)))

const activeTickKey = computed<ScaleKey | null>(() => {
  if (mixed.value) return 'mixed'
  if (alpha.value === '1.0') return 'default'
  if (alpha.value === '2.0') return 'tuned'
  return null
})

/** 探索红利在堆叠柱中的示意占比：随 α 升高而增大；混合反馈取示意图中的最高一档。 */
const exploreShare = computed(() => {
  if (mixed.value) return 0.6
  const value = Number(alpha.value)
  return value / (value + 2)
})

const bars = computed(() => {
  const heights = BAR_HEIGHTS[activeMode.value]
  const share = exploreShare.value
  return CHAPTERS.map((chapter, index) => ({
    key: chapter,
    chapter,
    height: heights[index] ?? 0,
    explore: share * 100,
    mu: (1 - share) * 100,
  }))
})

const ucbCurrent = computed(() => {
  const random = fmtPp(SIM_RECORD.randomBaseline)
  const weakest = fmtPp(SIM_RECORD.weakestFirstBaseline)
  if (mixed.value) {
    return `当前对照 · 专项 + 错题混合反馈：在调优后的 ${fmtPct(SIM_RECORD.tunedGain)}（${fmtPp(SIM_RECORD.tunedGain)}）上再提升约 ${SIM_RECORD.mixedBoost.toFixed(1)} 个百分点（+${SIM_RECORD.mixedBoost.toFixed(1)} pp），约 ${fmtPct(MIXED_GAIN)}；混合反馈来自 α = 2.0 调优配置，切换 α 会自动关闭混合反馈。`
  }
  switch (alpha.value) {
    case '0.25':
      return '当前对照 · α = 0.25（贪婪）未单独报告：72 万次离线仿真记录没有该取值的独立增益，只作低探索机制对照——探索更少、推荐更集中，不编造数值。'
    case '2.0':
      return `当前对照 · 调高探索 α = 2.0（或调低 λ = 0.1）：覆盖趋于均衡，均衡正确率提升回升到约 ${fmtPct(SIM_RECORD.tunedGain)}（约 +${fmtPp(SIM_RECORD.tunedGain)}）；仍低于 Random 基准 ${random} 与 Weakest-first 基准 ${weakest}。`
    default:
      return `72 万次离线仿真里均衡正确率提升约 ${fmtPct(SIM_RECORD.defaultGain)}（约 +${fmtPp(SIM_RECORD.defaultGain)}），低于 Random 基准 ${random} 与 Weakest-first 基准 ${weakest}——推荐偏向即时收益高的章节，薄弱章节长期得不到练习，形成覆盖收缩；α 调到 2.0 回升到 ${fmtPct(SIM_RECORD.tunedGain)}，再叠加混合反馈 +${SIM_RECORD.mixedBoost.toFixed(1)} pp 到 ${fmtPct(MIXED_GAIN)}。`
  }
})

const chartLabel = computed(
  () => `8 根 μ + α·σ 双层堆叠机制示意柱，当前参数 ${paramLabel.value}；柱高为示意，不对应逐章实测值。`,
)

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function clearStatusTimer(): void {
  if (statusTimer !== null) {
    window.clearTimeout(statusTimer)
    statusTimer = null
  }
}

function pulseRunning(duration: number): void {
  clearStatusTimer()
  emit('status', 'running')
  if (prefersReducedMotion()) {
    emit('status', 'idle')
    return
  }
  statusTimer = window.setTimeout(() => {
    statusTimer = null
    emit('status', 'idle')
  }, duration)
}

function applyConfig(nextAlpha: AlphaKey, nextMixed: boolean, sound: 'switch' | 'relay' = 'switch'): void {
  alpha.value = nextMixed ? '2.0' : nextAlpha
  mixed.value = nextMixed
  replayNotice.value = ''
  playSound(sound)
  pulseRunning(460)
}

function setAlpha(next: AlphaKey): void {
  if (alpha.value === next && !mixed.value) return
  applyConfig(next, false)
}

function toggleMixed(): void {
  applyConfig('2.0', !mixed.value)
}

function replaySample(): void {
  replayKey.value += 1
  replayNotice.value = `已重放第 ${replayKey.value} 次采样：8 根机制示意柱已重绘，结论数值保持不变。`
  playSound('relay')
  pulseRunning(620)
}

/** 调优标尺：一键切三态；点在当前态上则重放采样。 */
function applyScale(tick: ScaleTick): void {
  if (activeTickKey.value === tick.key) {
    replaySample()
    return
  }
  applyConfig(tick.alpha, tick.mixed)
}

/** 首页触发键 / ?demo= 点火：抓默认 α=1.0 的覆盖收缩，重绘示意柱。 */
function trigger(): void {
  alpha.value = '1.0'
  mixed.value = false
  replayNotice.value = ''
  replaySample()
}

onMounted(() => {
  emit('status', 'idle')
})

onBeforeUnmount(() => {
  clearStatusTimer()
})

defineExpose({ trigger })
</script>

<template>
  <div class="ucb-lab" data-lab="linucb">
    <div class="ucb-controls">
      <div class="ucb-alpha" role="group" aria-label="探索系数 α">
        <button
          v-for="key in ALPHA_KEYS"
          :key="key"
          type="button"
          class="ucb-alpha__btn"
          :class="{ 'is-active': !mixed && alpha === key }"
          :data-alpha="key"
          :aria-pressed="!mixed && alpha === key"
          :aria-label="`探索系数 ${ALPHA_META[key].label}`"
          @click="setAlpha(key)"
        >
          {{ ALPHA_META[key].short }}
        </button>
      </div>

      <div class="ucb-controls__side">
        <button
          type="button"
          role="switch"
          class="ucb-switch"
          :aria-checked="mixed"
          data-mixed-feedback
          aria-label="叠加专项 + 错题混合反馈"
          @click="toggleMixed"
        >
          <span class="ucb-switch__track" aria-hidden="true">
            <span class="ucb-switch__thumb" />
          </span>
          <span class="ucb-switch__label">混合反馈</span>
        </button>

        <button
          type="button"
          class="lab-btn lab-btn--ghost"
          data-ucb-replay
          data-lab-trigger="linucb"
          :aria-label="`重放采样（已重放 ${replayKey} 次）`"
          @click="replaySample"
        >
          <RefreshCw :size="12" aria-hidden="true" />
          重放
        </button>
      </div>
    </div>

    <div class="ucb-scale" role="group" aria-label="调优标尺：7.1% → 8.9% → 10.0%">
      <template v-for="(tick, index) in SCALE_TICKS" :key="tick.key">
        <button
          type="button"
          class="ucb-tick"
          :class="{ 'is-active': activeTickKey === tick.key }"
          :data-ucb-tick="tick.value.toFixed(1)"
          :data-scale-key="tick.key"
          :aria-pressed="activeTickKey === tick.key"
          :aria-label="`切到 ${tick.label}：${tick.caption}`"
          @click="applyScale(tick)"
        >
          <span class="ucb-tick__value">{{ tick.label }}</span>
          <span class="ucb-tick__caption">{{ tick.caption }}</span>
        </button>
        <span v-if="index < SCALE_TICKS.length - 1" class="ucb-scale__arrow" aria-hidden="true">→</span>
      </template>
    </div>

    <div class="ucb-viz">
      <section class="ucb-chart" aria-label="LinUCB 章节选择强度示意">
        <div class="ucb-chart__head">
          <span class="ucb-chart__title">
            <Activity :size="11" aria-hidden="true" />
            UCB 分解
          </span>
          <span class="ucb-legend" aria-hidden="true">
            <span class="ucb-legend__item">
              <i class="ucb-swatch ucb-swatch--mu" />μ 墨炭
            </span>
            <span class="ucb-legend__item">
              <i class="ucb-swatch ucb-swatch--explore" />α·σ 暖铜
            </span>
          </span>
        </div>

        <div class="ucb-chart__body">
          <div class="ucb-chart__scale" aria-hidden="true">
            <span>100</span><span>75</span><span>50</span><span>25</span><span>0</span>
          </div>
          <div class="ucb-chart__plot">
            <div class="ucb-chart__grid" aria-hidden="true">
              <span /><span /><span /><span /><span />
            </div>
            <div class="ucb-chart__bars" role="group" :aria-label="chartLabel">
              <div v-for="(bar, index) in bars" :key="bar.key" class="ucb-col">
                <div
                  :key="`${bar.key}-${replayKey}`"
                  class="ucb-bar"
                  role="img"
                  :data-bar="index"
                  :style="{ height: `${bar.height}%` }"
                  :aria-label="`${bar.chapter}：均值利用 μ 与探索红利 α·σ 的堆叠示意柱`"
                >
                  <span class="ucb-bar__explore" :style="{ height: `${bar.explore}%` }" />
                  <span class="ucb-bar__mu" :style="{ height: `${bar.mu}%` }" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="ucb-chart__labels" aria-hidden="true">
          <span v-for="chapter in CHAPTERS" :key="chapter">{{ chapter }}</span>
        </div>
      </section>

      <aside class="ucb-refs" aria-label="离线仿真基准">
        <div class="ucb-refs__head">
          <span class="ucb-refs__title">基线 · pp</span>
          <span>9.5–11.5</span>
        </div>
        <div class="ucb-refs__body">
          <div class="ucb-refs__scale" aria-hidden="true">
            <span>11.5</span><span>11.0</span><span>10.5</span><span>10.0</span><span>9.5</span>
          </div>
          <div
            class="ucb-refs__plot"
            role="img"
            aria-label="离线仿真基准局部放大（9.5 到 11.5 pp）：Random 10.1 pp，Weakest-first 10.7 pp。"
          >
            <div class="ucb-refs__grid" aria-hidden="true">
              <span /><span /><span /><span /><span />
            </div>
            <div class="ucb-refs__line ucb-refs__line--random" data-ucb-ref="random">
              <span class="ucb-refs__chip">
                <span class="ucb-refs__name">Random</span>
                <span class="ucb-refs__value">10.1 pp</span>
              </span>
            </div>
            <div class="ucb-refs__line ucb-refs__line--weakest" data-ucb-ref="weakest">
              <span class="ucb-refs__chip">
                <span class="ucb-refs__name">Weakest-first</span>
                <span class="ucb-refs__value">10.7 pp</span>
              </span>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <p class="ucb-caption">柱高为机制示意，不对应逐章实测值；记录来自 72 万次离线仿真。</p>

    <div class="ucb-results" data-ucb-results :data-ucb-active="activeKey">
      <div class="ucb-results__head">
        <span class="ucb-results__readout">
          <span class="ucb-results__value">{{ currentGainLabel }}</span>
          <span class="ucb-results__param">{{ paramLabel }}</span>
        </span>
        <span class="ucb-results__badge">SIM RECORD</span>
      </div>
      <p class="ucb-results__body" role="status" aria-live="polite" aria-atomic="true">
        {{ ucbCurrent }}
      </p>
    </div>

    <p class="sr-only" role="status" aria-live="polite">{{ replayNotice }}</p>
  </div>
</template>

<style scoped>
.ucb-lab {
  --lab-ink: #f3efe8;
  --lab-muted: rgba(243, 239, 232, 0.64);
  --lab-dim: rgba(243, 239, 232, 0.48);
  --lab-line: rgba(243, 239, 232, 0.13);
  --lab-line-strong: rgba(243, 239, 232, 0.26);
  --lab-amber: #e0b15c;
  --lab-pine: #7cc3a4;
  --lab-danger: #e9a08b;
  --lab-inset: #12110f;
  --ucb-mu: #665f55;
  --ucb-mu-deep: #4c463e;
  --ucb-explore: #e0b15c;
  --ucb-chip-bg: #1b1916;
  --ucb-ref-random: #b9b2a5;
  --ucb-ref-weak: #e0b15c;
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

.lab-btn--ghost {
  background: transparent;
}

.lab-btn:focus-visible {
  outline: 2px solid var(--lab-amber);
  outline-offset: 2px;
}

.ucb-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 8px;
}

.ucb-alpha {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--lab-line);
  border-radius: 6px;
  background: var(--lab-inset);
}

.ucb-alpha__btn {
  appearance: none;
  height: 1.5rem;
  padding: 0 0.45rem;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--lab-muted);
  font: inherit;
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background var(--transition-fast),
    color var(--transition-fast);
}

.ucb-alpha__btn:hover {
  color: var(--lab-ink);
}

.ucb-alpha__btn.is-active {
  background: var(--lab-ink);
  color: #171512;
}

.ucb-alpha__btn:focus-visible {
  outline: 2px solid var(--lab-amber);
  outline-offset: 1px;
}

.ucb-controls__side {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.ucb-switch {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--lab-muted);
  font: inherit;
  font-size: 0.6875rem;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}

.ucb-switch__track {
  position: relative;
  display: inline-block;
  width: 26px;
  height: 14px;
  border: 1px solid var(--lab-line-strong);
  border-radius: 999px;
  background: rgba(243, 239, 232, 0.06);
  transition:
    background var(--transition-fast),
    border-color var(--transition-fast);
}

.ucb-switch__thumb {
  position: absolute;
  top: 1px;
  left: 1px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--lab-muted);
  transition:
    transform var(--transition-fast),
    background var(--transition-fast);
}

.ucb-switch[aria-checked='true'] .ucb-switch__track {
  border-color: var(--lab-amber);
  background: rgba(224, 177, 92, 0.26);
}

.ucb-switch[aria-checked='true'] .ucb-switch__thumb {
  transform: translateX(12px);
  background: var(--lab-amber);
}

.ucb-switch[aria-checked='true'] .ucb-switch__label {
  color: var(--lab-ink);
}

.ucb-switch:focus-visible {
  outline: 2px solid var(--lab-amber);
  outline-offset: 2px;
  border-radius: 4px;
}

.ucb-scale {
  display: flex;
  align-items: stretch;
  gap: 4px;
  min-width: 0;
}

.ucb-tick {
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 1px;
  min-width: 0;
  padding: 5px 8px;
  border: 1px solid var(--lab-line);
  border-radius: 6px;
  background: var(--lab-inset);
  color: var(--lab-muted);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    background var(--transition-fast),
    border-color var(--transition-fast);
}

.ucb-tick:hover {
  border-color: var(--lab-line-strong);
}

.ucb-tick.is-active {
  border-color: var(--lab-amber);
  background: rgba(224, 177, 92, 0.1);
}

.ucb-tick__value {
  font-family: var(--font-mono);
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.01em;
  color: var(--lab-ink);
}

.ucb-tick.is-active .ucb-tick__value {
  color: var(--lab-amber);
}

.ucb-tick__caption {
  font-size: 0.625rem;
  line-height: 1.3;
  color: var(--lab-dim);
  overflow-wrap: anywhere;
}

.ucb-tick:focus-visible {
  outline: 2px solid var(--lab-amber);
  outline-offset: 2px;
}

.ucb-scale__arrow {
  display: inline-flex;
  align-items: center;
  flex: none;
  color: var(--lab-dim);
  font-family: var(--font-mono);
  font-size: 0.75rem;
}

.ucb-viz {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
  gap: 10px;
  align-items: stretch;
  min-width: 0;
}

.ucb-chart,
.ucb-refs {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.ucb-chart__head,
.ucb-refs__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 2px 6px;
  margin-bottom: 4px;
  font-family: var(--font-mono);
  font-size: 0.625rem;
  line-height: 1.3;
  color: var(--lab-dim);
}

.ucb-chart__title {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--lab-muted);
  letter-spacing: 0.04em;
}

.ucb-legend {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-body);
  font-size: 0.625rem;
  color: var(--lab-muted);
}

.ucb-legend__item {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  white-space: nowrap;
}

.ucb-swatch {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 2px;
}

.ucb-swatch--mu {
  border: 1px solid rgba(243, 239, 232, 0.22);
  background-color: var(--ucb-mu);
}

.ucb-swatch--explore {
  background-color: var(--ucb-explore);
}

.ucb-chart__body {
  display: flex;
  gap: 4px;
  min-width: 0;
}

.ucb-chart__scale {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  flex: none;
  width: 18px;
  height: 96px;
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  line-height: 1;
  color: var(--lab-dim);
  text-align: right;
}

.ucb-chart__plot {
  position: relative;
  flex: 1;
  min-width: 0;
  height: 96px;
}

.ucb-chart__grid,
.ucb-refs__grid {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
}

.ucb-chart__grid span,
.ucb-refs__grid span {
  display: block;
  height: 1px;
  background: rgba(243, 239, 232, 0.09);
}

.ucb-chart__bars {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 4px;
}

.ucb-col {
  position: relative;
  min-width: 0;
  height: 100%;
}

.ucb-bar {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  flex-direction: column;
  width: min(100%, 1.75rem);
  margin: 0 auto;
  overflow: hidden;
  border: 1px solid rgba(243, 239, 232, 0.16);
  border-bottom: 0;
  border-radius: 3px 3px 0 0;
  background-color: rgba(17, 17, 16, 0.6);
  transform-origin: bottom center;
  transition: height 420ms var(--ease-spring-soft, ease);
  animation: ucb-bar-grow 500ms var(--ease-spring-soft, ease) both;
}

.ucb-bar__explore,
.ucb-bar__mu {
  display: block;
  flex: none;
  width: 100%;
  transition: height 420ms var(--ease-spring-soft, ease);
}

.ucb-bar__explore {
  background: linear-gradient(180deg, #edc67e 0%, var(--ucb-explore) 100%);
}

.ucb-bar__mu {
  background: linear-gradient(180deg, var(--ucb-mu) 0%, var(--ucb-mu-deep) 100%);
}

@keyframes ucb-bar-grow {
  from {
    transform: scaleY(0);
  }
  to {
    transform: scaleY(1);
  }
}

.ucb-chart__labels {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 4px;
  margin-top: 3px;
  margin-left: 22px;
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  line-height: 1;
  letter-spacing: 0.02em;
  color: var(--lab-dim);
  text-align: center;
}

.ucb-refs__title {
  letter-spacing: 0.04em;
  color: var(--lab-muted);
}

.ucb-refs__body {
  display: flex;
  flex: 1;
  gap: 3px;
  min-width: 0;
}

.ucb-refs__scale {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  flex: none;
  width: 20px;
  height: 96px;
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  line-height: 1;
  color: var(--lab-dim);
  text-align: right;
}

.ucb-refs__plot {
  position: relative;
  flex: 1;
  min-width: 0;
  height: 96px;
}

.ucb-refs__line {
  position: absolute;
  left: 0;
  right: 0;
  height: 0;
  border-top: 1px dashed var(--ucb-ref-random);
}

.ucb-refs__line--random {
  bottom: 30%;
  border-top-color: var(--ucb-ref-random);
}

.ucb-refs__line--weakest {
  bottom: 60%;
  border-top-color: var(--ucb-ref-weak);
}

.ucb-refs__chip {
  position: absolute;
  right: 0;
  bottom: 0;
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
  padding: 1px 4px;
  border-radius: 3px;
  background-color: var(--ucb-chip-bg);
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  line-height: 1.35;
  white-space: nowrap;
  transform: translateY(-2px);
}

.ucb-refs__line--random .ucb-refs__chip {
  color: var(--ucb-ref-random);
}

.ucb-refs__line--weakest .ucb-refs__chip {
  color: var(--ucb-ref-weak);
}

.ucb-refs__name {
  color: var(--lab-muted);
}

.ucb-refs__value {
  font-weight: 600;
}

.ucb-caption {
  margin: 0;
  font-size: 0.625rem;
  line-height: 1.5;
  color: var(--lab-dim);
  overflow-wrap: anywhere;
}

.ucb-results {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  padding: 6px 9px;
  border: 1px solid var(--lab-line);
  border-left: 2px solid var(--lab-amber);
  border-radius: 5px;
  background: var(--lab-inset);
}

.ucb-results__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 2px 8px;
}

.ucb-results__readout {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
}

.ucb-results__value {
  font-family: var(--font-mono);
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.2;
  color: var(--lab-amber);
  white-space: nowrap;
}

.ucb-results__param {
  font-family: var(--font-mono);
  font-size: 0.625rem;
  line-height: 1.4;
  color: var(--lab-muted);
}

.ucb-results__badge {
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  letter-spacing: 0.08em;
  color: var(--lab-dim);
  white-space: nowrap;
}

.ucb-results__body {
  margin: 0;
  font-size: 0.6875rem;
  line-height: 1.6;
  color: var(--lab-muted);
  overflow-wrap: anywhere;
}

@media (max-width: 559px) {
  .ucb-viz {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }

  .ucb-refs__plot,
  .ucb-refs__scale {
    height: 72px;
  }

  .ucb-refs__body {
    max-width: 260px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ucb-bar {
    animation: none;
    transition: none;
  }

  .ucb-bar__explore,
  .ucb-bar__mu {
    transition: none;
  }

  .ucb-switch__track,
  .ucb-switch__thumb,
  .ucb-alpha__btn,
  .ucb-tick {
    transition: none;
  }
}
</style>
