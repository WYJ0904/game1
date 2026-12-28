# 开发、预览与 Cloudflare Pages 部署说明

## 1. 环境配置矩阵

所有前端环境变量均以 `VITE_` 开头，**仅允许存放非敏感公开配置**：

| 文件 | 模式 | 默认 `VITE_APP_ORIGIN` | 外部服务开关 |
| --- | --- | --- | --- |
| `.env.development` | `development` | `http://127.0.0.1:5173` | 全部 `false` |
| `.env.preview` | `preview` | `https://game-thewyj-uk.pages.dev` | 全部 `false` |
| `.env.production` | `production` | `https://game.thewyj.uk` | 登录、云存档及统计启用，接口使用同源路径 |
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
- **构建命令**：
  - Preview：`npm run build:preview`
  - Production：`npm run build`

## 4. 自建与正式站

[《裂痕档案》V1.0 Public Beta](https://game.thewyj.uk/fracture-files/) 已在双游戏门户运行。仓库中的项目配置用于上游发布，自建请先按 [README](../README.md#自建与验证) 绑定自己的数据库和服务。仅准备独立 Web 体验时，使用关闭外部服务的预览构建或在本地启动开发版。
