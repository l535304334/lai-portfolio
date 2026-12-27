<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { Menu, X, Command } from 'lucide-vue-next'
import ThemeToggle from './ThemeToggle.vue'
import LogoMark from './LogoMark.vue'
import { useCommandBar } from '@/composables/useCommandBar'

const { open: openCommandBar } = useCommandBar()
const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

interface NavLink {
  label: string
  to: string
  activePrefix?: string
}

const links: NavLink[] = [
  { label: '首页', to: '/' },
  { label: '项目', to: '/#projects', activePrefix: '/projects' },
  { label: 'AI 与开源', to: '/ai-engineering' },
  { label: '简历', to: '/resume' },
  { label: '关于', to: '/about' },
]

const route = useRoute()
const mobileOpen = ref(false)
const scrolled = ref(false)

function closeMobile() {
  mobileOpen.value = false
}

function isCustomActive(link: NavLink): boolean {
  if (!link.activePrefix) return false
  return route.path.startsWith(link.activePrefix)
}

function handleScroll() {
  scrolled.value = window.scrollY > 12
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
  <header class="nav" :class="{ 'nav--scrolled': scrolled }">
    <div class="nav__inner container">
      <RouterLink to="/" class="nav__brand" @click="closeMobile">
        <LogoMark size="nav" />
        <span class="nav__brand-name">lai.dev</span>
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
          <span v-else>Ctrl</span>
          <span>K</span>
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
.nav {
  position: sticky;
  top: 0;
  z-index: 100;
  background-color: var(--color-bg);
  border-bottom: 1px solid var(--color-border);
  transition:
    background-color var(--duration-normal) var(--ease-in-out),
    border-color var(--duration-normal) var(--ease-in-out);
}

.nav--scrolled {
  background-color: color-mix(in srgb, var(--color-bg) 82%, transparent);
  backdrop-filter: saturate(160%) blur(12px);
  -webkit-backdrop-filter: saturate(160%) blur(12px);
  border-bottom-color: var(--color-border-strong);
}

.nav__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--nav-height);
  gap: var(--space-4);
}

.nav__brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text-primary);
}

.nav__brand:hover {
  color: var(--color-text-primary);
}

.nav__brand-name {
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: -0.01em;
}

.nav__desktop {
  display: none;
  align-items: center;
  gap: var(--space-1);
}

.nav__link {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
  padding: 6px var(--space-3);
  border-radius: var(--radius-sm);
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.nav__link:hover {
  color: var(--color-text-primary);
  background-color: var(--color-surface-elevated);
}

.nav__link.router-link-exact-active,
.nav__link--custom-active {
  color: var(--color-text-primary);
  background-color: var(--color-surface-elevated);
}

.nav__link--custom.router-link-active:not(.nav__link--custom-active),
.nav__link--custom.router-link-exact-active:not(.nav__link--custom-active) {
  color: var(--color-text-secondary);
  background-color: transparent;
}

.nav__actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.nav__cmdk {
  display: none;
  align-items: center;
  gap: 3px;
  padding: 4px var(--space-2);
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--color-text-muted);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-bottom-width: 2px;
  border-radius: var(--radius-xs);
  line-height: 1.3;
  transition:
    color var(--transition-fast),
    border-color var(--transition-fast);
}

.nav__cmdk:hover {
  color: var(--color-text-primary);
  border-color: var(--color-border-strong);
}

.nav__hamburger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
}

.nav__hamburger:hover {
  color: var(--color-text-primary);
  background-color: var(--color-surface-elevated);
}

.nav__mobile {
  display: flex;
  flex-direction: column;
  padding: var(--space-2) var(--space-5) var(--space-4);
  border-top: 1px solid var(--color-border);
  background-color: var(--color-bg);
}

.nav__mobile-link {
  display: block;
  padding: var(--space-3) var(--space-2);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  border-bottom: 1px solid var(--color-border);
}

.nav__mobile-link:last-child {
  border-bottom: none;
}

.nav__mobile-link:hover,
.nav__mobile-link.router-link-exact-active,
.nav__mobile-link--custom-active {
  color: var(--color-accent);
}

.nav__mobile-link--custom.router-link-active:not(.nav__mobile-link--custom-active) {
  color: var(--color-text-secondary);
}

@media (min-width: 768px) {
  .nav__desktop {
    display: flex;
  }
  .nav__cmdk {
    display: inline-flex;
  }
  .nav__hamburger,
  .nav__mobile {
    display: none;
  }
}
</style>
