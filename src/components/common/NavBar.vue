<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Search } from 'lucide-vue-next'
import { useBriefMode } from '@/composables/useBriefMode'
import { useCommandBar } from '@/composables/useCommandBar'
import { useRoleLens } from '@/composables/useRoleLens'
import { useSound } from '@/composables/useSound'
import LogoMark from './LogoMark.vue'
import SoundToggle from './SoundToggle.vue'
import ThemeToggle from './ThemeToggle.vue'

interface NavLink {
  label: string
  to: string
  activePrefix?: string
  ariaLabel: string
}

const links: NavLink[] = [
  { label: '项目', to: '/#projects', activePrefix: '/projects', ariaLabel: '项目案例' },
  { label: '开源', to: '/ai-engineering', ariaLabel: 'AI 护栏' },
  { label: '简历', to: '/resume', ariaLabel: '在线简历' },
  { label: '关于', to: '/about', ariaLabel: '演进与联系' },
]

const route = useRoute()
const { open: openCommandBar } = useCommandBar()
const { lens, option: lensOption, cycleLens } = useRoleLens()
const { brief, toggleBrief } = useBriefMode()
const { playSound } = useSound()

const briefLabel = computed(() =>
  brief.value
    ? '30s 速审模式：开 · 点击关闭（B）'
    : '30s 速审模式：关 · 点击开启（B）',
)

function onToggleBrief(): void {
  playSound('switch')
  toggleBrief()
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
const searchShortcut = computed(() => (isMac ? '⌘K' : 'Ctrl K'))

function linkTarget(link: NavLink): string | { path: string; query: { lens: string } } {
  if (link.to === '/resume' && lens.value !== 'all') {
    return { path: '/resume', query: { lens: lens.value } }
  }
  return link.to
}

function isActive(link: NavLink): boolean {
  if (link.activePrefix) return route.path.startsWith(link.activePrefix)
  return route.path === link.to
}

/* ---- 共享细线激活指示器 ----
 * 单条指示线在所有 nav__link 之间滑动：按当前激活链接的 offsetLeft / offsetWidth
 * 定位，路由变化、字体加载与容器尺寸变化（ResizeObserver）时重新测量。
 * 首次定位时关闭过渡，避免从 0 滑入造成首帧闪烁；之后才启用弹簧过渡。
 */
const linksRef = ref<HTMLElement | null>(null)
const indicator = reactive({ left: 0, width: 0, visible: false })
const indicatorReady = ref(false)

let hasPositioned = false
let resizeObserver: ResizeObserver | null = null
let readyFrame = 0
let mounted = false

function measureIndicator() {
  if (!mounted) return
  const nav = linksRef.value
  if (!nav) return
  const active = nav.querySelector<HTMLElement>('.nav__link--active')
  if (!active) {
    indicator.visible = false
    return
  }

  indicator.left = active.offsetLeft
  indicator.width = active.offsetWidth
  indicator.visible = true

  if (!hasPositioned) {
    hasPositioned = true
    indicatorReady.value = false
    if (readyFrame) cancelAnimationFrame(readyFrame)
    readyFrame = requestAnimationFrame(() => {
      readyFrame = requestAnimationFrame(() => {
        readyFrame = 0
        indicatorReady.value = true
      })
    })
  }
}

async function syncIndicator() {
  await nextTick()
  measureIndicator()
}

function onWindowResize() {
  measureIndicator()
}

watch(() => route.path, syncIndicator)

onMounted(() => {
  mounted = true
  void syncIndicator()

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => measureIndicator())
    if (linksRef.value) resizeObserver.observe(linksRef.value)
    const inner = linksRef.value?.parentElement
    if (inner) resizeObserver.observe(inner)
  } else {
    window.addEventListener('resize', onWindowResize)
  }

  // 字体加载完成后链接宽度会变化，需要重新对齐指示器
  document.fonts?.ready
    .then(() => measureIndicator())
    .catch(() => {
      /* 字体加载失败不影响布局 */
    })
})

onUnmounted(() => {
  mounted = false
  if (readyFrame) {
    cancelAnimationFrame(readyFrame)
    readyFrame = 0
  }
  resizeObserver?.disconnect()
  resizeObserver = null
  window.removeEventListener('resize', onWindowResize)
})
</script>

<template>
  <header class="nav">
    <div class="container nav__inner">
      <RouterLink to="/" class="nav__brand plain-link">
        <LogoMark size="nav" />
        <span class="nav__name">赖睿轩</span>
        <span class="nav__role">2027 春招</span>
      </RouterLink>

      <nav ref="linksRef" class="nav__links" aria-label="主导航">
        <span
          class="nav__indicator"
          :class="{ 'is-visible': indicator.visible, 'is-ready': indicatorReady }"
          :style="{ transform: `translateX(${indicator.left}px)`, width: `${indicator.width}px` }"
          data-nav-indicator
          aria-hidden="true"
        ></span>
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="linkTarget(link)"
          class="nav__link plain-link"
          :class="{ 'nav__link--active': isActive(link) }"
          :aria-current="isActive(link) ? 'page' : undefined"
          :aria-label="link.ariaLabel"
          :title="link.ariaLabel"
          data-nav-link
        >
          {{ link.label }}
        </RouterLink>
        <button
          type="button"
          class="nav__lens"
          :aria-label="`当前视角：${lensOption.fullLabel}，点击切换全站视角`"
          :title="`当前视角：${lensOption.fullLabel} · ${lensOption.description}`"
          data-role-lens-toggle
          @click="cycleLens"
        >
          <span class="nav__lens-value">视角：{{ lensOption.label }}</span>
        </button>
        <button
          type="button"
          class="nav__brief"
          :class="{ 'is-active': brief }"
          :aria-pressed="brief ? 'true' : 'false'"
          :aria-label="briefLabel"
          :title="briefLabel"
          data-brief-toggle
          @click="onToggleBrief"
        >
          <span class="nav__brief-dot" aria-hidden="true">●</span>
          <span class="nav__brief-text">30s 速审</span>
        </button>
        <button
          type="button"
          class="nav__search"
          :aria-label="`检索（${searchShortcut}）`"
          :title="`检索（${searchShortcut}）`"
          @click="openCommandBar"
        >
          <Search :size="14" :stroke-width="2" aria-hidden="true" />
          <span class="nav__search-label mono">{{ searchShortcut }}</span>
        </button>
        <SoundToggle />
        <ThemeToggle />
      </nav>
    </div>
  </header>
</template>

<style scoped>
.nav {
  position: sticky;
  top: 0;
  z-index: 100;
  background-color: var(--color-card);
  border-bottom: 1px solid var(--color-border-strong);
  margin-bottom: var(--space-8);
}

.nav__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  height: 4rem;
}

.nav__brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

/* Logo `L` hover 回弹：轻微旋转 + 放大，松手后弹簧回位 */
.nav__brand :deep(.logo-mark) {
  transform-origin: 50% 55%;
  transition: transform 360ms var(--ease-spring, cubic-bezier(0.34, 1.4, 0.64, 1));
  will-change: transform;
}

.nav__brand:hover :deep(.logo-mark),
.nav__brand:focus-visible :deep(.logo-mark) {
  transform: rotate(-4deg) scale(1.05);
}

.nav__name {
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  white-space: nowrap;
}

.nav__role {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  padding-left: 10px;
  border-left: 1px solid var(--color-border-strong);
  white-space: nowrap;
}

.nav__links {
  position: relative;
  display: flex;
  align-items: center;
  gap: 4px;
  height: 100%;
}

/* 共享细线激活指示器 */
.nav__indicator {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 2px;
  width: 0;
  border-radius: 999px;
  background-color: var(--color-accent);
  opacity: 0;
  pointer-events: none;
  transform: translateX(0);
  will-change: transform, width;
}

.nav__indicator.is-ready {
  transition:
    transform var(--duration-spring, 420ms) var(--ease-spring-soft, cubic-bezier(0.22, 1, 0.36, 1)),
    width var(--duration-spring, 420ms) var(--ease-spring-soft, cubic-bezier(0.22, 1, 0.36, 1)),
    opacity var(--transition-fast) var(--ease-out);
}

.nav__indicator.is-visible {
  opacity: 1;
}

.nav__link {
  padding: 6px 12px;
  border-radius: var(--radius-xs);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  white-space: nowrap;
  transition: color var(--transition-fast), background-color var(--transition-fast);
}

.nav__link:hover {
  color: var(--color-text-primary);
  background-color: var(--color-surface);
}

.nav__link--active {
  color: var(--color-accent);
  background-color: transparent;
  font-weight: var(--font-weight-semibold);
}

.nav__link--active:hover {
  color: var(--color-accent-hover);
  background-color: var(--color-accent-subtle);
}

.nav__search {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 2rem;
  margin-left: 6px;
  padding: 0 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xs);
  background-color: var(--color-surface);
  color: var(--color-text-muted);
  font-size: 12px;
  white-space: nowrap;
  transition: border-color var(--transition-fast), color var(--transition-fast);
}

.nav__search:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.nav__search-label {
  font-size: 11px;
}

.nav__lens {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 2rem;
  margin-left: 4px;
  padding: 0 9px;
  border: 1px solid var(--color-brass-border);
  border-radius: 999px;
  background-color: var(--color-brass-subtle);
  color: var(--color-brass);
  white-space: nowrap;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.nav__lens:hover {
  border-color: var(--color-brass);
  background-color: var(--color-card);
  color: var(--color-brass-hover);
}

.nav__lens-value {
  font-size: 11px;
  font-weight: var(--font-weight-medium);
}

/* 30s 速审拨动键：关闭时低对比描边，开启时暖铜描边 + 实心圆点 */
.nav__brief {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 2rem;
  margin-left: 4px;
  padding: 0 10px;
  border: 1px solid var(--color-border-strong);
  border-radius: 999px;
  background-color: var(--color-card);
  color: var(--color-text-secondary);
  font-size: 11px;
  font-weight: var(--font-weight-medium);
  line-height: 1;
  white-space: nowrap;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.nav__brief-dot {
  font-size: 8px;
  line-height: 1;
  color: var(--color-text-muted);
  transition: color var(--transition-fast);
}

.nav__brief:hover {
  border-color: var(--color-brief);
  color: var(--color-brief);
}

.nav__brief[aria-pressed='true'] {
  border-color: var(--color-brief);
  background-color: var(--color-brief-subtle);
  color: var(--color-brief);
  font-weight: var(--font-weight-semibold);
}

.nav__brief[aria-pressed='true'] .nav__brief-dot {
  color: var(--color-brief);
}

.nav__brief:focus-visible {
  outline: 2px solid var(--color-brief);
  outline-offset: 2px;
}

/* <980px：视角胶囊收进 CommandBar（任何宽度下都可在命令面板切换视角） */
@media (max-width: 979px) {
  .nav__lens {
    display: none;
  }
}

/* 721–? 保证品牌区与 7 个控件在 768 视口内仍单行；≤720 收起角色与 Ctrl K 文案 */
@media (max-width: 720px) {
  .nav__role,
  .nav__search-label {
    display: none;
  }

  .nav {
    margin-bottom: var(--space-5);
  }

  .nav__inner {
    height: 3.5rem;
    gap: var(--space-2);
  }

  .nav__links {
    gap: 2px;
  }

  .nav__link {
    display: inline-flex;
    align-items: center;
    min-height: 2.25rem;
    padding: 0 8px;
    font-size: 13px;
  }

  .nav__search {
    width: 2rem;
    height: 2rem;
    margin-left: 2px;
    padding: 0;
    justify-content: center;
  }

  .nav__brief {
    height: 1.75rem;
    margin-left: 2px;
    padding: 0 7px;
    font-size: 11px;
  }

  /* 窄屏下压缩图标按钮间距，保证 375 单行零溢出 */
  .nav__links :deep(.sound-toggle),
  .nav__links :deep(.theme-toggle) {
    margin-left: 0;
  }
}

/* ≤480：隐藏品牌名只留 L 标，释放 375 单行空间；四个主链接与速审 / 搜索 / 音效 / 主题全部保留 */
@media (max-width: 480px) {
  .nav__inner {
    padding: 0 10px;
    gap: 6px;
  }

  .nav__brand {
    gap: 6px;
  }

  .nav__name {
    display: none;
  }

  .nav__links {
    gap: 2px;
  }

  .nav__link {
    padding: 0 4px;
    font-size: 12px;
  }

  .nav__brief {
    padding: 0 5px;
    gap: 2px;
    font-size: 10.5px;
  }

  .nav__search {
    margin-left: 0;
  }
}

@media (max-width: 360px) {
  .nav__brand {
    gap: 4px;
  }

  .nav__links {
    gap: 1px;
  }

  .nav__link {
    padding: 0 4px;
    font-size: 12px;
  }

  .nav__brief {
    padding: 0 4px;
    font-size: 10.5px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nav__indicator.is-ready {
    transition: none;
  }

  .nav__brief,
  .nav__brief-dot {
    transition: none;
  }

  .nav__brand :deep(.logo-mark) {
    transition: none;
  }

  .nav__brand:hover :deep(.logo-mark),
  .nav__brand:focus-visible :deep(.logo-mark) {
    transform: none;
  }
}
</style>
