<script setup lang="ts">
import { computed } from 'vue'
import { useScrollReveal } from '@/composables/useScrollReveal'
import type { WorkflowData, WorkflowRole } from '@/data/ai-practice/workflow'
import { workflowData } from '@/data/ai-practice/workflow'

defineProps<{
  /** 允许外部覆盖数据，默认用 SSOT */
  data?: WorkflowData
}>()

const data = computed(() => workflowData)

// 拆分上下两排：上排前 3 步（左→右），下排后 3 步反转（部署上线在左、测试验证在右）
const topRow = computed(() => data.value.steps.slice(0, 3))
const bottomRow = computed(() => data.value.steps.slice(3, 6).reverse())

// 角色元数据：标签 + 颜色 token
const roleMeta: Record<WorkflowRole, { label: string; color: string }> = {
  human: { label: '人', color: 'amber' },
  'human-ai': { label: '人 + AI', color: 'blue' },
  'ai-assist': { label: 'AI 辅助', color: 'violet' },
}

function roleClass(role: WorkflowRole): string {
  return `wf-node--${roleMeta[role].color}`
}

function roleLabel(role: WorkflowRole): string {
  return roleMeta[role].label
}

// Scroll Reveal — 整体入场
const { target: diagramRef } = useScrollReveal()
</script>

<template>
  <section
    ref="diagramRef"
    class="wf"
    :aria-label="data.title"
  >
    <header class="wf__head" data-reveal-direction="up">
      <p class="wf__eyebrow mono">// AI 协作模型</p>
      <h2 class="wf__title">{{ data.title }}</h2>
      <p class="wf__subtitle">{{ data.subtitle }}</p>
    </header>

    <!-- U 形工作流：上排 → / 中间 ↓ / 下排 ← -->
    <div class="wf__canvas">
      <!-- 上排：需求分析 → 方案设计 → 编码实现 -->
      <ol class="wf__row wf__row--top" data-stagger-group>
        <li
          v-for="(step, i) in topRow"
          :key="step.id"
          class="wf-node"
          :class="roleClass(step.role)"
          :data-stagger-index="i"
        >
          <span class="wf-node__index mono">{{ String(i + 1).padStart(2, '0') }}</span>
          <div class="wf-node__body">
            <h3 class="wf-node__label">{{ step.label }}</h3>
            <p class="wf-node__hint">{{ step.hint }}</p>
          </div>
          <span class="wf-node__badge mono" :class="roleClass(step.role)">{{ roleLabel(step.role) }}</span>
          <!-- 上排节点间向右箭头（最后一个除外） -->
          <span v-if="i < topRow.length - 1" class="wf-arrow wf-arrow--right" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
        </li>
      </ol>

      <!-- 中间向下转折：编码实现 → 测试验证 -->
      <div class="wf__turn" aria-hidden="true">
        <svg viewBox="0 0 24 48" width="24" height="48"><path d="M12 0v40M6 34l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </div>

      <!-- 下排：部署上线 ← 代码审查 ← 测试验证（视觉左→右，箭头右→左） -->
      <ol class="wf__row wf__row--bottom" data-stagger-group>
        <li
          v-for="(step, i) in bottomRow"
          :key="step.id"
          class="wf-node"
          :class="roleClass(step.role)"
          :data-stagger-index="i + 3"
        >
          <!-- 下排节点间向左箭头（最后一个除外，即测试验证前显示） -->
          <span v-if="i < bottomRow.length - 1" class="wf-arrow wf-arrow--left" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M19 12H5M11 6L5 12l6 6" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
          <span class="wf-node__index mono">{{ String(6 - i).padStart(2, '0') }}</span>
          <div class="wf-node__body">
            <h3 class="wf-node__label">{{ step.label }}</h3>
            <p class="wf-node__hint">{{ step.hint }}</p>
          </div>
          <span class="wf-node__badge mono" :class="roleClass(step.role)">{{ roleLabel(step.role) }}</span>
        </li>
      </ol>
    </div>

    <!-- 图例：角色色说明 -->
    <footer class="wf__legend" data-reveal-direction="up">
      <span class="wf-legend__item">
        <span class="wf-legend__dot wf-legend__dot--amber"></span>
        <span class="mono">人</span>
        <span class="wf-legend__desc">关键决策，不可替代</span>
      </span>
      <span class="wf-legend__item">
        <span class="wf-legend__dot wf-legend__dot--blue"></span>
        <span class="mono">人 + AI</span>
        <span class="wf-legend__desc">人机协作，AI 加速</span>
      </span>
      <span class="wf-legend__item">
        <span class="wf-legend__dot wf-legend__dot--violet"></span>
        <span class="mono">AI 辅助</span>
        <span class="wf-legend__desc">AI 主导执行，人审查</span>
      </span>
    </footer>
  </section>
</template>

<style scoped>
/* WorkflowDiagram — AI 实践工作流
 * U 形布局：上排→ / 转折↓ / 下排←
 * surface 节点 + 角色色 badge + 箭头连接
 * 双模式通过 CSS 变量自适配，零横向溢出 */
.wf {
  margin: var(--space-12) 0;
  padding: var(--space-8) var(--space-6);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  overflow: hidden;
}

.wf__head {
  max-width: 42rem;
  margin-bottom: var(--space-8);
}

.wf__eyebrow {
  font-size: var(--text-caption);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  margin-bottom: var(--space-2);
  font-weight: var(--font-weight-medium);
}

.wf__title {
  font-size: var(--text-2xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  margin-bottom: var(--space-2);
  line-height: var(--leading-heading);
}

.wf__subtitle {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
}

/* 画布 — U 形容器，垂直堆叠上排/转折/下排 */
.wf__canvas {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
}

.wf__row {
  display: flex;
  align-items: stretch;
  justify-content: center;
  gap: var(--space-3);
  width: 100%;
  list-style: none;
  padding: 0;
  margin: 0;
  flex-wrap: wrap;
}

/* 节点 — surface 卡片 + 角色色 accent 线 */
.wf-node {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  flex: 1 1 0;
  min-width: 0;
  max-width: 16rem;
  padding: var(--space-4) var(--space-4);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out),
    transform var(--transition-fast) var(--ease-out);
}

.wf-node::before {
  content: '';
  position: absolute;
  left: 0;
  top: var(--space-3);
  bottom: var(--space-3);
  width: 2px;
  background-color: var(--color-accent-mark);
  border-radius: 0 var(--radius-xs) var(--radius-xs) 0;
  opacity: 0.7;
  transition: opacity var(--transition-fast) var(--ease-in-out);
}

.wf-node:hover {
  transform: translateY(-3px);
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-md);
}

.wf-node:hover::before {
  opacity: 1;
}

.wf-node__index {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
  flex-shrink: 0;
  padding-top: 2px;
}

.wf-node__body {
  flex: 1;
  min-width: 0;
}

.wf-node__label {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  margin-bottom: var(--space-1);
  line-height: var(--leading-heading);
}

.wf-node__hint {
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
}

.wf-node__badge {
  position: absolute;
  top: var(--space-2);
  right: var(--space-2);
  font-size: 10px;
  padding: 1px 6px;
  border-radius: var(--radius-xs);
  letter-spacing: var(--tracking-micro);
  font-weight: var(--font-weight-medium);
  border: 1px solid currentColor;
  opacity: 0.85;
}

/* 角色色：人=Amber / 人+AI=Blue / AI 辅助=Violet */
.wf-node--amber {
  --node-color: var(--color-accent);
}
.wf-node--amber::before {
  background-color: var(--color-accent-mark);
}
.wf-node--amber .wf-node__badge {
  color: var(--color-accent);
  background-color: color-mix(in srgb, var(--color-accent) 12%, transparent);
}

.wf-node--blue {
  --node-color: #3b82f6;
}
.wf-node--blue::before {
  background-color: #3b82f6;
}
.wf-node--blue .wf-node__badge {
  color: #3b82f6;
  background-color: color-mix(in srgb, #3b82f6 12%, transparent);
}

.wf-node--violet {
  --node-color: #8b5cf6;
}
.wf-node--violet::before {
  background-color: #8b5cf6;
}
.wf-node--violet .wf-node__badge {
  color: #8b5cf6;
  background-color: color-mix(in srgb, #8b5cf6 12%, transparent);
}

/* 箭头 — 节点间连接，绝对定位在节点右侧/左侧 */
.wf-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  color: var(--color-text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
}

.wf-arrow--right {
  right: calc(-1 * (var(--space-3) + 10px));
}

.wf-arrow--left {
  left: calc(-1 * (var(--space-3) + 10px));
}

/* 中间转折箭头 — 上排末端向下排始端 */
.wf__turn {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-accent);
  opacity: 0.6;
}

/* 图例 */
.wf__legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-5);
  margin-top: var(--space-8);
  padding-top: var(--space-5);
  border-top: 1px solid var(--color-border);
  justify-content: center;
}

.wf-legend__item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
}

.wf-legend__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.wf-legend__dot--amber {
  background-color: var(--color-accent-mark);
}

.wf-legend__dot--blue {
  background-color: #3b82f6;
}

.wf-legend__dot--violet {
  background-color: #8b5cf6;
}

.wf-legend__desc {
  color: var(--color-text-muted);
}

/* 响应式：移动端纵向堆叠，箭头隐藏（节点自然向下流） */
@media (max-width: 767px) {
  .wf__row {
    flex-direction: column;
    align-items: stretch;
    gap: var(--space-2);
  }

  .wf-node {
    max-width: none;
  }

  .wf-arrow {
    display: none;
  }

  .wf__turn {
    transform: rotate(0deg);
  }
}

@media (min-width: 768px) {
  .wf {
    padding: var(--space-10) var(--space-8);
  }

  .wf__title {
    font-size: var(--text-3xl);
  }
}

@media (prefers-reduced-motion: reduce) {
  .wf-node,
  .wf-node::before {
    transition: none;
  }

  .wf-node:hover {
    transform: none;
  }
}
</style>
