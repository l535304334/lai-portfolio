# Portfolio v7.0 全面创新优化计划书 — «Atelier Instrument · 精密工程实证台»

> **文档状态**：草案待批（本轮仅生成计划文档，未修改任何源码、配置或 Git 状态）
> **编制日期**：2026-12-27
> **基线快照**：`master` @ `6dde565`（v6.0.0，「可触摸的工程工作台」，门禁 683/683 通过；现有备份标签 `v5.1-pre-v6-backup`、`v4.0-backup`）
> **目标范围**：全站 **6 大路由 × 全部组件 × 每一个按钮 × 每一句话 × 每一个词**，分 **Phase 0（安全备份）+ Phase 1 / Phase 2 / Phase 3** 全量推进

---

## 0. 文档元信息与不可突破底线（硬宪法）

### 0.1 核心定位

- **版本代号**：**Portfolio v7.0 — «Atelier Instrument · 精密工程实证台»**
- **受众与目标**：面向 **2027 届春招**（Java 后端 / 全栈开发 / AI 应用落地），让技术面试官、架构师与 HR 在首屏 3 秒内被精密质感震撼，在 30 秒内亲手触发死锁/熔断/沙箱拦截，在 3 分钟内核对完每一项工程证据并记住「赖睿轩」。
- **一句话总纲**：**不是一份被排版的简历，而是一台可上手拆解、可注入故障、可核对证据的精密工程仪器。**

### 0.2 五条不可突破底线

| 维度 | 硬性约束 |
|---|---|
| **定位与真实性** | 聚焦 **2027 届春招**；所有指标、测试数、代码机制、仿真数据与未验证边界必须来自真实 GitHub 仓库证据，严禁虚构性能或线上指标。**全面禁止**出现“考研 / 408 / 复试导师”表述。 |
| **隐私与安全红线** | 公开联系方式仅沿用 `535304334@qq.com` 与 `github.com/l535304334`；禁止提交密钥、Token、手机号、学号、真实用户隐私或未脱敏实习材料。 |
| **技术依赖红线** | 运行时依赖严格上限 **3 个**：`vue`、`vue-router`、`lucide-vue-next`。0 UI 框架、0 CSS 框架、0 Pinia/Vuex、0 动画库、0 运行时 Markdown/Shiki 解析、0 外部音视频/图标 CDN。一切仪器动效、SVG 图表、声学反馈全部原生 CSS / SVG / Web Audio 实现。 |
| **视觉与文案红线** | 延续并升维 **Warm Stone × Charcoal Ink × Deep Forest Pine** 暖石出版物与精密仪器体系。**严禁**蓝紫渐变、玻璃拟态发光边框、粒子连线、霓虹光晕、悬浮光球。**严禁**“赋能 / 极致 / 打造 / 颠覆 / 闭环生态 / 深度融合”等 AI 模板空话。 |
| **无障碍、打印与静音** | 375 / 768 / 1280 / 1440 零横向溢出；全站正文与交互对比度 ≥ WCAG AA（4.5:1 / 大字 3:1）；完整支持 `prefers-reduced-motion`；深色主题 A4 打印强制白底黑字、不丢高亮/淡化内容；微触感音效默认严格静音（`localStorage('site-sound')`）。 |

---

## 1. v6.0.0 现状深度诊断（逐页代码与截图实审）

基于当前工作区源码与 `test-results/v6/*.png` 实景截图审查，识别出 **10 项真实痛点**——这正是 v7.0 要彻底打破天花板、拉开代差的地方：

| # | 痛点摘要 | 证据定位 | 影响与 v7.0 破局方向 |
|---|---|---|---|
| **D1** | **首屏气场与视觉锚点偏克制** | `src/pages/Home.vue` | `hero__title` 上限仅 `2.1rem`（33.6px），1280px 宽屏下主标题与右侧演练台权重接近，缺少一眼锁焦的出版物大标题张力；3.2s 轮换导语无悬停暂停、无进度条、无手动切换点，文案换长短行易轻微跳动。 |
| **D2** | **演练台偏“文本表格感”，且缺第 4 个项目** | `src/components/home/EngineeringWorkbench.vue` | `01 并发锁序` 目前是 4 列纯文字卡，缺少直观的有向等待死锁环（Lock-Wait Graph）与行锁槽位动态演示；`02 LinUCB` 缺少 `μ + α·σ` 置信上界分解与 Random/Weakest-first 基线虚线；`03 AI 3s 熔断` 缺少 4 字段隐私脱敏现场滤镜与物理断路器跳闸态；且第 4 个项目 `interactive-quiz-system`（离线安全沙箱）**没有专属演练场景**。 |
| **D3** | **首页项目卡片指标重复渲染 2 次** | `src/components/home/ProjectGallery.vue` | 每张卡先渲染大字 `bento-card__stats`，紧接着下面又渲染一遍 `project.metrics` 键值对列表（如 `72 万次决策`、`3s 超时`、`20 页面`、`~0.2s` 重复出现），冗余占用约 30% 纵向空间；第 4 张卡全宽横排与第 1 张企业实习旗舰卡节奏冲突。 |
| **D4** | **X-Ray 聚光灯空态与深链偏浅** | `src/components/home/TechXRay.vue` | 未选中时仍显示“已点亮 0 个关联项目”和常显“重置聚光灯”按钮，产生无效噪音；选中后仅在卡片角标贴微标，缺少面板内「证据索引单」以及直达对应项目**具体难点**的跳转锚点。 |
| **D5** | **项目详情页图表堆叠过长，缺代码蓝图与追问** | `src/pages/ProjectDetail.vue`、`ProjectCover.vue` | 3 张大图垂直平铺占用近 2000px 滚动高度才到架构图；仓库已内置构建时 `shiki`，却未在详情页呈现 SQL 锁序、生成列唯一索引 DDL、BusAgent 边界伪代码、沙箱拦截规则等核心原件；缺少面向面试官的“现场追问 Q&A”与一键跳转演练台复现按钮。 |
| **D6** | **简历页缺少实用纯文本导出与全站视角联动** | `src/pages/Resume.vue` | 三态透视器（`full / backend / ai`）仅限简历单页，未与首页或命令面板全局联动；缺少 HR / 微信 / ATS 投递刚需的「复制纯文本简历」；项目条目只有 `源码` 外链，缺少直达站内案例拆解与在线演练的 `.no-print` 入口。 |
| **D7** | **开源页 8 模式挤成一行，护栏不可亲手试破** | `src/pages/AiEngineering.vue` | 桌面端 8 列单行偏窄，文字折行与箭头紧凑；`academic-report-workflow-skill` 核心卖点是“硬性禁区 + 故障注入测试”，但没有可点击的“越界操作拦截模拟器”；`literary-corpus-review-skill` 只有静态卡，缺少“原命题 → 反例 → 修订留痕”对比可视化。 |
| **D8** | **关于页联系区信息重复 3 次，时间轴缺 Diff 感** | `src/pages/About.vue` | 联系卡内邮箱出现 3 次、GitHub 与简历各出现 2 次；时间轴缺少 Git Diff（`- 瓶颈` / `+ 跃迁`）的鲜明工程视觉与一键全部展开；缺少给内推人/面试官用的「复制 100 字自荐语」按钮。 |
| **D9** | **404 诊断终端只是只读 `<pre>`** | `src/pages/NotFound.vue` | `$ curl -i` 很有创意，但访客无法在终端里亲手敲命令或关键词实时诊断，交互潜力只释放了 30%。 |
| **D10** | **壳层数据过期 & 搜索浅 & 微文案平淡** | `Footer.vue`、`CommandBar.vue`、`NavBar.vue`、各 `.md` | `Footer.vue` Colophon 仍写过时的 `219+ 门禁`（v6.0.0 实际已是 `683`）；`CommandBar` 只匹配 15 条标题，搜索 `SKIP LOCKED`、`Cholesky`、`Zip Slip`、`msgSecCheck`、`SHA-256` 等硬核技术词零命中；部分按钮（`打开在线简历`、`拆解项目`、`回到首页`、`打开`）仍有普通模板感。 |

---

## 2. v7.0 品牌与创新总纲：«Atelier Instrument · 精密工程实证台»

### 2.1 视觉与材质语言升维

- **设计隐喻**：瑞士制表作坊与老式纸面实验台——每一块容器是一块装裱好的纸质图纸，每一枚控制器是一枚带行程刻度的机械开关，每一条数字是经过实测盖章的实验读数。
- **色彩令牌扩展**（`src/styles/tokens.css`，保持 60-30-10 纪律，全通过 WCAG AA 校验）：

| 语义角色 | 浅色模式（Light） | 深色模式（Dark） | 唯一用途 |
|---|---|---|---|
| **画布 / 纸面（60%）** | `#f3efe8` / `#fcfbf8` / `#eae4d9` | `#131311` / `#1b1a17` / `#25231f` | 暖石灰底、暖纸白卡片、仪器沉槽 |
| **墨炭结构（30%）** | `#191815` / `#494640` / `#615c54` | `#f3efe8` / `#c6c0b5` / `#9f988c` | 主标题、实心主按钮、刻度线与文字层级 |
| **深松石绿（主仪标）** | `#1e4e3d`（底 `rgba(30,78,61,0.08)`） | `#6eb89b`（底 `rgba(110,184,155,0.12)`） | 链接、激活态、事务提交、通过校验、Diff `+` |
| **暖铜仪标 Warm Brass（新增）** | `#8a5a18`（底 `rgba(138,90,24,0.09)`，对 `#fcfbf8` ≥5.4:1） | `#dfb05c`（底 `rgba(223,176,92,0.13)`，对 `#1b1a17` ≥8.8:1） | 排队等待、`α·σ` 探索红利、实验基线、企业徽标、刻度编号 |
| **信号赤陶 Signal Terracotta（新增沿用）** | `#9a3f2f`（底 `rgba(154,63,47,0.10)`） | `#e08a76`（底 `rgba(224,138,118,0.12)`） | 死锁闭环、3s 熔断跳闸、安全沙箱拦截、Agent 越界阻断、Diff `-` |

- **纯 CSS 精密仪器细节（零图片、零外部资源）**：
  - **纸面工程坐标点阵**：仅用在 `.workbench__stage`、`.cover-stage`、`.arch__canvas` 等仪器视口内部（`radial-gradient` 1px 极淡点阵，透明度 ≤0.14），绝不铺满全站背景。
  - **四角精密定位十字标（Corner Registration Marks）**：在实证台、图版框架、代码蓝图容器的四角以 CSS `::before / ::after` 绘制 6px 极细发丝角标，形成一眼识别的“图纸/仪表盘”品牌符号。
  - **机械微触感按钮**：1px 顶边内高光 + 按下 `translateY(1px) scale(0.985)` 行程反馈（reduced-motion 自动禁用）；状态灯仅允许静态实心/呼吸度极低的单色仪标，禁用霓虹发光。
  - **等宽编号规范**：统一 `SPEC // 01`、`FIG. 01`、`GATE 04`、`LAB 01–04` 与 `tabular-nums`，所有读数纵列严丝合缝对齐。
  - **印刷级字阶**：Hero 主标题流体放大至 `clamp(2.15rem, 1.45rem + 2.5vw, 3.15rem)`，行高 `1.14`，中文负字距收敛在 `-0.025em`，形成强烈视觉重心。

### 2.2 七大「出奇制胜」记忆点总览

| # | 创新模块 | 所属阶段 | 访客为什么会铭记 | 零依赖实现方式 |
|---|---|---|---|---|
| **I1** | **全站联动「面试官视角 Role Lens」** | Phase 1 | 一键切换「全览 / Java 后端 / 全栈 · AI」，顶栏、首页证据标签、命令面板与简历透视器实时同步——面试官只看他关心的那一半，体验惊艳且克制。 | 新建 `useRoleLens.ts` 单例 + `localStorage('site-lens')` + URL `?lens=` 双向同步 |
| **I2** | **Command Palette v7 技术证据全文索引** | Phase 1 | 按 `Ctrl K` 输入 `SKIP LOCKED`、`Cholesky`、`Zip Slip`、`msgSecCheck`、`生成列`、`SHA-256`，直接穿透到对应项目的**具体难点**或**现场演练台**。 | 构建静态索引 `src/data/command-index.ts`（28+ 技术词条，零运行时解析） |
| **I3** | **首屏 4 象限「活体工程实证台」** | Phase 2 | 不止讲原理，现场动手造死锁（看 SVG 红环闭合）、调 α 看 `μ+α·σ` 与基线虚线、触发 3.0s 物理断路器、**亲手投掷 4 类恶意载荷看离线沙箱逐层拦截**。 | 拆分为 4 个高内聚子组件 + 原生 SVG + Web Audio 机械音色 |
| **I4** | **去重 Bento 画廊 + X-Ray 证据反查雷达** | Phase 2 | 零重复指标、版面呼吸感大幅提升；点任意技术胶囊展开「证据索引单」，每行直接写明证据机制并一键跳到详情页对应 `#challenge-N` 难点。 | 升级 `ProjectGallery.vue` / `TechXRay.vue` / `tech-evidence.ts` |
| **I5** | **项目案卷「Shiki 代码蓝图 + 面试官现场追问 + 架构故障注入 + 胶片带」** | Phase 3 | 既有构建时语法高亮的真实机制原件（SQL 锁序 / DDL / BusAgent 规则 / 沙箱白名单），又有 2–3 条高难度面试追问翻卡、架构图「故障注入模式」，大图收拢为胶片带不拖沓。 | 扩展可选 frontmatter + 构建时 `renderMarkdown`/Shiki + `InterviewDrawer.vue` |
| **I6** | **开源页「越界故障注入器」+ 语料命题修订 Diff 卡** | Phase 3 | 按钮直接叫「试试破坏护栏」：点击让 Agent 尝试改稿 / 改结论 / 虚报通过，立即亮信号赤陶灯并弹出拦截日志与对应闸门规则；语料卡展示“旧命题 → 新反例 → 留痕修订”。 | `AiEngineering.vue` 扩展交互面板 + 零依赖状态机日志 |
| **I7** | **简历「一键复制 ATS/微信纯文本」+ 404「可输入诊断终端」+ 关于页「Git Diff 编年史」** | Phase 3 | 简历解决 HR 真实刚需；404 允许访客敲 `help` / `ls` / `open` / `demo` / 任意关键词实时路由；关于页像读 `git log -p` 一样看四年技术跃迁，并可一键复制 100 字内推自荐语。 | 纯前端模板生成 + 剪贴板降级 + 命令解析器 |

---

## 3. 全站逐页面 × 逐按钮 × 逐句逐词优化总表

> **说明**：表内「保留事实约束」处所有数字与事实严格忠实于当前 Git 仓库；凡涉及新文案均剔除空泛形容词，做到**动词锐利、机制具体、语气克制有锐度**。

### A. 全局外壳与导航

| 组件 / 文件 | 元素 / 按钮 / 文案 | v6.0.0 现状 | v7.0 新文案与交互设计 |
|---|---|---|---|
| `index.html` | `<title>` | `赖睿轩 · Java 后端 / 全栈开发` | `赖睿轩 · 可验证的 Java 后端与全栈工程台` |
| `index.html` | `<meta name="description">` | `赖睿轩，南昌大学软件工程本科（2027 届春招），专注并发一致性、事务设计与系统工程落地。` | `赖睿轩，南昌大学软件工程本科（2027 届春招）。专注并发锁序、单事务一致性、受控 AI 降级与离线安全纵深——含可交互演练台与可核对源码证据。` |
| `DefaultLayout.vue` | Skip Link | `跳到主内容` | `跳至正文内容`（聚焦态带仪器左松绿标线） |
| `LogoMark.vue` | 品牌图标 | 墨炭方块 `L` | 墨炭精雕圆角方标 `L` + 右下角 1px 深松绿精密刻度角点（hover 回弹 + 轻微刻度高亮）；`public/favicon.svg` 同步 |
| `NavBar.vue` | 品牌副标 `.nav__role` | `Java 后端 / 全栈` | `2027 春招 · 后端 / 全栈 / AI` |
| `NavBar.vue` | 导航 4 链接 | `项目` / `开源` / `简历` / `关于` | `实证项目` / `AI 护栏` / `简历` / `演进`（或短标签：`项目` / `开源` / `简历` / `关于` —— **推荐保持 2 字短标签保 375 单行零溢出**，仅升级 `aria-label` 与 title：`实证项目案例` / `开源与 AI 护栏` / `在线简历与双视角` / `工程演进与联系`） |
| `NavBar.vue` | **新增：全局视角胶囊（桌面端 ≥920px）** | 无 | 精简紧凑指示按钮 `视角：全览 / 后端 / AI`（点击循环切换或展开轻量弹层，直接驱动 `useRoleLens`，同步至首页高亮与 `/resume?lens=`；移动端收进 CommandBar 保持 375 单行） |
| `NavBar.vue` | 搜索按钮 `.nav__search` | `Ctrl K` | 文案保留 `Ctrl K`（Mac 自动识别显示 `⌘K`），`aria-label` 升级：`检索页面、项目难点、技术证据与演练台（Ctrl+K）` |
| `SoundToggle.vue` | 音效按钮 | `开启/关闭微触感音效` | 保留默认静音；开启时提示升级为 `微触感音效已开（机械继电器 / 确认音 · 点击静音）`，开启瞬间播一次柔和 `relay` 试听音 |
| `ThemeToggle.vue` | 主题按钮 | `浅色/深色/跟随系统` | 文案精炼为 `暖纸浅色 → 炭黑深色 → 跟随系统`，悬停 title 明确显示下一态 |
| `CommandBar.vue` | 面板眉标 & 占位符 | `Action Palette` / `搜索页面、项目、演练或操作...` | `COMMAND & EVIDENCE PALETTE` / `搜页面、演练，或输入 SKIP LOCKED / Cholesky / Zip Slip...` |
| `CommandBar.vue` | 分组结构 | 4 组 15 动作 | 升级为 **5 组 40+ 条目**：`页面导航 (4)`、`项目案卷 (4)`、`现场演练 (4，含新增离线安全沙箱)`、`技术证据直达 (28+，按词条直跳 #challenge-N 或演练台)`、`快捷操作 (6，含切换全站视角：后端 / AI / 全览、复制邮箱、复制自荐语)` |
| `CommandBar.vue` | 空态提示 | `没有匹配「…」的动作，试试搜索“自适应”或“演练”。` | `未检索到「…」。试试输入：SKIP LOCKED、LinUCB、Zip Slip、msgSecCheck 或 简历` |
| `CommandBar.vue` | 页脚快捷键 | `↑↓ 选择 / ↵ 打开 / ESC 关闭` | `↑↓ 移动 / ↵ 直达 / ESC 退出 · 支持中文与技术词条模糊穿透` |
| `BackToTop.vue` | 返回顶部环形钮 | 无文本，仅 `data-progress` | 外圈 2px 进度环升级双刻度起点线；悬停 `title` 动态显示 `返回顶部（当前阅读进度 XX%）` |
| `Footer.vue` | 邮箱按钮 | `535304334@qq.com` / `已复制邮箱` | 保留防抖叠放不抖动，点击播 `copy` 音并显示 `✓ 已复制邮箱`，附 `复制 100 字自荐语` 小入口 |
| `Footer.vue` | Colophon（**修复过时数据**） | `Vue 3 · TypeScript · 0 UI 框架 · 3 运行时依赖 · 219+ 门禁` | `Vue 3 · TypeScript · 0 UI 框架 · 3 运行时依赖 · 683+ 门禁 · v7.0`（门禁数随 `release-gate-v7.mjs` 实际计数精确同步） |
| `Footer.vue` | 右侧动作 | `更新于 YYYY-MM-DD` / `↑ 返回顶部` / `Ctrl K` | `构建于 YYYY-MM-DD` / `↑ 回到首屏` / `⌘/Ctrl K 检索` |

### B. 首页（`Home.vue`、`EngineeringWorkbench.vue`、`ProjectGallery.vue`、`TechXRay.vue`）

| 区域 / 组件 | 元素 / 按钮 / 文案 | v6.0.0 现状 | v7.0 新文案与交互设计 |
|---|---|---|---|
| `Home.vue` Hero | 顶部徽章 | `赖睿轩 · 2027 届春招` | `赖睿轩 · 2027 届春招 · Java 后端 / 全栈 / AI 工程`（静态松绿圆点 + 微边框仪器铭牌） |
| `Home.vue` Hero | 主标题 `<h1>` | `写能扛并发、敢注入故障的 Java 后端。` | **默认建议（升级气场版）**：保留原核心句式并放大至 `clamp(2.15rem, 1.45rem + 2.5vw, 3.15rem)`、强化断行与深松绿强调词：`写能扛并发、敢注入故障的 Java 后端。`（同时在 §7 提供 2 个更大胆的备选供用户拍板） |
| `Home.vue` Hero | 轮换导语（对应 4 大演练台） | 3 句 3.2s 轮换，不可暂停、无进度条 | 升级为 **4 句可点播实验引子**（`01–04` 对应 4 个演练台），带细长 2px **进度条 + 悬停/聚焦自动暂停 + 4 个手动刻度点**，固定 `min-height` 消除跳动：<br>• `01` `两笔事务反向加锁，循环等待就会把抢单拖进死锁 → 现场造一次`<br>• `02` `默认 α=1.0 只提 7.1%，72 万次仿真抓出了覆盖收缩 → 亲手调参`<br>• `03` `DeepSeek 超时 3 秒，订票页照常返回本地比价 → 拔掉模型线`<br>• `04` `六种导入全当不可信输入，恶意压缩包挡在解压层 → 投掷载荷` |
| `Home.vue` Hero | 履历速览条 | `南昌大学 · 软件工程 / 2027.06 毕业 / 江南出行 · 全栈实习 / CET-4 516` | 升级为仪器铭牌式一行：`南昌大学软件工程` · `2027.06 毕业` · `江南出行全栈实习` · `CET-4 516` · `4 项真实交付` |
| `Home.vue` Hero | 3 个主 CTA 按钮 | `打开在线简历` / `GitHub ↗` / `535304334@qq.com` | 主按钮：`阅览在线简历 →`（带当前 `useRoleLens` 透视视角直达）；次按钮 1：`GitHub 源码 ↗`；次按钮 2：`复制邮箱 · 535304334@qq.com`（点击原位叠放 `✓ 已复制` + 全局 Toast） |
| `EngineeringWorkbench` | 外壳标题栏 | `LIVE SANDBOX` / `后端机制演练台` | `LAB 01–04 // LIVE INSTRUMENT` / `可注射故障的工程实证台` + 右上角实时运行状态灯（`待机 / 演练中 / 已拦截 / 已熔断 / 已提交`） |
| `EngineeringWorkbench` | 4 个 Tab 切换 | `并发锁序` / `LinUCB` / `AI 3s 熔断` | `01 并发锁序` / `02 LinUCB` / `03 AI 熔断` / **`04 离线沙箱`（全新）**；支持 `?demo=lock\|linucb\|fallback\|sandbox` 直达 |
| **Lab 01** `LockOrderLab` | 策略切换 & 动作按钮 | `无序加锁` / `先订单后司机` / `模拟抢单` / `重置` | 策略：`反向加锁（造死锁）` vs `统一锁序 + SKIP LOCKED`；按钮：`注入并发抢单` / `重播` / `复位`；**视觉重构**：上方绘制 **原生 SVG 有向等待图（Lock-Wait Graph）**——`T1`、`Order#102`、`driver:B`、`T2` 四个实体与实时连线；无序时两条赤陶红边闭环并闪烁一次脉冲标注 `CYCLE WAIT · DEADLOCK`，有序时出现行锁队列槽位动画 → `SKIP LOCKED` 跳过已锁行 → `TX COMMIT` → `WS 推送` |
| **Lab 02** `LinucbLab` | 控件 & 图表文案 | `α=0.25 / 1.0 / 2.0` / `混合反馈` / 8 柱示意 | 按钮：`α = 0.25（贪婪）` / `α = 1.0（默认）` / `α = 2.0（均衡）` + 开关 `叠加专项 + 错题混合反馈` + `重放采样`；**视觉重构**：8 章节柱状图拆分为 **「均值利用 `μ`（墨炭）+ 探索红利 `α·σ`（暖铜）」双层堆叠示意柱**，右侧叠加 `Random 10.1 pp` 与 `Weakest-first 10.7 pp` 两条水平基准虚线；诚实注明「曲线为机制示意，数值源自 72 万次离线仿真记录」 |
| **Lab 03** `CircuitBreakerLab` | 开关 & 断路器 | `注入 DeepSeek 超时` / `发起班线推荐` | 开关：`拔掉外部模型（注入 3s 超时）`；按钮：`发起班线推荐` / `中断` / `重置`；**视觉重构**：上方新增「脱敏切面对比」（左侧模糊遮挡 `姓名 / 手机 / 真实线路`，右侧仅放行 4 个白名单字段 `{ idx, price, duration, seats }`）；下方新增 **原生 SVG 物理断路器闸刀**（`CLOSED` 松绿闭合 → 3.0s 倒计表盘扫满 → `OPEN · 跳闸` 赤陶断开切向本地规则 `FALLBACK`） |
| **Lab 04** **`OfflineSandboxLab`（全新）** | 对抗载荷测试台 | 无 | **真实复刻 `interactive-quiz-system` 的 4 层安全纵深**。4 个载荷投掷按钮：`../evil.json（ZIP Slip 穿越）`、`50MB 炸弹（超体积上限）`、`<!ENTITY xxe>（XXE 注入）`、`合法 5,909 题 JSON（正常）` + `发射载荷` / `清空日志`。SVG 管线依次点亮 4 道闸门：`01 路径白名单` → `02 体积闸门（单≤2MB/总≤8MB）` → `03 XML/正则线性解析` → `04 离线 CSP & IndexedDB`，恶意载荷被红灯精确挡在对应闸门并给出真实拦截码，合法载荷绿灯入库并显示 `~0.2s 冷加载 / 0 外网请求` |
| `EngineeringWorkbench` | 底部注脚 | `纯前端实时演示 · 机制与数值源自真实仓库源码与离线仿真` | `本地纯前端实时演算 · 零外部请求 · 机制与数值源自真实仓库源码与离线仿真记录` |
| `ProjectGallery.vue` | 眉标、标题、导语、印章 | `02 / Selected Work / 项目画廊` / `核心项目` | `02 // VERIFIED ARCHIVES · 实证案卷` / `四个真实交付` / `每一项都带着硬约束落地，也坦诚写下尚未验证的边界。按方向筛选，或打开下方 X-Ray 反查某项技术究竟落在哪一行证据里。`；右侧印章升级为 `04 项交付 / 12 条技术证据 / 0 虚构指标` |
| `ProjectGallery.vue` | 方向筛选器 `SlidingPill` | `全部 (4)` / `Java 后端 (2)` / `全栈 / 小程序 (1)` / `跨端 / 离线 (1)` | 保留清晰分类计数，切换时同步更新 `aria-live` 播报并配合当前 `Role Lens` 温和提示 |
| `TechXRay.vue` | 空态 / 激活态 / 证据单 | 未选中仍显示 `已点亮 0 个关联项目` 与常显重置按钮 | **彻底优化**：未选中时右侧显示 `12 项技术 · 点击反查源码证据`（隐藏重置按钮减少视觉噪音）；选中后变为 `命中 N 个项目 · 证据链已展开` + 高亮 `✕ 退出透视 (Esc)`，并在胶囊区下方平滑展开 **「证据索引单」**——每条直接写明项目名 + 核心机制 + `直达难点 →` 链接（跳转 `/projects/<slug>#challenge-N`） |
| `ProjectGallery.vue` | **4 张项目卡（彻底去重指标）** | 同时渲染 `bento-card__stats` 和 `project.metrics` 两遍 | **删除重复的 `project.metrics` 键值对列表**，把空间让给更有呼吸感的核心证据与大画框；第 1 张江南出行保留通栏旗舰位，第 2–3 张并排，第 4 张改为左图右文清爽比例并强化「离线安全纵深」标签；主按钮升级：`深入案卷 →`（江南为 `拆解实习代表作 →`），外链为 `源码 ↗`，并新增小型快捷按钮 `直达演练 ↻`（`/?demo=lock\|linucb\|fallback\|sandbox`） |

### C. 项目案卷页（4 大项目 + 4 组件 + 4 篇 Markdown）

| 组件 / 文件 | 元素 / 按钮 / 文案 | v6.0.0 现状 | v7.0 新文案与交互设计 |
|---|---|---|---|
| `ProjectDetail.vue` Rail | 目录项 | `核心难点 / 补充图表 / 系统分层` | `01 工程概览 / 02 核心难点 / 03 机制蓝图 / 04 面试追问 / 05 图版证据 / 06 系统分层`（无数据的节自动省略） |
| `ProjectDetail.vue` Rail | 操作按钮组 | `返回项目` / `GitHub 源码` / `全部展开 / 仅看结论` | `← 返回实证台`（触发共享元素 `drill-back`）/ `现场演练该机制 ↻`（直达 `/?demo=...`）/ `查看 GitHub 源码 ↗` / `展开全部难点`（或 `收起仅看结论`） |
| `ProjectDetail.vue` 顶部 | 案卷头 | 日期 + 标签 + 标题 + 副标题 | 新增等宽案卷编号（`CASE 01 // 2026.07–08`）、15 秒约束速览条（3 项精炼 `constraints`：硬约束 / 解法机制 / 实测边界） |
| `ChallengeAccordion.vue` | 难点卡头与三段 | `问题 / 方案 / 结果` | 每张难点卡带独立锚点 `#challenge-1`（支持 X-Ray / CommandBar 直达并**自动展开高亮闪烁一次**）；标签升级为 `约束现场 · PROBLEM` / `解法机制 · SOLUTION` / `实测结果 · OUTCOME`；新增微按钮 `复制此难点链接` |
| **新建：机制代码蓝图块** | 嵌入案卷正文/专节 | 零代码展示（浪费了构建时 Shiki） | 为每个项目在构建时预渲染 1–2 段精炼、脱敏、源自真实机制的核心代码/DDL 蓝图（如江南：统一锁序事务伪代码 + `SKIP LOCKED` SQL；自适应：`stored generated column` 唯一索引 DDL + 单事务更新；Love：`common/deepseek.js` 三层 Prompt 与限流管线；离线：ZIP Slip 路径校验与体积上限守卫），配四角定位十字标、文件名标头与一键 `复制代码` 按钮 |
| **新建：`InterviewDrawer.vue`** | 面试官现场追问 Q&A | 无 | 每个项目附 **3 道高频硬核追问**（默认收起，标题含 `追问 01–03`，点击展开精炼答法 + 诚实边界说明），直接回应面试官最容易深挖的死穴 |
| `ProjectCover.vue` | 图版区与灯箱 | 3 张大图垂直平铺 ~2000px，仅点击放大 | **重塑为「主图版 + 胶片缩略图带（Filmstrip）」**：默认展示当前选中 1 张高清主图，下方水平排列 `FIG. 01–03` 胶片带一键切换（节省约 1200px 冗余高度，首屏更快抵达架构图）；灯箱新增 `100% / 200%` 点击缩放切换、`←/→`、`FIG. 0X` 图注、关闭焦点还原 |
| `ArchitectureDiagram.vue` | 架构图按钮与模式 | 图例筛选 + 正常链路脉冲 `▶ 演示...` | 保留图例筛选（`SlidingPill`）与正常链路脉冲；**新增「故障注入视角」切换按钮**（如江南：切换为 `模拟 DeepSeek 超时`，路径高亮切至本地规则；自适应：模拟并发双提交触发 DB 唯一索引拦截；Love：模拟未授权调用触发 OpenID 阻断；离线：模拟 ZIP Slip 路径被沙箱挡下） |
| 4 篇项目 `.md` | 逐句润色方向 | 已有不错结构，但部分句式偏长 | 保持 100% 事实与数字零虚构，把每篇副标题、开篇导语、难点问题/方案/结果与边界收束得更短促有力；新增可选 frontmatter：`caseCode`、`demoKey`、`constraints`、`codeBlueprints`、`interviewQas`（全部向后兼容） |

#### 四篇项目案卷新标题/副标题与蓝图速览

- **`jiangnan-travel`**（`CASE 01` · `demoKey: lock`）
  - 副标题：`把网约车并发死锁、三端会话串号、班线超卖和 3s 大模型超时，关进同一套可控边界里。`
  - 追问 3 题：`为什么不直接用 Redis 分布式锁替代数据库锁序？` / `WS 推送放在事务里会发生什么，commit 后推就万无一失吗？` / `为什么 BusAgent 宁可返回本地比较也不自动重试？`
- **`adaptive-quiz-system`**（`CASE 02` · `demoKey: linucb`）
  - 副标题：`把 7 维 LinUCB 塞进 InnoDB 单事务消除状态撕裂，再用 72 万次离线仿真揪出覆盖收缩。`
  - 追问 3 题：`把推荐算法放 Java 进程内，以后 QPS 上去了怎么办？` / `为什么用存储生成列唯一索引而不是纯 Redis 防连点？` / `既然默认 LinUCB 输给随机抽题，这个实验还有什么价值？`
- **`love-letter`**（`CASE 03` · `demoKey: fallback`）
  - 副标题：`20 页、26 个云函数的全栈小程序：收口四层调用，用同一套护栏管住 9 个 AI 接口。`
  - 追问 3 题：`为什么共享信箱要用 deletedBy[] 而不是逻辑删除标记 isDeleted？` / `三层 Prompt 分隔真能百分百防提示词注入吗？` / `公开仓库未披露统一超时参数，生产化第一步你会补什么？`
- **`interactive-quiz-system`**（`CASE 04` · `demoKey: sandbox`）
  - 副标题：`一份离线 Web 核心驱动双端薄宿主，在解压、解析、渲染、存储四层挡住六类不可信导入。`
  - 追问 3 题：`WebView2 / Android WebView 同核方案相比 Electron 或 Flutter 取舍在哪？` / `为什么正则提取答案会被构造输入拖垮（ReDoS）？` / `万题冷加载 ~0.2s 怎么测的，还没覆盖哪些边界？`

### D. 在线简历页（`Resume.vue` + `src/content/resume/index.md`）

| 元素 / 按钮 / 文案 | v6.0.0 现状 | v7.0 新文案与交互设计 |
|---|---|---|
| 顶部工具栏左 | `← 返回首页` | `← 返回实证台` |
| 顶部透视器 | 仅本页生效：`完整视图 / Java 后端 / 全栈 · AI` | 接入全局 **`useRoleLens`**（`全览 / Java 后端 / 全栈 · AI`），与顶栏和命令面板实时同步 |
| 视角提示条 | 单行静态文字 | 动态统计提示：`当前视角：Java 后端 · 已高亮 21 处核心机制 / 柔和收暗 2 项跨端经历` |
| **新增按钮** | 无 | **`复制纯文本简历`**（一键生成整洁、无 Markdown 噪音、适合粘贴至微信 / 邮件 / BOSS / ATS 的纯文本版本，播 `copy` 音并显示 `✓ 已复制纯文本`） |
| 邮箱与打印按钮 | `复制邮箱` / `打印 / 导出 PDF` | `复制邮箱` / **`导出 A4 简历 PDF`**（深色主题下仍保证白底黑字、不淡化、不丢字、工具栏隐藏） |
| 项目条目快捷链接（`.no-print`） | 仅 `源码` 外链 | 升级为 `案卷 ↗`（直达站内项目详情）/ `演练 ↻`（直达对应演练台）/ `源码 ↗` |
| `resume/index.md` Bullets | 已含动词与数字 | 逐句复核去冗余词、统一标点与单位（如统一 `3s` / `~0.2s` / `~15ms` / `7.1% → 8.9%` / `+1.1 pp`），保持 100% 事实精准、单页 A4 可紧凑排下 |

### E. 开源与 Agent Skills 页（`AiEngineering.vue` + `ai-workflow.ts` + `ai-governance.ts`）

| 元素 / 按钮 / 文案 | v6.0.0 现状 | v7.0 新文案与交互设计 |
|---|---|---|
| 页面眉标 / 标题 | `OPEN SOURCE × CONTROLLED AI` / `开源与 Agent Skills` | `OPEN SOURCE × GUARDRAILS` / `开源与可控 AI 护栏` |
| Skill 卡片按钮 | 外链标题 | 保留标题外链，新增清爽辅助按钮 `查看仓库 ↗` 与状态标签（`v1.0.0 · 无许可证待补` / `v2.0.0 · MIT` 诚实标注边界） |
| **8 模式状态机轨道** | 8 列硬挤单行 | 升级为桌面端 **4×2 工业流水线折行网格**（含第 1 行末尾转折指示符），每个节点宽松清晰可读；支持键盘 `← → ↑ ↓ Home End` 切换；点击切换播 `relay` 机械轻音 |
| **新增：「越界故障注入器」** | 无 | 在 8 模式详情区下方增加互动模块 **`试试破坏护栏 · GUARDRAIL TESTER`**，3 个攻击按钮：<br>1. `让 REVIEW 顺手改稿` → 触发赤陶拦截：`BLOCKED @ MODE 04 [READONLY_VIOLATION]`（引用只读闸门）<br>2. `让 FORMAT 改动实验结论` → 触发赤陶拦截：`BLOCKED @ MODE 06 [CONCLUSION_IMMUTABLE]`（退回 REVISE）<br>3. `跳过 AUDIT 直接宣称完成` → 触发赤陶拦截：`BLOCKED @ MODE 07 [EVIDENCE_MISSING]`（要求补交实际交付物与 SHA-256 核对表）<br>附实时终端式拦截日志（最多保留最近 5 条 + `清空日志`） |
| **新增：「语料命题修订 Diff 卡」** | 无 | 为 `literary-corpus-review-skill` 新增真实样例风格（虚构示例明确标注）的 **「旧命题 → 新反例 → 留痕修订」** 三步可视化 Diff 卡片，直观展示“证据推翻旧判断时不静默覆盖” |
| **AI 治理对比矩阵** | 4 行 × 2 列静态表 | 优化手机端堆叠卡排版；表头项目链接文案内敛清晰：`拆解 BusAgent ↗` / `拆解 9 云函数 ↗`；保留全部真实边界说明 |

### F. 关于页（`About.vue` + `src/content/personal/about.md` + `about-timeline.ts`）

| 元素 / 按钮 / 文案 | v6.0.0 现状 | v7.0 新文案与交互设计 |
|---|---|---|
| 页面眉标 / 标题 | `ABOUT / EVIDENCE OVER ADJECTIVES` / `关于我` | `EVOLUTION // GIT LOG -P` / `工程演进与原则` |
| 时间轴操作栏 | 无全局开关 | 新增 `全部展开` / `仅看最新` 切换按钮 |
| 时间轴节点风格 | 常规手风琴 | 升级为 **Git Diff 视觉语言**：`commit a7c9f2 · 2026.12 · 自适应刷题系统` 展开后，左侧 `- 瓶颈` 使用极淡信号赤陶左竖条与 `-` 标记，右侧 `+ 跃迁` 使用深松绿左竖条与 `+` 标记；动作按钮：`打开案卷 →`、`源码 ↗`、`去演练 ↻`；保留显式声明“短哈希为演示标识，不对应真实 commit” |
| 三条工程信条 | `01 边界先于功能` / `02 能算的别丢给模型` / `03 证据先于形容词` | 保留这三条极佳核心标题，每条底部补一行「真实出处 →」微链接（如信条 01 → 江南出行 3s 降级、信条 02 → 自适应 Cholesky 进程内求解、信条 03 → 72 万次仿真与边界说明） |
| 联系卡（**去重重构**） | 邮箱出现 3 次、GitHub/简历各 2 次 | 收敛为干净清晰的单一行动卡：**邮箱、GitHub、在线简历各出现一次**；主按钮 `复制邮箱`，新增实用次按钮 **`复制 100 字自荐语`**（供内推/微信开场直接粘贴） |

### G. 404 诊断终端页（`NotFound.vue`）

| 元素 / 按钮 / 文案 | v6.0.0 现状 | v7.0 新文案与交互设计 |
|---|---|---|
| 标题与说明 | `页面未找到` + 静态说明 | `路由未命中 · 404`；说明：`这个地址不在站点路由表里。你可以点下方推荐直达，或在右侧终端里直接输入命令与关键词检索。` |
| 主按钮 | `回到首页` / `打开搜索 (Ctrl K)` | `返回实证台` / `全局检索 (Ctrl K)` |
| **终端交互升级** | 只读 `<pre>` | 保留 `$ curl -i <真实 fullPath>` 与 `HTTP/1.1 404 Not Found` 首屏输出，底部增加 **真正可输入的交互提示符** `guest@lai-portfolio:~$ _`；支持内置指令：`help`（列出命令）、`ls`（列出全站路由）、`open <route>`（直接跳转）、`demo <lock\|linucb\|fallback\|sandbox>`（直达演练台）、`clear`（清屏）、以及任意关键词（如 `java` / `mysql` / `ai` / `cv`）实时输出匹配路由与点击跳转芯片；同时保留下方 3 枚快捷指令按钮（`help` / `ls` / `demo lock`），触屏零打字也能玩 |
| 推荐卡片按钮 | `打开 →` | 改为精准动作词：`前往案卷 →` / `直达视角 →` / `进入护栏 →` |

---

## 4. 三阶段详细实施路线图

> **执行原则**：严格按 **Phase 0 → Phase 1 → Phase 2 → Phase 3** 顺序执行；每完成一个阶段运行对应验证并展示可体验的阶段成果，验证通过后仅在本地创建原子提交（`git push` 须经你最终确认）。

### Phase 0 · 安全恢复点与工程分支（前置 2 分钟）

- **目标**：锁定 v6.0.0 可回滚状态，绝不在 `master` 上直接施工。
- **操作**（待你批准后执行）：
  1. `git status --short --branch` 确认工作区干净、`HEAD` 为 `6dde565`。
  2. `git tag v6.0-backup 6dde565`
  3. `git checkout -b feat/v7-atelier-instrument`
- **检查点**：分支切换完成，`v6.0-backup` 随时可回退。

### Phase 1 · 视觉系统升维 × 精密外壳 × 全局视角 × 文案基线

- **前置依赖**：Phase 0 完成。
- **涉及文件**：
  - 样式与入口：`src/styles/tokens.css`、`src/styles/global.css`、`src/styles/code-theme.css`、`index.html`、`public/favicon.svg`
  - 状态与声学：`src/composables/useRoleLens.ts`（新建）、`src/composables/useSound.ts`（新增 `relay` / `switch` / `gate-block` 音色，默认仍严格静音）
  - 检索引擎：`src/data/command-index.ts`（新建，28+ 技术证据关键词直达映射）
  - 全局外壳：`src/components/common/LogoMark.vue`、`NavBar.vue`、`SoundToggle.vue`、`ThemeToggle.vue`、`CommandBar.vue`、`BackToTop.vue`、`Footer.vue`、`SlidingPill.vue`
  - 文案基线：同步更新 `src/content/personal/about.md`、`src/content/ai-engineering/index.md`、`src/content/resume/index.md` 的基础措辞（不破坏既有虚拟模块契约）。
- **实物可体验检查点**：
  - 暖铜仪标（Warm Brass）与十字坐标角标生效，Logo 与 favicon 升级；
  - 顶栏可切换全站「面试官视角」（全览 / 后端 / AI），刷新后记忆，并同步 `/resume?lens=`；
  - `Ctrl K` 输入 `SKIP LOCKED`、`Cholesky`、`Zip Slip`、`msgSecCheck` 可直接穿透到对应项目难点或演练台；
  - Footer Colophon 门禁数已纠偏，整体质感肉眼可见跃迁。
- **门禁**：`npm run typecheck` 0 错误 + `npm run build` 成功。
- **本地提交建议**：`feat(v7-p1): atelier tokens, global role lens, evidence command palette and copy baseline`

### Phase 2 · 首屏 4 象限「活体工程实证台」× Bento 去重 × X-Ray 反查雷达

- **前置依赖**：Phase 1 完成。
- **涉及文件**：
  - 首页容器：`src/pages/Home.vue`
  - 实证台模块化拆分（保持单文件高内聚、可维护，不再堆成 2000+ 行巨石文件）：
    - `src/components/home/EngineeringWorkbench.vue`（4 象限外壳、状态灯、URL `?demo=` 与 `workbench:demo` 联动）
    - `src/components/home/workbench/LockOrderLab.vue`（新建：SVG 死锁闭环有向图 + 行锁队列槽位）
    - `src/components/home/workbench/LinucbLab.vue`（新建：`μ + α·σ` 堆叠柱状示意 + 基线虚线）
    - `src/components/home/workbench/CircuitBreakerLab.vue`（新建：脱敏切面滤镜 + SVG 物理断路器闸刀）
    - `src/components/home/workbench/OfflineSandboxLab.vue`（新建：4 载荷投掷 + 4 层安全闸门拦截管线）
  - 画廊与透视：`src/components/home/ProjectGallery.vue`、`src/components/home/TechXRay.vue`、`src/data/tech-evidence.ts`（补齐 `challengeAnchor` 字段用于难点直达）
- **实物可体验检查点**：
  - 首屏大标题气场拉满，4 句导语带悬停暂停、进度条与手动刻度点；
  - 亲手跑通全部 4 个演练台（含全新离线安全沙箱投掷 `ZIP Slip / 压缩炸弹 / XXE / 合法题库`）；
  - 画廊卡片**零重复指标**，视觉清爽有力，配合 `useRoleLens` 高亮匹配项目；
  - X-Ray 未选态干净克制，选中后展开「证据索引单」并可点击直达详情页对应 `#challenge-N`。
- **门禁**：`npm run typecheck` + `npm run build` + Playwright 快速实景截图核验（首页浅/深 1280、375、768、沙箱拦截态、X-Ray 索引单）。
- **本地提交建议**：`feat(v7-p2): 4-lab live engineering workbench, deduplicated bento gallery and xray dossier`

### Phase 3 · 全二级页面剧场化 × 构建时代码蓝图 × 门禁与文档收口发布

- **前置依赖**：Phase 2 完成。
- **涉及文件**：
  - 类型与内容管线：`src/types/project.ts`、`src/utils/content.ts`（新增可选 frontmatter 解析：`caseCode` / `demoKey` / `constraints` / `codeBlueprints` / `interviewQas`，构建时用已有 Shiki 预渲染代码蓝图，零运行时解析）
  - 项目内容：`src/content/projects/jiangnan-travel.md`、`adaptive-quiz-system.md`、`love-letter.md`、`interactive-quiz-system.md`
  - 项目详情组件：`src/pages/ProjectDetail.vue`、`src/components/project/ChallengeAccordion.vue`、`src/components/project/ArchitectureDiagram.vue`、`src/components/project/ProjectCover.vue`、`src/components/project/InterviewDrawer.vue`（新建）、`src/data/architecture/index.ts`（新增 4 项目故障注入视角高亮定义）
  - 简历页：`src/pages/Resume.vue`（接入 `useRoleLens`、高亮计数条、`.no-print` 直达按钮、**复制纯文本简历**、A4 单页打印精调）
  - 开源页：`src/pages/AiEngineering.vue`、`src/data/ai-workflow.ts`、`src/data/ai-governance.ts`（4×2 工业流水线、**越界故障注入器**、**语料命题修订 Diff 卡**）
  - 关于页：`src/pages/About.vue`、`src/data/about-timeline.ts`（Git Diff 风格编年史、全部展开/仅看最新、去重联系卡、**复制 100 字自荐语**）
  - 404 页：`src/pages/NotFound.vue`（真正可输入的交互式诊断终端 + 快捷指令芯片）
  - 资产、门禁与文档：`generate-og-image.mjs` + `public/og-image.png`、`package.json`（升级至 `7.0.0`）、`release-gate-v7.mjs`（新建全量门禁，保留 `release-gate-v6.mjs` 不删）、`CHANGELOG.md`、`HANDOFF.md`、`AI_RULES.md`、`README.md`、`ARCHITECTURE.md`、`docs/design-system.md`
- **实物可体验检查点**：
  - 4 个项目详情页均有约束速览、Shiki 真实机制代码蓝图、3 道面试官追问翻卡、胶片带图版 + 可缩放灯箱、故障注入架构图；
  - 简历页可一键复制整洁纯文本简历，深色主题 A4 打印 PDF 洁净无隐形字；
  - 开源页可亲手尝试破坏 `REVIEW / FORMAT / AUDIT` 三大闸门并触发拦截日志；
  - 关于页 Git Diff 编年史清晰可展开，联系卡零重复信息并可一键复制 100 字自荐语；
  - 404 终端可真实输入 `help / ls / open / demo` 或任意关键词实时诊断；
  - `og-image.png` 与全套文档同步反映 v7.0.0 真实状态。
- **门禁**：`npm run typecheck` → `npm run build` → `npm run og` → `node release-gate-v7.mjs` 全绿，输出 `test-results/v7/report.md` 及全套双主题 + 375/768/1280/1440 + 深色 A4 PDF 实证。
- **本地提交建议**：`release(v7.0.0): atelier instrument across all pages, blueprints, guardrails and v7 gate`

---

## 5. 风险识别、降级与阻塞分流矩阵

| 风险 | 概率 | 影响 | 预防与回退方案 |
|---|---|---|---|
| `EngineeringWorkbench.vue` 持续膨胀难以维护 | 高 | 中 | Phase 2 直接拆分为 4 个独立 Lab 子组件，父组件只管外壳、Tab 状态与 `?demo=` 事件路由。 |
| Shiki 构建时代码蓝图打进单个 chunk 导致首包超标 | 中 | 中 | 代码蓝图挂在 `virtual:project-detail`（仅路由按需加载 `/projects/:slug`），严禁进入首页主包；预算硬线：**主包 gzip ≤ 60KB**，严格 3 运行时依赖。 |
| 深色主题 A4 打印出现隐形字、背景残留或分页截断 | 中 | 高 | 沿用 `@media print` 白底黑字强覆盖规则，并覆盖新增的 `.code-blueprint`、`.interview-qa`、`.lens-mark`、`.diff-block`；门禁强制生成深色模拟打印 PDF 与截图核验。 |
| 375px 移动端顶栏 / 演练台 / 8 模式流水线横向溢出 | 中 | 高 | 顶栏全局视角在 `<920px` 自动收进 CommandBar；演练台 SVG 使用 `viewBox` 流体缩放；8 模式在窄屏折为 2 列/单列；门禁全量扫描 375 / 768 / 1280 / 1440 的 `scrollWidth <= clientWidth`。 |
| 交互组件键盘焦点陷阱或 `reduced-motion` 闪烁 | 低 | 中 | 404 终端、CommandBar、灯箱、故障注入器、追问卡均提供 `role` / `aria-*` / `focus-visible` 与键盘操作；`prefers-reduced-motion` 下关闭所有脉冲、滑移与按压位移，保留即时终态。 |
| 本地 Playwright 或 `esbuild` 权限受限 | 低 | 中 | 遇到环境限制立即如实标 `BLOCKED` 并输出可复现命令，绝不伪造 PASS 结论。 |

---

## 6. 验收总标准（Definition of Done · v7.0）

- [ ] **类型与构建**：`npm run typecheck` 0 错误；`npm run build` 成功；首页主包 gzip ≤ 60KB。
- [ ] **依赖与资源红线**：`package.json` 运行时依赖仍严格为 3 项（`vue`、`vue-router`、`lucide-vue-next`）；零外部音视频/图标 CDN。
- [ ] **禁词与视觉扫描**：源码零“考研 / 408 / 复试导师”、零蓝紫渐变/玻璃拟态/粒子/霓虹光晕、零“赋能/极致/打造/颠覆”空话。
- [ ] **全站视角联动**：`useRoleLens` 在顶栏、首页、命令面板与 `/resume?lens=` 间双向同步且刷新保留。
- [ ] **Command Palette v7**：搜索 `SKIP LOCKED`、`Cholesky`、`Zip Slip`、`msgSecCheck` 等关键词均能精准穿透至对应难点或演练台。
- [ ] **4 象限实证台**：`lock`（SVG 死锁闭环）、`linucb`（`μ+α·σ` 堆叠 + 基线虚线）、`fallback`（脱敏切面 + 3.0s 断路器）、`sandbox`（4 载荷投掷与 4 层拦截）全部可运行、`?demo=` 直达、`workbench:demo` 联动正常。
- [ ] **去重 Bento 与 X-Ray**：首页卡片无重复指标；X-Ray 未选态干净，选中态展开证据索引单并能直达 `#challenge-N` 自动展开对应手风琴。
- [ ] **项目案卷页**：4 项目全部拥有构建时 Shiki 代码蓝图、3 道面试官追问翻卡、胶片带图版 + 可缩放灯箱、故障注入架构图。
- [ ] **简历页**：支持一键复制整洁纯文本简历；深色主题 A4 打印 PDF 白底黑字、零淡化、零隐形字、工具栏隐藏。
- [ ] **开源与关于页**：4×2 流水线 + 3 场景越界故障注入拦截日志 + 语料命题修订 Diff 卡；关于页 Git Diff 编年史 + 去重联系卡 + 一键复制 100 字自荐语。
- [ ] **404 交互终端**：可真实输入 `help / ls / open / demo` 与任意关键词并实时输出可点击匹配路由，未知项目 slug 仍保留真实请求路径。
- [ ] **全门禁与多视口**：`release-gate-v7.mjs` 全绿（0 FAIL），375 / 768 / 1280 / 1440 零横向溢出，浅深双主题与 `reduced-motion` 截图核验通过；文档与版本号同步为 `7.0.0`。

---

## 7. 待你确认的 4 项启动决策

在正式动代码前，请一次性确认以下 4 点（回复编号或直接说“按推荐全做”即可）：

1. **总体方案与范围**：是否批准按本计划文档 **Phase 0 → Phase 1 → Phase 2 → Phase 3** 全量推进？（*推荐：批准全做*）
2. **七大创新模块取舍**：
   - 新增第 4 演练台「离线安全沙箱对抗载荷测试」
   - 开源页「越界故障注入器」+ 语料命题修订 Diff 卡
   - 项目页「Shiki 代码蓝图」+「3 道面试官追问翻卡」+ 胶片带图版
   - 全站联动「面试官视角 Role Lens」+「全文技术证据 Command Palette」
   - 简历「一键复制纯文本」+ 关于页「复制 100 字自荐语」+ 404「可输入诊断终端」
   是否全部纳入，或有需要增删/调整的项？（*推荐：全部纳入*）
3. **Git 恢复点与提交授权**：是否批准先在本地创建标签 `v6.0-backup`（指向 `6dde565`）、新建分支 `feat/v7-atelier-instrument`，并在每个 Phase 验证通过后创建本地阶段提交？**全程不自动 `push` 到远端**，等你亲自验收满意后再由你决定是否合并 `master` 并推送部署。（*推荐：批准*）
4. **Hero 主标题风格选择**：
   - **A（推荐）**：保留现有强记忆核心句式并大幅拉升排版张力与强调层次 —— `写能扛并发、敢注入故障的 Java 后端。`
   - **B（更锋利实验感）**：`不靠形容词说话。来这台工程实证台，亲手试破我的系统。`
   - **C（硬核架构师感）**：`先锁边界，再注入故障：一个能现场拆解的 2027 届后端样本。`
