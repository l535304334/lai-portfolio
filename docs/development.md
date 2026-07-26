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
| `npm run build` | typecheck + 生产构建 | 提交前 |
| `npm run preview` | 本地预览 dist | 需要验收构建产物时 |
| `npm run og` | 重新生成 `public/og-image.png` | 品牌文案/母题变更后 |
| `npm test` | 发布门禁（构建 + preview + Playwright 全量断言） | 发布前必跑 |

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
- 动画只碰 `transform` / `opacity`；断点硬编码 640 / 768 / 1024 / 1280
- 每个交互组件必备四件套：hover / focus-visible / active 态 + `prefers-reduced-motion` 分支

### 注释

- 中文注释；只写"代码看不出来的约束"（为什么、边界、契约来源），不复述代码行为

## 4. 目录纪律

- 新组件按域放（`common/home/project/interview/ai-practice`）；抽象门槛 = ≥2 处真实复用
- 优先复用 global.css 原语（`.btn/.card/.tag/.figure/.metric__*/.evidence/.kbd`），页面不得重造
- 工具函数先查 `src/utils/` 与 composables 是否已有

## 5. 内容改动

只动 `src/content/**/*.md`，字段参考 [content-model.md](content-model.md)。dev 下保存即热更新；
新数据形态必须走"可选 frontmatter 字段 + fallback"（红线，见 [HANDOFF.md](../HANDOFF.md) §2）。

## 6. Git 工作流

- Commit：`<type>: <description>`（feat / fix / refactor / docs / test / chore / perf / ci），正文中文说明动机
- 禁 `push --force` / `reset --hard` / `clean -fdx` / 交互式 rebase；master 不改写历史
- **push 只由仓库所有者手动执行**（Vercel 随 push 自动部署生产）
- 提交前自查：typecheck ✓ build ✓ 无密钥/隐私（`git diff --cached | grep -iE "password|secret|api_key|token"`）

## 7. AI 协作

约束全文见 [AI_RULES.md](../AI_RULES.md)：权威文档优先级、冲突暂停协议、Token 预算、失败显性化。
