import { createHighlighter, type Highlighter, type ShikiTransformer } from 'shiki'

let highlighterPromise: Promise<Highlighter> | null = null

const LANG_ALIASES: Record<string, string> = {
  js: 'javascript',
  jsx: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  sh: 'bash',
  shell: 'bash',
  mysql: 'sql',
  yml: 'yaml',
}

/** 高亮行标记类名，由 CodeBlueprint.vue 的 `.blueprint-line--hl` 样式消费 */
export const HIGHLIGHT_LINE_CLASS = 'blueprint-line--hl'

function getHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ['github-dark'],
      langs: ['javascript', 'typescript', 'java', 'python', 'bash', 'json', 'sql', 'yaml'],
    })
  }
  return highlighterPromise
}

function escapeCodeHtml(code: string): string {
  return code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/**
 * 过滤 highlightLines：仅接受 1-based 整数、去重、升序，且不超过代码行数。
 * 行数口径与 Shiki 输出一致（按 \n 切分，保留 YAML `|` 末尾换行产生的空行）。
 */
export function sanitizeHighlightLines(highlightLines: unknown, code: string): number[] {
  if (!Array.isArray(highlightLines)) return []
  const lineCount = code.replace(/\r\n/g, '\n').split('\n').length
  const valid = new Set<number>()
  for (const raw of highlightLines) {
    const n = typeof raw === 'number' ? raw : Number(raw)
    if (Number.isInteger(n) && n >= 1 && n <= lineCount) valid.add(n)
  }
  return Array.from(valid).sort((a, b) => a - b)
}

/** 语言未加载/非法时的回退：仍按行输出 `line` 结构，便于高亮样式与打印规则复用 */
function renderFallbackHtml(code: string, highlightLines: Set<number>): string {
  const body = code
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line, index) => {
      const classes = highlightLines.has(index + 1) ? `line ${HIGHLIGHT_LINE_CLASS}` : 'line'
      return `<span class="${classes}">${escapeCodeHtml(line)}</span>`
    })
    .join('\n')
  return `<pre class="shiki"><code>${body}</code></pre>`
}

/**
 * 构建时预渲染代码块（机制蓝图使用）。
 * 仅由 content.ts 的详情页扫描调用，不得在运行时页面/首页主包中引用。
 *
 * @param highlightLines 1-based 关键行号；合法行在 Shiki 输出的 `<span class="line">` 上追加
 *   `blueprint-line--hl`（回退路径同样按行输出该 class）。
 */
export async function renderCode(
  code: string,
  language: string,
  highlightLines?: number[],
): Promise<string> {
  const lang = LANG_ALIASES[language.trim().toLowerCase()] ?? language.trim().toLowerCase()
  const highlighted = new Set(sanitizeHighlightLines(highlightLines, code))
  const instance = await getHighlighter()
  try {
    if (highlighted.size === 0) {
      return instance.codeToHtml(code, { lang, theme: 'github-dark' })
    }
    const transformer: ShikiTransformer = {
      line(node, line) {
        if (highlighted.has(line)) {
          this.addClassToHast(node, HIGHLIGHT_LINE_CLASS)
        }
      },
    }
    return instance.codeToHtml(code, {
      lang,
      theme: 'github-dark',
      transformers: [transformer],
    })
  } catch {
    // 语言未加载或无效时保持转义后的纯代码，避免构建失败
    return renderFallbackHtml(code, highlighted)
  }
}
