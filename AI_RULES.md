# AI 协作规范（AI_RULES.md）

> 最后更新：2026-12-27 · 当前版本：v5.0.0（2027 届春招求职版）

## 1. 项目定位

- 面向 **2027 届春招** 的 Java 后端 / 全栈 / AI 应用落地个人作品集。
- **内容底线**：全面移除“考研 / 408 / 复试导师”表述；所有指标、测试数与未验证边界必须来源于真实 GitHub 仓库证据，禁止虚构。
- **隐私红线**：禁止提交密钥、Token、学号、手机号或未脱敏实习材料；公开联系方式仅沿用 `535304334@qq.com` 与 `github.com/l535304334`。

## 2. 技术边界

- 运行时依赖上限 **3 个**：`vue` / `vue-router` / `lucide-vue-next`。
- 禁止引入 UI 库、CSS 框架、Pinia/Vuex、SSR 框架或动画库；禁止运行时解析 Markdown 或 Shiki。
- 样式统一消费 `src/styles/tokens.css` 令牌，默认高对比深色（Linear Dark-First），完整支持浅色切换。

## 3. 验证与 Git 规则

- 改动后依次通过：`npm run typecheck` → `npm run build` → `npm test`（`release-gate-v5.mjs`）。
- 历史版本已打标签 `v4.0-backup` 保护；禁止 `push --force`、`reset --hard`、`clean -fdx`；远程 push 由仓库所有者确认执行。
