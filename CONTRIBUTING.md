# Contributing

这是一个**个人技术成长档案**（作品集），不是社区协作项目。

## 外部访客

- 欢迎通过 GitHub Issue 反馈：内容事实错误、链接失效、渲染/无障碍问题
- **不接受外部 Pull Request**（仓库内容代表个人陈述，需保持单一作者性）
- 引用与使用限制见 [LICENSE](LICENSE)

## 维护者与 AI 协作者

变更流程（唯一路径）：

1. 读 [HANDOFF.md](HANDOFF.md)（快照 + 三条红线）
2. 按 [docs/development.md](docs/development.md) 开发；内容改动查 [docs/content-model.md](docs/content-model.md)；视觉改动查 [docs/design-system.md](docs/design-system.md)
3. 验证：`npm run typecheck` → `npm run build` →（发布前）`npm test`
4. Commit `<type>: <description>`；文档随行为同步（ARCHITECTURE / content-model / CHANGELOG）
5. push / tag 仅由仓库所有者执行

AI 协作的完整约束（权威优先级、冲突暂停协议、隐私红线）：[AI_RULES.md](AI_RULES.md)。
