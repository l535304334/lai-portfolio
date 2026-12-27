---
slug: interactive-quiz-system
title: 通用离线刷题系统 v1.0
subtitle: 从 5,909 题单文件 HTML 演进为双端逐字节同核离线应用：Windows WebView2/CNG 与 Android 零权限 WebView/KeyStore、六格式解析防线与 ECDSA P-256 离线签名体系。
category: 跨端架构 · 安全工程
highlight: 双端逐字节同核 · 万题冷重载 212.3 ms · 12/12 原生故障恢复 PASS
date: 2026-12
order: 2
featured: true
bentoSpan: wide
status: 本地验收封板 · 2026-12（MIT）
role: 架构设计、离线核心、双端薄宿主、解析器安全与签发工具独立实现
architecture: interactive-quiz-system
cover: interactive-quiz-system-main-interface
github: https://github.com/l535304334/interactive-quiz-system
tags:
  - Offline-First
  - WebView2 / C#
  - Android WebView
  - IndexedDB
  - ECDSA P-256
  - node:sqlite
metrics:
  - value: "212.3 ms"
    label: 10,000 题规模冷重载耗时（交卷 737.1 ms）
  - value: "12 / 12"
    label: Windows 原生故障恢复向量实测 PASS
  - value: "0"
    label: 活跃源码危险 Sink & 运行时外链请求
  - value: "6 格式"
    label: JSON / CSV / XLSX / DOCX / PDF / 文本安全解析
abstract:
  - label: 问题
    text: 离线刷题软件在无服务端前提下同时面临三类硬约束：万题本地存储可靠性与崩溃恢复、多格式不可信文件解析攻击面，以及跨桌面/移动端低成本一致交付与离线授权防篡改。
  - label: 方案
    text: 坚持单一离线 HTML 核心（Windows 与 Android 逐字节一致），原生薄壳仅提供最小文件/密钥证明/网络阻断；解析器内置 ZIP Slip、压缩炸弹、XXE 与线性防 ReDoS 边界；配套 SQLite/DPAPI 离线签发台账。
  - label: 结果
    text: 无头浏览器全流程实测 HTTP 请求 0 次、活跃源码零 innerHTML/eval；万题压测全部达标，12 项原生故障恢复向量与 14 项卖家签发测试全部通过（Android 真机与盲测边界如实标注）。
decisions:
  - title: 跨端架构：单一离线 HTML 核心 + 原生薄宿主 vs Electron / Flutter 重写
    context: 需要同时面向 Windows 11 x64 与 Android 12+ 发行纯离线应用，且保证行为一致性与极低维护成本。
    options:
      - name: 双端逐字节同核离线 HTML + WebView 薄壳
        description: src/core 构建产出的同一份 HTML 同时嵌入 Windows TikuInternal.dll 与 Android assets/core.html。
        pros:
          - wholeDocumentEqual: true，彻底消除双端业务逻辑分叉
          - 充分利用系统 Evergreen WebView2 与 Android WebView，包体极小
          - 原生层零清单权限，可直接在宿主层强制阻断全部外部网络
        cons:
          - 需分别适配 chrome.webview 与 WebMessagePort 传输桥
        chosen: true
      - name: 桌面与移动端各用独立原生框架重写
        description: 分别维护桌面端与移动端两套业务逻辑。
        pros:
          - 单端原生控件体验更贴近系统
        cons:
          - 事务恢复、解析器安全边界与 SM-2 逻辑双倍维护成本，易产生静默不一致
    reasoning: 该项目的核心价值在离线存储事务、安全解析与一致性，单核架构让每一项安全修复与测试自动覆盖双端。
  - title: 离线授权与存储隔离：ECDSA P-256 签名 + 双库隔离 vs 本地明文配置
    context: 在无联网鉴权的前提下，防止普通篡改、时钟回拨与重发幂等冲突。
    options:
      - name: ECDSA P-256 + WeakMap 能力门禁 + 许可/学习双库隔离
        description: 宿主使用不可导出 CNG / KeyStore 密钥做环境证明；卖家工具用 node:sqlite BEGIN IMMEDIATE 与 DPAPI 加密密钥环离线签发。
        pros:
          - 零明文 PEM 落盘，支持跨单单调时钟防回拨
          - 许可库与学习数据分离，异常或重装不易连带损毁刷题进度
        cons:
          - 工程复杂度与测试向量显著增加
        chosen: true
      - name: 简单哈希校验或本地标记位
        description: 仅在 localStorage 或配置文件中保存激活布尔值。
        pros:
          - 实现简单
        cons:
          - 零防护能力，且无法支撑补发与台账幂等
    reasoning: 离线授权本身无法绝对对抗逆向，但通过非对称签名、平台硬件/系统密钥证明与严格幂等台账，可把防线提升到工程合理的高水位。
retrospective:
  done:
    - 保留零依赖单文件 HTML 形态（5,909 题 + SM-2 + Chart.js），同时完成商业化跨平台 v1.0 本地封板
    - 实现 6 种复杂文档格式离线解析及完整防炸弹 / 防 XXE / 防 ReDoS 边界
    - 零第三方 npm 依赖完成卖家签发台账（node:test + node:sqlite，14/14 PASS）
  improve:
    - 完成 Android 12+ 真机安装、独立许可激活与双端大数据往返实测
    - 组织独立盲测语料集执行六格式解析准确率验证（TV-03）
  learned:
    - “安全封板”必须严格区分已实测证据与未执行边界——把 Android 真机标为 NOT_TESTED、盲测标为 NOT_RUN，才是可信的工程汇报
    - 解析用户上传的 XLSX/DOCX/PDF 时，防御思维（流式解压上限、禁用外链/宏、零危险 Sink）比“能解析出来”更关键
boundaries:
  - Android 12+ 真机实测处于 NOT_TESTED 状态（待在基线机与主流新机验证 SAF 多选与双端往返）。
  - 六格式独立盲测 TV-03 处于 NOT_RUN 状态（需独立真人标注语料）。
  - 正式首售环境需切换 .NET 10 LTS 重建 Windows 正式包并离线生成商业 P-256 根私钥。
  - 真机 P95、真实配额卷 F14 与上架合规待后续执行。
---

## 双形态演进

这个项目始于一个“双击浏览器即用”的 **5,909 题单文件 HTML**（内置 SM-2 间隔重复算法与 Chart.js 4.4.4 报表），随后在保持单文件形态可用的前提下，重构并演进出面向跨平台分发的 **v1.0 离线架构**（`MIT` 开源）：

| 维度 | 形态一：单文件离线版 | 形态二：跨平台商业化 v1.0 |
|---|---|---|
| 运行载体 | 单独立 HTML，零安装双击即开 | 单一离线 HTML 核心（双端逐字节一致）+ Windows / Android 薄宿主 |
| 题型与导入 | 单选 + JSON 导入 | 单选 / 多选 / 判断 / 三级自评 + **JSON/CSV/XLSX/DOCX/PDF/文本** |
| 存储与容错 | `localStorage` + 10 份自动快照 | IndexedDB 万题分段 + 原子提交收据 + 12 项原生故障恢复 |
| 安全与授权 | 纯本地开放 | ECDSA P-256 + WeakMap 门禁 + CNG / KeyStore + DPAPI 台账 |

## 纵深安全与性能证据

### 1. 双端薄壳硬隔离

- **Windows 11 x64（`src/windows-host/`）**：.NET WinForms + Evergreen WebView2，固定离线本地源与专用 UDF，不可导出 **Windows CNG P-256** 密钥，拦截全部外部资源请求（403），禁用 DevTools / HostObjects / 默认快捷键并附加 `X-Content-Type-Options: nosniff`。
- **Android 12+（`src/android-host/`）**：`minSdk 31` / `targetSdk 32`，APK v3 签名，**零清单权限（`permissions: []`）**，`setBlockNetworkLoads(true)`，禁用云备份与换机传输，支持 Android KeyStore P-256、SAF 文件选择器与超 512 KiB 大备份 **96 KiB 分块流导出**。

### 2. 解析器防线与存储一致性

- **前端零危险 Sink**：活跃源码零处 `innerHTML` / `outerHTML` / `insertAdjacentHTML` / `eval` / `new Function`；CSP 强制 `default-src 'none'`；动态无头浏览器实测 `httpRequestsCount: 0`。
- **解析边界**：ZIP Slip 路径白名单、压缩炸弹流式截断（单条 ≤ 2 MB / 总解压 ≤ 8 MB）、XXE/实体炸弹拦截、Office 宏/外链/隐藏格式拦截、答案解析线性防 ReDoS（80 字节对抗样本实测 **0.15 ms**）、备份序号上界防 DoS（`<= 1,000,000,000`）。
- **万题压测（10,000 题 / 1,108 事件 / 100 题满作答交卷）**：冷重载 **212.3 ms**、末题全局搜索 **15.6 ms**、单题保存均值 **693.6 ms**、100 题交卷 **737.1 ms**、观测堆峰 **124.43 MB**。
- **D09 确定性时钟**：高水位不回退策略抗时钟回拨，12 项 Windows 原生故障恢复向量（`F03/04/05/06/08/09/10/12/13/15/16/MUTEX`）实测 **12/12 PASS**。

### 3. 卖家离线签发与台账（`src/seller-tools/`）

纯 Node.js 原生内置模块实现（`node:sqlite` + `node:test`，零第三方 npm 依赖）：采用 `BEGIN IMMEDIATE` 事务幂等防重发、Windows **DPAPI** 加密密钥环（零明文 PEM）、库级全局单调时钟高水位防跨单回拨，支持 `Asia/Singapore` 时区与闰日顺延补发台账，**14/14 单元测试 PASS**。
