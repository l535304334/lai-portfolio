export type Visual = 'adaptive' | 'ops' | 'offline' | 'workflow'
export type Project = {
  slug: string
  number: string
  title: string
  english: string
  category: string
  visual: Visual
  strap: string
  repo: string
  revision: string
  branch: string
  stack: string[]
  problem: string
  approach: { title: string; text: string }[]
  evidence: { value: string; label: string; note: string }[]
  result: string
  boundary: string
  links: { label: string; path: string; note: string }[]
}
export const owner = 'l535304334'
export const githubProfile = 'https://github.com/' + owner
export const siteName = '赖睿轩 · 工程作品集'
export const siteOrigin = 'https://lai-portfolio-xi.vercel.app'

export const projects: Project[] = [
  {
    slug: 'adaptive-quiz-system', number: '01', title: '自适应刷题系统', english: 'Adaptive Quiz System', category: '软件工程 · 验证与测试', visual: 'adaptive',
    strap: '把在线推荐、答题状态与数据一致性放进一条可验证的链路。',
    repo: 'adaptive-quiz-system', revision: 'eac930f4760977cde4aea3b742772d2a8158ed70', branch: 'main',
    stack: ['Java 17', 'Spring Boot', 'Vue 3', 'MySQL 8', 'Python'],
    problem: '自适应推荐不只要选题，还需要确保一次作答与一次状态更新一致：网络重试、会话恢复和题目修订不应改变已经发出的题目的判分依据。',
    approach: [
      {title: '推荐与数值验证', text: '按学习者和 8 个章节建立 7 维 LinUCB 上下文模型，以 Cholesky 分解求解，采用确定性的同分决策，提供 Java 与 Python 复算记录。'},
      {title: '状态与事务边界', text: '发题时冻结题目修订、特征与判分快照；有效作答、进度、模型矩阵和幂等结果在同一事务中更新。'},
      {title: '实验与基线对照', text: '预注册配置固定种子、虚拟学习者与测量方式，比较 LinUCB、Random、Weakest-first 和 SM-2-inspired，而不是只展示单个模型的分数。'},
    ],
    evidence: [
      {value: '7 × 8', label: '上下文维度 × 章节臂', note: '公开 README 的模型结构'},
      {value: '188', label: '后端离线单元测试', note: '公开版测试入口与覆盖说明'},
      {value: '72 万', label: '主实验虚拟决策次数', note: '30 种子 × 60 虚拟学习者 × 4 组 × 100 步'},
    ],
    result: '公开的均衡独立测验仿真中，LinUCB 提升 7.099 个百分点，低于 Random 的 10.106、Weakest-first 的 10.718 和 SM-2-inspired 的 10.725。该差距反映即时奖励与全章覆盖目标并不等价；不是把推荐算法包装成已证实的学习优势。',
    boundary: '这是一份公开课程工程与虚拟学习者仿真证据。离线单测不依赖数据库，完整联跑需 MySQL；没有真实用户学习增益或生产上线的证明。',
    links: [
      {label: '项目说明与实验表', path: 'README.md', note: '公开版本的系统结构、测试与已知限制'},
      {label: '冻结实验配置', path: 'experiments/config/main.frozen.json', note: '对照可复查的主实验条件'},
      {label: '后端构建入口', path: 'backend/pom.xml', note: 'Java/Spring 工程依赖和测试入口'},
    ],
  },
  {
    slug: 'service-ticket-analytics', number: '02', title: '服务工单运营分析平台', english: 'Service Ticket Analytics', category: '数字化运营 · 数据口径', visual: 'ops',
    strap: '从可重放的事件导入，到可追溯的运营看板。',
    repo: 'service-ticket-analytics', revision: 'fa68461e26e9c5dae4869757f8d7b1469a1719e1', branch: 'main',
    stack: ['Metabase', 'MySQL', 'Python', 'PowerShell'],
    problem: '工单事件会迟到、重复和重开。周报若覆盖旧快照或混用分母，难以复算、解释差异，也难以确认积压是否守恒。',
    approach: [
      {title: '事件校验与幂等导入', text: '输入 CSV 必须带明确时区偏移，统一归一化为 UTC；不同来源按 source + ticket_id 隔离，异常行整批原子拒绝。'},
      {title: '不可变快照', text: '每次有效导入生成一个新版本，原子切换发布指针。迟到事件可重新计算历史周，回滚不复活被排除的批次。'},
      {title: '指标与交付', text: '首响达标率用总分子除以总分母，零样本明确提示；以 Metabase 管理周报和跟进清单，提供备份、恢复和最小权限说明。'},
    ],
    evidence: [
      {value: '10,507', label: '合成工单', note: '公开 big 合成数据集'},
      {value: '29,826', label: '合成事件', note: '8 个完整周 + 1 个部分周'},
      {value: '28 ms', label: '完整周汇总中位耗时', note: '公开历史 Windows 单连接实测，重写前约 1.86 s'},
    ],
    result: '公开资料保留首响达标率与积压口径、EXPLAIN ANALYZE 采样和可复算公式：期初 + 新增 − 解决 + 重开 = 期末。性能数字来自 big 合成数据、开发机单连接实测，适用于该测量条件。',
    boundary: '没有将合成工单数据说成生产业务，也不保证在其他硬件或部署下达到同样时延。只展示当前已公开版本，不展示未发布的看板改版。',
    links: [
      {label: '项目说明与看板入口', path: 'README.md', note: '部署、公开看板预览及可复现流程'},
      {label: '指标口径与数据字典', path: 'docs/metrics.md', note: '核对指标定义和守恒公式'},
      {label: '性能采样记录', path: 'evidence/M10/perf.md', note: '合成数据测量范围与查询计划'},
    ],
  },
  {
    slug: 'interactive-quiz-system', number: '03', title: '通用离线刷题系统', english: 'Interactive Quiz System', category: '产品工程 · 离线交付', visual: 'offline',
    strap: '无需搭服务，一份 HTML 就能建立练习与复习流程。',
    repo: 'interactive-quiz-system', revision: '7255e4604b8b620bd957296eb019910627e4e348', branch: 'main',
    stack: ['HTML', 'JavaScript', 'localStorage', 'JSON', 'Node.js'],
    problem: '私人学习题库需要在断网时使用，刷新、导入和恢复后也应保留正确的数据状态；同时公开演示不宜携带来源不明的真题。',
    approach: [
      {title: '单文件交付', text: '原生 HTML、JavaScript 与 CSS 构成离线单文件。默认演示用原创合成题，浏览器内直接打开。'},
      {title: '练习闭环', text: '支持单选练习、错题与收藏筛选、自定义题量模拟考试、间隔复习以及本地学习报告。'},
      {title: '本地数据可靠性', text: '版本化 JSON 完整导出恢复、自动快照和数据基础回归入口，帮助核对本地存储与错误回滚。'},
    ],
    evidence: [
      {value: '1', label: '公开单文件', note: '无需构建即可打开'},
      {value: '16', label: '原创合成单选题', note: '公开演示版本'},
      {value: '4', label: '演示分类', note: '不包含来源不明的历史题库'},
    ],
    result: '当前公开提交提供可直接审阅的单文件演示和数据基础回归脚本。学习记录留在本机，演示题由原创合成样本构成；若需要扩展题库，可自行导入有权使用的 JSON。',
    boundary: '此处只介绍公开单文件原型与原创演示；不展示或承诺私有商业 Windows/Android 构建、授权、实际销售或生产测试。',
    links: [
      {label: '公开项目说明', path: 'README.md', note: '单文件功能与本地运行方式'},
      {label: '原创演示 HTML', path: '[题库]交互式刷题页面.html', note: '可从准确公开提交下载并离线打开'},
      {label: '数据基础回归', path: 'tests/legacy/data-foundation.test.cjs', note: '检查可重放的本地数据行为'},
    ],
  },
  {
    slug: 'academic-report-workflow-skill', number: '04', title: '学术报告工作流 Skill', english: 'Academic Report Workflow', category: 'AI 应用 · 工程治理', visual: 'workflow',
    strap: '让 AI 文档工作由模式、证据和验收条件约束，而非无限生成。',
    repo: 'academic-report-workflow-skill', revision: 'bc0d9331b7321c8c45775436d4934c173149546d', branch: 'main',
    stack: ['Agent Skill', 'Python', 'PowerShell', 'Markdown'],
    problem: '报告工作有研究、写作、格式、审查和归档等不同任务。如果把所有步骤混在一次生成中，容易越过作者授权、伪造依据或者把计划误写成成果。',
    approach: [
      {title: '模式明确', text: '定义八类工作模式及其操作范围，用户指定单一模式时不自行跑完所有阶段。'},
      {title: '证据与人工责任', text: '科研证据注明核验级别；审查只给意见，排版不得改变结论，未检查项不得登记为通过。作者的独立责任与正式提交由本人承担。'},
      {title: '安装与校验', text: '用包结构、规则、示例覆盖和敏感残留检查，以及故障注入、PowerShell 语法与独立合成目录安装回归，支持维护可复查。'},
    ],
    evidence: [
      {value: '8', label: '工作模式', note: 'PLAN 至 FREEZE'},
      {value: '2', label: '公开验证入口', note: 'validate_package.py 与 run_tests.py'},
      {value: 'v1.0', label: '公开版本说明', note: '准确代码快照另列提交 SHA'},
    ],
    result: '公开 Skill 将 PLAN、RESEARCH、DRAFT、REVIEW、REVISE、FORMAT、AUDIT、FREEZE 的权限边界结构化，提供可读规则与自动化校验入口。它适合作为报告工作流程规范，不是自动代写或独立学术成果。',
    boundary: '离线规则/脚本验证不能代替真实 Antigravity 环境交互、模型事实性人工审查或学术独立完成要求；不承诺任何检测率或自动生成质量。',
    links: [
      {label: '八种模式与安装说明', path: 'README.md', note: '可核对实际公开模式边界'},
      {label: '技能包验证器', path: 'scripts/validate_package.py', note: '规则、结构、UTF-8 与残留检查'},
      {label: '自动化测试入口', path: 'scripts/run_tests.py', note: '包含故障注入与脚本语法检查'},
    ],
  },
]
export const modes = [
  {name:'PLAN',title:'规划',boundary:'先读正式要求与原始模板，不撰写正文。'},
  {name:'RESEARCH',title:'研究',boundary:'核对来源与证据层级，不预设结论再寻找文献。'},
  {name:'DRAFT',title:'写作与反馈',boundary:'不伪造数据，不将计划写成已实现；作者须独立完成的任务不代写可提交正文。'},
  {name:'REVIEW',title:'独立审查',boundary:'只读审查并给出意见，不擅自修改文件。'},
  {name:'REVISE',title:'定向修订',boundary:'根据确认的意见修订，不无限扩展或重写已通过内容。'},
  {name:'FORMAT',title:'格式整理',boundary:'修正排版，不改变技术方案、研究方法或论证结论。'},
  {name:'AUDIT',title:'最终验收',boundary:'查验实际交付物，未执行的检查不得标记通过。'},
  {name:'FREEZE',title:'冻结归档',boundary:'保留历史版本，达到已确认条件后停止修改。'},
]
export const strategies = [
  {name:'LinUCB',value:7.099,primary:true},
  {name:'Random',value:10.106,primary:false},
  {name:'Weakest-first',value:10.718,primary:false},
  {name:'SM-2-inspired',value:10.725,primary:false},
]
export const roleAreas = [
  {title:'软件测试与技术实施', description:'把状态、事务、异常、数据恢复和可复现测试放在一起考虑。', projects:['adaptive-quiz-system','interactive-quiz-system']},
  {title:'AI 应用与产品助理', description:'为工作流明确任务模式、证据质量、人工责任与交付边界。', projects:['academic-report-workflow-skill','adaptive-quiz-system']},
  {title:'综合管理与数字化运营', description:'关注指标口径、数据输入质量、异常解释和可追溯的决策支持。', projects:['service-ticket-analytics']},
]
export function getProject(slug: string) { return projects.find(item => item.slug === slug) }
export function repositoryUrl(project: Project) { return githubProfile + '/' + project.repo }
export function evidenceUrl(project: Project, file = 'README.md') {
  return repositoryUrl(project) + '/blob/' + project.revision + '/' + file.split('/').map(encodeURIComponent).join('/')
}
export function repositorySnapshotUrl(project: Project) { return repositoryUrl(project) + '/tree/' + project.revision }
export const retiredSlugs = new Set(['jiangnan-travel','love-letter','two-place-love','bus-reservation-qa'])
