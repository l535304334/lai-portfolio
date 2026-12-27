<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Activity, RefreshCw } from 'lucide-vue-next'
import { useSound } from '@/composables/useSound'
import type { LabStatus } from '@/types/demo'

type AlphaKey = '0.25' | '1.0' | '2.0'
type UcbMode = AlphaKey | 'mixed'
type UcbKey = 'alpha-0.25' | 'alpha-1' | 'alpha-2' | 'mixed'

interface AlphaMeta {
  id: UcbKey
  label: string
  short: string
}

const emit = defineEmits<{
  status: [value: LabStatus]
}>()

const { playSound } = useSound()

const ALPHA_KEYS: AlphaKey[] = ['0.25', '1.0', '2.0']

const ALPHA_META: Record<AlphaKey, AlphaMeta> = {
  '0.25': { id: 'alpha-0.25', label: 'α = 0.25（贪婪）', short: 'α = 0.25' },
  '1.0': { id: 'alpha-1', label: 'α = 1.0（默认）', short: 'α = 1.0' },
  '2.0': { id: 'alpha-2', label: 'α = 2.0（均衡）', short: 'α = 2.0' },
}

const CHAPTERS = ['DS01', 'DS02', 'DS03', 'DS04', 'DS05', 'DS06', 'DS07', 'DS08'] as const

/**
 * 章节选择强度（0–100，纯视觉示意，不对外标注数值）：
 * 沿用站点既有的机制示意形状——α 越高、混合反馈开启后，薄弱章节获得更多尝试。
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
  if (mixed.value) {
    return '当前对照 · 专项 + 错题混合反馈：在调优后的 8.9 个百分点上再提升约 1.1 个百分点（+1.1 pp）；混合反馈来自 α = 2.0 调优配置，切换 α 会自动关闭混合反馈。'
  }
  switch (alpha.value) {
    case '0.25':
      return '当前对照 · α = 0.25（贪婪）未单独报告：72 万次离线仿真记录没有该取值的独立增益，只作低探索机制对照——探索更少、推荐更集中，不编造数值。'
    case '2.0':
      return '当前对照 · 调高探索 α = 2.0（或调低 λ = 0.1）：覆盖趋于均衡，均衡正确率提升回升到约 8.9%（约 +8.9 pp）；仍低于 Random 基准 10.1 pp 与 Weakest-first 基准 10.7 pp。'
    default:
      return '当前对照 · 默认参数 α = 1.0：72 万次离线仿真里均衡正确率提升约 7.1%（约 +7.1 pp），低于 Random 基准 10.1 pp 与 Weakest-first 基准 10.7 pp——推荐更偏向即时收益高的章节，薄弱章节长期得不到练习，形成覆盖收缩。'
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

function setAlpha(next: AlphaKey): void {
  if (alpha.value === next && !mixed.value) return
  alpha.value = next
  mixed.value = false
  replayNotice.value = ''
  playSound('switch')
  pulseRunning(460)
}

function toggleMixed(): void {
  mixed.value = !mixed.value
  if (mixed.value) alpha.value = '2.0'
  replayNotice.value = ''
  playSound('switch')
  pulseRunning(460)
}

function replaySample(): void {
  replayKey.value += 1
  replayNotice.value = `已重放第 ${replayKey.value} 次采样：8 根机制示意柱已重绘，结论数值保持不变。`
  playSound('relay')
  pulseRunning(620)
}

onMounted(() => {
  emit('status', 'idle')
})

onBeforeUnmount(() => {
  clearStatusTimer()
})
</script>

<template>
  <div class="ucb-lab">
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
          @click="setAlpha(key)"
        >
          {{ ALPHA_META[key].label }}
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
          <span class="ucb-switch__label">叠加专项 + 错题混合反馈</span>
        </button>

        <button type="button" class="lab-btn lab-btn--ghost" data-ucb-replay @click="replaySample">
          <RefreshCw :size="13" aria-hidden="true" />
          重放采样
        </button>
      </div>
    </div>

    <p class="ucb-replay-status" role="status" aria-live="polite">{{ replayNotice }}</p>

    <div class="ucb-viz">
      <section class="ucb-chart" aria-label="LinUCB 章节选择强度示意">
        <div class="ucb-chart__head">
          <span class="ucb-chart__title">
            <Activity :size="12" aria-hidden="true" />
            UCB DECOMPOSITION
          </span>
          <span class="ucb-chart__hint">8 章节 · 机制示意（强度 0–100）</span>
        </div>

        <div class="ucb-chart__body">
          <div class="ucb-chart__scale" aria-hidden="true">
            <span>100</span>
            <span>75</span>
            <span>50</span>
            <span>25</span>
            <span>0</span>
          </div>
          <div class="ucb-chart__plot">
            <div class="ucb-chart__grid" aria-hidden="true">
              <span /><span /><span /><span /><span />
            </div>
            <div
              class="ucb-chart__bars"
              role="group"
              :aria-label="chartLabel"
            >
              <div v-for="(bar, index) in bars" :key="bar.key" class="ucb-col">
                <div
                  class="ucb-bar"
                  role="img"
                  :data-bar="index"
                  :style="{ height: `${bar.height}%` }"
                  :aria-label="`${bar.chapter}：均值利用 μ 与探索红利 α·σ 的堆叠示意柱`"
                  :key="`${bar.key}-${replayKey}`"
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

        <div class="ucb-legend">
          <span class="ucb-legend__item">
            <i class="ucb-swatch ucb-swatch--mu" aria-hidden="true" />
            均值利用 μ（墨炭）
          </span>
          <span class="ucb-legend__plus" aria-hidden="true">+</span>
          <span class="ucb-legend__item">
            <i class="ucb-swatch ucb-swatch--explore" aria-hidden="true" />
            探索红利 α·σ（暖铜）
          </span>
        </div>
      </section>

      <aside class="ucb-refs" aria-label="离线仿真基准">
        <div class="ucb-refs__head">
          <span class="ucb-refs__title">BASELINES</span>
          <span>离线基准 · pp</span>
        </div>
        <div class="ucb-refs__body">
          <div class="ucb-refs__scale" aria-hidden="true">
            <span>11.5</span>
            <span>11.0</span>
            <span>10.5</span>
            <span>10.0</span>
            <span>9.5</span>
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
        <p class="ucb-refs__note">局部放大 9.5–11.5 pp · 虚线为离线仿真基准</p>
      </aside>
    </div>

    <p class="ucb-caption">曲线为机制示意，数值源自 72 万次离线仿真记录</p>

    <div class="ucb-results" data-ucb-results :data-ucb-active="activeKey">
      <div class="ucb-results__head">
        <span>SIMULATION RECORD</span>
        <span class="ucb-results__param">{{ paramLabel }}</span>
      </div>
      <p class="ucb-results__body" role="status" aria-live="polite" aria-atomic="true">
        {{ ucbCurrent }}
      </p>
      <p class="ucb-results__record">
        记录：默认 α = 1.0 约 7.1%；α = 2.0 或 λ = 0.1 约 8.9%；混合反馈再 +1.1 pp；α = 0.25 未单独报告。
      </p>
    </div>

    <p class="ucb-note">
      柱高为示意，不对应逐章实测值；α = 0.25 未单独报告，混合反馈的 +1.1 pp 只叠加在 α = 2.0 调优配置上，切换 α 会自动关闭混合反馈。
    </p>
  </div>
</template>

<style scoped>
.ucb-lab {
  --ucb-mu: #665f55;
  --ucb-mu-deep: #4c463e;
  --ucb-explore: #e0b15c;
  --ucb-chip-bg: #1b1916;
  --ucb-ref-random: #b9b2a5;
  --ucb-ref-weak: var(--wb-amber);
  display: flex;
  flex-direction: column;
  gap: 0.72rem;
  min-width: 0;
}

.ucb-lab :focus-visible {
  outline: 2px solid var(--wb-amber);
  outline-offset: 2px;
}

.ucb-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.55rem;
  min-width: 0;
}

.ucb-alpha {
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

.ucb-alpha__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 30px;
  padding: 0.34rem 0.58rem;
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

.ucb-alpha__btn:hover {
  color: var(--wb-ink);
}

.ucb-alpha__btn.is-active {
  background-color: var(--wb-amber);
  color: #14120f;
}

.ucb-controls__side {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  min-width: 0;
}

.ucb-switch {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 34px;
  padding: 0.2rem 0.35rem;
  border: 1px solid var(--wb-line);
  border-radius: var(--radius-sm, 6px);
  background-color: transparent;
  color: var(--wb-ink-soft);
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: var(--font-weight-medium, 500);
  line-height: 1.2;
  cursor: pointer;
  transition:
    border-color 140ms ease,
    background-color 140ms ease,
    color 140ms ease;
  -webkit-appearance: none;
  appearance: none;
}

.ucb-switch:hover {
  border-color: var(--wb-line-strong);
  background-color: rgba(243, 239, 232, 0.04);
  color: var(--wb-ink);
}

.ucb-switch__track {
  position: relative;
  flex: none;
  width: 28px;
  height: 16px;
  border: 1px solid var(--wb-line-strong);
  border-radius: 999px;
  background-color: rgba(17, 17, 16, 0.6);
  transition:
    background-color 180ms ease,
    border-color 180ms ease;
}

.ucb-switch__thumb {
  position: absolute;
  top: 1px;
  left: 1px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background-color: var(--wb-ink-muted);
  transition:
    transform 200ms var(--ease-spring-soft, ease),
    background-color 200ms ease;
}

.ucb-switch[aria-checked='true'] .ucb-switch__track {
  border-color: var(--wb-amber);
  background-color: var(--wb-amber-bg);
}

.ucb-switch[aria-checked='true'] .ucb-switch__thumb {
  transform: translateX(12px);
  background-color: var(--wb-amber);
}

.ucb-switch__label {
  white-space: nowrap;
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
    color 140ms ease;
  -webkit-appearance: none;
  appearance: none;
}

.lab-btn:active {
  transform: scale(0.97);
}

.lab-btn--ghost {
  background-color: transparent;
  border-color: var(--wb-line-strong);
  color: var(--wb-ink-soft);
}

.lab-btn--ghost:hover {
  background-color: rgba(243, 239, 232, 0.06);
  color: var(--wb-ink);
}

.ucb-replay-status {
  margin: 0;
  min-height: 1.1em;
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  letter-spacing: 0.01em;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

.ucb-viz {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 12.5rem;
  gap: 0.75rem;
  align-items: start;
  min-width: 0;
}

.ucb-chart,
.ucb-refs {
  min-width: 0;
  padding: 0.65rem 0.7rem 0.6rem;
  border: 1px solid var(--wb-line);
  border-radius: 8px;
  background-color: rgba(17, 17, 16, 0.4);
}

.ucb-chart__head,
.ucb-refs__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.3rem 0.6rem;
  margin-bottom: 0.55rem;
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  line-height: 1.4;
  letter-spacing: 0.06em;
  color: var(--wb-ink-muted);
}

.ucb-chart__title {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--wb-ink-soft);
  white-space: nowrap;
}

.ucb-chart__title svg {
  color: var(--wb-amber);
}

.ucb-chart__hint {
  white-space: nowrap;
}

.ucb-chart__body {
  display: flex;
  gap: 0.35rem;
  min-width: 0;
}

.ucb-chart__scale,
.ucb-refs__scale {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  flex: 0 0 1.3rem;
  height: 200px;
  text-align: right;
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  line-height: 1;
  color: var(--wb-ink-muted);
  opacity: 0.8;
}

.ucb-chart__plot {
  position: relative;
  flex: 1;
  min-width: 0;
  height: 200px;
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
  height: 0;
  border-top: 1px dashed rgba(243, 239, 232, 0.09);
}

.ucb-chart__grid span:last-child,
.ucb-refs__grid span:last-child {
  border-top-style: solid;
  border-top-color: var(--wb-line-strong);
}

.ucb-chart__bars {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 0.4rem;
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
  width: min(100%, 2rem);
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

.ucb-chart__labels {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 0.4rem;
  margin-top: 0.3rem;
  margin-left: calc(1.3rem + 0.35rem);
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  line-height: 1;
  letter-spacing: 0.03em;
  color: var(--wb-ink-muted);
  text-align: center;
}

.ucb-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.3rem 0.6rem;
  margin-top: 0.55rem;
  font-size: 0.6875rem;
  line-height: 1.5;
  color: var(--wb-ink-muted);
}

.ucb-legend__item {
  display: inline-flex;
  align-items: center;
  gap: 0.32rem;
  white-space: nowrap;
}

.ucb-swatch {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 2px;
}

.ucb-swatch--mu {
  border: 1px solid rgba(243, 239, 232, 0.18);
  background-color: var(--ucb-mu);
}

.ucb-swatch--explore {
  background-color: var(--ucb-explore);
}

.ucb-refs {
  display: flex;
  flex-direction: column;
}

.ucb-refs__head {
  align-items: baseline;
  margin-bottom: 0.5rem;
}

.ucb-refs__title {
  color: var(--wb-ink-soft);
}

.ucb-refs__body {
  display: flex;
  flex: 1;
  gap: 0.3rem;
  min-width: 0;
}

.ucb-refs__scale {
  flex-basis: 1.7rem;
  height: 150px;
  font-size: 0.5625rem;
}

.ucb-refs__plot {
  position: relative;
  flex: 1;
  min-width: 0;
  height: 150px;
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
  gap: 0.3rem;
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
  color: var(--wb-ink-soft);
}

.ucb-refs__value {
  font-weight: 600;
}

.ucb-refs__note {
  margin: 0.45rem 0 0;
  font-size: 0.625rem;
  line-height: 1.5;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

.ucb-caption {
  margin: 0;
  font-size: 0.6875rem;
  line-height: 1.6;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

.ucb-results {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-width: 0;
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--wb-line);
  border-left: 3px solid var(--wb-amber);
  border-radius: 8px;
  background-color: rgba(243, 239, 232, 0.03);
}

.ucb-results__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.3rem 0.6rem;
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  line-height: 1.4;
  letter-spacing: 0.06em;
  color: var(--wb-ink-muted);
}

.ucb-results__param {
  padding: 1px 5px;
  border: 1px solid var(--wb-amber-line);
  border-radius: 3px;
  background-color: var(--wb-amber-bg);
  color: var(--wb-amber);
  white-space: nowrap;
}

.ucb-results__body {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.7;
  color: var(--wb-ink-soft);
  overflow-wrap: anywhere;
}

.ucb-results__record {
  margin: 0;
  padding-top: 0.35rem;
  border-top: 1px dashed var(--wb-line);
  font-size: 0.6875rem;
  line-height: 1.6;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

.ucb-note {
  margin: 0;
  font-size: 0.6875rem;
  line-height: 1.6;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

@keyframes ucb-bar-grow {
  from {
    opacity: 0.4;
    transform: scaleY(0);
  }
  to {
    opacity: 1;
    transform: scaleY(1);
  }
}

@media (max-width: 739px) {
  .ucb-viz {
    grid-template-columns: minmax(0, 1fr);
  }

  .ucb-refs__plot,
  .ucb-refs__scale {
    height: 140px;
  }
}

@media (max-width: 479px) {
  .ucb-controls {
    align-items: stretch;
  }

  .ucb-alpha {
    width: 100%;
  }

  .ucb-alpha__btn {
    flex: 1 1 auto;
  }

  .ucb-controls__side {
    width: 100%;
  }

  .ucb-switch {
    flex: 1 1 auto;
  }

  .ucb-controls__side .lab-btn {
    flex: 1 1 auto;
  }

  .ucb-chart,
  .ucb-refs {
    padding: 0.55rem 0.55rem 0.5rem;
  }

  .ucb-chart__plot,
  .ucb-chart__scale {
    height: 170px;
  }

  .ucb-chart__hint {
    white-space: normal;
  }

  .ucb-legend__item {
    white-space: normal;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ucb-bar {
    animation: none !important;
  }

  .ucb-bar,
  .ucb-bar__explore,
  .ucb-bar__mu,
  .ucb-switch__track,
  .ucb-switch__thumb,
  .ucb-alpha__btn,
  .ucb-switch,
  .lab-btn {
    transition: none !important;
  }
}
</style>
