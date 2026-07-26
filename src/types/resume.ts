/** 简历教育背景（画布 resume-redesign.html 结构化对齐） */
export interface ResumeEducation {
  school: string
  major: string
  period: string
  extra?: string
}

/** 简历实习/工作经历 */
export interface ResumePosition {
  title: string
  org: string
  date: string
  project?: string
  role?: string
  achievements: string[]
  stack?: string
  featured?: boolean
}

/** 简历项目经历 */
export interface ResumeProjectEntry {
  title: string
  type: string
  date: string
  description?: string
  achievements: string[]
  stack?: string
}

/**
 * 简历页面内容
 *
 * 结构化字段（education/positions/projects/capabilities/stackTags/traits）存在时
 * 用卡片布局渲染（画布 resume-redesign.html 对齐）；
 * 不存在时 fallback 到 html（Markdown 渲染），保持向后兼容。
 */
export interface ResumeContent {
  slug: string
  title: string
  date: string
  /** 一句话定位（如 "软件工程学生 · 后端开发 · 分布式系统"） */
  subtitle?: string
  /** Phase 7: 核心竞争力 callout 内容（Accent Line Signature 3 第 3/3 配额）
   * 权威来源：CREATIVE_DIRECTION §7.6 Resume / §6.3 #3 Amber Accent Line
   * 来自 frontmatter.callout，渲染为带 Accent Line 的视觉锚点，置于 header 与内容之间
   * 缺失时自动隐藏，保持向后兼容 */
  callout?: string
  /** 结构化字段 — 存在时启用卡片布局，不存在时 fallback 到 html */
  contact?: string
  contactMeta?: string
  education?: ResumeEducation
  positions?: ResumePosition[]
  projects?: ResumeProjectEntry[]
  capabilities?: string[]
  stackTags?: string[]
  traits?: string[]
  /** Markdown 渲染 HTML — 结构化字段不存在时 fallback 使用 */
  html: string
}
