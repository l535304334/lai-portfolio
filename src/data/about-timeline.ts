/**
 * 关于页 · git log --graph 风格时间轴数据
 *
 * 顺序按时间倒序：2026.12 → 2026.09 → 2026.07 → 2026.05。
 * 短哈希为演示标识（模拟 git 短哈希的样式），用于还原 git log 的阅读节奏，
 * 不对应任何真实 commit；真实提交记录见各项目仓库。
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
  /** 当时卡住的地方 */
  bottleneck: string
  /** 关键跃迁：机制 + 结果 */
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
    bottleneck:
      '推荐模型若拆成独立 Python 服务，作答落库、进度更新与能力矩阵会跨事务撕裂；72 万次离线仿真还暴露出默认 LinUCB 的章节覆盖收缩问题。',
    leap:
      '把 7 维 LinUCB 收进 Java 进程，用单 InnoDB 事务 + 乐观锁 + 幂等键 + 生成列唯一索引守住并发与“一题一答”；再用 72 万次仿真调参，把均衡提升从 7.1% 提到 8.9%，混合反馈再 +1.1 pp（约 10.0%），并补上 240+ 项离线与跨语言数值核验。',
  },
  {
    hash: '4e2b8d',
    date: '2026.09',
    period: '2026.09 – 2026.10',
    project: '两地 Love 微信小程序',
    slug: 'love-letter',
    demo: 'fallback',
    repo: 'https://github.com/l535304334/Love',
    bottleneck:
      '小程序长到 20 个页面后，页面直接调云接口让鉴权、异常与状态处理越来越散；9 个 AI 云函数各自直连模型，密钥、限流、审核与 Prompt 拼接都难以统一收口。',
    leap:
      '落下 Page → Zustand Store → Service → CloudBase 四层，鉴权改为服务端推导 OpenID；把 9 个 DeepSeek 云函数统一到 common/deepseek.js 与 common/rateLimit.js，收拢密钥、滑动窗口限流、字段白名单、msgSecCheck 审核与三层 Prompt 分隔。',
  },
  {
    hash: 'c1f6a9',
    date: '2026.07',
    period: '2026.07 – 2026.08',
    project: '江南出行智慧服务平台',
    slug: 'jiangnan-travel',
    demo: 'lock',
    repo: 'https://github.com/l535304334/jiangnan-travel',
    bottleneck:
      '多司机并发抢单/派单时，加锁顺序不一致会死锁；事务回滚还会让前端已经收到“已接单”的虚假推送。班线推荐与预订之间也同时存在超卖和外部模型超时风险。',
    leap:
      '在事务内统一「先订单、后司机」锁序并配合 SKIP LOCKED，WebSocket 推送延后到提交之后并校验订单归属；推荐与预订解耦，BusAgent 只跑最多 3 轮 CHECK/COMPARE，3s 超时无重试自动切回本地确定性比较。',
  },
  {
    hash: '9d3e71',
    date: '2026.05',
    period: '2026.05',
    project: '通用离线刷题系统',
    slug: 'interactive-quiz-system',
    demo: 'sandbox',
    repo: 'https://github.com/l535304334/interactive-quiz-system',
    bottleneck:
      '5,909 道题的单文件 HTML 无法跨端复用，万题级的 localStorage 读写也顶不住；六种格式的本地导入还带来路径穿越、压缩炸弹与 XXE 风险。',
    leap:
      '把离线核心抽成一份代码嵌入 WebView2 与 Android WebView 两个薄宿主；导入层加路径白名单、单文件与总大小上限、XXE/宏/外链拦截，存储迁到 IndexedDB 分段，冷加载约 0.2s、搜索约 15ms。',
  },
]

/** 时间轴说明：短哈希仅为演示标识，避免被误读为真实提交 */
export const ABOUT_TIMELINE_NOTE =
  '短哈希为演示标识，用来还原 git log --graph 的阅读顺序，不对应真实 commit；真实提交记录见各项目仓库。'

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
    description:
      '先写清系统不做什么、失败时退到哪里，再扩展功能。模型只进入边界清晰、可回退的环节；权限、余票与幂等交给事务和数据库约束兜底。',
  },
  {
    num: '02',
    title: '能算的别丢给模型',
    description:
      '价格、余票、锁序与评分规则用确定性代码计算；模型只做比较、归纳与表达，并且要带超时、降级和可核验的输入边界。',
  },
  {
    num: '03',
    title: '证据先于形容词',
    description:
      '每个结论都对应可复现的测试、仿真或源码路径；没验证的部分诚实标为边界，不用空泛形容词替代证据。',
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
