/**
 * AI 工程实践域类型
 * 对应 src/content/ai-practice/index.md（单文件）
 */

/** AI 工具使用情况 */
export interface AiToolUsage {
  /** 工具名称 */
  tool: string
  /** 用途 */
  purpose: string
  /** 使用项目 */
  projects: string
}

/** 人机分工边界项 */
export interface AiCollaborationRole {
  /** 角色（如 "人做决策"、"AI 辅助"、"人审查"） */
  role: string
  /** 职责描述 */
  responsibility: string
}

/** AI 实践关键案例 */
export interface AiPracticeCase {
  /** 案例标题 */
  title: string
  /** 人的职责 */
  human: string
  /** AI 的职责 */
  ai: string
  /** 人的审查/验证 */
  review: string
}

/** AI 实践内容 — 含 markdown-it + Shiki 渲染后的 HTML */
export interface AiPracticeContent {
  slug: string
  title: string
  date: string
  /** 一句话定位（如 "AI 辅助开发的核心在于——你用 AI 加速了哪些环节"） */
  subtitle?: string
  /** 核心原则 */
  principle?: string
  /** AI 工具使用情况（结构化表格数据） */
  tools?: AiToolUsage[]
  /** 人机分工边界（结构化卡片数据） */
  collaborationRoles?: AiCollaborationRole[]
  /** 关键案例（结构化卡片数据） */
  cases?: AiPracticeCase[]
  /** 个人看法（结构化要点） */
  insights?: string[]
  /** Markdown body 渲染后的 HTML（fallback） */
  html: string
}
