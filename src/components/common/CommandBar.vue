<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useCommandBar } from '@/composables/useCommandBar'

interface CommandItem {
  label: string
  hint: string
  action: () => void | Promise<void>
}

const router = useRouter()
const { isOpen, close: closeBar, toggle: toggleBar } = useCommandBar()
const query = ref('')
const selectedIndex = ref(0)
const copied = ref(false)
const inputRef = ref<HTMLInputElement | null>(null)

async function copyEmail() {
  try {
    await navigator.clipboard.writeText('535304334@qq.com')
    copied.value = true
    setTimeout(() => {
      copied.value = false
      closeBar()
    }, 600)
  } catch {
    closeBar()
  }
}

const commands: CommandItem[] = [
  { label: '首页', hint: '/', action: () => { router.push('/'); closeBar() } },
  { label: '江南出行智慧服务平台', hint: '/projects/jiangnan-travel', action: () => { router.push('/projects/jiangnan-travel'); closeBar() } },
  { label: '自适应刷题系统', hint: '/projects/adaptive-quiz-system', action: () => { router.push('/projects/adaptive-quiz-system'); closeBar() } },
  { label: '两地 Love 微信小程序', hint: '/projects/love-letter', action: () => { router.push('/projects/love-letter'); closeBar() } },
  { label: '通用离线刷题系统', hint: '/projects/interactive-quiz-system', action: () => { router.push('/projects/interactive-quiz-system'); closeBar() } },
  { label: '开源与 Agent Skills', hint: '/ai-engineering', action: () => { router.push('/ai-engineering'); closeBar() } },
  { label: '简历', hint: '/resume', action: () => { router.push('/resume'); closeBar() } },
  { label: '关于', hint: '/about', action: () => { router.push('/about'); closeBar() } },
  { label: '复制邮箱', hint: '535304334@qq.com', action: copyEmail },
  { label: 'GitHub', hint: 'github.com/l535304334', action: () => { window.open('https://github.com/l535304334', '_blank', 'noopener,noreferrer'); closeBar() } },
]

const filteredCommands = computed(() => {
  const q = query.value.toLowerCase().trim()
  if (!q) return commands
  return commands.filter(
    (c) => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q),
  )
})

watch(isOpen, (open) => {
  query.value = ''
  selectedIndex.value = 0
  copied.value = false
  if (open) nextTick(() => inputRef.value?.focus())
})

watch(filteredCommands, () => {
  selectedIndex.value = 0
})

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    if (filteredCommands.value.length > 0) {
      selectedIndex.value = Math.min(selectedIndex.value + 1, filteredCommands.value.length - 1)
    }
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    selectedIndex.value = Math.max(selectedIndex.value - 1, 0)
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
    <div v-if="isOpen" class="cmdbar__overlay" @click.self="closeBar">
      <div class="cmdbar" role="dialog" aria-modal="true" aria-label="快捷跳转">
        <div class="cmdbar__input-wrap">
          <input
            ref="inputRef"
            v-model="query"
            type="text"
            class="cmdbar__input"
            placeholder="跳转页面或项目..."
            aria-label="搜索命令"
            @keydown="onKeyDown"
          />
          <kbd class="kbd">esc</kbd>
        </div>
        <div class="cmdbar__list" role="listbox">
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
            <span>{{ copied && item.label === '复制邮箱' ? '已复制邮箱' : item.label }}</span>
            <span class="cmdbar__hint mono">{{ item.hint }}</span>
          </button>
          <p v-if="filteredCommands.length === 0" class="cmdbar__empty">无匹配项</p>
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
  padding-top: 16vh;
  background-color: rgba(0, 0, 0, 0.28);
}

.cmdbar {
  width: 92%;
  max-width: 520px;
  max-height: 60vh;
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
  padding: var(--space-1);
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
}

.cmdbar__item--active {
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
  font-weight: var(--font-weight-medium);
}

.cmdbar__hint {
  font-size: 11px;
  color: var(--color-text-muted);
  flex-shrink: 0;
}

.cmdbar__empty {
  padding: var(--space-5);
  text-align: center;
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
</style>
