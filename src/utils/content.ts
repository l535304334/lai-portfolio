/**
 * Vite 构建时内容插件 — Portfolio v5.0
 *
 * 扫描 src/content/ 下 Markdown SSOT，导出 6 个构建时虚拟模块：
 * - virtual:content                 — 4 大旗舰项目摘要（首页 Bento）
 * - virtual:project-detail          — 4 大旗舰项目完整 Case Study（含 HTML / 图库 / 边界 / 决策 / 复盘）
 * - virtual:ai-engineering-content  — AI 工程与开源 Agent Skills 专区
 * - virtual:skills-content          — 技术栈与项目证据链矩阵
 * - virtual:personal-content        — 关于我
 * - virtual:resume-content          — 2027 届春招结构化简历
 */

import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import type { Plugin } from 'vite'
import type {
  ProjectSummary,
  ProjectContent,
  ProjectChallenge,
  Retrospective,
  ProjectAbstractItem,
  ProjectGalleryItem,
  ProjectConstraint,
  CodeBlueprint,
  InterviewQa,
} from '../types/project'
import type { DecisionContent, DecisionItem, DecisionOption } from '../types/decision'
import type {
  AiEngineeringContent,
  AgentSkillItem,
  ProjectAiCase,
  AiPrincipleStep,
} from '../types/ai-engineering'
import type { PersonalContent } from '../types/personal'
import type { SkillsContent } from '../types/skills'
import type {
  ResumeContent,
  ResumeEducation,
  ResumePosition,
  ResumeProjectEntry,
  ResumeSkillEntry,
} from '../types/resume'
import { renderCode, sanitizeHighlightLines } from './code-blueprint'
import { renderMarkdown } from './markdown'

const VIRTUAL_CONTENT_ID = 'virtual:content'
const VIRTUAL_PROJECT_DETAIL_ID = 'virtual:project-detail'
const VIRTUAL_AI_ENGINEERING_ID = 'virtual:ai-engineering-content'
const VIRTUAL_SKILLS_ID = 'virtual:skills-content'
const VIRTUAL_PERSONAL_ID = 'virtual:personal-content'
const VIRTUAL_RESUME_ID = 'virtual:resume-content'

const VIRTUAL_IDS = [
  VIRTUAL_CONTENT_ID,
  VIRTUAL_PROJECT_DETAIL_ID,
  VIRTUAL_AI_ENGINEERING_ID,
  VIRTUAL_SKILLS_ID,
  VIRTUAL_PERSONAL_ID,
  VIRTUAL_RESUME_ID,
] as const

const CONTENT_BASE = 'src/content'

function parseStringArray(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const result = raw.map((v) => String(v)).filter(Boolean)
  return result.length > 0 ? result : undefined
}

function getContentFiles(root: string, subdir: string): string[] {
  const dir = path.resolve(root, CONTENT_BASE, subdir)
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => path.resolve(dir, f))
}

function parseProjectSummaryFields(data: Record<string, unknown>, filePath: string): ProjectSummary {
  if (!data.slug) {
    throw new Error(`[content-plugin] Missing "slug" in ${filePath}`)
  }
  if (!data.title) {
    throw new Error(`[content-plugin] Missing "title" in ${filePath}`)
  }

  return {
    slug: String(data.slug),
    title: String(data.title),
    subtitle: data.subtitle ? String(data.subtitle) : undefined,
    category: data.category ? String(data.category) : undefined,
    highlight: data.highlight ? String(data.highlight) : undefined,
    date: String(data.date ?? ''),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    metrics: Array.isArray(data.metrics) ? data.metrics : [],
    featured: Boolean(data.featured),
    order: typeof data.order === 'number' ? data.order : undefined,
    bentoSpan: data.bentoSpan === 'wide' ? 'wide' : 'normal',
    github: data.github ? String(data.github) : undefined,
    demo: data.demo ? String(data.demo) : undefined,
    cover: data.cover ? String(data.cover) : undefined,
    caseCode: data.caseCode ? String(data.caseCode) : undefined,
    demoKey: data.demoKey ? String(data.demoKey) : undefined,
  }
}

function scanProjectSummaries(root: string): ProjectSummary[] {
  const dir = path.resolve(root, CONTENT_BASE, 'projects')
  if (!fs.existsSync(dir)) return []

  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const filePath = path.resolve(dir, file)
      const { data } = matter(fs.readFileSync(filePath, 'utf-8'))
      return parseProjectSummaryFields(data as Record<string, unknown>, filePath)
    })
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
}

function parseGallery(raw: unknown): ProjectGalleryItem[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const items = raw
    .map((entry: unknown): ProjectGalleryItem | null => {
      if (!entry || typeof entry !== 'object') return null
      const r = entry as Record<string, unknown>
      const src = String(r.src ?? '')
      const caption = String(r.caption ?? '')
      if (!src || !caption) return null
      return { src, caption }
    })
    .filter((item): item is ProjectGalleryItem => item !== null)
  return items.length > 0 ? items : undefined
}

function parseConstraints(raw: unknown): ProjectConstraint[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const items = raw
    .map((entry: unknown): ProjectConstraint | null => {
      if (!entry || typeof entry !== 'object') return null
      const r = entry as Record<string, unknown>
      const label = String(r.label ?? '')
      const text = String(r.text ?? '')
      if (!label || !text) return null
      return { label, text }
    })
    .filter((item): item is ProjectConstraint => item !== null)
  return items.length > 0 ? items : undefined
}

type RawCodeBlueprint = Omit<CodeBlueprint, 'html'>

/** 读取 highlightLines 原始数组，仅保留整数；越界/非法行号在 renderCodeBlueprints 中按代码行数过滤 */
function parseHighlightLines(raw: unknown): number[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const lines = raw
    .map((value) => (typeof value === 'number' ? value : Number(value)))
    .filter((value) => Number.isInteger(value))
  return lines.length > 0 ? lines : undefined
}

function parseCodeBlueprints(raw: unknown): RawCodeBlueprint[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const items = raw
    .map((entry: unknown): RawCodeBlueprint | null => {
      if (!entry || typeof entry !== 'object') return null
      const r = entry as Record<string, unknown>
      const title = String(r.title ?? '')
      const code = String(r.code ?? '')
      if (!title || !code) return null
      return {
        title,
        language: String(r.language ?? 'text') || 'text',
        filename: String(r.filename ?? ''),
        code,
        caption: r.caption ? String(r.caption) : undefined,
        highlightLines: parseHighlightLines(r.highlightLines),
      }
    })
    .filter((item): item is RawCodeBlueprint => item !== null)
  return items.length > 0 ? items : undefined
}

async function renderCodeBlueprints(raw: unknown): Promise<CodeBlueprint[] | undefined> {
  const blueprints = parseCodeBlueprints(raw)
  if (!blueprints) return undefined
  return Promise.all(
    blueprints.map(async (blueprint): Promise<CodeBlueprint> => {
      const highlightLines = sanitizeHighlightLines(blueprint.highlightLines, blueprint.code)
      return {
        title: blueprint.title,
        language: blueprint.language,
        filename: blueprint.filename,
        code: blueprint.code,
        ...(blueprint.caption ? { caption: blueprint.caption } : {}),
        ...(highlightLines.length > 0 ? { highlightLines } : {}),
        html: await renderCode(blueprint.code, blueprint.language, highlightLines),
      }
    }),
  )
}

function parseInterviewQas(raw: unknown): InterviewQa[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const items = raw
    .map((entry: unknown): InterviewQa | null => {
      if (!entry || typeof entry !== 'object') return null
      const r = entry as Record<string, unknown>
      const question = String(r.question ?? '')
      const answer = String(r.answer ?? '')
      if (!question || !answer) return null
      return {
        question,
        answer,
        boundary: r.boundary ? String(r.boundary) : undefined,
        followUp: r.followUp ? String(r.followUp) : undefined,
        tldr: r.tldr ? String(r.tldr) : undefined,
      }
    })
    .filter((item): item is InterviewQa => item !== null)
  return items.length > 0 ? items : undefined
}

function parseDecisionOptions(raw: unknown[]): DecisionOption[] {
  return raw
    .map((opt: unknown): DecisionOption | null => {
      if (!opt || typeof opt !== 'object') return null
      const o = opt as Record<string, unknown>
      const name = String(o.name ?? '')
      if (!name) return null
      return {
        name,
        description: String(o.description ?? ''),
        pros: Array.isArray(o.pros) ? o.pros.map(String) : undefined,
        cons: Array.isArray(o.cons) ? o.cons.map(String) : undefined,
        chosen: Boolean(o.chosen),
      }
    })
    .filter((opt): opt is DecisionOption => opt !== null)
}

function parseDecisionsFromFrontmatter(
  data: Record<string, unknown>,
  slug: string,
): DecisionContent | null {
  if (!Array.isArray(data.decisions) || data.decisions.length === 0) return null

  const items: DecisionItem[] = data.decisions
    .map((raw: unknown): DecisionItem | null => {
      if (!raw || typeof raw !== 'object') return null
      const r = raw as Record<string, unknown>
      const title = String(r.title ?? '')
      if (!title) return null
      const options = Array.isArray(r.options) ? parseDecisionOptions(r.options) : []
      if (options.length < 2) return null
      return {
        title,
        context: r.context ? String(r.context) : undefined,
        options,
        reasoning: r.reasoning ? String(r.reasoning) : undefined,
      }
    })
    .filter((item): item is DecisionItem => item !== null)

  if (items.length === 0) return null

  return {
    slug,
    type: 'decision',
    title: String(data.title ?? ''),
    date: String(data.date ?? ''),
    html: '',
    decisions: items,
  }
}

function parseRetrospective(data: Record<string, unknown>): Retrospective | undefined {
  if (!data.retrospective || typeof data.retrospective !== 'object') return undefined
  const r = data.retrospective as Record<string, unknown>
  const done = Array.isArray(r.done) ? r.done.map(String).filter(Boolean) : []
  const improve = Array.isArray(r.improve) ? r.improve.map(String).filter(Boolean) : []
  const learned = Array.isArray(r.learned) ? r.learned.map(String).filter(Boolean) : []
  if (done.length === 0 && improve.length === 0 && learned.length === 0) return undefined
  return { done, improve, learned }
}

function parseAbstract(data: Record<string, unknown>): ProjectAbstractItem[] | undefined {
  if (!Array.isArray(data.abstract)) return undefined
  const items = data.abstract
    .map((raw: unknown) => {
      if (!raw || typeof raw !== 'object') return null
      const r = raw as Record<string, unknown>
      const label = String(r.label ?? '')
      const text = String(r.text ?? '')
      if (!label || !text) return null
      return { label, text }
    })
    .filter((item): item is ProjectAbstractItem => item !== null)
  return items.length > 0 ? items : undefined
}

/* ------------------------------------------------------------------ *
 * 项目详情的「核心难点」拆解（V6）
 * 仅负责把 Markdown 全文切成 introHtml / challenges / outroHtml，
 * 不改变 html、gallery、abstract 等既有字段。
 * ------------------------------------------------------------------ */

interface ProjectMarkdownSection {
  /** `## ` 标题文本；前置内容为 null */
  heading: string | null
  body: string
}

interface ProjectChallengeParts {
  problem: string
  solution: string
  result: string
}

const CHALLENGE_FIELD_RE = /^\s*(?:[-*+]\s*)?\*\*\s*(问题|方案|结果)\s*\*\*\s*[：:]\s*(.*)$/

/** 按行首 `## ` 切分 Markdown，忽略代码围栏内的行 */
function splitProjectMarkdownSections(markdown: string): ProjectMarkdownSection[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const sections: ProjectMarkdownSection[] = []
  let heading: string | null = null
  let buffer: string[] = []
  let inFence = false
  let openFenceChar = ''

  const flush = () => {
    const body = buffer.join('\n').trim()
    buffer = []
    if (heading === null && body === '') return
    sections.push({ heading, body })
  }

  for (const line of lines) {
    const fence = line.match(/^\s*(`{3,}|~{3,})/)
    if (fence) {
      const marker = fence[1] ?? ''
      const currentFenceChar = marker[0] ?? ''
      if (!inFence) {
        inFence = true
        openFenceChar = currentFenceChar
      } else if (currentFenceChar === openFenceChar) {
        inFence = false
      }
      buffer.push(line)
      continue
    }

    if (!inFence) {
      const h2 = line.match(/^##\s+(.+?)\s*$/)
      if (h2) {
        flush()
        heading = h2[1] ?? ''
        continue
      }
    }

    buffer.push(line)
  }
  flush()
  return sections
}

/** 去掉 `难点一：` / `难点 01、` 等前缀，保留真正的难点标题 */
function stripChallengeHeadingPrefix(heading: string): string {
  const stripped = heading
    .replace(/^难点\s*(?:[一二三四五六七八九十百]+|\d+)?\s*(?:[：:、.．\-—·|｜]\s*)?/, '')
    .trim()
  return stripped || heading
}

/** 从难点正文中提取 `- **问题**：` / `- **方案**：` / `- **结果**：` 三段（支持跨行、表格） */
function extractChallengeParts(body: string): ProjectChallengeParts {
  const fieldMap: Record<string, keyof ProjectChallengeParts> = {
    问题: 'problem',
    方案: 'solution',
    结果: 'result',
  }
  const buffers: Record<keyof ProjectChallengeParts, string[]> = {
    problem: [],
    solution: [],
    result: [],
  }
  const prefix: string[] = []
  let current: keyof ProjectChallengeParts | null = null

  for (const line of body.replace(/\r\n/g, '\n').split('\n')) {
    const match = line.match(CHALLENGE_FIELD_RE)
    if (match) {
      const label = match[1]
      const field = label ? fieldMap[label] : undefined
      if (field) {
        current = field
        const rest = (match[2] ?? '').trim()
        if (rest) buffers[field].push(rest)
        continue
      }
    }
    if (current === null) {
      prefix.push(line)
    } else {
      buffers[current].push(line)
    }
  }

  const problemText = [prefix.join('\n').trim(), buffers.problem.join('\n').trim()]
    .filter(Boolean)
    .join('\n\n')

  return {
    problem: problemText,
    solution: buffers.solution.join('\n').trim(),
    result: buffers.result.join('\n').trim(),
  }
}

/** 去掉 Markdown 标记与表格行，得到用于徽章兜底的纯文本 */
function markdownToPlainText(markdown: string): string {
  return markdown
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((line) => !/^\s*\|/.test(line))
    .filter((line) => !/^\s*([-*_]\s*){3,}$/.test(line))
    .map((line) => line.replace(/^\s*(?:[-*+]|\d+\.)\s+/, ''))
    .join(' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[*_`~>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 缺少 `challengeBadges` 时的兜底：result 纯文本首句截取（≤ 18 字） */
function fallbackChallengeBadge(resultMarkdown: string, title: string): string {
  const plain = markdownToPlainText(resultMarkdown)
  const sentenceMatch = plain.match(/^[^。！？!?；;.]+[。！？!?；;.]?/)
  const sentence = (sentenceMatch?.[0] ?? plain).replace(/[。！？!?；;.]+$/, '').trim()
  const source = sentence || markdownToPlainText(title) || title
  return Array.from(source).slice(0, 18).join('')
}

async function parseProjectChallenges(
  markdown: string,
  badges: string[] | undefined,
): Promise<Pick<ProjectContent, 'introHtml' | 'outroHtml' | 'challenges'>> {
  const sections = splitProjectMarkdownSections(markdown)
  const introChunks: string[] = []
  const outroChunks: string[] = []
  const challengeSections: Array<{ heading: string; body: string }> = []
  let seenChallenge = false

  for (const section of sections) {
    if (section.heading === null) {
      if (section.body) introChunks.push(section.body)
      continue
    }

    if (section.heading.startsWith('难点')) {
      seenChallenge = true
      challengeSections.push({ heading: section.heading, body: section.body })
      continue
    }

    const chunk = `## ${section.heading}\n\n${section.body}`.trim()
    if (seenChallenge) {
      outroChunks.push(chunk)
    } else {
      introChunks.push(chunk)
    }
  }

  const challenges: ProjectChallenge[] = await Promise.all(
    challengeSections.map(async (section, index) => {
      const parts = extractChallengeParts(section.body)
      const [problemHtml, solutionHtml, resultHtml] = await Promise.all([
        renderMarkdown(parts.problem),
        renderMarkdown(parts.solution),
        renderMarkdown(parts.result),
      ])
      const title = stripChallengeHeadingPrefix(section.heading)
      const badge = badges?.[index]?.trim() || fallbackChallengeBadge(parts.result, title)

      return {
        id: `challenge-${index + 1}`,
        number: String(index + 1).padStart(2, '0'),
        title,
        badge,
        problemHtml,
        solutionHtml,
        resultHtml,
      }
    }),
  )

  const introMarkdown = introChunks.join('\n\n').trim()
  const outroMarkdown = outroChunks.join('\n\n').trim()
  const [introHtml, outroHtml] = await Promise.all([
    introMarkdown ? renderMarkdown(introMarkdown) : Promise.resolve(''),
    outroMarkdown ? renderMarkdown(outroMarkdown) : Promise.resolve(''),
  ])

  return { introHtml, outroHtml, challenges }
}

async function scanProjectDetails(root: string): Promise<ProjectContent[]> {
  const dir = path.resolve(root, CONTENT_BASE, 'projects')
  if (!fs.existsSync(dir)) return []

  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md'))
  const details = await Promise.all(
    files.map(async (file) => {
      const filePath = path.resolve(dir, file)
      const { data, content } = matter(fs.readFileSync(filePath, 'utf-8'))
      const record = data as Record<string, unknown>
      const base = parseProjectSummaryFields(record, filePath)
      const html = await renderMarkdown(content)
      const { introHtml, outroHtml, challenges } = await parseProjectChallenges(
        content,
        parseStringArray(record.challengeBadges),
      )
      const codeBlueprints = await renderCodeBlueprints(record.codeBlueprints)

      const detail: ProjectContent = {
        ...base,
        coverCaption: record.coverCaption ? String(record.coverCaption) : undefined,
        status: record.status ? String(record.status) : undefined,
        role: record.role ? String(record.role) : undefined,
        architecture: record.architecture ? String(record.architecture) : undefined,
        abstract: parseAbstract(record),
        gallery: parseGallery(record.gallery),
        boundaries: parseStringArray(record.boundaries),
        constraints: parseConstraints(record.constraints),
        codeBlueprints,
        interviewQas: parseInterviewQas(record.interviewQas),
        html,
        introHtml,
        outroHtml,
        challenges,
        decision: parseDecisionsFromFrontmatter(record, base.slug) ?? undefined,
        retrospective: parseRetrospective(record),
      }
      return detail
    }),
  )

  return details.sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
}

function parseAgentSkills(raw: unknown): AgentSkillItem[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((entry: unknown): AgentSkillItem | null => {
      if (!entry || typeof entry !== 'object') return null
      const r = entry as Record<string, unknown>
      const name = String(r.name ?? '')
      const repo = String(r.repo ?? '')
      if (!name || !repo) return null
      return {
        name,
        repo,
        version: String(r.version ?? ''),
        platform: String(r.platform ?? ''),
        summary: String(r.summary ?? ''),
        highlights: parseStringArray(r.highlights) ?? [],
        verification: String(r.verification ?? ''),
        boundaries: r.boundaries ? String(r.boundaries) : undefined,
      }
    })
    .filter((item): item is AgentSkillItem => item !== null)
}

function parseProjectAiCases(raw: unknown): ProjectAiCase[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((entry: unknown) => {
      if (!entry || typeof entry !== 'object') return null
      const r = entry as Record<string, unknown>
      const title = String(r.title ?? '')
      if (!title) return null
      return {
        title,
        projectSlug: String(r.projectSlug ?? ''),
        projectTitle: String(r.projectTitle ?? ''),
        architecture: String(r.architecture ?? ''),
        guardrails: parseStringArray(r.guardrails) ?? [],
        fallback: String(r.fallback ?? ''),
      }
    })
    .filter((item): item is ProjectAiCase => item !== null)
}

function parseAiWorkflow(raw: unknown): AiPrincipleStep[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((entry: unknown) => {
      if (!entry || typeof entry !== 'object') return null
      const r = entry as Record<string, unknown>
      const title = String(r.title ?? '')
      if (!title) return null
      return {
        step: String(r.step ?? ''),
        title,
        desc: String(r.desc ?? ''),
      }
    })
    .filter((item): item is AiPrincipleStep => item !== null)
}

async function scanAiEngineering(root: string): Promise<AiEngineeringContent | null> {
  const filePath = path.resolve(root, CONTENT_BASE, 'ai-engineering', 'index.md')
  if (!fs.existsSync(filePath)) return null

  const { data, content } = matter(fs.readFileSync(filePath, 'utf-8'))
  if (!data.slug) throw new Error(`[content-plugin] Missing "slug" in ${filePath}`)
  if (!data.title) throw new Error(`[content-plugin] Missing "title" in ${filePath}`)

  return {
    slug: String(data.slug),
    title: String(data.title),
    subtitle: data.subtitle ? String(data.subtitle) : undefined,
    date: String(data.date ?? ''),
    principle: data.principle ? String(data.principle) : undefined,
    skills: parseAgentSkills(data.skills),
    projectCases: parseProjectAiCases(data.projectCases),
    workflow: parseAiWorkflow(data.workflow),
    insights: parseStringArray(data.insights) ?? [],
    html: await renderMarkdown(content),
  }
}

async function scanSkills(root: string): Promise<SkillsContent | null> {
  const filePath = path.resolve(root, CONTENT_BASE, 'skills', 'index.md')
  if (!fs.existsSync(filePath)) return null

  const { data, content } = matter(fs.readFileSync(filePath, 'utf-8'))
  if (!data.slug) throw new Error(`[content-plugin] Missing "slug" in ${filePath}`)
  if (!data.title) throw new Error(`[content-plugin] Missing "title" in ${filePath}`)

  return {
    slug: String(data.slug),
    title: String(data.title),
    date: String(data.date ?? ''),
    subtitle: data.subtitle ? String(data.subtitle) : undefined,
    categories: Array.isArray(data.categories)
      ? data.categories
          .map((c: Record<string, unknown>) => ({
            name: String(c.name ?? ''),
            items: String(c.items ?? ''),
            icon: c.icon ? String(c.icon) : undefined,
            priority: (c.priority as 'high' | 'medium' | 'low' | undefined) ?? undefined,
            colorTier: (c.colorTier as 'amber' | 'slate-blue' | 'slate' | undefined) ?? undefined,
            proof: parseStringArray(c.proof),
          }))
          .filter((c) => c.name && c.items)
      : undefined,
    html: await renderMarkdown(content),
  }
}

async function scanPersonal(root: string): Promise<PersonalContent | null> {
  const filePath = path.resolve(root, CONTENT_BASE, 'personal', 'about.md')
  if (!fs.existsSync(filePath)) return null

  const { data, content } = matter(fs.readFileSync(filePath, 'utf-8'))
  if (!data.slug) throw new Error(`[content-plugin] Missing "slug" in ${filePath}`)
  if (!data.title) throw new Error(`[content-plugin] Missing "title" in ${filePath}`)

  return {
    slug: String(data.slug),
    title: String(data.title),
    date: String(data.date ?? ''),
    subtitle: data.subtitle ? String(data.subtitle) : undefined,
    quote: data.quote ? String(data.quote) : undefined,
    quoteAttribution: data.quoteAttribution ? String(data.quoteAttribution) : undefined,
    facts: Array.isArray(data.facts)
      ? data.facts
          .map((f: Record<string, unknown>) => ({
            label: String(f.label ?? ''),
            value: String(f.value ?? ''),
          }))
          .filter((f) => f.label && f.value)
      : undefined,
    values: Array.isArray(data.values)
      ? data.values
          .map((v: Record<string, unknown>) => ({
            num: String(v.num ?? ''),
            title: String(v.title ?? ''),
            description: String(v.description ?? ''),
          }))
          .filter((v) => v.title && v.description)
      : undefined,
    growth: Array.isArray(data.growth)
      ? data.growth
          .map((g: Record<string, unknown>) => ({
            text: String(g.text ?? ''),
            emphasis: Boolean(g.emphasis),
          }))
          .filter((g) => g.text)
      : undefined,
    methods:
      data.methods && typeof data.methods === 'object'
        ? {
            learning: Array.isArray((data.methods as Record<string, unknown[]>).learning)
              ? ((data.methods as Record<string, unknown[]>).learning as unknown[])
                  .map((m) => {
                    const item = m as Record<string, unknown>
                    return {
                      num: item.num ? String(item.num) : undefined,
                      title: String(item.title ?? ''),
                      desc: String(item.desc ?? ''),
                    }
                  })
                  .filter((m) => m.title && m.desc)
              : [],
            working: Array.isArray((data.methods as Record<string, unknown[]>).working)
              ? ((data.methods as Record<string, unknown[]>).working as unknown[])
                  .map((m) => {
                    const item = m as Record<string, unknown>
                    return {
                      num: item.num ? String(item.num) : undefined,
                      title: String(item.title ?? ''),
                      desc: String(item.desc ?? ''),
                    }
                  })
                  .filter((m) => m.title && m.desc)
              : [],
          }
        : undefined,
    philosophy: data.philosophy ? String(data.philosophy) : undefined,
    html: await renderMarkdown(content),
  }
}

function parseResumeEducation(data: Record<string, unknown>): ResumeEducation | null {
  if (!data.education || typeof data.education !== 'object') return null
  const e = data.education as Record<string, unknown>
  const school = String(e.school ?? '')
  const major = String(e.major ?? '')
  if (!school || !major) return null
  return {
    school,
    major,
    period: String(e.period ?? ''),
    extra: e.extra ? String(e.extra) : undefined,
  }
}

function parseResumePositions(data: Record<string, unknown>): ResumePosition[] {
  if (!Array.isArray(data.positions)) return []
  return (data.positions as unknown[])
    .map((raw: unknown) => {
      if (!raw || typeof raw !== 'object') return null
      const p = raw as Record<string, unknown>
      const title = String(p.title ?? '')
      if (!title) return null
      return {
        title,
        org: String(p.org ?? ''),
        date: String(p.date ?? ''),
        project: p.project ? String(p.project) : undefined,
        role: p.role ? String(p.role) : undefined,
        achievements: parseStringArray(p.achievements) ?? [],
        stack: p.stack ? String(p.stack) : undefined,
        featured: Boolean(p.featured),
      } as ResumePosition
    })
    .filter((p): p is ResumePosition => p !== null)
}

function parseResumeProjects(data: Record<string, unknown>): ResumeProjectEntry[] {
  if (!Array.isArray(data.projects)) return []
  return (data.projects as unknown[])
    .map((raw: unknown) => {
      if (!raw || typeof raw !== 'object') return null
      const p = raw as Record<string, unknown>
      const title = String(p.title ?? '')
      if (!title) return null
      return {
        title,
        slug: p.slug ? String(p.slug) : undefined,
        repo: p.repo ? String(p.repo) : undefined,
        type: String(p.type ?? ''),
        date: String(p.date ?? ''),
        description: p.description ? String(p.description) : undefined,
        achievements: parseStringArray(p.achievements) ?? [],
        stack: p.stack ? String(p.stack) : undefined,
      } as ResumeProjectEntry
    })
    .filter((p): p is ResumeProjectEntry => p !== null)
}

function parseResumeOpenSource(data: Record<string, unknown>): ResumeSkillEntry[] {
  if (!Array.isArray(data.openSource)) return []
  return (data.openSource as unknown[])
    .map((raw: unknown) => {
      if (!raw || typeof raw !== 'object') return null
      const s = raw as Record<string, unknown>
      const name = String(s.name ?? '')
      const repo = String(s.repo ?? '')
      if (!name || !repo) return null
      return {
        name,
        repo,
        version: String(s.version ?? ''),
        summary: String(s.summary ?? ''),
      }
    })
    .filter((s): s is ResumeSkillEntry => s !== null)
}

async function scanResume(root: string): Promise<ResumeContent | null> {
  const filePath = path.resolve(root, CONTENT_BASE, 'resume', 'index.md')
  if (!fs.existsSync(filePath)) return null

  const { data, content } = matter(fs.readFileSync(filePath, 'utf-8'))
  if (!data.slug) throw new Error(`[content-plugin] Missing "slug" in ${filePath}`)
  if (!data.title) throw new Error(`[content-plugin] Missing "title" in ${filePath}`)

  const record = data as Record<string, unknown>
  const education = parseResumeEducation(record)
  const positions = parseResumePositions(record)
  const projects = parseResumeProjects(record)
  const openSource = parseResumeOpenSource(record)

  return {
    slug: String(data.slug),
    title: String(data.title),
    date: String(data.date ?? ''),
    subtitle: data.subtitle ? String(data.subtitle) : undefined,
    callout: data.callout ? String(data.callout) : undefined,
    target: data.target ? String(data.target) : undefined,
    contact: data.contact ? String(data.contact) : undefined,
    email: data.email ? String(data.email) : undefined,
    github: data.github ? String(data.github) : undefined,
    contactMeta: data.contactMeta ? String(data.contactMeta) : undefined,
    education: education ?? undefined,
    positions: positions.length > 0 ? positions : undefined,
    projects: projects.length > 0 ? projects : undefined,
    openSource: openSource.length > 0 ? openSource : undefined,
    capabilities: parseStringArray(data.capabilities),
    stackTags: parseStringArray(data.stackTags),
    traits: parseStringArray(data.traits),
    html: await renderMarkdown(content),
  }
}

export function contentPlugin(): Plugin {
  let root = process.cwd()

  return {
    name: 'content-plugin',
    configResolved(config) {
      root = config.root
    },
    resolveId(id) {
      if ((VIRTUAL_IDS as readonly string[]).includes(id)) {
        return '\0' + id
      }
      return null
    },
    async load(id) {
      if (id === '\0' + VIRTUAL_CONTENT_ID) {
        for (const f of getContentFiles(root, 'projects')) this.addWatchFile(f)
        const summaries = scanProjectSummaries(root)
        return `export const projectSummaries = ${JSON.stringify(summaries)};`
      }
      if (id === '\0' + VIRTUAL_PROJECT_DETAIL_ID) {
        for (const f of getContentFiles(root, 'projects')) this.addWatchFile(f)
        const details = await scanProjectDetails(root)
        return `export const projectDetails = ${JSON.stringify(details)};`
      }
      if (id === '\0' + VIRTUAL_AI_ENGINEERING_ID) {
        const f = path.resolve(root, CONTENT_BASE, 'ai-engineering', 'index.md')
        if (fs.existsSync(f)) this.addWatchFile(f)
        const data = await scanAiEngineering(root)
        return `export const aiEngineering = ${JSON.stringify(data)};`
      }
      if (id === '\0' + VIRTUAL_SKILLS_ID) {
        const f = path.resolve(root, CONTENT_BASE, 'skills', 'index.md')
        if (fs.existsSync(f)) this.addWatchFile(f)
        const data = await scanSkills(root)
        return `export const skills = ${JSON.stringify(data)};`
      }
      if (id === '\0' + VIRTUAL_PERSONAL_ID) {
        const f = path.resolve(root, CONTENT_BASE, 'personal', 'about.md')
        if (fs.existsSync(f)) this.addWatchFile(f)
        const data = await scanPersonal(root)
        return `export const personal = ${JSON.stringify(data)};`
      }
      if (id === '\0' + VIRTUAL_RESUME_ID) {
        const f = path.resolve(root, CONTENT_BASE, 'resume', 'index.md')
        if (fs.existsSync(f)) this.addWatchFile(f)
        const data = await scanResume(root)
        return `export const resume = ${JSON.stringify(data)};`
      }
      return null
    },
    handleHotUpdate({ file, server }) {
      const normalized = file.replace(/\\/g, '/')
      if (!normalized.includes('/src/content/')) return

      const targets = new Set<string>()
      if (normalized.includes('/projects/')) {
        targets.add('\0' + VIRTUAL_CONTENT_ID)
        targets.add('\0' + VIRTUAL_PROJECT_DETAIL_ID)
      } else if (normalized.includes('/ai-engineering/')) {
        targets.add('\0' + VIRTUAL_AI_ENGINEERING_ID)
      } else if (normalized.includes('/skills/')) {
        targets.add('\0' + VIRTUAL_SKILLS_ID)
      } else if (normalized.includes('/personal/')) {
        targets.add('\0' + VIRTUAL_PERSONAL_ID)
      } else if (normalized.includes('/resume/')) {
        targets.add('\0' + VIRTUAL_RESUME_ID)
      }

      const invalidated = []
      for (const id of targets) {
        const mod = server.moduleGraph.getModuleById(id)
        if (mod) {
          server.moduleGraph.invalidateModule(mod)
          invalidated.push(mod)
        }
      }
      return invalidated
    },
  }
}
