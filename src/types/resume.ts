/** 简历教育背景 */
export interface ResumeEducation {
  school: string
  major: string
  period: string
  extra?: string
}

/** 简历实习经历 */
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
  slug?: string
  repo?: string
  type: string
  date: string
  description?: string
  achievements: string[]
  stack?: string
}

/** 简历开源 / AI Skill 条目 */
export interface ResumeSkillEntry {
  name: string
  repo: string
  version: string
  summary: string
}

/** 2027 届春招结构化简历 */
export interface ResumeContent {
  slug: string
  title: string
  date: string
  subtitle?: string
  callout?: string
  target?: string
  contact?: string
  email?: string
  github?: string
  contactMeta?: string
  education?: ResumeEducation
  positions?: ResumePosition[]
  projects?: ResumeProjectEntry[]
  openSource?: ResumeSkillEntry[]
  capabilities?: string[]
  stackTags?: string[]
  traits?: string[]
  html: string
}
