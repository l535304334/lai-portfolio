export type DemoKind = 'lock' | 'linucb' | 'fallback' | 'sandbox'

export const DEMO_LABELS: Record<DemoKind, string> = {
  lock: '并发锁序',
  linucb: 'LinUCB 调参',
  fallback: 'AI 3s 熔断',
  sandbox: '离线安全沙箱',
}

export function isDemoKind(value: unknown): value is DemoKind {
  return value === 'lock' || value === 'linucb' || value === 'fallback' || value === 'sandbox'
}
