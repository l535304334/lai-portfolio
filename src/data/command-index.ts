import type { DemoKind } from '@/types/demo'

/**
 * Command Palette v8 静态技术证据索引。
 * 构建期常量，零运行时 Markdown / Shiki 解析；每个词条都穿透到
 * 项目案卷 #challenge-N 或首页对应演练台。
 * 当前 34 条 = 30 条案卷证据 + 4 条现场演练；COMMAND_EVIDENCE_COUNT 为唯一口径来源。
 */
export interface EvidenceCommand {
  id: string
  /** 面板中显示的主标题 */
  label: string
  /** 项目名 + 机制摘要 */
  description: string
  /** 搜索匹配词（中文、英文、缩写） */
  keywords: string[]
  slug?: string
  /** `challenge-1` → `/projects/<slug>#challenge-1` */
  anchor?: string
  /** 有值时直接打开首页演练台 */
  demo?: DemoKind
}

export const COMMAND_EVIDENCE: readonly EvidenceCommand[] = [
  {
    id: 'ev-skip-locked',
    label: 'SKIP LOCKED',
    description: '江南出行 · 跳过已锁行，消除循环等待',
    keywords: ['skip locked', '跳过已锁行', '行锁队列', '锁定读取'],
    slug: 'jiangnan-travel',
    anchor: 'challenge-1',
  },
  {
    id: 'ev-lock-order',
    label: '统一锁序（先订单后司机）',
    description: '江南出行 · 无序加锁才会形成等待环',
    keywords: ['lock order', '锁序', '循环等待', '死锁', 'wait-for graph'],
    slug: 'jiangnan-travel',
    anchor: 'challenge-1',
  },
  {
    id: 'ev-after-commit-push',
    label: '事务提交后推送 WebSocket',
    description: '江南出行 · 把订单状态推送延后到 commit 之后',
    keywords: ['websocket', '事务提交后推送', 'after commit', '虚假接单', '订阅归属'],
    slug: 'jiangnan-travel',
    anchor: 'challenge-1',
  },
  {
    id: 'ev-three-sessions',
    label: 'X-Jiangnan-Role · 三端会话隔离',
    description: '江南出行 · 按角色隔离 HttpOnly Cookie，退出只撤销当前角色',
    keywords: ['x-jiangnan-role', 'http-only cookie', '三端同仓', '会话隔离', '串号'],
    slug: 'jiangnan-travel',
    anchor: 'challenge-2',
  },
  {
    id: 'ev-oversell',
    label: '班线余票 · 事务内重锁防超卖',
    description: '江南出行 · 推荐不占座，预订时重锁核验余票并幂等返回',
    keywords: ['防超卖', '余票', '幂等预订', '事务重锁', '班线'],
    slug: 'jiangnan-travel',
    anchor: 'challenge-2',
  },
  {
    id: 'ev-busagent',
    label: 'BusAgent · 3s 超时熔断',
    description: '江南出行 · 最多 3 轮 CHECK / COMPARE，异常切本地确定性比较',
    keywords: ['busagent', '3s 超时', '3 秒超时', '熔断', '降级', 'check compare'],
    slug: 'jiangnan-travel',
    anchor: 'challenge-3',
  },
  {
    id: 'ev-busagent-privacy',
    label: 'BusAgent · 临时序号与隐私切面',
    description: '江南出行 · 只放行序号、票价、耗时、余票 4 个字段',
    keywords: ['隐私脱敏', '字段白名单', '临时序号', '真实线路名', '本地规则'],
    slug: 'jiangnan-travel',
    anchor: 'challenge-3',
  },
  {
    id: 'ev-linucb',
    label: 'LinUCB · 7 维在线学习',
    description: '自适应刷题 · μ + α·σ 的置信上界选臂',
    keywords: ['linucb', '7 维', '7维', '置信上界', '选臂', 'alpha', 'α'],
    slug: 'adaptive-quiz-system',
    anchor: 'challenge-1',
  },
  {
    id: 'ev-cholesky',
    label: 'Cholesky 分解 · Java 进程内求解',
    description: '自适应刷题 · 7×7 协方差矩阵直接求解，免去跨服务事务',
    keywords: ['cholesky', 'apache commons math', '7×7 协方差', '7x7 协方差', '进程内求解'],
    slug: 'adaptive-quiz-system',
    anchor: 'challenge-1',
  },
  {
    id: 'ev-single-transaction',
    label: '单事务原子更新',
    description: '自适应刷题 · 作答、进度、矩阵、幂等记录同一 InnoDB 事务',
    keywords: ['单事务', 'innodb 事务', '原子提交', '数据撕裂', '事务一致性'],
    slug: 'adaptive-quiz-system',
    anchor: 'challenge-1',
  },
  {
    id: 'ev-generated-column',
    label: '存储生成列 + 唯一索引',
    description: '自适应刷题 · 数据库层强制单学习者单活跃会话',
    keywords: ['存储生成列', 'generated column', '生成列唯一索引', '唯一索引'],
    slug: 'adaptive-quiz-system',
    anchor: 'challenge-2',
  },
  {
    id: 'ev-concurrent-answer',
    label: '并发作答 · 不靠前端防连点',
    description: '自适应刷题 · 即使请求穿透应用层校验，仍由 InnoDB 兜底',
    keywords: ['并发作答', '防连点', '活跃会话', '待答题项', '数据库兜底'],
    slug: 'adaptive-quiz-system',
    anchor: 'challenge-2',
  },
  {
    id: 'ev-optimistic-lock',
    label: '题目乐观锁 · 版本号与快照',
    description: '自适应刷题 · 发题冻结展示与判分快照，避免在途判分漂移',
    keywords: ['乐观锁', '版本号', '发题快照', '判分快照', '题干修订'],
    slug: 'adaptive-quiz-system',
    anchor: 'challenge-2',
  },
  {
    id: 'ev-simulation',
    label: '72 万次仿真 · 覆盖收缩',
    description: '自适应刷题 · 默认 7.1 低于随机 10.1，调参后回到 8.9',
    keywords: ['72 万次', '72万次', '仿真', '覆盖收缩', '随机抽题', 'weakest-first', '7.1', '8.9'],
    slug: 'adaptive-quiz-system',
    anchor: 'challenge-3',
  },
  {
    id: 'ev-alpha-2',
    label: 'α = 2 / λ = 0.1 敏感性调优',
    description: '自适应刷题 · 探索系数与正则化的单因素实验',
    keywords: ['alpha', 'α=2', '探索系数', '正则化', 'lambda', 'λ'],
    slug: 'adaptive-quiz-system',
    anchor: 'challenge-3',
  },
  {
    id: 'ev-msgseccheck',
    label: 'msgSecCheck 内容安全审核',
    description: '两地 Love · 9 个 AI 云函数的统一入口审核',
    keywords: ['msgseccheck', '内容安全审核', '微信内容安全', '安全审核'],
    slug: 'love-letter',
    anchor: 'challenge-2',
  },
  {
    id: 'ev-ai-guardrail',
    label: '9 个 AI 接口 · 三层 Prompt 护栏',
    description: '两地 Love · 密钥、限流、审核与字段白名单收口到公共模块',
    keywords: ['9 个 ai 接口', '9个ai接口', '三层 prompt', '提示词注入', 'deepseek', '护栏'],
    slug: 'love-letter',
    anchor: 'challenge-2',
  },
  {
    id: 'ev-rate-limit',
    label: '滑动窗口限流',
    description: '两地 Love · common/rateLimit 在入口统一频控',
    keywords: ['滑动窗口限流', 'rate limit', '限流', '频控', 'ratelimit'],
    slug: 'love-letter',
    anchor: 'challenge-2',
  },
  {
    id: 'ev-openid',
    label: 'OpenID 服务端鉴权',
    description: '两地 Love · 从微信上下文推导身份，不信任前端用户 ID',
    keywords: ['openid', '微信上下文鉴权', '前端用户 id', '越权访问'],
    slug: 'love-letter',
    anchor: 'challenge-1',
  },
  {
    id: 'ev-deletedby',
    label: 'deletedBy[] 共享信箱软删除',
    description: '两地 Love · 仅对操作者隐藏，不物理删除对方记录',
    keywords: ['deletedby', '软删除', '共享信箱', '物理删除'],
    slug: 'love-letter',
    anchor: 'challenge-1',
  },
  {
    id: 'ev-page-store-service',
    label: 'Page → Store → Service → CloudBase',
    description: '两地 Love · 20 页请求与异常处理统一收口',
    keywords: ['zustand', 'service 层', '四层架构', 'page store service', '云函数调用'],
    slug: 'love-letter',
    anchor: 'challenge-1',
  },
  {
    id: 'ev-zip-slip',
    label: 'Zip Slip · 路径白名单',
    description: '离线刷题 · 解压前校验条目，穿越路径直接拒绝',
    keywords: ['zip slip', '路径穿越', '路径白名单', '解压', 'evil.json'],
    slug: 'interactive-quiz-system',
    anchor: 'challenge-2',
  },
  {
    id: 'ev-xxe',
    label: 'XXE · 外部实体注入拦截',
    description: '离线刷题 · 拒绝外部实体与外链资源',
    keywords: ['xxe', '外部实体', 'xml 实体', 'entity'],
    slug: 'interactive-quiz-system',
    anchor: 'challenge-2',
  },
  {
    id: 'ev-zip-bomb',
    label: '压缩炸弹 · 流式体积上限',
    description: '离线刷题 · 单文件 ≤2MB，总解压 ≤8MB',
    keywords: ['zip bomb', '压缩炸弹', '解压上限', '体积上限', '50mb', '2mb', '8mb'],
    slug: 'interactive-quiz-system',
    anchor: 'challenge-2',
  },
  {
    id: 'ev-redos',
    label: 'ReDoS · 线性答案提取',
    description: '离线刷题 · 用线性解析代替可回溯正则',
    keywords: ['redos', '正则回溯', '线性解析', '答案提取'],
    slug: 'interactive-quiz-system',
    anchor: 'challenge-2',
  },
  {
    id: 'ev-csp',
    label: '离线 CSP · 阻断外链加载',
    description: '离线刷题 · 界面禁用危险 DOM 注入，严格离线内容安全策略',
    keywords: ['csp', '离线内容安全策略', '外链阻断', '危险 dom', '0 外网请求'],
    slug: 'interactive-quiz-system',
    anchor: 'challenge-2',
  },
  {
    id: 'ev-indexeddb',
    label: 'IndexedDB 分段读写 · 0.2s 冷加载',
    description: '离线刷题 · 万题与授权信息物理隔离',
    keywords: ['indexeddb', '分段读写', '冷加载', 'localstorage', '0.2s', '15ms'],
    slug: 'interactive-quiz-system',
    anchor: 'challenge-3',
  },
  {
    id: 'ev-webview',
    label: 'WebView2 / Android WebView 薄宿主',
    description: '离线刷题 · 一份 Web 核心驱动双端，默认断网',
    keywords: ['webview2', 'android webview', '双端同核', '薄宿主', '离线核心'],
    slug: 'interactive-quiz-system',
    anchor: 'challenge-1',
  },
  {
    id: 'ev-sha256',
    label: 'SHA-256 离线签名校验',
    description: '离线刷题 · 授权与题库来源可核验',
    keywords: ['sha-256', 'sha256', '离线签名', '授权校验', 'node:sqlite'],
    slug: 'interactive-quiz-system',
    anchor: 'challenge-3',
  },
  {
    id: 'ev-sm2',
    label: 'SM-2 间隔重复调度',
    description: '离线刷题 · 5,909 题与复习调度的核心算法',
    keywords: ['sm-2', '间隔重复', '复习调度', '5909'],
    slug: 'interactive-quiz-system',
    anchor: 'challenge-1',
  },
  {
    id: 'ev-demo-lock',
    label: '现场演练 · 并发锁序',
    description: '亲手注入两笔反向加锁，观察等待环闭合',
    keywords: ['演练 锁序', '造死锁', '并发抢单', 'lock demo'],
    demo: 'lock',
  },
  {
    id: 'ev-demo-linucb',
    label: '现场演练 · α 与置信上界',
    description: '调 α 观察 μ+α·σ 堆叠与基线虚线',
    keywords: ['演练 linucb', '调参', 'μ+α·σ', '探索红利', '基线'],
    demo: 'linucb',
  },
  {
    id: 'ev-demo-fallback',
    label: '现场演练 · 3s 断路器',
    description: '拔掉模型线，看班线推荐切回本地规则',
    keywords: ['演练 熔断', '断路器', '3s 超时', 'fallback'],
    demo: 'fallback',
  },
  {
    id: 'ev-demo-sandbox',
    label: '现场演练 · 离线安全沙箱',
    description: '投掷 ZIP Slip / 压缩炸弹 / XXE / 合法题库',
    keywords: ['演练 沙箱', '离线安全', '载荷', '安全沙箱'],
    demo: 'sandbox',
  },
] as const

/** 技术词条数量（用于首页 X-Ray / Footer 等说明，避免手写漂移） */
export const COMMAND_EVIDENCE_COUNT = COMMAND_EVIDENCE.length

export function matchesEvidence(entry: EvidenceCommand, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return (
    entry.label.toLowerCase().includes(q) ||
    entry.description.toLowerCase().includes(q) ||
    entry.keywords.some((keyword) => keyword.toLowerCase().includes(q))
  )
}
