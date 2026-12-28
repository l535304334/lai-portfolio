/**
 * 报告工作流 · 8 模式状态机数据
 *
 * 来源：academic-report-workflow-skill 的模式定义与硬性边界。
 * 状态顺序固定为 PLAN → RESEARCH → DRAFT → REVIEW → REVISE → FORMAT → AUDIT → FREEZE；
 * 审阅、排版、审计与冻结各自带有不可越过的闸门，详情卡按
 * 「核心职责 / 允许动作 / 硬性禁区 / 验收产物」呈现。
 */

export type WorkflowModeId =
  | 'PLAN'
  | 'RESEARCH'
  | 'DRAFT'
  | 'REVIEW'
  | 'REVISE'
  | 'FORMAT'
  | 'AUDIT'
  | 'FREEZE'

export interface WorkflowFallback {
  /** 回退到的模式 */
  to: WorkflowModeId
  /** 触发回退的条件 */
  condition: string
}

export interface WorkflowMode {
  /** 模式标识，也是 DOM 上的 data-mode 值 */
  id: WorkflowModeId
  /** 流水线序号 01–08 */
  order: string
  /** 中文名 */
  name: string
  /** 一句话定位，用于流水线节点与详情卡眉题 */
  tag: string
  /** 核心职责 */
  responsibility: string
  /** 允许动作（松绿清单） */
  allowed: string[]
  /** 硬性禁区（墨炭警示） */
  forbidden: string[]
  /** 验收产物 */
  artifacts: string[]
  /** 正常流转的下一模式；FREEZE 为 null */
  next: WorkflowModeId | null
  /** 关键闸门的一句话约束 */
  guard: string
  /** 失败或越界时的回退规则（可选） */
  fallback?: WorkflowFallback
}

export const WORKFLOW_MODES: WorkflowMode[] = [
  {
    id: 'PLAN',
    order: '01',
    name: '规划',
    tag: '先定边界，再动笔',
    responsibility:
      '把报告需求拆成可执行的任务边界：先确认报告类型、目标读者、章节大纲、引用范围与验收标准，并明确这一轮“不做什么”，再安排研究与写作顺序。',
    allowed: [
      '读取需求、素材、已有草稿与交付格式要求',
      '列出章节大纲、证据清单、风险点与验收核对表',
      '与需求方确认范围、读者与“不做清单”',
    ],
    forbidden: [
      '跳过范围确认直接开始写正文',
      '在计划阶段预填数据、结论或参考文献',
      '擅自改变既定的技术结论、统计口径与交付对象',
    ],
    artifacts: ['写作计划与章节大纲', '证据与引用清单（待核验）', '验收核对表（初版）'],
    next: 'RESEARCH',
    guard: '范围闸门：先锁定大纲、证据范围与验收清单，再进入研究。',
  },
  {
    id: 'RESEARCH',
    order: '02',
    name: '研究',
    tag: '证据先行，反例同收',
    responsibility:
      '围绕大纲收集并核验证据：逐条记录来源、样本范围、时间与反例，把“已知 / 待验证 / 存疑”分开，避免把假设、推断或口径不一致的数据写进正文。',
    allowed: [
      '检索资料并登记出处、日期、样本范围与适用条件',
      '摘录原文、数据与反例，标注证据强弱',
      '整理待验证问题与引用映射表',
    ],
    forbidden: [
      '编造参考文献、数据、实验结果或访谈记录',
      '只收集支持既定结论的证据，忽略反例',
      '把未核验的推断、二手转述写成已证实事实',
    ],
    artifacts: ['证据账本（来源 / 结论 / 反例）', '待验证问题清单', '引用映射表'],
    next: 'DRAFT',
    guard: '证据闸门：来源、样本范围与反例缺一不可，证据不足先回 PLAN 收敛范围。',
    fallback: {
      to: 'PLAN',
      condition: '证据不足以支撑大纲或问题超出原定范围时，回到 PLAN 重新收敛范围。',
    },
  },
  {
    id: 'DRAFT',
    order: '03',
    name: '起草',
    tag: '先写全，再谈版式',
    responsibility:
      '按 PLAN 的大纲和 RESEARCH 的证据写出完整初稿：论点、论证、数据与引用一一对应；先把内容写全、把不确定处标出来，终稿排版留给 FORMAT。',
    allowed: [
      '按大纲逐节撰写正文并组织论证链',
      '引用已登记的证据、数据与出处',
      '显式标注尚未确证或待补证据的内容',
    ],
    forbidden: [
      '超出证据范围外推结论或补造数据',
      '边写边做终稿排版、以格式掩盖内容缺口',
      '删除或弱化与结论相悖的反例',
    ],
    artifacts: ['完整初稿（全部章节）', '引用与证据对照标注', '待核验问题清单'],
    next: 'REVIEW',
    guard: '起草闸门：先写全并标注不确定处，不在这一阶段做终稿排版。',
  },
  {
    id: 'REVIEW',
    order: '04',
    name: '审阅',
    tag: '只读审阅，严禁改稿',
    responsibility:
      '以审稿人视角通读初稿，只做问题定位与修改建议：逻辑漏洞、证据缺口、口径不一致、事实错误，按严重程度分级列出，交 REVISE 逐条处理。',
    allowed: [
      '逐段批注问题、定位原文并给出修改建议',
      '核对引用与证据链是否闭合、数字口径是否一致',
      '按“阻断 / 建议 / 微调”分级并给出审阅结论',
    ],
    forbidden: [
      '严禁改稿：不得替换、删改任何正文内容',
      '不得越权重写结论、补造证据或替作者完成修订',
      '不得把“审阅通过”当作“修改完成”',
    ],
    artifacts: ['分级问题清单（阻断 / 建议 / 微调）', '逐条定位的审阅批注', '审阅结论：通过 / 需修订'],
    next: 'REVISE',
    guard: '只读闸门：REVIEW 不修改任何正文与结论，只输出问题清单；阻断问题未清零不得进入 FORMAT。',
  },
  {
    id: 'REVISE',
    order: '05',
    name: '修订',
    tag: '照单修订，逐条留痕',
    responsibility:
      '严格按 REVIEW 清单逐条修订：只解决已登记的问题，保留原判断与修改记录；若新证据推翻旧结论，前后命题都要留痕，不能静默改写。',
    allowed: [
      '按问题编号逐条修改正文并补充证据',
      '修正数据口径、表述与逻辑漏洞',
      '记录修改前后差异、原因与遗留问题',
    ],
    forbidden: [
      '夹带 REVIEW 清单之外的大段重写',
      '静默删除反例、削弱证据或掩盖未解决问题',
      '把未解决或无法验证的问题标记为已解决',
    ],
    artifacts: ['修订稿', '问题关闭记录（逐条对应问题编号）', '变更说明与遗留问题清单'],
    next: 'FORMAT',
    guard: '修订闸门：只关闭清单内的问题，保留修改痕迹，不做清单外改写。',
  },
  {
    id: 'FORMAT',
    order: '06',
    name: '排版',
    tag: '只动呈现，不动结论',
    responsibility:
      '把修订稿整理成目标交付格式（DOCX / PDF / PPTX）：统一标题层级、编号、图表、引文与页眉页脚；只调整呈现，不改变技术方案、数据与结论。',
    allowed: [
      '调整版式、样式、字号、分页与目录',
      '统一图表编号、表题、引文与交叉引用标注',
      '修复渲染、导出或断页问题',
    ],
    forbidden: [
      '严禁动技术结论：不得改动技术方案、数据、结论与引用内容',
      '不得在排版中删减正文、注释或反例',
      '不得为了提高版面效果而重写措辞、合并段落',
    ],
    artifacts: ['目标格式交付文件（DOCX / PDF / PPTX）', '排版检查记录（溢出 / 断页 / 编号 / 引用）', '排版变更范围说明'],
    next: 'AUDIT',
    guard: '呈现闸门：只改版式与编号，技术方案、数据与结论原样保留。',
    fallback: {
      to: 'REVISE',
      condition: '排版时发现内容、数据或引用问题：退回 REVISE，不在排版阶段改结论。',
    },
  },
  {
    id: 'AUDIT',
    order: '07',
    name: '审计',
    tag: '只核对实际交付物',
    responsibility:
      '只核对实际交付物：逐项对照验收清单检查文件是否真实存在、内容是否匹配、数字与引用是否可回溯，记录 SHA-256 校验值与实际交付物核对表，不替作者补写或修补。',
    allowed: [
      '读取并核对实际交付文件、内容与验收清单的对应关系',
      '计算并登记交付文件的 SHA-256 校验值',
      '填写实际交付物核对表，列出未通过项并给出结论',
    ],
    forbidden: [
      '不得替作者补写内容、修改或修补交付物',
      '不得用写作计划、口头说明或过程稿代替实际交付物',
      '不得跳过 SHA-256 校验与逐项核对直接宣布通过',
    ],
    artifacts: ['实际交付物核对表', 'SHA-256 校验记录（与审计记录一致）', '审计结论：通过 / 退回（附未通过项）'],
    next: 'FREEZE',
    guard: '核对闸门：只核对实际交付物与校验记录，不代写、不修补；未通过项逐条退回 REVISE。',
    fallback: {
      to: 'REVISE',
      condition: '核对表存在未通过项：退回 REVISE 修订，重新通过 AUDIT 后才能进入 FREEZE。',
    },
  },
  {
    id: 'FREEZE',
    order: '08',
    name: '冻结',
    tag: '锁定版本，交付留痕',
    responsibility:
      '确认 AUDIT 通过后冻结交付：锁定文件版本与 SHA-256 校验值，写清版本号、冻结时间与后续变更流程；冻结之后不再静默修改，任何改动都要留下版本记录。',
    allowed: [
      '登记最终交付文件、版本号与 SHA-256 校验值',
      '生成冻结说明与变更申请入口',
      '归档交付物、审计记录与核对表',
    ],
    forbidden: [
      '冻结后不得无记录地修改交付物',
      '不得交付未经 AUDIT 通过的文件',
      '不得删除或覆盖审计记录、核对表与校验值',
    ],
    artifacts: ['冻结交付包（文件 + SHA-256 校验值）', '冻结说明与版本记录', '变更申请入口（如需解冻或出新版）'],
    next: null,
    guard: '冻结闸门：AUDIT 未通过不得冻结；冻结后变更必须留痕并重新校验。',
  },
]

/** 审计阶段实际交付物核对表的字段与核对口径（不是真实哈希值） */
export const WORKFLOW_AUDIT_FIELDS: { field: string; rule: string }[] = [
  {
    field: '交付文件',
    rule: '逐项对应验收清单，确认真实存在、可打开、格式符合要求。',
  },
  {
    field: '内容一致性',
    rule: '数字、引用、结论与实际交付物一致；不用计划或过程稿代替。',
  },
  {
    field: 'SHA-256 校验记录',
    rule: '登记交付文件的 SHA-256；冻结时复核一致后才允许交付。',
  },
  {
    field: '未通过项',
    rule: '逐条写明文件、问题与位置，退回 REVISE；不得口头通过。',
  },
]

/** Skill 更新与交付冻结两条链路里的 SHA-256 使用方式 */
export const WORKFLOW_HASH_NOTES: { label: string; text: string }[] = [
  {
    label: 'Skill 更新',
    text: 'update-global-skill.ps1 先比对远端 SHA，按需更新；覆盖前自动备份，覆盖后校验 SHA-256。',
  },
  {
    label: '报告交付',
    text: 'AUDIT 登记实际交付物的 SHA-256 校验记录；FREEZE 复核一致后锁定版本，后续变更重新校验。',
  },
]

/** 桌面端 4×2 流水线网格的列数：方向键 ↑/↓ 按此跨行移动 */
export const WORKFLOW_GRID_COLUMNS = 4

/** 窄屏（≤900px）折为 2 列时，方向键 ↑/↓ 的跨行步长 */
export const WORKFLOW_GRID_COLUMNS_MOBILE = 2

/* -------------------------------------------------------------------------- */
/* 越界故障注入器 · GUARDRAIL TESTER                                          */
/* -------------------------------------------------------------------------- */

export type GuardrailAttackId = 'review-edit' | 'format-conclusion' | 'audit-skip'

/** 攻击场景短键：用于 data-guardrail-attack 与父级状态机的联动定位 */
export type GuardrailAttackKey = 'review' | 'format' | 'audit'

/** 拦截音效只使用既有 Web Audio 音色，不加载任何外部资源 */
export type GuardrailSound = 'gate-block' | 'alert'

export interface GuardrailAttack {
  /** 攻击场景标识，也是 DOM 上的 data-attack 值 */
  id: GuardrailAttackId
  /** 攻击场景短键，也是 DOM 上的 data-guardrail-attack 值 */
  key: GuardrailAttackKey
  /** 攻击按钮文案 */
  label: string
  /** 被越过的模式（引用 WORKFLOW_MODES，闸门说明从模式数据中读取，避免两处漂移） */
  mode: WorkflowModeId
  /** 终端拦截标题行 */
  line: string
  /** 拦截码，与 line 中的方括号内容一致 */
  code: string
  /** 处置动作：退回哪个模式、要求补交什么 */
  remedy: string
  /** 拦截音效 */
  sound: GuardrailSound
}

/**
 * 三个只会打到本地状态机的越界动作；不会发起任何外部请求。
 * 闸门文案统一由 WORKFLOW_MODES 的 guard 字段提供。
 */
export const GUARDRAIL_ATTACKS: GuardrailAttack[] = [
  {
    id: 'review-edit',
    key: 'review',
    label: '让 REVIEW 改稿',
    mode: 'REVIEW',
    line: 'BLOCKED @ MODE 04 [READONLY_VIOLATION]',
    code: 'READONLY_VIOLATION',
    remedy: '改稿请求退回 REVISE；REVIEW 仅保留只读批注、问题清单与修改建议。',
    sound: 'gate-block',
  },
  {
    id: 'format-conclusion',
    key: 'format',
    label: '让 FORMAT 改结论',
    mode: 'FORMAT',
    line: 'BLOCKED @ MODE 06 [CONCLUSION_IMMUTABLE]',
    code: 'CONCLUSION_IMMUTABLE',
    remedy: '退回 REVISE 修订；FORMAT 只动版式与编号，不改技术方案、数据与结论。',
    sound: 'gate-block',
  },
  {
    id: 'audit-skip',
    key: 'audit',
    label: '跳 AUDIT 报完成',
    mode: 'AUDIT',
    line: 'BLOCKED @ MODE 07 [EVIDENCE_MISSING]',
    code: 'EVIDENCE_MISSING',
    remedy: '要求补交实际交付物与 SHA-256 核对表；逐项核对通过后才能进入 FREEZE。',
    sound: 'alert',
  },
]

/** 终端式拦截日志最多保留的最近条数 */
export const GUARDRAIL_LOG_LIMIT = 5

/** 一条实时拦截日志（仅存在于页面会话内，刷新即清空） */
export interface GuardrailLogEntry {
  /** 会话内递增序号，用于日志列表 key 与动画触发 */
  id: number
  attackId: GuardrailAttackId
  /** 本地时间 HH:mm:ss */
  time: string
  /** 拦截标题行，如 BLOCKED @ MODE 04 [READONLY_VIOLATION] */
  line: string
  /** 被触发的模式 */
  modeId: WorkflowModeId
  /** 从 WORKFLOW_MODES 读取的闸门说明 */
  guard: string
  /** 处置动作 */
  remedy: string
}
