# 开发、预览与 Cloudflare Pages 部署说明

## 1. 环境配置矩阵

所有前端环境变量均以 `VITE_` 开头，**仅允许存放非敏感公开配置**：

| 文件 | 模式 | 默认 `VITE_APP_ORIGIN` | 外部服务开关 |
| --- | --- | --- | --- |
| `.env.development` | `development` | `http://127.0.0.1:5173` | 全部 `false` |
| `.env.preview` | `preview` | `https://game-thewyj-uk.pages.dev` | 全部 `false` |
| `.env.production` | `production` | `https://game.thewyj.uk` | 全部 `false` |
| `.env.example` | 模板参考 | `http://127.0.0.1:5173` | 全部 `false` |

> **安全规则**：严禁向 `.env*` 或 Git 仓库提交 API Key、令牌、数据库凭证或个人隐私数据。

## 2. 本地开发与预览

```bash
# 本地开发服务器
npm run dev

# 预览环境静态构建与本地验证
npm run build:preview
npm run preview

# 生产环境静态构建验证（仅本地输出 dist/，不部署）
npm run build
```

## 3. Cloudflare Pages 兼容性

- **项目名称**：`game-thewyj-uk`
- **构建输出目录**：`dist`（已在 `wrangler.toml` 与 `vite.config.ts` 保持一致）
- **SPA 路由回退**：`public/_redirects` 包含 `/* /index.html 200`，构建后自动复制至 `dist/_redirects`。
- **安全响应头与缓存**：`public/_headers` 配置 `X-Content-Type-Options`、`X-Frame-Options`、`Referrer-Policy`、`Permissions-Policy`、基础 `Content-Security-Policy`，以及 `/assets/*` 长缓存与 `/index.html` 协商缓存。
- **构建命令（供后续授权阶段使用）**：
  - Preview：`npm run build:preview`
  - Production：`npm run build`

## 4. 当前部署状态与发布门禁

- 在 Task 01 期间已通过只读命令确认 `game-thewyj-uk` 项目存在并绑定 `game-thewyj-uk.pages.dev`、`game.thewyj.uk`，且当前无任何历史部署记录。
- **Task 01 严禁执行 `wrangler pages deploy` 或上线正式域名**。正式发布仅在 Task 20–21 全部通过且获得项目所有者明确授权后，于 **Task 22** 执行。
