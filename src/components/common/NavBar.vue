<script setup lang="ts">
import { useRoute } from 'vue-router'
import { Search } from 'lucide-vue-next'
import { useCommandBar } from '@/composables/useCommandBar'
import LogoMark from './LogoMark.vue'
import ThemeToggle from './ThemeToggle.vue'

interface NavLink {
  label: string
  to: string
  activePrefix?: string
}

const links: NavLink[] = [
  { label: '项目', to: '/#projects', activePrefix: '/projects' },
  { label: '开源', to: '/ai-engineering' },
  { label: '简历', to: '/resume' },
  { label: '关于', to: '/about' },
]

const route = useRoute()
const { open: openCommandBar } = useCommandBar()

function isActive(link: NavLink): boolean {
  if (link.activePrefix) return route.path.startsWith(link.activePrefix)
  return route.path === link.to
}
</script>

<template>
  <header class="nav">
    <div class="container nav__inner">
      <RouterLink to="/" class="nav__brand plain-link">
        <LogoMark size="nav" />
        <span class="nav__name">赖睿轩</span>
        <span class="nav__role">Java 后端 / 全栈</span>
      </RouterLink>

      <nav class="nav__links" aria-label="主导航">
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="nav__link plain-link"
          :class="{ 'nav__link--active': isActive(link) }"
          :aria-current="isActive(link) ? 'page' : undefined"
        >
          {{ link.label }}
        </RouterLink>
        <button
          type="button"
          class="nav__search"
          aria-label="快捷搜索跳转（Ctrl+K）"
          title="快捷搜索（Ctrl+K）"
          @click="openCommandBar"
        >
          <Search :size="14" :stroke-width="2" aria-hidden="true" />
          <span class="nav__search-label mono">Ctrl K</span>
        </button>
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
  display: flex;
  align-items: center;
  gap: 4px;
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
  background-color: var(--color-surface);
  font-weight: var(--font-weight-semibold);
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

@media (max-width: 640px) {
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
}

@media (max-width: 400px) {
  .nav__brand {
    gap: 6px;
  }

  .nav__name {
    font-size: var(--text-sm);
  }

  .nav__links {
    gap: 2px;
  }

  .nav__link {
    padding: 0 6px;
    font-size: 12.5px;
  }
}
</style>
