<script setup lang="ts">
/**
 * CommandBar — ⌘K 命令栏快捷导航
 *
 * 来源：Portfolio Design Review Phase 9 — Interaction System
 * 规范：Raycast 风格，surface-elevated 弹层，键盘导航，fuzzy match
 *
 * 触发：⌘K (macOS) / Ctrl+K (Windows/Linux)
 * 导航：↑↓ 选择 · ↵ 跳转 · esc 关闭
 */
import { computed, onMounted, onUnmounted, ref, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { Search, CornerDownLeft, ArrowUp, ArrowDown } from 'lucide-vue-next'
import { useCommandBar } from '@/composables/useCommandBar'

interface CommandItem {
  label: string
  path: string
  icon?: string
}

const router = useRouter()

// v4: 开合状态提升为模块级单例（NavBar 键位帽按钮共享），见 useCommandBar.ts
const { isOpen, close: closeBar, toggle: toggleBar } = useCommandBar()
const query = ref('')
const selectedIndex = ref(0)
const inputRef = ref<HTMLInputElement | null>(null)
const listRef = ref<HTMLDivElement | null>(null)

// 命令列表 — 全站快捷导航
const commands: CommandItem[] = [
  { label: '首页', path: '/', icon: 'home' },
  { label: '项目详情 · 江南出行', path: '/projects/jiangnan-travel' },
  { label: '项目详情 · 两地书 Love', path: '/projects/love-letter' },
  { label: '项目详情 · 医学刷题系统', path: '/projects/exam-system' },
  { label: '关于', path: '/about' },
  { label: '能力矩阵', path: '/skills' },
  { label: '简历', path: '/resume' },
  { label: '面试准备', path: '/interview' },
  { label: 'AI 实践', path: '/ai-practice' },
]

// Fuzzy match — 简单包含匹配
const filteredCommands = computed(() => {
  if (!query.value) return commands
  const q = query.value.toLowerCase()
  return commands.filter((c) => c.label.toLowerCase().includes(q) || c.path.toLowerCase().includes(q))
})

// 关闭命令栏
function close() {
  closeBar()
}

// 开合副作用统一由状态驱动（无论键盘还是 NavBar 按钮触发）：
// 打开 → 重置并聚焦输入框；关闭 → 重置
watch(isOpen, (open) => {
  query.value = ''
  selectedIndex.value = 0
  if (open) {
    nextTick(() => inputRef.value?.focus())
  }
})

// 执行选中命令
function execute(item: CommandItem) {
  router.push(item.path)
  close()
}

// 键盘导航
function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    selectedIndex.value = Math.min(selectedIndex.value + 1, filteredCommands.value.length - 1)
    scrollToSelected()
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    selectedIndex.value = Math.max(selectedIndex.value - 1, 0)
    scrollToSelected()
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const item = filteredCommands.value[selectedIndex.value]
    if (item) execute(item)
  } else if (e.key === 'Escape') {
    e.preventDefault()
    close()
  }
}

// 滚动到选中项
function scrollToSelected() {
  nextTick(() => {
    const list = listRef.value
    if (!list) return
    const items = list.querySelectorAll('[role="option"]')
    const item = items[selectedIndex.value] as HTMLElement | undefined
    if (item) item.scrollIntoView({ block: 'nearest' })
  })
}

// 全局快捷键监听
function onGlobalKeyDown(e: KeyboardEvent) {
  // ⌘K (macOS) / Ctrl+K (Windows/Linux)
  if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
    e.preventDefault()
    toggleBar()
    return
  }
  // Esc 全局关闭：不依赖输入框焦点（对话框语义 + 焦点未落定的竞态）
  if (e.key === 'Escape' && isOpen.value) {
    e.preventDefault()
    close()
  }
}

// 重置选中项当搜索结果变化
watch(filteredCommands, () => {
  selectedIndex.value = 0
})

onMounted(() => {
  window.addEventListener('keydown', onGlobalKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onGlobalKeyDown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="cmdbar">
      <div
        v-if="isOpen"
        class="cmdbar__overlay"
        @click.self="close"
      >
        <div
          class="cmdbar"
          role="dialog"
          aria-modal="true"
          aria-label="命令栏导航"
        >
          <!-- 搜索框 -->
          <div class="cmdbar__input-wrap">
            <Search :size="18" :stroke-width="1.75" class="cmdbar__search-icon" aria-hidden="true" />
            <input
              ref="inputRef"
              v-model="query"
              type="text"
              class="cmdbar__input"
              placeholder="搜索页面或项目..."
              aria-label="搜索命令"
              @keydown="onKeyDown"
            />
            <kbd class="kbd cmdbar__kbd">⌘K</kbd>
          </div>

          <!-- 结果列表 -->
          <div ref="listRef" class="cmdbar__list" role="listbox">
            <button
              v-for="(item, i) in filteredCommands"
              :key="item.path"
              type="button"
              role="option"
              :aria-selected="i === selectedIndex"
              class="cmdbar__item"
              :class="{ 'cmdbar__item--active': i === selectedIndex }"
              @click="execute(item)"
              @mouseenter="selectedIndex = i"
            >
              <span class="cmdbar__item-label">{{ item.label }}</span>
              <span class="cmdbar__item-path mono">{{ item.path }}</span>
            </button>

            <div v-if="filteredCommands.length === 0" class="cmdbar__empty">
              <span>无匹配结果</span>
            </div>
          </div>

          <!-- 底部状态栏 -->
          <div class="cmdbar__footer">
            <span class="cmdbar__hint">
              <ArrowUp :size="12" :stroke-width="2" aria-hidden="true" />
              <ArrowDown :size="12" :stroke-width="2" aria-hidden="true" />
              导航
            </span>
            <span class="cmdbar__hint">
              <CornerDownLeft :size="12" :stroke-width="2" aria-hidden="true" />
              跳转
            </span>
            <span class="cmdbar__hint">
              <kbd class="cmdbar__hint-kbd">esc</kbd>
              关闭
            </span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* 遮罩层 — 半透明压暗 */
.cmdbar__overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding-top: 15vh;
  background-color: rgba(0, 0, 0, 0.4);
}

/* 命令栏容器 — surface-elevated + 发丝边 + 圆角 */
.cmdbar {
  width: 90%;
  max-width: 640px;
  max-height: 60vh;
  display: flex;
  flex-direction: column;
  background-color: var(--color-surface-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xl);
  overflow: hidden;
}

/* 搜索框 */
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
  font-size: var(--text-base);
  font-family: var(--font-sans);
  color: var(--color-text-primary);
  background: none;
  border: none;
  outline: none;
}

.cmdbar__input::placeholder {
  color: var(--color-text-muted);
}

.cmdbar__kbd {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  padding: 2px var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xs);
  color: var(--color-text-muted);
  background-color: var(--color-bg);
  flex-shrink: 0;
}

/* 结果列表 */
.cmdbar__list {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-2);
}

/* 命令项 */
.cmdbar__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
  padding: var(--space-3) var(--space-4);
  border: none;
  border-left: 2px solid transparent;
  border-radius: var(--radius-sm);
  background: none;
  cursor: pointer;
  text-align: left;
  transition:
    background-color var(--transition-fast) var(--ease-in-out),
    border-color var(--transition-fast) var(--ease-in-out);
}

.cmdbar__item--active {
  background-color: var(--color-accent-light);
  border-left-color: var(--color-accent-mark);
}

.cmdbar__item-label {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
}

.cmdbar__item-path {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
}

/* 空状态 */
.cmdbar__empty {
  padding: var(--space-6) var(--space-4);
  text-align: center;
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

/* 底部状态栏 */
.cmdbar__footer {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-5);
  border-top: 1px solid var(--color-border);
  background-color: var(--color-bg);
}

.cmdbar__hint {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  font-family: var(--font-mono);
}

.cmdbar__hint-kbd {
  font-family: var(--font-mono);
  font-size: 10px;
  padding: 1px 4px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xs);
  color: var(--color-text-muted);
  background-color: var(--color-bg);
}

/* Transition — fade + scale + blur */
.cmdbar-enter-active,
.cmdbar-leave-active {
  transition:
    opacity var(--transition-normal) var(--ease-out),
    transform var(--transition-normal) var(--ease-out);
}

.cmdbar-enter-from,
.cmdbar-leave-to {
  opacity: 0;
  transform: scale(0.98) translateY(-8px);
}

@media (prefers-reduced-motion: reduce) {
  .cmdbar-enter-active,
  .cmdbar-leave-active {
    transition: opacity var(--transition-fast) var(--ease-in-out);
  }

  .cmdbar-enter-from,
  .cmdbar-leave-to {
    transform: none;
  }
}
</style>
