/**
 * 关于页 · git log --graph 风格时间轴数据
 *
 * 顺序按时间倒序：2026.12 → 2026.09 → 2026.07 → 2026.05。
 * 短哈希为演示标识（模拟 git 短哈希的样式），用于还原 git log 的阅读节奏，
 * 不对应任何真实 commit；真实提交记录见各项目仓库。
 *
 * v8：瓶颈 ≤ 24 字、跃迁 ≤ 28 字（去掉 ** 与空白后计），单行 Diff 呈现；
 * 数字与机制均取自各项目真实记录，完整过程见对应案卷。
 */

import type { DemoKind } from '@/types/demo'

export interface AboutCommit {
  /** 6 位演示短哈希 */
  hash: string
  /** 图谱节点上显示的时间点，如 2026.12 */
  date: string
  /** 项目实际周期 */
  period: string
  /** 项目名 */
  project: string
  /** 详情页 slug */
  slug: string
  /** 首页演练台入口，与项目机制一一对应 */
  demo: DemoKind
  /** 仓库地址 */
  repo: string
  /** 当时卡住的地方（≤ 24 字） */
  bottleneck: string
  /** 关键跃迁：机制 + 结果（≤ 28 字） */
  leap: string
}

export const ABOUT_TIMELINE: AboutCommit[] = [
  {
    hash: 'a7c9f2',
    date: '2026.12',
    period: '2026.11 – 2026.12',
    project: '自适应刷题系统',
    slug: 'adaptive-quiz-system',
    demo: 'linucb',
    repo: 'https://github.com/l535304334/adaptive-quiz-system',
    bottleneck: '拆 Python 服务撕裂事务；7 维策略覆盖收缩',
    leap: 'LinUCB 入进程，72 万次仿真均衡 7.1→8.9%',
  },
  {
    hash: '4e2b8d',
    date: '2026.09',
    period: '2026.09 – 2026.10',
    project: '两地 Love 微信小程序',
    slug: 'love-letter',
    demo: 'fallback',
    repo: 'https://github.com/l535304334/Love',
    bottleneck: '20 页直调云接口，9 个 AI 函数裸连',
    leap: '四层分层 + 服务端 OpenID；9 个 AI 云函数统一护栏',
  },
  {
    hash: 'c1f6a9',
    date: '2026.07',
    period: '2026.07 – 2026.08',
    project: '江南出行智慧服务平台',
    slug: 'jiangnan-travel',
    demo: 'lock',
    repo: 'https://github.com/l535304334/jiangnan-travel',
    bottleneck: '锁序死锁、虚假推送、超卖与超时',
    leap: '先订单后司机 + SKIP LOCKED，3s 熔断降级',
  },
  {
    hash: '9d3e71',
    date: '2026.05',
    period: '2026.05',
    project: '通用离线刷题系统',
    slug: 'interactive-quiz-system',
    demo: 'sandbox',
    repo: 'https://github.com/l535304334/interactive-quiz-system',
    bottleneck: '单文件 HTML 难跨端，导入有穿越/炸弹/XXE',
    leap: '内核嵌双端，导入白名单拦穿越/XXE，冷载 0.2s',
  },
]

/** 时间轴说明：短哈希仅为演示标识，避免被误读为真实提交 */
export const ABOUT_TIMELINE_NOTE =
  '短哈希为演示标识，还原 git log 阅读顺序；真实提交见各项目仓库。'

/** 信条（about.md frontmatter 的 values 为主数据源；此处作为 schema 缺失时的兜底） */
export interface AboutValue {
  num: string
  title: string
  description: string
}

export const ABOUT_VALUES_FALLBACK: AboutValue[] = [
  {
    num: '01',
    title: '边界先于功能',
    description: '先写清不做什么、失败退到哪；权限、余票与幂等交给事务和约束。',
  },
  {
    num: '02',
    title: '能算的别丢给模型',
    description: '价格、余票、锁序与评分用代码算；模型只做比较归纳，带超时与降级。',
  },
  {
    num: '03',
    title: '证据先于形容词',
    description: '结论对应可复现测试、仿真或源码；未验证处诚实标为边界。',
  },
]

/** 信条的“真实出处”微链接：信条 01 → 江南 3s 降级，02 → 进程内求解，03 → 仿真与边界 */
export interface AboutValueLink {
  to: string
  label: string
}

export const ABOUT_VALUE_LINKS: Record<string, AboutValueLink> = {
  '01': {
    to: '/projects/jiangnan-travel#challenge-3',
    label: '江南出行 · 3s 降级',
  },
  '02': {
    to: '/projects/adaptive-quiz-system#challenge-1',
    label: '自适应刷题 · 进程内 Cholesky 求解',
  },
  '03': {
    to: '/projects/adaptive-quiz-system#challenge-3',
    label: '自适应刷题 · 72 万次仿真与边界',
  },
}
