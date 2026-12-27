import { computed, ref } from 'vue'

type ThemeMode = 'light' | 'dark' | 'system'
type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'site-theme'
const MEDIA_QUERY = '(prefers-color-scheme: dark)'

function readStoredMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      return stored
    }
  } catch {
    // localStorage 不可用，默认 light
  }
  return 'light'
}

function readSystemDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(MEDIA_QUERY).matches
}

// 模块级单例状态：所有组件共享同一份主题
const mode = ref<ThemeMode>(readStoredMode())
const systemPrefersDark = ref<boolean>(readSystemDark())

const resolved = computed<ResolvedTheme>(() => {
  if (mode.value === 'system') {
    return systemPrefersDark.value ? 'dark' : 'light'
  }
  return mode.value
})

let listenerAttached = false

const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: '#f3efe8',
  dark: '#131311',
}

function syncThemeColor(theme: ResolvedTheme) {
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', THEME_COLORS[theme])
  }
}

function applyTheme(withTransition = true) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const nextTheme = resolved.value

  // View Transitions API — 平滑主题切换（渐进增强）
  // 支持的浏览器：Chrome 111+ / Edge 111+ / Safari 18+；其他浏览器或初次挂载直接设置属性
  const supportsVT =
    withTransition &&
    typeof (document as Document & {
      startViewTransition?: unknown
    }).startViewTransition === 'function'

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (supportsVT && !prefersReducedMotion) {
    ;(
      document as Document & {
        startViewTransition: (cb: () => void) => void
      }
    ).startViewTransition(() => {
      root.setAttribute('data-theme', nextTheme)
      syncThemeColor(nextTheme)
    })
  } else {
    root.setAttribute('data-theme', nextTheme)
    syncThemeColor(nextTheme)
  }
}

function ensureListener() {
  if (listenerAttached || typeof window === 'undefined') return
  listenerAttached = true

  // 初次挂载仅直接同步属性，避免首屏触发 ViewTransition
  applyTheme(false)

  const mediaQuery = window.matchMedia(MEDIA_QUERY)
  mediaQuery.addEventListener('change', (e: MediaQueryListEvent) => {
    systemPrefersDark.value = e.matches
    if (mode.value === 'system') {
      applyTheme(true)
    }
  })
}

function setMode(newMode: ThemeMode) {
  mode.value = newMode
  try {
    localStorage.setItem(STORAGE_KEY, newMode)
  } catch {
    // 写入失败可忽略，内存状态仍生效
  }
  applyTheme(true)
}

function cycleMode() {
  const order: ThemeMode[] = ['light', 'dark', 'system']
  const currentIndex = order.indexOf(mode.value)
  const nextIndex = (currentIndex + 1) % order.length
  setMode(order[nextIndex]!)
}

export function useTheme() {
  return {
    mode: computed(() => mode.value),
    resolved,
    setMode,
    cycleMode,
    ensureListener,
  }
}
