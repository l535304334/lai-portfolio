/**
 * 业务项目 AI 治理矩阵
 *
 * 两栏对照：江南出行 · BusAgent（班线推荐 Agent） vs 两地 Love · 9 个 DeepSeek AI 云函数。
 * 四行治理维度：调用边界 / 隐私脱敏 / 超时降级 / 鉴权审核。
 * 文案中的反引号片段在组件内渲染为 <code>；所有事实均来自对应项目仓库与文档，
 * 公开仓库未披露的参数明确标注为边界，不做补写。
 */

export type GovernanceColumnId = 'jiangnan' | 'love'

export interface GovernanceColumn {
  id: GovernanceColumnId
  /** 项目简称，如「江南出行」 */
  brand: string
  /** 方案名称，如「BusAgent · 班线推荐 Agent」 */
  title: string
  /** 一行技术栈说明 */
  stack: string
  /** 详情页路由 */
  route: string
  /** 详情入口文案（箭头由组件以 aria-hidden 文本补充） */
  detailLabel: string
}

export interface GovernanceRow {
  id: 'boundary' | 'privacy' | 'fallback' | 'auth'
  /** 治理维度 */
  label: string
  /** 该维度要回答的问题 */
  question: string
  cells: Record<GovernanceColumnId, string>
}

export const GOVERNANCE_COLUMNS: GovernanceColumn[] = [
  {
    id: 'jiangnan',
    brand: '江南出行',
    title: 'BusAgent · 班线推荐 Agent',
    stack: 'Spring Boot · Java 17 · DeepSeek · Redis',
    route: '/projects/jiangnan-travel',
    detailLabel: '拆解 BusAgent',
  },
  {
    id: 'love',
    brand: '两地 Love',
    title: '9 个 DeepSeek AI 云函数',
    stack: 'Taro 4 · 微信云开发 · common/deepseek.js',
    route: '/projects/love-letter',
    detailLabel: '拆解 9 云函数',
  },
]

export const GOVERNANCE_ROWS: GovernanceRow[] = [
  {
    id: 'boundary',
    label: '调用边界',
    question: '模型被允许参与哪一段业务？',
    cells: {
      jiangnan: 'BusAgent ≤3 轮工具；仅比价，不占座，预订独立锁座',
      love: '9 个 AI 云函数统一走 `common/deepseek.js`',
    },
  },
  {
    id: 'privacy',
    label: '隐私脱敏',
    question: '进入模型的输入被裁到多小？',
    cells: {
      jiangnan: '仅传序号/票价/耗时/余票；不传资料与真实线路名',
      love: '字段白名单；仅传必需字段；三层 Prompt 分隔',
    },
  },
  {
    id: 'fallback',
    label: '超时降级',
    question: '外部模型失败时，主流程退到哪里？',
    cells: {
      jiangnan: '3s 超时、关闭自动重试；失败切本地并显式标注来源',
      love: '9 AI 与 17 业务云函数拆开部署；超时/重试参数未披露',
    },
  },
  {
    id: 'auth',
    label: '鉴权审核',
    question: '谁可以调用，内容由谁把关？',
    cells: {
      jiangnan: 'HttpOnly 角色会话；Redis 限流；WS 归属校验',
      love: 'OpenID 服务端鉴权；限流 + msgSecCheck',
    },
  },
]

/** 两个项目共同遵守的三条底线 */
export const GOVERNANCE_PRINCIPLES: string[] = [
  '能确定性计算的排序、扣减与校验不交给模型',
  '入模字段最小化，密钥与用户身份留在服务端',
  '外部调用必须有超时边界；未验证部分如实标注',
]

/* -------------------------------------------------------------------------- */
/* 语料命题修订 Diff 卡 · literary-corpus-review-skill 的虚构示例              */
/* -------------------------------------------------------------------------- */

export interface CorpusDiffClaim {
  /** 步骤序号 01–03 */
  order: string
  /** 步骤标题 */
  title: string
  /** 旧命题 / 新反例的引文（虚构） */
  quote: string
  /** 依据或推翻点说明 */
  note: string
}

export interface CorpusDiffRevision {
  order: string
  title: string
  /** 被替换的旧判断（赤陶 -） */
  removed: string
  /** 修订后的新判断（深松绿 +） */
  added: string
  /** 明确保留、不被覆盖的内容 */
  kept: string
  /** 修订记录与可回溯入口 */
  record: string
}

export interface CorpusDiffExample {
  /** 该示例服务的 Skill 名称 */
  skill: string
  /** 必须与卡片一同展示的虚构声明 */
  disclaimer: string
  title: string
  intro: string
  oldClaim: CorpusDiffClaim
  counterexample: CorpusDiffClaim
  revision: CorpusDiffRevision
}

/**
 * 语料命题修订三步示例：旧命题 → 新反例 → 留痕修订。
 * 全部人物、篇目、引文与结论均为演示用虚构材料，不对应任何真实作家、作品或用户语料。
 */
export const CORPUS_PROPOSITION_EXAMPLE: CorpusDiffExample = {
  skill: 'literary-corpus-review-skill',
  disclaimer:
    '虚构示例：以下篇目、引文与结论均为演示用虚构材料，不对应任何真实作家、作品或用户语料。',
  title: '语料命题修订 Diff',
  intro: '旧命题被推翻时，修订过程同样留痕。',
  oldClaim: {
    order: '01',
    title: '旧命题',
    quote: '“第二人称只制造距离。”',
    note: '依据：前 12 篇虚构抽样均伴随冷峻旁白。',
  },
  counterexample: {
    order: '02',
    title: '新反例',
    quote: '“1981 年短篇第 3 节，‘你’直接呼告母亲，无反讽。”',
    note: '推翻点：“只”不成立，此处是亲密呼告。',
  },
  revision: {
    order: '03',
    title: '留痕修订',
    removed: '第二人称=疏离装置',
    added: '早期多制造距离，1981 年短篇转为亲密呼告',
    kept: '旧命题、证据编号与抽样清单不删，仅标“已修订”。',
    record: '新增反例 1 条、重读 3 篇；新旧判断可回溯。',
  },
}
