<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { Menu, X, Command } from 'lucide-vue-next'
import ThemeToggle from './ThemeToggle.vue'
import LogoMark from './LogoMark.vue'
import { useCommandBar } from '@/composables/useCommandBar'

// v4: ⌘K 可发现性入口 — 键位帽按钮唤起 CommandBar
const { open: openCommandBar } = useCommandBar()
const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

interface NavLink {
  label: string
  to: string
  /** 自定义 active 前缀匹配：当 to 是锚点但需在详情页高亮时使用 */
  activePrefix?: string
}

const links: NavLink[] = [
  { label: '首页', to: '/' },
  // activePrefix: /projects/:slug 详情页时"项目"高亮
  { label: '项目', to: '/#projects', activePrefix: '/projects' },
  { label: '能力', to: '/skills' },
  { label: '面试', to: '/interview' },
  { label: 'AI 实践', to: '/ai-practice' },
  { label: '简历', to: '/resume' },
  { label: '关于', to: '/about' },
]

const route = useRoute()
const mobileOpen = ref(false)
const scrolled = ref(false)
const hidden = ref(false)

function closeMobile() {
  mobileOpen.value = false
}

/** 自定义 active 判断：链接配置了 activePrefix 且当前路径匹配前缀时返回 true */
function isCustomActive(link: NavLink): boolean {
  if (!link.activePrefix) return false
  return route.path.startsWith(link.activePrefix)
}

/** 滚动监听 — 滚动后启用 backdrop blur；向下滚动隐藏，向上滚动显示 */
let lastScroll = 0
function handleScroll() {
  const current = window.scrollY
  // 向下滚动且超过 nav 高度时隐藏；向上滚动或接近顶部时显示
  if (current > lastScroll && current > 120) {
    hidden.value = true
  } else {
    hidden.value = false
  }
  lastScroll = current
  scrolled.value = current > 16
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
  handleScroll()
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
  <header class="nav" :class="{ 'nav--scrolled': scrolled, 'nav--hidden': hidden }">
    <div class="nav__inner container">
      <RouterLink to="/" class="nav__logo-link" @click="closeMobile">
        <LogoMark size="nav" />
      </RouterLink>

      <nav class="nav__desktop" aria-label="主导航">
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="nav__link"
          :class="{
            'nav__link--custom': !!link.activePrefix,
            'nav__link--custom-active': isCustomActive(link),
          }"
        >
          {{ link.label }}
        </RouterLink>
      </nav>

      <div class="nav__actions">
        <button
          type="button"
          class="nav__cmdk"
          aria-label="打开命令栏（快捷键 Ctrl K 或 ⌘K）"
          @click="openCommandBar"
        >
          <Command v-if="isMac" :size="12" :stroke-width="2" aria-hidden="true" />
          <span v-else class="nav__cmdk-text">Ctrl</span>
          <span class="nav__cmdk-text">K</span>
        </button>
        <ThemeToggle />
        <button
          type="button"
          class="nav__hamburger"
          :aria-expanded="mobileOpen"
          aria-label="切换菜单"
          @click="mobileOpen = !mobileOpen"
        >
          <X v-if="mobileOpen" :size="20" :stroke-width="1.75" aria-hidden="true" />
          <Menu v-else :size="20" :stroke-width="1.75" aria-hidden="true" />
        </button>
      </div>
    </div>

    <div v-if="mobileOpen" class="nav__mobile">
      <RouterLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="nav__mobile-link"
        :class="{
          'nav__mobile-link--custom': !!link.activePrefix,
          'nav__mobile-link--custom-active': isCustomActive(link),
        }"
        @click="closeMobile"
      >
        {{ link.label }}
      </RouterLink>
    </div>
  </header>
</template>

<style scoped>
/* System as Artifact — Navbar
 * Kimi 第 6 原则：深度来自 border 分层，不靠外阴影漂浮
 * 滚动后启用功能性玻璃（backdrop blur），这是全站唯一允许的玻璃效果 */
.nav {
  position: sticky;
  top: 0;
  z-index: 100;
  background-color: var(--color-bg);
  border-bottom: 1px solid var(--color-border);
  transition:
    background-color var(--duration-normal) var(--ease-in-out),
    backdrop-filter var(--duration-normal) var(--ease-in-out),
    border-color var(--duration-normal) var(--ease-in-out),
    transform var(--duration-normal) var(--ease-out);
}

/* 向下滚动隐藏 / 向上滚动显示 — transform 不影响 sticky 定位 */
.nav--hidden {
  transform: translateY(-100%);
}

/* 滚动后：半透明背景 + backdrop blur + 发丝边强化（功能性玻璃）
 * color-mix 实现 dark/light 自适应半透明 */
.nav--scrolled {
  background-color: color-mix(in srgb, var(--color-bg) 70%, transparent);
  backdrop-filter: saturate(180%) blur(16px);
  -webkit-backdrop-filter: saturate(180%) blur(16px);
  border-bottom-color: var(--color-border-strong);
}

.nav__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--nav-height);
  gap: var(--space-4);
}

/* Logo link — 承载 LogoMark 品牌符号 */
.nav__logo-link {
  display: inline-flex;
  align-items: center;
  transition: transform var(--transition-fast) var(--ease-out);
}

.nav__logo-link:hover {
  transform: scale(1.05);
}

.nav__desktop {
  display: none;
  align-items: center;
  gap: var(--space-6);
  flex: 1;
  justify-content: center;
}

/* 导航链接 — Kimi 风格：hover 文字变 primary + 下方短线 */
.nav__link {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
  letter-spacing: var(--tracking-body);
  position: relative;
  padding: var(--space-1) 0;
  transition: color var(--transition-fast);
}

.nav__link::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -2px;
  height: 2px;
  background-color: var(--color-accent-mark);
  transform: scaleX(0);
  transform-origin: left center;
  opacity: 1;
  transition:
    transform var(--transition-fast) var(--ease-out),
    opacity var(--transition-fast);
}

.nav__link:hover,
.nav__link.router-link-active {
  color: var(--color-text-primary);
}

/* 非 exact-active：半透明下划线，强化"你在哪"反馈 */
.nav__link.router-link-active::after {
  transform: scaleX(1);
  opacity: 0.4;
}

/* exact-active：完整 Amber 下划线 */
.nav__link.router-link-exact-active::after {
  transform: scaleX(1);
  opacity: 1;
}

/* 自定义 active 链接：屏蔽 RouterLink 默认 active 样式 */
.nav__link--custom.router-link-active,
.nav__link--custom.router-link-exact-active {
  color: var(--color-text-secondary);
}

.nav__link--custom.router-link-active::after,
.nav__link--custom.router-link-exact-active::after {
  transform: scaleX(0);
}

/* 自定义 active（/projects/:slug 详情页"项目"高亮） */
.nav__link--custom-active {
  color: var(--color-text-primary);
}

.nav__link--custom-active::after {
  transform: scaleX(1);
  opacity: 0.4;
}

.nav__actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

/* ⌘K 键位帽入口 — 桌面可见，让命令栏可被发现 */
.nav__cmdk {
  display: none;
  align-items: center;
  gap: 3px;
  padding: 4px var(--space-2);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-mono);
  color: var(--color-text-muted);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-bottom-width: 2px;
  border-radius: var(--radius-xs);
  line-height: 1.4;
  transition:
    color var(--transition-fast),
    border-color var(--transition-fast);
}

.nav__cmdk:hover {
  color: var(--color-text-primary);
  border-color: var(--color-border-strong);
}

.nav__cmdk-text {
  font-size: var(--text-xs);
}

@media (min-width: 768px) {
  .nav__cmdk {
    display: inline-flex;
  }
}

.nav__hamburger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.nav__hamburger:hover {
  color: var(--color-text-primary);
  background-color: var(--color-surface);
}

/* 移动端菜单 — 发丝边分层 */
.nav__mobile {
  display: flex;
  flex-direction: column;
  padding: var(--space-4) var(--space-6) var(--space-6);
  border-top: 1px solid var(--color-border);
  background-color: var(--color-bg);
}

.nav__mobile-link {
  display: block;
  padding: var(--space-3) 0;
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  border-bottom: 1px solid var(--color-border);
  transition: color var(--transition-fast);
}

.nav__mobile-link:last-child {
  border-bottom: none;
}

.nav__mobile-link:hover,
.nav__mobile-link.router-link-active {
  color: var(--color-accent);
}

/* 自定义 active 链接：屏蔽 RouterLink 默认 active 样式 */
.nav__mobile-link--custom.router-link-active {
  color: var(--color-text-secondary);
}

/* 自定义 active（移动端详情页"项目"高亮） */
.nav__mobile-link--custom-active {
  color: var(--color-accent);
}

/* 桌面端：显示完整导航，隐藏汉堡菜单 */
@media (min-width: 768px) {
  .nav__desktop {
    display: flex;
  }

  .nav__hamburger {
    display: none;
  }

  .nav__mobile {
    display: none;
  }
}
</style>
