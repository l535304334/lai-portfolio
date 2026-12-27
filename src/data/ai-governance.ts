/**
 * 业务项目 AI 治理矩阵
 *
 * 两栏对照：江南出行 · BusAgent（班线推荐 Agent） vs 两地 Love · 9 个 DeepSeek AI 云函数。
 * 四行治理维度：调用边界 / 隐私脱敏 / 超时降级 / 鉴权审核。
 * 文案中的反引号片段在组件内渲染为 <code>；所有事实均来自对应项目仓库与文档，
 * 公开仓库未披露的参数明确标注为边界，不做补写。
 */

export type GovernanceColumnId = 'jiangnan' | 'love'

export interface GovernanceColumn {
  id: GovernanceColumnId
  /** 项目简称，如「江南出行」 */
  brand: string
  /** 方案名称，如「BusAgent · 班线推荐 Agent」 */
  title: string
  /** 一行技术栈说明 */
  stack: string
  /** 详情页路由 */
  route: string
}

export interface GovernanceRow {
  id: 'boundary' | 'privacy' | 'fallback' | 'auth'
  /** 治理维度 */
  label: string
  /** 该维度要回答的问题 */
  question: string
  cells: Record<GovernanceColumnId, string>
}

export const GOVERNANCE_COLUMNS: GovernanceColumn[] = [
  {
    id: 'jiangnan',
    brand: '江南出行',
    title: 'BusAgent · 班线推荐 Agent',
    stack: 'Spring Boot · Java 17 · DeepSeek · Redis',
    route: '/projects/jiangnan-travel',
  },
  {
    id: 'love',
    brand: '两地 Love',
    title: '9 个 DeepSeek AI 云函数',
    stack: 'Taro 4 · 微信云开发 · common/deepseek.js',
    route: '/projects/love-letter',
  },
]

export const GOVERNANCE_ROWS: GovernanceRow[] = [
  {
    id: 'boundary',
    label: '调用边界',
    question: '模型被允许参与哪一段业务？',
    cells: {
      jiangnan:
        '模型只参与班线比价推荐：`BusAgent` 最多 3 轮 `CHECK / COMPARE` 工具循环；推荐不占座，预订仍走独立事务锁班次核验余票。',
      love:
        '9 个 AI 云函数（书信润色、诗歌生成、备忘提取、关怀建议等）统一经 `common/deepseek.js` 与 `common/rateLimit.js` 调用；密钥只存云端环境变量，业务云函数不各自直连模型。',
    },
  },
  {
    id: 'privacy',
    label: '隐私脱敏',
    question: '进入模型的输入被裁到多小？',
    cells: {
      jiangnan:
        '入模只含临时序号、票价、耗时与已查余票（`idx / price / duration / seats`），不外发用户资料、真实线路名与聊天记录。',
      love:
        '字段白名单先校验再入模；用户身份由服务端从微信上下文推导 `OpenID`，不信任前端传入的用户 ID；入模内容限于当前功能所需字段。',
    },
  },
  {
    id: 'fallback',
    label: '超时降级',
    question: '外部模型失败时，主流程退到哪里？',
    cells: {
      jiangnan:
        '关闭自动重试，单次调用 3s 超时；未配置密钥或服务异常时自动切回本地确定性比较，响应显式区分 `MODEL` / `LOCAL` / `FALLBACK`。',
      love:
        'AI 能力独立为 9 个云函数，与 17 个业务云函数拆开部署，AI 调用异常不扩散到书信、留言等业务函数；公开仓库未披露统一超时/重试参数，这里如实标为边界，不虚构降级指标。',
    },
  },
  {
    id: 'auth',
    label: '鉴权审核',
    question: '谁可以调用，内容由谁把关？',
    cells: {
      jiangnan:
        '角色隔离的 HttpOnly 会话 + `X-Jiangnan-Role` 请求头，退出只撤销当前角色；Redis 承担验证码、接口限流与会话黑名单，WebSocket 订阅校验订单归属。',
      love:
        '云函数统一从微信上下文推导 `OpenID` 鉴权；入口执行滑动窗口限流、字段白名单、微信 `msgSecCheck` 内容安全审核与三层 Prompt 分隔。',
    },
  },
]

/** 两个项目共同遵守的三条底线 */
export const GOVERNANCE_PRINCIPLES: string[] = [
  '能确定性计算的排序、扣减与校验不交给模型，模型只做比较、归纳与表达',
  '入模输入最小化：临时编号 + 当前功能必需字段，密钥与用户身份留在服务端',
  '外部调用必须有超时或失败边界；没有验证过的部分如实标为边界，不用形容词代替',
]
