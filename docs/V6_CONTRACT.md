# Portfolio v6.0「可触摸的工程工作台」实施契约

> 本文件是 v6.0 并行实施的共同契约。所有 worker 必须先读本文件与自己的任务说明；不要修改不属于自己 write scope 的文件。遇到确实需要跨 scope 的改动，先在共享任务/消息里说明，由 lead 协调。

## 1. 目标与不可突破的底线

- 保留 **Warm Stone × Charcoal Ink × Deep Forest Pine**（`#f3efe8` / `#191815` / `#1e4e3d`，深色 `#131311` / `#f3efe8` / `#6eb89b`），60-30-10。禁止蓝紫渐变、粒子背景、玻璃拟态发光边框、悬浮光球、霓虹光晕。
- 严格 3 个运行时依赖：`vue`、`vue-router`、`lucide-vue-next`。零新增依赖、零外部音效/图片资源，全部原生 API + CSS。
- 所有数字、链路、证据必须来自真实内容，不虚构性能数字。保持 `prefers-reduced-motion`、375/768/1280 零横向溢出、WCAG AA 对比度、深色模式 A4 打印（白底黑字、无隐形字）。
- 交互音效默认静音；所有新交互必须键盘可达、有 `aria-*`/焦点样式、触屏可用。
- 不执行 git commit / push / deploy（由 lead 统一处理）。不要运行会改写 git 历史的命令。

## 2. 文件所有权（write scope）

| Owner | 文件 |
|---|---|
| `core-engines` | `src/composables/useViewTransition.ts`、`useSound.ts`、`useScrollChoreography.ts`、`usePointerCraft.ts`、`src/components/common/SlidingPill.vue`、`SoundToggle.vue`、`src/styles/tokens.css`、`src/styles/global.css` |
| `shell-nav` | `src/components/common/NavBar.vue`、`CommandBar.vue`、`BackToTop.vue`、`Footer.vue` |
| `home-workbench` | `src/pages/Home.vue`、`src/components/home/EngineeringWorkbench.vue` |
| `xray-transitions` | `src/components/home/ProjectGallery.vue`、`TechXRay.vue`、`src/data/tech-evidence.ts` |
| `detail-workbench` | `src/pages/ProjectDetail.vue`、`src/components/project/ChallengeAccordion.vue`、`ArchitectureDiagram.vue`、`ProjectCover.vue`、`src/content/projects/*.md`、`src/data/architecture/index.ts`、`src/utils/content.ts`（仅项目挑战解析）、`src/types/project.ts` |
| `secondary-pages` | `src/pages/Resume.vue`、`AiEngineering.vue`、`About.vue`、`NotFound.vue`、`src/content/resume/index.md`、`src/content/personal/about.md`、`src/content/ai-engineering/index.md`、`src/data/ai-workflow.ts`、`src/data/ai-governance.ts`、`src/data/about-timeline.ts` |
| `verifier-v6` | `release-gate-v6.mjs`、`test-results/v6/**`（不修改源码） |
| `lead` | 集成、`src/main.ts`、`package.json`、`ARCHITECTURE.md`、`CHANGELOG.md`、最终修复、git、部署 |

`Home.vue` 只由 `home-workbench` 写；它导入 `<ProjectGallery />`（由 `xray-transitions` 新建，默认导出、无必需 props）。`ProjectGallery.vue` 内部包含 Bento 项目卡 + 技术栈 X-Ray 聚光灯完整模块。

## 3. 共享引擎 API 契约

### 3.1 `useSound.ts` + `SoundToggle.vue`

```ts
export type SoundKind = 'tick' | 'confirm' | 'copy' | 'alert'
export const SOUND_STORAGE_KEY = 'site-sound' // 'on' | 'off'，默认 off
export function useSound(): {
  soundEnabled: Ref<boolean>
  toggleSound: () => void
  setSoundEnabled: (on: boolean) => void
  playSound: (kind: SoundKind) => void
}
```

- 单例响应式状态；首次调用/切换时写 `document.documentElement.dataset.sound = 'on'|'off'`（初始即 `off`，可在模块加载时同步）。
- `playSound` 在静音或非浏览器环境直接返回；Web Audio 合成 25–90ms、gain ≤ 0.06：`tick` 1100→480Hz 轻点、`confirm` 温润双音、`copy` 清脆叮声、`alert` 克制低沉双脉冲。所有异常静默 catch；首次在用户手势内懒创建 `AudioContext`。
- `SoundToggle.vue`：`<button type="button" class="sound-toggle" :aria-label="soundEnabled ? '关闭微触感音效' : '开启微触感音效'" :aria-pressed="soundEnabled" :title="..." data-sound-toggle @click="toggleSound">`，lucide `VolumeX`/`Volume2`；开启时播放一次 `confirm`。尺寸与 `ThemeToggle` 一致（2rem 方形按钮），放 `ThemeToggle` 左侧。

### 3.2 `SlidingPill.vue`

```ts
interface PillItem { value: string; label: string; count?: string | number }
props: { modelValue: string; items: PillItem[]; ariaLabel: string; size?: 'sm' | 'md'; tone?: 'ink' | 'accent' }
emits: update:modelValue, change
```

- 根 `.sliding-pill[role="tablist"]`；按钮 `.sliding-pill__item[role="tab"]`、`:aria-selected`、`:data-value`、active `.is-active`；计数 `.sliding-pill__count`。
- 指示块 `.sliding-pill__indicator`：绝对定位，`transform: translateX(x)` + `width`，过渡 `360ms cubic-bezier(0.34, 1.4, 0.64, 1)`；`ResizeObserver` + 字体加载/窗口 resize 重算；首帧不闪烁（可先 `is-ready` 后启用过渡）。
- 点击/键盘 `ArrowLeft/ArrowRight/Home/End` 切换并 emit；切换时自动 `playSound('tick')`（静音时无声）。不要因 `modelValue` 外部变化播放声音。
- 375px 宽：3–4 项应单行容纳；多于一屏时允许根内横向滚动（`overflow-x:auto; scrollbar-width:none`），绝不撑破页面。支持 `ariaLabel`。
- 用法：`<SlidingPill v-model="active" :items="items" aria-label="..." @change="..." />`。

### 3.3 `useScrollChoreography.ts`（指令 + composable）

```ts
export const vReveal: Directive<HTMLElement, number | undefined> // 值 = 延迟基数（ms）；内部自动限制 ≤ 220ms
export const vCount: Directive<HTMLElement, number> // 目标数；动画到 toLocaleString('en-US') 终值，600ms easeOutQuart
export function useScrollChoreography(options?: { threshold?: number }): {
  observeReveal: (el: HTMLElement, delay?: number) => void
  observeCount: (el: HTMLElement, target: number) => void
  disconnect: () => void
}
```

- 在 `<script setup>` 中 `import { vReveal, vCount } from '@/composables/useScrollChoreography'` 后可直接写 `v-reveal="i * 55"` / `v-count="72"`。
- `v-reveal`：给元素加 `data-reveal`，初始未进入视口时 `opacity:0; translateY(12px)`，进入（IO `threshold: 0.12`）加 `.is-visible`，只执行一次；`--reveal-delay` 由指令写入。**Hero 与演练台不要使用 `v-reveal`**（零延迟可读）。reduced-motion 直接 `.is-visible`。
- `v-count`：`IntersectionObserver` 进入视口后从 0 动画到目标值；终值用 `toLocaleString('en-US')`（72 → `72`，5909 → `5,909`）；完成写 `data-counted="1"`；reduced-motion / 无 IO 直接终值。元素内不要放前后缀；后缀放相邻元素（如 `<span v-count="72">72</span><span>万次</span>`）。
- 全局 CSS（由 core-engines 写）：`[data-reveal]:not(.is-visible) { opacity:0; transform:translateY(12px); }` 等；`@media (prefers-reduced-motion: reduce)` 强制终态。

### 3.4 `usePointerCraft.ts`（指令 + composable）

```ts
export const vPointerGlow: Directive<HTMLElement>
export const vTilt: Directive<HTMLElement>
export function usePointerCraft(): { isFinePointer: () => boolean; isReducedMotion: () => boolean }
```

- 仅在 `(hover: hover) and (pointer: fine)` 且非 reduced-motion 生效；触屏/减少动效直接跳过。
- `v-pointer-glow`：在元素上监听 pointermove，写 CSS 变量 `--mx`、`--my`（px 或 %，由组件 CSS 使用）；pointerleave 复位；卸载清理。
- `v-tilt`：绑定在卡片上；pointermove 计算相对卡片中心的偏移，在卡片内 `[data-tilt-frame]` 元素上写 `--tilt-rx`、`--tilt-ry`（deg，≤ ±1.8deg）、`--tilt-tx`、`--tilt-ty`（px，≤ ±5px）；pointerleave 归零；卸载清理。组件 CSS 在 `[data-tilt-frame]` 上组合 `transform: perspective(900px) rotateX(var(--tilt-rx,0deg)) rotateY(var(--tilt-ry,0deg)) translate3d(var(--tilt-tx,0px), var(--tilt-ty,0px), 0)`，并加过渡。

### 3.5 `useViewTransition.ts`

```ts
export function useViewTransition(): {
  supportsViewTransition: boolean
  navigateWithTransition: (
    to: string | import('vue-router').RouteLocationRaw,
    options?: { slug?: string; type?: 'drill-in' | 'drill-back'; sourceEl?: HTMLElement | null; transitionName?: string },
  ) => Promise<void>
}
```

- 仅当 `document.startViewTransition` 存在且非 reduced-motion 时启用；否则 `await router.push(to)`。
- 约定 `ProjectCover` 加 prop `vtSlug?: string`：thumb 变体根 `<figure class="cover-stage">` 加 `data-vt-home="<slug>"`；detail 变体根 `<figure class="figure cover">` 加 `data-vt-detail="<slug>"`。**不要**在 ProjectCover 内写 `view-transition-name`，由 composable 动态设置并清理。
- `navigateWithTransition`：`name = options.transitionName ?? (slug ? 'project-cover-' + slug : 'project-cover')`；source 取 `options.sourceEl ?? document.querySelector('[data-vt-home="slug"]') ?? ...`；设置 source 的 `view-transition-name` 与 `html[data-vt-type]`；`document.startViewTransition(async () => { await router.push(to); await nextTick(); 等待目标出现（最多 ~1000ms，且命名时排除 source 元素）；给目标元素（[data-vt-home/detail="slug"]）设置同名 view-transition-name；await nextTick() })`；`await transition.finished.catch(()=>{})` 后清理 source/target 的 inline 属性与 `data-vt-type`。任何失败都保证路由已完成并清理，不抛错阻塞导航。**`DefaultLayout` 不再用 Vue `<Transition mode="out-in">` 包裹 RouterView**：浏览器在 View Transition 回调期间挂起 rAF，out-in 会让旧页延迟卸载、新页无法在快照前挂载；页面切换直接渲染，共享元素动画由 View Transitions 承担。
- `global.css` 提供视图转场样式：`html[data-vt-type='drill-in']::view-transition-group(*)` ~420ms 弹簧曲线；`drill-back` ~320ms；根交叉淡入淡出约 260ms；`@media (prefers-reduced-motion: reduce)` 禁用。
- 详情页「返回项目」按钮与首页/详情卡片点击统一用 `navigateWithTransition`（正常左键）；外链、Ctrl/中键等不拦截。

## 4. 全局样式与 tokens（core-engines 负责）

- `tokens.css` 新增（浅/深两套）：`--ease-spring: cubic-bezier(0.34, 1.4, 0.64, 1)`、`--ease-spring-soft: cubic-bezier(0.22, 1, 0.36, 1)`、`--duration-spring: 420ms`；危险/死锁语义色：浅色 `--color-danger: #9a3f2f; --color-danger-bg: rgba(154,63,47,0.1); --color-danger-border: rgba(154,63,47,0.35)`，深色 `--color-danger: #e08a76; --color-danger-bg: rgba(224,138,118,0.12); --color-danger-border: rgba(224,138,118,0.4)`；成功/宽松可复用 accent。
- `global.css`：`.btn:active`（及 `.btn` 的 `transform` 过渡）`scale(0.97)`，reduced-motion 关闭；view transition 关键帧；`[data-reveal]` 样式；`[data-tilt-frame]` 默认过渡；`::selection` 保持暖色；打印兜底（白底黑字、隐藏 `.no-print`、展开手风琴、还原 opacity）。不要破坏现有 `.surface-card`、`.btn`、`.chip`、`.plain-link`、`.mono`、`.section-num` 等既有类。

## 5. 首页与外壳契约

- 路由：`/`、`/projects/:slug`、`/resume`、`/ai-engineering`、`/about`、`/not-found`（未知路径重定向到 `/not-found`，保留原路径？404 需读取 `route.fullPath` 并显示请求路径；保持现有 catch-all 行为即可）。
- `Home.vue`：只保留 Hero + 演练台（`EngineeringWorkbench`，`id="workbench"`）与 `<ProjectGallery />`。移除旧 `hero-facts`、独立 `01 实习经历`、底部联系横幅、首页开源入口。Hero 主标题必须为 `写能扛并发、敢注入故障的 Java 后端。`（`h1` 唯一）；徽章 `赖睿轩 · 2027 届春招`；3 按钮 `打开在线简历` / `GitHub ↗` / `535304334@qq.com`（成功 Toast `已复制邮箱` + 叠放，不抖动）；动态短句 3 条（3.2s 轮换，点击切对应 Tab 并滚动到 `#workbench`）。
- 演练台与 URL 联动：`/?demo=lock|linucb|fallback`（`#workbench`）；监听 `route.query.demo` 与 `window` 事件 `'workbench:demo'`（`detail` 为 `lock|linucb|fallback`）；切换后滚动到 `#workbench`。CommandBar 的「现场演练」使用此约定。
  - `01 并发锁序`：策略 `unordered` vs `ordered`；按钮 `模拟抢单`；运行后 unordered 显示死锁（含 `循环等待`/`死锁` 文案 + `alert` 音），ordered 依次/最终显示 `SKIP LOCKED`、`TX COMMIT`、`WS 推送`（`confirm` 音）；4 步时序轨（`Order#102`、`Driver A`、`Driver B`）；可重播/重置。建议 data 属性：`data-demo-tab="lock|linucb|fallback"`、`data-strategy="unordered|ordered"`、`data-demo-run`、`data-demo-result="deadlock|ok"`。
  - `02 LinUCB`：α 选择 `0.25 / 1.0 / 2.0`；混合反馈开关；8 章节柱状（DS01–DS08）；显示真实数值：α=1.0 → `7.1%`（覆盖收缩），α=2.0 → `8.9%`（探索均衡），混合反馈 → 约 `10.0%` / 增益 `+1.1 pp`。数据可视化用柱高/标签，禁止虚构其他精度；文案注明基于离线仿真。
  - `03 AI 3s 熔断`：故障开关 `注入 DeepSeek 超时`；按钮 `发起班线推荐`；显示脱敏入参 JSON（仅 `idx/price/duration/seats`）；无故障 → `MODEL`（可 0.6–0.9s 后返回）；故障 → 计时 0.0→3.0s，3.0s 后 `FALLBACK` + `alert` 音；停止/重播；清理定时器。
  - 底部注脚：`纯前端实时演示 · 机制与数值源自真实仓库源码与离线仿真`。
- `ProjectGallery.vue`：见 §6。`Home.vue` 不写卡片/聚光灯逻辑。
- `NavBar`：SoundToggle 在 ThemeToggle 左；共享细线激活指示器（平滑横移）；Logo `L` hover `rotate(-4deg) scale(1.05)` 回弹；375px 单行零溢出（可隐藏 `.nav__role`/Ctrl K 文本，但保留搜索按钮与 aria-label）。保留 `.nav__link` 等类，新增 `data-nav-indicator` 可选。
- `CommandBar`：分组 `页面导航` / `项目案例` / `现场演练` / `快捷操作`；保留 `.cmdbar__group-label`、`.cmdbar__item`、`.cmdbar__input`；动作：
  - 页面：首页 `/`、开源与 Agent Skills `/ai-engineering`、在线简历 `/resume`、关于 `/about`。
  - 项目：4 个项目名称 → 详情页。
  - 演练：`演练并发锁序` → `/?demo=lock`、`演练 LinUCB 调参` → `/?demo=linucb`、`演练 AI 熔断降级` → `/?demo=fallback`；若已在首页也需触发（push 后 `window.dispatchEvent(new CustomEvent('workbench:demo', { detail }))`）。
  - 快捷：`切换浅色 / 深色模式`（保留“切换”关键字供搜索）、`开启微触感音效` / `关闭微触感音效`（按当前状态动态）、`切换简历为 Java 后端聚焦`（`/resume?lens=backend`）、`复制邮箱`。
  - 搜索 `自适应` 必须恰好命中 1 项（只有项目「自适应刷题系统」）；`切换` 至少命中 1 项。
- `BackToTop`：保留 `.back-to-top` 类；外圈 2px SVG `<circle>` 进度（`stroke-dashoffset` 或 `--progress`），滚动百分比实时更新，`data-progress="0..100"`；悬停箭头 `translateY(-2px)`；`aria-label="返回顶部"`；滚动到底圈满。
- `Footer`：保留原有品牌/邮箱复制/GitHub/简历；新增 Colophon 行：`Vue 3 · TypeScript · 0 UI 框架 · 3 运行时依赖 · 219+ 门禁`；右侧更新日期 + `↑ 返回顶部` 按钮（触发滚动顶部）+ `Ctrl K` 提示；375 不溢出。

## 6. Bento 画廊 + X-Ray 契约（xray-transitions）

- 数据源 `virtual:content` 的 `projectSummaries`；4 个项目 slug：`jiangnan-travel`（featured，backend）、`adaptive-quiz-system`（backend）、`love-letter`（fullstack）、`interactive-quiz-system`（offline）。
- 筛选：`SlidingPill`，值 `all / backend / fullstack / offline`，标签含计数：`全部 (4)`、`Java 后端 (2)`、`全栈 / 小程序 (1)`、`跨端 / 离线 (1)`；`aria-live` 播报筛选结果；筛选后布局收敛为双列/单列，不溢出。保留 `.project-card` 类（可同时有 `.bento-card`）。
- 布局：Row1 江南通栏（企业实习徽标 `企业实习代表作 · 江西省江南出行运输服务有限公司 · 2026.07–08`、大画框、一句话价值、并发/库存/降级 3 要点、`深入阅读案例 →`、`GitHub ↗`）；Row2 自适应（`LinUCB` 曲线画框 + `72 万次决策` 计数）与 Love（手机画框 + `20 页面` / `26 云函数`）；Row3 通用离线（`5,909 题` / `0 外链`）。全 `all` 时呈现杂志感非对称网格；`data-slug`、`data-category` 属性便于测试。
- 项目卡：使用 `ProjectCover`（thumb）并传 `:vt-slug="p.slug"`；卡片加 `v-pointer-glow`、`v-tilt`；`ProjectCover` 的 thumb 根/画框需带 `data-tilt-frame`（由 detail-workbench 在 ProjectCover 里加；若未及时就绪，卡片 CSS 可兼容 `[data-tilt-frame], .cover-stage`）。卡片点击（整卡链接或「拆解项目 →」）用 `navigateWithTransition('/projects/'+slug, { slug, type:'drill-in' })`；外链不走 VT。卡片文案：`拆解项目 →`（江南 `深入阅读案例 →`）；显示每个项目真实 metrics 摘要（可用 `v-count` 给关键数字）。
- 卡片入场用 `v-reveal`（Hero 不隐藏；卡片可 `v-reveal="i * 55"`；确保 375 首屏可控）。重要：`v-reveal` 只透明度/位移，不要 `display:none`，以免内容不可访问。
- X-Ray 数据 `src/data/tech-evidence.ts`：4 组共 12 项（4+3+4+1），证据映射严格按计划：
  - 后端与数据：`Java 17`（jiangnan `统一锁序派单引擎`；adaptive `进程内 7 维 LinUCB`）、`Spring Boot`（同 Java 17）、`MySQL 8`（jiangnan `SKIP LOCKED 空闲司机锁`；adaptive `存储生成列唯一索引`）、`Redis`（jiangnan `接口限流与会话撤销`）。
  - AI 与工程：`DeepSeek`（jiangnan `3 轮受限 Agent + 3s 降级`；love-letter `9 云函数限流与内容审核`）、`Python`（adaptive `72 万次离线仿真核验`）、`TypeScript`（adaptive `严格类型契约`；love-letter `strict 0 error`）。
  - 前端与跨端：`Vue 3`（jiangnan `三端同仓角色隔离`；adaptive `三模式练习与错题统计`）、`React 18`（love-letter `20 页面四层架构`）、`Taro 4`（love-letter `20 页面四层架构`）、`WebView2`（interactive `双端同核薄宿主`）。
  - 离线与存储：`IndexedDB`（interactive `万题分段持久化 ~0.2s`）。不要新增计划外技术（如 `node:sqlite`、`SQLite`）；总计 4+3+4+1=12 项。
  - 交互：点击技术胶囊（按钮，`aria-pressed`）激活/取消；激活时若当前筛选非 all 则自动切回 all；未命中卡片加 `.is-dimmed`（`opacity:.34; transform:scale(.985)`）；命中卡片加 `.is-evidence` 并显示 `.bento-card__evidence` 微标（深松绿）；`TechXRay` 播报 `已点亮 N 个关联项目`（`aria-live="polite"`，`data-count` 可选）；提供 `重置聚光灯` 按钮；`Esc` 与点击空白处退出（点击卡片本身跳转前不必清）。hover 可做预览但点击必须稳定；不要因 hover 导致测试抖动（建议只 click 激活，hover 仅视觉）。
  - 选择器约定：`.xray`、`.xray__pill[data-tech]`、`.xray__status`、`.xray__reset`、`.bento-card.is-dimmed`、`.bento-card.is-evidence`、`.bento-card__evidence`。
- 技术胶囊最好用原生按钮而非 `SlidingPill`（多行/多组，不适合单指示块）；首页筛选与演练 Tab 用 `SlidingPill`。
- 首页截断/空态：无匹配技术时不会出现（每项至少 1 个）；全部项目时 4 卡。

## 7. 项目详情页契约（detail-workbench）

- `ProjectCover` 新增 props：`vtSlug?: string`、`gallery?: { src: string; caption?: string }[]`、`lightboxIndex?: number`。根属性按 §3.5；thumb 根/画框加 `data-tilt-frame`。保留 `cover__trigger`、`.cover__zoom-hint`、`.lightbox` 等类；修复现有 CSS 损坏（约 413–462 行），桌面 zoom hint 默认隐藏，`:hover` / `:focus-visible` 淡入；`@media (hover:none)` 轻柔常显；不遮挡 X 轴。
- 灯箱：封面 + gallery 去重合并；支持 `ArrowLeft/ArrowRight` 与 `.lightbox__nav--prev/next` 按钮、底部 `.lightbox__counter`（`1 / 3`）与 `FIG. 0X` 图注；Esc 关闭；Tab 焦点留在弹窗（至少关闭/箭头可聚焦）；打开时锁 body 滚动；关闭还原焦点。主封面与各 gallery 图都传入统一 `gallery`；gallery 图 `lightboxIndex=i+1`。
- `ProjectDetail.vue`：
  - ≥1080px 双栏；左侧 `.detail-rail` 210px sticky（标题缩略、3 个 metrics、目录 `核心难点`→`#details`、`补充图表`→`#gallery`、`系统分层`→`#architecture`、竖向进度、`返回项目`、`GitHub 源码`、`全部展开` / `仅看结论`）；右侧正文。目录当前项随滚动更新。
  - 保留 `.read-progress`；保留返回/GitHub/prev-next；`返回项目` 用 `navigateWithTransition('/#projects', { slug: project.slug, type: 'drill-back' })`（按钮/链接均可；阻止默认）。`router/index.ts` 的 `scrollBehavior` 在 `html[data-vt-type='drill-back']` 时返回 `false`，由 composable 把源卡片滚入视口（`block:'center'`），避免被路由滚动拉回顶部。
  - `#details`：if `project.challenges.length` → `<ChallengeAccordion v-model="openChallenges" :challenges="project.challenges" />`，前后分别 `v-html="project.introHtml"`、`v-html="project.outroHtml"`（用现有 Markdown 样式容器）；否则回退 `v-html="project.html"`。初始 `openChallenges = [challenges[0].id]`；切换 slug 重置；`全部展开` 设全 id 并改按钮为 `仅看结论`；`仅看结论` 设 `[]`。打印时 CSS 展开全部（`@media print` 强制 `grid-template-rows: 1fr !important`、隐藏开关/图标）。
  - 保留 `#gallery`（逐图 `ProjectCover`，传 `gallery` 与 `lightboxIndex`）与 `#architecture`。
  - 移动端 rail 折为顶部紧凑栏/横向滚动，375 无溢出；`h1` 仍唯一。
- `ChallengeAccordion.vue`：props `challenges: ProjectChallenge[]`、`modelValue: string[]`；emits `update:modelValue`。每卡 `.challenge-card`（open 加 `.is-open`），头部 `.challenge-card__toggle` 按钮（`aria-expanded`、`aria-controls`），含编号、标题、`.challenge-badge` 一句话结果、`+`/`−` 图标；body `.challenge-card__body` 用 `grid-template-rows: 0fr → 1fr` 过渡，内层 `.challenge-card__inner` overflow hidden；展开后三块 `.challenge-part`（问题/方案/结果）用暖色/松绿语义底色，`v-html` 渲染。内容始终保留在 DOM 中。
- `content.ts` 解析见 §8。`ProjectContent` 新增 `introHtml`、`outroHtml`、`challenges`。
- `ArchitectureDiagram.vue`：保留现有 `.arch__filter`（可把图例筛选升级为 `SlidingPill`；若改造，确保 375 不溢出；也可保留 chips 并新增，但计划要求滑动指示块用于架构图例筛选栏，尽量实现为横向可滚动 SlidingPill）。新增 `.arch__demo` 按钮（文案取 `dataFlow.buttonLabel`）；点击播放：每 650ms 依次点亮对应节点（`.arch__node--flow-active`，已过节点 `.arch__node--flow-done`），底部 `.arch__flow-bar` 显示 `步骤 X/N`、说明、上一步/下一步/重播/停止按钮；`aria-live="polite"`；停止/卸载清理 timer；reduced-motion 下不做脉冲动画但仍可手动逐步/即时展示。`dataFlow` 加在 `ArchDiagramData`：`{ buttonLabel: string; steps: { node: string; caption: string }[] }`；四项目 `node` 必须与现有节点 label 精确匹配（核对后必要时微调节点 label），链路顺序按计划：江南 `乘客端→多角色会话隔离→网约车调度→MySQL 8.0→WebSocket 通道`；自适应 `三模式练习→auth→practice→recommendation→linucb_model_states`；Love `页面层→Service 单点收敛→共享模块→AI 云函数 × 9→DeepSeek / 和风天气`；离线 `六格式解析引擎→安全沙箱边界→IndexedDB 存储→Windows 11 宿主`。按钮文案：`▶ 演示抢单链路` / `▶ 演示作答事务` / `▶ 演示 AI 防护` / `▶ 演示安全导入`。
- 项目 Markdown：4 篇副标题与难点标题按计划更新；frontmatter 新增 `challengeBadges: [短徽章1, 短徽章2, 短徽章3]`（一句话结果，约 8–16 字，如 `消除循环等待死锁`、`三端互不串号且防超卖`、`3s 熔断保住订票页`；自适应 `单事务内原子更新`、`并发状态由数据库兜底`、`72 万次仿真抓出覆盖收缩`；Love/离线按真实结果提炼）。保持正文事实、数字、表格、图片引用不变；`## 难点...` 标题与 3 条 `- **问题**：` / `- **方案**：` / `- **结果**：` 结构保持，解析器依赖。开篇按计划改写，保留边界与下一步。

## 8. 内容解析契约（detail-workbench）

`src/types/project.ts`：

```ts
export interface ProjectChallenge {
  id: string // 'challenge-1'
  number: string // '01'
  title: string
  badge: string
  problemHtml: string
  solutionHtml: string
  resultHtml: string
}
export interface ProjectContent extends ProjectSummary {
  // 既有字段保留
  introHtml: string
  outroHtml: string
  challenges: ProjectChallenge[]
  // html 保留为全文（兼容/回退）
}
```

`src/utils/content.ts` `scanProjectDetails`：渲染全文 `html` 同时，按行首 `## ` 切分 Markdown：首个 `## 难点` 之前的段落 → `introHtml`；标题以 `难点` 开头的 section → challenge（标题去掉 `难点一：` 前缀；`number` 按顺序 `01`…；从 `- **问题**：...`、`- **方案**：...`、`- **结果**：...` 提取，支持跨行，分别 `renderMarkdown` 成 `problemHtml/solutionHtml/resultHtml`）；其余非难点 section 合并为 `outroHtml`。`badge` 取 frontmatter `challengeBadges[index]`，缺失时从 result 纯文本首句截取（≤ 18 字）。不要在 `scanProjectDetails` 中破坏 `html`、`gallery`、`abstract` 等既有字段。`ProjectSummary` 不需要新增字段。

## 9. 简历契约（secondary-pages）

- 顶部工具栏中央（或标题下方工具栏）`SlidingPill` 三态：`完整视图`（`full`）/ `Java 后端`（`backend`）/ `全栈 · AI`（`ai`）；`aria-label="简历透视视角"`；根/容器 `data-lens="full|backend|ai"`。
- 路由 query `?lens=full|backend|ai`：初始化读取 `route.query.lens`（非法值回落 full）；切换时 `router.replace` 更新 query（不新增历史、不滚动）；watch route.query 以响应 CommandBar 跳转 `/resume?lens=backend`。
- `backend`：高亮并发锁序、SKIP LOCKED、先订单后司机、单事务原子提交、生成列唯一索引、幂等/乐观锁、WebSocket 提交后推送、Redis 限流/会话撤销等关键词（`<mark class="lens-mark">`）；将小程序/跨端描述柔和淡化（`.lens-faded`，opacity 0.42；至少 Love 项目卡与小程序 UI 关键词；保持可读、不影响 375）。
- `ai`：高亮 Vue 3 / Taro 4 / TypeScript 分层、DeepSeek Agent 工具循环、3s 熔断降级、Prompt 分隔、两个开源 Skill、Serverless 云函数/OpenID/审核限流等；可淡化纯后端并发段（可选，至少保证有高亮）。
- `full`：无淡化、无高亮（或全部还原）。
- 打印：`@media print` 强制 `.lens-faded { opacity:1 !important }`、`mark` 背景透明/纯黑、所有主题下白底黑字、A4 干净；工具栏/按钮隐藏。`data-lens` 保留但打印样式不受影响。可用 `v-html` 渲染高亮文本（内容来自自己的 md，需 escape HTML）。
- `resume/index.md`：按 `[强动作动词]+[核心技术机制]+[可验证结果]` 重写 bullets；保留事实数字（江南 2026.07–08、自适应 2026.11–12、Love 2026.09–10、离线 2026.05；72 万次、7.1→8.9、+1.1pp、240+ 项、20 页面、26 云函数、22 集合、5,909 题、0.2s/15ms、CET-4 516、2005.08）。不改 frontmatter 结构/字段名。

## 10. 开源页 / 关于页 / 404（secondary-pages）

- `AiEngineering.vue`：保留标题、skills 卡片（来自 `aiEngineering.skills`）与正文/关键信息；新增：
  1. 8 模式状态机（`src/data/ai-workflow.ts`）：`PLAN→RESEARCH→DRAFT→REVIEW→REVISE→FORMAT→AUDIT→FREEZE`；节点按钮可点击/键盘，`data-mode`、`aria-pressed`/`aria-current`；下方详情卡（`aria-live`）含 `核心职责`、`允许动作`（松绿清单）、`硬性禁区`（墨炭警示标签）、`验收产物`。准确体现：`REVIEW` 只读严禁改稿；`FORMAT` 不改技术方案与结论；`AUDIT` 只核对实际交付物（含 SHA-256 校验记录/实际交付物核对表）；`FREEZE` 冻结交付。默认选中 `PLAN`；切换播放 tick。
  2. 双栏对比矩阵（`src/data/ai-governance.ts`）：列 = 江南出行 `BusAgent` vs 两地 Love 9 个 AI 云函数；行 = `调用边界` / `隐私脱敏` / `超时降级` / `鉴权审核`。事实来源：江南 BusAgent 最多 3 轮 CHECK/COMPARE 工具循环、只传 idx/price/duration/seats、3s 超时无重试切本地（`MODEL`/`LOCAL`/`FALLBACK`）；Love 9 个 DeepSeek 云函数统一 `common/deepseek.js` + `common/rateLimit.js`、密钥仅云端环境变量、滑动窗口限流、字段白名单、`msgSecCheck` 审核、三层 Prompt 分隔、服务端推导 OpenID。确保 375 单列可读（表格可横向滚动但不撑破页面）。
  3. 保留两个 Skill 的边界/验证说明，不夸大。
- `About.vue`：顶部简洁自述（定位 + 南昌大学软件工程 2023 级 / 2027.06 毕业 / 2027 届春招）；`git log --graph` 风格时间轴（`src/data/about-timeline.ts`）：按真实时间倒序 `2026.12→2026.09→2026.07→2026.05` 对应自适应（2026.11–12）、Love（2026.09–10）、江南（2026.07–08）、离线（2026.05）；节点显示 `commit <6位短哈希> · 时间 · 项目名`；点击展开：瓶颈/关键跃迁/仓库与详情入口（用真实短哈希风格，不要声称是真实 commit；可写 `a7c9f2` 等模拟短 commit 并按计划示例；或使用 `sim` 标识避免误导——按计划用 `commit a7c9f2` 形式）；默认第一个展开；键盘可达（按钮 `aria-expanded`），reduced-motion 无强制动画。
  3 条信条（可用 `about.md` frontmatter `values` 或 `src/data/about-timeline.ts` 导出）：`01 边界先于功能`、`02 能算的别丢给模型`、`03 证据先于形容词`，说明按计划。顶部/结尾联系卡：邮箱防抖复制（`已复制邮箱` Toast + copy 音）、GitHub、查看简历。`src/content/personal/about.md` 更新为简洁自述 + `values`（若 schema 支持；阅读 `scanPersonal` 后决定，避免破坏解析）。
- `NotFound.vue`：基于 `route.fullPath` 的 HTTP 诊断终端卡；文本含 `$ curl -i https://lai-portfolio-xi.vercel.app<path>`、`HTTP/1.1 404 Not Found`、`x-suggestion: matching routes found below`；关键词（忽略大小写）：`java|bus|car|driver|order` → 江南出行；`ai|agent|skill|prompt|deepseek` → 开源与 Agent Skills；`cv|pdf|resume|job` → 在线简历；`about|me|profile` → 关于；默认 → 首页 + 自适应刷题/热门项目。推荐按钮直达；主按钮 `回到首页`、`打开搜索 (Ctrl K)`（调用 `useCommandBar().open`）；保留 `404` 大号视觉与暖石风格。
- 所有新页面：响应式 375/768/1280 零溢出；`prefers-reduced-motion` 无可避免的强制动画；有焦点样式；不引入新依赖。

## 11. 验证与命令

- 构建/测试需 `danger-full-access`（受限沙箱下 esbuild `spawn EPERM`）：`npm run typecheck`、`npm run build`、`node release-gate-v6.mjs`。如果权限被拒，立即告诉 lead，不要反复重试。
- 开发时可用 `npm run dev`，但不要占用 4173（gate 的 preview 端口）；无需自己起长期服务，lead/verifier 统一跑。
- 不要修改 `release-gate-v5.mjs`；新门禁为 `release-gate-v6.mjs`。现有 old gate 断言可能因新设计过时，不要求保留其全部类名；但尽量保留 `.read-progress`、`.cover__trigger`、`.lightbox`、`.cmdbar__*`、`.arch__*` 等。
- 提交前自检：`git diff --stat` 只看自己 scope；不要把 `dist/`、`test-results/` 的无关大文件带进提交；不要 commit。

## 12. 关键事实与文案

- 项目 slug：`jiangnan-travel`（江南出行智慧服务平台）、`adaptive-quiz-system`（自适应刷题系统）、`love-letter`（两地 Love 微信小程序）、`interactive-quiz-system`（通用离线刷题系统）。
- 真实数字：72 万次离线仿真决策；7.1% → 8.9%（α 调优）；混合反馈 +1.1 pp（约 10.0%）；240+ 项离线单测；20 页面；26 云函数（17 业务 + 9 AI）；22 集合；5,909 题；~0.2s 重载；15ms 导入?（以现有内容为准）；CET-4 516；2005.08。
- 新副标题：江南 `把网约车并发派单、班线防超卖和 3 秒 AI 熔断装进一套三端系统。`；自适应 `在 InnoDB 单事务里跑完 7 维 LinUCB 更新，用 72 万次仿真抓出并修复覆盖收缩。`；Love `20 页、26 个云函数的全栈小程序：收口鉴权边界，给 9 个 AI 接口加上统一护栏。`；离线 `一份离线 Web 核心同时驱动桌面与安卓，挡住六类不可信导入风险并在 0.2s 内重载万题。`
- 旧首页重复内容要删除：4 张 `hero-facts`、独立 `01 实习经历`、`春招联系` 横幅、首页开源入口；Hero 单行履历条保留一次；江南实习徽标只在 Featured 卡出现。
- 文案禁用/避免：蓝紫、渐变光晕、玻璃拟态、粒子、霓虹、悬浮光球、AI 模板味；不要用“极致/赋能/打造/颠覆”等空话。
- 音效文案：静音/开启触感音效；`aria-label` 动态。

## 13. 协作节奏

1. 所有 worker 先读本契约 + 自己 scope 现有代码，创建/认领任务，再动手。
2. 引擎与组件接口按本契约实现，不要等别人；缺失依赖用约定路径 import，集成时由 lead 统一构建。
3. 若发现契约与真实代码冲突（例如现有类名/数据结构不同），优先保真实内容与无障碍，把冲突和你的处理写进任务完成说明，并立即消息 lead。
4. 完成后：报告文件清单、关键实现、已知风险/未完成项；不要自行 commit/push。Lead 会做集成构建、修复、门禁、截图与最终交付。
