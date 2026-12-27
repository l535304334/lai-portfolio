---
slug: interactive-quiz-system
title: 通用离线刷题系统
subtitle: Windows / Android 双端同核离线刷题应用，解决多格式文件导入安全与万题本地存储恢复。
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
architecture: interactive-quiz-system
tags:
  - Offline-First
  - WebView2
  - Android WebView
  - IndexedDB
  - 安全沙箱
---

最初是面向个人复习开发的单文件 HTML 刷题工具（内置 5,909 道题与 SM-2 间隔重复算法，双击即可使用）。后续演进为支持跨端分发的通用离线应用，重点解决双端逻辑复用、不可信文件导入安全和万题本地存储恢复问题。

## 难点一：双端同核薄壳架构

- **问题**：分别用两套原生语言重写业务逻辑维护成本高，而直接打包重型桌面框架又会导致安装包体积过大。
- **方案**：将业务流程、解析引擎、存储事务与 SM-2 调度全部收敛在统一的离线 Web 核心中，并分别嵌入 Windows WebView2 与 Android WebView 薄宿主；两端仅负责本地文件通道和密钥校验，默认阻断外部网络请求并关闭调试与高危桥接接口。
- **结果**：一处核心修复与回归测试同时覆盖桌面端和移动端，避免两端逻辑分叉。

## 难点二：六格式本地导入的安全防线

- **问题**：应用支持用户导入本地 JSON、CSV、XLSX、DOCX、单栏文本 PDF 和纯文本题库，压缩包与 XML/正则解析容易遭遇路径穿越、压缩炸弹、外部实体注入或正则回溯攻击。
- **方案**：在解压阶段校验路径白名单并设置流式体积上限（单文件不超过 2 MB、总解压不超过 8 MB）；拒绝 XXE、文档宏和外链资源；将答案提取改写为线性解析以防止正则回溯；界面层禁用危险 DOM 注入 API，配置严格离线 CSP 并阻断外链加载。
- **结果**：恶意对抗样本可被安全拦截或毫秒级处理，自动化测试验证主流程外网请求为零。

## 难点三：万题本地存储与异常恢复

- **问题**：数据规模扩大到上万道题后，`localStorage` 容量与同步读写会成为瓶颈，且进程异常退出可能导致作答进度丢失。
- **方案**：迁移到 IndexedDB 分段读写，将核心状态与授权信息物理隔离，配合防时钟回拨保护和离线签名校验工具（基于 `node:sqlite` 与系统加密存储）确保数据与授权可信。
- **结果**：开发机万题压测冷加载约 0.2 秒、全文搜索约 15 毫秒，Windows 桌面端故障恢复用例及离线校验工具单元测试全部通过。

## 边界与下一步

目前已完成 Windows 桌面端、浏览器自动化与解析器安全验证，Android 真机兼容性与大备份跨端往返测试将在后续补齐，同时计划补充独立第三方题库样本做盲测回归。
