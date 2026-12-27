# 《裂痕档案》 / Case Fracture

中英双语刑侦推理网页游戏。 A bilingual investigation game for the browser.

[官网](https://game.thewyj.uk) · [GitHub](https://github.com/WYJ0904/game1) · [AGPL-3.0-only](LICENSE) · [署名](NOTICE) · [第三方](THIRD_PARTY_NOTICES.md) · [贡献](CONTRIBUTING.md) · [安全报告](SECURITY.md)

使用 `npm ci` 安装依赖，`npm run dev` 启动，`npm test` 验证，`npm run build` 构建。在自有测试站托管 dist 前核对 ASSET_LICENSE.md 与服务器绑定。官网可能只提供制作中页面。

公开源码按需维护。分发前请核对第三方许可与独立素材的授权范围，线上版本可能与本仓库不同。

中英双语刑侦推理网页游戏，包含调查工作台、案件内容和推理引擎。

## 关键信息

- **仓库**：`https://github.com/WYJ0904/game1`（公开仓库）
- **Cloudflare Pages 项目**：`game-thewyj-uk`
- **规划正式域名**：`https://game.thewyj.uk`（生产部署由 Task 22 单独授权执行）
- **技术栈**：Vite + TypeScript + React 19 + React Router + Vitest + ESLint + Prettier

## 快速启动

环境要求：Node.js `>= 22.12.0`（推荐 22 LTS 或 24 LTS）。

```bash
npm install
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

## 模块边界与文档

- 架构与目录说明：[docs/architecture.md](docs/architecture.md)
- 环境与 Cloudflare Pages 部署说明：[docs/deployment.md](docs/deployment.md)
- 协作与工程约束：[AGENTS.md](AGENTS.md)

## 许可证与素材说明

[WYJ0904](https://www.thewyj.uk) 有权授权的原创程序代码采用 [AGPL-3.0-only](LICENSE)，允许个人和商业使用、修改、二次开发及分发。
按 [NOTICE](NOTICE) 第 7(b) 条要求保留版权、作者及[可点击的项目主页](https://www.thewyj.uk)，在适用的公开法律声明中展示。
分发或提供适用第 13 条的修改版网络服务时，请履行对应源代码义务。详见[署名与示例](ATTRIBUTION.md)及[第三方声明](THIRD_PARTY_NOTICES.md)。
独立剧情、美术与品牌等内容的边界见 [ASSET_LICENSE.md](ASSET_LICENSE.md)。