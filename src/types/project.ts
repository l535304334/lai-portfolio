/**
 * 项目域类型 — Portfolio v5.0
 */

import type { Metric } from './content'
import type { DecisionContent } from './decision'

export interface ProjectAbstractItem {
  label: string
  text: string
}

export interface ProjectGalleryItem {
  /** 对应 src/assets/screenshots/{src}.{webp,png} */
  src: string
  caption: string
}

export interface Retrospective {
  done: string[]
  improve: string[]
  learned: string[]
}

/** 详情页「核心难点」单条 — 由 `## 难点…` 段落解析 */
export interface ProjectChallenge {
  /** 锚点与折叠状态标识，如 `challenge-1` */
  id: string
  /** 顺序编号，如 `01` */
  number: string
  /** 去掉 `难点一：` 前缀后的标题 */
  title: string
  /** 结果徽章，取 frontmatter `challengeBadges[index]`，缺省由 result 首句截取 */
  badge: string
  problemHtml: string
  solutionHtml: string
  resultHtml: string
}

/** 首页 Bento 项目摘要 — 仅 frontmatter，无 HTML */
export interface ProjectSummary {
  slug: string
  title: string
  subtitle?: string
  category?: string
  highlight?: string
  date: string
  tags: string[]
  metrics: Metric[]
  featured?: boolean
  order?: number
  bentoSpan?: 'wide' | 'normal'
  github?: string
  demo?: string
  cover?: string
}

/** 项目详情页全量数据 */
export interface ProjectContent extends ProjectSummary {
  coverCaption?: string
  status?: string
  role?: string
  architecture?: string
  abstract?: ProjectAbstractItem[]
  gallery?: ProjectGalleryItem[]
  boundaries?: string[]
  html: string
  /** 首个 `## 难点` 之前的开篇（含前置 `##` 小节），已渲染 */
  introHtml: string
  /** 难点之后其余小节（如 `边界与下一步`）合并渲染 */
  outroHtml: string
  /** 按顺序解析出的核心难点 */
  challenges: ProjectChallenge[]
  decision?: DecisionContent
  retrospective?: Retrospective
}
