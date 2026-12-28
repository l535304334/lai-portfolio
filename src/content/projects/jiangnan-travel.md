---
slug: jiangnan-travel
title: 江南出行智慧服务平台
subtitle: 并发抢单零死锁，三端隔离防超卖，AI 3s 熔断。
challengeBadges:
  - 消除循环等待死锁
  - 三端互不串号且防超卖
  - 3s 熔断保住订票页
caseCode: CASE 01
demoKey: lock
constraints:
  - label: 硬约束
    text: 抢单不死锁，三端不串号，班线不超卖
  - label: 解法机制
    text: 锁序+SKIP LOCKED，3s 降级
  - label: 实测边界
    text: 仅记参考费用，无高并发压测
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
    highlightLines: [4, 7, 14]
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
    highlightLines: [7]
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
    tldr: 单库同事务，比 Redis 锁简单。
    answer: >-
      锁的对象本来就是 InnoDB 里的订单行与司机行，最终状态也由同一事务提交。数据库行锁让加锁与提交处在同一个边界里，SKIP LOCKED 还能直接跳过已被占用的行；换成 Redis 锁，就要额外处理租约续期、锁误删，以及数据库回滚后锁还没释放的时间差，等于再多维护一份一致性。以当前单库 MySQL 8 的部署，数据库锁序更简单。
    boundary: >-
      公开材料只说明锁序与 SKIP LOCKED 的实现，没有高并发压测数据；若未来分库或锁竞争成为瓶颈，需要重新评估分布式锁或队列方案。
  - question: WS 推送放在事务里会发生什么，commit 后推就万无一失吗？
    tldr: 提交后推或丢失，暂缺 Outbox。
    answer: >-
      如果放在事务内推送，事务一旦回滚，前端已经收到“已接单”，就出现了虚假状态。所以推送被延迟到事务提交后，并在订阅时校验订单归属。但 commit 后推送仍不是严格可靠：进程在提交后、推送前崩溃或网络抖动，事件仍可能丢失；当前没有 outbox、重试队列这类补偿机制。
    boundary: >-
      只在应用内保证“提交后再推”，不是端到端 exactly-once；推送可靠性未做故障注入测试，公开材料也未给出推送丢失后的恢复路径。
  - question: 为什么 BusAgent 宁可返回本地比较也不自动重试？
    tldr: 旁路推荐不重试，3s 超时切本地。
    answer: >-
      班线推荐是订票链路的旁路能力，超时重试会把请求时长成倍放大，拖慢主流程。BusAgent 关闭自动重试、单次超时设为 3 秒，最多做 3 轮 CHECK/COMPARE，且只向模型传临时序号、票价、耗时和已查余票；超时或异常时回退本地确定性比较，并显式标注 MODEL / LOCAL / FALLBACK 来源。
    boundary: >-
      3 秒是客户端侧超时阈值；公开材料没有生产环境熔断/重试退避压测，也没有做“模型推荐 vs 本地比较”的线上质量 A/B。
---

## 难点一：并发抢单如何消除循环死锁

- **问题**：**加锁顺序不一致**：易触发死锁；事务回滚后前端还可能收到虚假“已接单”通知。
- **方案**：**先订单后司机锁序**：SKIP LOCKED 跳过占用行；提交后推 WS 并校验归属。
- **结果**：**锁序统一后**：接单与派单无死锁，订单状态与前端推送保持一致。

## 难点二：三端同仓如何做到互不串号且防超卖

- **问题**：**切换角色易串号**：三端共用一个前端；班线推荐查询与下单预订之间还存在余票竞争。
- **方案**：**X-Jiangnan-Role + HttpOnly**：退出只撤当前角色；预订重锁班次防超卖。
- **结果**：**三端独立登录**：互不串号；推荐不占座，预订防超卖且重复下单幂等。

## 难点三：大模型超时挂掉时怎么保住订票页

- **问题**：**直连大模型有隐私风险**：透传用户信息不安全，外部 API 超时或故障会拖垮订票流程。
- **方案**：**只传 4 字段**：临时序号、票价、耗时、余票；关自动重试、3s 超时，异常回退本地并标注来源。
- **结果**：**订票主流程不受影响**：密钥缺失或服务异常时，自动回退本地确定性比较。

## 边界与下一步

仅记录参考费用，未接入真实支付与开票；里程与耗时按直线估算，演示数据为本地合成账号，单次规划最多比较 30 条在营直达线路。3s 是客户端侧超时阈值；暂无高并发压测、线上质量 A/B 与推送丢失补偿路径，后续补在线演示环境与压测脚本。
