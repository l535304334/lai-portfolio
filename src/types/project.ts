/**
 * 项目域类型
 * - ProjectSummary: 首页用，仅 frontmatter 字段，无 HTML
 * - ProjectContent: 详情页用，含渲染后的 HTML
 * 两者独立定义，后续 ProjectContent 字段扩展不影响首页数据模型
 */

import type { Metric } from './content'
import type { DecisionContent } from './decision'

/** v4: TL;DR 摘要条目 — 从 frontmatter.abstract 解析（问题/方案/结果三段式） */
export interface ProjectAbstractItem {
  /** 摘要维度标签（如 "问题" / "方案" / "结果"） */
  label: string
  /** 摘要正文（一句话，30 秒可读完） */
  text: string
}

/** 项目复盘三栏数据 — 从 frontmatter.retrospective 解析 */
export interface Retrospective {
  /** 做得好的（success 语义色） */
  done: string[]
  /** 可以改进的（warning 语义色） */
  improve: string[]
  /** 学到的（info 语义色） */
  learned: string[]
}

/** 首页项目摘要 — 从 frontmatter 提取，无 HTML */
export interface ProjectSummary {
  slug: string
  title: string
  subtitle?: string
  date: string
  tags: string[]
  metrics: Metric[]
  featured?: boolean
  order?: number
  github?: string
  /** 批次4-P1: 项目封面截图标识（对应 src/assets/screenshots/{cover}.png），featured 卡片缩略用 */
  cover?: string
}

/** 项目详情 — 含 markdown-it + Shiki 渲染后的 HTML，可选附带技术决策 */
export interface ProjectContent {
  slug: string
  title: string
  subtitle?: string
  date: string
  tags: string[]
  metrics: Metric[]
  featured?: boolean
  order?: number
  github?: string
  /** 项目当前状态（如 "Release 1.0 · 2026-07-08"），从 frontmatter.status 提取 */
  status?: string
  /** 项目角色（如 "全栈独立开发"），从 frontmatter.role 提取 */
  role?: string
  /** 架构图标识（如 "jiangnan-travel"），从 frontmatter.architecture 提取，对应 src/assets/projects/{architecture}.svg */
  architecture?: string
  /** 批次4-P1: 项目封面截图标识（如 "jiangnan-passenger-home"），对应 src/assets/screenshots/{cover}.png */
  cover?: string
  /** v4: TL;DR 摘要（从 frontmatter.abstract 解析，可选）
   * 存在时详情页在案卷头之后渲染"30 秒摘要"块，不存在则不渲染（渐进迁移契约） */
  abstract?: ProjectAbstractItem[]
  html: string
  /** 技术决策记录（按 slug 匹配 decisions/*.md，可选） */
  decision?: DecisionContent
  /** 项目复盘三栏（从 frontmatter.retrospective 解析，可选）
   * 存在时用 RetrospectiveSection 结构化渲染，不存在时复盘内容留在 Markdown body */
  retrospective?: Retrospective
}
