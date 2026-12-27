---
slug: jiangnan-travel
title: 江南出行智慧服务平台
subtitle: 面向江西省内出行场景的三端全栈系统：网约车并发调度（SKIP LOCKED）、城际班线库存锁预订与 DeepSeek 多轮工具调用班线 Agent（自动降级）。
category: 全栈系统 · AI Agent
highlight: 事务内先锁订单再锁司机 · 3s 超时无重试自动降级 · 角色级 HttpOnly 会话隔离
date: 2026-12
order: 3
featured: true
bentoSpan: normal
status: 持续迭代 · 2026-12（MIT）
role: 独立全栈设计、后端并发控制、Agent 编排与前端实现
architecture: jiangnan-travel
cover: jiangnan-admin-dashboard
github: https://github.com/l535304334/jiangnan-travel
tags:
  - Java 17
  - Spring Boot
  - MyBatis-Plus
  - MySQL 8
  - Redis
  - Vue 3
  - DeepSeek Agent
metrics:
  - value: "3 端"
    label: 乘客 / 司机 / 管理端多角色隔离会话
  - value: "≤3 轮"
    label: 班线推荐 Agent CHECK / COMPARE 决策上限
  - value: "3 s"
    label: 模型超时关闭重试，失败秒切本地确定性计算
  - value: "SKIP LOCKED"
    label: 空闲司机查询防事务互相阻塞
abstract:
  - label: 问题
    text: 网约车并发抢单与城际班线抢座易发生重复派单与超卖；同时接入大模型做班线推荐时，需要解决隐私泄露、幻觉推荐与外部 API 抖动阻断业务的问题。
  - label: 方案
    text: 后端在事务内按“先订单后司机”加锁并配合 SKIP LOCKED 选候选司机，班线预订锁定班次核验实时库存并保证重复预订幂等；班线 Agent 仅暴露临时序号与结构化数据，服务端校验排序并支持 MODEL/LOCAL/FALLBACK 自动降级。
  - label: 结果
    text: 打通乘客、司机与管理后台完整业务闭环（叫车估算 / 接单推流 / 完单评价 / 班线比价订座 / 数据看板），支持 Docker Compose 本地一键部署，源码 MIT 开源。
gallery:
  - src: jiangnan-bus-plan
    caption: 城际班线推荐（按票价筛选仍有余票的直达班次，过滤售罄线路）
  - src: jiangnan-passenger-home
    caption: 乘客端首页（市内 / 城际叫车入口与订单状态记录）
decisions:
  - title: 并发派单锁策略：统一锁序 + SKIP LOCKED vs 单靠乐观锁重试
    context: 两名司机同时抢接同一笔订单或系统并发派单时，需防止死锁与重复分配。
    options:
      - name: 事务内先锁订单再锁司机 + SKIP LOCKED
        description: 统一加锁顺序消除循环等待；筛选空闲司机时使用 SKIP LOCKED 跳过正被其他事务锁定的记录。
        pros:
          - 锁序确定，彻底避免 AB-BA 死锁
          - 减少司机候选池的锁等待排队
          - 事务提交后再触发 WebSocket 推送，避免回滚脏消息
        cons:
          - 依赖 MySQL 8.0+ 对 SKIP LOCKED 的支持
        chosen: true
      - name: 高冲突场景纯乐观锁重试
        description: 通过版本号冲突回滚后应用层重试。
        pros:
          - SQL 简单
        cons:
          - 热门订单并发抢接时重试风暴明显
    reasoning: 派单本身是强事务写路径，统一锁序配合 SKIP LOCKED 在正确性与吞吐之间取得最稳妥的平衡。
  - title: 班线推荐 Agent 设计：受限工具循环 + 降级 vs 自由对话生成推荐
    context: 乘客输入起点、终点和偏好（最低价 / 最快 / 最早），希望大模型协助挑选最优直达班次。
    options:
      - name: 受限 3 轮 CHECK/COMPARE + 脱敏临时序号 + 自动降级
        description: 模型仅接收临时序号、票价、耗时与已查余票，不接触用户信息或线路名；客户端关闭重试、3s 超时，异常无缝切换本地比较。
        pros:
          - 隔离用户隐私，杜绝模型编造不存在的班次或余票
          - 外部 LLM 故障时业务可用性不受影响（FALLBACK 可观测）
          - 推荐不锁座，最终预订在事务内重新核验真实库存
        cons:
          - 不追求开放式闲聊体验
        chosen: true
      - name: 将全部数据塞入 Prompt 让模型直接输出推荐文案
        description: 一次性拼接数据库行文本并直接展示模型答复。
        pros:
          - 原型开发极快
        cons:
          - 易产生余票/票价幻觉，API 抖动时整页不可用，存在隐私外发风险
    reasoning: 交易型业务中的 AI 必须“受控且可降级”：让模型负责决策路由，让确定性服务端负责校验与排序。
retrospective:
  done:
    - 完成从早期课程网约车原型到“网约车 + 城际班线 + 班线 Agent”三端系统的持续演进（2026.12 仍在更新）
    - 实现角色级 HttpOnly Cookie 会话隔离（X-Jiangnan-Role）与 WebSocket 订阅订单归属校验
    - 把模型决策来源（MODEL / LOCAL / FALLBACK）显式暴露给前端，便于审计与排障
  improve:
    - 当前版本仅记录参考费用，未接入真实第三方支付回调与对账流程
    - 路径估算当前采用直线距离估算，后续可接入真实地图导航距离接口
  learned:
    - 事务提交后再发 WebSocket 通知是防止“幽灵接单提示”的基本功
    - 把 AI 限制在最小数据面（临时序号）和确定性降级护栏内，是把大模型真正接进业务系统的关键
boundaries:
  - 当前版本只记录参考费用，不开放真实支付、充值、会员购买与新开票。
  - 路线里程与耗时使用直线估算，演示数据为本地合成测试账号。
  - 班线规划单次最多比较 30 条在营直达线路，未配置 DeepSeek 密钥时自动走 LOCAL 本地计算。
---

## 项目概览

江南出行是一个面向江西省内出行场景的**网约车 + 城际班线**三端全栈系统（源自软件工程毕业实习，持续迭代至 2026-12）。乘客、司机和管理端共用同一个 Vue 3 应用，通过 `X-Jiangnan-Role` 与独立 HttpOnly Cookie 隔离登录会话；退出仅撤销当前角色，不互相踢下线。

## 最新核心能力（2026-12 迭代）

### 1. 网约车并发调度与分段计价

- **事务并发保护**：直接接单与系统派单均在事务内**先锁订单、再锁司机**，校验双方状态后更新；空闲司机查询采用 **`SKIP LOCKED`** 跳过正被其他事务占用的记录。
- **幂等与推送时机**：下单幂等键绑定乘客；拒单后排除已拒司机自动重派；所有状态变更写入事件记录，并在**事务提交后**通过 WebSocket 推送（订阅同样校验订单归属）。
- **分段里程计价**：按车型动态计算起步价、中程单价与远程单价（例：60 km = 3 km 起步内 + 47 km 中程 + 10 km 远程）。

### 2. 城际班线预订与余票一致性

- 乘客按 `PRICE`（票价最低）、`FAST`（耗时最短）或 `EARLY`（最早发车）查询直达班次，系统明确区分 `OK` / `NO_ROUTE` / `NO_SEATS`。
- **查订分离**：查看推荐方案**不会占座**；提交预订时在事务内锁定班次重新核验余票与线路状态，同一乘客重复预订同一班次直接返回原预订记录（幂等）。

### 3. DeepSeek 班线推荐 Agent（可审计 + 可降级）

- 最多执行 **3 轮** 受限决策循环，模型只能输出 `CHECK n`（查看尚未查询的候选时刻表）或 `COMPARE`（比较剩余候选），严格杜绝幻觉编造班次。
- **隐私隔离**：模型只看到临时序号、价格、耗时和已查余票，**绝不接收用户资料、真实线路名称或聊天记录**。
- **容错降级**：模型客户端关闭重试、单次超时 3 秒；响应返回显式决策来源标记：`MODEL` / `LOCAL` / `FALLBACK`。
