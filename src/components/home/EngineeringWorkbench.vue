<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { LAB_STATUS_LABELS, type DemoKind, type LabStatus } from '@/types/demo'
import LockOrderLab from './workbench/LockOrderLab.vue'
import LinucbLab from './workbench/LinucbLab.vue'
import CircuitBreakerLab from './workbench/CircuitBreakerLab.vue'
import OfflineSandboxLab from './workbench/OfflineSandboxLab.vue'

type AiState = 'idle' | 'model' | 'fallback'

interface PanelCopy {
  num: string
  title: string
  nameplate: string
}

interface WorkbenchTab {
  value: DemoKind
  label: string
}

const props = defineProps<{
  modelValue: DemoKind
}>()

const emit = defineEmits<{
  'update:modelValue': [value: DemoKind]
}>()

const rootRef = ref<HTMLElement | null>(null)
const lockRef = ref<InstanceType<typeof LockOrderLab> | null>(null)
const linucbRef = ref<InstanceType<typeof LinucbLab> | null>(null)
const fallbackRef = ref<InstanceType<typeof CircuitBreakerLab> | null>(null)
const sandboxRef = ref<InstanceType<typeof OfflineSandboxLab> | null>(null)

const tabs: WorkbenchTab[] = [
  { value: 'lock', label: '01 并发锁序' },
  { value: 'linucb', label: '02 LinUCB' },
  { value: 'fallback', label: '03 AI 熔断' },
  { value: 'sandbox', label: '04 离线沙箱' },
]

/** 面板内 2 行描述已收为单行等宽约束铭牌：保留机制、参数与边界，不写说明文。 */
const PANELS: Record<DemoKind, PanelCopy> = {
  lock: {
    num: '01',
    title: '并发锁序',
    nameplate: '先订单后司机 + SKIP LOCKED · 提交后再推 WS',
  },
  linucb: {
    num: '02',
    title: 'LinUCB 调参',
    nameplate: '72 万次离线仿真 · μ(墨炭) + α·σ(暖铜)',
  },
  fallback: {
    num: '03',
    title: 'AI 3s 熔断',
    nameplate: '仅传 4 字段 · 3s 超时无重试切本地',
  },
  sandbox: {
    num: '04',
    title: '离线沙箱',
    nameplate: '6 类导入全当不可信 · 4 层闸门逐层拦截',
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

function focusTab(index: number): void {
  const buttons = rootRef.value?.querySelectorAll<HTMLElement>('.wb-tab')
  buttons?.[index]?.focus()
}

function onTabClick(value: DemoKind): void {
  if (value === props.modelValue) return
  emit('update:modelValue', value)
}

/** 自研紧凑页签：方向键 / Home / End 切 Tab，roving tabindex，<640px 2×2 网格。 */
function onTabKeydown(event: KeyboardEvent, index: number): void {
  let next = index
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
    next = (index + 1) % tabs.length
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
    next = (index - 1 + tabs.length) % tabs.length
  } else if (event.key === 'Home') {
    next = 0
  } else if (event.key === 'End') {
    next = tabs.length - 1
  } else {
    return
  }
  event.preventDefault()
  const target = tabs[next]
  if (!target) return
  onTabClick(target.value)
  void nextTick(() => focusTab(next))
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

/**
 * 点火入口：首页触发键 / ?demo= / workbench:demo 事件 / 其他页面「↻ 演练」。
 * 目标 Tab 未激活时先切 Tab，等 Lab 挂载后调其 trigger()；同一 Tab 可重复点火。
 */
async function triggerDemo(kind?: DemoKind): Promise<void> {
  const target = kind ?? props.modelValue
  if (target !== props.modelValue) emit('update:modelValue', target)
  await nextTick()
  await nextTick()
  if (target === 'lock') lockRef.value?.trigger()
  else if (target === 'linucb') linucbRef.value?.trigger()
  else if (target === 'fallback') fallbackRef.value?.trigger()
  else sandboxRef.value?.trigger()
}

watch(
  () => props.modelValue,
  (kind) => {
    statuses[kind] = 'idle'
    if (kind === 'fallback') aiState.value = 'idle'
  },
)

defineExpose({ triggerDemo })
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
        LAB 01–04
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
        <h2 id="workbench-title" class="wb-title">工程实证台</h2>
        <div class="wb-tabs" role="tablist" aria-label="工程实证台实验室">
          <button
            v-for="(tab, index) in tabs"
            :id="`wb-tab-${tab.value}`"
            :key="tab.value"
            type="button"
            role="tab"
            class="wb-tab sliding-pill__item"
            :class="{ 'is-active': activeTab === tab.value }"
            :data-demo-tab="tab.value"
            :data-value="tab.value"
            :aria-selected="activeTab === tab.value"
            :aria-controls="`wb-panel-${tab.value}`"
            :tabindex="activeTab === tab.value ? 0 : -1"
            @click="onTabClick(tab.value)"
            @keydown="onTabKeydown($event, index)"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>

      <div class="wb-stage">
        <section
          :id="`wb-panel-${activeTab}`"
          class="wb-panel dot-grid"
          role="tabpanel"
          :aria-labelledby="panelTitleId"
          :data-panel="activeTab"
          :data-lab-panel="activeTab"
          :data-ai-state="activeTab === 'fallback' ? aiState : undefined"
          tabindex="0"
        >
          <header class="wb-panel__head">
            <h3 :id="panelTitleId" class="wb-panel__title">
              <span class="wb-panel__num mono" aria-hidden="true">{{ panel.num }}</span>
              {{ panel.title }}
            </h3>
            <p class="wb-panel__nameplate mono" data-lab-nameplate>{{ panel.nameplate }}</p>
          </header>

          <LockOrderLab v-if="activeTab === 'lock'" ref="lockRef" @status="onLockStatus" />
          <LinucbLab v-else-if="activeTab === 'linucb'" ref="linucbRef" @status="onLinucbStatus" />
          <CircuitBreakerLab
            v-else-if="activeTab === 'fallback'"
            ref="fallbackRef"
            @status="onFallbackStatus"
            @ai-state="onAiState"
          />
          <OfflineSandboxLab v-else ref="sandboxRef" @status="onOfflineStatus" />
        </section>
      </div>
    </div>

    <footer class="wb-foot">本地实时演算 · 零外网请求</footer>
  </section>
</template>

<style scoped>
.workbench {
  --wb-bg: #1a1815;
  --wb-bar: #111110;
  --wb-surface: #1c1a16;
  --wb-ink: #f3efe8;
  --wb-muted: rgba(243, 239, 232, 0.64);
  --wb-dim: rgba(243, 239, 232, 0.46);
  --wb-line: rgba(243, 239, 232, 0.13);
  --wb-line-strong: rgba(243, 239, 232, 0.26);
  --wb-amber: #e0b15c;
  --wb-pine: #7cc3a4;
  --wb-danger: #e9a08b;
  --wb-brass: #d7a45a;
  position: relative;
  display: flex;
  flex-direction: column;
  border: 1px solid #2e2a24;
  border-radius: var(--radius-lg);
  background: var(--wb-bg);
  color: var(--wb-ink);
  box-shadow: 0 14px 34px -26px rgba(17, 16, 14, 0.75);
  scroll-margin-top: 5.5rem;
  overflow: hidden;
  font-size: 0.8125rem;
}

.wb-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  min-height: 30px;
  padding: 0 12px;
  border-bottom: 1px solid var(--wb-line);
  background: var(--wb-bar);
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  letter-spacing: 0.08em;
  color: var(--wb-muted);
}

.wb-live {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  white-space: nowrap;
}

.wb-live__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--wb-pine);
}

.wb-status {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  min-width: 0;
  color: var(--wb-muted);
  white-space: nowrap;
}

.wb-status__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.85;
}

.wb-status[data-status='running'] {
  color: var(--wb-amber);
}

.wb-status[data-status='blocked'] {
  color: var(--wb-danger);
}

.wb-status[data-status='committed'] {
  color: var(--wb-pine);
}

.wb-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
}

.wb-headrow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
}

.wb-title {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 650;
  letter-spacing: -0.01em;
  line-height: 1.2;
  color: var(--wb-ink);
  white-space: nowrap;
}

.wb-tabs {
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 3px;
  border: 1px solid var(--wb-line);
  border-radius: var(--radius-sm);
  background: var(--wb-bar);
}

.wb-tab {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 1.75rem;
  padding: 0 0.5rem;
  border: 0;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--wb-muted);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 550;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background var(--transition-fast),
    color var(--transition-fast);
}

.wb-tab:hover {
  background: rgba(243, 239, 232, 0.08);
  color: var(--wb-ink);
}

.wb-tab.is-active {
  background: var(--wb-ink);
  color: #171512;
}

.wb-tab.is-active:hover {
  background: #ffffff;
  color: #171512;
}

.wb-tab:focus-visible {
  outline: 2px solid var(--wb-amber);
  outline-offset: 2px;
}

.wb-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 10px;
  border: 1px solid var(--wb-line);
  border-radius: var(--radius-md);
  background-color: var(--wb-surface);
  outline: none;
}

.wb-panel.dot-grid {
  background-image: radial-gradient(rgba(243, 239, 232, 0.085) 1px, transparent 1px);
  background-size: 14px 14px;
}

.wb-panel:focus-visible {
  outline: 2px solid var(--wb-amber);
  outline-offset: -2px;
}

.wb-panel__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 10px;
  min-width: 0;
}

.wb-panel__title {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  margin: 0;
  font-size: 0.9rem;
  font-weight: 650;
  line-height: 1.35;
  letter-spacing: 0.01em;
  color: var(--wb-ink);
  white-space: nowrap;
}

.wb-panel__num {
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.06em;
  color: var(--wb-brass);
}

.wb-panel__nameplate {
  margin: 0;
  min-width: 0;
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  letter-spacing: 0;
  color: var(--wb-muted);
  overflow-wrap: anywhere;
}

.wb-stage {
  min-width: 0;
}

.wb-foot {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 26px;
  padding: 0 12px;
  border-top: 1px solid var(--wb-line);
  background: var(--wb-bar);
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  letter-spacing: 0.06em;
  color: var(--wb-dim);
  text-align: center;
}

@media (max-width: 639px) {
  .wb-body {
    padding: 9px 10px;
  }

  .wb-headrow {
    align-items: flex-start;
  }

  .wb-tabs {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: 100%;
    gap: 4px;
  }

  .wb-tab {
    height: 2rem;
    padding: 0 0.35rem;
    font-size: 0.75rem;
  }

  .wb-panel {
    padding: 9px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wb-tab {
    transition: none;
  }
}
</style>
