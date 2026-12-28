---
slug: adaptive-quiz-system
title: 自适应刷题系统
subtitle: 单事务提交 7 维 LinUCB，72 万次仿真纠偏。
challengeBadges:
  - 单事务内原子更新
  - 并发状态由数据库兜底
  - 72 万次仿真抓出覆盖收缩
caseCode: CASE 02
demoKey: linucb
constraints:
  - label: 硬约束
    text: 作答、进度、矩阵与幂等记录原子一致
  - label: 解法机制
    text: 单事务提交 + 生成列唯一索引兜底
  - label: 实测边界
    text: 离线仿真与脱敏种子，未接真实用户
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
    highlightLines: [7, 15]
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
    highlightLines: [4, 12]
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
    tldr: 7×7 求解很轻，先消灭跨服务撕裂。
    answer: >-
      当前模型只有 7 维，7×7 矩阵的 Cholesky 求解很轻；更重要的是，作答记录、进度、模型矩阵和幂等记录必须同一次提交，拆成 Python HTTP 服务就会出现“作答落库成功但矩阵更新失败”的撕裂。进程内方案先消除跨服务事务问题。QPS 上涨后的扩展要保住同一事务语义：可以把模型状态与写入封装成同库内的独立服务、按用户分片，但不要轻易拆成“先写库、再异步改模型”。
    boundary: >-
      没有做压测；若模型维度增长或需要多实例共享内存态，需要重新评估进程内方案的扩展性。
  - question: 为什么用存储生成列唯一索引而不是纯 Redis 防连点？
    tldr: 并发靠 InnoDB 唯一索引兜底。
    answer: >-
      防连点是状态不变量，不只是请求频率：单学习者最多 1 个活跃会话、单会话最多 1 个待答题项，必须由数据库在并发穿透应用校验时仍然成立。存储生成列 + 唯一索引让 InnoDB 直接拒绝第二条活跃记录，并与业务数据同一事务提交；Redis 只能降低概率，TTL 过期与数据库回滚之间仍有窗口。
    boundary: >-
      该约束依赖 MySQL 8 的存储生成列；公开材料没有给出 Redis 与唯一索引的对比压测，也没有把 Redis 作为第一道防线的实测数据。
  - question: 既然默认 LinUCB 输给随机抽题，这个实验还有什么价值？
    tldr: 抓出覆盖收缩本身就是实验核心价值。
    answer: >-
      这个实验的价值正是暴露默认参数的问题：无遗忘建模、各章等权评测时，纯 LinUCB 过度倾向即时收益高的章节，薄弱章覆盖不足，所以默认参数只有 7.1pp，低于 Random（10.1）和 Weakest-first（10.7）。保留原始基线后，α=2 或 λ=0.1 能把提升拉回约 8.9pp，专项 + 错题混合反馈再提升约 1.1pp——结论依赖参数与覆盖机制，不是“换算法就灵”。
    boundary: >-
      72 万次是离线仿真、脱敏演示种子，不是线上真实用户实验；遗忘曲线尚未建模，完整联跑仍需 MySQL 8 环境。
---

## 难点一：单事务内如何跑完 7 维 LinUCB 更新

- **问题**：**拆 Python 服务会撕裂**：作答落库成功但矩阵更新失败，跨服务无法同一事务提交。
- **方案**：**进程内 Cholesky 求解**：作答、进度、矩阵与幂等同事务提交。
- **结果**：**消除跨服务撕裂**：无需维护 Python 运行时，浮点由 Python 离线交叉核验。

## 难点二：并发作答如何不靠前端兜底状态

- **问题**：**连点会造多题在途**：并发请求可穿透应用校验；管理员改题还可能影响旧题判分。
- **方案**：**生成列 + 唯一索引**：兜底并发——限 1 个活跃会话、1 个待答题项；发题冻结快照，题表乐观锁。
- **结果**：**并发穿透校验仍合法**：InnoDB 拒绝第二条活跃记录，在途判分保持稳定。

## 难点三：72 万次仿真如何抓出覆盖收缩

- **问题**：**默认 LinUCB 仅 7.1pp**：低于随机抽题（10.1）与弱项优先（10.7）。
- **方案**：**定位覆盖收缩**：无遗忘建模 + 各章等权时过度押注高收益章；再做 α/λ 敏感性与混合反馈。
- **结果**：**α=2 或 λ=0.1 回升至 8.9pp**：加专项与错题混合反馈再提约 1.1pp。

## 主实验基线

| 策略（默认主实验） | 均衡测验平均提升（pp） |
|---|---:|
| LinUCB（α=1, β=0.3, λ=1） | 7.1 |
| Random | 10.1 |
| Weakest-first | 10.7 |
| SM-2-inspired | 10.7 |

## 边界与下一步

仓库已通过 240+ 项离线与跨语言数值核验测试；72 万次为脱敏演示种子下的离线仿真，不是线上真实用户实验。遗忘曲线尚未建模，完整联跑依赖 MySQL 8 环境；下一步补遗忘曲线与真实用户练习对比数据。
