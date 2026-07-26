/**
 * useMouseSpotlight — 全局鼠标光斑跟随 composable
 *
 * 设计原则：
 * 1. 全局监听 mousemove，设置 CSS 变量 --mouse-x / --mouse-y
 * 2. body::after 用 radial-gradient 跟随光标，形成氛围光斑
 * 3. rAF throttle，单例模式（全站只注册一次）
 * 4. prefers-reduced-motion 直接禁用
 * 5. 移动端（touch）自动禁用
 *
 * 用法（在 App.vue 或顶层组件调用一次）：
 * ```vue
 * <script setup>
 * useMouseSpotlight()
 * </script>
 * <style>
 * body::after {
 *   content: '';
 *   position: fixed;
 *   left: var(--mouse-x, 50vw);
 *   top: var(--mouse-y, 50vh);
 *   width: 600px; height: 600px;
 *   margin: -300px 0 0 -300px;
 *   background: radial-gradient(circle, var(--spotlight-color) 0%, transparent 60%);
 *   pointer-events: none;
 *   z-index: 0;
 *   opacity: 0.6;
 *   transition: opacity var(--duration-normal);
 * }
 * </style>
 * ```
 */

import { onMounted, onUnmounted } from 'vue'

let instanceCount = 0
let cleanup: (() => void) | null = null

/**
 * 全局鼠标光斑 — 在 documentElement 设置 --mouse-x / --mouse-y
 * 单例模式：多次调用只注册一次监听器
 * CSS 层用 body::after + radial-gradient 跟随光标
 */
export function useMouseSpotlight(): void {
  onMounted(() => {
    // 单例：已注册则跳过
    if (instanceCount > 0) {
      instanceCount++
      return
    }
    instanceCount++

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // 移动端无鼠标，禁用
    if (window.matchMedia('(hover: none)').matches) return

    let frame: number | null = null

    function onMove(e: MouseEvent) {
      if (frame !== null) return
      frame = window.requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--mouse-x', `${e.clientX}px`)
        document.documentElement.style.setProperty('--mouse-y', `${e.clientY}px`)
        frame = null
      })
    }

    document.addEventListener('mousemove', onMove, { passive: true })

    // 初始化到视口中心
    document.documentElement.style.setProperty('--mouse-x', `${window.innerWidth / 2}px`)
    document.documentElement.style.setProperty('--mouse-y', `${window.innerHeight / 2}px`)

    cleanup = () => {
      document.removeEventListener('mousemove', onMove)
      if (frame !== null) {
        window.cancelAnimationFrame(frame)
      }
    }
  })

  onUnmounted(() => {
    instanceCount--
    if (instanceCount <= 0 && cleanup) {
      cleanup()
      cleanup = null
      instanceCount = 0
    }
  })
}
