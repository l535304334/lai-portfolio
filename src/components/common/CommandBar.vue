<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useCommandBar } from '@/composables/useCommandBar'
import { useTheme } from '@/composables/useTheme'

type CommandGroupName = '页面导航' | '项目案例' | '快捷操作'

interface CommandItem {
  id: string
  group: CommandGroupName
  label: string
  hint: string
  action: () => void | Promise<void>
}

interface CommandGroup {
  name: CommandGroupName
  items: Array<CommandItem & { flatIndex: number }>
}

const router = useRouter()
const { isOpen, close: closeBar, toggle: toggleBar } = useCommandBar()
const { resolved, setMode } = useTheme()

const query = ref('')
const selectedIndex = ref(0)
const copied = ref(false)
const inputRef = ref<HTMLInputElement | null>(null)
const listRef = ref<HTMLElement | null>(null)
const dialogRef = ref<HTMLElement | null>(null)

let previousFocus: HTMLElement | null = null
let previousBodyOverflow = ''
let restoreFocusOnClose = true
let copyTimer: number | null = null

const GROUP_ORDER: CommandGroupName[] = ['页面导航', '项目案例', '快捷操作']

function clearCopyTimer() {
  if (copyTimer !== null) {
    window.clearTimeout(copyTimer)
    copyTimer = null
  }
}

function dismiss(restoreFocus = true) {
  restoreFocusOnClose = restoreFocus
  closeBar()
}

function navigate(path: string) {
  router.push(path)
  dismiss(false)
}

function toggleTheme() {
  setMode(resolved.value === 'dark' ? 'light' : 'dark')
  dismiss(true)
}

async function copyEmail() {
  clearCopyTimer()
  try {
    await navigator.clipboard.writeText('535304334@qq.com')
    copied.value = true
    copyTimer = window.setTimeout(() => {
      copied.value = false
      copyTimer = null
      dismiss(true)
    }, 600)
  } catch {
    dismiss(true)
  }
}

const commands = computed<CommandItem[]>(() => [
  { id: 'nav-home', group: '页面导航', label: '首页', hint: '/', action: () => navigate('/') },
  {
    id: 'nav-ai',
    group: '页面导航',
    label: '开源与 Agent Skills',
    hint: '/ai-engineering',
    action: () => navigate('/ai-engineering'),
  },
  { id: 'nav-resume', group: '页面导航', label: '简历', hint: '/resume', action: () => navigate('/resume') },
  { id: 'nav-about', group: '页面导航', label: '关于', hint: '/about', action: () => navigate('/about') },

  {
    id: 'proj-jiangnan',
    group: '项目案例',
    label: '江南出行智慧服务平台',
    hint: '/projects/jiangnan-travel',
    action: () => navigate('/projects/jiangnan-travel'),
  },
  {
    id: 'proj-adaptive',
    group: '项目案例',
    label: '自适应刷题系统',
    hint: '/projects/adaptive-quiz-system',
    action: () => navigate('/projects/adaptive-quiz-system'),
  },
  {
    id: 'proj-love',
    group: '项目案例',
    label: '两地 Love 微信小程序',
    hint: '/projects/love-letter',
    action: () => navigate('/projects/love-letter'),
  },
  {
    id: 'proj-interactive',
    group: '项目案例',
    label: '通用离线刷题系统',
    hint: '/projects/interactive-quiz-system',
    action: () => navigate('/projects/interactive-quiz-system'),
  },

  {
    id: 'act-theme',
    group: '快捷操作',
    label: '切换浅色 / 深色模式',
    hint: resolved.value === 'dark' ? '当前：深色' : '当前：浅色',
    action: toggleTheme,
  },
  {
    id: 'act-email',
    group: '快捷操作',
    label: '复制邮箱',
    hint: '535304334@qq.com',
    action: copyEmail,
  },
  {
    id: 'act-github',
    group: '快捷操作',
    label: 'GitHub',
    hint: 'github.com/l535304334',
    action: () => {
      window.open('https://github.com/l535304334', '_blank', 'noopener,noreferrer')
      dismiss(true)
    },
  },
])

const filteredCommands = computed(() => {
  const q = query.value.toLowerCase().trim()
  if (!q) return commands.value
  return commands.value.filter(
    (c) =>
      c.label.toLowerCase().includes(q) ||
      c.hint.toLowerCase().includes(q) ||
      c.group.toLowerCase().includes(q),
  )
})

const groupedCommands = computed<CommandGroup[]>(() => {
  let cursor = 0
  return GROUP_ORDER.map((name) => {
    const items = filteredCommands.value
      .filter((c) => c.group === name)
      .map((item) => ({ ...item, flatIndex: cursor++ }))
    return { name, items }
  }).filter((g) => g.items.length > 0)
})

const flatVisibleCommands = computed(() => groupedCommands.value.flatMap((g) => g.items))

const activeItemId = computed(() => flatVisibleCommands.value[selectedIndex.value]?.id)

function scrollActiveIntoView() {
  nextTick(() => {
    const active = listRef.value?.querySelector<HTMLElement>(`[data-cmd-index="${selectedIndex.value}"]`)
    active?.scrollIntoView({ block: 'nearest' })
  })
}

watch(isOpen, (open) => {
  if (open) {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    restoreFocusOnClose = true
    query.value = ''
    selectedIndex.value = 0
    copied.value = false
    nextTick(() => inputRef.value?.focus())
  } else {
    clearCopyTimer()
    copied.value = false
    document.body.style.overflow = previousBodyOverflow
    const target = previousFocus
    previousFocus = null
    if (restoreFocusOnClose && target && target.isConnected) {
      nextTick(() => target.focus())
    }
    restoreFocusOnClose = true
  }
})

watch(query, () => {
  selectedIndex.value = 0
})

watch(selectedIndex, () => {
  if (isOpen.value) scrollActiveIntoView()
})

function onDialogKeyDown(e: KeyboardEvent) {
  if (e.key !== 'Tab' || !dialogRef.value) return
  const focusable = Array.from(
    dialogRef.value.querySelectorAll<HTMLElement>(
      'input:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => el.offsetParent !== null)
  if (focusable.length === 0) return
  const first = focusable[0]!
  const last = focusable[focusable.length - 1]!
  const active = document.activeElement as HTMLElement | null
  if (e.shiftKey) {
    if (!active || active === first || !dialogRef.value.contains(active)) {
      e.preventDefault()
      last.focus()
    }
  } else if (!active || active === last || !dialogRef.value.contains(active)) {
    e.preventDefault()
    first.focus()
  }
}

function onKeyDown(e: KeyboardEvent) {
  // 拦截中文/日文等 IME 组合态按键，避免回车误触发跳转
  if (e.isComposing || e.keyCode === 229) return

  const total = flatVisibleCommands.value.length
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    if (total > 0) {
      selectedIndex.value = (selectedIndex.value + 1) % total
    }
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    if (total > 0) {
      selectedIndex.value = (selectedIndex.value - 1 + total) % total
    }
  } else if (e.key === 'Home') {
    e.preventDefault()
    if (total > 0) selectedIndex.value = 0
  } else if (e.key === 'End') {
    e.preventDefault()
    if (total > 0) selectedIndex.value = total - 1
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const item = flatVisibleCommands.value[selectedIndex.value]
    if (item) item.action()
  } else if (e.key === 'Escape') {
    e.preventDefault()
    dismiss(true)
  }
}

function onGlobalKeyDown(e: KeyboardEvent) {
  if (e.isComposing || e.keyCode === 229) return
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    if (isOpen.value) {
      dismiss(true)
    } else {
      toggleBar()
    }
    return
  }
  if (e.key === 'Escape' && isOpen.value) {
    e.preventDefault()
    dismiss(true)
  }
}

onMounted(() => window.addEventListener('keydown', onGlobalKeyDown))
onUnmounted(() => {
  clearCopyTimer()
  if (isOpen.value) {
    document.body.style.overflow = previousBodyOverflow
  }
  window.removeEventListener('keydown', onGlobalKeyDown)
})
</script>

<template>
  <Teleport to="body">
    <div v-if="isOpen" class="cmdbar__overlay" @click.self="dismiss(true)">
      <div
        ref="dialogRef"
        class="cmdbar"
        role="dialog"
        aria-modal="true"
        aria-label="快捷跳转与操作"
        @keydown="onDialogKeyDown"
      >
        <div class="cmdbar__input-wrap">
          <input
            ref="inputRef"
            v-model="query"
            type="text"
            class="cmdbar__input"
            placeholder="搜索页面、项目或快捷操作..."
            aria-label="搜索命令"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdbar-listbox"
            :aria-activedescendant="activeItemId"
            @keydown="onKeyDown"
          />
          <kbd class="kbd">ESC</kbd>
        </div>

        <div id="cmdbar-listbox" ref="listRef" class="cmdbar__list" role="listbox" aria-label="命令列表">
          <div
            v-for="group in groupedCommands"
            :key="group.name"
            class="cmdbar__group"
            role="group"
            :aria-label="group.name"
          >
            <div class="cmdbar__group-label" aria-hidden="true">{{ group.name }}</div>
            <button
              v-for="item in group.items"
              :id="item.id"
              :key="item.id"
              type="button"
              role="option"
              :data-cmd-index="item.flatIndex"
              :aria-selected="item.flatIndex === selectedIndex"
              class="cmdbar__item"
              :class="{ 'cmdbar__item--active': item.flatIndex === selectedIndex }"
              @click="item.action()"
              @mouseenter="selectedIndex = item.flatIndex"
            >
              <span class="cmdbar__label">{{ copied && item.id === 'act-email' ? '已复制邮箱' : item.label }}</span>
              <span class="cmdbar__hint mono">{{ item.hint }}</span>
            </button>
          </div>
          <p v-if="flatVisibleCommands.length === 0" class="cmdbar__empty">无匹配项</p>
        </div>

        <div class="cmdbar__footer" aria-hidden="true">
          <span><kbd class="kbd">↑↓</kbd> 选择</span>
          <span class="cmdbar__dot">·</span>
          <span><kbd class="kbd">↵</kbd> 打开</span>
          <span class="cmdbar__dot">·</span>
          <span><kbd class="kbd">ESC</kbd> 关闭</span>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.cmdbar__overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding-top: 14vh;
  background-color: rgba(19, 19, 17, 0.38);
  backdrop-filter: blur(4px);
}

.cmdbar {
  width: 92%;
  max-width: 540px;
  max-height: 68vh;
  display: flex;
  flex-direction: column;
  background-color: var(--color-card);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card-hover);
  overflow: hidden;
}

.cmdbar__input-wrap {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.cmdbar__input {
  flex: 1;
  min-width: 0;
  font-family: var(--font-body);
  font-size: var(--text-sm);
  color: var(--color-text-primary);
  background: none;
  border: none;
  outline: none;
}

.cmdbar__input::placeholder {
  color: var(--color-text-muted);
}

.cmdbar__list {
  overflow-y: auto;
  padding: var(--space-2);
  overscroll-behavior: contain;
}

.cmdbar__group + .cmdbar__group {
  margin-top: var(--space-2);
  padding-top: var(--space-2);
  border-top: 1px solid var(--color-border);
}

.cmdbar__group-label {
  padding: 2px var(--space-3) 6px;
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
  letter-spacing: 0.04em;
}

.cmdbar__item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-xs);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  text-align: left;
  transition: background-color var(--transition-fast), color var(--transition-fast);
}

.cmdbar__item--active {
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
  font-weight: var(--font-weight-medium);
}

.cmdbar__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cmdbar__hint {
  font-size: 11px;
  color: var(--color-text-muted);
  flex-shrink: 0;
}

.cmdbar__item--active .cmdbar__hint {
  color: var(--color-accent);
}

.cmdbar__empty {
  padding: var(--space-6);
  text-align: center;
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.cmdbar__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px var(--space-4);
  border-top: 1px solid var(--color-border);
  background-color: var(--color-surface);
  font-size: 11px;
  color: var(--color-text-muted);
}

.cmdbar__footer > span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.cmdbar__dot {
  color: var(--color-border-strong);
}

@media (max-width: 480px) {
  .cmdbar__overlay {
    padding-top: 10vh;
  }

  .cmdbar__hint {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cmdbar__item {
    transition: none;
  }
}
</style>
