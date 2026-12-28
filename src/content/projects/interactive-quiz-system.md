---
slug: interactive-quiz-system
title: 通用离线刷题系统
subtitle: 双端同核零外网，4 层沙箱拦 6 类不可信导入。
challengeBadges:
  - 双端同核薄宿主
  - 六类导入风险纵深防御
  - 万题本地存储 0.2s 重载
caseCode: CASE 04
demoKey: sandbox
constraints:
  - label: 硬约束
    text: 6 类导入按不可信处理，核心不依赖外网
  - label: 解法机制
    text: 白名单 + 2MB/8MB 上限 + 线性解析
  - label: 实测边界
    text: 桌面与解析器已验证，Android 待补
date: 2026.05
order: 4
category: offline
featured: true
metrics:
  - label: 跨端复用
    value: Windows / Android 同核离线
  - label: 导入安全
    value: 6 格式解析 · 0 外网请求
  - label: 万题性能
    value: 冷加载 ~0.2s · 搜索 ~15ms
github: https://github.com/l535304334/interactive-quiz-system
cover: interactive-quiz-system-main-interface
coverCaption: 离线刷题主界面（5,909 题库进度条、题目卡片与键盘 / 错题 / 复习工具栏）
gallery:
  - src: interactive-quiz-system-exam
    caption: 答题界面（演示数据：单题作答与进度）
  - src: interactive-quiz-system-data-report
    caption: 数据报告界面（演示数据：练习统计）
architecture: interactive-quiz-system
tags:
  - Offline-First
  - WebView2
  - Android WebView
  - IndexedDB
  - 安全沙箱
codeBlueprints:
  - title: ZIP Slip 路径校验
    language: javascript
    filename: offline-core/import/archive.js（脱敏示意）
    caption: 解压前先归一化条目路径，并限制在允许的根目录内。
    highlightLines: [11, 15]
    code: |
      const ALLOWED_ROOTS = ['questions', 'assets'];

      export function assertSafeEntryPath(entryName) {
        const normalized = entryName.replace(/\\/g, '/');
        const segments = normalized.split('/');

        // 绝对路径、盘符、父级穿越或空段，一律视为 ZIP Slip
        if (
          normalized.startsWith('/') ||
          /^[a-zA-Z]:/.test(normalized) ||
          segments.some((s) => s === '..' || s === '.' || s === '')
        ) {
          throw new Error('ZIP_SLIP');
        }
        if (!ALLOWED_ROOTS.includes(segments[0])) {
          throw new Error('PATH_NOT_ALLOWED');
        }
        return normalized;
      }
  - title: 体积上限守卫
    language: javascript
    filename: offline-core/import/limits.js（脱敏示意）
    caption: 单文件不超过 2 MB、总解压不超过 8 MB，超限立即中止。
    highlightLines: [9, 11]
    code: |
      const MAX_FILE_BYTES = 2 * 1024 * 1024;   // 单文件 ≤ 2 MB
      const MAX_TOTAL_BYTES = 8 * 1024 * 1024;  // 总解压 ≤ 8 MB

      export function createVolumeGuard() {
        let total = 0;
        return {
          // 每个条目读取后调用：超限立即中止整次导入
          accept(fileBytes) {
            if (fileBytes > MAX_FILE_BYTES) throw new Error('FILE_SIZE_LIMIT');
            total += fileBytes;
            if (total > MAX_TOTAL_BYTES) throw new Error('TOTAL_SIZE_LIMIT');
          },
        };
      }
interviewQas:
  - question: WebView2 / Android WebView 同核方案相比 Electron 或 Flutter 取舍在哪？
    tldr: 逻辑零分叉、包体小；代价在宿主。
    answer: >-
      同一份离线 Web 核心驱动两端薄宿主，业务流程、解析引擎、存储事务和 SM-2 调度只维护一份，两端只保留本地文件通道与密钥校验；相比 Electron 打包体积更小，相比 Flutter 或原生双写少了逻辑分叉的维护成本。代价是 WebView 能力与版本差异，需要宿主兜底网络阻断并关闭调试与高危桥接。
    boundary: >-
      Android 真机兼容性与大备份跨端往返尚未验证；目前已验证的是 Windows 桌面端、浏览器自动化与解析器安全测试。
  - question: 为什么正则提取答案会被构造输入拖垮（ReDoS）？
    tldr: 回溯正则遇恶意输入会指数级卡死。
    answer: >-
      回溯型正则在嵌套量词或歧义分支下，遇到构造输入可能指数级回溯，卡住解析线程。项目把答案提取改写成线性解析，并在解压与解析层前置体积上限，避免恶意输入先耗尽 CPU 或内存。
    boundary: >-
      公开材料说明已改写为线性解析，但没有披露逐格式的模糊测试与性能基准数据。
  - question: 万题冷加载 ~0.2s 怎么测的，还没覆盖哪些边界？
    tldr: 开发机万题压测；安卓真机待补。
    answer: >-
      是在开发机上用万题规模压测：数据从 localStorage 迁到 IndexedDB 分段读写，核心状态与授权信息物理隔离（离线签名校验工具基于 node:sqlite 与系统加密存储），冷加载约 0.2 秒、全文搜索约 15 毫秒；Windows 桌面端的故障恢复用例与离线校验单测通过。
    boundary: >-
      这是开发机万题压测结果，不代表所有设备；Android 真机、大备份跨端往返以及独立第三方题库盲测回归尚未覆盖。
---

## 难点一：一份离线 Web 核心如何同时驱动桌面与安卓

- **问题**：**双端各写一套原生逻辑**：维护成本高；直接打包重型桌面框架又让安装包过大。
- **方案**：**一份离线 Web 核心**：驱动两端薄宿主；宿主只管文件通道与密钥校验，断外网、关调试桥接。
- **结果**：**一处修复双端生效**：业务、解析、存储与 SM-2 只维护一份，避免两端逻辑分叉。

## 难点二：六种不可信导入如何被安全边界挡住

- **问题**：**压缩包与 XML 不可信**：路径穿越、压缩炸弹、XXE 与正则回溯都可能打穿导入链。
- **方案**：**四层设防**：解压白名单 + 2MB/8MB 上限；拒 XXE 与宏，答案改线性解析，配离线 CSP。
- **结果**：**恶意样本被拦或毫秒级处理**：自动化测试验证主流程外网请求为零。

## 难点三：万题本地存储如何在 0.2s 内恢复

- **问题**：**万题撑爆 localStorage**：同步读写成瓶颈，进程异常退出还可能丢作答进度。
- **方案**：**迁 IndexedDB 分段读写**：核心状态与授权信息物理隔离，配防时钟回拨与离线签名校验。
- **结果**：**开发机万题压测**：冷加载约 0.2s、全文搜索约 15ms；桌面端故障恢复与校验单测通过。

## 边界与下一步

目前已完成 Windows 桌面端、浏览器自动化与解析器安全验证；Android 真机兼容性、大备份跨端往返与独立第三方题库盲测回归将在后续补齐。
