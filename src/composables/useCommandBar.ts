import { readonly, ref } from 'vue'

/**
 * useCommandBar — CommandBar 开合状态（模块级单例）
 *
 * v4 新增：解决 ⌘K 零可发现性问题 —— NavBar 的键位帽按钮与
 * CommandBar 的全局快捷键共享同一份状态。
 */
const isOpen = ref(false)

function open() {
  isOpen.value = true
}

function close() {
  isOpen.value = false
}

function toggle() {
  isOpen.value = !isOpen.value
}

export function useCommandBar() {
  return {
    isOpen: readonly(isOpen),
    open,
    close,
    toggle,
  }
}
