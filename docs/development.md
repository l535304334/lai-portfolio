# 开发指南

> 环境、命令、代码规范与提交流程。架构背景见 [ARCHITECTURE.md](../ARCHITECTURE.md)。

## 1. 环境要求

- Node.js 18+ / npm 9+（无其他系统依赖；Playwright 首次运行会自带浏览器）
- 任意编辑器（项目未强制 IDE 配置）

## 2. 命令速查

| 命令 | 用途 | 何时跑 |
|---|---|---|
| `npm install` | 安装依赖 | 首次 / lockfile 变化 |
| `npm run dev` | 开发服务器（localhost:5173，内容 Markdown 支持 HMR） | 日常开发 |
| `npm run typecheck` | `vue-tsc --noEmit`，0 错误门槛 | 每次改动后 |
| `npm run build` | typecheck + 生产构建（`dist/`） | 提交前 |
| `npm run preview` | 本地预览 dist（门禁默认复用 `127.0.0.1:4173`） | 需要验收构建产物时 |
| `npm run og` | 重新生成 `public/og-image.png` | 品牌文案/母题变更后 |
| `npm test` | `release-gate-v6.mjs` 发布门禁（构建 + preview + Playwright 全量断言，219+ 门槛） | 发布前必跑 |

> **沙箱提示**：build（esbuild）与 Playwright（Chromium）需要启动子进程。受限沙箱里若出现 `spawn EPERM`，改在完整权限终端执行；这不是代码错误。门禁可加 `--skip-build` 复用已有 dist，但改了 `src/` 后必须重新构建。

## 3. 代码规范

### TypeScript / Vue

- `<script setup lang="ts">` + Composition API；块顺序 script → template → style scoped
- strict 全开（含 `noUncheckedIndexedAccess`）；禁 `as any` / `@ts-ignore`
- 组件 PascalCase；composable `useXxx`；`v-for` 必须稳定 `:key`（禁 index）
- 生命周期同步注册；`onUnmounted` 清理监听器/observer/timer
- 导出 API 显式类型；组件 props 用 `defineProps<T>()` 类型式声明

### CSS

- **禁止硬编码颜色** —— 一律 `var(--color-*)`；token 定义只能进 [tokens.css](../src/styles/tokens.css) 并遵守其 8 条硬规则
- 类名 BEM（`block__elem--mod`）；组件样式一律 `<style scoped>`，真正全局的才进 global.css
- 动画只碰 `transform` / `opacity`；断点硬编码 479 / 640 / 768 / 900 / 1059 / 1080 / 1280
- 每个交互组件必备四件套：hover / focus-visible / active 态 + `prefers-reduced-motion` 分支
- 禁止 `backdrop-filter`、蓝紫渐变、粒子背景、发光边框（门禁源码扫描会拦截）；动效 token 用 `--ease-spring` / `--duration-spring`

### 注释

- 中文注释；只写"代码看不出来的约束"（为什么、边界、契约来源），不复述代码行为

## 4. 目录纪律

- 新组件按域放（`common/home/project`）；抽象门槛 = ≥2 处真实复用
- 优先复用 global.css 原语（`.btn/.card/.tag/.figure/.metric__*/.evidence/.kbd`），页面不得重造
- 工具函数先查 `src/utils/` 与 composables 是否已有
- v6 数据契约与选择器约定见 [V6_CONTRACT.md](V6_CONTRACT.md)；新增交互优先复用 `SlidingPill` / `SoundToggle` / `useSound` / `useViewTransition`

## 5. 内容改动

只动 `src/content/**/*.md`，字段参考 [content-model.md](content-model.md)。dev 下保存即热更新；
新数据形态必须走"可选 frontmatter 字段 + fallback"（红线，见 [V6_CONTRACT.md](V6_CONTRACT.md) §8）。
页面专属强类型数据（技术证据、架构脉冲、AI 模式、治理矩阵、关于时间轴）放 `src/data/`，不要把长文案塞进组件。

## 6. Git 工作流

- Commit：`<type>: <description>`（feat / fix / refactor / docs / test / chore / perf / ci），正文中文说明动机
- 禁 `push --force` / `reset --hard` / `clean -fdx` / 交互式 rebase；master 不改写历史
- **push 只由仓库所有者手动执行**（Vercel 随 push 自动部署生产）
- 提交前自查：typecheck ✓ build ✓ `npm test` 全绿 ✓ 无密钥/隐私（`git diff --cached | grep -iE "password|secret|api_key|token"`）
- 发布门禁与走查流程见 [deployment.md](deployment.md)；门禁截图/PDF 产物在 `test-results/v6/`（不入库）

## 7. AI 协作

约束全文见 [AI_RULES.md](../AI_RULES.md)：权威文档优先级、冲突暂停协议、Token 预算、失败显性化。
