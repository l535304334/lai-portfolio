# 部署

保留站点地址 https://lai-portfolio-xi.vercel.app/ 和 `vercel.json` 的 SPA rewrite。使用 `npm ci` 和 `npm run build`，输出 `dist/`。

- `index.html` 提供默认公开元信息与 JavaScript 未成功加载时的安全 GitHub 路径。
- 渲染后路由按实际案卷更新标题、description、canonical 与 robots。客户端失效/退役路径为 noindex，无 canonical；Vercel rewrite 本身仍是 SPA 200，不声称服务器级 404。
- sitemap 仅列当前七个有效规范地址；robots 不阻止爬虫读取 noindex。
- 不改变可见性、部署域、账户或配置秘密。发布提交后单独核对平台 deployment 或站点响应，代码推送不能代替成功部署。
