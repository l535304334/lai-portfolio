/**
 * 技术栈 X-Ray 证据数据 — Portfolio v8.0（Tactile Blueprint）
 *
 * 4 组 · 12 项技术（4 + 3 + 4 + 1），每项映射到真实项目中的工程证据。
 * 证据文案与项目实现一一对应；不新增计划外技术（如 node:sqlite / SQLite）。
 * v8：新增 hot 标记（首页 X-Ray 默认栏的 6 项高频技术）与 PROJECT_RADAR（速审态决策雷达），
 * 原有 12 项 / 18 条证据与查询函数保持不变。
 */

export type TechGroupId = 'backend' | 'ai' | 'frontend' | 'offline'

export interface TechEvidenceItem {
  /** 证据所在的首页卡片（ProjectSummary.slug） */
  slug: string
  /** 一句话证据，命中时显示在 .bento-card__evidence 微标中 */
  note: string
  /**
   * 证据对应的项目难点锚点（如 `challenge-1`），用于 X-Ray 证据索引单
   * 直达 `/projects/<slug>#<challengeAnchor>`。顺序与项目 Markdown 的
   * `## 难点…` 顺序一致；缺省时索引单退回项目案卷首页。
   */
  challengeAnchor?: string
}

export interface TechItem {
  /** 稳定 id，用于列表 key 与 aria 关联 */
  id: string
  /** 技术名称；同时作为 data-tech 与状态文案取值 */
  name: string
  /** 是否首页 X-Ray 默认栏展示的高频技术（v8：6 项；其余 6 项展开后可见） */
  hot?: boolean
  /** 该技术在哪些项目里留下了可核对的证据 */
  evidence: TechEvidenceItem[]
}

export interface TechGroup {
  id: TechGroupId
  label: string
  items: TechItem[]
}

/** X-Ray 的 4 组 12 项技术胶囊 */
export const TECH_GROUPS: TechGroup[] = [
  {
    id: 'backend',
    label: '后端与数据',
    items: [
      {
        id: 'java-17',
        name: 'Java 17',
        hot: true,
        evidence: [
          { slug: 'jiangnan-travel', note: '统一锁序派单引擎', challengeAnchor: 'challenge-1' },
          { slug: 'adaptive-quiz-system', note: '进程内 7 维 LinUCB', challengeAnchor: 'challenge-1' },
        ],
      },
      {
        id: 'spring-boot',
        name: 'Spring Boot',
        evidence: [
          { slug: 'jiangnan-travel', note: '统一锁序派单引擎', challengeAnchor: 'challenge-1' },
          { slug: 'adaptive-quiz-system', note: '进程内 7 维 LinUCB', challengeAnchor: 'challenge-1' },
        ],
      },
      {
        id: 'mysql-8',
        name: 'MySQL 8',
        hot: true,
        evidence: [
          { slug: 'jiangnan-travel', note: 'SKIP LOCKED 空闲司机锁', challengeAnchor: 'challenge-1' },
          { slug: 'adaptive-quiz-system', note: '存储生成列唯一索引', challengeAnchor: 'challenge-2' },
        ],
      },
      {
        id: 'redis',
        name: 'Redis',
        hot: true,
        evidence: [
          { slug: 'jiangnan-travel', note: '接口限流与会话撤销', challengeAnchor: 'challenge-2' },
        ],
      },
    ],
  },
  {
    id: 'ai',
    label: 'AI 与工程',
    items: [
      {
        id: 'deepseek',
        name: 'DeepSeek',
        hot: true,
        evidence: [
          { slug: 'jiangnan-travel', note: '3 轮受限 Agent + 3s 降级', challengeAnchor: 'challenge-3' },
          { slug: 'love-letter', note: '9 云函数限流与内容审核', challengeAnchor: 'challenge-2' },
        ],
      },
      {
        id: 'python',
        name: 'Python',
        evidence: [
          { slug: 'adaptive-quiz-system', note: '72 万次离线仿真核验', challengeAnchor: 'challenge-3' },
        ],
      },
      {
        id: 'typescript',
        name: 'TypeScript',
        evidence: [
          { slug: 'adaptive-quiz-system', note: '严格类型契约', challengeAnchor: 'challenge-1' },
          { slug: 'love-letter', note: 'strict 0 error', challengeAnchor: 'challenge-2' },
        ],
      },
    ],
  },
  {
    id: 'frontend',
    label: '前端与跨端',
    items: [
      {
        id: 'vue-3',
        name: 'Vue 3',
        hot: true,
        evidence: [
          { slug: 'jiangnan-travel', note: '三端同仓角色隔离', challengeAnchor: 'challenge-2' },
          { slug: 'adaptive-quiz-system', note: '三模式练习与错题统计', challengeAnchor: 'challenge-3' },
        ],
      },
      {
        id: 'react-18',
        name: 'React 18',
        evidence: [
          { slug: 'love-letter', note: '20 页面四层架构', challengeAnchor: 'challenge-1' },
        ],
      },
      {
        id: 'taro-4',
        name: 'Taro 4',
        evidence: [
          { slug: 'love-letter', note: '20 页面四层架构', challengeAnchor: 'challenge-1' },
        ],
      },
      {
        id: 'webview2',
        name: 'WebView2',
        evidence: [
          {
            slug: 'interactive-quiz-system',
            note: '双端同核薄宿主',
            challengeAnchor: 'challenge-1',
          },
        ],
      },
    ],
  },
  {
    id: 'offline',
    label: '离线与存储',
    items: [
      {
        id: 'indexeddb',
        name: 'IndexedDB',
        hot: true,
        evidence: [
          {
            slug: 'interactive-quiz-system',
            note: '万题分段持久化 ~0.2s',
            challengeAnchor: 'challenge-3',
          },
        ],
      },
    ],
  },
]

/** 扁平化的 12 项技术（顺序与分组一致） */
export const TECH_ITEMS: TechItem[] = TECH_GROUPS.flatMap((group) => group.items)

/** 按技术名称查找胶囊数据 */
export function findTechItem(name: string | null | undefined): TechItem | undefined {
  if (!name) return undefined
  return TECH_ITEMS.find((item) => item.name === name)
}

/** 取某技术在某个项目里的证据文案；未命中返回 undefined */
export function getTechEvidenceForSlug(
  techName: string | null | undefined,
  slug: string,
): string | undefined {
  const item = findTechItem(techName)
  if (!item) return undefined
  return item.evidence.find((entry) => entry.slug === slug)?.note
}

/**
 * 取某技术命中的项目 slug 列表。
 * 传入 availableSlugs 时只返回当前页面真实渲染的项目，避免状态数字与卡片数不一致。
 */
export function getMatchedSlugs(
  techName: string | null | undefined,
  availableSlugs?: readonly string[],
): string[] {
  const item = findTechItem(techName)
  if (!item) return []
  const slugs = item.evidence.map((entry) => entry.slug)
  if (!availableSlugs) return slugs
  const available = new Set(availableSlugs)
  return slugs.filter((slug) => available.has(slug))
}

/* -------------------------------------------------------------------------- *
 * 速审态决策雷达：硬约束 / 核心机制
 * 取数自 src/content/projects/*.md 的 frontmatter constraints（「硬约束」「解法机制」原文），
 * 只做短句摘录，不改写、不虚构；案卷 frontmatter 更新时需同步此表。
 * -------------------------------------------------------------------------- */

export interface ProjectRadarRow {
  /** 对应 ProjectSummary.slug */
  slug: string
  /** 硬约束：案卷 frontmatter「硬约束」原文短句 */
  constraint: string
  /** 核心机制：案卷 frontmatter「解法机制」原文短句 */
  mechanism: string
}

export const PROJECT_RADAR: ProjectRadarRow[] = [
  {
    slug: 'jiangnan-travel',
    constraint: '抢单不死锁，三端不串号，班线不超卖',
    mechanism: '锁序+SKIP LOCKED，3s 降级',
  },
  {
    slug: 'adaptive-quiz-system',
    constraint: '作答、进度、矩阵与幂等记录原子一致',
    mechanism: '单事务提交 + 生成列唯一索引兜底',
  },
  {
    slug: 'love-letter',
    constraint: '20 页调用收口，9 个 AI 接口不裸调',
    mechanism: '四层收口 + OpenID 鉴权 + 公共护栏',
  },
  {
    slug: 'interactive-quiz-system',
    constraint: '6 类导入按不可信处理，核心不依赖外网',
    mechanism: '白名单 + 2MB/8MB 上限 + 线性解析',
  },
]

/** 按项目 slug 取雷达表行（硬约束 / 核心机制）；未收录返回 undefined */
export function findProjectRadar(slug: string): ProjectRadarRow | undefined {
  return PROJECT_RADAR.find((row) => row.slug === slug)
}
