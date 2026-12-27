/**
 * 关于我页面内容类型 — Portfolio v5.0
 */

export interface PersonalFact {
  label: string
  value: string
}

export interface PersonalValue {
  num: string
  title: string
  description: string
}

export interface PersonalGrowthParagraph {
  text: string
  emphasis?: boolean
}

export interface PersonalMethodItem {
  num?: string
  title: string
  desc: string
}

export interface PersonalContent {
  slug: string
  title: string
  date: string
  subtitle?: string
  quote?: string
  quoteAttribution?: string
  facts?: PersonalFact[]
  values?: PersonalValue[]
  growth?: PersonalGrowthParagraph[]
  methods?: {
    learning: PersonalMethodItem[]
    working: PersonalMethodItem[]
  }
  philosophy?: string
  html: string
}
