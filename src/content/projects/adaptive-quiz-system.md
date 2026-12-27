---
slug: adaptive-quiz-system
title: 自适应刷题系统
subtitle: 把 7 维 LinUCB 塞进 InnoDB 单事务消除状态撕裂，再用 72 万次离线仿真揪出覆盖收缩。
challengeBadges:
  - 单事务内原子更新
  - 并发状态由数据库兜底
  - 72 万次仿真抓出覆盖收缩
caseCode: CASE 02
demoKey: linucb
constraints:
  - label: 硬约束
    text: 作答记录、进度统计、模型矩阵与幂等记录必须原子一致
  - label: 解法机制
    text: 7 维 LinUCB 放 Java 进程内，同一 InnoDB 事务提交；生成列唯一索引兜底并发
  - label: 实测边界
    text: 基于脱敏种子与离线仿真；完整联跑依赖 MySQL 8，真实用户数据尚未接入
date: 2026.11 – 2026.12
order: 2
category: backend
featured: true
metrics:
  - label: 事务一致性
    value: Java 进程内单事务提交
  - label: 仿真调优
    value: 72 万次决策（7.1% → 8.9%）
  - label: 质量覆盖
    value: 240+ 项离线单测通过
github: https://github.com/l535304334/adaptive-quiz-system
cover: adaptive-learning-curve
coverCaption: 主实验学习曲线（默认参数下 LinUCB 与 Random / Weakest-first / SM-2-inspired 均衡测验正确率对比）
architecture: adaptive-quiz-system
tags:
  - Java 17
  - Spring Boot 3.5
  - MySQL 8
  - Vue 3
  - Python
gallery:
  - src: adaptive-coverage-difficulty
    caption: 各策略在 8 个章节上的选择比例与实际练习难度分布
  - src: adaptive-sensitivity
    caption: 探索系数 α 与正则化系数 λ 的单因素敏感性调优结果
codeBlueprints:
  - title: 生成列唯一索引兜底并发
    language: sql
    filename: V2__one_active_session.sql（脱敏节选）
    caption: 唯一索引只约束活跃记录，历史会话与已完成题项不受影响。
    code: |
      -- 单学习者最多 1 个活跃会话：仅 ACTIVE 行生成非空 owner_key
      ALTER TABLE practice_sessions
        ADD COLUMN active_owner VARCHAR(64)
          GENERATED ALWAYS AS (
            CASE WHEN status = 'ACTIVE' THEN user_id ELSE NULL END
          ) STORED,
        ADD UNIQUE KEY uk_one_active_session (active_owner);

      -- 单会话最多 1 个待答题项
      ALTER TABLE session_items
        ADD COLUMN pending_owner VARCHAR(64)
          GENERATED ALWAYS AS (
            CASE WHEN state = 'PENDING' THEN session_id ELSE NULL END
          ) STORED,
        ADD UNIQUE KEY uk_one_pending_item (pending_owner);
  - title: 单事务提交作答与矩阵更新
    language: java
    filename: PracticeTransactionService.java（脱敏节选）
    caption: 幂等、作答、进度与 LinUCB 矩阵更新走同一次提交。
    code: |
      @Transactional
      public SubmitResult submit(SubmitCommand cmd) {
          // 幂等键先落库：重复提交直接返回已有结果
          if (!idempotency.tryInsert(cmd.commandId(), cmd.digest())) {
              return SubmitResult.duplicate(cmd.commandId());
          }

          Attempt attempt = attempts.insert(cmd);                 // 作答记录
          progress.increment(cmd.userId(), cmd.chapterId());      // 进度统计

          // 7 维 LinUCB：Cholesky 求解 7×7 协方差矩阵
          linucb.updateInProcess(cmd.userId(), attempt.featureVector());

          // 任一写入失败，整个 InnoDB 事务回滚，不存在“作答成功但矩阵未更新”
          return SubmitResult.accepted(attempt.id());
      }
interviewQas:
  - question: 把推荐算法放 Java 进程内，以后 QPS 上去了怎么办？
    answer: >-
      当前模型只有 7 维，7×7 矩阵的 Cholesky 求解很轻；更重要的是，作答记录、进度、模型矩阵和幂等记录必须同一次提交，拆成 Python HTTP 服务就会出现“作答落库成功但矩阵更新失败”的撕裂。进程内方案先消除跨服务事务问题。QPS 上涨后的扩展要保住同一事务语义：可以把模型状态与写入封装成同库内的独立服务、按用户分片，但不要轻易拆成“先写库、再异步改模型”。
    boundary: >-
      没有做压测；若模型维度增长或需要多实例共享内存态，需要重新评估进程内方案的扩展性。
  - question: 为什么用存储生成列唯一索引而不是纯 Redis 防连点？
    answer: >-
      防连点是状态不变量，不只是请求频率：单学习者最多 1 个活跃会话、单会话最多 1 个待答题项，必须由数据库在并发穿透应用校验时仍然成立。存储生成列 + 唯一索引让 InnoDB 直接拒绝第二条活跃记录，并与业务数据同一事务提交；Redis 只能降低概率，TTL 过期与数据库回滚之间仍有窗口。
    boundary: >-
      该约束依赖 MySQL 8 的存储生成列；公开材料没有给出 Redis 与唯一索引的对比压测，也没有把 Redis 作为第一道防线的实测数据。
  - question: 既然默认 LinUCB 输给随机抽题，这个实验还有什么价值？
    answer: >-
      这个实验的价值正是暴露默认参数的问题：无遗忘建模、各章等权评测时，纯 LinUCB 过度倾向即时收益高的章节，薄弱章覆盖不足，所以默认参数只有 7.1pp，低于 Random（10.1）和 Weakest-first（10.7）。保留原始基线后，α=2 或 λ=0.1 能把提升拉回约 8.9pp，专项 + 错题混合反馈再提升约 1.1pp——结论依赖参数与覆盖机制，不是“换算法就灵”。
    boundary: >-
      72 万次是离线仿真、脱敏演示种子，不是线上真实用户实验；遗忘曲线尚未建模，完整联跑仍需 MySQL 8 环境。
---

面向数据结构 8 个章节（DS01–DS08）的在线自适应练习系统，后端使用 Java 17 + Spring Boot 3.5 + MySQL 8，前端采用 Vue 3 + TypeScript。这个项目里有三个反直觉的工程决定：推荐模型没有拆成独立的 Python 服务，而是塞进 Java 进程内，与作答记录、进度统计、模型矩阵、幂等记录在同一个 InnoDB 事务里提交；并发状态不靠前端防连点，而是用生成列唯一索引交给数据库兜底；72 万次离线仿真里，默认参数下的纯 LinUCB 提升仅 7.1 个百分点，低于随机抽题（10.1）和弱项优先（10.7），最后靠敏感性实验把提升拉回 8.9 个百分点。下面按三个难点展开。

## 难点一：单事务内如何跑完 7 维 LinUCB 更新

- **问题**：若将 LinUCB 模型更新拆成独立的 Python HTTP 服务，容易出现“作答落库成功但模型矩阵更新失败”的数据撕裂问题。
- **方案**：利用特征维度较小（7×7 协方差矩阵）的特点，在 Java 进程内使用 Apache Commons Math 的 Cholesky 分解直接求解推荐与参数更新，使作答记录、进度统计、模型矩阵和幂等记录放进同一个 InnoDB 事务中原子提交；另用 Python 脚本离线交叉核验浮点计算精度，并在选臂阶段加入确定性同分打破规则。
- **结果**：消除了跨服务事务一致性隐患，在线服务无需额外维护 Python 运行时依赖。

## 难点二：并发作答如何不靠前端兜底状态

- **问题**：用户连续点击提交可能导致同一会话出现多道进行中题目；管理员编辑题干或答案后，也可能影响正在作答的旧题判分。
- **方案**：利用 MySQL 8 存储生成列配合唯一索引，在数据库层强制限制“单学习者最多 1 个活跃会话”和“单会话最多 1 个待答题项”；题目表使用乐观锁版本号维护修订，发题时冻结展示快照与判分快照，提交前绝不向前端下发答案和解析。
- **结果**：即使并发请求穿透应用层校验，仍能由 InnoDB 保证状态合法与在途判分稳定。

## 难点三：72 万次仿真如何抓出覆盖收缩

- **问题**：在 72 万次离线仿真决策中，默认参数下纯 LinUCB 仅带来 7.1 个百分点的均衡正确率提升，低于随机抽题（10.1）和弱项优先（10.7）。
- **方案**：排查章节选择分布后定位到原因：在无遗忘建模且各章等权评测的场景下，默认参数过度倾向即时收益更高的章节，导致薄弱章覆盖不足。保留原始基线记录后，开展探索系数 α、正则化系数 λ 的单因素敏感性实验，并对比混合练习策略。
- **结果**：调高探索系数（α=2）或降低正则化（λ=0.1）后，提升幅度回升至约 **8.9 个百分点**；引入专项与错题混合反馈后，较纯智能模式再提升约 **1.1 个百分点**。

| 策略（默认主实验） | 均衡测验平均提升（pp） |
|---|---:|
| LinUCB（α=1, β=0.3, λ=1） | 7.1 |
| Random | 10.1 |
| Weakest-first | 10.7 |
| SM-2-inspired | 10.7 |

## 边界与下一步

仓库已通过 240+ 项离线与跨语言数值核验测试，目前基于脱敏演示种子与离线仿真完成验证，完整联跑需要 MySQL 8 环境。下一步计划接入遗忘曲线建模并补充真实用户练习对比数据。
