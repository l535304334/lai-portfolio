# 赖睿轩 · 工程作品集

[在线作品集](https://lai-portfolio-xi.vercel.app/) · [GitHub](https://github.com/l535304334)

面向软件测试与技术实施、AI 应用与产品助理、综合管理与数字化运营的公开工程案卷。重点是问题、实现取舍、可核验证据和适用边界，不以未发布的本地版本代替公开成果。

| 精选项目 | 公开证据版本 | 阅读重点 |
| --- | --- | --- |
| [自适应刷题系统](https://github.com/l535304334/adaptive-quiz-system/tree/eac930f4760977cde4aea3b742772d2a8158ed70) | eac930f4 | 快照、幂等、算法对照与负结果 |
| [服务工单运营分析平台](https://github.com/l535304334/service-ticket-analytics/tree/fa68461e26e9c5dae4869757f8d7b1469a1719e1) | fa68461e | 数据校验、快照、指标口径 |
| [通用离线刷题系统](https://github.com/l535304334/interactive-quiz-system/tree/7255e4604b8b620bd957296eb019910627e4e348) | 7255e460 | 原创演示、离线交付、恢复与回归 |
| [学术报告工作流 Skill](https://github.com/l535304334/academic-report-workflow-skill/tree/bc0d9331b7321c8c45775436d4934c173149546d) | bc0d9331 | 工作模式、证据边界、验收 |

站内图示依据上述公开版本制作；虚拟实验和合成统计均明确标注，未使用真实学情、个人账本、业务工单或未公开内容。站点不提供生产 API、模型调用、用户登录或跟踪服务。

## 本地运行

Node.js 20.19+ 或 22.12+（建议维护中的 LTS）：

```bash
npm ci
npm run dev
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

测试使用已构建的 `dist/` 与本地 HTTP 服务；不依赖线上项目或用户账户。若本机已有 Chromium，可设置 `PORTFOLIO_BROWSER_EXECUTABLE`。截图与验收记录写入忽略的 `test-results/`。社交预览图由 `npm run og` 生成（需浏览器及中文系统字体）。

## 维护说明

- [架构](ARCHITECTURE.md) · [内容规范](docs/content-model.md) · [设计系统](docs/design-system.md) · [验证与开发](docs/development.md) · [部署](docs/deployment.md)
- [历史与维护](CHANGELOG.md) · [贡献指南](CONTRIBUTING.md)

当前公开版以四份精选案卷取代旧版复杂工作台、旧项目展示与详细个人档案。历史版本仍由 Git 保留；当前部署产物只包含新的公开作品集及自制图示。旧有效入口按语义迁移，退役案卷显示可返回首页的说明，不复制旧资料。
