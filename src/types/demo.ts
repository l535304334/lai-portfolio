export type DemoKind = 'lock' | 'linucb' | 'fallback' | 'sandbox'

export type LabStatus = 'idle' | 'running' | 'blocked' | 'tripped' | 'committed'

export const DEMO_LABELS: Record<DemoKind, string> = {
  lock: '并发锁序',
  linucb: 'LinUCB 调参',
  fallback: 'AI 3s 熔断',
  sandbox: '离线安全沙箱',
}

export const LAB_STATUS_LABELS: Record<LabStatus, string> = {
  idle: '待机',
  running: '演练中',
  blocked: '已拦截',
  tripped: '已熔断',
  committed: '已提交',
}

export function isDemoKind(value: unknown): value is DemoKind {
  return value === 'lock' || value === 'linucb' || value === 'fallback' || value === 'sandbox'
}
