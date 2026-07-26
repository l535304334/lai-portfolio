/**
 * useCountUp — 数字滚动动画 composable
 *
 * 设计原则：
 * 1. IntersectionObserver 触发，元素进入视口时开始动画
 * 2. requestAnimationFrame + easeOutQuart 缓动
 * 3. prefers-reduced-motion 直接显示目标值
 * 4. 一次性触发（动画完成后取消监听）
 *
 * 用法：
 * ```vue
 * <script setup>
 * const { target, display } = useCountUp(408, { duration: 1600 })
 * </script>
 * <template>
 *   <span ref="target" class="stat-value">{{ display }}</span>
 * </template>
 * ```
 */

import { onMounted, onUnmounted, ref, type Ref } from 'vue'

export interface CountUpOptions {
  /** 动画时长（ms），默认 1500 */
  duration?: number
  /** 起始值，默认 0 */
  start?: number
  /** 数字位数（用于补零），默认 0（不补零） */
  digits?: number
}

/**
 * 数字滚动 — 元素进入视口时从 start 滚动到 target
 * 返回 display ref，模板中直接渲染
 */
export function useCountUp(
  targetValue: number,
  options: CountUpOptions = {},
): { target: Ref<HTMLElement | null>; display: Ref<string> } {
  const { duration = 1500, start = 0, digits = 0 } = options
  const target = ref<HTMLElement | null>(null)
  const display = ref<string>(formatNumber(start, digits))
  let observer: IntersectionObserver | null = null
  let frame: number | null = null
  let triggered = false

  function formatNumber(n: number, d: number): string {
    const rounded = Math.round(n)
    return d > 0 ? String(rounded).padStart(d, '0') : String(rounded)
  }

  function easeOutQuart(t: number): number {
    return 1 - Math.pow(1 - t, 4)
  }

  function animate() {
    const startTime = performance.now()

    function tick(now: number) {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = easeOutQuart(progress)
      const current = start + (targetValue - start) * eased
      display.value = formatNumber(current, digits)

      if (progress < 1) {
        frame = window.requestAnimationFrame(tick)
      } else {
        display.value = formatNumber(targetValue, digits)
      }
    }

    frame = window.requestAnimationFrame(tick)
  }

  onMounted(() => {
    const el = target.value
    if (!el) return

    // prefers-reduced-motion 直接显示目标值
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      display.value = formatNumber(targetValue, digits)
      return
    }

    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !triggered) {
            triggered = true
            animate()
            observer?.disconnect()
          }
        }
      },
      { threshold: 0.3 },
    )
    observer.observe(el)
  })

  onUnmounted(() => {
    observer?.disconnect()
    if (frame !== null) {
      window.cancelAnimationFrame(frame)
    }
  })

  return { target, display }
}
