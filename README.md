# 《裂痕档案》 / Case Fracture

原创中英双语刑侦推理网页游戏工程基线（**WYJ0904/game1**）。

> **当前阶段：Task 01 — 工程初始化与部署基线**
>
> 当前仓库仅包含工程骨架、模块边界与无剧透的合成占位工作台原型，**不包含正式剧情数据、未接入生产账户/云存档/统计接口、尚未部署至正式域名**。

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

- `/`：无剧透占位首页（Task 01 预览壳）
- `/workbench`：最小可操作工作台原型（仅使用 `REF-01` / `REF-02` / `REF-03` 合成测试数据）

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

项目具体开源许可证与第三方/原创素材对外授权边界尚未由项目所有者最终签署，本仓库当前不附带擅自授予的开源许可文件。
