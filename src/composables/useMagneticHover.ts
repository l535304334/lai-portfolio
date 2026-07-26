/**
 * useMagneticHover — 磁吸按钮 composable
 *
 * 设计原则：
 * 1. 鼠标靠近元素时，元素向鼠标方向微移
 * 2. 仅动画 transform（compositor 友好）
 * 3. rAF throttle + passive 监听
 * 4. prefers-reduced-motion 直接禁用
 * 5. 通过 CSS 变量 --magnetic-x / --magnetic-y 驱动
 *
 * 用法：
 * ```vue
 * <script setup>
 * const { target } = useMagneticHover({ strength: 0.4 })
 * </script>
 * <template>
 *   <a ref="target" class="magnetic-btn">按钮</a>
 * </template>
 * <style>
 * .magnetic-btn {
 *   transform: translate(var(--magnetic-x, 0), var(--magnetic-y, 0));
 *   transition: transform var(--duration-normal) var(--ease-out);
 * }
 * </style>
 * ```
 */

import { onMounted, onUnmounted, ref, type Ref } from 'vue'

export interface MagneticOptions {
  /** 磁吸强度 0-1，默认 0.3（元素移动距离 = 鼠标偏移 × strength） */
  strength?: number
  /** 触发半径（px），鼠标在此距离内开始磁吸，默认 120 */
  radius?: number
}

/**
 * 磁吸效果 — 鼠标靠近元素时元素向鼠标方向微移
 * 通过 CSS 变量 --magnetic-x / --magnetic-y（px）驱动
 */
export function useMagneticHover(options: MagneticOptions = {}): { target: Ref<HTMLElement | null> } {
  const { strength = 0.3, radius = 120 } = options
  const target = ref<HTMLElement | null>(null)
  let frame: number | null = null

  function onMove(e: MouseEvent) {
    const el = target.value
    if (!el) return
    if (frame !== null) return

    frame = window.requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      const dx = e.clientX - centerX
      const dy = e.clientY - centerY
      const distance = Math.sqrt(dx * dx + dy * dy)

      if (distance <= radius) {
        // 在半径内，按强度移动
        const moveX = dx * strength
        const moveY = dy * strength
        el.style.setProperty('--magnetic-x', `${moveX.toFixed(2)}px`)
        el.style.setProperty('--magnetic-y', `${moveY.toFixed(2)}px`)
      } else {
        // 超出半径，重置
        el.style.setProperty('--magnetic-x', '0px')
        el.style.setProperty('--magnetic-y', '0px')
      }
      frame = null
    })
  }

  function onLeave() {
    const el = target.value
    if (!el) return
    el.style.setProperty('--magnetic-x', '0px')
    el.style.setProperty('--magnetic-y', '0px')
  }

  onMounted(() => {
    const el = target.value
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // 监听 document mousemove 实现靠近磁吸（不只是元素上）
    document.addEventListener('mousemove', onMove, { passive: true })
    el.addEventListener('mouseleave', onLeave, { passive: true })
  })

  onUnmounted(() => {
    document.removeEventListener('mousemove', onMove)
    const el = target.value
    if (el) el.removeEventListener('mouseleave', onLeave)
    if (frame !== null) {
      window.cancelAnimationFrame(frame)
    }
  })

  return { target }
}
