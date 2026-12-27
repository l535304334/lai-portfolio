<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import SlidingPill from '@/components/common/SlidingPill.vue'
import type { PillItem } from '@/components/common/SlidingPill.vue'
import { isDemoKind, LAB_STATUS_LABELS, type DemoKind, type LabStatus } from '@/types/demo'
import LockOrderLab from './workbench/LockOrderLab.vue'
import LinucbLab from './workbench/LinucbLab.vue'
import CircuitBreakerLab from './workbench/CircuitBreakerLab.vue'
import OfflineSandboxLab from './workbench/OfflineSandboxLab.vue'

type AiState = 'idle' | 'model' | 'fallback'

interface PanelCopy {
  num: string
  title: string
  desc: string
  tag: string
}

const props = defineProps<{
  modelValue: DemoKind
}>()

const emit = defineEmits<{
  'update:modelValue': [value: DemoKind]
}>()

const rootRef = ref<HTMLElement | null>(null)

const tabs: PillItem[] = [
  { value: 'lock', label: '01 并发锁序' },
  { value: 'linucb', label: '02 LinUCB' },
  { value: 'fallback', label: '03 AI 熔断' },
  { value: 'sandbox', label: '04 离线沙箱' },
]

const PANELS: Record<DemoKind, PanelCopy> = {
  lock: {
    num: '01',
    title: '并发锁序',
    desc: '两笔事务抢同一单：加锁顺序相反会死锁；统一“先订单、再司机”并跳过已锁行，把冲突挡在事务外。',
    tag: '派单抢单',
  },
  linucb: {
    num: '02',
    title: 'LinUCB 习题推荐',
    desc: '72 万次离线仿真里，默认 α=1.0 只带来 7.1 个百分点的均衡正确率提升；调高探索或混合反馈，把覆盖收缩拉回来。',
    tag: '离线仿真',
  },
  fallback: {
    num: '03',
    title: 'AI 3s 熔断',
    desc: 'DeepSeek 只做排序建议，入参只有序号、票价、耗时、余票；3 秒不返回就切本地确定性比较，不自动重试。',
    tag: '班线推荐',
  },
  sandbox: {
    num: '04',
    title: '离线沙箱',
    desc: '六种导入全当不可信输入：ZIP 穿越、体积炸弹、XXE 被 4 层安全闸门逐层拦截，合法 5,909 题题库正常入库。',
    tag: '离线导入',
  },
}

const statuses = reactive<Record<DemoKind, LabStatus>>({
  lock: 'idle',
  linucb: 'idle',
  fallback: 'idle',
  sandbox: 'idle',
})

const aiState = ref<AiState>('idle')

const activeTab = computed<DemoKind>(() => props.modelValue)
const panel = computed<PanelCopy>(() => PANELS[activeTab.value])
const status = computed<LabStatus>(() => statuses[activeTab.value])
const panelTitleId = computed(() => `wb-panel-title-${activeTab.value}`)

function onTabChange(value: string): void {
  if (!isDemoKind(value) || value === props.modelValue) return
  emit('update:modelValue', value)
}

function tagDemoTabs(): void {
  const root = rootRef.value
  if (!root) return
  for (const el of root.querySelectorAll<HTMLElement>('.wb-tabs .sliding-pill__item')) {
    const value = el.dataset.value
    if (value) el.setAttribute('data-demo-tab', value)
  }
}

function onLockStatus(value: LabStatus): void {
  statuses.lock = value
}

function onLinucbStatus(value: LabStatus): void {
  statuses.linucb = value
}

function onFallbackStatus(value: LabStatus): void {
  statuses.fallback = value
}

function onOfflineStatus(value: LabStatus): void {
  statuses.sandbox = value
}

function onAiState(value: AiState): void {
  aiState.value = value
}

watch(
  () => props.modelValue,
  (kind) => {
    statuses[kind] = 'idle'
    if (kind === 'fallback') aiState.value = 'idle'
    void nextTick(tagDemoTabs)
  },
)

onMounted(() => {
  tagDemoTabs()
  void nextTick(tagDemoTabs)
})
</script>

<template>
  <section
    id="workbench"
    ref="rootRef"
    class="workbench no-print instrument-frame"
    data-workbench
    aria-labelledby="workbench-title"
  >
    <div class="wb-bar">
      <span class="wb-live">
        <span class="wb-live__dot" aria-hidden="true" />
        LAB 01–04 // LIVE INSTRUMENT
      </span>
      <span
        class="wb-status"
        :data-status="status"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <span class="wb-status__dot" aria-hidden="true" />
        <span class="wb-status__label">{{ LAB_STATUS_LABELS[status] }}</span>
      </span>
    </div>

    <div class="wb-body">
      <div class="wb-headrow">
        <header class="wb-head">
          <p class="wb-eyebrow">交互式机制演示</p>
          <h2 id="workbench-title" class="wb-title">可注射故障的工程实证台</h2>
        </header>
        <div class="wb-tabs">
          <SlidingPill
            :model-value="modelValue"
            :items="tabs"
            aria-label="工程实证台实验室"
            size="md"
            tone="accent"
            role="tablist"
            panel-prefix="wb-panel-"
            @update:model-value="onTabChange"
          />
        </div>
      </div>

      <div class="wb-stage">
        <section
          :id="`wb-panel-${activeTab}`"
          class="wb-panel dot-grid"
          role="tabpanel"
          :aria-labelledby="panelTitleId"
          :data-panel="activeTab"
          :data-ai-state="activeTab === 'fallback' ? aiState : undefined"
          tabindex="0"
        >
          <header class="wb-panel__head">
            <span class="wb-panel__num mono" aria-hidden="true">{{ panel.num }}</span>
            <div class="wb-panel__headings">
              <h3 :id="panelTitleId" class="wb-panel__title">{{ panel.title }}</h3>
              <p class="wb-panel__desc">{{ panel.desc }}</p>
            </div>
            <span class="wb-panel__tag">{{ panel.tag }}</span>
          </header>

          <LockOrderLab v-if="activeTab === 'lock'" @status="onLockStatus" />
          <LinucbLab v-else-if="activeTab === 'linucb'" @status="onLinucbStatus" />
          <CircuitBreakerLab
            v-else-if="activeTab === 'fallback'"
            @status="onFallbackStatus"
            @ai-state="onAiState"
          />
          <OfflineSandboxLab v-else @status="onOfflineStatus" />
        </section>
      </div>
    </div>

    <footer class="wb-foot">
      本地纯前端实时演算 · 零外部请求 · 机制与数值源自真实仓库源码与离线仿真记录
    </footer>
  </section>
</template>

<style scoped>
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
  --color-dot: rgba(243, 239, 232, 0.075);
  --color-mark: rgba(243, 239, 232, 0.32);

  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  border: 1px solid var(--wb-line-strong);
  border-radius: var(--radius-lg, 10px);
  background-color: var(--wb-bg);
  color: var(--wb-ink);
  box-shadow:
    0 1px 2px rgba(25, 24, 21, 0.2),
    0 18px 40px -28px rgba(25, 24, 21, 0.55);
  scroll-margin-top: 5rem;
  -webkit-font-smoothing: antialiased;
}

.wb-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.45rem 0.75rem;
  min-height: 34px;
  padding: 0.4rem 1rem;
  background-color: var(--wb-bar);
  border-bottom: 1px solid var(--wb-line);
  font-family: var(--font-mono);
  font-size: 0.625rem;
  font-weight: var(--font-weight-medium, 500);
  line-height: 1.3;
  letter-spacing: 0.12em;
  color: var(--wb-ink-soft);
  text-transform: uppercase;
}

.wb-live {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-width: 0;
  white-space: nowrap;
}

.wb-live__dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--wb-amber);
  box-shadow: 0 0 0 3px rgba(224, 177, 92, 0.14);
}

.wb-status {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  flex: none;
  padding: 2px 8px;
  border: 1px solid var(--wb-line);
  border-radius: 999px;
  font-size: 0.625rem;
  letter-spacing: 0.04em;
  color: var(--wb-ink-soft);
  white-space: nowrap;
}

.wb-status__dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background-color: var(--wb-ink-muted);
  transition: background-color 180ms ease;
}

.wb-status__label {
  transition: color 180ms ease;
}

.wb-status[data-status='running'] .wb-status__dot {
  background-color: var(--wb-amber);
  animation: wb-status-breathe 1.3s ease-in-out infinite;
}

.wb-status[data-status='running'] .wb-status__label {
  color: var(--wb-amber);
}

.wb-status[data-status='blocked'] .wb-status__dot,
.wb-status[data-status='tripped'] .wb-status__dot {
  background-color: var(--wb-danger);
}

.wb-status[data-status='blocked'] .wb-status__label,
.wb-status[data-status='tripped'] .wb-status__label {
  color: var(--wb-danger);
}

.wb-status[data-status='committed'] .wb-status__dot {
  background-color: var(--wb-pine);
}

.wb-status[data-status='committed'] .wb-status__label {
  color: var(--wb-pine);
}

@keyframes wb-status-breathe {
  0%,
  100% {
    opacity: 0.45;
  }
  50% {
    opacity: 1;
  }
}

.wb-body {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  min-width: 0;
  padding: 1.1rem 1.15rem 1.2rem;
}

.wb-headrow {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.55rem 0.9rem;
  min-width: 0;
}

.wb-head {
  display: flex;
  flex: 1 1 18rem;
  flex-direction: column;
  gap: 0.22rem;
  min-width: 0;
}

.wb-eyebrow {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.625rem;
  font-weight: var(--font-weight-medium, 500);
  line-height: 1.4;
  letter-spacing: 0.12em;
  color: var(--wb-amber);
}

.wb-title {
  margin: 0;
  font-size: clamp(1.05rem, 0.9rem + 0.7vw, 1.35rem);
  font-weight: var(--font-weight-semibold, 600);
  letter-spacing: -0.01em;
  line-height: 1.35;
  color: var(--wb-ink);
  overflow-wrap: anywhere;
}

.wb-tabs {
  display: flex;
  flex: 0 1 auto;
  justify-content: flex-end;
  min-width: 0;
  max-width: 100%;
}

/* SlidingPill 深色仪器适配：暖铜指示条、墨色文字 */
.wb-tabs :deep(.sliding-pill) {
  background-color: rgba(243, 239, 232, 0.06) !important;
  border-color: var(--wb-line) !important;
  box-shadow: none;
}

.wb-tabs :deep(.sliding-pill__item) {
  color: var(--wb-ink-muted);
}

.wb-tabs :deep(.sliding-pill__item:not(.is-active):hover) {
  color: var(--wb-ink);
  background-color: rgba(243, 239, 232, 0.07);
}

.wb-tabs :deep(.sliding-pill--accent .sliding-pill__indicator) {
  background-color: var(--wb-amber);
  box-shadow: none;
}

.wb-tabs :deep(.sliding-pill--accent .sliding-pill__item.is-active) {
  color: #14120f;
}

.wb-tabs :deep(.sliding-pill__item:focus-visible) {
  outline: 2px solid var(--wb-amber);
  outline-offset: -2px;
}

.wb-tabs :deep(.sliding-pill--accent .sliding-pill__item.is-active:focus-visible) {
  outline-color: #14120f;
}

.wb-stage {
  min-width: 0;
  border: 1px solid var(--wb-line);
  border-radius: 10px;
  overflow: hidden;
}

.wb-panel {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  min-width: 0;
  padding: 1.05rem 1rem 1.1rem;
  border-radius: inherit;
  background-color: rgba(26, 24, 21, 0.72);
}

.wb-panel:focus-visible {
  outline: 2px solid var(--wb-amber);
  outline-offset: -2px;
}

.wb-panel__head {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 0.65rem;
  min-width: 0;
}

.wb-panel__num {
  flex: none;
  padding-top: 0.15rem;
  font-size: 0.6875rem;
  letter-spacing: 0.1em;
  color: var(--wb-amber);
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

@media (max-width: 979px) {
  .wb-headrow {
    align-items: stretch;
  }

  .wb-tabs {
    flex-basis: 100%;
    justify-content: flex-start;
  }

  .wb-tabs :deep(.sliding-pill) {
    width: 100%;
  }
}

@media (max-width: 479px) {
  .wb-bar {
    padding: 0.4rem 0.8rem;
    gap: 0.35rem 0.5rem;
  }

  .wb-live {
    letter-spacing: 0.08em;
  }

  .wb-body {
    gap: 0.7rem;
    padding: 0.85rem 0.75rem 0.9rem;
  }

  .wb-panel {
    gap: 0.7rem;
    padding: 0.8rem 0.7rem 0.85rem;
  }

  .wb-foot {
    padding: 0.55rem 0.8rem 0.7rem;
  }

  .wb-title {
    font-size: 1.05rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wb-status[data-status='running'] .wb-status__dot {
    animation: none;
    opacity: 1;
  }
}
</style>
