/**
 * AI 实践工作流图数据 — SSOT
 *
 * 替代原 Markdown 里的 ASCII 代码块（黑底+滑轮问题），
 * 由 WorkflowDiagram.vue 渲染为双模式 HTML/CSS 组件。
 *
 * 工作流形态：U 形
 *   上排（左→右）：需求分析 → 方案设计 → 编码实现
 *                       ↓（向下转折）
 *   下排（右→左）：测试验证 → 代码审查 → 部署上线
 *
 * 角色色语义：
 *   - human      [人]        Amber  关键决策，人不可替代
 *   - human-ai   [人 + AI]   Blue   人机协作，AI 加速
 *   - ai-assist  [AI 辅助]   Violet AI 主导执行，人审查
 */

export type WorkflowRole = 'human' | 'human-ai' | 'ai-assist'

export interface WorkflowStep {
  /** 步骤标识 */
  id: string
  /** 步骤名称（如"需求分析"） */
  label: string
  /** 角色分工 */
  role: WorkflowRole
  /** 一句话说明该步骤的核心动作 */
  hint: string
}

export interface WorkflowData {
  title: string
  subtitle: string
  /** 逻辑顺序的步骤列表（组件内拆分为上下两排） */
  steps: WorkflowStep[]
}

export const workflowData: WorkflowData = {
  title: 'AI 开发流程',
  subtitle: 'AI 辅助开发的核心在于——你用 AI 加速了哪些环节，你独立完成了哪些决策',
  steps: [
    {
      id: 'requirement',
      label: '需求分析',
      role: 'human',
      hint: '理解真实问题，定义边界与成功标准',
    },
    {
      id: 'design',
      label: '方案设计',
      role: 'human-ai',
      hint: '人做架构决策，AI 生成备选方案',
    },
    {
      id: 'coding',
      label: '编码实现',
      role: 'ai-assist',
      hint: 'AI 生成代码，人逐行审查',
    },
    {
      id: 'test',
      label: '测试验证',
      role: 'human',
      hint: '人写关键测试，覆盖合法/非法路径',
    },
    {
      id: 'review',
      label: '代码审查',
      role: 'human-ai',
      hint: '人审查并发安全，AI 辅助静态分析',
    },
    {
      id: 'deploy',
      label: '部署上线',
      role: 'human',
      hint: '人主导发布与回滚预案',
    },
  ],
}
