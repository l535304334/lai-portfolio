import type { Directive } from 'vue'

/**
 * usePointerCraft — 指针工艺（v6 契约 §3.4）
 *
 * - vPointerGlow：在卡片上写 `--mx` / `--my`（px），配合 CSS
 *   `radial-gradient(... at var(--mx) var(--my), ...)` 做跟随光晕；离开复位。
 * - vTilt：把卡片的指针位置映射为受限的 `--tilt-rx/--tilt-ry`（deg，±1.8）与
 *   `--tilt-tx/--tilt-ty`（px，±5），写到根元素与内部全部 `[data-tilt-frame]`；
 *   组件的 `[data-tilt-frame]` CSS 负责组合 transform 与过渡；离开归零。
 * - 仅 `(hover: hover) and (pointer: fine)` 且非 reduced-motion 生效；
 *   触屏 / 粗指针 / 减弱动效设备零 JS 开销（不挂监听、不写样式）。
 * - 所有异常静默；卸载清理监听与内联变量。
 */

export const TILT_MAX_DEG = 1.8
export const TILT_MAX_SHIFT = 5

const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

let finePointerQuery: MediaQueryList | null = null
let reducedMotionQuery: MediaQueryList | null = null

function getMediaQuery(query: string): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null
  try {
    return window.matchMedia(query)
  } catch {
    return null
  }
}

function isFinePointer(): boolean {
  if (typeof window === 'undefined') return false
  if (!finePointerQuery) finePointerQuery = getMediaQuery(FINE_POINTER_QUERY)
  return finePointerQuery?.matches ?? false
}

function isReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  if (!reducedMotionQuery) reducedMotionQuery = getMediaQuery(REDUCED_MOTION_QUERY)
  return reducedMotionQuery?.matches ?? false
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

interface TiltValues {
  rx: number
  ry: number
  tx: number
  ty: number
}

const ZERO_TILT: TiltValues = { rx: 0, ry: 0, tx: 0, ty: 0 }

function writeTiltVars(node: HTMLElement, values: TiltValues): void {
  node.style.setProperty('--tilt-rx', `${values.rx.toFixed(2)}deg`)
  node.style.setProperty('--tilt-ry', `${values.ry.toFixed(2)}deg`)
  node.style.setProperty('--tilt-tx', `${values.tx.toFixed(2)}px`)
  node.style.setProperty('--tilt-ty', `${values.ty.toFixed(2)}px`)
}

function collectTiltFrames(el: HTMLElement): HTMLElement[] {
  const frames = new Set<HTMLElement>()
  try {
    el.querySelectorAll<HTMLElement>('[data-tilt-frame]').forEach((node) => frames.add(node))
  } catch {
    // 忽略
  }
  if (el.hasAttribute('data-tilt-frame')) frames.add(el)
  return Array.from(frames)
}

// glow 与 tilt 可同时挂载在同一元素上，必须各自维护 cleanup
const glowCleanups = new WeakMap<HTMLElement, () => void>()
const tiltCleanups = new WeakMap<HTMLElement, () => void>()

function detachGlow(el: HTMLElement): void {
  const cleanup = glowCleanups.get(el)
  if (!cleanup) return
  glowCleanups.delete(el)
  try {
    cleanup()
  } catch {
    // 忽略
  }
}

function attachGlow(el: HTMLElement): void {
  detachGlow(el)
  if (!isFinePointer() || isReducedMotion()) return

  let rafId: number | null = null
  let lastX = 0
  let lastY = 0

  const apply = () => {
    rafId = null
    try {
      el.style.setProperty('--mx', `${lastX.toFixed(1)}px`)
      el.style.setProperty('--my', `${lastY.toFixed(1)}px`)
    } catch {
      // 忽略
    }
  }

  const onMove = (event: PointerEvent) => {
    // 触屏拖动不触发光晕（部分混合设备会派发 pointerType=touch 的 pointermove）
    if (event.pointerType === 'touch') return
    if (!isFinePointer() || isReducedMotion()) return
    try {
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      lastX = clamp(event.clientX - rect.left, 0, rect.width)
      lastY = clamp(event.clientY - rect.top, 0, rect.height)
      if (typeof requestAnimationFrame === 'function') {
        if (rafId === null) rafId = requestAnimationFrame(apply)
      } else {
        apply()
      }
    } catch {
      // 忽略
    }
  }

  const reset = () => {
    if (rafId !== null) {
      try {
        cancelAnimationFrame(rafId)
      } catch {
        // 忽略
      }
      rafId = null
    }
    try {
      el.style.removeProperty('--mx')
      el.style.removeProperty('--my')
    } catch {
      // 忽略
    }
  }

  try {
    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerleave', reset, { passive: true })
    el.addEventListener('pointercancel', reset, { passive: true })
  } catch {
    return
  }

  glowCleanups.set(el, () => {
    el.removeEventListener('pointermove', onMove)
    el.removeEventListener('pointerleave', reset)
    el.removeEventListener('pointercancel', reset)
    reset()
  })
}

function detachTilt(el: HTMLElement): void {
  const cleanup = tiltCleanups.get(el)
  if (!cleanup) return
  tiltCleanups.delete(el)
  try {
    cleanup()
  } catch {
    // 忽略
  }
}

function attachTilt(el: HTMLElement): void {
  detachTilt(el)
  if (!isFinePointer() || isReducedMotion()) return

  const touched = new Set<HTMLElement>()

  const writeAll = (values: TiltValues) => {
    writeTiltVars(el, values)
    touched.add(el)
    const frames = collectTiltFrames(el)
    for (const frame of frames) {
      writeTiltVars(frame, values)
      touched.add(frame)
    }
  }

  const onMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    if (!isFinePointer() || isReducedMotion()) return
    try {
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      // 归一化到 [-1, 1]
      const nx = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1)
      const ny = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1)
      writeAll({
        rx: -ny * TILT_MAX_DEG,
        ry: nx * TILT_MAX_DEG,
        tx: nx * TILT_MAX_SHIFT,
        ty: ny * TILT_MAX_SHIFT,
      })
    } catch {
      // 忽略
    }
  }

  const reset = () => {
    // 先归零当前根与帧，再处理此前写入过但可能已从 DOM 移除的节点
    writeAll(ZERO_TILT)
    for (const node of touched) {
      writeTiltVars(node, ZERO_TILT)
    }
    touched.clear()
  }

  try {
    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerleave', reset, { passive: true })
    el.addEventListener('pointercancel', reset, { passive: true })
  } catch {
    return
  }

  tiltCleanups.set(el, () => {
    el.removeEventListener('pointermove', onMove)
    el.removeEventListener('pointerleave', reset)
    el.removeEventListener('pointercancel', reset)
    reset()
  })
}

/** 卡片跟随光晕：写 --mx / --my（px），离开复位 */
export const vPointerGlow: Directive<HTMLElement> = {
  mounted(el) {
    attachGlow(el)
  },
  unmounted(el) {
    detachGlow(el)
  },
}

/** 卡片受限倾斜：写 --tilt-rx/--tilt-ry（deg）与 --tilt-tx/--tilt-ty（px） */
export const vTilt: Directive<HTMLElement> = {
  mounted(el) {
    attachTilt(el)
  },
  unmounted(el) {
    detachTilt(el)
  },
}

export function usePointerCraft(): {
  isFinePointer: () => boolean
  isReducedMotion: () => boolean
} {
  return {
    isFinePointer: () => isFinePointer(),
    isReducedMotion: () => isReducedMotion(),
  }
}
