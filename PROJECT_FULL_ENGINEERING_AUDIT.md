# Project Full Engineering Audit Report

> **审计对象**：赖睿轩 · 软件工程学生 · 技术成长档案（Portfolio v3.5.0）
> **审计日期**：2026-07-18
> **审计角色**：Senior Software Architect / Tech Lead / Staff Frontend Engineer / Senior Backend Engineer / UI Designer / UX Designer / Motion Designer / Product Designer / Performance Engineer / Accessibility Engineer / QA Engineer / Code Reviewer
> **审计模式**：只读审计，未修改任何代码
> **当前阶段**：v3.5.0 已发布，进入 Maintenance Mode

---

## 审计摘要

| 维度 | 评分 | 关键发现 |
|------|------|----------|
| 架构 | 8.0/10 | 构建时 SSOT + 虚拟模块设计优秀，但 ProjectDetail 全量加载 |
| 代码质量 | 7.5/10 | TS strict 全开，但无 ESLint/Prettier/husky |
| 前端工程 | 8.0/10 | Composition API + Design Token 完整，但通用组件库缺失 |
| 后端工程 | N/A | 纯前端项目（构建时插件作"类后端"审计） |
| UI 设计 | 8.5/10 | Kimi 克制路线落地扎实，色/字/距/影系统化 |
| UX 体验 | 7.0/10 | 入场动画 + a11y 良好，但 Loading/Error/Empty 三态缺失 |
| 视觉一致性 | 7.5/10 | Token 体系完整，但 12+ 组件手动复制 .glass |
| Design System | 8.0/10 | Token 覆盖广，但存在硬编码色和 Magic Number |
| 动画设计 | 8.5/10 | Motion System 精细，reduced-motion 全覆盖 |
| 性能 | 7.5/10 | 构建/字体/图片优化到位，但无 vendor 分离 + 字体预加载缺失 |
| 可维护性 | 8.0/10 | 文档 A+，但无 CI/Git hooks 强制 |
| 扩展性 | 7.0/10 | 内容扩展容易，但组件复用度低 |
| 作品集展示效果 | 8.5/10 | Hero/Timeline/Project 层次分明，但 SEO 缺口影响传播 |

**综合评分**：**7.9 / 10**（优秀个人作品集基线，距大厂工程项目还差工程化工具链 + 通用组件库）

---

# 第一部分：项目整体分析

## 1.1 项目定位

### 【现状】
- 个人技术成长档案 Portfolio v3.5.0，Vue 3.5.13 + Vite 6 + TypeScript 5.6 纯前端 SPA
- 定位清晰：Developer Academic 风格，强调工程质量与内容深度，非视觉炫技
- 8 个页面：Home / ProjectDetail / Skills / Interview / AiPractice / Resume / About / NotFound
- 内容来源：`src/content/` 下 Markdown 文件，构建时通过 Vite 插件解析为虚拟模块

### 【问题】
- 定位与实际存在 1 处偏差：`docs/03-api/` 与 `docs/04-database/` 目录对纯前端 SPA 无意义，但仍在文档树中

### 【原因】
- 文档模板沿用了全栈项目结构，未按 SPA 实际情况裁剪

### 【影响】
- 文档噪声，新接手者可能误以为有后端

### 【优化建议】
- 删除 `docs/03-api/` 与 `docs/04-database/`，或在 README 中明确标注"不适用"

### 【修改优先级】
**P3**（长期）

---

## 1.2 页面结构合理性

### 【现状】
- 8 页路由全部懒加载（`() => import()`），scrollBehavior 支持 savedPosition + hash
- DefaultLayout = NavBar + `<main><RouterView><Transition name="page">` + Footer + BackToTop
- 页面过渡：fade（`opacity var(--transition-fast)`）

### 【问题】
- 路由级懒加载 chunk 下载期间无 Suspense fallback，弱网会白屏
- ProjectDetail 无面包屑/返回列表入口，深链用户无快捷路径
- NotFound 仅"返回首页"单一出口

### 【原因】
- 未实现路由级 Loading 状态
- 导航逻辑不统一：ProjectDetail 有 prev/next，其他页无

### 【影响】
- 弱网首屏体验差
- 深链用户转化率低

### 【优化建议】
1. 为懒加载路由增加 Suspense + Skeleton fallback
2. ProjectDetail 增加"返回项目"面包屑
3. NotFound 增加多出口（项目/技能/简历）

### 【修改优先级】
**P1**（建议尽快）

---

## 1.3 模块划分与目录结构

### 【现状】
```
src/
├── components/   5 子目录 16 组件（ai-practice/common/home/interview/project）
├── composables/  8 个（useTheme/useMouseSpotlight/useScrollReveal/useTilt3d/useParallax/useMagneticHover/useCountUp/useScrollProgress）
├── content/      7 子目录 Markdown 内容
├── data/         数据文件
├── layouts/      DefaultLayout.vue
├── pages/        8 个页面
├── router/       index.ts
├── styles/       5 个 CSS（fonts/tokens/global/motion/code-theme）
├── types/        10 个类型文件
└── utils/        content.ts（构建时插件）+ markdown.ts
```

### 【问题】
1. `components/` 按业务域分目录（ai-practice/common/home/interview/project），无 atomic/molecular/organism 分层
2. `common/` 混合了 atomic（BackToTop/ThemeToggle）和 organism（NavBar/Footer）
3. 无 `base/` 或 `ui/` 目录存放基础原子组件（Button/Card/Tag/Badge 全部缺失）
4. 根目录有 12 个 `.mjs` 验证脚本散落，未归入 `scripts/` 或 `e2e/`

### 【原因】
- 组件按业务域组织，未按职责层次组织
- 基础组件一直内联实现，未抽离

### 【影响】
- 组件复用度低，16 个组件中 12+ 处重复 .glass 样式
- 新组件不知该放哪，容易随手放业务目录

### 【优化建议】
重构 `components/` 为分层结构：
```
components/
├── base/          # atomic：BaseButton/BaseCard/BaseTag/BaseBadge/BaseIcon
├── layout/        # organism：NavBar/Footer/BackToTop/ThemeToggle
├── sections/      # organism：HeroSection/ContactSection/TimelineSection/DecisionSection/RetrospectiveSection
├── cards/         # molecular：ProjectCard/MetricCard/InterviewCategory/InterviewQuestion
├── diagrams/      # molecular：WorkflowDiagram/ArchitectureDiagram
└── content/       # molecular：MarkdownContent/ProjectCover/ProjectHeader/ProjectNav
```

### 【修改优先级】
**P2**（优化，配合基础组件提取一起做）

---

## 1.4 重复模块与职责混乱

### 【现状】
跨文件重复点（5 处）：
1. **.glass 玻璃拟态样式**：12+ 组件手动复制（WorkflowDiagram/ContactSection/TimelineSection/InterviewCategory/InterviewQuestion/DecisionSection/MarkdownContent/MetricCard/ProjectHeader/ProjectCover/ProjectNav/RetrospectiveSection/ProjectCard），仅 ArchitectureDiagram + HeroSection 正确用 `.glass` 类
2. **Scroll 监听逻辑**：BackToTop（threshold 400）与 NavBar（threshold 120/16）重复 addEventListener
3. **导航链接数据**：NavBar.links 与 Footer.sitemap 内容重复
4. **Count-up 批量绑定**：HeroSection.bindStatRef 与 ProjectCard.bindMetricRef 几乎逐行相同
5. **Tag 渲染**：ProjectCard/ProjectHeader/TimelineSection 三处重复

### 【问题】
- DRY 违规严重，.glass 重复 14 处
- 每次修改 .glass 样式需改 14 个文件

### 【原因】
- 缺少基础组件库
- 全局 `.glass` 类已存在但未被使用

### 【影响】
- 维护成本高
- 样式漂移风险（各处 glass 略有差异）

### 【优化建议】
1. 14 处手动 glass 改为 `class="... glass"` 引用全局类
2. 提取 `useCountUpList(values, options)` composable
3. 提取 `useScrollState(threshold)` composable
4. 提取 `src/data/navigation.ts` SSOT
5. 提取 `BaseTag` 组件

### 【修改优先级】
**P1**（建议尽快）

---

## 1.5 未来维护风险

### 【现状】
- v3.5.0 已进入 Maintenance Mode，仅修 P0/P1
- 无 ESLint/Prettier/husky/commitlint/CI
- 无单元测试，仅 11 个 .mjs E2E 脚本（非标准 Playwright test 风格）

### 【问题】
- 一旦重启新 Roadmap，无自动化工具链保障质量
- commit 消息格式仅文档化，无强制
- PR 合并前无自动 typecheck/build/test

### 【原因】
- RC 阶段聚焦功能交付，工程化工具链 deferred

### 【影响】
- 新功能引入回归风险高
- 多人协作时风格不一致

### 【优化建议】
重启 Roadmap 前必须补齐：
1. ESLint 9 Flat Config + Prettier
2. husky + lint-staged + commitlint
3. `.github/workflows/ci.yml`（typecheck + build + test）
4. `playwright.config.ts` + 将 .mjs 迁移为 `*.spec.ts`
5. `.nvmrc` 声明 Node 版本

### 【修改优先级】
**P0**（重启 Roadmap 前必须）

---

# 第二部分：后端架构审计

## 2.1 后端架构

### 【现状】
**本项目为纯前端 SPA，无运行时后端。** 但存在"类后端"逻辑：`src/utils/content.ts`（672 行）作为 Vite 构建时内容插件，承担了后端的"数据聚合 + 序列化 + 接口暴露"职责。

### 【问题】
后端架构审计项 N/A，但对构建时插件审计发现：
1. `HERO_SNIPPET_CODE`（L62-73）硬编码 TypeScript 字符串，与 jiangnan-travel 项目内容耦合
2. `INTERVIEW_ORDER`（L76）硬编码排序优先级数组
3. metrics 字段（L105/148）无结构验证，直接 `Array.isArray ? data.metrics : []` 赋值
4. skills 枚举值（L423-424）用 `as` 强制转换，无运行时验证
5. `scanProjectDetails` 一次性导出全部项目完整 HTML + decisions + retrospective，任一详情页加载全量

### 【原因】
- 构建时插件设计时未考虑数据验证层
- 全量导出为简化虚拟模块设计

### 【影响】
- frontmatter 格式错误会通过类型检查但运行时数据错误
- 项目数增长后详情页 bundle 膨胀

### 【优化建议】
1. HERO_SNIPPET_CODE 外置到文件或 frontmatter
2. INTERVIEW_ORDER 移到 frontmatter order 字段
3. 增加 `parseMetrics` 验证函数（参照 parseDecisionOptions 模式）
4. skills 枚举用类型守卫 `isSkillCategoryPriority(v): v is SkillCategoryPriority`
5. `virtual:project-detail` 按 slug 拆分虚拟模块

### 【修改优先级】
**P2**（优化，metrics 验证为 P1）

---

# 第三部分：前端架构审计

## 3.1 目录结构与组件设计

### 【现状】
- `src/` 9 个子目录，职责清晰
- 16 个组件全部 `<script setup lang="ts">` + scoped style
- Props 100% 类型声明（`defineProps<{}>` 泛型）
- composables 8 个，覆盖主题/光斑/滚动入场/3D 倾斜/视差/磁吸/数字滚动/滚动进度

### 【问题】
1. 通用组件库几乎缺失：`common/` 仅 4 个布局组件，零基础原子组件（Button/Card/Tag/Badge/Input/Modal/Tooltip/Loading/Skeleton/EmptyState 全部缺失）
2. 组件层次不清晰，无 atomic/molecular/organism 分层
3. ArchitectureDiagram 536 行过大，混合"层级图 + 侧边注释 + 图例"三子区域
4. TimelineSection 472 行，主项目卡片化逻辑可拆
5. HeroSection 456 行，可拆出 HeroStats 子组件
6. MetricCard.vue 疑似死代码（ProjectCard 内联了 metric 渲染，未引用 MetricCard）

### 【原因】
- 一直内联实现，未抽离基础组件
- 大组件未及时拆分

### 【影响】
- 组件复用度低
- 大组件维护困难

### 【优化建议】
1. 提取 BaseButton/BaseCard/BaseTag/BaseBadge 四个基础组件
2. ArchitectureDiagram 拆为 ArchLayers/ArchSideNotes/ArchLegend
3. TimelineSection 拆出 TimelineMainProject
4. HeroSection 拆出 HeroStats
5. grep 确认 MetricCard 是否死代码，是则删除或让 ProjectCard 改用

### 【修改优先级】
**P1**（基础组件提取）/ **P2**（大组件拆分）

---

## 3.2 Composable 设计

### 【现状】
8 个 composables，整体设计优秀：
- 全部正确使用 Vue 3 响应式 API
- 全部在 onUnmounted 清理监听器/observer/rAF
- 全部处理 reduced-motion 偏好
- useMouseSpotlight 用引用计数实现单例
- useScrollReveal 有 IntersectionObserver fallback

### 【问题】
1. `reduced-motion` 检查重复 7 次（每个 composable 各自 `window.matchMedia`）
2. useParallax 与 useScrollProgress 结构几乎完全相同（scroll+resize+rAF throttle），仅 update() 计算不同
3. useCountUp 缺少 IntersectionObserver fallback（与 useScrollReveal 不一致）
4. useMagneticHover 多实例各自注册 document mousemove，N 个磁吸按钮 = N 个全局监听器
5. useMouseSpotlight 单例逻辑边界：instanceCount++ 在 reduced-motion 检查之前，提前 return 会导致后续实例跳过注册
6. 用户预期的 useMediaQuery/useViewTransition 不存在，reduced-motion 检查重复且无响应式媒体查询

### 【原因】
- 未提取公共 composable
- 缺少 useMediaQuery 基础设施

### 【影响】
- 代码重复
- 多实例性能风险

### 【优化建议】
1. 提取 `usePrefersReducedMotion()` / `useMediaQuery(query)` composable
2. 提取 `useRafScroll(handler)` 公共 composable
3. useCountUp 加 IntersectionObserver fallback
4. useMagneticHover 验证实例数，>3 则改单例广播
5. useMouseSpotlight 调整 instanceCount++ 位置

### 【修改优先级】
**P1**

---

## 3.3 状态管理与路由

### 【现状】
- 无 Pinia/Vuex，全部本地状态（作品集规模合适）
- vue-router 4.5.0，8 路由全懒加载
- scrollBehavior 支持 savedPosition + hash + 回顶
- afterEach 设置 document.title

### 【问题】
1. 无路由级 loading/error boundary
2. 仅设置 title，未设置 description/og meta
3. ProjectDetail 错误处理用 onMounted redirect，会闪空容器

### 【原因】
- 未实现 useSeoMeta composable
- 错误处理时机靠后

### 【影响】
- SEO 缺口
- 弱网体验差

### 【优化建议】
1. 实现 `useSeoMeta({ title, description, og })` composable
2. 路由级 Suspense fallback
3. ProjectDetail 改用模板内 v-else 渲染 NotFound 或路由守卫前置校验

### 【修改优先级】
**P0**（SEO）/ **P1**（loading/error）

---

## 3.4 TypeScript 与 CSS 架构

### 【现状】
- TS：strict + noUnusedLocals + noUncheckedIndexedAccess 全开（A 级）
- CSS：5 个全局文件 + scoped style，Design Token 体系完整
- `@/*` 别名一致（tsconfig + vite）

### 【问题】
1. tsconfig 未启用 `verbatimModuleSyntax` 和项目引用（composite）
2. ContentMeta 基类半成品：仅 DecisionContent 继承，其余 8 个类型独立重复定义 slug/title/date
3. ContactInfo 未接入 content pipeline（content.ts 无 scanContact），Home.vue 硬编码
4. ContactInfo.email 用 null，项目惯例用 undefined
5. global.css 注释陈旧（引用"Kimi v4"但已到 v7）

### 【原因】
- ContentMeta 设计未落地
- ContactInfo 技术债

### 【影响】
- 类型重复维护
- contact 数据非 SSOT

### 【优化建议】
1. 统一 ContentMeta 策略：全部 extends 或删除
2. ContactInfo 接入 content pipeline 或更新注释
3. 启用 verbatimModuleSyntax + 项目引用
4. 更新 global.css 注释

### 【修改优先级】
**P1**（ContentMeta）/ **P2**（tsconfig）

---

# 第四部分：UI Design Audit

## 4.1 Design System 整体评估

### 【现状】
tokens.css（285 行）定义了完整的 Design Token 体系：
- **Color**：Light + Dark 双主题，Amber 品牌色 + Slate Blue 辅助 + 状态色 + 技术标签色 + Interview 分类色
- **Typography**：Geist Sans + Geist Mono，字号梯 12/13/14/16/18/20/24/32/40/48/56/80px，字重 ≤600，负字距
- **Spacing**：4px 基线，13 档（4-128px）+ 语义档（section-gap/block-gap/item-gap）
- **Radius**：2/4/6/8px + pill，工业精密
- **Shadow**：外阴影克制 + 内阴影斜切（Kimi 标志性材质）
- **Motion**：easing 4 种 + duration 5 档 + stagger 3 档
- **Layout**：content-max 720px / layout-max 1200px / nav-height 4rem
- **Aurora/Glow/Glass/Mesh**：丰富视觉系统 token

### 【问题】
1. 硬编码色集中地：
   - ArchitectureDiagram：L141-166 `#8b5cf6/#ef4444/#14b8a6/#3b82f6` 及 dark 模式 `#a78bfa/#f87171/#2dd4bf/#60a5fa`
   - WorkflowDiagram：L288/302/376/381 `#3b82f6/#8b5cf6` + `rgba(59,130,246,0.3)`
   - RetrospectiveSection：L43/51/59/197/203/207 `rgba(5,150,105,0.20)/rgba(217,119,6,0.20)/rgba(37,99,235,0.20)`
   - Resume print 样式：L173/179/184/205 `#999/#d97706/#000/#666`
2. Magic Number：
   - BackToTop L8 `scrollY > 400`、L52-53 `2.5rem`
   - NavBar L49 `current > 120`、L55 `current > 16`、L269-270 `2.25rem`
   - HeroSection L169-173 `top:-15%/right:-5%/500px/blur(80px)`
   - TimelineSection L191 `4px`、L201-202 `7px`、L228-229 `9px`
   - About L94 `max-width:36rem`、L118 `margin-top:0.375em`
3. global.css 注释引用"Kimi 第 X 原则"但部分提到 v4，当前已 v7

### 【原因】
- 复杂图表组件（ArchitectureDiagram/WorkflowDiagram）为快速实现直接硬编码
- 部分 spacing 尺寸未抽象为 token

### 【影响】
- 暗色模式下硬编码色不随主题切换
- 维护时需逐处修改

### 【优化建议】
1. ArchitectureDiagram 硬编码色提升为 `--color-cat-core/advanced/infra/data` 语义 token
2. WorkflowDiagram 角色色提升为 `--color-role-human/ai/ai-assist` token
3. RetrospectiveSection 语义色提升为 `--glow-success/warning/info` token
4. 控件尺寸统一为 `--control-size: 2.25rem` / `--control-size-lg: 2.5rem`
5. 装饰光斑尺寸提升为 `--aurora-glow-size` / `--blur-aurora`
6. 更新 global.css 注释为 v7

### 【修改优先级】
**P1**（硬编码色）/ **P2**（Magic Number）

---

## 4.2 组件级 UI 审计

### 【现状】
逐项检查：

| 组件 | 现状 | 问题 |
|------|------|------|
| 颜色 | Token 体系完整，Light/Dark 双主题 | ArchitectureDiagram/WorkflowDiagram/RetrospectiveSection 硬编码色 |
| 字体 | Geist Sans + Geist Mono，自托管 woff2，font-display: swap | 无问题 |
| 字号 | 12 档梯 + 语义别名 | 无问题 |
| 留白 | 4px 基线 13 档 | 部分组件 Magic Number |
| 阴影 | 外阴影克制 + 内阴影斜切 | 无问题 |
| 圆角 | 2/4/6/8px + pill | 无问题 |
| 按钮 | 内联实现 3+ 处（HeroSection CTA/BackToTop/ThemeToggle/NavBar hamburger） | 缺 BaseButton，样式不一致 |
| 卡片 | glass 样式重复 14 处 | 缺 BaseCard |
| 图标 | lucide-vue-next 0.460.0 | 无问题 |
| Section | page/page__header/page__eyebrow/page__title 统一 | About 用 about__header 不一致 |
| Hero | HeroSection 456 行，stats + code + CTA | 可拆 HeroStats |
| Footer | 224 行，sitemap + about + 版权 + git 时间戳 | 无问题 |
| 导航 | NavBar 334 行，logo + 桌面 + 主题 + 移动汉堡 | 移动菜单无 focus trap |
| Badge | 内联实现 | 缺 BaseBadge |
| Tag | 3 处重复 | 缺 BaseTag |
| Timeline | TimelineSection 472 行，进度条 + 阶段卡 + highlights | 可拆 TimelineMainProject |
| Markdown | MarkdownContent 279 行，v-html + 样式 | 无 sanitize（构建时 markdown html:false 风险低） |
| 代码块 | code-theme.css，始终深色，双内阴影斜切 | 无问题 |
| 表格 | 无 | N/A |
| 弹窗 | 无 | N/A |
| Tooltip | 无 | N/A |
| Loading | 无 | 缺 BaseLoading |
| 404 | NotFound 116 行，Aurora + 返回首页 | 缺 noindex + 多出口 |
| Empty State | 无 | 缺 BaseEmptyState |

### 【问题】
基础组件严重缺失，导致重复内联

### 【原因】
- 一直按业务域开发，未抽离基础组件

### 【影响】
- 视觉一致性靠人工维护，容易漂移
- 维护成本高

### 【优化建议】
优先提取 4 个基础组件：BaseButton / BaseCard / BaseTag / BaseBadge

### 【修改优先级】
**P1**

---

# 第五部分：视觉一致性检查

## 5.1 品牌统一性

### 【现状】
- Geist Sans + Geist Mono 自托管字体，全站统一
- Amber 品牌色 + Slate Blue 辅助色，语义化使用
- Kimi 克制路线：纯黑纯白两极 + 双内阴影工业材质 + 零装饰渐变
- 噪点纹理 + 鼠标光斑 + Aurora 极光建立全站氛围

### 【问题】
1. **.glass 样式 14 处手动复制**，各处略有差异（部分有 saturate(180%)，部分没有；部分有 inset-bevel，部分没有）
2. **按钮样式不一致**：HeroSection CTA / BackToTop / ThemeToggle / NavBar hamburger 各自内联，尺寸/圆角/过渡不同
3. **Tag 样式不一致**：ProjectCard / ProjectHeader / TimelineSection 三处 tag 样式略有差异
4. **page__header 命名不一致**：About 用 `about__header`，其他页用 `page__header`
5. **focus-visible 样式不一致**：仅 Resume.vue 有 scoped focus-visible 样式，其他页依赖全局 :focus-visible

### 【原因】
- 缺少基础组件，各处内联实现
- 命名规范未强制

### 【影响】
- 视觉细节漂移
- 不像同一个设计系统的产物

### 【优化建议】
1. 14 处 glass 改为引用全局 `.glass` 类
2. 提取 BaseButton 统一按钮
3. 提取 BaseTag 统一 tag
4. About 的 `about__header` 改为 `page__header`
5. 全站统一 focus-visible 样式（提取到 global.css 或 BaseButton）

### 【修改优先级】
**P1**

---

## 5.2 间距与节奏

### 【现状】
- Spacing token 13 档，语义档（section-gap/block-gap/item-gap）清晰
- 大部分组件用 token

### 【问题】
- 部分组件 Magic Number：HeroSection 光斑尺寸、TimelineSection 节点尺寸、About max-width

### 【影响】
- 轻微，不影响整体节奏

### 【优化建议】
Magic Number 提升为 token

### 【修改优先级】
**P2**

---

# 第六部分：交互体验检查

## 6.1 交互状态覆盖

### 【现状】
- Hover：全局 `.glow-hover` / `.link-underline` / `.card-accent` 工具类
- Focus：全局 `:focus-visible` 2px solid Amber
- Active：部分按钮有 :active
- Transition：全局 page transition + micro-interaction 工具类
- 滚动：smooth scroll-behavior + scroll-margin-top
- 导航：NavBar 滚动隐藏/显示 + BackToTop
- 反馈：useCountUp 数字动画 + useScrollReveal 入场动画

### 【问题】
1. **移动端菜单无 focus trap**：NavBar 移动汉堡菜单打开后，键盘用户焦点会逃出菜单
2. **无 Esc 关闭**：移动菜单无 @keydown.esc
3. **Loading 状态全站缺失**：8 个页面均无 loading skeleton
4. **Error 状态全站缺失**：5 个内容页 v-if 为 false 时静默空白
5. **Empty 状态全站缺失**：5 个内容页数据为空时无提示
6. **Skeleton 缺失**：无骨架屏组件
7. **微交互不一致**：仅 Resume.vue 有 scoped focus-visible，其他页无

### 【原因】
- 未实现状态完整性三态
- 移动菜单可访问性 overlooked

### 【影响】
- 弱网/数据异常时体验差
- 键盘用户体验差

### 【优化建议】
1. NavBar 移动菜单加 focus trap + Esc 关闭
2. 实现 BaseLoading/BaseSkeleton/BaseEmptyState
3. 5 个内容页增加空态 UI
4. 全站统一 focus-visible

### 【修改优先级】
**P0**（移动菜单 a11y）/ **P1**（三态）

---

## 6.2 现代Web体验

### 【现状】
- View Transitions API 主题切换（Chrome 111+）
- IntersectionObserver 滚动入场
- CSS `scroll-behavior: smooth`
- `prefers-reduced-motion` 全站降级
- 鼠标光斑 + 3D 倾斜 + 视差 + 磁吸

### 【问题】
- 无页面切换进度条
- 无 Skeleton

### 【影响】
- 弱网感知慢

### 【优化建议】
路由级 Suspense + Skeleton + 顶部进度条

### 【修改优先级】
**P1**

---

# 第七部分：动画审计

## 7.1 动画系统

### 【现状】
motion.css（174 行）+ global.css 工具类 + 8 个 composables：
- **进入动画**：useScrollReveal（data-reveal 状态机 + stagger group）
- **滚动动画**：useScrollProgress + useParallax
- **Hover 动画**：.glow-hover / .link-underline / .card-accent / useTilt3d / useMagneticHover
- **数字动画**：useCountUp（easeOutQuart + IntersectionObserver 触发）
- **背景动画**：Aurora drift（20s 缓慢漂移）+ 噪点纹理
- **Hero 动画**：float + tilt + 光斑
- **SVG 动画**：WorkflowDiagram / ArchitectureDiagram 节点错峰入场
- **页面切换**：fade + scale + blur（global.css L303-321）
- **Reveal**：data-reveal + data-reveal-direction（up/down/left/right）+ data-stagger-group
- **Parallax**：useParallax CSS 变量驱动
- **Scroll Progress**：useScrollProgress
- **Animation Timing**：duration 5 档（150/250/500/600/800ms）
- **Animation Curve**：ease-out / ease-in-out / ease-spring / ease-bounce

### 【亮点】
1. motion.css 的 `animation-fill-mode: backwards` 修复了 hover 覆盖问题（Phase 4 Hotfix），注释详尽
2. stagger group 用 CSS animation 而非 transition，避免与 scoped transition 冲突
3. reduced-motion 双重保障：composable 检查 + CSS 强制覆盖
4. IntersectionObserver fallback（useScrollReveal）

### 【问题】
1. **动画统一性**：page transition 在 global.css（fade+scale+blur）和 DefaultLayout.vue（fade only）两处定义，DefaultLayout 覆盖了 global.css 的增强过渡
2. **动画数量**：丰富但不过多，符合 Developer Academic 克制路线
3. **动画高级感**：stagger + easing curve 设计精细，达到大厂水平
4. **HeroSection 4 个 count-up 实例**：setup 顶层创建 4 个 IntersectionObserver，数量偏多

### 【原因】
- DefaultLayout.vue 的 scoped style 覆盖了 global.css 的 page transition

### 【影响】
- 页面切换效果退化为简单 fade，失去 scale+blur 的层次感

### 【优化建议】
1. 删除 DefaultLayout.vue 的 scoped page transition，让 global.css 的增强过渡生效
2. HeroSection stats 用 useCountUpList 批量管理，减少 observer 实例
3. 考虑 useParallax 在移动端禁用（避免晕眩）

### 【修改优先级】
**P2**

---

# 第八部分：Design System 检查

## 8.1 Token 体系完整性

### 【现状】
tokens.css 定义了 9 类 token：
- ✅ Color Token（Light + Dark）
- ✅ Typography Token（font/size/weight/tracking/leading）
- ✅ Spacing Token（4px 基线 13 档 + 语义档）
- ✅ Shadow Token（外阴影 4 档 + 内阴影 3 档）
- ✅ Radius Token（2/4/6/8px + pill）
- ✅ Elevation Token（surface/surface-elevated + inset-bevel）
- ✅ Border Token（border/border-strong）
- ✅ Animation Token（duration 5 档 + stagger 3 档）
- ✅ Transition Token（transition-fast/normal）
- ✅ Component Token（glass/aurora/glow/mesh/spotlight）
- ✅ Layout Token（max-width/nav-height/section-padding-y）

### 【问题】
仍存在：
1. **Magic Number**：BackToTop `scrollY > 400`、NavBar `current > 120/16`、控件尺寸 `2.25rem/2.5rem`、装饰光斑 `500px/blur(80px)`、Timeline 节点 `7px/9px`
2. **Hard Code 颜色**：ArchitectureDiagram/WorkflowDiagram/RetrospectiveSection/Resume print
3. **随机间距**：About `max-width:36rem`、`margin-top:0.375em`
4. **重复 CSS**：.glass 14 处、page-header 5 处、tag 3 处

### 【原因】
- 复杂图表组件快速实现时硬编码
- 基础组件缺失导致重复

### 【影响】
- 暗色模式下硬编码色不切换
- 维护成本高

### 【优化建议】
1. 硬编码色提升为语义 token
2. Magic Number 提升为 token
3. 14 处 glass 改为引用全局类
4. 提取 BaseTag/BaseButton 消除重复

### 【修改优先级】
**P1**

---

## 8.2 Token 命名规范

### 【现状】
- 命名一致：`--color-*` / `--text-*` / `--space-*` / `--radius-*` / `--shadow-*` / `--duration-*` / `--ease-*`
- 语义别名：`--text-caption` / `--section-gap` / `--block-gap`
- Light/Dark 用 `[data-theme='dark']` 覆盖

### 【问题】
- `--text-xs` 和 `--text-micro` 都是 0.75rem，语义别名但值相同
- `--font-sans` 是 `--font-body` 的别名，冗余

### 【影响】
- 轻微，不影响使用

### 【优化建议】
- 评估是否合并 `--text-xs` / `--text-micro`
- 评估是否移除 `--font-sans` 别名

### 【修改优先级】
**P3**

---

# 第九部分：性能审计

## 9.1 Core Web Vitals

### 【现状】
TECHNICAL_DEBT.md 记录：
- LCP：达标
- INP：达标
- FCP：达标
- **CLS：0.3756（超标，目标 <0.1）** — Footer CLS + 字体加载

### 【问题】
1. **CLS 0.3756 超标**：字体加载导致 FOIT/FOUT 偏移
2. **字体预加载缺失**：index.html 有 Google Fonts preconnect 但无 `<link rel="preload" as="font">`
3. **无 vendor chunk 分离**：vue/vue-router/lucide-vue-next 混在主 chunk，主包 109.09 kB / gzip 42.26 kB
4. **ProjectDetail 全量加载**：virtual:project-detail 一次性导出全部项目 HTML
5. **useMagneticHover 多实例 document mousemove**：N 个磁吸按钮 = N 个全局监听器
6. **HeroSection 4 个 IntersectionObserver**：setup 顶层创建

### 【原因】
- 字体预加载 overlooked
- vite.config.ts 无 build.rollupOptions 优化
- 虚拟模块设计为全量导出

### 【影响】
- CLS 影响用户体验和 SEO
- 长期缓存效率低

### 【优化建议】
1. index.html 添加字体 `<link rel="preload" as="font" crossorigin>`
2. vite.config.ts 添加 `manualChunks: { vendor: ['vue','vue-router'], icons: ['lucide-vue-next'] }`
3. virtual:project-detail 按 slug 拆分
4. useMagneticHover 改单例广播
5. HeroSection stats 用 useCountUpList

### 【修改优先级】
**P0**（CLS）/ **P1**（vendor 分离）/ **P2**（项目拆分）

---

## 9.2 Bundle 与加载策略

### 【现状】
- 路由级懒加载（8 chunk）
- CSS 代码分割（默认 cssCodeSplit: true）
- 图片 `loading="lazy"` + `decoding="async"` + `import.meta.glob` 按需加载
- Shiki 构建时预渲染，运行时零 WASM
- markdown-it + Shiki 单例缓存
- 字体仅 woff2，font-display: swap

### 【问题】
- 无 manualChunks vendor 分离
- 无 sourcemap（生产默认 false）
- 无 chunk size warning 调整

### 【影响】
- 长期缓存效率低（每次构建 vendor hash 变）

### 【优化建议】
添加 `build.rollupOptions.output.manualChunks` + `sourcemap: 'hidden'`

### 【修改优先级】
**P1**

---

## 9.3 动画性能

### 【现状】
- 仅动画 compositor 友好属性（transform/opacity）
- rAF throttle 全覆盖
- will-change 有节制
- reduced-motion 降级

### 【问题】
- 无问题

### 【影响】
- 无

### 【修改优先级】
无

---

# 第十部分：代码质量

## 10.1 工具链

### 【现状】
- ✅ TypeScript strict 全开 + noUnusedLocals + noUncheckedIndexedAccess（A 级）
- ✅ vue-tsc 类型检查集成到 build
- ✅ 11 个 E2E 验证脚本（163 断言主回归）
- ❌ **无 ESLint**
- ❌ **无 Prettier**
- ❌ **无 husky / lint-staged / commitlint**
- ❌ **无 CI（GitHub Actions）**
- ❌ **无 Vitest 单元测试**
- ❌ **无 @vue/test-utils 组件测试**
- ❌ **无 playwright.config.ts**（配置散落在 .mjs）
- ❌ **无 .nvmrc / .editorconfig**

### 【问题】
代码质量工具链几乎完全缺失，唯一防线是 `vue-tsc --noEmit && vite build`

### 【原因】
- RC 阶段聚焦功能，工程化 deferred

### 【影响】
- 代码风格靠人工维护
- commit 格式无强制
- PR 无自动检查
- 重启 Roadmap 风险高

### 【优化建议】
重启 Roadmap 前必须补齐：
1. ESLint 9 Flat Config + Prettier
2. husky + lint-staged + commitlint
3. `.github/workflows/ci.yml`
4. `playwright.config.ts` + .mjs 迁移为 `*.spec.ts`
5. Vitest + @vue/test-utils
6. `.nvmrc` + `.editorconfig`

### 【修改优先级】
**P0**

---

## 10.2 代码质量

### 【现状】
- 命名规范：组件 PascalCase，composable use 前缀 camelCase，类型 PascalCase
- TypeScript：无 any/as any/@ts-ignore（仅 content.ts 枚举 as 强制转换）
- 重复代码：.glass 14 处、count-up 2 处、scroll 2 处、nav 2 处、tag 3 处
- 死代码：MetricCard 疑似未使用、WorkflowDiagram.data prop 声明却不用、About L65 被 L69 覆盖
- 复杂函数：content.ts 672 行，但职责清晰分函数
- 注释：质量高，含设计决策说明（motion.css 的 fill-mode 修复注释尤其详细）

### 【问题】
1. DecisionSection.vue L76/79 + RetrospectiveSection.vue L94 用 index 作 v-for key
2. NavBar.vue L45 `let lastScroll` 用 let 而非 ref
3. WorkflowDiagram.vue L7-10 prop 声明却不用（死 prop）
4. About.vue L65 `border-bottom` 被 L69 `border` 简写覆盖（CSS bug）
5. MetricCard.vue 疑似死代码
6. content.ts metrics 无结构验证
7. content.ts HERO_SNIPPET_CODE/INTERVIEW_ORDER 硬编码

### 【原因】
- v-for key 用 index 是常见反模式
- CSS 声明顺序问题

### 【影响】
- 静态数据下 index key 无问题，但动态数据会出 bug
- About L65 设计意图丢失

### 【优化建议】
1. v-for key 改为稳定唯一值
2. NavBar lastScroll 改 ref
3. 删除 WorkflowDiagram 死 prop
4. 修复 About CSS 冲突
5. grep 确认 MetricCard 死代码
6. content.ts 加 parseMetrics 验证

### 【修改优先级】
**P0**（About CSS bug）/ **P1**（v-for key + 死代码）

---

# 第十一部分：用户体验

## 11.1 信息层级与视觉节奏

### 【现状】
- Hero：Who(姓名) + What(身份) + Why(指标) + Next(CTA) + Code Snippet，层次分明
- Timeline：垂直进度条 + 阶段卡 + highlights，叙事清晰
- ProjectDetail：封面 + 指标 + 正文 + 架构图 + 复盘 + 决策 + 导航，结构完整
- Skills：三组分类 + chips + 正文，层次清晰
- About：facts + 引言 + 正文，`<dl>/<dt>/<dd>` 语义最佳

### 【问题】
- 无明显问题

### 【影响】
- 无

### 【修改优先级】
无

---

## 11.2 首屏吸引力与作品展示

### 【现状】
- Hero：Aurora 极光 + 噪点纹理 + 鼠标光斑 + 代码卡 + stats 数字动画，首屏冲击力强
- 项目展示：ProjectCard featured 模式 + 封面截图 + 标签 + metrics
- ProjectDetail：ArchitectureDiagram 层级图 + DecisionSection 方案对比 + RetrospectiveSection 复盘三栏

### 【问题】
- ProjectDetail 无面包屑返回列表

### 【影响】
- 深链用户转化率低

### 【优化建议】
ProjectDetail 增加面包屑

### 【修改优先级】
**P1**

---

## 11.3 移动端与响应式

### 【现状】
- 断点：640/768/1024/1280/1536px
- 移动端汉堡菜单
- `prefers-reduced-motion` 全覆盖
- `hover: none` 检查（useMouseSpotlight）

### 【问题】
1. 移动菜单无 focus trap + Esc 关闭
2. useParallax 未在移动端禁用（可能晕眩）
3. useMagneticHover 未检查 hover:none（触摸设备空跑注册）

### 【影响】
- 键盘用户体验差
- 移动端视差可能晕眩

### 【优化建议】
1. 移动菜单加 focus trap + Esc
2. useParallax 移动端禁用
3. useMagneticHover 加 hover:none 检查

### 【修改优先级】
**P0**（移动菜单 a11y）/ **P2**（视差/磁吸）

---

## 11.4 无障碍

### 【现状】
- 语义化 HTML：`<nav>/<main>/<header>/<footer>/<section>/<article>/<dl>/<blockquote>/<details>/<summary>/<ol>/<time>`
- aria-label / aria-hidden / aria-labelledby 使用广泛
- `:focus-visible` 全局样式
- `<details>/<summary>` 原生折叠（InterviewQuestion 最佳实践）
- `prefers-reduced-motion` 全覆盖
- 色点 + 文字双重表达（Interview 分类色）

### 【问题】
1. NavBar 移动菜单无 focus trap
2. NotFound 无 `role="alert"` / `aria-live`
3. DecisionSection "已选" badge 无 aria-label 关联方案名
4. RetrospectiveSection 色点无 aria-hidden
5. MetricCard 无 aria-label
6. 全站仅 Resume.vue 有 scoped focus-visible

### 【影响】
- 屏幕阅读器体验局部缺陷

### 【优化建议】
1. 移动菜单 focus trap
2. NotFound 加 role="alert"
3. DecisionSection badge 加 aria-label
4. RetrospectiveSection 色点加 aria-hidden
5. 统一 focus-visible

### 【修改优先级】
**P0**（移动菜单）/ **P1**（其他）

---

# 第十二部分：最终评分

| 维度 | 评分 | 扣分原因 |
|------|------|----------|
| 架构 | 8.0/10 | -1.0 ProjectDetail 全量加载；-0.5 ContentMeta 半成品；-0.5 无 route loading/error boundary |
| 代码质量 | 7.5/10 | -1.0 无 ESLint/Prettier/husky；-0.5 v-for index key；-0.5 死代码（MetricCard/WorkflowDiagram prop）；-0.5 About CSS bug |
| 前端工程 | 8.0/10 | -1.0 通用组件库缺失；-0.5 .glass 14 处重复；-0.5 composables 重复逻辑 |
| 后端工程 | N/A | 纯前端项目（构建时插件审计见第二部分） |
| UI 设计 | 8.5/10 | -0.5 硬编码色（ArchitectureDiagram/WorkflowDiagram）；-0.5 Magic Number；-0.5 基础组件缺失 |
| UX 体验 | 7.0/10 | -1.0 Loading/Error/Empty 三态缺失；-1.0 移动菜单无 focus trap；-0.5 SEO 缺口；-0.5 无面包屑 |
| 视觉一致性 | 7.5/10 | -1.0 .glass 14 处重复；-0.5 按钮样式不一致；-0.5 Tag 样式不一致；-0.5 page__header 命名不一致 |
| Design System | 8.0/10 | -1.0 硬编码色；-0.5 Magic Number；-0.5 重复 CSS |
| 动画设计 | 8.5/10 | -0.5 page transition 两处定义冲突；-0.5 HeroSection 4 个 observer；-0.5 useParallax 移动端未禁用 |
| 性能 | 7.5/10 | -1.0 CLS 0.3756 超标；-0.5 无 vendor 分离；-0.5 字体预加载缺失；-0.5 ProjectDetail 全量加载 |
| 可维护性 | 8.0/10 | -1.0 无 CI/Git hooks；-0.5 无单测；-0.5 重复代码 |
| 扩展性 | 7.0/10 | -1.5 通用组件库缺失导致复用度低；-1.0 ContentMeta 半成品；-0.5 virtual:project-detail 全量 |
| 作品集展示效果 | 8.5/10 | -0.5 SEO 缺口影响传播；-0.5 ProjectDetail 无面包屑；-0.5 无 Loading |

**综合评分**：**7.9 / 10**

---

# Project Full Engineering Audit Report — 10 项总结

## ① 全站优点

1. **Design Token 体系完整**：tokens.css 9 类 token 全覆盖，Light/Dark 双主题，Kimi 克制路线落地扎实
2. **构建时 SSOT 架构**：Markdown → Vite 插件 → 虚拟模块，运行时零解析开销，Shiki 构建时预渲染
3. **TypeScript 严格度 A 级**：strict + noUnusedLocals + noUncheckedIndexedAccess 全开
4. **Motion System 精细**：stagger group + fill-mode 修复 + reduced-motion 双重保障，达到大厂水平
5. **文档体系 A+**：13 份根 .md + docs/ 完整目录树，SSOT 原则贯彻，HANDOFF 可接手
6. **a11y 基础良好**：语义化 HTML + aria + `<details>/<summary>` 原生折叠 + 色点文字双表达
7. **图片性能最优**：`import.meta.glob` 按需 + `loading="lazy"` + `decoding="async"`
8. **字体策略合理**：Geist 自托管 woff2 + font-display: swap + unicode-range
9. **composables 设计优秀**：8 个 composable 全部 onUnmounted 清理 + reduced-motion + SSR 安全
10. **E2E 覆盖强**：163 断言主回归 + 11 个 phase 验证脚本

## ② 全站缺点

1. **工程化工具链缺失**：无 ESLint/Prettier/husky/commitlint/CI/单测
2. **通用组件库缺失**：Button/Card/Tag/Badge/Loading/Skeleton/EmptyState 全部内联
3. **.glass 样式 14 处手动复制**：DRY 严重违规
4. **硬编码色**：ArchitectureDiagram/WorkflowDiagram/RetrospectiveSection/Resume print
5. **三态缺失**：Loading/Error/Empty 全站缺失
6. **SEO 缺口**：子页 meta 全缺，NotFound 缺 noindex
7. **CLS 0.3756 超标**：字体预加载缺失
8. **ContentMeta 半成品**：8 个类型重复定义 slug/title/date
9. **v-for index key**：DecisionSection/RetrospectiveSection
10. **移动菜单无 focus trap**

## ③ 最大短板

**工程化工具链完全缺失**（无 ESLint/Prettier/husky/CI）—— 这是阻碍项目从"优秀个人作品集"升级到"大厂工程项目"的最大瓶颈。一旦重启新 Roadmap，无自动化保障质量，多人协作时风格必然漂移。

## ④ 最值得保留的设计

1. **Kimi 克制路线 Design Token 体系**：纯黑纯白两极 + 双内阴影工业材质 + Amber 语义色，视觉辨识度高
2. **构建时 SSOT 内容架构**：Markdown → Vite 插件 → 虚拟模块，运行时零开销，内容与代码解耦
3. **Motion System 的 fill-mode 修复**：`animation-fill-mode: backwards` 解决 hover 覆盖，注释详尽，是大厂级 CSS 细节
4. **`<details>/<summary>` 原生折叠**：InterviewQuestion 可访问性最优解
5. **useMouseSpotlight 引用计数单例**：全站只注册一次光斑监听

## ⑤ 最值得重构的模块

1. **ArchitectureDiagram.vue（536 行）**：拆为 ArchLayers/ArchSideNotes/ArchLegend，硬编码色提升为 token
2. **TimelineSection.vue（472 行）**：拆出 TimelineMainProject
3. **Skills.vue 三段重复 article（L51-128）**：抽 SkillCategoryCard 组件
4. **.glass 14 处重复**：统一引用全局类
5. **ContentMeta 半成品**：8 个类型统一 extends

## ⑥ Design System 建议

1. **补全语义 token**：
   - `--color-cat-core/advanced/infra/data`（ArchitectureDiagram）
   - `--color-role-human/ai/ai-assist`（WorkflowDiagram）
   - `--glow-success/warning/info`（RetrospectiveSection）
   - `--control-size/control-size-lg`（按钮尺寸）
   - `--aurora-glow-size/blur-aurora`（装饰光斑）
2. **提取基础组件**：BaseButton/BaseCard/BaseTag/BaseBadge/BaseLoading/BaseSkeleton/BaseEmptyState
3. **统一 .glass 使用**：14 处手动复制改为引用全局类
4. **统一 page__header 命名**：About 的 about__header 改为 page__header
5. **统一 focus-visible 样式**：提取到 global.css 或 BaseButton

## ⑦ UI 重构建议

1. **提取 BaseButton**：统一 HeroSection CTA / BackToTop / ThemeToggle / NavBar hamburger
2. **提取 BaseCard**：统一 ProjectCard / MetricCard / DecisionSection / RetrospectiveSection
3. **提取 BaseTag**：统一 ProjectCard / ProjectHeader / TimelineSection
4. **拆分大组件**：ArchitectureDiagram（536 行）→ 3 子组件；TimelineSection（472 行）→ 拆出主项目卡；HeroSection（456 行）→ 拆出 HeroStats
5. **修复 About CSS bug**：L65 border-bottom 被 L69 覆盖
6. **修复 page transition 冲突**：DefaultLayout.vue scoped style 覆盖了 global.css 的增强过渡

## ⑧ 动画升级建议

1. **统一 page transition**：删除 DefaultLayout.vue scoped 过渡，让 global.css 的 fade+scale+blur 生效
2. **HeroSection stats 批量化**：用 useCountUpList 减少 4 个 IntersectionObserver
3. **useParallax 移动端禁用**：避免晕眩
4. **路由级 Suspense + Skeleton**：弱网感知优化
5. **保留现有 Motion System**：stagger + fill-mode 修复 + reduced-motion 已达大厂水平，无需大改

## ⑨ 架构升级建议

1. **补齐工程化工具链**（P0）：ESLint 9 + Prettier + husky + lint-staged + commitlint + CI + .nvmrc + .editorconfig
2. **playwright.config.ts + .mjs 迁移**（P1）：11 个 .mjs 重构为标准 `*.spec.ts`
3. **引入 Vitest + @vue/test-utils**（P2）：覆盖 composables 单测
4. **ContentMeta 统一**（P1）：8 个类型 extends ContentMeta
5. **ContactInfo 接入 content pipeline**（P1）：消除 Home.vue 硬编码
6. **virtual:project-detail 按 slug 拆分**（P2）：避免全量加载
7. **vendor chunk 分离**（P1）：vue/vue-router/lucide 独立 chunk
8. **字体预加载**（P0）：修复 CLS
9. **实现 useSeoMeta composable**（P0）：路由级 SEO
10. **提取 useMediaQuery / usePrefersReducedMotion / useRafScroll**（P1）：消除 composables 重复

## ⑩ 下一阶段 Roadmap

### Phase 0：工程化工具链补齐（P0，重启 Roadmap 前必须）
- ESLint 9 Flat Config + Prettier
- husky + lint-staged + commitlint
- `.github/workflows/ci.yml`
- `.nvmrc` + `.editorconfig`
- playwright.config.ts

### Phase 1：基础组件库（P1）
- BaseButton / BaseCard / BaseTag / BaseBadge
- BaseLoading / BaseSkeleton / BaseEmptyState
- 14 处 .glass 改为引用全局类

### Phase 2：状态完整性（P1）
- 路由级 Suspense + Skeleton
- 5 个内容页 Empty 状态
- useSeoMeta composable + 子页 SEO
- NotFound noindex + 多出口

### Phase 3：Composables 优化（P1）
- useMediaQuery / usePrefersReducedMotion
- useRafScroll
- useCountUpList
- useMagneticHover 单例广播
- useCountUp IntersectionObserver fallback

### Phase 4：性能优化（P0-P2）
- 字体预加载（P0，修 CLS）
- vendor chunk 分离（P1）
- ProjectDetail 按 slug 拆分（P2）
- HeroSection stats 批量化（P2）

### Phase 5：大组件拆分（P2）
- ArchitectureDiagram → 3 子组件
- TimelineSection → 拆出主项目卡
- HeroSection → 拆出 HeroStats
- Skills.vue → SkillCategoryCard

### Phase 6：Design System 收敛（P1-P2）
- 硬编码色提升为语义 token
- Magic Number 提升为 token
- page__header 命名统一
- focus-visible 统一
- ContentMeta 统一

### Phase 7：a11y 增强（P0-P1）
- NavBar 移动菜单 focus trap + Esc（P0）
- NotFound role="alert"（P1）
- DecisionSection badge aria-label（P1）
- RetrospectiveSection 色点 aria-hidden（P1）

### Phase 8：测试体系（P2）
- .mjs → *.spec.ts 迁移
- Vitest 组件单测
- @vue/test-utils

### Phase 9：死代码清理（P1）
- MetricCard 确认是否删除
- WorkflowDiagram 死 prop
- About CSS bug
- v-for index key 修复
- NavBar lastScroll 改 ref

---

## 实施约束

根据用户要求：
1. **不直接修改代码，先输出审计报告**
2. 用户确认审计报告后，逐项实施优化
3. 每次只完成一个独立优化主题
4. 每完成一个主题，更新相关设计文档、开发文档、CHANGELOG 和任务清单
5. 每次修改结束后重新执行构建、类型检查、Lint、测试
6. 始终保持全站设计语言、组件规范和工程规范的一致性

**等待用户确认审计报告后开始实施。**

---

*审计报告生成时间：2026-07-18*
*审计模式：只读*
*下次行动：等待用户确认 → 按 Roadmap Phase 0 → Phase 9 逐项实施*
