import { ref, type Ref } from 'vue'

/**
 * useSound — 极克制的 Web Audio 微触感音效（模块级单例）
 *
 * 设计约束（v6 契约 §3.1）：
 * - 默认静音；用户显式开启后才合成，永不加载任何外部音效资源。
 * - 所有音色 25–90ms、单路 gain ≤ 0.06，避免打扰与刺耳。
 * - 任何环境异常（无 window、无 AudioContext、自动播放策略拒绝）都静默；
 *   首次在用户手势内懒创建 AudioContext。
 * - 状态持久化在 localStorage('site-sound')，并同步到
 *   document.documentElement.dataset.sound = 'on' | 'off'。
 */

export type SoundKind =
  | 'tick'
  | 'confirm'
  | 'copy'
  | 'alert'
  | 'relay'
  | 'switch'
  | 'gate-block'

export const SOUND_STORAGE_KEY = 'site-sound'

const STORAGE_ON = 'on'
const STORAGE_OFF = 'off'
/** 单路增益上限，契约要求 ≤ 0.06 */
const MAX_GAIN = 0.06

function readStoredSound(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) === STORAGE_ON
  } catch {
    // localStorage 不可用（隐私模式 / 沙箱）时默认静音
    return false
  }
}

function syncDataset(enabled: boolean): void {
  if (typeof document === 'undefined') return
  try {
    document.documentElement.dataset.sound = enabled ? STORAGE_ON : STORAGE_OFF
  } catch {
    // 极端环境下忽略
  }
}

// 模块级单例：所有组件共享同一份开关状态；默认静音
const soundEnabled = ref<boolean>(readStoredSound())

// 模块加载即同步初始状态（默认 off），避免依赖首次 useSound 调用时机
syncDataset(soundEnabled.value)

type AudioContextCtor = typeof AudioContext

let audioCtx: AudioContext | null = null

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null
  try {
    const win = window as Window & { webkitAudioContext?: AudioContextCtor }
    const ctor = window.AudioContext ?? win.webkitAudioContext
    return typeof ctor === 'function' ? ctor : null
  } catch {
    return null
  }
}

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  try {
    if (audioCtx && audioCtx.state !== 'closed') return audioCtx
    const Ctor = getAudioContextCtor()
    if (!Ctor) return null
    audioCtx = new Ctor()
    return audioCtx
  } catch {
    audioCtx = null
    return null
  }
}

interface ToneSpec {
  /** 起始频率（Hz） */
  freq: number
  /** 终点频率（Hz）；省略则保持 freq */
  endFreq?: number
  /** 相对 AudioContext 当前时间的起始偏移（秒） */
  start: number
  /** 持续时长（秒） */
  duration: number
  gain?: number
  type?: OscillatorType
}

function playTone(ctx: AudioContext, spec: ToneSpec): void {
  const { freq, endFreq, start, duration, type = 'sine' } = spec
  const peak = Math.min(Math.max(spec.gain ?? 0.05, 0.0002), MAX_GAIN)
  const t0 = ctx.currentTime + Math.max(0, start)
  const osc = ctx.createOscillator()
  const gainNode = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(Math.max(20, freq), t0)
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration)
  }

  // 快速起音（≈4ms）避免爆音，随后指数衰减到接近 0
  const attack = Math.min(0.005, duration * 0.25)
  gainNode.gain.setValueAtTime(0.0001, t0)
  gainNode.gain.exponentialRampToValueAtTime(peak, t0 + attack)
  gainNode.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)

  osc.connect(gainNode)
  gainNode.connect(ctx.destination)
  osc.start(t0)
  osc.stop(t0 + duration + 0.02)
  osc.onended = () => {
    try {
      osc.disconnect()
      gainNode.disconnect()
    } catch {
      // 已断开则忽略
    }
  }
}

/**
 * 播放一次微触感音效。静音 / 非浏览器 / 不支持 Web Audio 时直接返回。
 * 所有音色均为 25–90ms 的短音，gain ≤ 0.06。
 */
export function playSound(kind: SoundKind): void {
  if (!soundEnabled.value) return
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  if (getAudioContextCtor() === null) return

  try {
    const ctx = ensureAudioContext()
    if (!ctx) return
    if (ctx.state === 'suspended') {
      // 在用户手势内恢复；失败不影响后续（下一次手势仍可恢复）
      void ctx.resume().catch(() => {})
    }

    switch (kind) {
      case 'tick':
        // 轻点：1100 → 480Hz 快速下滑，约 45ms
        playTone(ctx, { freq: 1100, endFreq: 480, start: 0, duration: 0.045, gain: 0.042, type: 'triangle' })
        break
      case 'confirm':
        // 温润双音：A5 → E6，两段共 90ms
        playTone(ctx, { freq: 660, start: 0, duration: 0.04, gain: 0.045, type: 'sine' })
        playTone(ctx, { freq: 880, start: 0.045, duration: 0.045, gain: 0.05, type: 'sine' })
        break
      case 'copy':
        // 清脆叮声：E6 + 高八度泛音，共 85ms
        playTone(ctx, { freq: 1318.5, start: 0, duration: 0.04, gain: 0.045, type: 'sine' })
        playTone(ctx, { freq: 1975.5, start: 0.042, duration: 0.043, gain: 0.03, type: 'sine' })
        break
      case 'alert':
        // 克制低沉双脉冲：约 G3 → F3，两段共 90ms
        playTone(ctx, { freq: 196, endFreq: 185, start: 0, duration: 0.04, gain: 0.052, type: 'triangle' })
        playTone(ctx, { freq: 174.6, endFreq: 164, start: 0.048, duration: 0.042, gain: 0.056, type: 'triangle' })
        break
      case 'relay':
        // 机械继电器：极短两段触点，约 55ms
        playTone(ctx, { freq: 320, endFreq: 210, start: 0, duration: 0.024, gain: 0.04, type: 'square' })
        playTone(ctx, { freq: 190, endFreq: 145, start: 0.03, duration: 0.026, gain: 0.032, type: 'triangle' })
        break
      case 'switch':
        // 拨动开关：单点高频触点，约 28ms
        playTone(ctx, { freq: 1560, endFreq: 940, start: 0, duration: 0.028, gain: 0.036, type: 'triangle' })
        break
      case 'gate-block':
        // 闸门拦截：低频短促双脉冲，约 80ms
        playTone(ctx, { freq: 218, endFreq: 184, start: 0, duration: 0.036, gain: 0.052, type: 'triangle' })
        playTone(ctx, { freq: 184, endFreq: 152, start: 0.042, duration: 0.038, gain: 0.046, type: 'triangle' })
        break
    }
  } catch {
    // 音效永远不能影响主流程
  }
}

function setSoundEnabled(on: boolean): void {
  const next = Boolean(on)
  if (soundEnabled.value !== next) {
    soundEnabled.value = next
  }
  syncDataset(next)
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, next ? STORAGE_ON : STORAGE_OFF)
    } catch {
      // 写入失败时内存状态仍生效
    }
  }
}

function toggleSound(): void {
  setSoundEnabled(!soundEnabled.value)
}

export interface SoundEngine {
  soundEnabled: Ref<boolean>
  toggleSound: () => void
  setSoundEnabled: (on: boolean) => void
  playSound: (kind: SoundKind) => void
}

export function useSound(): SoundEngine {
  return {
    soundEnabled,
    toggleSound,
    setSoundEnabled,
    playSound,
  }
}
