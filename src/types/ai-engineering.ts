/**
 * AI 工程与开源 Agent Skills 域类型 — Portfolio v5.0
 */

export interface AgentSkillItem {
  name: string
  repo: string
  version: string
  platform: string
  summary: string
  highlights: string[]
  verification: string
  boundaries?: string
}

export interface ProjectAiCase {
  title: string
  projectSlug: string
  projectTitle: string
  architecture: string
  guardrails: string[]
  fallback: string
}

export interface AiPrincipleStep {
  step: string
  title: string
  desc: string
}

export interface AiEngineeringContent {
  slug: string
  title: string
  subtitle?: string
  date: string
  principle?: string
  skills: AgentSkillItem[]
  projectCases: ProjectAiCase[]
  workflow: AiPrincipleStep[]
  insights: string[]
  html: string
}
