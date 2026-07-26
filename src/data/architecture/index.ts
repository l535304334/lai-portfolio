/**
 * 项目架构图数据 — System as Artifact
 *
 * 从 src/assets/projects/*.svg 提取的层级结构、节点、图例、侧边注释。
 * 由 ArchitectureDiagram.vue 消费，渲染为 HTML/CSS 组件（替代固定宽度 SVG，
 * 彻底解决横向滚动条溢出 + Light/Dark 双模式适配两大痛点）。
 *
 * 数据键 = 项目 frontmatter.architecture 字段（与项目 slug 一致）：
 *   - jiangnan-travel
 *   - love-letter
 *   - exam-system
 *
 * category 统一映射到组件内 CSS 变量 --cat-*，Light/Dark 自适配：
 *   core     核心业务   Amber
 *   support  支撑服务   Slate
 *   advanced 高级特性   Violet
 *   cache    缓存/锁    Red
 *   audit    审计追踪   Teal
 *   data     数据存储   Blue
 *   security 安全防护   Amber-strong
 *   infra    基础设施   Slate-gray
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
  /** 节点主标签（中文，简短） */
  label: string
  /** 技术副标签（英文/代码/数值，可选） */
  sublabel?: string
  /** 分类，决定左边框颜色（对应图例） */
  category: ArchNodeCategory
}

export interface ArchLayer {
  /** 层级唯一标识（用于 Vue :key） */
  id: string
  /** 层级标题（中文） */
  title: string
  /** 层级副标题（技术栈/行数等，可选） */
  subtitle?: string
  /** 该层节点列表 */
  nodes: ArchNode[]
}

export interface ArchLegendItem {
  /** 图例标签 */
  label: string
  /** 图例色点对应的分类 */
  category: ArchNodeCategory
}

export type ArchSideNoteVariant = 'highlight' | 'security' | 'decision'

export interface ArchSideNote {
  /** 注释标题 */
  title: string
  /** 注释条目（每条一行） */
  items: string[]
  /** 视觉变体，决定左侧 accent 线颜色 */
  variant: ArchSideNoteVariant
}

export interface ArchDiagramData {
  /** 项目 slug（与 frontmatter.architecture 对应） */
  slug: string
  /** 架构图主标题 */
  title: string
  /** 副标题（可选） */
  subtitle?: string
  /** 层级列表（从上到下表示数据流方向） */
  layers: ArchLayer[]
  /** 图例 */
  legend: ArchLegendItem[]
  /** 侧边注释（主架构图下方水平排列，可选） */
  sideNotes?: ArchSideNote[]
}

export const architectureDiagrams: Record<string, ArchDiagramData> = {
  /* ============================================================
   * 江南出行智慧服务平台 — 5 层架构
   * Client → Gateway → Business & Dispatch → Data → Infrastructure
   * ============================================================ */
  'jiangnan-travel': {
    slug: 'jiangnan-travel',
    title: '江南出行智慧服务平台 — 系统架构',
    subtitle: 'Spring Boot 3.2.6 · Vue 3 · 微服务化网约车平台',
    layers: [
      {
        id: 'client',
        title: '客户端层',
        subtitle: 'Client Layer · HTTP/REST + WebSocket',
        nodes: [
          { label: '乘客端', sublabel: 'Vue 3', category: 'core' },
          { label: '司机端', sublabel: 'Vue 3', category: 'core' },
          { label: '管理后台', sublabel: 'Vue 3', category: 'core' },
          { label: 'WebSocket 实时通信', category: 'support' },
        ],
      },
      {
        id: 'gateway',
        title: '网关层',
        subtitle: 'Gateway · 统一过滤与防护',
        nodes: [
          { label: 'JWT 认证过滤器', category: 'security' },
          { label: '速率限制', sublabel: 'Redis 滑动窗口', category: 'support' },
          { label: 'CORS / CSRF 防护', category: 'security' },
          { label: 'TokenBlacklistService', category: 'security' },
        ],
      },
      {
        id: 'business',
        title: '业务 & 调度层',
        subtitle: 'Business & Dispatch · Spring Boot 3.2.6',
        nodes: [
          { label: '订单服务', sublabel: 'OrderService', category: 'core' },
          { label: '调度引擎 ★', sublabel: 'ConcurrentDispatch', category: 'core' },
          { label: '评分引擎 ★', sublabel: 'ScoringEngine', category: 'core' },
          { label: '支付服务', sublabel: 'PaymentService', category: 'support' },
          { label: '计费引擎', sublabel: '四段阶梯计价', category: 'support' },
          { label: '用户服务', sublabel: 'UserService', category: 'support' },
          { label: '状态机', sublabel: 'OrderStatus 枚举', category: 'advanced' },
          { label: 'AI 客服', sublabel: 'DeepSeek SSE 流式', category: 'advanced' },
          { label: '风控系统', sublabel: '3 条检测规则', category: 'advanced' },
          { label: '事件溯源', sublabel: 'OrderEvent 多事件类型', category: 'advanced' },
          { label: '三层可观测性', sublabel: 'Metrics · Health · Anomaly', category: 'advanced' },
        ],
      },
      {
        id: 'data',
        title: '数据层',
        subtitle: 'Data Layer · 持久化与缓存',
        nodes: [
          { label: 'MySQL 8.0', sublabel: '27 张表 · MyBatis-Plus', category: 'data' },
          { label: 'Redis + Redisson', sublabel: '分布式锁 · 缓存 · 黑名单', category: 'cache' },
          { label: 'MyBatis-Plus 3.5.7', sublabel: 'LambdaQuery · 分页 · 自动填充', category: 'data' },
          { label: '事件溯源表', sublabel: 't_order_event · t_payment_trace', category: 'audit' },
        ],
      },
      {
        id: 'infra',
        title: '基础设施层',
        subtitle: 'Infrastructure · 部署与工程化',
        nodes: [
          { label: 'Docker Compose', category: 'infra' },
          { label: 'Nginx 反向代理', category: 'infra' },
          { label: 'GitHub Actions CI', category: 'infra' },
          { label: 'Knife4j API 文档', category: 'infra' },
          { label: 'JUnit + Vitest', category: 'infra' },
        ],
      },
    ],
    legend: [
      { label: '核心业务', category: 'core' },
      { label: '支撑服务', category: 'support' },
      { label: '安全防护', category: 'security' },
      { label: '高级特性', category: 'advanced' },
      { label: '数据存储', category: 'data' },
      { label: '缓存 / 锁', category: 'cache' },
      { label: '审计追踪', category: 'audit' },
      { label: '基础设施', category: 'infra' },
    ],
    sideNotes: [
      {
        title: '核心调度亮点',
        variant: 'highlight',
        items: [
          'ConcurrentDispatch 并发调度引擎',
          'ScoringEngine 多维评分',
          '三层可观测性 S/A/B/C/D 健康度',
        ],
      },
      {
        title: '安全架构',
        variant: 'security',
        items: [
          'JWT + TokenBlacklist 双层认证',
          'Redis 滑动窗口限流',
          'CORS / CSRF 双重防护',
        ],
      },
      {
        title: 'AI 集成',
        variant: 'decision',
        items: [
          'DeepSeek SSE 流式客服',
          '右侧挂载外部 AI API',
        ],
      },
    ],
  },

  /* ============================================================
   * 两地书 Love — 4 层架构
   * Client → Cloud Functions → CloudBase Data → External API
   * ============================================================ */
  'love-letter': {
    slug: 'love-letter',
    title: '两地书 Love — 系统架构',
    subtitle: 'Taro 4 + React 18 + 微信云开发 CloudBase',
    layers: [
      {
        id: 'client',
        title: '微信小程序客户端',
        subtitle: 'Taro 4 · React 18 · TS strict · Zustand',
        nodes: [
          { label: '首页 Dashboard', category: 'core' },
          { label: '信箱（4 合 1）', category: 'core' },
          { label: '我们（打卡·纪念日）', category: 'core' },
          { label: '关怀（经期·科普）', category: 'core' },
          { label: '游客模式', category: 'support' },
          { label: '设置', category: 'support' },
        ],
      },
      {
        id: 'cloud-functions',
        title: '微信云函数',
        subtitle: '26 个 Node.js · CloudBase · Taro.cloud.callFunction',
        nodes: [
          { label: '认证层', sublabel: 'login · getUserProfile · joinPair', category: 'security' },
          { label: '业务层', sublabel: 'getMailbox ★ · sendLetter · saveMood', category: 'core' },
          { label: 'AI 层（8 个）', sublabel: '书信润色 · 诗歌生成 · 语感检查', category: 'advanced' },
          { label: '工具层', sublabel: 'getWeather · scheduledTasks', category: 'support' },
        ],
      },
      {
        id: 'data',
        title: '微信云开发 CloudBase',
        subtitle: 'Data · 数据库 + 存储 + 定时任务',
        nodes: [
          { label: '云数据库', sublabel: '22 个集合 · 安全分层', category: 'data' },
          { label: '云存储', sublabel: '照片 · 头像', category: 'data' },
          { label: '定时任务', sublabel: '每 5 分钟', category: 'advanced' },
          { label: '数据安全规则', sublabel: 'console 配置', category: 'security' },
        ],
      },
      {
        id: 'external',
        title: '外部 API',
        subtitle: 'External · 第三方服务集成',
        nodes: [
          { label: 'DeepSeek Chat API', category: 'advanced' },
          { label: '和风天气 API', category: 'support' },
          { label: '微信订阅推送', category: 'support' },
          { label: '微信登录', category: 'security' },
        ],
      },
    ],
    legend: [
      { label: '核心业务', category: 'core' },
      { label: 'AI / 高级', category: 'advanced' },
      { label: '工具 / 支撑', category: 'support' },
      { label: '安全 / 认证', category: 'security' },
      { label: '数据存储', category: 'data' },
    ],
    sideNotes: [
      {
        title: '共享模块',
        variant: 'highlight',
        items: [
          'common/deepseek.js — AI 调用封装',
          'common/rateLimit.js — 滑动窗口 10 次/分/用户',
        ],
      },
      {
        title: '安全防护',
        variant: 'security',
        items: [
          'OPENID 服务端推导',
          '字段白名单 · 创建者校验',
          'msgSecCheck 内容安全',
          'Prompt 注入防护',
        ],
      },
      {
        title: '关键设计模式',
        variant: 'decision',
        items: [
          'per-user 软删除（deletedBy[]）',
          '已读追踪（readBy[]）',
          'pendingConfirm 确认机制',
          '幂等通知 · TTL 索引',
        ],
      },
    ],
  },

  /* ============================================================
   * 医学考试刷题系统 V9 — 4 层架构
   * UI → Logic → State → Data
   * ============================================================ */
  'exam-system': {
    slug: 'exam-system',
    title: '医学考试刷题系统 V9 — 系统架构',
    subtitle: '单文件 HTML · Vanilla JS · 零外部请求',
    layers: [
      {
        id: 'ui',
        title: '用户界面层',
        subtitle: '单文件 HTML · 14,563 行',
        nodes: [
          { label: '主导航栏', category: 'core' },
          { label: '题目卡片', category: 'core' },
          { label: '模态框', category: 'core' },
          { label: '键盘快捷键', category: 'support' },
          { label: '深色模式切换', category: 'advanced' },
          { label: 'CSS 设计令牌', sublabel: '65+ 变量', category: 'infra' },
        ],
      },
      {
        id: 'logic',
        title: '应用逻辑层',
        subtitle: 'Vanilla JavaScript · ~2,600 行',
        nodes: [
          { label: '刷题引擎', sublabel: 'renderQuestion · 模式复合', category: 'core' },
          { label: 'SM-2 间隔复习 ★', sublabel: 'EF 因子 · 间隔调度', category: 'core' },
          { label: '模拟考试', sublabel: '分页 · 倒计时 · 自动交卷', category: 'support' },
          { label: '全局搜索', sublabel: '异步索引 · mark 高亮', category: 'support' },
          { label: '数据可视化', sublabel: '4 个 Chart.js 图表', category: 'advanced' },
          { label: '快照备份 / 恢复', sublabel: '10 份', category: 'advanced' },
          { label: '自定义题目管理', category: 'advanced' },
          { label: 'JSON 导入 / 导出', category: 'advanced' },
          { label: '每日目标 + 学习计时', category: 'advanced' },
          { label: '科目动态管理', category: 'advanced' },
        ],
      },
      {
        id: 'state',
        title: '状态管理 + 持久化层',
        subtitle: '内存状态 · localStorage 持久化',
        nodes: [
          { label: 'wrongSet / doneSet', sublabel: '错题 · 已做集合', category: 'data' },
          { label: 'srsMap / wrongCountMap', sublabel: 'SM-2 · 错题次数', category: 'data' },
          { label: 'dailyHistory', sublabel: '90 天每日统计', category: 'data' },
          { label: '配额管理 ★', sublabel: '压缩 · 淘汰 · 监控', category: 'cache' },
          { label: 'snap_*', sublabel: '10 份快照', category: 'audit' },
        ],
      },
      {
        id: 'data',
        title: '数据层',
        subtitle: 'Data · 内联资源 · 零外部请求',
        nodes: [
          { label: 'ALL_QUESTIONS', sublabel: '5,944 题 · 5,950 行', category: 'data' },
          { label: 'CSS 设计令牌', sublabel: ':root 65+ 自定义属性', category: 'infra' },
          { label: 'Chart.js v4.4.4', sublabel: '内联 205KB', category: 'infra' },
        ],
      },
    ],
    legend: [
      { label: '核心引擎', category: 'core' },
      { label: '功能模块', category: 'support' },
      { label: '高级特性', category: 'advanced' },
      { label: '数据存储', category: 'data' },
      { label: '配额 / 限制', category: 'cache' },
      { label: '审计快照', category: 'audit' },
      { label: '基础设施', category: 'infra' },
    ],
    sideNotes: [
      {
        title: '核心算法',
        variant: 'highlight',
        items: [
          'SM-2 间隔复习：二元评分简化 + 错题系统集成',
          '配额管理三层防御：快照压缩 → 自动淘汰 → 主动预警',
        ],
      },
      {
        title: '技术决策',
        variant: 'decision',
        items: [
          '单文件架构：双击即用（YAGNI）',
          '线性搜索：6K 题 indexOf ~1-3ms',
          '深色模式：20 个 CSS 变量覆盖（vs V8 的 43 个选择器）',
        ],
      },
    ],
  },
}
