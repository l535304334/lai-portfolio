<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import type { Component } from 'vue'
import { useRouter } from 'vue-router'
import type { RouteLocationRaw } from 'vue-router'
import {
  Briefcase,
  Code2,
  Copy,
  Cpu,
  Eye,
  FileText,
  Fingerprint,
  FolderKanban,
  Heart,
  Home,
  LineChart,
  Lock,
  MonitorSmartphone,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  SunMoon,
  Timer,
  UserRound,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-vue-next'
import { useBriefMode } from '@/composables/useBriefMode'
import { useCommandBar } from '@/composables/useCommandBar'
import { useRoleLens, type RoleLens } from '@/composables/useRoleLens'
import { useSound } from '@/composables/useSound'
import { useTheme } from '@/composables/useTheme'
import { COMMAND_EVIDENCE } from '@/data/command-index'
import { SELF_PROMO_TEXT } from '@/data/self-promo'
import type { DemoKind } from '@/types/demo'

type CommandGroupName = '页面导航' | '项目案卷' | '现场演练' | '技术证据' | '快捷操作'

interface CommandItem {
  id: string
  group: CommandGroupName
  label: string
  hint: string
  icon: Component
  keywords?: string[]
  action: () => void | Promise<void>
}

const GROUP_ORDER: CommandGroupName[] = [
  '页面导航',
  '项目案卷',
  '现场演练',
  '技术证据',
  '快捷操作',
]
const EMAIL = '535304334@qq.com'

const router = useRouter()
const { isOpen, close: closeBar, toggle: toggleBar } = useCommandBar()
const { resolved, setMode } = useTheme()
const { soundEnabled, toggleSound, playSound } = useSound()
const { lens, setLens } = useRoleLens()
const { brief, toggleBrief } = useBriefMode()

const query = ref('')
const selectedIndex = ref(0)
const copiedId = ref('')
const inputRef = ref<HTMLInputElement | null>(null)
const listRef = ref<HTMLElement | null>(null)
const dialogRef = ref<HTMLElement | null>(null)

let previousFocus: HTMLElement | null = null
let previousBodyOverflow = ''
let restoreFocusOnClose = true
let copyTimer: number | null = null

/* ---------- 动作行为 ---------- */

function dismiss(restoreFocus = true) {
  restoreFocusOnClose = restoreFocus
  closeBar()
}

function navigateTo(to: RouteLocationRaw) {
  playSound('tick')
  void router.push(to)
  dismiss(false)
}

/**
 * 现场演练：先跳到 `/?demo=<kind>`（首页据此自动打开对应演练），
 * 路由就绪后再广播 `workbench:demo` 事件，保证已挂载的演练台能收到。
 */
async function launchDemo(demo: DemoKind) {
  playSound('tick')
  dismiss(false)
  try {
    await router.push({ path: '/', query: { demo } })
  } catch {
    // 路由失败时仍派发事件，让已挂载的首页演练台接管
  }
  await nextTick()
  window.dispatchEvent(new CustomEvent('workbench:demo', { detail: demo }))
}

function toggleThemeFromBar() {
  playSound('tick')
  setMode(resolved.value === 'dark' ? 'light' : 'dark')
  dismiss(true)
}

function toggleSoundFromBar() {
  toggleSound()
  if (soundEnabled.value) playSound('confirm')
  dismiss(true)
}

async function copyText(text: string, commandId: string) {
  if (copyTimer !== null) {
    window.clearTimeout(copyTimer)
    copyTimer = null
  }
  try {
    await navigator.clipboard.writeText(text)
    copiedId.value = commandId
    playSound('copy')
    copyTimer = window.setTimeout(() => {
      copiedId.value = ''
      copyTimer = null
      dismiss(true)
    }, 600)
  } catch {
    dismiss(true)
  }
}

function copyEmail(): Promise<void> {
  return copyText(EMAIL, 'act-email')
}

function copyPromo(): Promise<void> {
  return copyText(SELF_PROMO_TEXT, 'act-promo')
}

function applyRoleLensFromBar(next: RoleLens) {
  playSound('relay')
  setLens(next)
  dismiss(true)
}

function toggleBriefFromBar() {
  playSound('switch')
  toggleBrief()
  dismiss(true)
}

/* ---------- 命令清单（五组，40+ 条目） ---------- */

const commands = computed<CommandItem[]>(() => [
  // 页面导航
  {
    id: 'nav-home',
    group: '页面导航',
    label: '首页',
    hint: '/',
    icon: Home,
    action: () => navigateTo('/'),
  },
  {
    id: 'nav-ai',
    group: '页面导航',
    label: '开源与 Agent Skills',
    hint: '/ai-engineering',
    icon: Code2,
    action: () => navigateTo('/ai-engineering'),
  },
  {
    id: 'nav-resume',
    group: '页面导航',
    label: '在线简历',
    hint: lens.value === 'all' ? '/resume' : `/resume?lens=${lens.value}`,
    icon: FileText,
    action: () =>
      navigateTo(lens.value === 'all' ? '/resume' : { path: '/resume', query: { lens: lens.value } }),
  },
  {
    id: 'nav-about',
    group: '页面导航',
    label: '关于',
    hint: '/about',
    icon: UserRound,
    action: () => navigateTo('/about'),
  },
  // 项目案卷
  {
    id: 'proj-jiangnan',
    group: '项目案卷',
    label: '江南出行智慧服务平台',
    hint: '/projects/jiangnan-travel',
    icon: FolderKanban,
    action: () => navigateTo('/projects/jiangnan-travel'),
  },
  {
    id: 'proj-adaptive',
    group: '项目案卷',
    label: '自适应刷题系统',
    hint: '/projects/adaptive-quiz-system',
    icon: LineChart,
    action: () => navigateTo('/projects/adaptive-quiz-system'),
  },
  {
    id: 'proj-love',
    group: '项目案卷',
    label: '两地 Love 微信小程序',
    hint: '/projects/love-letter',
    icon: Heart,
    action: () => navigateTo('/projects/love-letter'),
  },
  {
    id: 'proj-interactive',
    group: '项目案卷',
    label: '通用离线刷题系统',
    hint: '/projects/interactive-quiz-system',
    icon: MonitorSmartphone,
    action: () => navigateTo('/projects/interactive-quiz-system'),
  },
  // 现场演练
  {
    id: 'demo-lock',
    group: '现场演练',
    label: '演练并发锁序',
    hint: '/?demo=lock',
    icon: Lock,
    action: () => launchDemo('lock'),
  },
  {
    id: 'demo-linucb',
    group: '现场演练',
    label: '演练 LinUCB 调参',
    hint: '/?demo=linucb',
    icon: SlidersHorizontal,
    action: () => launchDemo('linucb'),
  },
  {
    id: 'demo-fallback',
    group: '现场演练',
    label: '演练 AI 熔断降级',
    hint: '/?demo=fallback',
    icon: Timer,
    action: () => launchDemo('fallback'),
  },
  {
    id: 'demo-sandbox',
    group: '现场演练',
    label: '演练离线安全沙箱',
    hint: '/?demo=sandbox',
    icon: ShieldCheck,
    keywords: ['sandbox', 'zip slip', 'xxe', '压缩炸弹', '载荷'],
    action: () => launchDemo('sandbox'),
  },
  // 技术证据直达
  ...COMMAND_EVIDENCE.map((entry): CommandItem => ({
    id: entry.id,
    group: '技术证据',
    label: entry.label,
    hint: entry.demo ? `LIVE · ${entry.demo}` : `CASE · #${entry.anchor ?? 'challenge-1'}`,
    icon: Fingerprint,
    keywords: [entry.description, ...entry.keywords, entry.demo ?? '', entry.slug ?? ''],
    action: () =>
      entry.demo
        ? launchDemo(entry.demo)
        : navigateTo({
            path: `/projects/${entry.slug ?? ''}`,
            hash: `#${entry.anchor ?? 'challenge-1'}`,
          }),
  })),
  // 快捷操作
  {
    id: 'act-theme',
    group: '快捷操作',
    label: '切换浅色 / 深色模式',
    hint: resolved.value === 'dark' ? '当前：深色' : '当前：浅色',
    icon: SunMoon,
    action: toggleThemeFromBar,
  },
  {
    id: 'act-sound',
    group: '快捷操作',
    label: soundEnabled.value ? '关闭微触感音效' : '开启微触感音效',
    hint: soundEnabled.value ? '当前：开启' : '当前：静音',
    icon: soundEnabled.value ? Volume2 : VolumeX,
    action: toggleSoundFromBar,
  },
  {
    id: 'act-brief',
    group: '快捷操作',
    label: '切换 30s 速审模式 (B)',
    hint: brief.value ? '当前：开启' : '当前：关闭',
    icon: Zap,
    keywords: ['速审', '30s', '30 秒', 'brief', 'express', 'b 键', '30s 速审', '速审模式'],
    action: toggleBriefFromBar,
  },
  {
    id: 'act-lens-all',
    group: '快捷操作',
    label: '切换全站视角为全览',
    hint: '视角：全览',
    icon: Eye,
    keywords: ['视角', '全览', 'role lens', '视角：全览'],
    action: () => applyRoleLensFromBar('all'),
  },
  {
    id: 'act-lens-backend',
    group: '快捷操作',
    label: '切换全站视角为 Java 后端',
    hint: '视角：Java 后端',
    icon: Briefcase,
    keywords: ['视角', 'java 后端', 'backend', 'role lens', '视角：java 后端'],
    action: () => applyRoleLensFromBar('backend'),
  },
  {
    id: 'act-lens-ai',
    group: '快捷操作',
    label: '切换全站视角为全栈 · AI',
    hint: '视角：全栈 · AI',
    icon: Cpu,
    keywords: ['视角', '全栈', 'ai', 'role lens', '视角：全栈 · ai'],
    action: () => applyRoleLensFromBar('ai'),
  },
  {
    id: 'act-email',
    group: '快捷操作',
    label: '复制邮箱',
    hint: EMAIL,
    icon: Copy,
    action: copyEmail,
  },
  {
    id: 'act-promo',
    group: '快捷操作',
    label: '复制 60 字电梯介绍',
    hint: 'SELF INTRO',
    icon: Send,
    keywords: ['自荐', '电梯', '60', '60 字', '介绍', '内推', '复制自荐语', '电梯介绍'],
    action: copyPromo,
  },
])

/* ---------- 搜索、分组与键盘选择 ---------- */

const filteredCommands = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return commands.value
  const tokens = q.split(/\s+/).filter(Boolean)
  return commands.value.filter((c) => {
    const haystack = [c.label, c.hint, c.group, ...(c.keywords ?? [])].join(' ').toLowerCase()
    return tokens.every((token) => haystack.includes(token))
  })
})

interface GroupedCommand extends CommandItem {
  flatIndex: number
}

const groupedCommands = computed(() => {
  const groups: { name: CommandGroupName; items: GroupedCommand[] }[] = []
  let cursor = 0
  for (const name of GROUP_ORDER) {
    const items = filteredCommands.value
      .filter((c) => c.group === name)
      .map((c) => ({ ...c, flatIndex: cursor++ }))
    if (items.length) groups.push({ name, items })
  }
  return groups
})

const flatVisibleCommands = computed<GroupedCommand[]>(() =>
  groupedCommands.value.flatMap((g) => g.items),
)

const activeItemId = computed(() => flatVisibleCommands.value[selectedIndex.value]?.id ?? '')

function scrollActiveIntoView() {
  const el = listRef.value?.querySelector<HTMLElement>(
    `[data-cmd-index="${selectedIndex.value}"]`,
  )
  el?.scrollIntoView({ block: 'nearest' })
}

function onKeyDown(e: KeyboardEvent) {
  // 中文输入法组词中的按键不要触发列表操作
  if (e.isComposing || e.keyCode === 229) return

  const max = flatVisibleCommands.value.length - 1

  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault()
      if (max >= 0) selectedIndex.value = selectedIndex.value >= max ? 0 : selectedIndex.value + 1
      break
    case 'ArrowUp':
      e.preventDefault()
      if (max >= 0) selectedIndex.value = selectedIndex.value <= 0 ? max : selectedIndex.value - 1
      break
    case 'Home':
      e.preventDefault()
      selectedIndex.value = 0
      break
    case 'End':
      e.preventDefault()
      if (max >= 0) selectedIndex.value = max
      break
    case 'Enter': {
      e.preventDefault()
      const item = flatVisibleCommands.value[selectedIndex.value]
      if (item) void item.action()
      break
    }
    case 'Escape':
      e.preventDefault()
      dismiss(true)
      break
  }
}

/* ---------- 打开 / 关闭、焦点与滚动锁定 ---------- */

function getFocusableElements(): HTMLElement[] {
  if (!dialogRef.value) return []
  return Array.from(
    dialogRef.value.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => el.offsetParent !== null || el === document.activeElement)
}

function onDialogKeyDown(e: KeyboardEvent) {
  if (e.key !== 'Tab') return
  const focusables = getFocusableElements()
  if (!focusables.length) return

  const first = focusables[0]!
  const last = focusables[focusables.length - 1]!
  const active = document.activeElement

  if (e.shiftKey) {
    if (active === first || !dialogRef.value?.contains(active)) {
      e.preventDefault()
      last.focus()
    }
  } else if (active === last || !dialogRef.value?.contains(active)) {
    e.preventDefault()
    first.focus()
  }
}

function onGlobalKeyDown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    toggleBar()
    return
  }
  if (e.key === 'Escape' && isOpen.value) {
    e.preventDefault()
    dismiss(true)
  }
}

watch(isOpen, (open) => {
  if (open) {
    previousFocus = document.activeElement as HTMLElement | null
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    query.value = ''
    selectedIndex.value = 0
    copiedId.value = ''
    nextTick(() => {
      inputRef.value?.focus()
      inputRef.value?.select()
    })
  } else {
    const shouldRestoreFocus = restoreFocusOnClose
    restoreFocusOnClose = true
    document.body.style.overflow = previousBodyOverflow
    if (copyTimer !== null) {
      window.clearTimeout(copyTimer)
      copyTimer = null
    }
    copiedId.value = ''
    const target = previousFocus
    previousFocus = null
    if (shouldRestoreFocus && target?.isConnected) target.focus()
  }
})

watch(query, () => {
  selectedIndex.value = 0
})

watch(selectedIndex, () => {
  scrollActiveIntoView()
})

onMounted(() => {
  window.addEventListener('keydown', onGlobalKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onGlobalKeyDown)
  if (copyTimer !== null) {
    window.clearTimeout(copyTimer)
    copyTimer = null
  }
  if (isOpen.value) document.body.style.overflow = previousBodyOverflow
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
        aria-label="Command Palette · 全局检索与快捷操作"
        @keydown="onDialogKeyDown"
      >
        <div class="cmdbar__head">
          <span class="cmdbar__eyebrow mono">COMMAND PALETTE</span>
          <span class="cmdbar__count mono" aria-live="polite">
            {{ flatVisibleCommands.length }} / {{ commands.length }} 条目
          </span>
        </div>

        <div class="cmdbar__input-wrap">
          <Search class="cmdbar__search" :size="15" :stroke-width="1.9" aria-hidden="true" />
          <input
            ref="inputRef"
            v-model="query"
            type="text"
            class="cmdbar__input"
            placeholder="输入机制词 / 页面 / 演练..."
            aria-label="搜索命令"
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-controls="cmdbar-listbox"
            :aria-activedescendant="activeItemId"
            autocomplete="off"
            spellcheck="false"
            @keydown="onKeyDown"
          />
          <kbd class="kbd">ESC</kbd>
        </div>

        <div
          id="cmdbar-listbox"
          ref="listRef"
          class="cmdbar__list"
          role="listbox"
          aria-label="命令列表"
        >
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
              :data-cmd-id="item.id"
              :aria-selected="item.flatIndex === selectedIndex"
              class="cmdbar__item"
              :class="{ 'cmdbar__item--active': item.flatIndex === selectedIndex }"
              @click="item.action()"
              @mouseenter="selectedIndex = item.flatIndex"
            >
              <span class="cmdbar__icon" aria-hidden="true">
                <component :is="item.icon" :size="15" :stroke-width="1.8" />
              </span>
              <span class="cmdbar__label">{{
                copiedId === item.id ? '已复制' : item.label
              }}</span>
              <span class="cmdbar__hint mono">{{ item.hint }}</span>
            </button>
          </div>

          <p v-if="flatVisibleCommands.length === 0" class="cmdbar__empty">
            未命中「{{ query.trim() }}」。试试：SKIP LOCKED / LinUCB / Zip Slip / 简历
          </p>
        </div>

        <div class="cmdbar__footer" aria-hidden="true">
          <span><kbd class="kbd">↑</kbd><kbd class="kbd">↓</kbd> 选择</span>
          <span class="cmdbar__dot">·</span>
          <span><kbd class="kbd">↵</kbd> 直达</span>
          <span class="cmdbar__dot">·</span>
          <span><kbd class="kbd">ESC</kbd> 退出</span>
          <span class="cmdbar__dot">·</span>
          <span><kbd class="kbd">B</kbd> 速审</span>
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
  align-items: flex-start;
  justify-content: center;
  padding: 14vh var(--space-4) var(--space-6);
  background-color: rgba(19, 19, 17, 0.56);
}

.cmdbar {
  display: flex;
  flex-direction: column;
  width: 92%;
  max-width: 540px;
  max-height: 68vh;
  background-color: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: 0 16px 40px -20px rgba(19, 19, 17, 0.35);
  overflow: hidden;
}

.cmdbar__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: 10px var(--space-4) 0;
}

.cmdbar__eyebrow {
  color: var(--color-text-muted);
  font-size: 10px;
  font-weight: var(--font-weight-medium);
  letter-spacing: 0.1em;
}

.cmdbar__count {
  color: var(--color-text-muted);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.cmdbar__input-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.cmdbar__search {
  flex-shrink: 0;
  color: var(--color-text-muted);
}

.cmdbar__input {
  flex: 1;
  min-width: 0;
  height: 2rem;
  background: transparent;
  border: none;
  outline: none;
  color: var(--color-text-primary);
  font-size: var(--text-sm);
  font-family: inherit;
}

.cmdbar__input::placeholder {
  color: var(--color-text-muted);
}

.cmdbar__list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-2);
}

.cmdbar__group {
  padding: 6px 0;
}

.cmdbar__group + .cmdbar__group {
  border-top: 1px solid var(--color-border);
  margin-top: 2px;
}

.cmdbar__group-label {
  padding: 6px 10px 4px;
  font-size: 10px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.08em;
  color: var(--color-text-muted);
}

.cmdbar__item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  text-align: left;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.cmdbar__item--active,
.cmdbar__item:hover {
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
}

.cmdbar__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: var(--radius-xs);
  background-color: var(--color-surface);
  color: var(--color-text-muted);
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.cmdbar__item--active .cmdbar__icon,
.cmdbar__item:hover .cmdbar__icon {
  background-color: var(--color-card);
  color: var(--color-accent);
}

.cmdbar__label {
  flex: 1;
  min-width: 0;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
}

.cmdbar__hint {
  flex-shrink: 0;
  max-width: 46%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  color: var(--color-text-muted);
}

.cmdbar__item--active .cmdbar__hint {
  color: var(--color-accent);
}

.cmdbar__empty {
  padding: var(--space-6) var(--space-4);
  text-align: center;
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}

.cmdbar__footer {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  padding: 10px var(--space-4);
  border-top: 1px solid var(--color-border);
  font-size: 11px;
  color: var(--color-text-muted);
}

.cmdbar__footer span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.cmdbar__footer .cmdbar__dot {
  color: var(--color-border-strong);
}

@media (max-width: 480px) {
  .cmdbar__overlay {
    padding-top: 10vh;
  }

  .cmdbar__hint {
    display: none;
  }

  .cmdbar__list {
    padding: var(--space-1);
  }

  .cmdbar__footer {
    gap: 6px 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cmdbar__item,
  .cmdbar__icon {
    transition: none;
  }
}
</style>
