/**
 * useScrollProgress — 滚动进度 composable
 *
 * 设计原则：
 * 1. 监听元素在视口的可见进度（0-1）
 * 2. rAF throttle，passive 监听
 * 3. 用于 scroll-driven 进度条、时间线进度指示
 * 4. prefers-reduced-motion 仍返回进度（进度条非动效，是状态反馈）
 *
 * 用法：
 * ```vue
 * <script setup>
 * const { target, progress } = useScrollProgress()
 * </script>
 * <template>
 *   <section ref="target">
 *     <div class="progress-bar" :style="{ transform: `scaleX(${progress})` }"></div>
 *   </section>
 * </template>
 * ```
 */

import { onMounted, onUnmounted, ref, type Ref } from 'vue'

/**
 * 滚动进度 — 返回元素在视口中的可见进度 0-1
 * progress = 元素顶部已滚出视口的比例（0 = 元素刚进入视口底部，1 = 元素已完全滚出视口顶部）
 */
export function useScrollProgress(): { target: Ref<HTMLElement | null>; progress: Ref<number> } {
  const target = ref<HTMLElement | null>(null)
  const progress = ref(0)
  let frame: number | null = null
  let ticking = false

  function update() {
    const el = target.value
    if (!el) return

    const rect = el.getBoundingClientRect()
    const viewportH = window.innerHeight
    // 元素顶部从视口底部（1 viewportH）移动到视口顶部（0）的进度
    const totalDistance = viewportH + rect.height
    const scrolled = viewportH - rect.top
    const ratio = Math.max(0, Math.min(1, scrolled / totalDistance))

    progress.value = ratio
    ticking = false
  }

  function onScroll() {
    if (ticking) return
    ticking = true
    frame = window.requestAnimationFrame(update)
  }

  onMounted(() => {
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

  return { target, progress }
}
