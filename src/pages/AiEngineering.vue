<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { ArrowUpRight, Check, FileText, Lock, ShieldAlert } from 'lucide-vue-next'
import { aiEngineering } from 'virtual:ai-engineering-content'
import CorpusDiffCard from '@/components/ai/CorpusDiffCard.vue'
import GuardrailTester from '@/components/ai/GuardrailTester.vue'
import { useSound } from '@/composables/useSound'
import {
  WORKFLOW_MODES,
  WORKFLOW_AUDIT_FIELDS,
  WORKFLOW_GRID_COLUMNS,
  WORKFLOW_GRID_COLUMNS_MOBILE,
  WORKFLOW_HASH_NOTES,
  type GuardrailAttack,
  type WorkflowMode,
  type WorkflowModeId,
} from '@/data/ai-workflow'
import {
  GOVERNANCE_COLUMNS,
  GOVERNANCE_ROWS,
  GOVERNANCE_PRINCIPLES,
} from '@/data/ai-governance'
import type { AgentSkillItem } from '@/types/ai-engineering'

const { playSound } = useSound()

/* ---------- 8 模式状态机 × 越界联动作战台 ---------- */
const activeId = ref<WorkflowModeId>('PLAN')
const trackRef = ref<HTMLOListElement | null>(null)
const testerRef = ref<InstanceType<typeof GuardrailTester> | null>(null)

/** AUDIT 核对表抽屉：默认折叠；切到 07 或点“跳 AUDIT 报完成”时自动展开 */
const auditOpen = ref(false)
/** 最近一次越界攻击；仅当当前模式与其匹配时生效 */
const attackHit = ref<GuardrailAttack | null>(null)
const demoRunning = ref(false)
let demoTimer: number | null = null
let demoStep = 0
const PATH_DEMO_STEP_MS = 650

const activeMode = computed<WorkflowMode>(
  () => WORKFLOW_MODES.find((mode) => mode.id === activeId.value) ?? WORKFLOW_MODES[0]!,
)

/** 当前模式正在命中的越界场景；用户切到其它模式后自动失效 */
const currentHit = computed<GuardrailAttack | null>(() =>
  attackHit.value && attackHit.value.mode === activeId.value ? attackHit.value : null,
)

function stopPathDemo() {
  if (demoTimer !== null) {
    window.clearInterval(demoTimer)
    demoTimer = null
  }
  demoRunning.value = false
}

function selectMode(id: WorkflowModeId, focus = false) {
  stopPathDemo()
  if (id !== activeId.value) {
    activeId.value = id
    playSound('relay')
  }
  if (id === 'AUDIT') auditOpen.value = true
  attackHit.value = null
  if (focus) {
    void nextTick(() => {
      trackRef.value
        ?.querySelector<HTMLButtonElement>(`button[data-mode="${id}"]`)
        ?.focus()
    })
  }
}

function onNodeClick(id: WorkflowModeId) {
  selectMode(id)
}

/** 越界按钮 → 状态机跳到 04 / 06 / 07，并触发赤陶脉冲与闸门 / 证据高亮 */
function onGuardrailAttack(attack: GuardrailAttack) {
  stopPathDemo()
  activeId.value = attack.mode
  if (attack.mode === 'AUDIT') auditOpen.value = true
  // 同一攻击重复点击时先摘除再挂回，确保脉冲动画重新触发
  if (attackHit.value?.key === attack.key && attackHit.value?.mode === attack.mode) {
    attackHit.value = null
    void nextTick(() => {
      attackHit.value = attack
    })
  } else {
    attackHit.value = attack
  }
}

function toggleAudit() {
  auditOpen.value = !auditOpen.value
  if (auditOpen.value) playSound('switch')
}

/** 正常路径演示：PLAN → … → FREEZE 依次走通，经过 AUDIT 时展开核对表 */
function togglePathDemo() {
  if (demoRunning.value) {
    stopPathDemo()
    return
  }
  stopPathDemo()
  attackHit.value = null
  auditOpen.value = false
  demoStep = 0
  activeId.value = WORKFLOW_MODES[0]!.id
  demoRunning.value = true
  demoTimer = window.setInterval(() => {
    demoStep += 1
    const next = WORKFLOW_MODES[demoStep]
    if (!next) {
      stopPathDemo()
      return
    }
    activeId.value = next.id
    if (next.id === 'AUDIT') auditOpen.value = true
    if (!next.next) stopPathDemo()
  }, PATH_DEMO_STEP_MS)
}

function resetWorkbench() {
  stopPathDemo()
  attackHit.value = null
  auditOpen.value = false
  activeId.value = 'PLAN'
  testerRef.value?.reset()
  playSound('switch')
}

// 与样式里 ≤900px 折为 2 列的断点一致，上下键按当前网格列数跨行
const MOBILE_TRACK_QUERY = '(max-width: 900px)'
function workflowColumns(): number {
  return typeof window !== 'undefined' && window.matchMedia(MOBILE_TRACK_QUERY).matches
    ? WORKFLOW_GRID_COLUMNS_MOBILE
    : WORKFLOW_GRID_COLUMNS
}

function onTrackKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  const button = target?.closest<HTMLButtonElement>('button.workflow__node')
  if (!button) return
  const current = WORKFLOW_MODES.findIndex((mode) => mode.id === button.dataset.mode)
  if (current < 0) return

  let next: number | null = null
  if (event.key === 'ArrowRight') {
    next = (current + 1) % WORKFLOW_MODES.length
  } else if (event.key === 'ArrowLeft') {
    next = (current - 1 + WORKFLOW_MODES.length) % WORKFLOW_MODES.length
  } else if (event.key === 'ArrowDown') {
    // 桌面 4×2 / 窄屏 2 列：向下跨一行
    next = (current + workflowColumns()) % WORKFLOW_MODES.length
  } else if (event.key === 'ArrowUp') {
    const columns = workflowColumns()
    next = (current - columns + WORKFLOW_MODES.length) % WORKFLOW_MODES.length
  } else if (event.key === 'Home') {
    next = 0
  } else if (event.key === 'End') {
    next = WORKFLOW_MODES.length - 1
  }
  if (next === null) return
  const nextMode = WORKFLOW_MODES[next] ?? WORKFLOW_MODES[0]
  if (!nextMode) return
  event.preventDefault()
  selectMode(nextMode.id, true)
}

onBeforeUnmount(() => {
  stopPathDemo()
})

/* ---------- Skill 许可状态：只依据内容里的版本 / platform / 边界事实推导 ---------- */
type LicenseStatus = 'mit' | 'unlicensed' | 'unknown'

function licenseStatus(skill: Pick<AgentSkillItem, 'platform' | 'boundaries'>): LicenseStatus {
  const facts = `${skill.platform} ${skill.boundaries ?? ''}`
  if (/\bMIT\b/i.test(facts)) return 'mit'
  if (/未声明开源许可证|未声明许可证|无许可证/.test(facts)) return 'unlicensed'
  return 'unknown'
}

function licenseLabel(skill: Pick<AgentSkillItem, 'platform' | 'boundaries'>): string {
  const status = licenseStatus(skill)
  if (status === 'mit') return 'MIT'
  if (status === 'unlicensed') return '无许可证待补'
  return '许可证未标注'
}

/* ---------- 治理矩阵：把反引号片段安全渲染为 <code> ---------- */
function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function renderCell(text: string): string {
  const parts = text.split('`')
  return parts
    .map((part, index) =>
      index % 2 === 1 ? `<code>${escapeHtml(part)}</code>` : escapeHtml(part),
    )
    .join('')
}
</script>

<template>
  <div v-if="aiEngineering" class="oss container container--article">
    <header class="oss__head">
      <p class="oss__eyebrow mono">OPEN SOURCE × GUARDRAILS</p>
      <h1 class="section-title oss__title">{{ aiEngineering.title }}</h1>
      <p v-if="aiEngineering.subtitle" class="oss__sub">{{ aiEngineering.subtitle }}</p>
    </header>

    <!-- 01 · 两个开源 Skill -->
    <section class="oss__section" aria-labelledby="oss-skills-title">
      <div class="oss__sec-head">
        <p class="oss__eyebrow mono">01 / OPEN SOURCE</p>
        <h2 id="oss-skills-title" class="oss__sec-title">两个开源 Agent Skill</h2>
        <p class="oss__sec-sub">
          一个约束报告工作流的模式边界，一个约束语料对读的证据留痕。
        </p>
      </div>

      <div class="oss__list" aria-label="开源 Agent Skill 列表">
        <article
          v-for="skill in aiEngineering.skills"
          :key="skill.name"
          class="oss-card surface-card"
          :data-skill="skill.name"
        >
          <div class="oss-item__top">
            <h3 class="oss-item__heading">
              <a
                :href="skill.repo"
                target="_blank"
                rel="noopener noreferrer"
                class="oss-item__name mono plain-link"
              >
                <span>{{ skill.name }}</span>
                <ArrowUpRight :size="15" :stroke-width="2" aria-hidden="true" />
              </a>
            </h3>
            <span class="oss-item__ver mono" :class="`is-${licenseStatus(skill)}`">
              {{ skill.version }} · {{ licenseLabel(skill) }}
            </span>
          </div>

          <div class="oss-item__meta">
            <span class="oss-item__platform mono">{{ skill.platform }}</span>
            <a
              :href="skill.repo"
              target="_blank"
              rel="noopener noreferrer"
              class="oss-item__repo plain-link"
              :aria-label="`查看 ${skill.name} 仓库（新窗口打开）`"
            >
              <span>查看仓库</span>
              <span class="oss-item__repo-arrow" aria-hidden="true"> ↗</span>
            </a>
          </div>

          <p class="oss-item__summary">{{ skill.summary }}</p>

          <ul class="oss-item__points">
            <li v-for="h in skill.highlights" :key="h">{{ h }}</li>
          </ul>

          <div class="oss-item__note">
            <p><strong>验证：</strong>{{ skill.verification }}</p>
            <p v-if="skill.boundaries"><strong>边界：</strong>{{ skill.boundaries }}</p>
          </div>
        </article>
      </div>
    </section>

    <!-- 02 · 状态机 × 越界联动作战台 -->
    <section
      id="workflow"
      class="oss__section workflow"
      :data-active-mode="activeId"
      :data-ai-mode="activeId"
      :data-ai-hit="currentHit?.key"
      aria-labelledby="workflow-title"
    >
      <div class="oss__sec-head">
        <p class="oss__eyebrow mono">02 / STATE MACHINE × GUARDRAIL</p>
        <h2 id="workflow-title" class="oss__sec-title">状态机 × 越界联动作战台</h2>
        <p class="oss__sec-sub">
          8 模式来自 <code class="mono">academic-report-workflow-skill</code>：点下方越界按钮，状态机跳到 04 / 06 / 07 并亮起被撞闸门。
        </p>
      </div>

      <ol
        ref="trackRef"
        class="workflow__track"
        role="group"
        aria-label="报告工作流 8 模式"
        @keydown="onTrackKeydown"
      >
        <li v-for="(mode, index) in WORKFLOW_MODES" :key="mode.id" class="workflow__step">
          <button
            type="button"
            class="workflow__node"
            :class="{
              'is-active': mode.id === activeId,
              'is-attack-pulse': attackHit?.mode === mode.id,
            }"
            :data-mode="mode.id"
            :data-ai-mode-active="mode.id === activeId ? 'true' : undefined"
            :data-pulse="attackHit?.mode === mode.id ? 'true' : undefined"
            :aria-pressed="mode.id === activeId"
            :aria-current="mode.id === activeId ? 'step' : undefined"
            :aria-controls="'workflow-detail'"
            @click="onNodeClick(mode.id)"
          >
            <span class="workflow__idx mono">{{ mode.order }}</span>
            <span class="workflow__id mono">{{ mode.id }}</span>
            <span class="workflow__name">{{ mode.name }}</span>
            <span v-if="attackHit?.mode === mode.id" class="workflow__node-hit mono">BLOCKED</span>
          </button>
          <span
            v-if="index < WORKFLOW_MODES.length - 1"
            class="workflow__arrow mono"
            :class="{ 'workflow__arrow--turn': index === WORKFLOW_GRID_COLUMNS - 1 }"
            aria-hidden="true"
          >{{ index === WORKFLOW_GRID_COLUMNS - 1 ? '↳' : '→' }}</span>
        </li>
      </ol>

      <article
        id="workflow-detail"
        class="workflow__detail surface-card"
        role="region"
        aria-live="polite"
        :aria-label="`${activeMode.id} ${activeMode.name} 详情`"
        :data-mode="activeMode.id"
      >
        <header class="workflow__detail-head">
          <div class="workflow__detail-lead">
            <p class="workflow__eyebrow mono">
              MODE {{ activeMode.order }} / 08 · {{ activeMode.id }}
            </p>
            <h3 class="workflow__detail-title">
              {{ activeMode.name }}
              <span class="workflow__detail-tag">{{ activeMode.tag }}</span>
            </h3>
          </div>
          <p class="workflow__next mono">
            <template v-if="activeMode.next">NEXT → {{ activeMode.next }}</template>
            <template v-else>END · 交付冻结</template>
          </p>
        </header>

        <p class="workflow__resp">
          <strong class="workflow__label">核心职责</strong>
          <span>{{ activeMode.responsibility }}</span>
        </p>

        <div class="workflow__cols">
          <section class="workflow__col workflow__col--ok" aria-label="允许动作">
            <h4 class="workflow__col-title">
              <Check :size="15" :stroke-width="2.4" aria-hidden="true" />
              允许动作
            </h4>
            <ul class="workflow__list">
              <li v-for="item in activeMode.allowed" :key="item">{{ item }}</li>
            </ul>
          </section>

          <section class="workflow__col workflow__col--no" aria-label="硬性禁区">
            <h4 class="workflow__col-title">
              <ShieldAlert :size="15" :stroke-width="2.2" aria-hidden="true" />
              硬性禁区
            </h4>
            <ul class="workflow__list">
              <li v-for="item in activeMode.forbidden" :key="item">{{ item }}</li>
            </ul>
          </section>

          <section class="workflow__col workflow__col--out" aria-label="验收产物">
            <h4 class="workflow__col-title">
              <FileText :size="15" :stroke-width="2.2" aria-hidden="true" />
              验收产物
            </h4>
            <ul class="workflow__list">
              <li v-for="item in activeMode.artifacts" :key="item">{{ item }}</li>
            </ul>
          </section>
        </div>

        <footer class="workflow__guard" :class="{ 'is-hit': currentHit !== null }">
          <p v-if="currentHit" class="workflow__attack-line" data-ai-hit-line>
            <ShieldAlert :size="13" :stroke-width="2.2" aria-hidden="true" />
            <span>
              <strong class="mono">{{ currentHit.line }}</strong>
              <span class="workflow__attack-remedy">{{ currentHit.remedy }}</span>
            </span>
          </p>
          <p>
            <Lock :size="13" :stroke-width="2.2" aria-hidden="true" />
            <span><strong>闸门：</strong>{{ activeMode.guard }}</span>
          </p>
          <p v-if="activeMode.fallback" class="workflow__fallback">
            <span>
              <strong>回退：</strong>{{ activeMode.fallback.condition }}
              <span class="mono">（→ {{ activeMode.fallback.to }}）</span>
            </span>
          </p>
        </footer>
      </article>

      <div class="workflow__tools">
        <button
          type="button"
          class="workflow__tool workflow__audit-toggle"
          :class="{ 'is-hit': currentHit?.key === 'audit' }"
          data-audit-toggle
          :aria-expanded="auditOpen"
          aria-controls="workflow-audit"
          @click="toggleAudit"
        >
          07 AUDIT 核对表 {{ auditOpen ? '▴' : '▾' }}
        </button>
        <button
          type="button"
          class="workflow__tool"
          data-path-demo
          :data-running="demoRunning ? 'true' : undefined"
          @click="togglePathDemo"
        >
          {{ demoRunning ? '暂停演示' : '走通正常路径' }}
        </button>
        <button type="button" class="workflow__tool" data-path-reset @click="resetWorkbench">
          复位
        </button>
      </div>

      <!-- AUDIT / FREEZE 的校验记录：默认折叠，切到 07 或点“跳 AUDIT 报完成”自动展开 -->
      <div
        v-show="auditOpen"
        id="workflow-audit"
        class="workflow__audit surface-card"
        :class="{ 'is-hit': currentHit?.key === 'audit' }"
        data-audit-drawer
        :data-audit-pulse="currentHit?.key === 'audit' ? 'true' : undefined"
        aria-label="07 AUDIT 核对表与 SHA-256 校验记录"
      >
        <div class="workflow__audit-head">
          <h3 class="workflow__audit-title">
            <span class="mono">AUDIT</span> · 实际交付物核对表 &amp; SHA-256 校验记录
          </h3>
          <p class="workflow__audit-sub">
            只核对实际交付物，不补写；FREEZE 复核 SHA-256 一致后锁定版本。
          </p>
        </div>

        <table class="audit-table">
          <caption class="sr-only">实际交付物核对表字段与核对口径</caption>
          <thead>
            <tr>
              <th scope="col">核对项</th>
              <th scope="col">核对口径</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="field in WORKFLOW_AUDIT_FIELDS" :key="field.field">
              <th scope="row">{{ field.field }}</th>
              <td>{{ field.rule }}</td>
            </tr>
          </tbody>
        </table>

        <ul class="workflow__hash-notes" aria-label="SHA-256 使用方式">
          <li v-for="note in WORKFLOW_HASH_NOTES" :key="note.label">
            <span class="workflow__hash-label mono">{{ note.label }}</span>
            <span>{{ note.text }}</span>
          </li>
        </ul>
      </div>

      <div id="guardrail" class="workflow__lab">
        <GuardrailTester
          ref="testerRef"
          :active-mode="activeId"
          :active-attack="currentHit?.key ?? null"
          @attack="onGuardrailAttack"
        />
      </div>
    </section>

    <!-- 03 · 治理矩阵与语料 Diff -->
    <section id="governance" class="oss__section governance" aria-labelledby="governance-title">
      <div class="oss__sec-head">
        <p class="oss__eyebrow mono">03 / GOVERNANCE × CORPUS</p>
        <h2 id="governance-title" class="oss__sec-title">治理矩阵与语料 Diff</h2>
        <p class="oss__sec-sub">
          两个业务项目按四个维度对照：调用边界、隐私脱敏、超时降级、鉴权审核。
        </p>
      </div>

      <div class="gov surface-card">
        <table class="gov-table">
          <caption class="sr-only">江南出行 BusAgent 与两地 Love 9 个 AI 云函数的 AI 治理对照</caption>
          <thead>
            <tr>
              <th scope="col" class="gov__dim-head">治理维度</th>
              <th
                v-for="col in GOVERNANCE_COLUMNS"
                :key="col.id"
                scope="col"
                :data-col="col.id"
                class="gov__col-head"
              >
                <span class="gov__brand">
                  {{ col.brand }}
                  <RouterLink :to="col.route" class="gov__route plain-link mono">
                    {{ col.detailLabel }}
                    <span class="gov__route-arrow" aria-hidden="true">↗</span>
                  </RouterLink>
                </span>
                <span class="gov__col-title">{{ col.title }}</span>
                <span class="gov__col-stack mono">{{ col.stack }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in GOVERNANCE_ROWS" :key="row.id" :data-row="row.id">
              <th scope="row" class="gov__row-head">
                <span class="gov__label">{{ row.label }}</span>
                <span class="gov__q">{{ row.question }}</span>
              </th>
              <td
                v-for="col in GOVERNANCE_COLUMNS"
                :key="col.id"
                :data-col="col.id"
                :data-label="`${col.brand} · ${col.title}`"
                class="gov__cell"
                v-html="renderCell(row.cells[col.id])"
              ></td>
            </tr>
          </tbody>
        </table>

        <ul class="gov__principles" aria-label="两个项目共同遵守的三条底线">
          <li v-for="(p, i) in GOVERNANCE_PRINCIPLES" :key="p">
            <span class="mono">{{ String(i + 1).padStart(2, '0') }}</span>
            <span>{{ p }}</span>
          </li>
        </ul>
      </div>

      <div id="corpus" class="oss__subblock" aria-labelledby="corpus-title">
        <div class="oss__subhead">
          <p class="oss__eyebrow mono">CORPUS REVISION</p>
          <h3 id="corpus-title" class="oss__subtitle">语料命题修订 Diff</h3>
        </div>
        <CorpusDiffCard />
      </div>
    </section>
  </div>
</template>

<style scoped>
.oss__head {
  margin-bottom: var(--space-8);
}

.oss__eyebrow {
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-accent);
  margin-bottom: var(--space-2);
}

.oss__title {
  font-size: var(--text-xl);
  margin-bottom: var(--space-2);
}

.oss__sub {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  max-width: 68ch;
}

.oss__section {
  margin-top: var(--space-10);
  scroll-margin-top: var(--space-16);
}

.oss__sec-head {
  margin-bottom: var(--space-5);
}

.oss__sec-title {
  font-family: var(--font-display, var(--font-sans));
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.3;
  margin: 0 0 var(--space-2);
  letter-spacing: -0.01em;
}

.oss__sec-sub {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-prose);
  max-width: 72ch;
  margin: 0;
}

.oss__sec-sub code {
  font-family: var(--font-mono);
  font-size: 0.92em;
  padding: 1px 5px;
  border-radius: var(--radius-xs);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.oss__subblock {
  margin-top: var(--space-8);
  scroll-margin-top: var(--space-16);
}

.oss__subtitle {
  margin: 0;
  font-family: var(--font-display, var(--font-sans));
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.4;
}

/* ---------- Skills ---------- */
.oss__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.oss-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-6);
}

.oss-item__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.oss-item__heading {
  margin: 0;
  font-size: var(--text-base);
  line-height: 1.4;
  min-width: 0;
}

.oss-item__name {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-accent);
  overflow-wrap: anywhere;
}

.oss-item__name svg {
  flex-shrink: 0;
}

.oss-item__name:hover {
  color: var(--color-accent-hover);
}

.oss-item__ver {
  font-size: 11px;
  padding: 2px 9px;
  border-radius: 9999px;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  line-height: 1.4;
  max-width: 100%;
  overflow-wrap: break-word;
}

.oss-item__ver.is-mit {
  color: var(--color-accent);
  border-color: var(--color-accent-border);
  background-color: var(--color-accent-subtle);
}

.oss-item__ver.is-unlicensed {
  color: var(--color-danger);
  border-color: var(--color-danger-border);
  background-color: var(--color-danger-bg);
}

.oss-item__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
  min-width: 0;
}

.oss-item__platform {
  font-size: 10px;
  letter-spacing: 0.02em;
  line-height: 1.55;
  color: var(--color-text-muted);
  overflow-wrap: anywhere;
}

.oss-item__repo {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 9px;
  border: 1px solid var(--color-accent-border);
  border-radius: 9999px;
  background-color: var(--color-bg);
  color: var(--color-accent);
  font-size: 11px;
  line-height: 1.5;
  white-space: nowrap;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease;
}

.oss-item__repo:hover {
  background-color: var(--color-accent-subtle);
  border-color: var(--color-accent);
  color: var(--color-accent-hover);
}

.oss-item__repo:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.oss-item__repo-arrow {
  font-size: 11px;
  line-height: 1;
}

.oss-item__summary {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-prose);
}

.oss-item__points {
  padding-left: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.oss-item__points li {
  list-style-type: disc;
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: 1.65;
}

.oss-item__note {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  line-height: 1.68;
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-bg);
  border: 1px solid var(--color-border);
  border-left: 2px solid var(--color-accent);
  border-radius: 0 var(--radius-xs) var(--radius-xs) 0;
  overflow-wrap: break-word;
}

.oss-item__note p {
  margin: 0;
}

.oss-item__note strong {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

/* ---------- Workflow 8 模式 ---------- */
.workflow__track {
  list-style: none;
  margin: 0 0 var(--space-5);
  padding: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 24px 18px;
}

.workflow__step {
  position: relative;
  min-width: 0;
  display: flex;
}

.workflow__node {
  appearance: none;
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-bg);
  color: var(--color-text-secondary);
  cursor: pointer;
  text-align: left;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease,
    transform 0.18s ease;
}

.workflow__node:hover {
  border-color: var(--color-border-strong);
  color: var(--color-text-primary);
  background-color: var(--color-surface-hover);
}

.workflow__node:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.workflow__node.is-active {
  border-color: var(--color-accent);
  background-color: var(--color-accent-subtle);
  color: var(--color-text-primary);
  box-shadow: inset 0 -2px 0 var(--color-accent);
}

.workflow__node:active {
  transform: translateY(1px);
}

.workflow__idx {
  font-size: 10px;
  letter-spacing: 0.08em;
  color: var(--color-text-muted);
}

.workflow__id {
  font-size: 12px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.04em;
  color: var(--color-text-secondary);
}

.workflow__node.is-active .workflow__id {
  color: var(--color-accent);
}

.workflow__node.is-attack-pulse {
  border-color: var(--color-danger);
  background-color: var(--color-danger-bg);
  color: var(--color-text-primary);
  box-shadow: inset 0 -2px 0 var(--color-danger);
  animation: workflow-hit-pulse 0.9s ease;
}

.workflow__node.is-attack-pulse .workflow__id {
  color: var(--color-danger);
}

.workflow__node-hit {
  font-size: 9px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.08em;
  color: var(--color-danger);
}

.workflow__name {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: inherit;
}

.workflow__arrow {
  position: absolute;
  top: 50%;
  right: -15px;
  transform: translateY(-50%);
  width: 14px;
  text-align: center;
  font-size: 12px;
  color: var(--color-text-muted);
  pointer-events: none;
  z-index: 1;
}

.workflow__arrow--turn {
  top: auto;
  right: 50%;
  bottom: -18px;
  transform: translateX(50%);
  font-size: 14px;
}

.workflow__detail {
  padding: var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.workflow__detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
  padding-bottom: var(--space-3);
  border-bottom: 1px dashed var(--color-border);
}

.workflow__detail-lead {
  min-width: 0;
}

.workflow__eyebrow {
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--color-text-muted);
  margin: 0 0 5px;
}

.workflow__detail-title {
  margin: 0;
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.3;
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.workflow__detail-tag {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-regular);
  color: var(--color-accent);
  letter-spacing: 0.01em;
}

.workflow__next {
  font-size: 11px;
  letter-spacing: 0.06em;
  padding: 3px 9px;
  border-radius: 9999px;
  border: 1px solid var(--color-border);
  background-color: var(--color-bg);
  color: var(--color-text-secondary);
  white-space: nowrap;
  align-self: center;
}

.workflow__resp {
  margin: 0;
  font-size: var(--text-sm);
  line-height: var(--leading-prose);
  color: var(--color-text-primary);
}

.workflow__label {
  display: inline-block;
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--color-accent);
  margin-right: var(--space-2);
  font-weight: var(--font-weight-semibold);
  vertical-align: 1px;
}

.workflow__cols {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);
}

.workflow__col {
  min-width: 0;
  padding: var(--space-4);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
  border-top: 2px solid var(--color-border-strong);
  background-color: var(--color-bg);
}

.workflow__col--ok {
  border-color: var(--color-accent-border);
  border-top-color: var(--color-accent);
  background-color: var(--color-accent-subtle);
}

.workflow__col--no {
  border-color: var(--color-danger-border);
  border-top-color: var(--color-danger);
  background-color: var(--color-danger-bg);
}

.workflow__col-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 var(--space-2);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: 0.01em;
}

.workflow__col--ok .workflow__col-title svg {
  color: var(--color-accent);
}

.workflow__col--no .workflow__col-title {
  color: var(--color-danger);
}

.workflow__list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.workflow__list li {
  position: relative;
  padding-left: 14px;
  font-size: var(--text-xs);
  line-height: 1.65;
  color: var(--color-text-secondary);
  overflow-wrap: break-word;
}

.workflow__list li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 0.62em;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background-color: var(--color-border-strong);
}

.workflow__col--ok .workflow__list li::before {
  background-color: var(--color-accent);
}

.workflow__col--no .workflow__list li::before {
  background-color: var(--color-danger);
}

.workflow__guard {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--color-text-primary);
  background-color: var(--color-bg);
}

.workflow__guard p {
  margin: 0;
  display: flex;
  align-items: flex-start;
  gap: 7px;
  font-size: var(--text-xs);
  line-height: 1.68;
  color: var(--color-text-secondary);
}

.workflow__guard p svg {
  flex-shrink: 0;
  margin-top: 2px;
  color: var(--color-text-primary);
}

.workflow__guard strong {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.workflow__guard p > span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.workflow__guard.is-hit {
  border-color: var(--color-danger-border);
  border-left-color: var(--color-danger);
  background-color: var(--color-danger-bg);
  animation: workflow-guard-hit 0.9s ease;
}

.workflow__guard.is-hit strong,
.workflow__guard.is-hit p > svg {
  color: var(--color-danger);
}

.workflow__attack-line {
  color: var(--color-text-primary) !important;
}

.workflow__attack-line strong {
  color: var(--color-danger);
  letter-spacing: 0.02em;
  overflow-wrap: anywhere;
}

.workflow__attack-remedy {
  margin-left: 6px;
  overflow-wrap: anywhere;
}

@keyframes workflow-hit-pulse {
  0% {
    box-shadow: 0 0 0 0 var(--color-danger-border), inset 0 -2px 0 var(--color-danger);
  }
  40% {
    box-shadow: 0 0 0 5px var(--color-danger-bg), inset 0 -2px 0 var(--color-danger);
  }
  100% {
    box-shadow: 0 0 0 0 transparent, inset 0 -2px 0 var(--color-danger);
  }
}

@keyframes workflow-guard-hit {
  0% {
    box-shadow: 0 0 0 0 var(--color-danger-border);
  }
  40% {
    box-shadow: 0 0 0 4px var(--color-danger-bg);
  }
  100% {
    box-shadow: 0 0 0 0 transparent;
  }
}

.workflow__fallback {
  padding-top: 6px;
  border-top: 1px dashed var(--color-border);
  color: var(--color-text-muted) !important;
}

.workflow__tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: var(--space-4);
}

.workflow__tool {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 13px;
  border: 1px solid var(--color-border-strong);
  border-radius: 9999px;
  background-color: var(--color-bg);
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;
}

.workflow__tool:hover {
  border-color: var(--color-accent);
  background-color: var(--color-accent-subtle);
  color: var(--color-text-primary);
}

.workflow__tool:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.workflow__audit-toggle {
  font-family: var(--font-mono);
  letter-spacing: 0.02em;
}

.workflow__audit-toggle.is-hit {
  border-color: var(--color-danger-border);
  background-color: var(--color-danger-bg);
  color: var(--color-danger);
}

.workflow__lab {
  margin-top: var(--space-5);
  scroll-margin-top: var(--space-16);
}

.workflow__audit {
  margin-top: var(--space-3);
  padding: var(--space-5) var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.workflow__audit.is-hit {
  border-color: var(--color-danger-border);
  animation: workflow-guard-hit 0.9s ease;
}

.workflow__audit-head {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.workflow__audit-title {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.5;
}

.workflow__audit-title .mono {
  color: var(--color-accent);
  letter-spacing: 0.05em;
}

.workflow__audit-sub {
  margin: 0;
  font-size: var(--text-xs);
  line-height: 1.65;
  color: var(--color-text-secondary);
}

.audit-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-xs);
  line-height: 1.65;
  table-layout: fixed;
}

.audit-table th,
.audit-table td {
  text-align: left;
  padding: 9px 10px;
  border-bottom: 1px solid var(--color-border);
  vertical-align: top;
  overflow-wrap: break-word;
}

.audit-table thead th {
  font-size: 10px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  font-weight: var(--font-weight-medium);
  border-bottom: 1px solid var(--color-border-strong);
  padding-top: 0;
}

.audit-table thead th:first-child {
  width: 28%;
}

.audit-table tbody th {
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.audit-table tbody td {
  color: var(--color-text-secondary);
}

.audit-table tbody tr:last-child th,
.audit-table tbody tr:last-child td {
  border-bottom: 0;
  padding-bottom: 0;
}

.workflow__hash-notes {
  list-style: none;
  margin: 0;
  padding: var(--space-3) 0 0;
  border-top: 1px dashed var(--color-border);
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-size: var(--text-xs);
  line-height: 1.68;
  color: var(--color-text-secondary);
}

.workflow__hash-notes li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.workflow__hash-label {
  flex-shrink: 0;
  font-size: 10px;
  letter-spacing: 0.04em;
  padding: 2px 7px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--color-border);
  background-color: var(--color-bg);
  color: var(--color-text-primary);
  white-space: nowrap;
  margin-top: 1px;
}

/* ---------- Governance matrix ---------- */
.gov {
  padding: var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.gov-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: var(--text-xs);
  line-height: 1.7;
}

.gov-table th,
.gov-table td {
  text-align: left;
  vertical-align: top;
  padding: var(--space-4) var(--space-4);
  border-bottom: 1px solid var(--color-border);
  overflow-wrap: break-word;
}

.gov-table thead th {
  border-bottom: 1px solid var(--color-border-strong);
  padding-top: 0;
}

.gov-table tbody tr:last-child th,
.gov-table tbody tr:last-child td {
  border-bottom: 0;
  padding-bottom: 0;
}

.gov__dim-head {
  width: 18%;
  font-size: 10px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  font-weight: var(--font-weight-medium);
}

.gov__col-head {
  width: 41%;
}

.gov__brand {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.4;
  margin-bottom: 3px;
}

.gov__route {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 10px;
  letter-spacing: 0.04em;
  color: var(--color-accent);
  padding: 1px 6px;
  border: 1px solid var(--color-accent-border);
  border-radius: 9999px;
  white-space: nowrap;
}

.gov__route:hover {
  background-color: var(--color-accent-subtle);
}

.gov__route-arrow {
  line-height: 1;
}

.gov__col-title {
  display: block;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  line-height: 1.5;
  margin-bottom: 3px;
}

.gov__col-stack {
  display: block;
  font-size: 10px;
  line-height: 1.55;
  color: var(--color-text-muted);
  letter-spacing: 0.01em;
}

.gov__row-head {
  width: 18%;
  padding-right: var(--space-5) !important;
}

.gov__label {
  display: block;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.4;
  margin-bottom: 5px;
}

.gov__q {
  display: block;
  font-size: 10px;
  font-weight: var(--font-weight-regular);
  color: var(--color-text-muted);
  line-height: 1.55;
  letter-spacing: 0.01em;
}

.gov__cell {
  color: var(--color-text-secondary);
}

.gov__cell :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.92em;
  padding: 1px 5px;
  border-radius: var(--radius-xs);
  background-color: var(--color-bg);
  border: 1px solid var(--color-border);
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.gov__principles {
  list-style: none;
  margin: 0;
  padding: var(--space-4) 0 0;
  border-top: 1px dashed var(--color-border);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.gov__principles li {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  font-size: var(--text-xs);
  line-height: 1.68;
  color: var(--color-text-secondary);
}

.gov__principles li .mono {
  flex-shrink: 0;
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--color-accent);
  padding-top: 2px;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* ---------- 响应式 ---------- */
@media (max-width: 900px) {
  .workflow__track {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px 10px;
  }

  .workflow__arrow {
    display: none;
  }
}

@media (max-width: 860px) {
  .workflow__cols {
    grid-template-columns: 1fr;
  }

  .gov-table,
  .gov-table thead,
  .gov-table tbody,
  .gov-table tr,
  .gov-table th,
  .gov-table td {
    display: block;
    width: auto;
  }

  .gov-table thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
  }

  .gov-table tbody tr {
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background-color: var(--color-bg);
    padding: var(--space-4);
    margin-bottom: var(--space-3);
  }

  .gov-table tbody tr:last-child {
    margin-bottom: 0;
  }

  .gov-table tbody th,
  .gov-table tbody td {
    border: 0;
    padding: 0 !important;
  }

  .gov__row-head {
    margin-bottom: var(--space-3);
    padding-bottom: var(--space-3) !important;
    border-bottom: 1px dashed var(--color-border) !important;
  }

  .gov__q {
    font-size: 11px;
  }

  .gov__cell {
    margin-top: var(--space-3);
    padding: 10px 12px !important;
    border: 1px solid var(--color-border) !important;
    border-left: 2px solid var(--color-accent-border) !important;
    border-radius: 0 var(--radius-xs) var(--radius-xs) 0 !important;
    background-color: var(--color-surface);
    overflow-wrap: anywhere;
  }

  .gov__cell::before {
    content: attr(data-label);
    display: block;
    font-family: var(--font-mono);
    font-size: 10px;
    letter-spacing: 0.04em;
    color: var(--color-accent);
    margin-bottom: 5px;
  }
}

@media (max-width: 640px) {
  .oss__head {
    margin-bottom: var(--space-6);
  }

  .oss__title {
    font-size: var(--text-lg);
  }

  .oss__section {
    margin-top: var(--space-8);
  }

  .oss__list {
    gap: var(--space-4);
  }

  .oss-card,
  .workflow__detail,
  .workflow__audit,
  .gov {
    padding: var(--space-5) var(--space-4);
  }

  .oss-item__note {
    padding: var(--space-3);
  }

  .workflow__track {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px 10px;
  }

  .workflow__node {
    padding: var(--space-3);
  }

  .workflow__next {
    white-space: normal;
  }

  .audit-table {
    display: block;
  }

  .audit-table thead {
    display: none;
  }

  .audit-table tbody,
  .audit-table tr,
  .audit-table th,
  .audit-table td {
    display: block;
    width: auto;
  }

  .audit-table tbody tr {
    padding: var(--space-3) 0;
    border-bottom: 1px solid var(--color-border);
  }

  .audit-table tbody tr:last-child {
    padding-bottom: 0;
  }

  .audit-table tbody th,
  .audit-table tbody td {
    border: 0;
    padding: 0;
  }

  .audit-table tbody td {
    margin-top: 3px;
  }

  .workflow__hash-notes li {
    flex-direction: column;
    gap: 4px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .workflow__node,
  .workflow__tool,
  .oss-item__repo {
    transition: none;
  }

  .workflow__node:active {
    transform: none;
  }

  .workflow__node.is-attack-pulse,
  .workflow__guard.is-hit,
  .workflow__audit.is-hit {
    animation: none;
  }
}

@media print {
  .oss__section {
    margin-top: 16px;
    break-inside: avoid;
  }

  .oss-card,
  .workflow__detail,
  .workflow__audit,
  .gov {
    padding: 0 !important;
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
    box-shadow: none !important;
  }

  .oss-item__ver,
  .oss-item__repo,
  .oss-item__note,
  .workflow__node,
  .workflow__col,
  .workflow__guard,
  .gov-table tbody tr,
  .workflow__hash-label {
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
    color: #222222 !important;
  }

  .oss-item__repo-arrow {
    color: #222222 !important;
  }

  .workflow__node {
    box-shadow: none !important;
  }

  .workflow__tools {
    display: none !important;
  }

  .workflow__audit {
    display: flex !important;
    margin-top: 14px;
  }

  .workflow__col--ok,
  .workflow__col--no {
    border-top-color: #999999 !important;
  }

  .workflow__col-title,
  .workflow__list li,
  .gov-table th,
  .gov-table td {
    color: #222222 !important;
  }
}
</style>
