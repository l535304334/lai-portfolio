<script setup lang="ts">
import { useRoute } from 'vue-router'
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

function isActive(link: NavLink): boolean {
  if (link.activePrefix) return route.path.startsWith(link.activePrefix)
  return route.path === link.to
}
</script>

<template>
  <header class="nav">
    <div class="container nav__inner">
      <RouterLink to="/" class="nav__name plain-link">赖睿轩</RouterLink>

      <nav class="nav__links" aria-label="主导航">
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="nav__link plain-link"
          :class="{ 'nav__link--active': isActive(link) }"
        >
          {{ link.label }}
        </RouterLink>
        <ThemeToggle />
      </nav>
    </div>
  </header>
</template>

<style scoped>
.nav {
  padding-top: clamp(2rem, 1.5rem + 2vw, 3.25rem);
  padding-bottom: var(--space-8);
}

.nav__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.nav__name {
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  white-space: nowrap;
}

.nav__links {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.nav__link {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  white-space: nowrap;
  transition: color var(--transition-fast);
}

.nav__link:hover,
.nav__link--active {
  color: var(--color-text-primary);
}

@media (max-width: 420px) {
  .nav__links {
    gap: var(--space-3);
  }
}
</style>
