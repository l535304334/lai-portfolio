import type { Directive } from 'vue'
import { getCurrentScope, onScopeDispose } from 'vue'

/**
 * useScrollChoreography — v6 滚动编排引擎（指令 + composable）
 *
 * 契约 §3.3：
 * - vReveal：值 = 延迟基数（ms），内部限制 ≤ 220ms；进入视口加 `.is-visible`，只执行一次。
 * - vCount：值 = 目标数；进入视口后 600ms easeOutQuart 从 0 动画到目标，
 *   终值用 toLocaleString('en-US')，完成写 data-counted="1"。
 * - reduced-motion / 无 IntersectionObserver 直接终态。
 * - 全局 CSS 由 styles/global.css 提供。
 */

export const REVEAL_THRESHOLD = 0.12
export const MAX_REVEAL_DELAY = 220
export const COUNT_DURATION = 600

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

interface CountState {
  target: number
  raf: number | null
  started: boolean
  done: boolean
}

export interface ScrollChoreography {
  observeReveal: (el: HTMLElement, delay?: number) => void
  observeCount: (el: HTMLElement, target: number) => void
  disconnect: () => void
}

interface ChoreographyOptions {
  threshold?: number
}

interface ChoreographyController extends ScrollChoreography {
  /** 指令卸载时只释放单个元素，不关闭共享观察器 */
  forget: (el: HTMLElement) => void
}

function canObserve(): boolean {
  return typeof window !== 'undefined' && typeof IntersectionObserver === 'function'
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  try {
    return window.matchMedia(REDUCED_MOTION_QUERY).matches
  } catch {
    return false
  }
}

function normalizeDelay(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  return Math.min(Math.max(Math.round(value), 0), MAX_REVEAL_DELAY)
}

function formatCount(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return value.toLocaleString('en-US')
}

function cancelRaf(id: number | null): void {
  if (id === null) return
  try {
    cancelAnimationFrame(id)
  } catch {
    // 忽略
  }
}

function createChoreography(options: ChoreographyOptions = {}): ChoreographyController {
  const requestedThreshold =
    typeof options.threshold === 'number' && Number.isFinite(options.threshold)
      ? options.threshold
      : REVEAL_THRESHOLD
  const threshold = Math.min(Math.max(requestedThreshold, 0), 1)

  let revealObserver: IntersectionObserver | null = null
  let countObserver: IntersectionObserver | null = null
  const revealDelays = new Map<HTMLElement, number>()
  const counts = new Map<HTMLElement, CountState>()

  function ensureRevealObserver(): IntersectionObserver | null {
    if (!canObserve()) return null
    if (revealObserver) return revealObserver
    try {
      revealObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue
            const el = entry.target as HTMLElement
            try {
              revealObserver?.unobserve(el)
            } catch {
              // 忽略
            }
            revealDelays.delete(el)
            el.classList.add('is-visible')
          }
        },
        { threshold },
      )
    } catch {
      revealObserver = null
    }
    return revealObserver
  }

  function ensureCountObserver(): IntersectionObserver | null {
    if (!canObserve()) return null
    if (countObserver) return countObserver
    try {
      countObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue
            const el = entry.target as HTMLElement
            const state = counts.get(el)
            if (!state) {
              try {
                countObserver?.unobserve(el)
              } catch {
                // 忽略
              }
              continue
            }
            startCount(el, state)
          }
        },
        { threshold },
      )
    } catch {
      countObserver = null
    }
    return countObserver
  }

  function revealElement(el: HTMLElement, delay: number): void {
    el.setAttribute('data-reveal', '')
    el.style.setProperty('--reveal-delay', `${delay}ms`)

    if (el.classList.contains('is-visible')) return

    if (prefersReducedMotion() || !canObserve()) {
      el.classList.add('is-visible')
      return
    }

    const observer = ensureRevealObserver()
    if (!observer) {
      el.classList.add('is-visible')
      return
    }
    revealDelays.set(el, delay)
    try {
      observer.observe(el)
    } catch {
      el.classList.add('is-visible')
    }
  }

  function finishCount(el: HTMLElement, state: CountState): void {
    cancelRaf(state.raf)
    state.raf = null
    state.started = true
    state.done = true
    try {
      el.textContent = formatCount(state.target)
      el.dataset.counted = '1'
    } catch {
      // 元素可能已被移除
    }
  }

  function startCount(el: HTMLElement, state: CountState): void {
    if (state.started) return
    state.started = true
    try {
      countObserver?.unobserve(el)
    } catch {
      // 忽略
    }

    if (state.target === 0 || prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
      finishCount(el, state)
      return
    }

    const target = state.target
    const startedAt = performance.now()

    const tick = (now: number) => {
      if (prefersReducedMotion()) {
        finishCount(el, state)
        return
      }
      const elapsed = Math.max(0, now - startedAt)
      const progress = Math.min(1, elapsed / COUNT_DURATION)
      if (progress >= 1) {
        finishCount(el, state)
        return
      }
      // easeOutQuart: 1 - (1 - t)^4
      const eased = 1 - Math.pow(1 - progress, 4)
      try {
        el.textContent = formatCount(Math.round(target * eased))
      } catch {
        // 忽略
      }
      state.raf = requestAnimationFrame(tick)
    }

    state.raf = requestAnimationFrame(tick)
  }

  function countElement(el: HTMLElement, target: number): void {
    const nextTarget = typeof target === 'number' && Number.isFinite(target) ? target : 0
    const existing = counts.get(el)

    if (existing) {
      if (existing.target === nextTarget) {
        // 目标未变：进行中或已完成的保持现状；尚未开始的确保从 0 起步
        if (!existing.started && !existing.done) {
          try {
            el.textContent = formatCount(0)
          } catch {
            // 忽略
          }
        }
        return
      }
      // 目标发生变化：取消旧动画并重新开始
      cancelRaf(existing.raf)
      existing.raf = null
      try {
        countObserver?.unobserve(el)
      } catch {
        // 忽略
      }
    }

    const state: CountState = { target: nextTarget, raf: null, started: false, done: false }
    counts.set(el, state)
    try {
      delete el.dataset.counted
      el.textContent = formatCount(0)
    } catch {
      // 忽略
    }

    if (prefersReducedMotion() || !canObserve()) {
      finishCount(el, state)
      return
    }

    const observer = ensureCountObserver()
    if (!observer) {
      finishCount(el, state)
      return
    }
    try {
      observer.observe(el)
    } catch {
      finishCount(el, state)
    }
  }

  function forget(el: HTMLElement): void {
    revealDelays.delete(el)
    try {
      revealObserver?.unobserve(el)
    } catch {
      // 忽略
    }
    const state = counts.get(el)
    if (state) {
      cancelRaf(state.raf)
      state.raf = null
      counts.delete(el)
      try {
        countObserver?.unobserve(el)
      } catch {
        // 忽略
      }
    }
  }

  function disconnect(): void {
    if (revealObserver) {
      try {
        revealObserver.disconnect()
      } catch {
        // 忽略
      }
      revealObserver = null
    }
    if (countObserver) {
      try {
        countObserver.disconnect()
      } catch {
        // 忽略
      }
      countObserver = null
    }
    // 仍在动画中的计数直接落到终值，避免手动 disconnect 后停在中间数字
    for (const [el, state] of counts) {
      cancelRaf(state.raf)
      state.raf = null
      if (!state.done && state.started && el.isConnected) {
        finishCount(el, state)
      }
    }
    counts.clear()
    revealDelays.clear()
  }

  return {
    observeReveal: (el, delay) => {
      revealElement(el, normalizeDelay(delay))
    },
    observeCount: (el, target) => {
      countElement(el, target)
    },
    disconnect,
    forget,
  }
}

// 指令共享同一套观察器，避免每个元素各建一个 IntersectionObserver
const shared = createChoreography({ threshold: REVEAL_THRESHOLD })

export const vReveal: Directive<HTMLElement, number | undefined> = {
  mounted(el, binding) {
    shared.observeReveal(el, binding.value)
  },
  updated(el, binding) {
    if (binding.value !== binding.oldValue || !el.hasAttribute('data-reveal')) {
      shared.observeReveal(el, binding.value)
    }
  },
  unmounted(el) {
    shared.forget(el)
  },
}

export const vCount: Directive<HTMLElement, number> = {
  mounted(el, binding) {
    shared.observeCount(el, Number(binding.value))
  },
  updated(el, binding) {
    if (Number(binding.value) !== Number(binding.oldValue)) {
      shared.observeCount(el, Number(binding.value))
    }
  },
  unmounted(el) {
    shared.forget(el)
  },
}

/**
 * 组合式 API：适合在 onMounted 后对模板 ref 手动登记。
 * 若在组件 setup / effectScope 内调用，会随作用域销毁自动 disconnect。
 */
export function useScrollChoreography(options?: { threshold?: number }): ScrollChoreography {
  const controller = createChoreography(options ?? {})
  if (getCurrentScope()) {
    onScopeDispose(() => {
      controller.disconnect()
    })
  }
  return {
    observeReveal: controller.observeReveal,
    observeCount: controller.observeCount,
    disconnect: controller.disconnect,
  }
}
