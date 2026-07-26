/**
 * useParallax — 滚动视差 composable
 *
 * 设计原则：
 * 1. 仅动画 transform（compositor 友好），禁止动画 layout 属性
 * 2. rAF throttle 避免滚动卡顿
 * 3. prefers-reduced-motion 直接禁用
 * 4. 通过 CSS 变量 --parallax-y 驱动，CSS 层控制实际 transform
 *
 * 用法：
 * ```vue
 * <script setup>
 * const { target } = useParallax({ speed: 0.3 })
 * </script>
 * <template>
 *   <div ref="target" class="parallax-layer">...</div>
 * </template>
 * <style>
 * .parallax-layer { transform: translateY(var(--parallax-y, 0)); will-change: transform; }
 * </style>
 * ```
 */

import { onMounted, onUnmounted, ref, type Ref } from 'vue'

export interface ParallaxOptions {
  /** 视差速度系数，正值向下慢、负值向上慢，范围建议 -0.5 ~ 0.5，默认 0.2 */
  speed?: number
}

/**
 * 滚动视差 — 元素根据其在视口中的位置产生 Y 轴偏移
 * 通过 CSS 变量 --parallax-y（px）驱动，CSS 层应用 transform
 */
export function useParallax(options: ParallaxOptions = {}): { target: Ref<HTMLElement | null> } {
  const { speed = 0.2 } = options
  const target = ref<HTMLElement | null>(null)
  let frame: number | null = null
  let ticking = false

  function update() {
    const el = target.value
    if (!el) return

    const rect = el.getBoundingClientRect()
    const viewportH = window.innerHeight
    // 元素中心相对视口中心的偏移比例
    const elementCenter = rect.top + rect.height / 2
    const viewportCenter = viewportH / 2
    const offset = (elementCenter - viewportCenter) * speed * -1

    el.style.setProperty('--parallax-y', `${offset.toFixed(2)}px`)
    ticking = false
  }

  function onScroll() {
    if (ticking) return
    ticking = true
    frame = window.requestAnimationFrame(update)
  }

  onMounted(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    update()
  })

  onUnmounted(() => {
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onScroll)
    if (frame !== null) {
      window.cancelAnimationFrame(frame)
    }
  })

  return { target }
}
