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
  decision?: DecisionContent
  retrospective?: Retrospective
}
