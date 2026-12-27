<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  AlertTriangle,
  CircleCheck,
  CircleStop,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Square,
} from 'lucide-vue-next'
import SlidingPill from '@/components/common/SlidingPill.vue'
import { useSound } from '@/composables/useSound'

/**
 * EngineeringWorkbench — 首页「后端机制演练台」（v6 契约 §5）
 *
 * 纯前端实时演示，三个机制均不发起网络请求：
 * 01 并发锁序：无序加锁（死锁）vs 先订单后司机 + SKIP LOCKED
 * 02 LinUCB 调参：α 0.25/1.0/2.0 + 混合反馈，8 章节选择分布示意
 * 03 AI 3s 熔断：DeepSeek 超时注入，3.0s 后切本地确定性比较（FALLBACK）
 *
 * 所有数值来自仓库真实源码与离线仿真记录，不在此处重算模型；
 * 章节柱高为机制示意（非逐章实测导出），α=0.25 未单独报告，不编造数字。
 */

type DemoKey = 'lock' | 'linucb' | 'fallback'

const props = defineProps<{
  modelValue: DemoKey
}>()

const emit = defineEmits<{
  'update:modelValue': [value: DemoKey]
}>()

const { playSound } = useSound()

const rootRef = ref<HTMLElement | null>(null)

const tabs: { value: DemoKey; label: string }[] = [
  { value: 'lock', label: '并发锁序' },
  { value: 'linucb', label: 'LinUCB' },
  { value: 'fallback', label: 'AI 3s 熔断' },
]

const pillValue = computed<string>({
  get: () => props.modelValue,
  set: (value) => {
    if (isDemoKey(value)) emit('update:modelValue', value)
  },
})

const activeTab = computed<DemoKey>(() => props.modelValue)

function isDemoKey(value: string): value is DemoKey {
  return value === 'lock' || value === 'linucb' || value === 'fallback'
}

/**
 * SlidingPill（契约 §3.2）的按钮只带 data-value，没有 data-demo-tab 透传；
 * 这里在挂载 / 切换后把 `data-demo-tab` 同步到真实 tab 按钮上，供测试与埋点稳定选择。
 */
function tagDemoTabs(): void {
  const root = rootRef.value
  if (!root) return
  root.querySelectorAll<HTMLElement>('.sliding-pill__item').forEach((el) => {
    const value = el.dataset.value
    if (value) el.setAttribute('data-demo-tab', value)
  })
}

onMounted(() => {
  void nextTick(tagDemoTabs)
})

watch(activeTab, () => {
  void nextTick(tagDemoTabs)
})

/* ============================================================
 * 01 · 并发锁序
 * ============================================================ */

type LockStrategy = 'unordered' | 'ordered'
type LockTone = 'pine' | 'amber' | 'danger'

interface LockStep {
  actor: string
  action: string
  resource: string
  note: string
  tag: string
  tone: LockTone
}

const LOCK_START_MS = 150
const LOCK_STEP_MS = 480
const LOCK_SETTLE_MS = 300
const LOCK_STEP_COUNT = 4

const LOCK_STEPS: Record<LockStrategy, LockStep[]> = {
  unordered: [
    {
      actor: 'Driver A',
      action: '持有',
      resource: 'Order#102',
      note: '事务 T1 先锁订单行',
      tag: 'HOLD',
      tone: 'pine',
    },
    {
      actor: 'Driver B',
      action: '持有',
      resource: 'driver:B',
      note: '事务 T2 先锁司机行',
      tag: 'HOLD',
      tone: 'pine',
    },
    {
      actor: 'Driver A',
      action: '等待',
      resource: 'driver:B',
      note: 'driver:B 被 Driver B 持有',
      tag: 'WAIT',
      tone: 'danger',
    },
    {
      actor: 'Driver B',
      action: '等待',
      resource: 'Order#102',
      note: 'Order#102 被 Driver A 持有',
      tag: 'WAIT',
      tone: 'danger',
    },
  ],
  ordered: [
    {
      actor: 'Driver A',
      action: '先锁',
      resource: 'Order#102',
      note: '统一锁序第一步：订单',
      tag: 'LOCK',
      tone: 'pine',
    },
    {
      actor: 'Driver B',
      action: '排队',
      resource: 'Order#102',
      note: '同样先锁订单，不占其他资源',
      tag: 'QUEUE',
      tone: 'amber',
    },
    {
      actor: 'Driver A',
      action: '锁定',
      resource: 'driver:A',
      note: '筛选空闲司机时跳过已锁行',
      tag: 'SKIP LOCKED',
      tone: 'pine',
    },
    {
      actor: 'Driver A',
      action: '提交',
      resource: 'TX COMMIT',
      note: '提交后才向两端 WS 推送',
      tag: 'WS 推送',
      tone: 'pine',
    },
  ],
}

const lockStrategy = ref<LockStrategy>('unordered')
const lockPhase = ref<'idle' | 'running' | 'done'>('idle')
const lockResult = ref<'deadlock' | 'ok' | null>(null)
const lockStep = ref(0)
let lockTimers: number[] = []

const lockSteps = computed<LockStep[]>(() => LOCK_STEPS[lockStrategy.value])

const lockStatus = computed<string>(() => {
  if (lockPhase.value === 'running') return `时序推进 ${lockStep.value} / ${LOCK_STEP_COUNT}`
  if (lockPhase.value === 'done') {
    return lockResult.value === 'deadlock' ? '模拟结束 · 已回滚其中一个事务' : '模拟结束 · 提交成功，已推送'
  }
  return '未运行 · 先选策略，再点“模拟抢单”。'
})

function clearLockTimers(): void {
  for (const id of lockTimers) window.clearTimeout(id)
  lockTimers = []
}

function resetLock(): void {
  clearLockTimers()
  lockPhase.value = 'idle'
  lockResult.value = null
  lockStep.value = 0
}

function setLockStrategy(next: LockStrategy): void {
  if (lockStrategy.value === next && lockPhase.value === 'idle') return
  lockStrategy.value = next
  resetLock()
  playSound('tick')
}

function runLock(): void {
  clearLockTimers()
  const strategy = lockStrategy.value
  lockPhase.value = 'running'
  lockResult.value = null
  lockStep.value = 0
  playSound('tick')

  for (let i = 0; i < LOCK_STEP_COUNT; i += 1) {
    const id = window.setTimeout(() => {
      lockStep.value = i + 1
      playSound('tick')
    }, LOCK_START_MS + i * LOCK_STEP_MS)
    lockTimers.push(id)
  }

  const finishId = window.setTimeout(() => {
    lockPhase.value = 'done'
    if (strategy === 'unordered') {
      lockResult.value = 'deadlock'
      playSound('alert')
    } else {
      lockResult.value = 'ok'
      playSound('confirm')
    }
  }, LOCK_START_MS + LOCK_STEP_COUNT * LOCK_STEP_MS + LOCK_SETTLE_MS)
  lockTimers.push(finishId)
}

/* ============================================================
 * 02 · LinUCB 调参
 * ============================================================ */

type AlphaValue = '0.25' | '1.0' | '2.0'
type UcbKey = 'alpha-1' | 'alpha-2' | 'mixed' | 'none'

const alphas: AlphaValue[] = ['0.25', '1.0', '2.0']
const CHAPTERS = ['DS01', 'DS02', 'DS03', 'DS04', 'DS05', 'DS06', 'DS07', 'DS08'] as const

/**
 * 章节选择强度（0–100，纯视觉示意，不对外标注数值）：
 * 机制示意而非逐章实测导出——α=1.0 高收益章节更集中（覆盖收缩），
 * α=2.0 与混合反馈下薄弱章节获得更多尝试（探索均衡）。
 */
const BAR_HEIGHTS: Record<AlphaValue | 'mixed', number[]> = {
  '0.25': [94, 12, 98, 10, 88, 8, 90, 6],
  '1.0': [86, 30, 92, 24, 78, 18, 84, 16],
  '2.0': [72, 58, 78, 52, 68, 46, 74, 44],
  mixed: [62, 70, 64, 74, 60, 78, 58, 80],
}

const ucbCards: { key: UcbKey; label: string; value: string; verdict: string }[] = [
  { key: 'alpha-1', label: '默认参数 · α=1.0', value: '7.1%', verdict: '覆盖收缩' },
  { key: 'alpha-2', label: '调高探索 · α=2.0', value: '8.9%', verdict: '探索均衡' },
  { key: 'mixed', label: 'α=2.0 + 混合反馈', value: '≈10.0%', verdict: '+1.1 pp' },
]

const alpha = ref<AlphaValue>('1.0')
const mixed = ref(false)
const ucbRun = ref(0)
const ucbReplay = ref(0)
const ucbStatus = ref('')

const ucbActiveKey = computed<UcbKey>(() => {
  if (mixed.value) return 'mixed'
  if (alpha.value === '1.0') return 'alpha-1'
  if (alpha.value === '2.0') return 'alpha-2'
  return 'none'
})

const barShape = computed<number[]>(() => (mixed.value ? BAR_HEIGHTS.mixed : BAR_HEIGHTS[alpha.value]))

const barList = computed(() =>
  CHAPTERS.map((chapter, index) => ({
    chapter,
    height: barShape.value[index] ?? 40,
  })),
)

const ucbCurrent = computed<string>(() => {
  switch (ucbActiveKey.value) {
    case 'alpha-1':
      return '当前对照 · 默认参数 α=1.0（β=0.3，λ=1）：推荐过度倾向即时收益更高的章节，薄弱章节长期得不到练习——覆盖收缩。72 万次离线仿真里只提升 7.1 个百分点，低于随机抽题（10.1）与弱项优先（10.7）。'
    case 'alpha-2':
      return '当前对照 · 调高探索 α=2.0：不确定性更高的章节得到尝试，覆盖趋于均衡，提升回升到约 8.9 个百分点（较默认约 +1.8 个百分点）。'
    case 'mixed':
      return '当前对照 · 专项 + 错题混合反馈：在调优后的 8.9 个百分点上再提升约 1.1 个百分点，达到约 10 个百分点；混合反馈来自 α=2.0 调优配置，切换 α 会自动关闭混合反馈。'
    default:
      return '当前对照 · α=0.25 低探索对照：仓库未记录该点的单独增益，仅作机制对照——探索更少、分布更集中，覆盖收缩通常更明显；不编造数值。'
  }
})

function chooseAlpha(next: AlphaValue): void {
  if (alpha.value === next && !mixed.value) {
    playSound('tick')
    return
  }
  alpha.value = next
  if (mixed.value) mixed.value = false
  playSound('tick')
}

function toggleMixed(): void {
  mixed.value = !mixed.value
  if (mixed.value) alpha.value = '2.0'
  playSound('tick')
}

function rerunUcb(): void {
  ucbRun.value += 1
  ucbReplay.value += 1
  ucbStatus.value = `已重放第 ${ucbReplay.value} 次分布示意；结论数值保持不变。`
  playSound('tick')
}

/* ============================================================
 * 03 · AI 3s 熔断
 * ============================================================ */

type AiPhase = 'idle' | 'running' | 'model' | 'fallback' | 'stopped'

const AI_MODEL_MS = 700
const AI_TIMEOUT_MS = 3000

/** 脱敏入参：仅临时序号与班次客观字段，不含用户资料、联系方式与真实线路名。 */
const AI_INPUT = [
  { idx: 1, price: 38, duration: 95, seats: 4 },
  { idx: 2, price: 42, duration: 80, seats: 2 },
  { idx: 3, price: 36, duration: 110, seats: 6 },
]
const aiInputJson = JSON.stringify(AI_INPUT, null, 2)

const injectFault = ref(false)
const aiPhase = ref<AiPhase>('idle')
const elapsedMs = ref(0)
let aiInterval: number | null = null
let aiTimeout: number | null = null

const elapsedText = computed<string>(() => `${(elapsedMs.value / 1000).toFixed(1)}s`)

const timerPercent = computed<number>(() =>
  Math.min(100, Math.max(0, (elapsedMs.value / AI_TIMEOUT_MS) * 100)),
)

const timerTone = computed<'idle' | 'pine' | 'amber' | 'danger' | 'neutral'>(() => {
  if (aiPhase.value === 'fallback') return 'danger'
  if (aiPhase.value === 'model') return 'pine'
  if (aiPhase.value === 'stopped') return 'neutral'
  if (aiPhase.value === 'running') return injectFault.value ? 'amber' : 'pine'
  return 'idle'
})

const canReplayAi = computed<boolean>(
  () => aiPhase.value === 'model' || aiPhase.value === 'fallback' || aiPhase.value === 'stopped',
)

const aiStatus = computed<string>(() => {
  switch (aiPhase.value) {
    case 'running':
      return `等待模型响应 · ${elapsedText.value} / 3.0s`
    case 'model':
      return `已返回 · ${elapsedText.value}`
    case 'fallback':
      return '已降级 · 3.0s'
    case 'stopped':
      return `已停止 · ${elapsedText.value}`
    default:
      return '未发起 · 开故障开关可模拟 3 秒超时'
  }
})

function clearAiTimers(): void {
  if (aiInterval !== null) {
    window.clearInterval(aiInterval)
    aiInterval = null
  }
  if (aiTimeout !== null) {
    window.clearTimeout(aiTimeout)
    aiTimeout = null
  }
}

function toggleFault(): void {
  if (aiPhase.value === 'running') return
  injectFault.value = !injectFault.value
  playSound('tick')
}

function runAi(): void {
  clearAiTimers()
  const fault = injectFault.value
  aiPhase.value = 'running'
  elapsedMs.value = 0
  playSound('tick')

  const startedAt = performance.now()
  aiInterval = window.setInterval(() => {
    const ms = performance.now() - startedAt
    elapsedMs.value = Math.min(Math.floor(ms / 100) * 100, AI_TIMEOUT_MS)
  }, 100)

  if (fault) {
    aiTimeout = window.setTimeout(() => {
      clearAiTimers()
      elapsedMs.value = AI_TIMEOUT_MS
      aiPhase.value = 'fallback'
      playSound('alert')
    }, AI_TIMEOUT_MS)
  } else {
    aiTimeout = window.setTimeout(() => {
      clearAiTimers()
      elapsedMs.value = AI_MODEL_MS
      aiPhase.value = 'model'
      playSound('confirm')
    }, AI_MODEL_MS)
  }
}

function stopAi(): void {
  if (aiPhase.value !== 'running') return
  clearAiTimers()
  aiPhase.value = 'stopped'
  playSound('tick')
}

/* ============================================================
 * 生命周期清理
 * ============================================================ */

onBeforeUnmount(() => {
  clearLockTimers()
  clearAiTimers()
})
</script>

<template>
  <section
    id="workbench"
    ref="rootRef"
    class="workbench no-print"
    data-workbench
    aria-labelledby="workbench-title"
  >
    <div class="wb-bar">
      <span class="wb-live"><span class="wb-live__dot" aria-hidden="true">●</span> LIVE SANDBOX</span>
      <span class="wb-bar__meta">纯前端 · 无请求</span>
    </div>

    <div class="wb-body">
      <header class="wb-head">
        <p class="wb-eyebrow">交互式机制演示</p>
        <h2 id="workbench-title" class="wb-title">后端机制演练台</h2>
      </header>

      <div class="wb-tabs">
        <SlidingPill v-model="pillValue" :items="tabs" aria-label="演练主题" size="sm" tone="accent" />
      </div>

      <!-- 01 并发锁序 -->
      <section
        v-show="activeTab === 'lock'"
        id="wb-panel-lock"
        class="wb-panel"
        role="tabpanel"
        aria-label="01 并发锁序"
        data-panel="lock"
        tabindex="0"
      >
        <header class="wb-panel__head">
          <span class="wb-panel__num mono" aria-hidden="true">01</span>
          <div class="wb-panel__headings">
            <h3 class="wb-panel__title">并发锁序</h3>
            <p class="wb-panel__desc">
              两笔事务抢同一单：加锁顺序相反会死锁；统一“先订单、再司机”并跳过已锁行，把冲突挡在事务外。
            </p>
          </div>
          <span class="wb-panel__tag">派单抢单</span>
        </header>

        <div class="wb-toolbar">
          <div class="wb-seg" role="group" aria-label="加锁策略">
            <button
              type="button"
              class="wb-seg__btn"
              :class="{ 'is-active': lockStrategy === 'unordered' }"
              data-strategy="unordered"
              :aria-pressed="lockStrategy === 'unordered'"
              @click="setLockStrategy('unordered')"
            >
              无序加锁
            </button>
            <button
              type="button"
              class="wb-seg__btn"
              :class="{ 'is-active': lockStrategy === 'ordered' }"
              data-strategy="ordered"
              :aria-pressed="lockStrategy === 'ordered'"
              @click="setLockStrategy('ordered')"
            >
              先订单后司机
            </button>
          </div>
          <div class="wb-actions">
            <button
              type="button"
              class="wb-btn wb-btn--primary"
              data-demo-run
              :disabled="lockPhase === 'running'"
              :aria-busy="lockPhase === 'running'"
              @click="runLock"
            >
              <Play :size="13" aria-hidden="true" />
              <span>模拟抢单</span>
            </button>
            <button
              type="button"
              class="wb-btn wb-btn--ghost"
              data-demo-reset
              :disabled="lockPhase === 'idle'"
              @click="resetLock"
            >
              <RotateCcw :size="13" aria-hidden="true" />
              <span>重置</span>
            </button>
          </div>
        </div>

        <p class="wb-status" data-lock-status>{{ lockStatus }}</p>

        <ol class="lock-track" aria-label="事务时序轨：Order#102 与 Driver A / Driver B">
          <li
            v-for="(step, index) in lockSteps"
            :key="index"
            class="lock-step"
            :class="[
              `is-tone-${step.tone}`,
              { 'is-live': lockStep > index, 'is-current': lockPhase === 'running' && lockStep - 1 === index },
            ]"
            :data-step="index + 1"
          >
            <div class="lock-step__top">
              <span class="lock-step__num mono">0{{ index + 1 }}</span>
              <span class="lock-step__tag mono">{{ step.tag }}</span>
            </div>
            <p class="lock-step__actor">{{ step.actor }}</p>
            <p class="lock-step__action">
              <span class="lock-step__verb">{{ step.action }}</span>
              <span class="lock-step__res mono">{{ step.resource }}</span>
            </p>
            <p class="lock-step__note">{{ step.note }}</p>
          </li>
        </ol>

        <div class="wb-result-wrap" aria-live="polite">
          <Transition name="wb-result">
            <div
              v-if="lockPhase === 'done' && lockResult === 'deadlock'"
              class="wb-result wb-result--danger"
              data-demo-result="deadlock"
            >
              <p class="wb-result__head">
                <AlertTriangle :size="16" aria-hidden="true" />
                <strong>死锁：循环等待</strong>
                <code class="wb-result__code mono">DEADLOCK</code>
              </p>
              <p class="wb-result__body">
                Driver A 持有 Order#102 等 driver:B；Driver B 持有 driver:B 等 Order#102。InnoDB
                只能回滚其中一个事务，本次抢单失败。
              </p>
              <p class="wb-result__foot">点“模拟抢单”重播，或切到“先订单后司机”再看一次。</p>
            </div>
            <div
              v-else-if="lockPhase === 'done' && lockResult === 'ok'"
              class="wb-result wb-result--ok"
              data-demo-result="ok"
            >
              <p class="wb-result__head">
                <ShieldCheck :size="16" aria-hidden="true" />
                <strong>提交后再推送，状态一致</strong>
                <code class="wb-result__code mono">OK</code>
              </p>
              <ol class="wb-chain" aria-label="确定性提交链">
                <li class="wb-chain__item">
                  <span class="wb-chain__code mono">SKIP LOCKED</span>
                  <span class="wb-chain__desc">跳过已锁行</span>
                </li>
                <li class="wb-chain__item">
                  <span class="wb-chain__code mono">TX COMMIT</span>
                  <span class="wb-chain__desc">事务提交</span>
                </li>
                <li class="wb-chain__item">
                  <span class="wb-chain__code mono">WS 推送</span>
                  <span class="wb-chain__desc">提交后通知两端</span>
                </li>
              </ol>
              <p class="wb-result__body">
                统一“先订单、再司机”的加锁顺序，循环等待不成立；空闲司机筛选用 SKIP LOCKED
                跳过已锁行，不阻塞等待；WS 推送延迟到 TX COMMIT 之后，前端不会收到已回滚的“已接单”。
              </p>
              <p class="wb-result__foot">
                Driver B 拿到锁后复核订单状态，已派单则直接退出，不重复接单。
              </p>
            </div>
          </Transition>
        </div>
      </section>

      <!-- 02 LinUCB 调参 -->
      <section
        v-show="activeTab === 'linucb'"
        id="wb-panel-linucb"
        class="wb-panel"
        role="tabpanel"
        aria-label="02 LinUCB 调参"
        data-panel="linucb"
        tabindex="0"
      >
        <header class="wb-panel__head">
          <span class="wb-panel__num mono" aria-hidden="true">02</span>
          <div class="wb-panel__headings">
            <h3 class="wb-panel__title">LinUCB 调参</h3>
            <p class="wb-panel__desc">
              72 万次离线仿真里，默认 α=1.0 只带来 7.1 个百分点的均衡正确率提升；调高探索或混合反馈，把覆盖收缩拉回来。
            </p>
          </div>
          <span class="wb-panel__tag">离线仿真</span>
        </header>

        <div class="ucb-controls">
          <div class="ucb-seg" role="group" aria-label="探索系数 α">
            <button
              v-for="value in alphas"
              :key="value"
              type="button"
              class="ucb-alpha"
              :class="{ 'is-active': alpha === value && !mixed }"
              :data-alpha="value"
              :aria-pressed="alpha === value && !mixed"
              @click="chooseAlpha(value)"
            >
              α={{ value }}
            </button>
          </div>
          <button
            type="button"
            class="ucb-switch"
            role="switch"
            :aria-checked="mixed"
            data-mixed-feedback
            @click="toggleMixed"
          >
            <span class="ucb-switch__track" aria-hidden="true"><span class="ucb-switch__thumb" /></span>
            <span class="ucb-switch__label">混合反馈</span>
            <span class="ucb-switch__hint">专项 + 错题</span>
          </button>
        </div>

        <div class="ucb-results" data-ucb-results :data-ucb-active="ucbActiveKey">
          <article
            v-for="card in ucbCards"
            :key="card.key"
            class="ucb-result"
            :class="{ 'is-active': ucbActiveKey === card.key }"
            :data-ucb-result="card.key"
            :data-active="ucbActiveKey === card.key ? 'true' : 'false'"
          >
            <p class="ucb-result__label">{{ card.label }}</p>
            <p class="ucb-result__value">{{ card.value }}</p>
            <p class="ucb-result__verdict">{{ card.verdict }}</p>
          </article>
        </div>

        <p class="ucb-current" data-ucb-current aria-live="polite">{{ ucbCurrent }}</p>

        <div class="ucb-chart">
          <div class="ucb-chart__head">
            <div>
              <h4 class="wb-subtitle">章节选择分布</h4>
              <p class="ucb-chart__meta">DS01–DS08 · 强度示意</p>
            </div>
            <button type="button" class="wb-btn wb-btn--ghost" data-ucb-run @click="rerunUcb">
              <RefreshCw :size="13" aria-hidden="true" />
              <span>重跑仿真</span>
            </button>
          </div>
          <ol
            :key="ucbRun"
            class="ucb-bars"
            :class="{ 'is-mixed': mixed }"
            aria-label="DS01 至 DS08 章节选择强度示意"
          >
            <li v-for="(bar, index) in barList" :key="bar.chapter" class="ucb-bar" :data-chapter="bar.chapter">
              <span class="ucb-bar__track">
                <span
                  class="ucb-bar__fill"
                  :style="{ height: `${bar.height}%`, animationDelay: `${index * 45}ms` }"
                />
              </span>
              <span class="ucb-bar__label mono">{{ bar.chapter }}</span>
            </li>
          </ol>
          <p class="ucb-caption">
            柱高为章节选择强度的机制示意（非逐章实测导出）；数值结论来自 72 万次离线仿真，页面不重算模型。
          </p>
          <p class="sr-only" role="status" aria-live="polite">{{ ucbStatus }}</p>
        </div>
      </section>

      <!-- 03 AI 3s 熔断 -->
      <section
        v-show="activeTab === 'fallback'"
        id="wb-panel-fallback"
        class="wb-panel"
        role="tabpanel"
        aria-label="03 AI 3s 熔断"
        data-panel="fallback"
        :data-ai-state="aiPhase"
        tabindex="0"
      >
        <header class="wb-panel__head">
          <span class="wb-panel__num mono" aria-hidden="true">03</span>
          <div class="wb-panel__headings">
            <h3 class="wb-panel__title">AI 3s 熔断</h3>
            <p class="wb-panel__desc">
              DeepSeek 只做排序建议，入参只有序号、票价、耗时、余票；3 秒不返回就切本地确定性比较，不自动重试。
            </p>
          </div>
          <span class="wb-panel__tag">班线推荐</span>
        </header>

        <div class="wb-toolbar">
          <button
            type="button"
            class="wb-switch"
            role="switch"
            :aria-checked="injectFault"
            data-fault-toggle
            :disabled="aiPhase === 'running'"
            @click="toggleFault"
          >
            <span class="wb-switch__track" aria-hidden="true"><span class="wb-switch__thumb" /></span>
            <span class="wb-switch__label">注入 DeepSeek 超时</span>
            <span class="wb-switch__hint">模拟 3 秒无响应</span>
          </button>
          <div class="wb-actions">
            <button
              type="button"
              class="wb-btn wb-btn--primary"
              data-ai-run
              :disabled="aiPhase === 'running'"
              :aria-busy="aiPhase === 'running'"
              @click="runAi"
            >
              <Send :size="13" aria-hidden="true" />
              <span>发起班线推荐</span>
            </button>
            <button
              type="button"
              class="wb-btn wb-btn--ghost"
              data-ai-stop
              :disabled="aiPhase !== 'running'"
              @click="stopAi"
            >
              <Square :size="12" aria-hidden="true" />
              <span>停止</span>
            </button>
            <button
              type="button"
              class="wb-btn wb-btn--ghost"
              data-ai-replay
              :disabled="!canReplayAi"
              @click="runAi"
            >
              <RotateCcw :size="13" aria-hidden="true" />
              <span>重播</span>
            </button>
          </div>
        </div>

        <p class="wb-status" data-ai-status>{{ aiStatus }}</p>

        <div class="ai-timer" :class="`is-${timerTone}`">
          <div class="ai-timer__head">
            <span class="ai-timer__label">响应计时</span>
            <span class="ai-timer__value">
              <span class="mono" data-ai-elapsed>{{ elapsedText }}</span>
              <span class="ai-timer__limit"> / 3.0s</span>
            </span>
          </div>
          <div
            class="ai-timer__track"
            role="progressbar"
            aria-label="模型响应等待计时"
            aria-valuemin="0"
            aria-valuemax="3"
            :aria-valuenow="Number((elapsedMs / 1000).toFixed(1))"
            :aria-valuetext="elapsedText"
          >
            <span class="ai-timer__fill" :style="{ width: `${timerPercent}%` }" />
          </div>
        </div>

        <div class="wb-result-wrap" aria-live="polite">
          <Transition name="wb-result">
            <div v-if="aiPhase === 'model'" class="wb-result wb-result--ok" data-ai-result="model">
              <p class="wb-result__head">
                <CircleCheck :size="16" aria-hidden="true" />
                <strong>MODEL · 模型排序</strong>
                <code class="wb-result__code mono">{{ elapsedText }}</code>
              </p>
              <p class="wb-result__body">
                DeepSeek 在超时前返回排序建议，来源标记为 MODEL；结果只作为建议，不占座、不越过预订事务的余票校验。
              </p>
            </div>
            <div
              v-else-if="aiPhase === 'fallback'"
              class="wb-result wb-result--danger"
              data-ai-result="fallback"
            >
              <p class="wb-result__head">
                <AlertTriangle :size="16" aria-hidden="true" />
                <strong>FALLBACK · 本地确定性比较</strong>
                <code class="wb-result__code mono">3.0s</code>
              </p>
              <p class="wb-result__body">
                等待满 3.0 秒仍无响应，关闭自动重试并熔断：改走本地按价格、耗时、余票的确定性比较；推荐照常可用，不占座。
              </p>
            </div>
            <div
              v-else-if="aiPhase === 'stopped'"
              class="wb-result wb-result--neutral"
              data-ai-result="stopped"
            >
              <p class="wb-result__head">
                <CircleStop :size="16" aria-hidden="true" />
                <strong>已停止</strong>
                <code class="wb-result__code mono">{{ elapsedText }}</code>
              </p>
              <p class="wb-result__body">
                计时停在 {{ elapsedText }}，未触发熔断；点“重播”或“发起班线推荐”重新开始。
              </p>
            </div>
          </Transition>
        </div>

        <div class="wb-json-block">
          <p class="wb-json-head">
            <span class="wb-subtitle">脱敏入参</span>
            <span class="wb-json-meta mono">仅 idx / price / duration / seats</span>
          </p>
          <pre class="wb-json" data-ai-input><code>{{ aiInputJson }}</code></pre>
          <p class="wb-caption">脱敏入参：仅临时序号与班次客观字段，不含用户资料、联系方式与真实线路名。</p>
        </div>
      </section>
    </div>

    <footer class="wb-foot">纯前端实时演示 · 机制与数值源自真实仓库源码与离线仿真</footer>
  </section>
</template>

<style scoped>
/* ============================================================
 * 深炭黑工作台（浅/深主题下均保持深色，像一块嵌入页面的调试面板）
 * ============================================================ */
.workbench {
  --wb-bg: #1a1815;
  --wb-bar: #111110;
  --wb-elev: #221f1b;
  --wb-line: rgba(243, 239, 232, 0.13);
  --wb-line-strong: rgba(243, 239, 232, 0.26);
  --wb-ink: #f3efe8;
  --wb-ink-soft: #cfc9bd;
  --wb-ink-muted: #a09a8e;
  --wb-pine: #7cc3a4;
  --wb-pine-bg: rgba(110, 184, 155, 0.12);
  --wb-pine-line: rgba(110, 184, 155, 0.4);
  --wb-amber: #e0b15c;
  --wb-amber-bg: rgba(224, 177, 92, 0.12);
  --wb-amber-line: rgba(224, 177, 92, 0.42);
  --wb-danger: #e9a08b;
  --wb-danger-bg: rgba(190, 89, 66, 0.16);
  --wb-danger-line: rgba(233, 160, 139, 0.45);

  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  border-radius: var(--radius-lg, 10px);
  border: 1px solid var(--wb-line);
  background-color: var(--wb-bg);
  color: var(--wb-ink);
  box-shadow:
    0 1px 2px rgba(25, 24, 21, 0.2),
    0 18px 40px -28px rgba(25, 24, 21, 0.55);
  scroll-margin-top: 5rem;
  -webkit-font-smoothing: antialiased;
}

.workbench :focus-visible {
  outline: 2px solid var(--wb-pine);
  outline-offset: 2px;
}

/* 顶栏 */
.wb-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  min-height: 34px;
  padding: 0 1rem;
  background-color: var(--wb-bar);
  border-bottom: 1px solid var(--wb-line);
  font-family: var(--font-mono);
  font-size: 0.625rem;
  letter-spacing: 0.14em;
  color: var(--wb-ink-muted);
  white-space: nowrap;
}

.wb-live {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--wb-ink-soft);
  font-weight: 500;
}

.wb-live__dot {
  display: inline-block;
  font-size: 0.5rem;
  line-height: 1;
  color: var(--wb-pine);
  transform-origin: center;
  animation: wb-breathe 2.4s ease-in-out infinite;
}

@keyframes wb-breathe {
  0%,
  100% {
    opacity: 0.32;
    transform: scale(0.82);
  }
  50% {
    opacity: 1;
    transform: scale(1.18);
  }
}

.wb-bar__meta {
  overflow: hidden;
  text-overflow: ellipsis;
  letter-spacing: 0.08em;
}

/* 主体 */
.wb-body {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  padding: 1.15rem 1.15rem 1.25rem;
  min-width: 0;
}

.wb-head {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}

.wb-eyebrow {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.625rem;
  letter-spacing: 0.14em;
  color: var(--wb-ink-muted);
}

.wb-title {
  margin: 0;
  font-size: 1.0625rem;
  font-weight: var(--font-weight-semibold, 600);
  letter-spacing: -0.01em;
  line-height: 1.4;
  color: var(--wb-ink);
}

/* SlidingPill 深色适配（覆盖其语义色，保证浅/深主题下控件与工作台一致） */
.wb-tabs {
  display: flex;
  min-width: 0;
}

.wb-tabs :deep(.sliding-pill) {
  background-color: rgba(243, 239, 232, 0.06) !important;
  border-color: var(--wb-line) !important;
}

.wb-tabs :deep(.sliding-pill__item) {
  color: var(--wb-ink-muted);
}

.wb-tabs :deep(.sliding-pill__item:not(.is-active):hover) {
  color: var(--wb-ink);
  background-color: rgba(243, 239, 232, 0.07);
}

.wb-tabs :deep(.sliding-pill--accent .sliding-pill__indicator) {
  background-color: var(--wb-pine);
  box-shadow: none;
}

.wb-tabs :deep(.sliding-pill--accent .sliding-pill__item.is-active) {
  color: #14120f;
}

.wb-tabs :deep(.sliding-pill__item:focus-visible) {
  outline-color: var(--wb-pine);
}

.wb-tabs :deep(.sliding-pill--accent .sliding-pill__item.is-active:focus-visible) {
  outline-color: #14120f;
}

/* 面板 */
.wb-panel {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  min-width: 0;
  padding: 1rem;
  border: 1px solid var(--wb-line);
  border-radius: var(--radius-md, 8px);
  background-color: rgba(243, 239, 232, 0.025);
}

.wb-panel__head {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  flex-wrap: wrap;
  min-width: 0;
}

.wb-panel__num {
  flex: none;
  padding-top: 0.15rem;
  font-size: 0.6875rem;
  letter-spacing: 0.1em;
  color: var(--wb-pine);
}

.wb-panel__headings {
  display: flex;
  flex: 1 1 12rem;
  flex-direction: column;
  gap: 0.3rem;
  min-width: 0;
}

.wb-panel__title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: var(--font-weight-semibold, 600);
  letter-spacing: 0;
  line-height: 1.4;
  color: var(--wb-ink);
}

.wb-panel__desc {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.68;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

.wb-panel__tag {
  flex: none;
  padding: 3px 8px;
  border: 1px solid var(--wb-line);
  border-radius: 999px;
  background-color: rgba(243, 239, 232, 0.06);
  font-family: var(--font-mono);
  font-size: 0.625rem;
  letter-spacing: 0.08em;
  color: var(--wb-ink-soft);
  white-space: nowrap;
}

.wb-subtitle {
  margin: 0;
  font-size: 0.75rem;
  font-weight: var(--font-weight-medium, 500);
  letter-spacing: 0.01em;
  color: var(--wb-ink-soft);
}

/* 工具条 / 按钮 */
.wb-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
  flex-wrap: wrap;
  min-width: 0;
}

.wb-actions {
  display: flex;
  gap: 0.45rem;
  flex-wrap: wrap;
  min-width: 0;
}

.wb-seg,
.ucb-seg {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  background-color: var(--wb-bar);
  border: 1px solid var(--wb-line);
  border-radius: 7px;
}

.wb-seg__btn,
.ucb-alpha {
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
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--transition-fast, 140ms ease),
    color var(--transition-fast, 140ms ease);
  -webkit-appearance: none;
  appearance: none;
}

.ucb-alpha {
  font-family: var(--font-mono);
  font-size: 0.6875rem;
}

.wb-seg__btn:hover,
.ucb-alpha:hover {
  color: var(--wb-ink);
}

.wb-seg__btn.is-active {
  background-color: rgba(243, 239, 232, 0.12);
  color: var(--wb-ink);
}

.ucb-alpha.is-active {
  background-color: var(--wb-pine);
  color: #14120f;
}

.wb-btn {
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

.wb-btn:active:not(:disabled) {
  transform: scale(0.97);
}

.wb-btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.wb-btn--primary {
  background-color: var(--wb-pine);
  color: #14120f;
}

.wb-btn--primary:hover:not(:disabled) {
  background-color: #90d0b4;
}

.wb-btn--ghost {
  background-color: transparent;
  border-color: var(--wb-line-strong);
  color: var(--wb-ink-soft);
}

.wb-btn--ghost:hover:not(:disabled) {
  background-color: rgba(243, 239, 232, 0.06);
  color: var(--wb-ink);
}

.wb-status {
  margin: 0;
  min-height: 1.1em;
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  letter-spacing: 0.01em;
  color: var(--wb-ink-muted);
}

/* 结果卡 */
.wb-result-wrap {
  min-width: 0;
}

.wb-result {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.75rem 0.85rem;
  border: 1px solid var(--wb-line);
  border-radius: 7px;
  background-color: rgba(243, 239, 232, 0.03);
  min-width: 0;
}

.wb-result--danger {
  border-color: var(--wb-danger-line);
  background-color: var(--wb-danger-bg);
}

.wb-result--ok {
  border-color: var(--wb-pine-line);
  background-color: var(--wb-pine-bg);
}

.wb-result--neutral {
  border-color: var(--wb-line-strong);
  background-color: rgba(243, 239, 232, 0.04);
}

.wb-result__head {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  flex-wrap: wrap;
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.45;
  color: var(--wb-ink);
}

.wb-result__head svg {
  flex: none;
}

.wb-result--danger .wb-result__head {
  color: var(--wb-danger);
}

.wb-result--ok .wb-result__head {
  color: var(--wb-pine);
}

.wb-result__code {
  margin-left: auto;
  padding: 2px 6px;
  border: 1px solid currentColor;
  border-radius: 3px;
  font-family: var(--font-mono);
  font-size: 0.625rem;
  letter-spacing: 0.06em;
  opacity: 0.82;
  white-space: nowrap;
}

.wb-result__body {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.72;
  color: var(--wb-ink-soft);
  overflow-wrap: anywhere;
}

.wb-result__foot {
  margin: 0;
  font-size: 0.6875rem;
  line-height: 1.62;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

.wb-result-enter-active,
.wb-result-leave-active {
  transition:
    opacity 220ms ease,
    transform 220ms var(--ease-spring-soft, ease);
}

.wb-result-enter-from,
.wb-result-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

/* 01 时序轨 */
.lock-track {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.lock-step {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.28rem;
  min-width: 0;
  padding: 0.6rem 0.55rem;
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
  box-shadow: 0 6px 16px -12px rgba(0, 0, 0, 0.7);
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

.lock-step:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 1.15rem;
  right: -0.5rem;
  width: 0.5rem;
  height: 1px;
  background-color: var(--wb-line-strong);
}

.lock-step__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.3rem;
  min-width: 0;
}

.lock-step__num {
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
  letter-spacing: 0.05em;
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
  font-size: 0.6875rem;
  letter-spacing: 0.02em;
  color: var(--wb-ink-muted);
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
  font-size: 0.6875rem;
  color: var(--wb-ink);
}

.lock-step__note {
  margin: 0;
  font-size: 0.6875rem;
  line-height: 1.55;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

/* 确定性提交链 */
.wb-chain {
  display: flex;
  align-items: stretch;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin: 0.1rem 0;
  padding: 0;
  list-style: none;
}

.wb-chain__item {
  display: inline-flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.32rem;
  padding: 0.3rem 0.5rem;
  border: 1px solid var(--wb-pine-line);
  border-radius: 5px;
  background-color: rgba(20, 18, 15, 0.35);
  animation: wb-chain-in 320ms var(--ease-spring-soft, ease) both;
}

.wb-chain__item:nth-child(2) {
  animation-delay: 100ms;
}

.wb-chain__item:nth-child(3) {
  animation-delay: 200ms;
}

.wb-chain__item:not(:last-child)::after {
  content: '→';
  color: var(--wb-ink-muted);
  font-size: 0.625rem;
}

.wb-chain__code {
  font-family: var(--font-mono);
  font-size: 0.625rem;
  letter-spacing: 0.05em;
  color: var(--wb-pine);
  white-space: nowrap;
}

.wb-chain__desc {
  font-size: 0.625rem;
  color: var(--wb-ink-muted);
}

@keyframes wb-chain-in {
  from {
    opacity: 0;
    transform: translateY(3px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 02 LinUCB */
.ucb-controls {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  flex-wrap: wrap;
  min-width: 0;
}

.ucb-switch,
.wb-switch {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 34px;
  max-width: 100%;
  padding: 0.3rem 0.6rem;
  border: 1px solid var(--wb-line);
  border-radius: 7px;
  background-color: rgba(243, 239, 232, 0.03);
  color: var(--wb-ink-soft);
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: var(--font-weight-regular, 400);
  line-height: 1.3;
  text-align: left;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
}

.ucb-switch:disabled,
.wb-switch:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ucb-switch__track,
.wb-switch__track {
  position: relative;
  flex: none;
  width: 28px;
  height: 16px;
  border-radius: 999px;
  background-color: rgba(243, 239, 232, 0.16);
  transition: background-color 180ms ease;
}

.ucb-switch__thumb,
.wb-switch__thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background-color: var(--wb-ink-soft);
  transition:
    transform 180ms var(--ease-spring, ease),
    background-color 180ms ease;
}

.ucb-switch[aria-checked='true'] .ucb-switch__track,
.wb-switch[aria-checked='true'] .wb-switch__track {
  background-color: var(--wb-amber);
}

.ucb-switch[aria-checked='true'] .ucb-switch__thumb,
.wb-switch[aria-checked='true'] .wb-switch__thumb {
  transform: translateX(12px);
  background-color: #14120f;
}

.ucb-switch__label,
.wb-switch__label {
  white-space: nowrap;
}

.ucb-switch__hint,
.wb-switch__hint {
  font-size: 0.625rem;
  color: var(--wb-ink-muted);
  white-space: nowrap;
}

.ucb-results {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.55rem;
}

.ucb-result {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 0;
  padding: 0.65rem 0.7rem;
  border: 1px solid var(--wb-line);
  border-radius: 7px;
  background-color: rgba(243, 239, 232, 0.025);
  opacity: 0.62;
  transition:
    opacity 180ms ease,
    border-color 180ms ease,
    background-color 180ms ease,
    transform 180ms var(--ease-spring-soft, ease);
}

.ucb-result.is-active {
  opacity: 1;
  border-color: var(--wb-pine-line);
  background-color: var(--wb-pine-bg);
  transform: translateY(-1px);
}

.ucb-result__label {
  margin: 0;
  font-size: 0.625rem;
  line-height: 1.45;
  letter-spacing: 0.02em;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

.ucb-result__value {
  margin: 0;
  font-family: var(--font-mono);
  font-size: clamp(0.95rem, 0.82rem + 0.55vw, 1.2rem);
  font-weight: var(--font-weight-medium, 500);
  line-height: 1.25;
  letter-spacing: -0.02em;
  color: var(--wb-ink);
  font-variant-numeric: tabular-nums;
}

.ucb-result.is-active .ucb-result__value {
  color: var(--wb-pine);
}

.ucb-result__verdict {
  margin: 0;
  font-size: 0.6875rem;
  line-height: 1.45;
  color: var(--wb-ink-soft);
}

.ucb-current {
  margin: 0;
  padding: 0.6rem 0.7rem;
  border-left: 2px solid var(--wb-pine);
  border-radius: 0 6px 6px 0;
  background-color: rgba(243, 239, 232, 0.03);
  font-size: 0.75rem;
  line-height: 1.72;
  color: var(--wb-ink-soft);
  overflow-wrap: anywhere;
}

.ucb-chart {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  min-width: 0;
  padding: 0.7rem 0.75rem 0.65rem;
  border: 1px solid var(--wb-line);
  border-radius: 7px;
  background-color: rgba(243, 239, 232, 0.02);
}

.ucb-chart__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.ucb-chart__meta {
  margin: 2px 0 0;
  font-family: var(--font-mono);
  font-size: 0.625rem;
  letter-spacing: 0.06em;
  color: var(--wb-ink-muted);
}

.ucb-bars {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  align-items: end;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ucb-bar {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 5px;
  min-width: 0;
}

.ucb-bar__track {
  position: relative;
  height: 86px;
  border-bottom: 1px solid var(--wb-line);
  border-radius: 3px 3px 0 0;
  background-color: rgba(243, 239, 232, 0.045);
  overflow: hidden;
}

.ucb-bar__fill {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  display: block;
  border-radius: 3px 3px 0 0;
  background-color: var(--wb-pine);
  opacity: 0.9;
  transform-origin: bottom;
  animation: wb-bar-grow 550ms var(--ease-spring-soft, ease) both;
}

.ucb-bars.is-mixed .ucb-bar__fill {
  background-color: var(--wb-amber);
}

.ucb-bar__label {
  font-size: 0.5625rem;
  line-height: 1.4;
  letter-spacing: 0.02em;
  text-align: center;
  color: var(--wb-ink-muted);
}

.ucb-caption {
  margin: 0;
  font-size: 0.6875rem;
  line-height: 1.62;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

@keyframes wb-bar-grow {
  from {
    transform: scaleY(0.08);
    opacity: 0.35;
  }
  to {
    transform: scaleY(1);
    opacity: 0.9;
  }
}

/* 03 AI 熔断 */
.ai-timer {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  padding: 0.65rem 0.75rem;
  border: 1px solid var(--wb-line);
  border-radius: 7px;
  background-color: rgba(243, 239, 232, 0.025);
}

.ai-timer__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
}

.ai-timer__label {
  font-size: 0.6875rem;
  letter-spacing: 0.02em;
  color: var(--wb-ink-muted);
}

.ai-timer__value {
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  letter-spacing: 0.02em;
  color: var(--wb-ink);
  font-variant-numeric: tabular-nums;
}

.ai-timer__limit {
  font-size: 0.6875rem;
  color: var(--wb-ink-muted);
}

.ai-timer__track {
  position: relative;
  height: 6px;
  border-radius: 999px;
  background-color: rgba(243, 239, 232, 0.09);
  overflow: hidden;
}

.ai-timer__fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background-color: var(--wb-pine);
  transition:
    width 120ms linear,
    background-color 200ms ease;
}

.ai-timer.is-amber .ai-timer__fill {
  background-color: var(--wb-amber);
}

.ai-timer.is-danger .ai-timer__fill {
  background-color: var(--wb-danger);
}

.ai-timer.is-neutral .ai-timer__fill {
  background-color: var(--wb-ink-muted);
}

/* 脱敏入参 JSON */
.wb-json-block {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  min-width: 0;
}

.wb-json-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin: 0;
}

.wb-json-meta {
  font-family: var(--font-mono);
  font-size: 0.625rem;
  letter-spacing: 0.02em;
  color: var(--wb-ink-muted);
}

.wb-json {
  margin: 0;
  max-width: 100%;
  padding: 0.65rem 0.7rem;
  border: 1px solid var(--wb-line);
  border-radius: 7px;
  background-color: var(--wb-bar);
  color: var(--wb-ink-soft);
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  line-height: 1.68;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.wb-json code {
  font-family: inherit;
}

.wb-caption {
  margin: 0;
  font-size: 0.6875rem;
  line-height: 1.62;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

/* 注脚 */
.wb-foot {
  margin: 0;
  padding: 0.6rem 1.15rem 0.75rem;
  border-top: 1px solid var(--wb-line);
  font-size: 0.6875rem;
  line-height: 1.6;
  letter-spacing: 0.01em;
  color: var(--wb-ink-muted);
  overflow-wrap: anywhere;
}

/* ============================================================
 * 响应式：375 / 768 / 1280 均不横向溢出
 * ============================================================ */
@media (max-width: 979px) {
  .lock-track {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .lock-step:not(:last-child)::after {
    display: none;
  }
}

@media (max-width: 639px) {
  .lock-track {
    grid-template-columns: minmax(0, 1fr);
  }

  .ucb-results {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 479px) {
  .wb-body {
    padding: 0.95rem 0.85rem 1.05rem;
    gap: 0.75rem;
  }

  .wb-panel {
    padding: 0.8rem 0.7rem;
    gap: 0.7rem;
  }

  .wb-bar {
    padding: 0 0.85rem;
    letter-spacing: 0.1em;
  }

  .wb-toolbar {
    align-items: stretch;
  }

  .wb-actions {
    width: 100%;
  }

  .wb-seg,
  .ucb-seg {
    max-width: 100%;
  }

  .wb-switch__hint {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wb-live__dot,
  .ucb-bar__fill,
  .wb-chain__item {
    animation: none !important;
  }

  .ucb-bar__fill {
    opacity: 0.9;
    transform: none;
  }

  .wb-chain__item {
    opacity: 1;
    transform: none;
  }

  .wb-live__dot {
    opacity: 0.8;
    transform: none;
  }

  .lock-step,
  .ucb-result,
  .wb-btn,
  .wb-result-enter-active,
  .wb-result-leave-active,
  .ai-timer__fill,
  .ucb-switch__track,
  .ucb-switch__thumb,
  .wb-switch__track,
  .wb-switch__thumb {
    transition: none !important;
  }

  .wb-result-enter-from,
  .wb-result-leave-to {
    opacity: 1;
    transform: none;
  }

  .wb-btn:active:not(:disabled) {
    transform: none;
  }

  .lock-step.is-current {
    transform: none;
  }

  .ucb-result.is-active {
    transform: none;
  }
}

@media print {
  .workbench {
    display: none !important;
  }
}
</style>
