import { nextTick } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'

/**
 * useViewTransition — 封面共享元素过渡（v6 契约 §3.5）
 *
 * 卡片封面（[data-vt-home="slug"]）与详情页封面（[data-vt-detail="slug"]）通过
 * 同名 `view-transition-name: project-cover-<slug>` 实现 drill-in / drill-back；
 * 不支持 View Transitions 或减弱动效时，退化为普通 `router.push`。
 *
 * 流程：
 * 1. 记录并为当前页 source 元素写 inline `view-transition-name`；
 * 2. 在 `document.startViewTransition` 回调中 `await router.push(to)`；
 *    （DefaultLayout 不再套 Vue out-in 过渡，新页可在回调内立即挂载）
 * 3. `nextTick` + 轮询等待目标页 `[data-vt-home|detail="slug"]` 出现（最多 500ms）；
 * 4. 给目标元素写同名 inline 属性，`nextTick` 后回调完成，浏览器捕获新快照；
 * 5. `await transition.finished.catch(() => {})` 后清理 source/target 的 inline 属性
 *    与 `html[data-vt-type]`；任何失败都保证路由完成且不抛错。
 */

const DRILL_BACK = 'drill-back'
const DRILL_IN = 'drill-in'

const TARGET_WAIT_TIMEOUT = 1000
const TARGET_POLL_INTERVAL = 24
const TRANSITION_SAFETY_TIMEOUT = 3000

type DrillType = 'drill-in' | 'drill-back'

interface ViewTransitionLike {
  finished: Promise<void>
  ready?: Promise<void>
  updateCallbackDone?: Promise<void>
  skipTransition?: () => void
}

type StartViewTransitionFn = (callback: () => void | Promise<void>) => ViewTransitionLike

export interface NavigateWithTransitionOptions {
  slug?: string
  type?: DrillType
  sourceEl?: HTMLElement | null
  transitionName?: string
}

export interface ViewTransitionApi {
  supportsViewTransition: boolean
  navigateWithTransition: (
    to: string | RouteLocationRaw,
    options?: NavigateWithTransitionOptions,
  ) => Promise<void>
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

function getStartViewTransition(): StartViewTransitionFn | null {
  if (typeof document === 'undefined') return null
  try {
    const doc = document as Document & { startViewTransition?: StartViewTransitionFn }
    if (typeof doc.startViewTransition !== 'function') return null
    const start = doc.startViewTransition.bind(doc) as StartViewTransitionFn
    return start
  } catch {
    return null
  }
}

function supportsViewTransitionNow(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  return getStartViewTransition() !== null && !prefersReducedMotion()
}

function findVtElement(attr: 'data-vt-home' | 'data-vt-detail', slug?: string): HTMLElement | null {
  if (typeof document === 'undefined') return null
  let nodes: HTMLElement[]
  try {
    nodes = Array.from(document.querySelectorAll<HTMLElement>(`[${attr}]`))
  } catch {
    return null
  }
  if (nodes.length === 0) return null
  if (!slug) return nodes[0] ?? null
  return nodes.find((node) => node.getAttribute(attr) === slug) ?? null
}

function primaryTargetAttr(type: DrillType): 'data-vt-home' | 'data-vt-detail' {
  return type === DRILL_BACK ? 'data-vt-home' : 'data-vt-detail'
}

function secondaryTargetAttr(type: DrillType): 'data-vt-home' | 'data-vt-detail' {
  return type === DRILL_BACK ? 'data-vt-detail' : 'data-vt-home'
}

function findTarget(
  slug: string | undefined,
  type: DrillType,
  exclude: HTMLElement | null,
): HTMLElement | null {
  const primary = findVtElement(primaryTargetAttr(type), slug)
  if (primary && primary !== exclude) return primary
  const secondary = findVtElement(secondaryTargetAttr(type), slug)
  if (secondary && secondary !== exclude) return secondary
  return null
}

function resolveSource(
  slug: string | undefined,
  type: DrillType,
  sourceEl: HTMLElement | null | undefined,
): HTMLElement | null {
  if (sourceEl && sourceEl.isConnected) return sourceEl
  // 详情页返回：source 是 [data-vt-detail]；首页进入：source 是 [data-vt-home]
  const primary = type === DRILL_BACK ? 'data-vt-detail' : 'data-vt-home'
  const secondary = type === DRILL_BACK ? 'data-vt-home' : 'data-vt-detail'
  return findVtElement(primary, slug) ?? findVtElement(secondary, slug) ?? sourceEl ?? null
}

function sleep(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })
}

async function waitForTarget(
  slug: string | undefined,
  type: DrillType,
  timeout: number,
  exclude: HTMLElement | null,
): Promise<HTMLElement | null> {
  if (typeof document === 'undefined') return null
  const startedAt = Date.now()
  // 先同步查一次，命中则无需等待；必须排除旧页 source，
  // 否则异步路由组件尚未挂载时会把旧页元素误当目标，导致共享元素命名被跳过。
  const immediate = findTarget(slug, type, exclude)
  if (immediate) return immediate
  while (Date.now() - startedAt < timeout) {
    await sleep(TARGET_POLL_INTERVAL)
    const found = findTarget(slug, type, exclude)
    if (found) return found
  }
  return findTarget(slug, type, exclude)
}

function restoreName(el: HTMLElement, previous: string): void {
  try {
    if (previous !== '') el.style.setProperty('view-transition-name', previous)
    else el.style.removeProperty('view-transition-name')
  } catch {
    // 忽略
  }
}

export function useViewTransition(): ViewTransitionApi {
  const router = useRouter()

  const supportsViewTransition = supportsViewTransitionNow()

  async function pushSafely(to: string | RouteLocationRaw): Promise<void> {
    if (!router) return
    try {
      await router.push(to)
    } catch {
      // 导航失败（重复导航 / 守卫中止）不应阻塞交互
    }
  }

  function inferType(): DrillType {
    try {
      const currentPath = router?.currentRoute?.value?.path ?? ''
      return currentPath.startsWith('/projects/') ? DRILL_BACK : DRILL_IN
    } catch {
      return DRILL_IN
    }
  }

  async function navigateWithTransition(
    to: string | RouteLocationRaw,
    options: NavigateWithTransitionOptions = {},
  ): Promise<void> {
    if (!router) return

    // 不支持 / reduced-motion：直接跳转，不抛错
    const startTransition = supportsViewTransitionNow() ? getStartViewTransition() : null
    if (!startTransition) {
      await pushSafely(to)
      return
    }

    const { slug, sourceEl = null, transitionName } = options
    const type: DrillType = options.type ?? inferType()
    const name = transitionName ?? (slug ? `project-cover-${slug}` : 'project-cover')

    let source: HTMLElement | null = null
    let sourcePrevious = ''
    let target: HTMLElement | null = null
    let targetPrevious = ''
    let navigated = false
    let transition: ViewTransitionLike | null = null
    let safetyTimer: ReturnType<typeof setTimeout> | null = null

    const clearSafetyTimer = () => {
      if (safetyTimer !== null) {
        clearTimeout(safetyTimer)
        safetyTimer = null
      }
    }

    const cleanup = () => {
      clearSafetyTimer()
      try {
        if (target && target !== source) restoreName(target, targetPrevious)
        if (source) restoreName(source, sourcePrevious)
      } catch {
        // 忽略
      }
      try {
        document.documentElement.removeAttribute('data-vt-type')
      } catch {
        // 忽略
      }
    }

    try {
      source = resolveSource(slug, type, sourceEl)
      if (source) {
        sourcePrevious = source.style.getPropertyValue('view-transition-name')
        source.style.setProperty('view-transition-name', name)
      }
      // 驱动 global.css 中 drill-in / drill-back 的时长与缓动
      document.documentElement.dataset.vtType = type

      transition = startTransition(async () => {
        try {
          await router.push(to)
          navigated = true
        } catch {
          // 首次 push 失败时补一次（例如被瞬时守卫拦截）
          if (!navigated) {
            try {
              await router.push(to)
              navigated = true
            } catch {
              // 仍然失败则放弃过渡，由外层兜底
            }
          }
        }
        if (!navigated) return

        try {
          await nextTick()
          const targetEl = await waitForTarget(slug, type, TARGET_WAIT_TIMEOUT, source)
          target = targetEl
          if (target && target !== source) {
            if (type === DRILL_BACK) {
              // 返回项目：先把原卡片滚回视口，再打共享名，
              // 让新快照捕获卡片所在位置，实现「缩回原卡片」而不是缩到首屏。
              try {
                target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
              } catch {
                // 极旧浏览器不支持 instant 时忽略，路由仍会回到首页
              }
            }
            // 若旧页 source 尚未卸载（布局切换慢于目标挂载），先移除同名，
            // 避免新快照出现两个相同 view-transition-name 导致整段过渡被跳过。
            if (source && source.isConnected) {
              restoreName(source, sourcePrevious)
            }
            targetPrevious = target.style.getPropertyValue('view-transition-name')
            target.style.setProperty('view-transition-name', name)
          }
          await nextTick()
        } catch {
          // 目标查找/写入失败不影响导航本身
        }
      })

      // 等待过渡结束；加超时保护，防止 finished 永不 resolve 卡住调用方
      const finished = transition?.finished ?? Promise.resolve()
      await new Promise<void>((resolve) => {
        safetyTimer = setTimeout(() => {
          safetyTimer = null
          try {
            transition?.skipTransition?.()
          } catch {
            // 忽略
          }
          resolve()
        }, TRANSITION_SAFETY_TIMEOUT)
        Promise.resolve(finished).then(
          () => {
            clearSafetyTimer()
            resolve()
          },
          () => {
            // AbortError 等：静默结束
            clearSafetyTimer()
            resolve()
          },
        )
      })

      // 回调内未成功导航（例如 startViewTransition 抛错后 finished 立即失败）时兜底
      if (!navigated) {
        await pushSafely(to)
        navigated = true
      }
    } catch {
      // 任何未预期异常都不抛给调用方，同时保证路由完成
      if (!navigated) {
        await pushSafely(to)
        navigated = true
      }
    } finally {
      cleanup()
    }
  }

  return {
    supportsViewTransition,
    navigateWithTransition,
  }
}

export type { DrillType }
