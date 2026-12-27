/**
 * 项目分层架构图数据 — Portfolio v7.0
 * 对齐 GitHub 四大主力仓库最新 ARCHITECTURE.md / README.md
 */

export type ArchNodeCategory =
  | 'core'
  | 'support'
  | 'advanced'
  | 'cache'
  | 'audit'
  | 'data'
  | 'security'
  | 'infra'

export interface ArchNode {
  label: string
  sublabel?: string
  category: ArchNodeCategory
}

export interface ArchLayer {
  id: string
  title: string
  subtitle?: string
  nodes: ArchNode[]
}

export interface ArchLegendItem {
  label: string
  category: ArchNodeCategory
}

export type ArchSideNoteVariant = 'highlight' | 'security' | 'decision'

export interface ArchSideNote {
  title: string
  items: string[]
  variant: ArchSideNoteVariant
}

export interface ArchDiagramData {
  slug: string
  title: string
  subtitle?: string
  layers: ArchLayer[]
  legend: ArchLegendItem[]
  /** 架构演示：按顺序点亮节点，node 必须与节点 label 精确匹配 */
  dataFlow: ArchFlow
  /** 故障注入视角：模拟一条典型故障路径并高亮对应节点 */
  faultInjection?: ArchFaultScenario
  sideNotes?: ArchSideNote[]
}

export interface ArchFlowStep {
  /** 与 `ArchNode.label` 精确一致的节点名 */
  node: string
  /** 该步骤的说明文案 */
  caption: string
}

export interface ArchFlow {
  /** 演示按钮文案，如 `▶ 演示抢单链路` */
  buttonLabel: string
  steps: ArchFlowStep[]
}

/** 故障注入路径中节点的角色 */
export type ArchFaultRole = 'origin' | 'guard' | 'blocked' | 'fallback' | 'bypass'

export interface ArchFaultStep {
  /** 与 `ArchNode.label` 精确一致的节点名 */
  node: string
  /** 该节点在故障路径中的角色 */
  role: ArchFaultRole
  /** 该节点在故障路径中的说明 */
  caption?: string
}

export interface ArchFaultScenario {
  /** 场景标识，如 `deepseek-timeout` */
  id: string
  /** 故障视角的短标题 */
  title: string
  /** 一句话场景说明 */
  description: string
  /** 故障路径；node 必须与节点 label 精确匹配 */
  steps: ArchFaultStep[]
  /** 拦截或降级结果的短标签 */
  verdict: string
  /** 结果说明 */
  result: string
}

export const architectureDiagrams: Record<string, ArchDiagramData> = {
  'adaptive-quiz-system': {
    slug: 'adaptive-quiz-system',
    title: '自适应刷题系统 — 模块化单体与离线审计架构',
    subtitle: 'Spring Boot 3.5 · Java 17 · Vue 3.5 · MySQL 8.0 · Python 3.13',
    dataFlow: {
      buttonLabel: '▶ 演示作答事务',
      steps: [
        {
          node: '三模式练习',
          caption: '学习者在 SMART / SPECIAL / WRONG 三模式中选择练习，发起取题请求。',
        },
        {
          node: 'auth',
          caption: 'auth 校验会话、CSRF 与角色守卫，确认请求来自当前学习者。',
        },
        {
          node: 'practice',
          caption: 'practice 在单个 InnoDB 事务内落库作答、更新进度并写入幂等记录。',
        },
        {
          node: 'recommendation',
          caption: 'recommendation 在 Java 进程内用 Cholesky 分解更新 7 维 LinUCB 矩阵。',
        },
        {
          node: 'linucb_model_states',
          caption: '模型矩阵 A / b 与版本号随事务一起提交，作答与模型状态不留中间态。',
        },
      ],
    },
    layers: [
      {
        id: 'frontend',
        title: '前端展示层',
        subtitle: 'Vue 3.5 + TypeScript 5.9 + Vite 7 · 同源 /api/v1 REST',
        nodes: [
          { label: '登录与会话', sublabel: 'Cookie + CSRF', category: 'security' },
          { label: '三模式练习', sublabel: 'SMART / SPECIAL / WRONG', category: 'core' },
          { label: '记录与错题本', sublabel: '章节统计查询', category: 'support' },
          { label: '管理员题库台', sublabel: '审校与修订发布', category: 'advanced' },
        ],
      },
      {
        id: 'backend',
        title: '模块化单体后端',
        subtitle: 'Spring Boot 3.5.16 · Java 17 · Apache Commons Math 3.6.1',
        nodes: [
          { label: 'auth', sublabel: 'BCrypt / CSRF / 角色守卫', category: 'security' },
          { label: 'recommendation', sublabel: '7 维 LinUCB + Cholesky', category: 'core' },
          { label: 'practice', sublabel: '单事务原子提交 & 幂等', category: 'core' },
          { label: 'question', sublabel: 'DRAFT→APPROVED 乐观锁', category: 'support' },
          { label: 'records', sublabel: '历史明细与错题聚合', category: 'support' },
          { label: 'shared', sublabel: '实例身份校验与公共约束', category: 'audit' },
        ],
      },
      {
        id: 'data',
        title: 'MySQL 8.0 数据契约层',
        subtitle: 'InnoDB 事务存储 · 8 张核心表',
        nodes: [
          { label: 'practice_sessions', sublabel: '生成列限制单活跃会话', category: 'data' },
          { label: 'session_items', sublabel: '冻结判分/上下文快照', category: 'audit' },
          { label: 'linucb_model_states', sublabel: 'A(7×7) / b(7) / version', category: 'cache' },
          { label: 'command_idempotency', sublabel: '幂等键 + 载荷摘要', category: 'security' },
          { label: 'questions / attempts', sublabel: 'revision + 有效作答流', category: 'data' },
        ],
      },
      {
        id: 'offline',
        title: '独立离线验证工具链',
        subtitle: '在线服务不调用 Python · 独立仿真与跨语言数值核验',
        nodes: [
          { label: '离线对比仿真', sublabel: '72 万次决策主实验', category: 'advanced' },
          { label: '敏感性与混合实验', sublabel: 'α / λ 单因素扫描', category: 'advanced' },
          { label: '跨语言数值探针', sublabel: 'Java/Python 交叉核验', category: 'audit' },
          { label: '种子校验器', sublabel: 'validate_seed.py', category: 'infra' },
        ],
      },
    ],
    legend: [
      { label: '核心算法与编排', category: 'core' },
      { label: '支撑模块', category: 'support' },
      { label: '安全与幂等', category: 'security' },
      { label: '数据契约', category: 'data' },
      { label: '模型状态', category: 'cache' },
      { label: '快照与审计', category: 'audit' },
      { label: '离线仿真', category: 'advanced' },
      { label: '工具链', category: 'infra' },
    ],
    sideNotes: [
      {
        title: '事务与数值边界',
        variant: 'highlight',
        items: [
          '作答落库 / 进度 / 矩阵更新 / 幂等记录同事务提交',
          'Cholesky 求解 + 有限值校验 + 同分确定性打破',
        ],
      },
      {
        title: '修订与权限隔离',
        variant: 'security',
        items: [
          '在途题项按发题快照判分，不受后续改题影响',
          '作答提交前绝不返回标准答案与解析',
        ],
      },
      {
        title: '仿真调优与复盘',
        variant: 'decision',
        items: [
          '定位默认参数下纯 LinUCB 章节覆盖收缩（约 7.1 pp）',
          '调高 α=2（约 8.9 pp）与混合反馈（+1.1 pp）验证改进',
        ],
      },
    ],
    faultInjection: {
      id: 'double-submit',
      title: '并发双提交 · 数据库唯一索引拦截',
      description: '同一学习者并发提交两次活跃会话，应用层校验来不及互斥，第二个事务在数据库层被拦下。',
      steps: [
        {
          node: '三模式练习',
          role: 'origin',
          caption: '同一学习者并发发起两次开始 / 取题请求。',
        },
        {
          node: 'practice',
          role: 'guard',
          caption: '单事务写入作答与进度，不依赖应用层“先查后写”防并发。',
        },
        {
          node: 'practice_sessions',
          role: 'blocked',
          caption: '生成列限制单活跃会话：第二个事务触发唯一键冲突。',
        },
      ],
      verdict: 'UNIQUE KEY · 并发双提交被拦下',
      result: '应用层防连点可能被并发绕过；存储生成列唯一索引把“单活跃会话”变成数据库硬约束，作答与模型更新仍在同一 InnoDB 事务内。',
    },
  },

  'interactive-quiz-system': {
    slug: 'interactive-quiz-system',
    title: '通用离线刷题系统 — 双端同核与安全沙箱架构',
    subtitle: 'Single Offline HTML Core · WinForms/WebView2 · Android WebView · node:sqlite',
    dataFlow: {
      buttonLabel: '▶ 演示安全导入',
      steps: [
        {
          node: '六格式解析引擎',
          caption: 'JSON / CSV / XLSX / DOCX / 单栏文本 PDF / 纯文本题库进入统一解析入口，全程不发起外网请求。',
        },
        {
          node: '安全沙箱边界',
          caption: '路径白名单与体积上限（单文件 ≤2 MB、总解压 ≤8 MB）拦截 ZIP Slip 与压缩炸弹，拒绝 XXE、宏与外链，解析改为线性以防正则回溯。',
        },
        {
          node: 'IndexedDB 存储',
          caption: '通过校验的题目分段写入 IndexedDB，核心状态与授权信息物理隔离，万题数据约 0.2 秒冷加载。',
        },
        {
          node: 'Windows 11 宿主',
          caption: 'WinForms + WebView2 薄宿主只提供本地文件通道与系统密钥校验，默认阻断外网并关闭高危桥接。',
        },
      ],
    },
    layers: [
      {
        id: 'core',
        title: '单一离线 HTML 核心',
        subtitle: 'src/core/ · Windows / Android 双端复用同一离线核心',
        nodes: [
          { label: '刷题与 SM-2 调度', sublabel: '防时钟回拨保护', category: 'core' },
          { label: '六格式解析引擎', sublabel: 'JSON/CSV/XLSX/DOCX/PDF/文本', category: 'core' },
          { label: '安全沙箱边界', sublabel: '严格 CSP · 零危险 DOM 注入', category: 'security' },
          { label: 'IndexedDB 存储', sublabel: '分段持久化 · 支撑万题规模', category: 'data' },
          { label: '本地签名验签', sublabel: '状态与授权双库隔离', category: 'security' },
        ],
      },
      {
        id: 'hosts',
        title: '双端原生薄宿主',
        subtitle: '最小平台文件通道 · 严格网络阻断',
        nodes: [
          { label: 'Windows 11 宿主', sublabel: 'WinForms + WebView2', category: 'support' },
          { label: '系统密钥保护', sublabel: '不可导出设备密钥校验', category: 'security' },
          { label: 'Android 12+ 宿主', sublabel: '零权限清单 · 阻断外网加载', category: 'support' },
          { label: '分块备份导出', sublabel: 'SAF 大文件流式导出', category: 'security' },
        ],
      },
      {
        id: 'seller',
        title: '离线授权校验工具',
        subtitle: 'src/seller-tools/ · 零第三方 npm 依赖 (node:sqlite)',
        nodes: [
          { label: 'SQLite 事务台账', sublabel: '幂等防重发', category: 'audit' },
          { label: '加密密钥环', sublabel: '避免明文私钥落盘', category: 'security' },
          { label: '单调时钟校验', sublabel: '防止跨单时间回拨', category: 'cache' },
          { label: '自动化单元测试', sublabel: '核心规则回归验证', category: 'infra' },
        ],
      },
    ],
    legend: [
      { label: '核心引擎', category: 'core' },
      { label: '平台薄宿主', category: 'support' },
      { label: '安全防线', category: 'security' },
      { label: '本地存储', category: 'data' },
      { label: '时钟与状态', category: 'cache' },
      { label: '事务与审计', category: 'audit' },
      { label: '校验工具', category: 'infra' },
    ],
    sideNotes: [
      {
        title: '解析器纵深防御',
        variant: 'security',
        items: [
          'ZIP Slip 白名单 + 压缩炸弹截断（单条 ≤2MB / 总 ≤8MB）',
          'XXE 与宏拦截 + 线性防正则回溯 + 零外链请求',
        ],
      },
      {
        title: '故障恢复与万题指标',
        variant: 'highlight',
        items: [
          '桌面端故障恢复用例与离线校验测试全部通过',
          '万题压测冷加载约 0.2s · 全文搜索约 15ms',
        ],
      },
      {
        title: '形态演进与规划',
        variant: 'decision',
        items: [
          '保留单文件 HTML 形态（5,909 题双击即用）',
          '后续计划补齐 Android 真机与大备份跨端回归',
        ],
      },
    ],
    faultInjection: {
      id: 'zip-slip',
      title: 'ZIP Slip · 沙箱边界拦下',
      description: '导入包内构造 ../ 路径穿越，安全沙箱在解压与入库前用路径白名单与体积闸门拦下。',
      steps: [
        {
          node: '六格式解析引擎',
          role: 'origin',
          caption: '读取不可信导入包，配置与体积在进入解析前先校验。',
        },
        {
          node: '安全沙箱边界',
          role: 'blocked',
          caption: '路径白名单拒绝 ../ 穿越；单条 ≤2 MB、总解压 ≤8 MB 拦截压缩炸弹。',
        },
        {
          node: 'IndexedDB 存储',
          role: 'bypass',
          caption: '恶意载荷在入库前被拦下，不写入本地题库。',
        },
      ],
      verdict: 'SANDBOX BLOCKED · 路径校验拒绝',
      result: 'ZIP Slip 白名单与体积上限之外，解析器另做 XXE / 宏拦截与线性防正则回溯，全程零外链请求。',
    },
  },

  'jiangnan-travel': {
    slug: 'jiangnan-travel',
    title: '江南出行智慧服务平台 — 三端全栈与班线 Agent 架构',
    subtitle: 'Spring Boot · Spring Security · MyBatis-Plus · MySQL 8 · Redis · Vue 3 · DeepSeek',
    dataFlow: {
      buttonLabel: '▶ 演示抢单链路',
      steps: [
        {
          node: '乘客端',
          caption: '乘客选择网约车或城际班线，带着当前角色会话发起下单 / 预订请求。',
        },
        {
          node: '多角色会话隔离',
          caption: '网关按 X-Jiangnan-Role 与 HttpOnly Cookie 识别角色，并校验请求来源与订单归属。',
        },
        {
          node: '网约车调度',
          caption: '调度事务先锁订单再锁司机，SKIP LOCKED 跳过已被占用的行，避免循环等待。',
        },
        {
          node: 'MySQL 8.0',
          caption: '订单、司机状态与班线余票在同一事务内原子提交，余票不足即回滚。',
        },
        {
          node: 'WebSocket 通道',
          caption: '推送延迟到事务提交后，并按订阅校验订单归属，只通知对应角色。',
        },
      ],
    },
    layers: [
      {
        id: 'client',
        title: '三端共用 Vue 应用',
        subtitle: 'Vue 3 + Pinia + Element Plus + Vite · 按角色隔离 HttpOnly 会话',
        nodes: [
          { label: '乘客端', sublabel: '叫车 / 班线规划 / 预订', category: 'core' },
          { label: '司机端', sublabel: '接单大厅 / 行程 / 汇总', category: 'core' },
          { label: '管理后台', sublabel: '看板 / 订单监控 / 班次余票', category: 'support' },
          { label: 'WebSocket 通道', sublabel: '订单归属校验实时推送', category: 'advanced' },
        ],
      },
      {
        id: 'security',
        title: '网关与鉴权层',
        subtitle: 'HttpOnly Cookie (X-Jiangnan-Role) · Bearer · Redis 限流',
        nodes: [
          { label: '多角色会话隔离', sublabel: '退出仅撤销当前角色', category: 'security' },
          { label: '请求来源与归属校验', sublabel: 'REST + WS 统一校验', category: 'security' },
          { label: 'Redis 限流与撤销', sublabel: '验证码 / 会话黑名单', category: 'cache' },
        ],
      },
      {
        id: 'services',
        title: '核心业务与 Agent 层',
        subtitle: 'Spring Boot · 事务级并发控制 + 工具调用降级',
        nodes: [
          { label: '网约车调度', sublabel: '先锁订单再锁司机 (SKIP LOCKED)', category: 'core' },
          { label: '分段里程计价', sublabel: '起步 / 中程 / 远程三段计费', category: 'support' },
          { label: '城际班线预订', sublabel: '事务锁班次 · 幂等防重', category: 'core' },
          { label: 'BusAgent 班线推荐', sublabel: '最多 3 轮 CHECK/COMPARE', category: 'advanced' },
          { label: '本地确定性降级', sublabel: '3s 超时无重试 → FALLBACK', category: 'audit' },
        ],
      },
      {
        id: 'storage',
        title: '数据与基础设施',
        subtitle: 'MySQL 8 · Redis · Nginx · Docker Compose',
        nodes: [
          { label: 'MySQL 8.0', sublabel: '订单 / 司机 / 班次 / 预订', category: 'data' },
          { label: 'Redis', sublabel: '限流 / 验证码 / 撤销', category: 'cache' },
          { label: 'DeepSeek API', sublabel: '仅传临时序号与结构化数据', category: 'advanced' },
          { label: 'Docker / Nginx', sublabel: '容器编排与 /api /ws 转发', category: 'infra' },
        ],
      },
    ],
    legend: [
      { label: '核心业务', category: 'core' },
      { label: '支撑服务', category: 'support' },
      { label: '鉴权安全', category: 'security' },
      { label: 'Agent / 实时', category: 'advanced' },
      { label: '降级与审计', category: 'audit' },
      { label: '关系存储', category: 'data' },
      { label: '缓存限流', category: 'cache' },
      { label: '基础设施', category: 'infra' },
    ],
    sideNotes: [
      {
        title: '并发调度与锁序',
        variant: 'highlight',
        items: [
          '事务内先锁订单再锁司机，配合 SKIP LOCKED 避免争抢阻塞',
          '班线推荐不占座，预订接口重新锁班次核验真实库存',
        ],
      },
      {
        title: 'Agent 隐私与降级',
        variant: 'security',
        items: [
          '模型仅见临时序号与票价/耗时/余票，隔离用户资料与聊天记录',
          '客户端关闭重试 + 3s 超时 → 自动切 LOCAL / FALLBACK 计算',
        ],
      },
    ],
    faultInjection: {
      id: 'deepseek-timeout',
      title: '3s 超时 · 本地规则接管',
      description: 'BusAgent 调用 DeepSeek 超过 3s，客户端不重试，链路自动切换到本地确定性规则。',
      steps: [
        {
          node: 'BusAgent 班线推荐',
          role: 'origin',
          caption: '工具调用 DeepSeek，客户端 3s 超时且关闭重试。',
        },
        {
          node: 'DeepSeek API',
          role: 'blocked',
          caption: '超时 / 不可用，不阻塞主链路，也不放大重试流量。',
        },
        {
          node: '本地确定性降级',
          role: 'fallback',
          caption: '切 LOCAL / FALLBACK，用本地比较给出可解释结果。',
        },
      ],
      verdict: 'FALLBACK · 本地规则接管',
      result: '模型只提供候选排序，不承载库存写入；超时后自动回退本地计算，班线推荐不占座，预订接口重新锁班次核验真实库存。',
    },
  },

  'love-letter': {
    slug: 'love-letter',
    title: '两地 Love 微信小程序 — Serverless 分层架构',
    subtitle: 'Taro 4.2 · React 18 · TypeScript strict · Zustand · CloudBase · DeepSeek',
    dataFlow: {
      buttonLabel: '▶ 演示 AI 防护',
      steps: [
        {
          node: '页面层',
          caption: '书信润色、诗歌生成等入口只收集必要字段，不在页面里直接拼装云函数调用。',
        },
        {
          node: 'Service 单点收敛',
          caption: 'Page → Zustand Store → Service → CloudBase，所有请求经 Service 层统一发出。',
        },
        {
          node: '共享模块',
          caption: 'common/rateLimit.js 执行滑动窗口限流，common/deepseek.js 提供字段白名单与三层 Prompt 分隔。',
        },
        {
          node: 'AI 云函数 × 9',
          caption: '9 个 AI 云函数在入口补上 msgSecCheck 审核，由服务端推导 OpenID，密钥只读云端环境变量。',
        },
        {
          node: 'DeepSeek / 和风天气',
          caption: '只有通过护栏的请求才会调用 DeepSeek / 和风天气，密钥不进入小程序包。',
        },
      ],
    },
    layers: [
      {
        id: 'client',
        title: '微信小程序客户端',
        subtitle: '20 个页面（5 Tab + 15 子页）· 函数组件 + Hooks',
        nodes: [
          { label: '页面层', sublabel: '首页 / 信箱 / 打卡 / 关怀 / 游客', category: 'core' },
          { label: 'Zustand Store × 4', sublabel: 'user / partner / unread / tab', category: 'support' },
          { label: 'Service 单点收敛', sublabel: 'api.ts / db.ts / cloud.ts', category: 'audit' },
        ],
      },
      {
        id: 'cloud',
        title: '微信云函数层',
        subtitle: '26 个 Node.js 云函数（17 业务 + 9 AI）',
        nodes: [
          { label: '业务云函数 × 17', sublabel: '服务端 OpenID 推导鉴权', category: 'core' },
          { label: 'AI 云函数 × 9', sublabel: '书信润色 / 诗歌 / 备忘 / 关怀', category: 'advanced' },
          { label: '共享模块', sublabel: 'deepseek.js / rateLimit.js', category: 'security' },
        ],
      },
      {
        id: 'data',
        title: 'CloudBase 与外部服务',
        subtitle: '22 集合 · 云存储 · 第三方 API 中转',
        nodes: [
          { label: '云数据库 × 22', sublabel: '安全规则约束直查 + 软删除', category: 'data' },
          { label: '云存储', sublabel: '照片与头像资源', category: 'data' },
          { label: 'DeepSeek / 和风天气', sublabel: 'API Key 仅驻留云端环境变量', category: 'infra' },
        ],
      },
    ],
    legend: [
      { label: '核心业务', category: 'core' },
      { label: '状态管理', category: 'support' },
      { label: '单点收敛', category: 'audit' },
      { label: 'AI 能力', category: 'advanced' },
      { label: '安全防护', category: 'security' },
      { label: '云存储数据', category: 'data' },
      { label: '外部服务', category: 'infra' },
    ],
    sideNotes: [
      {
        title: '安全与合规设计',
        variant: 'security',
        items: [
          '全量云函数服务端推导 OpenID，绝不信任前端传入 userId',
          '字段白名单 + msgSecCheck 审核 + 三层 Prompt 注入防护',
        ],
      },
      {
        title: '工程质量与配置边界',
        variant: 'decision',
        items: [
          'TS strict 0 error / ESLint / Vitest / Terser 生产优化',
          '公开仓库为脱敏配置模板，不含真实 AppID 或云环境密钥',
        ],
      },
    ],
    faultInjection: {
      id: 'unauthorized-openid',
      title: '未授权调用 · OpenID 阻断',
      description: '伪造 userId 或绕过页面直接调用云函数，服务端从调用上下文推导 OpenID 并在入口阻断。',
      steps: [
        {
          node: '页面层',
          role: 'origin',
          caption: '前端伪造 userId，或绕过页面直接发起云函数调用。',
        },
        {
          node: 'AI 云函数 × 9',
          role: 'blocked',
          caption: '入口由服务端推导 OpenID，不信任前端传入 userId；身份不匹配即拒绝。',
        },
        {
          node: 'DeepSeek / 和风天气',
          role: 'bypass',
          caption: '未授权请求不会到达外部 API，密钥仅驻留云端环境变量。',
        },
      ],
      verdict: 'OPENID GUARD · 未授权请求阻断',
      result: '全量云函数服务端推导 OpenID；AI 入口另设字段白名单、msgSecCheck 审核与三层 Prompt 分隔，公开仓库为脱敏配置模板。',
    },
  },
}
