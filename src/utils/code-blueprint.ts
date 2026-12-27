import { createHighlighter, type Highlighter } from 'shiki'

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
 * 构建时预渲染代码块（机制蓝图使用）。
 * 仅由 content.ts 的详情页扫描调用，不得在运行时页面/首页主包中引用。
 */
export async function renderCode(code: string, language: string): Promise<string> {
  const lang = LANG_ALIASES[language.trim().toLowerCase()] ?? language.trim().toLowerCase()
  const instance = await getHighlighter()
  try {
    return instance.codeToHtml(code, { lang, theme: 'github-dark' })
  } catch {
    // 语言未加载或无效时保持转义后的纯代码，避免构建失败
    return `<pre class="shiki"><code>${escapeCodeHtml(code)}</code></pre>`
  }
}
