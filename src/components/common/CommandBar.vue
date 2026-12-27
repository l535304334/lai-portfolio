<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { Search, CornerDownLeft, ArrowUp, ArrowDown, ExternalLink, Copy, Check } from 'lucide-vue-next'
import { useCommandBar } from '@/composables/useCommandBar'

interface CommandItem {
  label: string
  hint: string
  action: () => void | Promise<void>
  external?: boolean
  copy?: boolean
}

const router = useRouter()
const { isOpen, close: closeBar, toggle: toggleBar } = useCommandBar()
const query = ref('')
const selectedIndex = ref(0)
const copied = ref(false)
const inputRef = ref<HTMLInputElement | null>(null)
const listRef = ref<HTMLDivElement | null>(null)

async function copyEmail() {
  try {
    await navigator.clipboard.writeText('535304334@qq.com')
    copied.value = true
    setTimeout(() => {
      copied.value = false
      closeBar()
    }, 650)
  } catch {
    closeBar()
  }
}

const commands: CommandItem[] = [
  { label: '首页', hint: '/', action: () => { router.push('/'); closeBar() } },
  { label: '项目 · 自适应刷题系统（LinUCB）', hint: '/projects/adaptive-quiz-system', action: () => { router.push('/projects/adaptive-quiz-system'); closeBar() } },
  { label: '项目 · 通用离线刷题系统 v1.0', hint: '/projects/interactive-quiz-system', action: () => { router.push('/projects/interactive-quiz-system'); closeBar() } },
  { label: '项目 · 江南出行智慧服务平台', hint: '/projects/jiangnan-travel', action: () => { router.push('/projects/jiangnan-travel'); closeBar() } },
  { label: '项目 · 两地 Love 微信小程序', hint: '/projects/love-letter', action: () => { router.push('/projects/love-letter'); closeBar() } },
  { label: 'AI 与开源 Agent Skills', hint: '/ai-engineering', action: () => { router.push('/ai-engineering'); closeBar() } },
  { label: '在线简历（支持打印 PDF）', hint: '/resume', action: () => { router.push('/resume'); closeBar() } },
  { label: '关于我', hint: '/about', action: () => { router.push('/about'); closeBar() } },
  { label: '复制联系邮箱', hint: '535304334@qq.com', copy: true, action: copyEmail },
  { label: '打开 GitHub 主页', hint: 'github.com/l535304334', external: true, action: () => { window.open('https://github.com/l535304334', '_blank', 'noopener,noreferrer'); closeBar() } },
]

const filteredCommands = computed(() => {
  if (!query.value.trim()) return commands
  const q = query.value.toLowerCase().trim()
  return commands.filter(
    (c) => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q),
  )
})

watch(isOpen, (open) => {
  query.value = ''
  selectedIndex.value = 0
  copied.value = false
  if (open) {
    nextTick(() => inputRef.value?.focus())
  }
})

watch(filteredCommands, () => {
  selectedIndex.value = 0
})

function scrollToSelected() {
  nextTick(() => {
    const items = listRef.value?.querySelectorAll('[role="option"]')
    const item = items?.[selectedIndex.value] as HTMLElement | undefined
    item?.scrollIntoView({ block: 'nearest' })
  })
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    if (filteredCommands.value.length > 0) {
      selectedIndex.value = Math.min(selectedIndex.value + 1, filteredCommands.value.length - 1)
      scrollToSelected()
    }
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    selectedIndex.value = Math.max(selectedIndex.value - 1, 0)
    scrollToSelected()
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const item = filteredCommands.value[selectedIndex.value]
    if (item) item.action()
  } else if (e.key === 'Escape') {
    e.preventDefault()
    closeBar()
  }
}

function onGlobalKeyDown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    toggleBar()
    return
  }
  if (e.key === 'Escape' && isOpen.value) {
    e.preventDefault()
    closeBar()
  }
}

onMounted(() => window.addEventListener('keydown', onGlobalKeyDown))
onUnmounted(() => window.removeEventListener('keydown', onGlobalKeyDown))
</script>

<template>
  <Teleport to="body">
    <Transition name="cmdbar">
      <div v-if="isOpen" class="cmdbar__overlay" @click.self="closeBar">
        <div class="cmdbar" role="dialog" aria-modal="true" aria-label="快捷命令栏">
          <div class="cmdbar__input-wrap">
            <Search :size="17" :stroke-width="1.75" class="cmdbar__search-icon" aria-hidden="true" />
            <input
              ref="inputRef"
              v-model="query"
              type="text"
              class="cmdbar__input"
              placeholder="搜索项目、页面或快捷操作..."
              aria-label="搜索命令"
              @keydown="onKeyDown"
            />
            <kbd class="kbd">ESC</kbd>
          </div>

          <div ref="listRef" class="cmdbar__list" role="listbox">
            <button
              v-for="(item, i) in filteredCommands"
              :key="item.label"
              type="button"
              role="option"
              :aria-selected="i === selectedIndex"
              class="cmdbar__item"
              :class="{ 'cmdbar__item--active': i === selectedIndex }"
              @click="item.action()"
              @mouseenter="selectedIndex = i"
            >
              <span class="cmdbar__item-label">
                {{ item.copy && copied ? '已复制邮箱：535304334@qq.com' : item.label }}
              </span>
              <span class="cmdbar__item-meta mono">
                <span>{{ item.hint }}</span>
                <ExternalLink v-if="item.external" :size="12" aria-hidden="true" />
                <Check v-else-if="item.copy && copied" :size="12" aria-hidden="true" />
                <Copy v-else-if="item.copy" :size="12" aria-hidden="true" />
              </span>
            </button>

            <div v-if="filteredCommands.length === 0" class="cmdbar__empty">
              未找到匹配项
            </div>
          </div>

          <div class="cmdbar__footer mono">
            <span class="cmdbar__hint">
              <ArrowUp :size="12" aria-hidden="true" />
              <ArrowDown :size="12" aria-hidden="true" />
              选择
            </span>
            <span class="cmdbar__hint">
              <CornerDownLeft :size="12" aria-hidden="true" />
              执行
            </span>
          </div>
        </div>
      </div>
    </Transition>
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
  background-color: rgba(0, 0, 0, 0.62);
  backdrop-filter: blur(4px);
}

.cmdbar {
  width: 92%;
  max-width: 600px;
  max-height: 62vh;
  display: flex;
  flex-direction: column;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xl);
  overflow: hidden;
}

.cmdbar__input-wrap {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid var(--color-border);
}

.cmdbar__search-icon {
  color: var(--color-text-muted);
  flex-shrink: 0;
}

.cmdbar__input {
  flex: 1;
  font-size: var(--text-sm);
  font-family: var(--font-body);
  color: var(--color-text-primary);
  background: none;
  border: none;
  outline: none;
}

.cmdbar__input::placeholder {
  color: var(--color-text-muted);
}

.cmdbar__list {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-2);
}

.cmdbar__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
  padding: var(--space-3) var(--space-3);
  border-radius: var(--radius-sm);
  text-align: left;
  transition: background-color var(--transition-fast);
}

.cmdbar__item--active {
  background-color: var(--color-accent-subtle);
}

.cmdbar__item-label {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
}

.cmdbar__item--active .cmdbar__item-label {
  color: var(--color-accent);
}

.cmdbar__item-meta {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-size: 11px;
  color: var(--color-text-muted);
  flex-shrink: 0;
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
  gap: var(--space-4);
  padding: var(--space-2) var(--space-5);
  border-top: 1px solid var(--color-border);
  background-color: var(--color-surface-elevated);
}

.cmdbar__hint {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--color-text-muted);
}

.cmdbar-enter-active,
.cmdbar-leave-active {
  transition: opacity var(--duration-fast) var(--ease-out), transform var(--duration-fast) var(--ease-out);
}

.cmdbar-enter-from,
.cmdbar-leave-to {
  opacity: 0;
  transform: scale(0.98) translateY(-6px);
}
</style>
