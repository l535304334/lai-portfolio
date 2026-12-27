---
slug: adaptive-quiz-system
title: 自适应刷题系统（LinUCB）
subtitle: Java 17 原生实现上下文多臂老虎机在线推荐，配套单事务幂等、修订快照隔离与 Python 720,000 次决策离线仿真。
category: 后端 · 算法工程
highlight: 跨语言数值误差 ≤ 1e-10 · 246 项自动化测试 · 主动暴露并缓解覆盖收缩问题
date: 2026-12
order: 1
featured: true
bentoSpan: wide
status: 已开源归档 · 2026-12
role: 独立全栈设计、后端核心算法与离线实验实现
architecture: adaptive-quiz-system
cover: adaptive-learning-curve
github: https://github.com/l535304334/adaptive-quiz-system
tags:
  - Java 17
  - Spring Boot 3.5
  - MySQL 8.0
  - LinUCB
  - Vue 3.5
  - TypeScript
  - Python
metrics:
  - value: "246"
    label: 自动化测试（188 后端 + 19 前端 + 39 Python）
  - value: "720k"
    label: 预注册离线仿真决策（30 种子×60 人×100 步）
  - value: "≤1e-10"
    label: Java / Python 跨语言复算绝对误差
  - value: "8 表"
    label: MySQL 8 生成列 + CHECK 强约束契约
abstract:
  - label: 问题
    text: 传统题库按固定顺序或随机抽题，难以兼顾学习者当前薄弱章节与难度匹配；同时在线改题与并发提交容易造成判分漂移与状态撕裂。
  - label: 方案
    text: 在 Spring Boot 3.5 后端原生实现 7 维上下文 LinUCB（Apache Commons Math Cholesky 正定求解），并用 MySQL 8 生成列唯一约束、发题快照冻结与单事务幂等提交守住数据一致性。
  - label: 结果
    text: 246 项跨端自动化测试通过，Java/Python 跨语言数值误差 ≤ 1e-10；离线仿真诚实暴露纯 LinUCB 覆盖收缩（7.099 pp），并验证增大探索系数（α=2 → 8.867 pp）与混合反馈（+1.067 pp）的缓解效果。
gallery:
  - src: adaptive-coverage-difficulty
    caption: 章节覆盖与难度分布（30 种子 × 60 虚拟学习者 × 100 步）
  - src: adaptive-sensitivity
    caption: 超参数单因素敏感性分析（探索系数 α 与正则化系数 λ）
decisions:
  - title: 在线推荐内核选型：Java 原生实现 vs 独立 Python 推荐微服务
    context: 系统需要同时满足在线低延迟、数据库事务一致性以及离线实验复算。
    options:
      - name: Java 17 原生实现 + 独立 Python 离线工具链
        description: 在线服务用 Apache Commons Math 做 7×7 Cholesky 求解并参与 DB 单事务；Python 仅用于离线仿真与跨语言数值核验。
        pros:
          - 零跨进程 RPC 开销，推荐更新与作答落库同事务原子提交
          - 部署拓扑极简，无模型服务故障域
          - 通过探针与行级回放确保 Java 与 Python 误差 ≤ 1e-10
        cons:
          - 需手工维护有限值校验与微负方差钳制逻辑
        chosen: true
      - name: Spring Boot 调用 Python FastAPI 推荐服务
        description: 在线发题和更新矩阵时通过 HTTP 调用 Python 服务。
        pros:
          - 可直接复用 numpy 生态
        cons:
          - 引入分布式事务难题（DB 落库与模型更新难以原子化）
          - 增加额外故障面与运维成本
    reasoning: 特征仅 7 维、每章矩阵仅 7×7，Java 原生 Cholesky 求解性能充裕，单事务强一致的价值远高于引入跨语言 RPC。
  - title: 会话并发约束：应用层互斥 vs MySQL 8 存储生成列唯一约束
    context: 需保证同一学习者最多一个 ACTIVE 会话、同一会话最多一个 ISSUED 待答题项。
    options:
      - name: 存储生成列 + 唯一索引 + CHECK 约束
        description: 在 practice_sessions 和 session_items 中利用存储生成列配合 UNIQUE 索引，从存储引擎层兜底不变式。
        pros:
          - 多请求并发穿透应用层时仍由 InnoDB 强制拒绝越界状态
          - 无需额外分布式锁组件
        cons:
          - 强绑定 MySQL 8.0 特性
        chosen: true
      - name: 仅依赖 Service 层先查后写
        description: 每次发题或建会话前执行 SELECT 判断。
        pros:
          - SQL 写法直观
        cons:
          - 存在典型竞态窗口，高并发下可能出现双活跃会话
    reasoning: 把关键业务不变式下沉到数据库约束层，是成本最低且最可靠的防线。
retrospective:
  done:
    - 在线推荐、修订快照隔离、单事务幂等提交全部闭环并经 246 项测试覆盖
    - 独立运行 720,000 次决策的预注册冻结仿真，用数据而非主观直觉评估策略
    - 完成 Java 与 Python 逐行跨语言复算探针，将数值误差锁在 1e-10 以内
  improve:
    - 当前离线虚拟学习者环境未建模遗忘曲线，未来可引入记忆衰减进一步对比 SM-2 与 LinUCB
    - 增加更多真实用户灰度样本验证在线代理奖励与长期测验提升的相关性
  learned:
    - “即时奖励最优”不等于“全局覆盖最优”——在等权测验下纯 LinUCB 容易收敛到高胜率章节，诚实分析负结果并做敏感性消融比粉饰指标更有工程价值
    - 在线业务服务与离线实验工具链解耦，既保护稳定性又保持可复现审计能力
boundaries:
  - 离线单元测试无需数据库；完整端到端联跑与集成测试依赖 MySQL 8.0.17+。
  - experiments 下 2 项分析绘图测试依赖 matplotlib。
  - 仓库未附带真实题库与用户学习数据，仅含脱敏演示种子 demo-v1.json。
  - 仓库暂未声明开源许可证（默认保留所有权利）。
---

## 为什么做这个项目

很多刷题系统宣称“智能推荐”，但点开代码往往只是随机抽题或简单错题权重。我想做一个**在算法、事务一致性、安全隔离和实验评估四条线上都经得起追问**的全栈工程：不只让页面能刷题，而是把在线决策为什么这么算、改题时在途题项怎么不漂移、模型结果到底好不好全部量化证伪。

## 核心工程设计

### 1. 7 维上下文 LinUCB 在线内核（Java 17 原生）

按 `学习者 × 章节（DS01–DS08 共 8 臂）` 独立维护线性模型矩阵 `A_k ∈ R^(7×7)` 与奖励向量 `b_k ∈ R^7`。每次智能发题时构造落在 `[0, 1]` 的 7 维特征向量（偏置、全局与章内近期表现、平滑正确率 `q_before`、频次、间隔天数），通过 **Apache Commons Math `CholeskyDecomposition`** 求解：

- **数值边界防护**：所有浮点中间量均做 `finite` 检查；微负方差误差在 `[-1e-12, 0)` 内钳制为零，越界直接抛异常回滚事务。
- **确定性同分打破**：候选臂在 `1e-9` 容差内按“历史智能曝光升序 → 章码字典序”稳定选择，消除浮点差异导致的不可复现。
- **错答同样更新协方差**：答错时更新 `A_k ← A_k + x x^T`、`b_k` 不变，持续压缩该上下文方向的不确定性。

### 2. 单事务原子提交与修订快照隔离

- **原子边界**：有效作答提交在单一 InnoDB 事务内完成作答落库、进度推进、模型矩阵更新（含乐观锁 `version`）与 `command_idempotency` 幂等记录；同键重放返回原结果，异载荷冲突直接拒绝。
- **修订快照隔离**：管理员修改题目会递增 `revision`，但在途的 `ISSUED` 题项始终保存并依据发题时冻结的 `public_snapshot` / `grading_snapshot` 判分，刷新页面无损恢复当前题项且杜绝标准答案提前泄露。
- **状态机硬约束**：会话四态（`ACTIVE` / `COMPLETED` / `FINISHED` / `EXHAUSTED`）与题项四态（`ISSUED` / `ANSWERED` / `SKIPPED` / `CANCELLED`）由 MySQL 8 存储生成列唯一索引联合守卫。

### 3. 客观的离线仿真实验（C1-G）

在预注册冻结配置 `experiments/config/main.frozen.json` 下执行 **30 个随机种子 × 60 名虚拟学习者 × 100 步**（主实验四组共 **720,000 次决策**），主指标为 8 章 × 3 难度均衡测验相对初始值的期望正确率提升（pp，10,000 次同种子重采样 95% 区间）：

| 主实验策略 | 平均提升（pp） | 样本 SD | 95% 区间 | 与 LinUCB 差值（pp） |
|---|---:|---:|---:|---:|
| **LinUCB** (α=1, β=0.3, λ=1) | **7.099** | 0.233 | [7.017, 7.178] | — |
| Random | 10.106 | 0.123 | [10.064, 10.150] | -3.007 [-3.083, -2.939] |
| Weakest-first | 10.718 | 0.096 | [10.684, 10.752] | -3.619 [-3.706, -3.532] |
| SM-2-inspired | 10.725 | 0.102 | [10.689, 10.760] | -3.626 [-3.712, -3.545] |

实验没有停留在“跑出好看的图”：在无遗忘且等权评测假设下，纯 LinUCB 因优化即时挑战奖励而偏向掌握度更高的章节，造成覆盖收缩。随后通过单因素敏感性实验验证：将探索系数调至 `α = 2` 提升至 **8.867 pp**，将正则化调至 `λ = 0.1` 提升至 **8.829 pp**，引入专项/错题混合反馈相对纯 SMART 提升 **+1.067 pp**。

## 跨语言验证与安全

- `experiments/fixtures/check_c1d.py` 与 `C1DProbe.java` 交叉验证 Python 与 Java 的矩阵分解与评分输出，满足 `abs ≤ 1e-10` 且 `rel ≤ 1e-9`。
- `check_g4_rows.py` 直接读取在线请求与数据库模型行快照，独立复算全部 7 维特征、奖励值与未选臂零变化不变式。
- 安全层采用 Spring Security 会话 + BCrypt + `HttpOnly` / `SameSite=Lax` Cookie + 写接口 CSRF 校验 + 按 `user_id` 严格数据隔离。
