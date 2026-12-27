# HANDOFF.md · v7.0.0 交接

> 最后更新：2026-12-27 23:55（Asia/Singapore）· 阶段：Phase 1/2/3 已集成，v7 门禁完整通过
> 当前版本：`package.json` 7.0.0 · 分支：`feat/v7-atelier-instrument`
> **最终验收：818 PASS / 0 FAIL / 0 BLOCKED / 0 NOT_RUN**；报告 `test-results/v7/report.md`，截图已留存。

## 1. 分支与恢复点

| 项 | 值 |
|---|---|
| 工作分支 | `feat/v7-atelier-instrument` |
| v6 回滚点 | tag `v6.0-backup`（指向 v6 基线 `6dde565`） |
| Phase 1 提交 | `c77bd30` — `feat(v7-p1): atelier tokens, global role lens, evidence command palette and copy baseline` |
| Phase 2/3 与收口 | 已合入当前分支工作树，作为本地最终 v7 提交留存（见 `git log --oneline -2`） |
| 本地操作 | **不 push**；合并与部署由仓库所有者确认 |
| 回滚 | `git checkout v6.0-backup -- .` 或从 tag 重建分支；不要对工作区执行 `reset --hard` / `clean -fdx` |

## 2. 阶段状态

- **Phase 0（基线锁定）— 已完成**：tag `v6.0-backup`、创建 `feat/v7-atelier-instrument`、确认 v6 门禁基线 `test-results/v6/report.md`（683 passed / 0 failed）。
- **Phase 1（视觉与壳层）— 已完成并提交 `c77bd30`**：暖铜令牌、纸面点阵/角标、全局 Role Lens（`site-lens` + `?lens=`）、5 组证据直达 Command Palette、禁用词与文案基线。
- **Phase 2（实证台、Bento 去重、X-Ray 证据索引）— 已集成**：
  - `src/components/home/workbench/{LockOrderLab,LinucbLab,CircuitBreakerLab,OfflineSandboxLab}.vue` + `EngineeringWorkbench.vue` 四象限与 `workbench:demo` / `?demo=` 同步；
  - `ProjectGallery.vue` 统一承载去重 Bento 与 `TechXRay`；`tech-evidence.ts` 增加 `challengeAnchor`；
  - 项目 Markdown 的 `caseCode` / `demoKey` / `constraints` / `codeBlueprints` / `interviewQas` 与 `architecture/index.ts` 的 `faultInjection` 已进入构建期解析；
  - `GuardrailTester.vue`、`CorpusDiffCard.vue` 接入开源页。
- **Phase 3（案卷 6 节、其余页面、OG、门禁与文档）— 已集成**：
  - `CodeBlueprint.vue` / `InterviewDrawer.vue` 与升级后的 ArchitectureDiagram / ProjectCover / ChallengeAccordion；
  - 简历 / 开源 / 关于 / 404 的 v7 交互完成；4 个项目补齐演示图版；
  - `generate-og-image.mjs` 与 `public/og-image.png`（1200×630）、`package.json` 7.0.0；
  - `release-gate-v7.mjs` 已落地并通过完整门禁（由 lead 接手适配 v7 文案与交互断言）。
- **独立只读审查**：无 High；3 Medium / 5 Low / 3 Note 已由 lead 处理（见 §6）。

## 3. 环境注意事项

1. **工作台恒深色**：首页 LAB 01–04 固定深炭黑仪器面板（scoped token `--wb-bg #1a1815`、`--wb-amber #e0b15c` 等），不跟随 `site-theme` 反转；其余页面支持浅/深主题。
2. **运行时依赖严格 3 项**：`vue`、`vue-router`、`lucide-vue-next`；不新增依赖，不重写 lockfile。
3. **本地不 push**：提交留在 `feat/v7-atelier-instrument`，合并与部署由仓库所有者决定。
4. **构建/门禁环境**：需要允许 esbuild 启动子进程与 Chromium/Playwright 启动；受限沙箱若报 `spawn EPERM`，使用完整权限终端执行并如实记录，不要伪造产物。
5. **门禁命令（顺序执行）**：
   ```powershell
   npm run typecheck
   npm run build
   npm run og
   node release-gate-v7.mjs   # 等价 npm test
   ```
   v6 命令保留作历史回归参考，已不是 `npm test` 目标。

## 4. 最终验证记录（2026-12-27）

| 检查 | 命令 | 结果 |
|---|---|---|
| TypeScript | `npm run typecheck` | ✅ 通过（exit 0） |
| 构建 | `npm run build` | ✅ 成功，1699 modules，入口 gzip 约 58 KB，门禁红线 ≤60 KB |
| OG 图 | `npm run og` | ✅ `public/og-image.png`，1200×630 |
| v7 门禁 | `node release-gate-v7.mjs` | ✅ **818 PASS / 0 FAIL / 0 BLOCKED / 0 NOT_RUN** |
| 报告 | `test-results/v7/report.md` | ✅ 已生成；含 10 张必需截图与手机/平板/深色打印截图 |
| v6 回归 | `node release-gate-v6.mjs` | 历史基线 683/683，本轮未复跑 |

门禁实际覆盖：静态资产/依赖/禁词/手机号扫描、typecheck+schema、9 路由 × 375/768/1280/1440、首页 Hero 与 4 演练台、X-Ray、5 组命令面板、案卷 6 节、简历透镜/打印、开源页状态机/护栏、关于页 Git 时间线、404 终端、截图矩阵。

## 5. 改动范围

- **内容与数据**：4 个项目 Markdown（v7 副标题、约束、蓝图、追问、图版）、`src/content/personal/about.md`、`src/content/resume/index.md`、`src/data/architecture/index.ts`、`src/data/tech-evidence.ts`、`src/data/ai-governance.ts`、`src/data/ai-workflow.ts`、`src/data/about-timeline.ts`、`src/data/command-index.ts`。
- **组件**：`src/components/home/`（workbench 4 个 Lab、EngineeringWorkbench、ProjectGallery、TechXRay）、`src/components/project/`（CodeBlueprint、InterviewDrawer、ChallengeAccordion、ProjectCover、ArchitectureDiagram）、`src/components/ai/`（GuardrailTester、CorpusDiffCard）、`src/components/common/`（SlidingPill、Footer 等）。
- **页面**：Home、ProjectDetail、Resume、AiEngineering、About、NotFound。
- **资产**：4 张新增演示 webp（Love / 离线刷题各 2 张，共 4 个画廊现各 3 图）。
- **工程**：`release-gate-v7.mjs`（新增）、`package.json` 7.0.0、`generate-og-image.mjs`、`public/og-image.png`。
- **文档**：README、ARCHITECTURE、HANDOFF、CHANGELOG、AI_RULES、docs/design-system.md 已同步最终门禁与实现状态。

## 6. 审查修复与文档收口

- 脱敏演练台的演示手机号改为非手机号占位，源码与 DOM 不再出现完整号码。
- `ChallengeAccordion` 与 `InterviewDrawer` 折叠内容加 `inert`（打印规则放行），键盘/读屏不再进入隐藏答案。
- `Resume.vue` / `About.vue` 复制失败弹层补齐焦点陷阱、Esc 关闭、焦点还原与背景隔离。
- `Home.vue` 导语 auto-rotation 尊重 reduced-motion；`SlidingPill` 增加 role 与 `panelPrefix` 变体，并为工作台 tab 关联 `aria-controls`。
- 404 页不再嵌套 `<main>`；关于页第三条信条 YAML 缩进修正后恢复 3 条渲染。
- `CHANGELOG.md` 旧"待执行"与"新增门禁"矛盾表述已修正；`tech-evidence.ts` / `architecture/index.ts` 版本注释与 AI_RULES 笔误已校正。
- Footer Colophon 与 docs/design-system 改为 `818+ 门禁 · v7.0`，门禁脚本末尾的通过数阈值同步为 818。

## 7. 下一步（仅仓库所有者）

1. 复核 `git diff` 与 `git log`，确认后由你决定合并到主分支与部署，**不要 push** 除非你明确授权。
2. 如需再次验证：按 §3 命令顺序执行；v7 门禁应保持 **818 PASS / 0 FAIL**。
3. 后续若改动页面文案、Button 文案或交互，先跑门禁；不要通过删改 v7 门禁断言来绕过真实失败。若确属计划内文案变更，按 v7 计划同步修改门禁与文档，不要留下过期断言。
4. 远端部署与私有同步由仓库所有者执行。
