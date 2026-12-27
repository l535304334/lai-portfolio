---
slug: interactive-quiz-system
title: 通用离线刷题系统
subtitle: 从 5,909 题单文件 HTML 做到 Windows / Android 双端同核离线应用与六格式解析。
date: 2026-12
order: 2
featured: true
github: https://github.com/l535304334/interactive-quiz-system
cover: interactive-quiz-system-main-interface
architecture: interactive-quiz-system
tags:
  - Offline-First
  - WebView2
  - Android WebView
  - IndexedDB
  - ECDSA P-256
---

这个项目最早就是一个给自己复习用的单文件 HTML：把题库、CSS、JS、Chart.js 和 SM-2 间隔重复算法全部塞进一个文件里，双击浏览器就能刷，数据存 `localStorage`，不用服务器。目前根目录还保留着这版（5,909 题）。

后来想把它改造成能给不同设备离线分发的通用工具（v1.0，MIT 开源），难点一下从“页面怎么写”变成了三件事：**两端的业务逻辑别分叉、不可信的导入文件别打穿页面、万题规模下断电或崩溃别把进度弄丢**。

## 双端只留一个核心

没有用 Electron 也没用两套原生重写，而是把所有业务、解析器、存储事务和 SM-2 调度都收敛在 `src/core/` 构建出来的**同一份离线 HTML**里。这份 HTML 同时嵌入 Windows（`TikuInternal.dll`）和 Android（`assets/core.html`），逐字节一致（`wholeDocumentEqual: true`）。

两端原生壳只做最薄的一层：

- **Windows 11 x64**：WinForms + Evergreen WebView2，固定本地来源、专用用户数据目录，用不可导出的 Windows CNG P-256 密钥做环境证明，拦掉所有外部 HTTP 请求（403），关掉 DevTools 和 HostObjects。
- **Android 12+**：`minSdk 31`，APK v3 签名，清单权限为空（`permissions: []`），开启 `setBlockNetworkLoads(true)`，禁用云备份和换机传输，用 KeyStore P-256 做证明，大备份（超 512 KiB）走 SAF + 96 KiB 分块流导出。

核心代码里针对两种传输通道（`chrome.webview` 和 `WebMessagePort`）做适配，其余所有安全修复和回归测试改一次就同时覆盖双端。

## 导入文件时怎么防雷

v1.0 默认是空库，用户自己导入 JSON、CSV、XLSX、DOCX、单栏文本 PDF 或自由文本。解析这些本地压缩包和 XML 时踩了不少坑，干脆把边界全部写死：

- ZIP 解压做路径白名单（防 ZIP Slip）和流式长度截断：单条不超过 2 MB，总解压不超过 8 MB。
- 拒绝 XXE 和实体炸弹，Office 文档遇到宏、外链、隐藏显示格式直接拒收。
- 答案解析改写成线性匹配，防 ReDoS 回溯（80 字节对抗样本实测 0.15 ms）。
- 活跃源码里零处 `innerHTML` / `outerHTML` / `insertAdjacentHTML` / `eval` / `new Function`，离线 CSP 设为 `default-src 'none'`；无头浏览器跑完主流程实测外网 HTTP 请求为 0。

## 万题存储、恢复与签发工具

存储换成了 IndexedDB 分段读写，所有访问经 WeakMap 能力门禁收口，并把许可库和学习库物理隔开。为了抗系统时间被往回调，用了 D09 高水位不回退策略。

开发机无头 Edge 测了一轮 10,000 题（1,108 个事件、100 题满作答交卷）：冷重载 **212.3 ms**，末题全局搜索 **15.6 ms**，单题保存均值 **693.6 ms**，100 题交卷 **737.1 ms**，峰值堆内存 **124.43 MB**。12 项 Windows 原生故障恢复向量（`F03/04/05/06/08/09/10/12/13/15/16/MUTEX`）全部实测通过。

另外在 `src/seller-tools/` 用 Node 内置的 `node:sqlite` 和 `node:test` 写了个零第三方依赖的离线 ECDSA P-256 签发和补发台账工具，用 `BEGIN IMMEDIATE` 做幂等防重发、Windows DPAPI 加密密钥环（硬盘上不留明文 PEM），14 个单元测试全过。

## 还没验证到的部分

仓库封板在 2026-12-09，但下面几件事确实还没做，写在这里不打算含糊：

- Android 12+ **真机**安装、激活和双端大备份往返还没测（`NOT_TESTED`）。
- 六格式独立盲测语料集 `TV-03`（需要独立标注样本）还没跑（`NOT_RUN`）。
- 正式发版环境还需要切到 `.NET 10 LTS` 重建并离线生成根私钥；真实配额卷 `F14` 和真机 P95 也未测。
