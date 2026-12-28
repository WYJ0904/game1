# 《裂痕档案》 / Case Fracture · V1.0 Public Beta

[开始游戏](https://game.thewyj.uk/fracture-files/) · [游戏门户](https://game.thewyj.uk/) · [完整源码](https://github.com/WYJ0904/game1) · [下载](https://github.com/WYJ0904/game1/releases) · [贡献](CONTRIBUTING.md) · [安全报告](SECURITY.md)

中英双语刑侦推理游戏。游客可在浏览器内完成调查和推理。源码含案件、人物、美术、影像、推理引擎、前端、服务端、数据库迁移、测试及抖音适配。查看源码和测试可能提前看到剧情。

Original software by WYJ0904 — [https://www.thewyj.uk](https://www.thewyj.uk)

## 快速启动

环境要求：Node.js `>= 22.12.0`（推荐 22 LTS 或 24 LTS）。

```bash
npm ci
npm run dev
```

默认开发地址：`http://127.0.0.1:5173`

- `/`：游戏首页
- `/workbench`：调查工作台

## 常用脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动本地开发服务器（`development` 模式） |
| `npm run build:preview` | 构建预览环境产物（`preview` 模式，输出至 `dist/`） |
| `npm run build` | 执行类型检查并构建生产静态包（`production` 模式，输出至 `dist/`） |
| `npm run preview` | 本地预览 `dist/` 静态构建产物 |
| `npm run typecheck` | 执行 `tsc -b` 严格类型检查 |
| `npm run lint` | 运行 ESLint（`--max-warnings 0`） |
| `npm run format:check` | 检查 Prettier 格式 |
| `npm run test` | 运行 Vitest 单元与组件测试 |
| `npm run check` | 一键串行执行 format、lint、typecheck、test、build |

## 自建与验证

- 只玩游戏可解压 Web 发行包，在含 `index.html` 的目录运行 `python -m http.server 5173 --bind 127.0.0.1` 并打开首页。纯静态服务仅提供游客玩法，深链刷新需要将页面路由回退到 `index.html`。
- 源码开发默认使用 [开发配置](.env.development)。在自己的域名根目录托管时，使用 `.env.production.local` 覆盖 [生产预设](.env.production) 的公开站点地址和功能开关。启用云端功能前请先完成后端配置。不要把私密值放入 `VITE_*`。
- 完整站点在自己的 Pages 项目中部署 `dist/` 和同级 `functions/`。先在独立副本替换 [wrangler.toml](wrangler.toml) 内的项目名、数据库名和 ID，创建自己的 D1，绑定名为 `DB`，按编号依次应用 [两份迁移](migrations/)。切勿直接使用上游项目或生产数据库。单独部署的游戏挂在根路径，官方双游戏门户的组合方式见 [game2](https://github.com/WYJ0904/game2)。
- 云存档依赖 [Aeris](https://github.com/WYJ0904/thewyj.uk) 的身份接口。按 [服务端配置校验](functions/_lib/aeris-client.mjs) 设置 `GAME_ENV`、`GAME_APP_ORIGIN`、`AERIS_GAME_SSO_ISSUER`、`AERIS_GAME_SSO_CLIENT_ID`，通过私密绑定设置配对的 `AERIS_GAME_SSO_CLIENT_SECRET`、独立的 `RATE_LIMIT_SALT` 及统计报告用 `TELEMETRY_REPORT_TOKEN`。服务端与前端的功能开关要匹配。两个来源应不同，线上均使用 HTTPS，配置就绪后再设 `AERIS_GAME_SSO_ENABLED=true`。
- `npm run check` 校验格式、类型、内容、素材并测试构建。用 `npm run build:preview` 检查预览环境。[抖音版](docs/douyin-runtime.md) 提供独立横竖屏构建，使用前核对宿主 SDK 的条款。历史阶段说明和部署记录只供追溯。

## 模块边界与文档

- 架构与目录说明：[docs/architecture.md](docs/architecture.md)
- 环境与 Cloudflare Pages 部署说明：[docs/deployment.md](docs/deployment.md)
- 协作与工程约束：[AGENTS.md](AGENTS.md)

## 许可证与素材说明

[WYJ0904](https://www.thewyj.uk) 有权授权的原创程序代码采用 [AGPL-3.0-only](LICENSE)，允许个人和商业使用、修改、二次开发及分发。
按 [NOTICE](NOTICE) 第 7(b) 条要求保留版权、作者及[可点击的项目主页](https://www.thewyj.uk)，在适用的公开法律声明中展示。
分发或提供适用第 13 条的修改版网络服务时，请履行对应源代码义务。详见[署名与示例](ATTRIBUTION.md)及[第三方声明](THIRD_PARTY_NOTICES.md)。
独立原创内容采用 CC BY 4.0，范围与示例见 [ASSET_LICENSE.md](ASSET_LICENSE.md)。