# 站点架构

Vue 3、Vue Router、TypeScript、Vite。无后端、远程运行时数据、第三方字体或遥测。

- `src/data/projects.ts`：具有固定公开提交、事实口径、来源、角色与适用边界的唯一内容模型。
- `src/pages/`：首页、案卷、能力与方法、公开可打印简表、空态/404。
- `src/components/ProjectVisual.vue`：根据公开事实制作的图示，具有完整可访问文字说明。
- `src/router/index.ts`：路由回退、旧入口迁移、页面标题、描述、robots 和 canonical。
- `src/styles/global.css`：本地系统字体、响应式布局、焦点状态、减少动画和打印样式。
- `public/`：原创站标、社交预览图、sitemap、robots。
- `release-gate.mjs`：实际构建的多视口 Chromium 回归。无真实用户数据。

Vercel 保留原 SPA rewrite 规则。客户端 404/退役页以 noindex 提示及返回入口处理；不宣称服务器返回 HTTP 404。若未来需要服务端 HTTP 404 或逐案卷首屏爬虫元信息，应改用静态预渲染或服务端路由，并单独复验。
