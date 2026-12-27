---
slug: jiangnan-travel
title: 江南出行智慧服务平台
subtitle: 把网约车并发死锁、三端会话串号、班线超卖和 3s 大模型超时，关进同一套可控边界里。
challengeBadges:
  - 消除循环等待死锁
  - 三端互不串号且防超卖
  - 3s 熔断保住订票页
caseCode: CASE 01
demoKey: lock
constraints:
  - label: 硬约束
    text: 并发抢单不能死锁，三端同仓不能串号，班线余票不能超卖
  - label: 解法机制
    text: 先订单后司机统一锁序 + SKIP LOCKED；角色隔离会话；提交后再推送
  - label: 实测边界
    text: 只记参考费用，未接真实支付与开票；暂无高并发压测脚本
date: 2026.07 – 2026.08
order: 1
category: backend
featured: true
metrics:
  - label: 并发派单
    value: 先订单后司机 + SKIP LOCKED
  - label: 推荐降级
    value: 3s 超时无重试切本地
  - label: 系统形态
    value: 乘客 / 司机 / 后台三端
github: https://github.com/l535304334/jiangnan-travel
cover: jiangnan-bus-plan
coverCaption: 城际班线规划推荐结果（本地规则对比 3 条直达线路、票价与余票依据）
architecture: jiangnan-travel
tags:
  - Java 17
  - Spring Boot
  - MySQL 8
  - Redis
  - Vue 3
gallery:
  - src: jiangnan-admin-dashboard
    caption: 管理后台数据概览（用户数、订单趋势与参考费用统计）
  - src: jiangnan-passenger-home
    caption: 乘客端首页（市内与城际出行入口及订单状态）
codeBlueprints:
  - title: 统一锁序事务
    language: java
    filename: DispatchService.java（脱敏节选）
    caption: 先订单、再司机，推送延迟到事务提交之后。
    code: |
      // 统一锁序：先订单、再司机；推送延迟到提交之后
      @Transactional
      public void accept(Long orderId, Long driverId) {
          Order order = orderMapper.lockById(orderId);          // 先锁订单行
          if (order.status() != OrderStatus.WAITING) return;

          Driver driver = driverMapper.lockById(driverId);      // 再锁司机行
          if (driver.status() != DriverStatus.IDLE) return;

          orderMapper.markAccepted(orderId, driverId);
          driverMapper.markBusy(driverId);

          // 事务提交成功后再推送，并在订阅时校验订单归属
          afterCommit(() -> ws.pushAccepted(orderId, driverId));
      }
  - title: SKIP LOCKED 空闲司机
    language: sql
    filename: DriverMapper.sql（脱敏节选）
    caption: 已被占用的行直接跳过，不排队等待锁释放。
    code: |
      -- 筛选空闲司机：已被占用的行直接跳过，不排队等待
      SELECT id, name
      FROM driver
      WHERE status = 'IDLE'
      ORDER BY id
      LIMIT 1
      FOR UPDATE SKIP LOCKED;
interviewQas:
  - question: 为什么不直接用 Redis 分布式锁替代数据库锁序？
    answer: >-
      锁的对象本来就是 InnoDB 里的订单行与司机行，最终状态也由同一事务提交。数据库行锁让加锁与提交处在同一个边界里，SKIP LOCKED 还能直接跳过已被占用的行；换成 Redis 锁，就要额外处理租约续期、锁误删，以及数据库回滚后锁还没释放的时间差，等于再多维护一份一致性。以当前单库 MySQL 8 的部署，数据库锁序更简单。
    boundary: >-
      公开材料只说明锁序与 SKIP LOCKED 的实现，没有高并发压测数据；若未来分库或锁竞争成为瓶颈，需要重新评估分布式锁或队列方案。
  - question: WS 推送放在事务里会发生什么，commit 后推就万无一失吗？
    answer: >-
      如果放在事务内推送，事务一旦回滚，前端已经收到“已接单”，就出现了虚假状态。所以推送被延迟到事务提交后，并在订阅时校验订单归属。但 commit 后推送仍不是严格可靠：进程在提交后、推送前崩溃或网络抖动，事件仍可能丢失；当前没有 outbox、重试队列这类补偿机制。
    boundary: >-
      只在应用内保证“提交后再推”，不是端到端 exactly-once；推送可靠性未做故障注入测试，公开材料也未给出推送丢失后的恢复路径。
  - question: 为什么 BusAgent 宁可返回本地比较也不自动重试？
    answer: >-
      班线推荐是订票链路的旁路能力，超时重试会把请求时长成倍放大，拖慢主流程。BusAgent 关闭自动重试、单次超时设为 3 秒，最多做 3 轮 CHECK/COMPARE，且只向模型传临时序号、票价、耗时和已查余票；超时或异常时回退本地确定性比较，并显式标注 MODEL / LOCAL / FALLBACK 来源。
    boundary: >-
      3 秒是客户端侧超时阈值；公开材料没有生产环境熔断/重试退避压测，也没有做“模型推荐 vs 本地比较”的线上质量 A/B。
---

**2026.07 – 2026.08**，我在**江西省江南出行运输服务有限公司**实习，独立完成乘客、司机、管理员三端的全栈开发，并落地城际班线模块。系统必须同时满足三条硬约束：多名司机同时抢单不能死锁，三端同仓不能串号且班线余票不能超卖，班线推荐依赖大模型但超时或故障不能拖垮订票主流程。后端采用 Java 17 + Spring Boot + MySQL 8 + Redis，前端为 Vue 3 单仓三端架构——下面三个难点，就是这三条约束各自被解决的现场。

## 难点一：并发抢单如何消除循环死锁

- **问题**：多名司机同时抢单或系统并行派单时，若加锁顺序不一致容易引发死锁，且事务回滚可能导致前端收到虚假的“已接单”推送。
- **方案**：在事务内统一“先锁订单、再锁司机”的加锁顺序以消除循环等待；筛选空闲司机时使用 MySQL 8 `SKIP LOCKED` 跳过已被占用的行；将 WebSocket 状态推送延迟到事务提交后触发，并在订阅时校验订单归属。计价按起步、中程、远程三段里程计算。
- **结果**：并发接单与派单路径无阻塞死锁风险，订单状态变更与前端实时通知保持一致。

## 难点二：三端同仓如何做到互不串号且防超卖

- **问题**：三端共用同一套前端，需要避免切换或退出角色时串号互踢；城际班线在推荐查询与下单预订之间也存在库存并发竞争。
- **方案**：通过 `X-Jiangnan-Role` 请求头配合按角色隔离的 HttpOnly Cookie 管理会话，退出仅撤销当前角色；班线业务将推荐与预订解耦，推荐阶段不占座，真正预订时在事务内重新锁定班次核验余票，并对同一乘客重复预订同一班次做幂等返回。
- **结果**：支持三端独立登录互不干扰，避免高并发场景下的余票超卖与重复下单。

## 难点三：大模型超时挂掉时怎么保住订票页

- **问题**：接入大模型做班线比价推荐时，若直接透传用户信息存在隐私风险，且外部 API 超时或故障可能拖垮整个订票流程。
- **方案**：设计受限的 DeepSeek 推荐 Agent（`BusAgent`），最多执行 3 轮 `CHECK / COMPARE` 工具循环，仅传入临时序号、票价、耗时和已查余票，不外发用户资料与真实线路名；关闭自动重试并将单次超时限制为 3 秒，响应显式区分 `MODEL`、`LOCAL`、`FALLBACK` 来源。
- **结果**：未配置密钥或外部服务异常时自动切回本地确定性比较，保证订票主流程稳定可用。

## 边界与下一步

当前版本仅记录参考费用，未接入真实支付与开票；路线里程和耗时基于直线估算，演示数据为本地合成账号，单次规划最多比较 30 条在营直达线路。后续计划补充在线演示环境与高并发压测脚本。
