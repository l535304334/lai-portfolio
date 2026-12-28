<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useSound } from '@/composables/useSound'
import {
  GUARDRAIL_ATTACKS,
  GUARDRAIL_LOG_LIMIT,
  WORKFLOW_MODES,
  type GuardrailAttack,
  type GuardrailAttackId,
  type GuardrailAttackKey,
  type GuardrailLogEntry,
  type WorkflowModeId,
} from '@/data/ai-workflow'

interface AttackView extends GuardrailAttack {
  modeOrder: string
  modeName: string
}

const props = withDefaults(
  defineProps<{
    activeMode?: WorkflowModeId
    activeAttack?: GuardrailAttackKey | null
  }>(),
  {
    activeMode: 'PLAN',
    activeAttack: null,
  },
)

const emit = defineEmits<{
  (event: 'attack', attack: GuardrailAttack): void
}>()

const { playSound } = useSound()

const modeById = new Map(WORKFLOW_MODES.map((mode) => [mode.id, mode]))
const attackViews: AttackView[] = GUARDRAIL_ATTACKS.map((attack) => {
  const mode = modeById.get(attack.mode)
  return {
    ...attack,
    modeOrder: mode?.order ?? '',
    modeName: mode?.name ?? '',
  }
})

const logs = ref<GuardrailLogEntry[]>([])
const pulsingId = ref<GuardrailAttackId | null>(null)
let serial = 0
let pulseTimer: number | null = null

const blocked = computed(() => logs.value.length > 0)

function formatTime(date: Date): string {
  return [date.getHours(), date.getMinutes(), date.getSeconds()]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}

function runAttack(attack: AttackView) {
  const mode = modeById.get(attack.mode)
  serial += 1
  const entry: GuardrailLogEntry = {
    id: serial,
    attackId: attack.id,
    time: formatTime(new Date()),
    line: attack.line,
    modeId: attack.mode,
    guard: mode?.guard ?? '',
    remedy: attack.remedy,
  }
  // 只保留最近 N 条，最新一条置顶
  logs.value = [entry, ...logs.value].slice(0, GUARDRAIL_LOG_LIMIT)
  pulsingId.value = attack.id
  if (pulseTimer !== null) window.clearTimeout(pulseTimer)
  pulseTimer = window.setTimeout(() => {
    pulsingId.value = null
    pulseTimer = null
  }, 460)
  playSound(attack.sound)
  emit('attack', attack)
}

function resetState() {
  logs.value = []
  pulsingId.value = null
  if (pulseTimer !== null) {
    window.clearTimeout(pulseTimer)
    pulseTimer = null
  }
}

function clearLog() {
  resetState()
  playSound('switch')
}

function reset() {
  resetState()
}

defineExpose({ reset })

onBeforeUnmount(() => {
  if (pulseTimer !== null) window.clearTimeout(pulseTimer)
  pulseTimer = null
})
</script>

<template>
  <section
    id="guardrail-tester"
    class="guardrail surface-card"
    :class="{ 'is-blocked': blocked, 'is-pulsing': pulsingId !== null }"
    :data-status="blocked ? 'BLOCKED' : 'STANDBY'"
    :data-log-count="logs.length"
    aria-labelledby="guardrail-title"
  >
    <div class="guardrail__head">
      <div class="guardrail__head-copy">
        <p class="guardrail__eyebrow mono">LAB // GUARDRAIL TESTER</p>
        <h3 id="guardrail-title" class="guardrail__title">越界故障注入</h3>
      </div>
      <span class="guardrail__status mono">
        <span class="guardrail__lamp" aria-hidden="true"></span>
        {{ blocked ? 'BLOCKED' : 'STANDBY' }}
      </span>
    </div>

    <div class="guardrail__attacks" role="group" aria-label="越界攻击场景">
      <button
        v-for="(attack, index) in attackViews"
        :key="attack.id"
        type="button"
        class="guardrail__attack"
        :class="{
          'is-pulsing': pulsingId === attack.id,
          'is-hit': props.activeAttack === attack.key,
          'is-linked': props.activeMode === attack.mode,
        }"
        :data-guardrail-attack="attack.key"
        :data-attack="attack.id"
        :data-mode="attack.mode"
        :aria-controls="'guardrail-log'"
        @click="runAttack(attack)"
      >
        <span class="guardrail__attack-top">
          <span class="guardrail__attack-idx mono">
            {{ String(index + 1).padStart(2, '0') }}
          </span>
          <span class="guardrail__attack-mode mono">
            MODE {{ attack.modeOrder }} · {{ attack.mode }}
          </span>
        </span>
        <span class="guardrail__attack-label">{{ attack.label }}</span>
        <span class="guardrail__attack-hint mono" aria-hidden="true">尝试越界 →</span>
      </button>
    </div>

    <div class="guardrail__terminal">
      <div class="guardrail__term-bar">
        <span class="guardrail__term-title mono">拦截日志 · BLOCKED LOG</span>
        <span class="guardrail__term-meta mono">
          最近 {{ GUARDRAIL_LOG_LIMIT }} 条 · {{ logs.length }}/{{ GUARDRAIL_LOG_LIMIT }}
        </span>
        <button
          type="button"
          class="guardrail__clear mono"
          :disabled="logs.length === 0"
          aria-controls="guardrail-log"
          @click="clearLog"
        >
          清空日志
        </button>
      </div>

      <ol
        id="guardrail-log"
        class="guardrail__log"
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        aria-label="护栏拦截日志，最多保留最近 5 条"
      >
        <li v-for="entry in logs" :key="entry.id" class="guardrail__entry">
          <p class="guardrail__line mono">
            <span class="guardrail__time">{{ entry.time }}</span>
            <span class="guardrail__blocked">{{ entry.line }}</span>
          </p>
          <p class="guardrail__detail">
            <span class="guardrail__detail-label mono">GATE</span>
            <span>{{ entry.guard }}</span>
          </p>
          <p class="guardrail__remedy">
            <span class="guardrail__detail-label mono">NEXT</span>
            <span>{{ entry.remedy }}</span>
          </p>
        </li>
        <li v-if="logs.length === 0" class="guardrail__idle mono">
          STANDBY · 尚未注入越界操作。
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.guardrail {
  margin-top: 0;
  padding: var(--space-5) var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.guardrail.is-pulsing {
  border-color: var(--color-danger-border);
}

.guardrail__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.guardrail__head-copy {
  flex: 1 1 300px;
  min-width: 0;
}

.guardrail__eyebrow {
  margin: 0 0 4px;
  font-size: 10px;
  letter-spacing: 0.12em;
  font-weight: var(--font-weight-medium);
  color: var(--color-danger);
}

.guardrail__title {
  margin: 0;
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px;
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  line-height: 1.35;
  color: var(--color-text-primary);
}

.guardrail__status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  padding: 4px 9px;
  border: 1px solid var(--color-border);
  border-radius: 9999px;
  background-color: var(--color-bg);
  color: var(--color-text-secondary);
  font-size: 10px;
  letter-spacing: 0.1em;
  line-height: 1.4;
  white-space: nowrap;
}

.guardrail__lamp {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background-color: var(--color-border-strong);
}

.guardrail.is-blocked .guardrail__status {
  color: var(--color-danger);
  border-color: var(--color-danger-border);
  background-color: var(--color-danger-bg);
}

.guardrail.is-blocked .guardrail__lamp {
  background-color: var(--color-danger);
}

.guardrail.is-pulsing .guardrail__lamp {
  animation: guardrail-lamp-hit 0.42s ease;
}

.guardrail__attacks {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
}

.guardrail__attack {
  appearance: none;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background-color: var(--color-bg);
  color: var(--color-text-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    transform 0.14s ease,
    border-color 0.14s ease,
    background-color 0.14s ease;
}

.guardrail__attack:hover {
  border-color: var(--color-danger);
  background-color: var(--color-danger-bg);
}

.guardrail__attack:focus-visible {
  outline: 2px solid var(--color-danger);
  outline-offset: 2px;
}

.guardrail__attack:active {
  transform: translateY(1px) scale(0.985);
}

.guardrail__attack.is-pulsing {
  border-color: var(--color-danger);
  background-color: var(--color-danger-bg);
  animation: guardrail-attack-hit 0.42s ease;
}

.guardrail__attack.is-linked {
  border-color: var(--color-danger-border);
}

.guardrail__attack.is-hit {
  border-color: var(--color-danger);
  background-color: var(--color-danger-bg);
  box-shadow: inset 0 -2px 0 var(--color-danger);
}

.guardrail__attack-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 8px;
  width: 100%;
}

.guardrail__attack-idx {
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--color-text-muted);
}

.guardrail__attack-mode {
  padding: 1px 6px;
  border: 1px solid var(--color-danger-border);
  border-radius: 9999px;
  font-size: 9.5px;
  letter-spacing: 0.04em;
  line-height: 1.5;
  color: var(--color-danger);
  white-space: nowrap;
}

.guardrail__attack-label {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.guardrail__attack-hint {
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
}

.guardrail__attack:hover .guardrail__attack-hint {
  color: var(--color-danger);
}

.guardrail__terminal {
  --term-bg: #1b1a17;
  --term-text: #f3efe8;
  --term-muted: #bdb6a7;
  --term-danger: #f2a18d;
  --term-accent: #e0b35f;
  --term-border: #3d3830;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--term-border);
  border-radius: var(--radius-md);
  background-color: var(--term-bg);
  color: var(--term-text);
  transition: border-color 0.2s ease;
}

.guardrail.is-pulsing .guardrail__terminal {
  animation: guardrail-term-hit 0.42s ease;
}

.guardrail__term-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--term-border);
}

.guardrail__term-title {
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--term-text);
}

.guardrail__term-meta {
  margin-left: auto;
  font-size: 10px;
  letter-spacing: 0.04em;
  color: var(--term-muted);
}

.guardrail__clear {
  appearance: none;
  padding: 4px 9px;
  border: 1px solid var(--term-border);
  border-radius: var(--radius-xs);
  background-color: transparent;
  color: var(--term-text);
  font: inherit;
  font-size: 10px;
  letter-spacing: 0.06em;
  cursor: pointer;
  transition:
    border-color 0.14s ease,
    color 0.14s ease;
}

.guardrail__clear:hover:not(:disabled) {
  border-color: var(--term-danger);
  color: var(--term-danger);
}

.guardrail__clear:focus-visible {
  outline: 2px solid var(--term-danger);
  outline-offset: 2px;
}

.guardrail__clear:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.guardrail__log {
  list-style: none;
  margin: 0;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 66px;
}

.guardrail__entry {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding-bottom: 10px;
  border-bottom: 1px dashed var(--term-border);
}

.guardrail__entry:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.guardrail__entry:first-child {
  animation: guardrail-entry-in 0.22s ease both;
}

.guardrail__line {
  margin: 0;
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 10px;
  font-size: var(--text-xs);
  line-height: 1.6;
}

.guardrail__time {
  flex-shrink: 0;
  font-size: 10px;
  letter-spacing: 0.04em;
  color: var(--term-muted);
}

.guardrail__blocked {
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--term-danger);
  overflow-wrap: anywhere;
}

.guardrail__detail,
.guardrail__remedy {
  margin: 0;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: var(--text-xs);
  line-height: 1.65;
  color: var(--term-text);
}

.guardrail__remedy {
  color: var(--term-muted);
}

.guardrail__detail-label {
  flex-shrink: 0;
  min-width: 32px;
  padding-top: 2px;
  font-size: 9px;
  letter-spacing: 0.08em;
  color: var(--term-accent);
}

.guardrail__idle {
  font-size: 11px;
  line-height: 1.6;
  letter-spacing: 0.02em;
  color: var(--term-muted);
}

@keyframes guardrail-lamp-hit {
  0% {
    transform: scale(1);
  }
  40% {
    transform: scale(1.55);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes guardrail-attack-hit {
  0% {
    transform: translateY(0) scale(1);
  }
  35% {
    transform: translateY(1px) scale(0.985);
  }
  100% {
    transform: none;
  }
}

@keyframes guardrail-term-hit {
  0% {
    border-color: var(--term-danger);
  }
  100% {
    border-color: var(--term-border);
  }
}

@keyframes guardrail-entry-in {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@media (max-width: 700px) {
  .guardrail__attacks {
    grid-template-columns: 1fr;
  }

  .guardrail__term-meta {
    margin-left: 0;
  }

  .guardrail__head {
    gap: var(--space-2);
  }
}

@media (max-width: 640px) {
  .guardrail {
    padding: var(--space-5) var(--space-4);
  }

  .guardrail__term-bar {
    padding: 10px 12px;
  }

  .guardrail__log {
    padding: 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .guardrail,
  .guardrail__attack,
  .guardrail__clear,
  .guardrail__terminal {
    transition: none;
  }

  .guardrail__attack,
  .guardrail__attack:active {
    transform: none;
  }

  .guardrail.is-pulsing .guardrail__lamp,
  .guardrail.is-pulsing .guardrail__terminal,
  .guardrail__attack.is-pulsing,
  .guardrail__entry:first-child {
    animation: none;
  }
}

@media print {
  .guardrail {
    padding: 0 !important;
    border-color: #d4d4d4 !important;
    background-color: #ffffff !important;
    box-shadow: none !important;
  }

  .guardrail__attack,
  .guardrail__terminal {
    border-color: #999999 !important;
    background-color: #ffffff !important;
    color: #222222 !important;
  }

  .guardrail__term-title,
  .guardrail__term-meta,
  .guardrail__time,
  .guardrail__detail,
  .guardrail__remedy,
  .guardrail__idle {
    color: #222222 !important;
  }

  .guardrail__blocked {
    color: #7a2d20 !important;
  }

  .guardrail__attack-mode {
    color: #7a2d20 !important;
    border-color: #bbbbbb !important;
  }

  .guardrail__detail-label {
    color: #444444 !important;
  }

  .guardrail__entry {
    border-color: #dddddd !important;
  }

  .guardrail__clear {
    display: none !important;
  }
}
</style>
