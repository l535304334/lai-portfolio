/**
 * 关于我页面内容类型
 * - 单文件 Markdown 渲染：src/content/personal/about.md
 * - frontmatter 为唯一数据源（SSOT）
 * - About 页定位为"人物画像"，不重复 Hero/Timeline/Resume 信息
 */

/** 关于我页面关键事实（结构化 key-value，≤4 项长期稳定信息） */
export interface PersonalFact {
  label: string
  value: string
}

/** Phase 10: 人的故事 — 三个维度建立情感连接（动机/自豪/反思） */
export interface PersonalStory {
  title: string
  content: string
  tag: string
}

/** 工程价值观 — 3 张卡片（证据先于主张 / 克制优于炫技 / 完整闭环才有价值） */
export interface PersonalValue {
  num: string
  title: string
  description: string
}

/** 成长故事 — 第一人称叙事段落（匹配画布 about-profile.html Section 4） */
export interface PersonalGrowthParagraph {
  text: string
  /** 是否强调（前景色，非 muted） */
  emphasis?: boolean
  /** 是否斜体（最后一段考研段落） */
  italic?: boolean
}

/** 学习与工作方式条目 */
export interface PersonalMethodItem {
  num?: string
  title: string
  desc: string
}

/** 关于我页面内容（单文件 Markdown 渲染） */
export interface PersonalContent {
  slug: string
  title: string
  date: string
  /** 一句话定位（如 "软件工程学生 · 后端开发 · 分布式系统"） */
  subtitle?: string
  /**
   * Phase 6: 引言 Signature Element（CREATIVE_DIRECTION §7.5）
   * 渲染为 Accent Line + blockquote，位于 header 与正文之间
   * 锁定文案："工程师的克制，学者的严谨"
   */
  quote?: string
  /** 引言归属（如 "— 我对自己的期许"） */
  quoteAttribution?: string
  /** 结构化关键事实（≤4 项，长期稳定且适合快速扫描的信息） */
  facts?: PersonalFact[]
  /** Phase 10: 人的故事板块（3 张故事卡片） */
  stories?: PersonalStory[]
  /** 工程价值观（3 张卡片） */
  values?: PersonalValue[]
  /** 成长故事叙事段落 */
  growth?: PersonalGrowthParagraph[]
  /** 学习与工作方式 */
  methods?: {
    learning: PersonalMethodItem[]
    working: PersonalMethodItem[]
  }
  /** 工程哲学引言 */
  philosophy?: string
  /** Markdown body 渲染后的 HTML */
  html: string
}
