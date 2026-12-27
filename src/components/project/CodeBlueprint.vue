<script setup lang="ts">
import { ref } from 'vue'
import { Check, Copy } from 'lucide-vue-next'
import type { CodeBlueprint } from '@/types/project'

/**
 * CodeBlueprint — 机制蓝图代码块
 *
 * - html 由 content 插件在构建时用 Shiki 预渲染，组件不直接依赖 Shiki。
 * - 四角定位标、文件名/语言标头、复制代码按钮；浅深主题与打印样式在下方处理。
 */
const props = withDefaults(
  defineProps<{
    blueprint: CodeBlueprint
    index?: number
  }>(),
  {
    index: 1,
  },
)

const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | null = null

async function copyCode(): Promise<void> {
  let ok = false
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(props.blueprint.code)
      ok = true
    }
  } catch {
    ok = false
  }
  if (!ok) {
    try {
      const textarea = document.createElement('textarea')
      textarea.value = props.blueprint.code
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      ok = document.execCommand('copy')
      document.body.removeChild(textarea)
    } catch {
      ok = false
    }
  }
  copied.value = ok
  if (copiedTimer) clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => {
    copied.value = false
    copiedTimer = null
  }, 1800)
}
</script>

<template>
  <figure class="blueprint">
    <span class="blueprint__marks" aria-hidden="true" />
    <header class="blueprint__head">
      <div class="blueprint__id">
        <span class="blueprint__num mono">BP.{{ String(index).padStart(2, '0') }}</span>
        <h3 class="blueprint__title">{{ blueprint.title }}</h3>
      </div>
      <div class="blueprint__meta">
        <span v-if="blueprint.filename" class="blueprint__file mono">{{ blueprint.filename }}</span>
        <span v-if="blueprint.language" class="blueprint__lang mono">{{ blueprint.language }}</span>
        <button
          type="button"
          class="blueprint__copy no-print"
          :aria-label="`复制代码：${blueprint.title}`"
          @click="copyCode"
        >
          <component :is="copied ? Check : Copy" :size="12" :stroke-width="2" aria-hidden="true" />
          <span>{{ copied ? '已复制' : '复制代码' }}</span>
        </button>
      </div>
    </header>
    <!-- html 来自构建时 Shiki 预渲染（项目 md 为本地可信内容） -->
    <div class="blueprint__code" v-html="blueprint.html" />
    <figcaption v-if="blueprint.caption" class="blueprint__caption">
      {{ blueprint.caption }}
    </figcaption>
  </figure>
</template>

<style scoped>
.blueprint {
  position: relative;
  min-width: 0;
  margin: 0;
  background-color: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  overflow: hidden;
}

/* 四角定位标：8 段细线拼出四个直角 */
.blueprint__marks {
  position: absolute;
  inset: 5px;
  z-index: 1;
  pointer-events: none;
  background:
    linear-gradient(var(--color-accent), var(--color-accent)) top left / 8px 1px no-repeat,
    linear-gradient(var(--color-accent), var(--color-accent)) top left / 1px 8px no-repeat,
    linear-gradient(var(--color-accent), var(--color-accent)) top right / 8px 1px no-repeat,
    linear-gradient(var(--color-accent), var(--color-accent)) top right / 1px 8px no-repeat,
    linear-gradient(var(--color-accent), var(--color-accent)) bottom left / 8px 1px no-repeat,
    linear-gradient(var(--color-accent), var(--color-accent)) bottom left / 1px 8px no-repeat,
    linear-gradient(var(--color-accent), var(--color-accent)) bottom right / 8px 1px no-repeat,
    linear-gradient(var(--color-accent), var(--color-accent)) bottom right / 1px 8px no-repeat;
  opacity: 0.55;
}

.blueprint__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  padding: var(--space-4) var(--space-4) var(--space-3);
  border-bottom: 1px solid var(--color-border);
}

.blueprint__id {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.blueprint__num {
  font-size: 10px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.1em;
  color: var(--color-accent);
}

.blueprint__title {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  line-height: 1.45;
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.blueprint__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
  justify-content: flex-end;
}

.blueprint__file,
.blueprint__lang {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  padding: 2px 8px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--color-border);
  background-color: var(--color-surface);
  color: var(--color-text-secondary);
  font-size: 10.5px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.blueprint__lang {
  color: var(--color-accent);
  border-color: var(--color-accent-border);
  background-color: var(--color-accent-subtle);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.blueprint__copy {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 1.75rem;
  padding: 0 10px;
  border-radius: 9999px;
  border: 1px solid var(--color-border-strong);
  background-color: var(--color-bg);
  color: var(--color-text-secondary);
  font-family: inherit;
  font-size: 11px;
  font-weight: var(--font-weight-medium);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.blueprint__copy:hover {
  border-color: var(--color-accent-border);
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
}

.blueprint__copy:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.blueprint__code {
  min-width: 0;
  max-width: 100%;
  overflow-x: auto;
  background-color: var(--code-bg, #1b1a17);
  overscroll-behavior-x: contain;
}

.blueprint__code :deep(.shiki) {
  margin: 0;
  border: 0;
  border-radius: 0;
  padding: var(--space-4);
  font-size: 12.5px;
  line-height: 1.7;
  background-color: transparent !important;
}

.blueprint__code :deep(pre:not(.shiki)) {
  margin: 0;
  padding: var(--space-4);
  background-color: transparent !important;
  color: #e6e1d6;
  font-family: var(--font-mono);
  font-size: 12.5px;
  line-height: 1.7;
  overflow-x: auto;
}

.blueprint__caption {
  padding: var(--space-3) var(--space-4);
  border-top: 1px solid var(--color-border);
  font-size: var(--text-xs);
  line-height: 1.6;
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

[data-theme='dark'] .blueprint__marks {
  opacity: 0.8;
}

@media (prefers-reduced-motion: reduce) {
  .blueprint__copy {
    transition: none;
  }
}

@media print {
  .blueprint {
    break-inside: avoid;
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
  }

  .blueprint__marks,
  .blueprint__copy {
    display: none !important;
  }

  .blueprint__code {
    background-color: #ffffff !important;
  }

  .blueprint__code :deep(.shiki),
  .blueprint__code :deep(pre:not(.shiki)) {
    background-color: #ffffff !important;
    color: #111111 !important;
    font-size: 10.5px !important;
  }

  .blueprint__code :deep(.shiki span) {
    color: #111111 !important;
  }

  .blueprint__file,
  .blueprint__lang {
    background-color: #ffffff !important;
    border-color: #d4d4d4 !important;
    color: #333333 !important;
  }
}
</style>
