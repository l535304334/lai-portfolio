# Portfolio v8.0 全面创新与去噪减负优化计划书 — «Tactile Blueprint · 30 秒零疲劳精密实证台»

> **文档状态**：草案待批（本轮仅生成计划文档，未修改任何源码、配置或 Git 状态）
> **编制日期**：2026-12-28
> **基线快照**：`master` @ `b49a626`（`v7.0.0` «Atelier Instrument»，818 PASS / 0 FAIL；远端与本地已有标签 `v7.0.0`、`v6.0-backup`）
> **目标范围**：全站 **6 大路由 × 全部组件 × 每一个按钮 × 每一句话 × 每一个词**，分 **Phase 0（安全恢复点）+ Phase 1 / Phase 2 / Phase 3** 全量推进

---

## 0. 核心战略、减负宪章与六条不可突破底线

### 0.1 一句话总纲

**减字 50%，提神 200%——30 秒看懂硬骨架，3 分钟验完真源码，让面试官零疲劳记住「赖睿轩」。**

### 0.2 六条不可突破底线

| 维度 | 硬性约束 |
|---|---|
| **真实性与定位** | 面向 **2027 届春招**（Java 后端 / 全栈 / AI 工程）。所有指标、测试数、代码机制、仿真数据与未验证边界严格源自真实 GitHub 仓库证据，严禁虚构性能或线上指标。**严禁**出现“考研 / 408 / 复试导师”表述。 |
| **隐私与安全** | 公开联系方式仅沿用 `535304334@qq.com` 与 `github.com/l535304334`；禁止提交密钥、Token、手机号、学号、真实用户隐私或未脱敏实习材料。 |
| **技术依赖红线** | 运行时依赖严格上限 **3 个**：`vue`、`vue-router`、`lucide-vue-next`。0 UI 库、0 CSS 框架、0 Pinia/Vuex、0 动画库、0 运行时 Markdown/Shiki 解析、0 外部音视频/图标 CDN。首页主包 gzip 死守 **≤ 60 KB**。 |
| **视觉与文案红线** | 延续并升维 **Warm Stone × Charcoal Ink × Deep Forest Pine + Warm Brass + Signal Terracotta** 体系。严禁蓝紫渐变、玻璃拟态/`backdrop-filter`、粒子连线、霓虹光晕、悬浮光球。严禁“赋能 / 极致 / 打造 / 颠覆 / 闭环生态 / 深度融合”等模板空话。**v8 新增禁令：严禁“说明书式废话”**（如“点击这里查看…”“悬停暂停”“先选策略，再点…”“↑ ↓ Home End 移动，Enter / Space 展开或收起”）。 |
| **无障碍、打印与静音** | 375 / 768 / 1280 / 1440 零横向溢出；全站正文与交互对比度 ≥ WCAG AA（4.5:1 / 大字 3:1）；完整支持 `prefers-reduced-motion`；深色主题 A4 打印强制白底黑字、全量展开不丢内容；微触感音效默认严格静音（`localStorage('site-sound')`）。 |
| **v8 字数与首屏高度预算（硬宪法）** | 见下表，实施后由新建的 `release-gate-v8.mjs` 自动审计，超标即 FAIL。 |

### 0.3 v8 字数与首屏高度预算表

| 页面 / 区块 | 硬性预算上限 | 核验方式 |
|---|---|---|
| **首页首屏左侧可读正文** | 较 v7 压减 **≥ 45%**；`1280×800` 首屏一镜完整框住左栏与右侧完整演练台（演练台高度 **≤ 540px**） | Playwright 视口测量 + DOM 文本计数 |
| **首页单张项目卡** | 严格「**1 标题 + 1 句 ≤24 字结论 + 3 组大读数 + 1 图**」，严禁大段要点列表（删除 `bento-card__points`） | 源码 / DOM 断言 |
| **项目案卷页（默认视窗态）** | 首屏可读高度由 ~5000px 降至 **≤ 1700px**（压缩 ≥ 60%）；单条难点「问题 / 方案 / 结果」每项 **≤ 45 字** | Playwright `scrollHeight` + 内容字数审计 |
| **开源与 AI 护栏页** | 总可见字数由 ~6,000 字压减 **≥ 55%**，删净重复章节 | DOM 可见文本计数 |
| **在线简历页** | 每条 Bullet **≤ 42 字**，并强制「**粗体机制锚点**」前置 | Markdown 正则审计 |
| **关于页** | 全页可见字数压减 **≥ 50%**；时间轴 `- 瓶颈` **≤ 24 字**、`+ 跃迁` **≤ 28 字** | 数据文件字数审计 + DOM 计数 |

---

## 1. v7.0.0 现状深度诊断（基于源码字符统计与 `test-results/v7/*.png` 实景截图实审）

实审当前仓库 `src/content` + `src/data` 与 `test-results/v7/*.png` 后，确认 **10 项真实疲劳病灶**——v7 已经解决“有没有硬核东西”，但还没有解决“面试官愿不愿意 30 秒看完”：

| # | 疲劳病灶 | 精确证据定位 | 面试官体感与 v8 破局方向 |
|---|---|---|---|
| **D1** | **首屏构图失衡与演练台高度失控** | `test-results/v7/home-light-1280.png`、`workbench-fallback-1280.png`、`src/pages/Home.vue` | `.hero__grid` 垂直居中叠加右侧演练台高达 **~950px**（顶栏+标题+4 Tab+2 行说明+双层 FIG+按钮+底注），导致 `1280×800` 左侧主标题上方出现大片死白、Lab 03 物理断路器掉出首屏。→ 改为 `align-items: start` + 演练台瘦身控高 **≤ 540px**。 |
| **D2** | **移动端 375px 标签横向截断与超长堆叠** | `test-results/v7/home-mobile-375.png` | `SlidingPill` 的 `04 离线沙箱` 与筛选器 `跨端 / 离线 (1)` 在 375px 被裁剪；Lab 01 底部 4 张文字步骤卡纵向拉高至 1.5 屏。→ 移动端 `<640px` 4 Lab Tab 改为 **2×2 网格键帽**，砍掉步骤文字卡。 |
| **D3** | **说明书式噪音文案充斥全站** | `Home.vue`、`EngineeringWorkbench.vue`、`TechXRay.vue`、`About.vue`、`NotFound.vue` | 到处教用户操作：“点击句子或刻度 · 悬停暂停”“待机 · 先选策略，再点注入并发抢单”“按方向筛选，或打开下方 X-Ray 反查…”“↑ ↓ Home End 移动，Enter / Space 展开或收起”，稀释工程师气场。→ **全部砍净**，用机械控件本身说话。 |
| **D4** | **首页 X-Ray 巨框阻断与江南卡片 8 层文字轰炸** | `home-light-1280.png`、`ProjectGallery.vue`、`TechXRay.vue` | 4 行常驻 X-Ray 横亘在画廊顶部，访客滚近 2 屏才看到第一个项目；江南卡同时堆叠徽标+副标+3 大段 `points`+3 指标+5 标签+3 按钮+图注，视觉窒息。→ X-Ray 收为 **44px 单行高频条**，所有卡统一极简结构。 |
| **D5** | **项目案卷页 5000px 线性长文 & 同一事实重复 7 遍** | `project-jiangnan-desktop-1280.png`、`src/content/projects/*.md`（单篇 3,667–5,046 字符） | 左栏 metrics → 15s 约束速览 → 180 字概览段落 → 难点正文 → 蓝图 → 追问 → 架构底注，同一机制被说 7 遍。→ 删掉重复概览段落，重构为 **10s 裁决卡 + 4 视窗工程台 Tabs**。 |
| **D6** | **开源页 6 节超 6,000 字且末节大段复读** | `AiEngineering.vue`、`ai-statemachine-1280.png`、`ai-engineering/index.md`（1,925 字）、`ai-governance.ts`（4,625 字）、`ai-workflow.ts`（8,632 字） | 2 张长 Skill 卡 + 8 模式 + AUDIT 表 + 故障注入 + 语料 Diff + 治理矩阵 + 第 6 节 Markdown 正文（与前文原则/边界高度重复），且状态机与故障注入彼此割裂、没有因果联动。→ 删末节复读，打通**攻击按钮 → 状态机当场闪红定位**联动。 |
| **D7** | **简历页每条 Bullet 60–85 字、缺少扫读锚点** | `resume-lens-backend-1280.png`、`src/content/resume/index.md`（3,474 字符） | 除切换视角时的局部 `<mark>` 外，全览态整段等重，缺乏「**粗体核心机制前置**」与极速扫读态；工具栏 + 长提示条偏繁杂。→ Bullet 全部压至 ≤42 字并接入 `30s 骨架` 淡化模式。 |
| **D8** | **关于页三段自述复读名片信息、时间轴段落偏长** | `about-gitlog-1280.png`、`About.vue`、`about.md`、`about-timeline.ts`（3,770 字符） | `about__facts` 胶囊与下方 3 段 Markdown 正文重复学校/届别/实习；时间轴 `- 瓶颈` 与 `+ 跃迁` 动辄 80–120 字；联系卡按钮与 3 行渠道仍有重复感。→ 删重复正文，时间轴变超紧凑单行 Diff，联系卡 1 行 3 入口。 |
| **D9** | **404 页说明冗长、缺少“一键救场”实用指令** | `notfound-404-1280.png`、`NotFound.vue` | Hero 区+提示行+推荐区+页脚反复提醒“按 Ctrl K / 输入 help”；终端仅停留在路由导航，缺少面向面试官的 `tldr`（3 秒档案速览）和 `hire`（一键复制联系包）。→ 去噪并新增 `tldr` / `hire` / `brief`。 |
| **D10** | **全站内容总负载 ~6.7 万字符，缺少「时间预算分层」** | `src/content` + `src/data` 实测统计（合计 ~67,295 字符） | v7 只有按岗位的 Role Lens（后端 / AI），没有按时间预算的密度切换——初筛 30 秒和终面 5 分钟被迫看同样厚的长文。→ 首创全站 **`30s 速审模式`（EXPRESS BRIEF）**。 |

---

## 2. v8.0 品牌升维与八大「出奇制胜」核心创新总览

### 2.1 设计语言升维（保留基因，重塑呼吸）

- **色彩纪律不变**：延续 **Warm Stone `#f3efe8` / Charcoal Ink `#191815` / Deep Forest Pine `#1e4e3d` / Warm Brass `#8a5a18` / Signal Terracotta `#9a3f2f`**（深色模式完整对应），严守 60-30-10 配额与 WCAG AA 对比度。
- **v8 新增四条排版与仪器法则**：
  1. **Bold-First 印刷级扫读层级**：所有要点、简历条目与追问结论遵循「**先粗体机制 / 数字锚点，后极短补充**」，让眼球 0.5 秒锁住关键词。
  2. **单行 Telemetry 遥测带**：用 1 行等宽实时状态条取代多张解释文字卡，既像真实硬件示波器，又立省 300px 纵向空间。
  3. **双联并排仪表盘**：关联步骤左右同框（如 Lab 03「脱敏切面 | 物理断路器」），一眼看清因果，拒绝上下滑来滑去。
  4. **呼吸留白律**：每砍掉 1 行废话，就给数字、代码高亮与真实截图多留 1 倍呼吸边距——高级感来自删减，不来自堆料。

### 2.2 八大创新模块（I1–I8）

| # | 创新模块 | 阶段 | 为什么让面试官拍案叫绝 | 零依赖实现 |
|---|---|---|---|---|
| **I1** | **全站首创「30s 面试官速审模式 · EXPRESS BRIEF」** | Phase 1 | 一键切换（顶栏拨动开关 / 快捷键 `B` / URL `?mode=brief`）。开启后首页 4 项目收为一屏 **4 行「决策雷达矩阵表」**（项目 × 硬约束 × 量化证据 × 一键演练）；案卷直呈「10s 裁决卡 + 核心数字 + 关键代码行 + 边界」；简历自动切为 **Bold-First 骨架模式**（修饰语淡化至 25%，15 秒扫完全部硬核）；开源页收为「2 凭证卡 + 4×2 矩阵 + 越界测试」。关闭即恢复完整案卷。 | 新建 `useBriefMode.ts` 单例 + `localStorage('site-brief')` + `?mode=brief` 同步 + 全局 `B` 键 |
| **I2** | **首屏「一镜定胜负」+ 4 枚「直击故障机械触发键」** | Phase 2 | 砍掉 v7 的 4 句自动轮播导语盒子（释放 ~140px，消灭跳动与说明书），主标题下横排 4 枚动词键：`⚡ 造一次死锁` / `📈 抓覆盖收缩` / `🔌 拔掉大模型` / `🛡 投掷恶意包`。点击即切换右侧演练台并**自动点火运行故障与自愈动画**！`align-items: start` + 演练台 ≤540px，`1280×800` 一镜尽收。 | `Home.vue` + 事件总线驱动 4 个 Lab 暴露 `trigger()` |
| **I3** | **实证台 4 Lab「视觉取代文字」瘦身 + 移动端 2×2 键帽** | Phase 2 | 删 2 行解释段改单行等宽铭牌；Lab 01 用 **1 行 Telemetry 遥测带**取代 4 张文字步骤卡；Lab 02 新增 `7.1% → 8.9% → 10.0%` 一键标尺切换；Lab 03 改为「**脱敏切面 \| 断路器闸刀**」左右双联并排（高度直降 42%）；Lab 04 单行 4 载荷芯片 + 4 闸门灯带；移动端 `<640px` Tab 改 **2×2 网格键帽**，根治 375px 截断。 | 改造 `EngineeringWorkbench.vue` 与 4 个 Lab 组件 |
| **I4** | **「极薄 44px 单行 X-Ray 反查条」+ 极简 Bento 卡片** | Phase 2 | X-Ray 默认收为 44px 单行（6 颗高频胶囊 + `全部 12 项 ▾`），点击才展开紧凑证据条并聚光灯高亮项目卡，滚动 <0.5 屏直达项目。4 张卡统一「1 标题 + 1 句 ≤24 字狠结论 + 3 组大数字 + 1 图 + `拆解 →` / `源码 ↗` + 右上角 `↻ 演练` 微章」，彻底删除大段 `points`。 | 改造 `TechXRay.vue`、`ProjectGallery.vue`、`tech-evidence.ts` |
| **I5** | **案卷页「10 秒裁决卡 + 4 视窗工程台 Tabs」+ Shiki 关键行高亮** | Phase 3 | 删重复 180 字概览段落，主内容从 5000px 瀑布流收拢为 **4 视窗切换台**（`01 核心难点` / `02 源码蓝图` / `03 分层架构` / `04 面试追问` + `通览展开`；锚点 `#challenge-N` 与打印自动定位/全展）；`CodeBlueprint` 新增构建时 `highlightLines` 高亮 2–3 行灵魂代码；`InterviewDrawer` 副行直接露 **≤18 字一句话结论（TL;DR）**；主图版与胶片带提至顶部裁决卡侧边/紧邻处。 | 扩展 `src/types/project.ts`、`src/utils/code-blueprint.ts`、`src/utils/content.ts` 与案卷组件 |
| **I6** | **开源页「8 模式状态机 × 越界注入器」双翼因果联动** | Phase 3 | 删净重复的第 6 节 Markdown；点击越界攻击按钮时，**上方状态机自动切至对应模式（如 `04 REVIEW`）并触发赤陶震动脉冲与闸门高亮**，真正演活“越界→当场拦停”；`AUDIT` 表收进可折叠抽屉；治理矩阵每格重写为 ≤28 字短句。 | 改造 `AiEngineering.vue`、`GuardrailTester.vue`、`ai-workflow.ts`、`ai-governance.ts` |
| **I7** | **简历页「Bold-First 扫读排版 + 30s 骨架高亮」+ 极简顶栏** | Phase 3 | 每条 Bullet 精炼至 ≤42 字并强制粗体机制锚点前置；联动 `useBriefMode` 一键把修饰语淡化至 25%，15 秒扫尽全部技术关键词；合并提示条为极简 1 行微标，工具栏清爽紧凑。 | 改造 `Resume.vue`、`src/content/resume/index.md` |
| **I8** | **关于页「单行 Git Diff 跃迁清单」+ 404「面试官速查终端」** | Phase 3 | 关于页删重复 3 段自述，时间轴重构为紧凑双栏 Diff（`- 瓶颈 ≤24 字` / `+ 跃迁 ≤28 字`），联系卡收敛为 1 行 3 入口（复制邮箱 / 复制 60 字电梯自荐 / 在线简历）；404 终端新增 **`tldr`**（3 秒打印 4 项硬核证据）、**`hire`**（一键复制联系包）、**`brief`**（开 30s 速审回首页），删净 3 处重复提醒。 | 改造 `About.vue`、`about-timeline.ts`、`about.md`、`self-promo.ts`、`NotFound.vue` |

### 2.3 全站减负量化目标对照表

| 页面 | v7 现状（估算 / 实测） | v8 目标 | 压缩幅度 |
|---|---|---|---|
| **首页（Hero + 演练台）** | 演练台高 ~950px，左侧含轮播导语+长提示 | 演练台 **≤ 540px**，左侧正文 **-45%+**，`1280×800` 一镜尽收 | 首屏高度 **-43%** / 文本 **-45%** |
| **首页（画廊 + X-Ray）** | 4 行常驻 X-Ray + 江南卡 8 层堆叠 | 44px 单行 X-Ray + 极简 4 卡（速审态收为 4 行雷达表） | 纵向高度 **-35%**（速审态 **-70%**） |
| **项目案卷页（单篇）** | Markdown 3,667–5,046 字符，页面高 ~5,000px | 默认视窗高度 **≤ 1,700px**，难点每项 ≤45 字 | 默认高度 **-66%** |
| **开源与 AI 护栏页** | 6 节共 ~6,000+ 可见字，末节大段复读 | 3 主模块 + 折叠审计表，总可见字 **≤ 2,700 字** | 可见字数 **-55%+** |
| **在线简历页** | Bullet 60–85 字/条，全览态无扫读锚点 | Bullet **≤ 42 字/条**，粗体锚点前置 + 30s 骨架淡化 | 阅读耗时 **-50%+** |
| **关于页** | 胶囊+3 段自述+长段落时间轴（80–120 字/侧） | 去重首部 + 单行 Diff（`- ≤24` / `+ ≤28`）+ 1 行联系卡 | 可见字数 **-50%+** |

---

## 3. 全站逐页面 × 逐按钮 × 逐句逐词优化总表

### A. 全局外壳与导航

| 文件 / 元素 | v7.0.0 现状 | v8.0 新文案与交互设计 |
|---|---|---|
| `index.html` `<title>` | `赖睿轩 · 可验证的 Java 后端与全栈工程台` | `赖睿轩 · 2027 春招 · Java 后端 / 全栈 / AI` |
| `index.html` `meta[description]` | 较长两句说明 | `赖睿轩（南昌大学 2027 届）。并发锁序、单事务一致性、3s AI 熔断与离线沙箱——30 秒速览，源码可验。` |
| `DefaultLayout.vue` Skip Link | `跳至正文内容` | `跳至正文` |
| `LogoMark.vue` | 墨炭方标 `L` + 角落松绿点 | 保留品牌符号；开启 `30s 速审` 时角标由深松绿切为暖铜高亮，形成细微模式反馈 |
| `NavBar.vue` `.nav__role` | `2027 春招 · 后端 / 全栈 / AI` | `2027 春招`（极致清爽，释放顶栏呼吸空间） |
| `NavBar.vue` 4 主链接 | `项目` / `开源` / `简历` / `关于` | 保留 2 字短标签；`aria-label` 精炼为 `项目案例` / `AI 护栏` / `在线简历` / `演进与联系` |
| `NavBar.vue` `LENS` 胶囊 | `LENS 全览` | 精简为 `视角：全览`（循环 `全览 / 后端 / AI`），`<980px` 收进 `CommandBar` |
| `NavBar.vue` **新增：`30s 速审` 拨动键** | 无 | 精密短开关 **`30s 速审`**（激活态显示 **`● 30s 速审`**，暖铜描边），绑定全局快捷键 `B` 与 `useBriefMode` |
| `NavBar.vue` 搜索按钮 | `Ctrl K`（Mac `⌘K`） | 保留，aria 精炼为 `检索（Ctrl K）` |
| `SoundToggle.vue` | 长提示文案 | `音效：关` / `音效：开`（默认严格静音） |
| `ThemeToggle.vue` | `暖纸浅色 → 炭黑深色 → 跟随系统` | `浅色` / `深色` / `系统`（title 仅写下一态，如 `切换为深色`） |
| `CommandBar.vue` 眉标 / 占位符 | `COMMAND & EVIDENCE PALETTE` / `搜页面、演练，或输入 SKIP LOCKED / Cholesky / Zip Slip...` | `COMMAND PALETTE` / `输入机制词 / 页面 / 演练...` |
| `CommandBar.vue` 新增命令 | 5 组 40+ 条 | `快捷操作` 组新增 **`切换 30s 速审模式 (B)`**；将 `复制 100 字自荐语` 升级为 **`复制 60 字电梯介绍`** |
| `CommandBar.vue` 空态 / 页脚 | 偏长提示句 | 空态：`未命中「…」。试试：SKIP LOCKED / LinUCB / Zip Slip / 简历`；页脚：`↑↓ 选择 · ↵ 直达 · ESC 退出 · B 速审` |
| `BackToTop.vue` | `返回顶部（当前阅读进度 XX%）` | `回到顶部 · XX%` |
| `Footer.vue` | 邮箱 + GitHub + 简历 + **重复的「复制 100 字自荐语」按钮** + 较长 Colophon | 移除底部重复自荐语按钮（保留在关于页联系卡与 CommandBar）；右区精简为 `构建 YYYY-MM-DD` / `↑ 顶` / `⌘/Ctrl K`；Colophon 更新为 **`Vue 3 · TS · 3 依赖 · v8.0`** |

### B. 首页与 4 象限实证台

| 组件 / 元素 | v7.0.0 现状 | v8.0 新文案与交互设计 |
|---|---|---|
| `Home.vue` 顶部徽章 | `赖睿轩 · 2027 届春招 · Java 后端 / 全栈 / AI 工程` | `赖睿轩 · 南昌大学 2027 届`（仅 1 行短铭牌） |
| `Home.vue` 主标题 `<h1>` | `写能扛并发、敢注入故障的 Java 后端。` | 默认推荐：**`写能扛并发、敢注入故障的 Java 后端。`**（§7 提供另外 2 个更大胆备选） |
| `Home.vue` 4 句自动轮播导语盒子 | 占 ~140px 高，含“点击句子或刻度 · 悬停暂停”“轮播/暂停” | **彻底删除**，替换为横向 **4 枚机械故障触发键**（点击即切 Tab 并**自动点火执行动画**）：<br>• `⚡ 造一次死锁`（`lock`）<br>• `📈 抓覆盖收缩`（`linucb`）<br>• `🔌 拔掉大模型`（`fallback`）<br>• `🛡 投掷恶意包`（`sandbox`） |
| `Home.vue` 履历速览条 | `南昌大学软件工程 · 2027.06 毕业 · 江南出行全栈实习 · CET-4 516 · 4 项真实交付` | `江南出行实习 · 4 项交付 · 源码可验`（学校届别已在徽章中，不重复） |
| `Home.vue` 3 个主 CTA | `阅览在线简历 →` / `GitHub 源码 ↗` / `复制邮箱 · 535304334@qq.com` | **`在线简历 →`** / **`GitHub ↗`** / **`复制邮箱`**（点击原位切换 `✓ 已复制`） |
| `EngineeringWorkbench.vue` 顶栏 & 标题 | `LAB 01–04 // LIVE INSTRUMENT` + `交互式机制演示` + `可注射故障的工程实证台` + 2 行说明 | 顶栏精简为 `LAB 01–04` + 状态灯；去掉多余眉标，标题 **`工程实证台`**，严格控高 **≤ 540px**；面板内 2 行描述改为**单行等宽约束铭牌**；底部注脚收束为 **`本地实时演算 · 零外网请求`** |
| **Lab 01** `LockOrderLab.vue` | 双按钮 + 长提示 + SVG + **底部 4 张大文字步骤卡** | 按钮：`反向加锁` / `统一锁序` / `注入抢单` / `复位`；铭牌：`先订单后司机 + SKIP LOCKED · 提交后再推 WS`；**删除底部 4 张步骤文字卡**，改为 **1 行动态等宽遥测带**（如 `T1 等待 driver:B ⇄ T2 等待 Order#102 · DEADLOCK`），SVG 节点自带状态微标 |
| **Lab 02** `LinucbLab.vue` | 3 α 按钮 + 混合开关 + 图表 + 长说明 | 铭牌：`72 万次离线仿真 · μ(墨炭) + α·σ(暖铜)`；新增 **`7.1% → 8.9% → 10.0%` 调优标尺**一键切三态对比，保留 `α` 与混合开关 |
| **Lab 03** `CircuitBreakerLab.vue` | **上下堆叠**（脱敏对比 + 开关 + 断路器 SVG），高度极高 | 改为**左右双联并排仪表盘**（`>640px` 左侧 4 字段脱敏滤镜 \| 右侧 SVG 物理断路器闸刀，`≤640px` 自动堆叠），高度直降 **42%**；按钮：`拔掉模型` / `发起推荐` / `复位`；铭牌：`仅传 4 字段 · 3s 超时无重试切本地` |
| **Lab 04** `OfflineSandboxLab.vue` | 4 载荷长卡 + 闸门管线 | 载荷按钮收为单行 4 枚短芯片：`ZIP Slip` / `50MB 炸弹` / `XXE 注入` / `5,909 合法题` + 4 闸门横向灯带 + 单行拦截码输出 |
| `TechXRay.vue` | 常驻 4 行大框 + 标题 + 长提示 | 默认收为 **44px 单行高频条**：6 颗高频胶囊（`Java 17` / `MySQL 8` / `Redis` / `DeepSeek` / `Vue 3` / `IndexedDB`）+ **`全部 12 项 ▾`**；点击胶囊才平滑展开紧凑证据条并聚光灯高亮项目卡 |
| `ProjectGallery.vue` 区块头 | 眉标 + 标题 + 2 行导语 + 印章 | 眉标 `02 // PROJECTS`，标题 **`四个真实交付`**，导语砍净为单行短句或省略（保留右侧精简印章 `04 交付 · 12 证据`） |
| `ProjectGallery.vue` **30s 速审态** | 无 | 当 `useBriefMode` 开启时，画廊切换为一屏 **4 行「决策雷达矩阵表」**：`项目` × `硬约束` × `核心机制` × `实测读数` × `操作（案卷 / 演练）` |
| `ProjectGallery.vue` 4 张卡片（完整态） | 江南卡 8 层堆叠（含 3 大段 `points`）；按钮 3 个 | **统一删掉 `bento-card__points`**：每张卡固定「1 标题 + 1 句 ≤24 字结论 + 3 组大数字 + 1 图 + 2 按钮（`拆解 →` / `源码 ↗`）+ 右上角 `↻ 演练` 微章」：<br>• 江南：`并发派单零死锁，班线防超卖，AI 3s 熔断。`（`3 端同仓` / `3s 降级` / `4 字段`）<br>• 自适应：`单事务跑 7 维 LinUCB，72 万次仿真纠偏。`（`72 万次` / `7.1%→8.9%` / `240+ 单测`）<br>• Love：`20 页 26 云函数，一套护栏管 9 个 AI 接口。`（`20 页面` / `26 云函数` / `9 AI 接口`）<br>• 离线：`双端同核零外网，4 层沙箱拦 6 类导入。`（`5,909 题` / `0 外链` / `~0.2s 冷启`） |

### C. 项目案卷页（4 大项目 + 5 组件 + 4 篇 Markdown）

| 组件 / 文件 | v7.0.0 现状 | v8.0 新文案与交互设计 |
|---|---|---|
| `ProjectDetail.vue` Rail | 标题 + 3 metrics + 6 项目录 + 4 按钮 | 精简为 sticky 轻量导航（`← 返回` / `↻ 演练` / `源码 ↗` + **`通览展开`** 切换键），移除与顶部裁决卡重复的 Rail metrics |
| `ProjectDetail.vue` 案卷头 | 编号 + 副标 + 3 条约束 + **下方重复的 180 字工程概览段落** | 升级为 **「10 秒裁决卡」**：左列（`CASE 01` + 标题 + ≤26 字副标题 + 3 条 ≤20 字约束胶囊），右列（紧邻嵌入主图版 `ProjectCover` 缩略预览 + 胶片切换条）；**删除重复的 180 字概览段落** |
| `ProjectDetail.vue` 主体结构 | 5000px 纵向 6 节瀑布流 | 重构为 **4 视窗工程台 Tabs**（`SlidingPill`）：`01 核心难点` / `02 源码蓝图` / `03 分层架构` / `04 面试追问`（点右上角 **`通览展开`** 一键铺开全部；深链 `#challenge-N` 自动切回 `01` 并展开闪烁；`@media print` 强制全量展开） |
| `ChallengeAccordion.vue` | 每项长句段落，标签偏长 | 标签精简为 **`问题`** / **`解法`** / **`结果`**；4 篇 `.md` 中每项压至 **≤ 45 字**（粗体关键词前置），右上角图标保留轻量复制链接按钮 |
| `CodeBlueprint.vue` & `code-blueprint.ts` | 构建时 Shiki 无重点行高亮 | 新增可选字段 **`highlightLines?: number[]`**，构建时为每段代码的 **2–3 行灵魂逻辑**加左侧暖铜/松绿高亮标条与微底色，3 秒抓住重点 |
| `InterviewDrawer.vue` | 默认收起只露问题，点开才见长答案 | 新增可选字段 **`tldr?: string`**（≤18 字一句话结论），直接显示在折页问题下方副行！点开才展开精炼答法与诚实边界 |
| `ProjectCover.vue` | 独立占据底部一整个长 section | 移至顶部裁决卡侧边/紧邻处，默认展示紧凑高清主图 + 下方极细 3 帧胶片带；点击弹出灯箱支持 `100% / 200%` 缩放与 `←/→` |
| `ArchitectureDiagram.vue` | 按钮 `演示正常链路` / `故障注入视角` | 按钮简短有力：**`正常脉冲`** / **`故障注入`**；节点解说压缩为单行等宽微字 |

#### 四篇案卷精炼副标题（≤26 字）与 `highlightLines` / `tldr` 规划

- **`jiangnan-travel`（`CASE 01` · `lock`）**
  - 副标题：`并发抢单零死锁，三端隔离防超卖，AI 3s 熔断。`
  - `highlightLines`：`DispatchService.java` 锁序与 `afterCommit` 3 行；`DriverMapper.sql` 的 `FOR UPDATE SKIP LOCKED` 1 行。
  - 3 条追问 `tldr`：`单库同事务边界，比 Redis 锁更简单。` / `commit 后推仍可能丢，暂缺 Outbox 补偿。` / `旁路推荐不重试，3s 超时保订票主流程。`
- **`adaptive-quiz-system`（`CASE 02` · `linucb`）**
  - 副标题：`单事务提交 7 维 LinUCB，72 万次仿真纠偏。`
  - `highlightLines`：`V2__one_active_session.sql` 两条 `UNIQUE KEY`；`PracticeTransactionService.java` 幂等与 `updateInProcess` 行。
  - 3 条追问 `tldr`：`7×7 求解很轻，优先消灭跨服务事务撕裂。` / `并发不变量交 InnoDB，Redis 防不住窗口期。` / `抓出覆盖收缩本身就是实验核心价值。`
- **`love-letter`（`CASE 03` · `fallback`）**
  - 副标题：`20 页 26 云函数，一套护栏管 9 个 AI 接口。`
  - `highlightLines`：`deepseek.js` 限流 / 白名单 / `msgSecCheck` / `<user_input>` 4 行。
  - 3 条追问 `tldr`：`双人各自视角删，只隐藏操作者记录。` / `分隔符降风险非绝对防注入，未做红队压测。` / `下一步集中补统一超时、重试上限与告警。`
- **`interactive-quiz-system`（`CASE 04` · `sandbox`）**
  - 副标题：`双端同核零外网，4 层沙箱拦 6 类不可信导入。`
  - `highlightLines`：`archive.js` 穿越判断与白名单；`limits.js` 2MB / 8MB 拦截行。
  - 3 条追问 `tldr`：`逻辑零分叉、包体更小；代价是宿主兜底差异。` / `回溯正则遇恶意输入会指数级卡死主线程。` / `开发机万题压测，Android 真机跨端待补。`

### D. 在线简历页

| 元素 / 文件 | v7.0.0 现状 | v8.0 新文案与交互设计 |
|---|---|---|
| `Resume.vue` 顶栏工具栏 | `← 返回实证台` + 3 视角 + `复制纯文本简历` + `复制邮箱` + `导出 A4 简历 PDF` | 精简紧凑：**`← 首页`** + 视角胶囊 + **`30s 骨架`**（联动 `useBriefMode`）+ **`复制纯文本`** + **`导出 PDF`**（移除与页头邮箱重复的按钮，邮箱点击直接复制并弹出轻 Toast） |
| `Resume.vue` 提示条 | 长句统计提示 | 极简 1 行微标：`后端视角 · 21 处高亮`（速审开启时追加 `· 修饰语已降噪`） |
| `src/content/resume/index.md` | 每条 Bullet 60–85 字 | 全部精炼至 **≤ 42 字**，强制 **Bold-First** 粗体前置（示例：v7 78 字长句 `重构接单与派单的并发链路：在事务内统一“先订单后司机”加锁顺序，配合 MySQL 8 SKIP LOCKED 筛选空闲司机，并把 WebSocket 状态推送延后至事务提交后…` → v8 38 字 **`消除死锁与虚假推送**：统一先订单后司机锁序 + SKIP LOCKED，提交后再推 WS。`），100% 保留真实机制与数字 |

### E. 开源与 AI 护栏页

| 元素 / 文件 | v7.0.0 现状 | v8.0 新文案与交互设计 |
|---|---|---|
| `AiEngineering.vue` 页面结构 | 6 节超 6,000 字，末节 Markdown 复读前文 | **删除重复第 6 节 Markdown**，收敛为干净的 3 主模块：`01 两个开源 Skill`（极简凭证卡）→ `02 状态机 × 越界联动作战台`（8 模式轨道 + 注入器合并联动）→ `03 治理矩阵与语料 Diff` |
| `GuardrailTester.vue` | 3 攻击按钮与上方状态机无联动 | 按钮精炼短词：**`让 REVIEW 改稿`** / **`让 FORMAT 改结论`** / **`跳 AUDIT 报完成`**；点击时**通过事件驱动上方状态机自动跳到对应模式（`04` / `06` / `07`）并触发信号赤陶震动脉冲 + 高亮被撞闸门条** |
| `AUDIT` 核对表 | 常驻占屏大表 | 收进 **`07 AUDIT 核对表 ▾`** 折叠抽屉（点模式 `07` 或标题按钮展开） |
| `ai-governance.ts` 治理矩阵 | 8 个单元格偏长 | 每格重写为 **≤ 28 字关键词短句**，去掉冗余连接词，保留公开仓库未披露参数的诚实边界标注 |
| `CorpusDiffCard.vue` | 保留虚构声明 + 三列卡片 | 精炼引文与注脚（减字 35%），继续显著保留 `虚构示例` 声明 |

### F. 关于页

| 元素 / 文件 | v7.0.0 现状 | v8.0 新文案与交互设计 |
|---|---|---|
| `About.vue` 首部 | 胶囊 + **3 段复读 Markdown 正文** | **删除复读 3 段正文**，仅保留 `EVOLUTION` 眉标 + **`工程演进与原则`** + 一行副标 + 4 枚精简胶囊（`南昌大学 · 2027 届` / `Java 后端 · 全栈 · AI` / `江南出行实习` / `2005.08`） |
| `about-timeline.ts` 时间轴 | `- 瓶颈` / `+ 跃迁` 各 80–120 字 | 压缩为超利落单行 Diff：**`- 瓶颈` ≤ 24 字**，**`+ 跃迁` ≤ 28 字**；默认展开最新 1 条，保留 `全部展开` / `仅看最新` |
| `personal/about.md` 3 条信条 | 描述各 55–70 字 | 每条压至 **≤ 34 字**，保留 `真实出处 →` 微链接 |
| `self-promo.ts` & 联系卡 | 100 字自荐语 + 标题 + 说明 + 2 按钮 + 3 行渠道 | 升级为 **60 字电梯自荐语**（一气呵成直击核心事实）；联系卡收敛为极简 **1 行 3 入口**（`复制邮箱` / `复制 60 字自荐` / `在线简历 →`），零重复 |

### G. 404 诊断终端页

| 元素 / 文件 | v7.0.0 现状 | v8.0 新文案与交互设计 |
|---|---|---|
| `NotFound.vue` 说明与按钮 | Hero + 提示行 + 推荐区 + 页脚 **3 处重复提醒 Ctrl K / help** | 删除重复提醒；主按钮 **`返回实证台`** / **`全局检索`** |
| `NotFound.vue` 终端命令 | `help` / `ls` / `open` / `demo` / `clear` | 新增面向面试官的 3 条神级命令：<br>• **`tldr`**：3 秒在终端打印赖睿轩 4 项硬核证据摘要<br>• **`hire`**：一键复制邮箱 + 60 字电梯自荐语<br>• **`brief`**：开启 `30s 速审模式` 并跳回首页 |
| `NotFound.vue` 快捷指令芯片 | `help` / `ls` / `demo lock` | **`tldr`** / **`demo lock`** / **`ls`** / **`hire`** |

---

## 4. 三阶段详细实施路线图

> **执行原则**：严格按 **Phase 0 → Phase 1 → Phase 2 → Phase 3** 顺序执行；每阶段完成后运行对应验证、呈现可体验检查点，仅在本地创建原子提交，**绝不自动 `git push`**。

### Phase 0 · 安全恢复点与独立开发分支

- **目标**：锁定 `v7.0.0` 可回滚点，严禁直接在 `master` 施工。
- **操作**：
  1. `git status --short --branch` 确认工作区干净、`HEAD` 为 `b49a626`。
  2. `git tag v7.0-backup b49a626`
  3. `git checkout -b feat/v8-kinetic-dossier`
- **检查点**：分支切换完成，`v7.0-backup` 随时可安全回退。

### Phase 1 · 「30s 速审模式」内核 × 精密去噪外壳 × 排版与令牌精修

- **前置依赖**：Phase 0 完成。
- **精确文件清单**：
  - 新建：`src/composables/useBriefMode.ts`
  - 修改：`src/styles/tokens.css`、`src/styles/global.css`、`index.html`、`src/data/self-promo.ts`、`src/data/command-index.ts`、`src/components/common/{LogoMark,NavBar,CommandBar,Footer,SoundToggle,ThemeToggle,BackToTop}.vue`
- **核心改动**：
  - 实现 `useBriefMode` 单例：`localStorage('site-brief')` + URL `?mode=brief` 双向同步 + 全局快捷键 `B`（输入框/文本域聚焦时自动忽略）；
  - 顶栏接入精密 `30s 速审` 拨动键，精简 `.nav__role` 与各按钮微文案；
  - `LogoMark` 在速审开启态切暖铜角标；
  - `CommandBar` 接入速审切换与 60 字电梯介绍；
  - `Footer` 移除重复自荐语按钮并更新 Colophon 为 `Vue 3 · TS · 3 依赖 · v8.0`。
- **实物可体验检查点**：任意页面按 `B` 或点顶栏 `30s 速审` 即时切换并持久化、刷新保留；主包 gzip 零膨胀。
- **验证命令**：`npm run typecheck && npm run build`
- **本地提交建议**：`feat(v8-p1): express brief mode composable, decluttered shell and 60-char elevator pitch`

### Phase 2 · 首屏一镜定胜负 × 双联瘦身实证台 × 单行 X-Ray × 极简 Bento & 30s 雷达表

- **前置依赖**：Phase 1 完成。
- **精确文件清单**：
  - 修改：`src/pages/Home.vue`、`src/components/home/EngineeringWorkbench.vue`、`src/components/home/workbench/{LockOrderLab,LinucbLab,CircuitBreakerLab,OfflineSandboxLab}.vue`、`src/components/home/ProjectGallery.vue`、`src/components/home/TechXRay.vue`、`src/data/tech-evidence.ts`
- **核心改动**：
  - Hero 删轮播导语盒子，换 4 枚机械故障触发键（点击即切 Tab + 自动点火演示动画），`.hero__grid` 改 `align-items: start`；
  - 演练台瘦身控高 **≤ 540px**：单行约束铭牌 + Lab 01 单行 Telemetry 遥测带 + Lab 02 调优标尺 + Lab 03 左右双联并排 + Lab 04 单行载荷芯片 + `<640px` 移动端 2×2 键帽；
  - X-Ray 默认收为 44px 单行高频条（6 颗 + `全部 12 项 ▾`）；
  - 项目卡片删除 `bento-card__points`，统一极简结构；接入 `useBriefMode` 在速审态渲染一屏 4 行「决策雷达矩阵表」。
- **实物可体验检查点**：`1280×800` 一镜完整框住 Hero 与完整演练台；点 4 枚触发键立刻看到动态故障演练；375px 移动端 2×2 键帽零截断；按 `B` 首页秒切 4 行决策雷达表。
- **验证命令**：`npm run typecheck && npm run build` + Playwright 实景截图核查（1280×800 首屏、375 移动端、Lab 01–04、速审雷达态）。
- **本地提交建议**：`feat(v8-p2): above-the-fold hero triggers, dual-pane labs, 44px xray bar and express radar table`

### Phase 3 · 4 视窗案卷台 × 联动作战开源页 × Bold-First 简历 × 紧凑关于与 404 × v8 门禁与文档收口

- **前置依赖**：Phase 2 完成。
- **精确文件清单**：
  - 类型与构建管道：`src/types/project.ts`、`src/utils/code-blueprint.ts`、`src/utils/content.ts`
  - 案卷页与内容：`src/content/projects/{jiangnan-travel,adaptive-quiz-system,love-letter,interactive-quiz-system}.md`、`src/pages/ProjectDetail.vue`、`src/components/project/{ChallengeAccordion,CodeBlueprint,InterviewDrawer,ProjectCover,ArchitectureDiagram}.vue`
  - 简历页：`src/pages/Resume.vue`、`src/content/resume/index.md`
  - 开源页：`src/pages/AiEngineering.vue`、`src/components/ai/{GuardrailTester,CorpusDiffCard}.vue`、`src/data/{ai-workflow,ai-governance}.ts`、`src/content/ai-engineering/index.md`
  - 关于与 404：`src/pages/About.vue`、`src/data/about-timeline.ts`、`src/content/personal/about.md`、`src/pages/NotFound.vue`
  - 资产、门禁与文档：`generate-og-image.mjs`、`public/og-image.png`、`package.json`（升至 `8.0.0`）、`release-gate-v8.mjs`（新建，保留 v6/v7 门禁不删）、`README.md`、`ARCHITECTURE.md`、`HANDOFF.md`、`CHANGELOG.md`、`AI_RULES.md`、`docs/design-system.md`
- **核心改动**：
  - 案卷页实施 10s 裁决卡 + 4 视窗 Tabs + `通览展开` + `highlightLines` + `tldr`；
  - 开源页删第 6 节复读，打通攻击按钮 → 状态机自动跳转脉冲高亮，`AUDIT` 折叠，治理矩阵短句化；
  - 简历页全量 Bold-First 短句化（≤42 字）+ 速审骨架淡化 + A4 深色打印复验；
  - 关于页删复读 3 段正文 + 单行 Diff + 1 行联系卡；404 新增 `tldr` / `hire` / `brief`；
  - 新建 `release-gate-v8.mjs`（含字数预算上限、演练台高度上限、30s 速审、状态机联动、多视口零溢出、深色打印 PDF 等全量断言）并同步 `package.json` `test` 指向。
- **实物可体验检查点**：全站 6 路由明显变轻、变快、变狠；每一处长文都已压缩或分层折叠；`release-gate-v8.mjs` 全绿且 `og-image.png` 同步为 v8.0。
- **验证命令**：`npm run typecheck && npm run build && npm run og && node release-gate-v8.mjs`
- **本地提交建议**：`release(v8.0.0): kinetic 30s dossier, linked guardrails, bold-first resume and v8 gate`

---

## 5. 风险识别、降级与阻塞分流矩阵

| 风险 | 概率 | 影响 | 预防与回退方案 |
|---|---|---|---|
| 过度删字导致丢失真实技术细节或诚实边界 | 中 | 高 | 严格执行「只删重复与废话，绝不删真实机制与未验证边界」；完整内容保留在 4 视窗/折叠抽屉/完整态下，速审态只做密度分层。 |
| 案卷页 4 视窗 Tab 影响 `#challenge-N` 深链、SEO 或打印 | 中 | 高 | 深链监听自动切回对应视窗并展开闪烁；`@media print` 强制渲染全部 4 视窗为白底黑字连续文档。 |
| Lab 03 左右双联并排在 375px 窄屏挤压或溢出 | 中 | 中 | `≤640px` 自动退回单列堆叠并压缩代码字号与行宽，确保 375px 零横向溢出。 |
| `release-gate-v7.mjs` 与新文案/结构不兼容 | 高 | 中 | **严禁篡改 `release-gate-v6.mjs` / `release-gate-v7.mjs`**，保留作历史基线；新建 `release-gate-v8.mjs` 作为 v8 权威门禁并新增字数与高度预算断言。 |
| 首页主包 gzip 突破 60 KB 红线 | 低 | 中 | `useBriefMode`、故障触发键与雷达表全部纯原生 Vue/CSS 实现，零新依赖；Shiki 蓝图继续留在异步路由分包 `virtual:project-detail`。 |
| 本地构建或 Playwright 沙箱权限受限 | 低 | 中 | 遇到环境限制如实标 `BLOCKED` 并提供可复现命令，绝不伪造 PASS 结果。 |

---

## 6. 验收总标准（Definition of Done · v8.0）

- [ ] `npm run typecheck` 0 错误、`npm run build` 成功、首页主包 gzip **≤ 60 KB**。
- [ ] `package.json` 运行时依赖仍严格为 3 项（`vue`、`vue-router`、`lucide-vue-next`）；零外部 CDN。
- [ ] 源码零禁词（无“考研 / 408 / 复试导师”、无“赋能 / 极致 / 打造 / 颠覆”、无蓝紫渐变/玻璃拟态/粒子/霓虹光晕）且清除“说明书式废话”。
- [ ] **全站 `useBriefMode` 生效**：顶栏开关、快捷键 `B`、`?mode=brief` 与 `localStorage('site-brief')` 同步且刷新保留。
- [ ] **首页一镜定胜负**：`1280×800` 首屏一镜框住 Hero 与完整演练台（演练台高度 **≤ 540px**）。
- [ ] **4 枚机械故障触发键**：点击即切换右侧演练台并自动点火运行对应演示动画。
- [ ] **移动端 375px 零截断**：4 Lab Tab 以 2×2 网格键帽呈现，全站 4 视口（375/768/1280/1440）零横向溢出。
- [ ] **单行 X-Ray 与极简卡片**：X-Ray 默认高度 ≤ 48px；项目卡无 `bento-card__points` 大段列表；速审态渲染 4 行决策雷达矩阵表。
- [ ] **案卷页 4 视窗与高亮**：默认首屏高度 **≤ 1,700px**，4 视窗切换流畅，`通览展开` / `#challenge-N` 深链 / 打印全展均正常；`highlightLines` 与追问 `tldr` 渲染正确。
- [ ] **开源页因果联动**：点击越界攻击按钮自动驱动上方 8 模式状态机跳转对应模式并触发赤陶脉冲；`AUDIT` 折叠，末节重复 Markdown 已清除，总可见字数压减 ≥ 55%。
- [ ] **简历页 Bold-First 与打印**：每条 Bullet ≤ 42 字且粗体锚点前置；速审骨架模式生效；深色主题 A4 打印 PDF 白底黑字、零隐形字。
- [ ] **关于页与 404**：关于页无重复正文、Diff `- ≤24 / + ≤28 字`、1 行联系卡含 60 字电梯自荐；404 终端支持 `tldr` / `hire` / `brief`。
- [ ] **OG 图与文档同步**：`public/og-image.png` 与版本号升级为 `8.0.0`，全套文档同步。
- [ ] **`release-gate-v8.mjs` 全绿**：0 FAIL / 0 BLOCKED（若遇沙箱限制须如实记录）。

---

## 7. 待你拍板的 4 个关键决策与执行授权确认

| # | 决策项 | 推荐方案（默认） | 备选方案 |
|---|---|---|---|
| **1** | **首页主标题风格** | **A（推荐）**：`写能扛并发、敢注入故障的 Java 后端。`（稳重有锋芒，保留已验证的强识别句式） | **B**：`先锁边界，再写并发。`（8 字极简冲击）<br>**C**：`别只看简历——现场造个死锁试试。`（极致出奇互动向） |
| **2** | **「30s 速审模式」默认状态** | **A（推荐）**：默认关闭完整态，首屏与顶栏显眼一键开启（兼顾完整互动震撼与随时极速扫读） | **B**：首次访问默认开启 30s 速审，点一下展开完整案卷 |
| **3** | **项目案卷页主体交互** | **A（推荐）**：4 视窗工程台 Tabs + 右上角「通览展开」+ 深链与打印自动全展 | **B**：保留纵向手风琴流，仅大幅砍字 |
| **4** | **执行授权范围** | 批准后严格按 **Phase 0（打 `v7.0-backup` + 建分支 `feat/v8-kinetic-dossier`）→ Phase 1 → Phase 2 → Phase 3** 顺序执行；每阶段验收汇报并做本地原子提交，**绝不自动 `git push`**，由你审查后决定合并与上线。 | — |
