/**
 * useTilt3d — 3D 卡片倾斜 composable
 *
 * 设计原则：
 * 1. 鼠标在元素上移动时，根据相对位置计算 rotateX/rotateY
 * 2. 仅动画 transform（compositor 友好）
 * 3. rAF throttle + passive 监听
 * 4. prefers-reduced-motion 直接禁用
 * 5. 通过 CSS 变量 --tilt-x / --tilt-y 驱动，CSS 层控制 perspective + transform
 *
 * 用法：
 * ```vue
 * <script setup>
 * const { target } = useTilt3d({ max: 8 })
 * </script>
 * <template>
 *   <div ref="target" class="tilt-card">
 *     <div class="tilt-card__inner">...</div>
 *   </div>
 * </template>
 * <style>
 * .tilt-card { perspective: 1000px; }
 * .tilt-card__inner {
 *   transform: rotateX(var(--tilt-x, 0)) rotateY(var(--tilt-y, 0)) translateZ(0);
 *   transition: transform var(--duration-normal) var(--ease-out);
 * }
 * </style>
 * ```
 */

import { onMounted, onUnmounted, ref, type Ref } from 'vue'

export interface Tilt3dOptions {
  /** 最大倾斜角度（度），默认 8 */
  max?: number
  /** 是否启用 glare 光斑跟随，默认 false（由 CSS 层用 --tilt-mx/--tilt-my 控制） */
  glare?: boolean
}

/**
 * 3D 倾斜 — 鼠标在元素上移动时产生 rotateX/rotateY
 * 通过 CSS 变量 --tilt-x / --tilt-y（deg）+ --tilt-mx / --tilt-my（0-1）驱动
 */
export function useTilt3d(options: Tilt3dOptions = {}): { target: Ref<HTMLElement | null> } {
  const { max = 8, glare = false } = options
  const target = ref<HTMLElement | null>(null)
  let frame: number | null = null

  function onMove(e: MouseEvent) {
    const el = target.value
    if (!el) return
    if (frame !== null) return // throttle to next frame

    frame = window.requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width // 0-1
      const y = (e.clientY - rect.top) / rect.height // 0-1
      // rotateX: 鼠标在上方时卡片向后倾（正值），在下方时向前倾（负值）
      const rotateX = (0.5 - y) * max * 2
      // rotateY: 鼠标在右侧时卡片向左倾（正值），在左侧时向右倾（负值）
      const rotateY = (x - 0.5) * max * 2

      el.style.setProperty('--tilt-x', `${rotateX.toFixed(2)}deg`)
      el.style.setProperty('--tilt-y', `${rotateY.toFixed(2)}deg`)
      if (glare) {
        el.style.setProperty('--tilt-mx', x.toFixed(3))
        el.style.setProperty('--tilt-my', y.toFixed(3))
      }
      frame = null
    })
  }

  function onLeave() {
    const el = target.value
    if (!el) return
    // 重置（CSS transition 平滑回弹）
    el.style.setProperty('--tilt-x', '0deg')
    el.style.setProperty('--tilt-y', '0deg')
    el.style.setProperty('--tilt-mx', '0.5')
    el.style.setProperty('--tilt-my', '0.5')
  }

  onMounted(() => {
    const el = target.value
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    el.addEventListener('mousemove', onMove, { passive: true })
    el.addEventListener('mouseleave', onLeave, { passive: true })
  })

  onUnmounted(() => {
    const el = target.value
    if (!el) return
    el.removeEventListener('mousemove', onMove)
    el.removeEventListener('mouseleave', onLeave)
    if (frame !== null) {
      window.cancelAnimationFrame(frame)
    }
  })

  return { target }
}
