# 《裂痕档案》Task 19-A 遗留修复 & Task 20-A 候选版独立验收报告

> [!NOTE]
> 本文件位于公开仓库 `docs/`，严格遵守 `AGENTS.md` 无剧透原则：仅记录工程验证矩阵、ID 级别覆盖状态、平台兼容性结论、缺陷分级与盲测进度，不写入正式剧情答案、内部代称或未解锁秘密。

- **开发基线（main）**：`bfc067cc4b2cc896be1843a954cb9d07c4cfb844`（PR #20 已合并，主线 CI `51741748246` 通过）
- **验证分支**：`antigravity/task20a-release-validation`
- **日期**：2026-12-25
- **候选范围**：Task 19-A 遗留修复 + Task 20-A 独立验收（未开发 Task 16 / Task 21-A / Task 22-D；未部署正式域名；未投稿抖音）

---

## 1. Task 19-A 遗留问题修复汇总

| 编号 | 遗留问题 | 修复措施 | 验证结果 |
| --- | --- | --- | --- |
| FIX-1 | 相对路径构建（`--base=./`）下 `BrowserRouter` 无法安全匹配 `/index.html`、嵌套子路径或 `file://`，且 `pushState` 会破坏相对资源路径 | 拆出 `src/app/routerMode.ts` 与 `src/app/router.tsx`：对 `./`、`.`、`file://` 及 `/index.html` 入口自动启用 `createHashRouter`；对独立站 `/` 与显式子路径 `/case/` 保持 `createBrowserRouter`（支持 `VITE_ROUTER_MODE` 显式覆盖） | 单元 + 真实生产构建 E2E 全部通过（根路径、`/workbench`、`/unknown`、`/index.html`、`/nested/app/`、`/nested/app/index.html`、返回/前进、语言切换及状态保持） |
| FIX-2 | 外层 `ErrorBoundary` 位于 `<RouterProvider>` 之外却渲染了 React Router `<Link>`，懒加载失败时会二次报错崩溃 | 外层 `ErrorBoundary` 改为纯 HTML 重载与 `./` 返回链接；新增路由内 `RouteErrorBoundary` 与 `RetryableLazyWorkbench`（支持网络恢复后重试重新触发 `import()`） | 单元测试与 E2E 拦截 `WorkbenchPage-*.js` 首次失败后重试恢复通过 |
| FIX-3 | `E01-B` 保留已过期的开发占位标签文案 | 替换为正式无剧透说明文案（非血腥示意、非实际现场照片） | `validate:content` 与全量测试通过 |
| FIX-4 | 现有组件测试主要使用急切 `appRoutes`，未覆盖生产懒加载路由与构建产物 | 新增 `tests/unit/router.test.tsx`（直接测试 `createAppRoutes()` 懒加载、错误恢复与模式解析）与可复现脚本 `scripts/e2e/run-production-e2e.mjs`（`npm run test:e2e`） | 全部通过 |

---

## 2. 真实生产构建 E2E 验收矩阵（Chromium / Playwright）

运行环境：Node.js `v24.18.1`，`playwright-core`，Chromium `chrome-headless-shell-win64`（全新游客会话，仅通过真实界面操作，零内部状态注入，零 `localStorage`/`sessionStorage` 写入）。

### 2.1 路由与嵌入式容器矩阵

| 场景 | 构建产物 | URL / 入口 | 预期模式 | 静态资源 404 | 状态/语言保持 | 结果 |
| --- | --- | --- | --- | --- | --- | --- |
| 独立站根路径 | `dist/` | `/` → `/workbench` → `/nonexistent-route` | `browser` | 0 | 通过（含前进/后退） | PASS |
| 独立站直开 HTML | `dist/` | `/index.html` → `#/workbench` | `hash` | 0 | 通过 | PASS |
| 嵌入式相对根路径 | `dist-embedded/` (`--base=./`) | `/` → `#/workbench` | `hash` | 0 | 通过 | PASS |
| 嵌入式相对 HTML | `dist-embedded/` (`--base=./`) | `/index.html` → `#/workbench` | `hash` | 0 | 通过 | PASS |
| 嵌入式嵌套子路径 | `dist-embedded/` (`--base=./`) | `/nested/app/` 与 `/nested/app/index.html` | `hash` | 0 | 通过 | PASS |
| 本地 `file://` 直开 | `dist-embedded/` | `file:///.../dist-embedded/index.html` | `hash` | ES Module 受 Chromium CORS 限制 | 未渲染（已记录） | 已知平台限制（需 HTTP(S) 容器或 IIFE 打包） |

### 2.2 T01–T11 推理触发器与负例矩阵

| 项目 | 覆盖方式 | 顺序/负例验证 | 结果 |
| --- | --- | --- | --- |
| `T01` | 真实 UI 固定 + 选择命题 + 提交 | 正序 + 错误命题类型负例 + 无关组合负例 | PASS |
| `T02` | 真实 UI 固定 + 选择命题 + 提交 | **逆序**提交 | PASS |
| `T03` | 真实 UI 固定 + 选择命题 + 提交 | 正序 | PASS |
| `T04` | 真实 UI 固定 + 选择命题 + 提交 | **逆序**提交 | PASS |
| `T05` | 真实 UI 固定 + 选择命题 + 提交 | **旧版本负例**（`version_mismatch`）+ 正解版本 | PASS |
| `T06` | 真实 UI 固定 + 选择命题 + 提交 | **逆序**提交 | PASS |
| `T07` | 真实 UI 固定 + 选择命题 + 提交 | 正序 | PASS |
| `T08` | 真实 UI 固定 + 选择命题 + 提交 | 正序与逆序（双路径分别验证） | PASS |
| `T09` | 真实 UI 固定 + 选择命题 + 提交 | 逆序与正序（双路径分别验证） | PASS |
| `T10` | 真实 UI 固定 + 选择命题 + 提交 | **双合法组合**均已实测通过 | PASS |
| `T11` | 真实 UI 固定 + 选择命题 + 提交 | **旧版本负例**（`version_mismatch`）+ 双合法组合均已实测通过 | PASS |

### 2.3 结局、防绕过与辅助模块矩阵

| 用例 | 结果 |
| --- | --- |
| 首页与开局防剧透检查（未解锁条目/版本/秘密词/私有肖像不暴露） | PASS |
| 游客全程 `localStorage` 与 `sessionStorage` 保持为空 | PASS |
| 开局引导（展示/翻步/跳过）与三级渐进提示（1→2→3 逐级展开、关闭与重开） | PASS |
| 提交材料不足报告 / 早期绕过尝试提交 `END-D` 被拒 | PASS |
| `END-A`、`END-B`、`END-C` 达成及“返回提交前快照”复查 | PASS |
| `END-D`（`post_confession` 路径，经历 `T07` 与 `END-C` 后达成） | PASS |
| `END-D`（`objective_pre_confession` 路径，**全新游客会话、跳过 `T07` 与全部错误结局**） | PASS |
| 时间线筛选与双事件比对、推理笔记创建与跨语言保持、人物档案与肖像切换、结案后重开（不强迫重播开场与教程） | PASS |

### 2.4 移动端视口与故障注入矩阵

| 检查项 | 结果 |
| --- | --- |
| `360×800`、`390×844`、`430×932`、`1440×900` 首页 / 工作台 / CCTV 横向溢出均 ≤ 0px | PASS |
| 4× CPU 降速 + 模拟慢速网络（150ms RTT / ~1.6Mbps）加载 | PASS |
| 页面切后台（`visibilitychange`）暂停监控视频 | PASS |
| 单张关键帧 404：仅该缩略图占位，健康视频与其余关键帧正常，文字记录保持折叠 | PASS |
| 视频 404：播放/重放/拖动控件禁用，关键帧仍可切换浏览 | PASS |
| 视频 + 全部关键帧 404：纯文字等效记录自动展开，仍可通过真实 UI 完成 `T01` | PASS |
| 人物肖像 404：显示占位文字，不中断档案浏览 | PASS |
| 懒加载 `WorkbenchPage` 分包首次失败：路由内错误边界优雅捕获，点击重试成功进入工作台 | PASS |
| 已加载状态下断网（Offline）仍可完成推理，恢复联网后无报错 | PASS |
| 移动端（390px）12 轮连续切语言 / 时间线 / 笔记 / 报告 / 档案稳定性验证 | PASS |
| 真实 Android / iOS 真机验证 | **待实测（当前环境无真机连接）** |

---

## 3. 抖音官方兼容性核查（基于本机官方 CLI `1.3.0` / SDK `3.0.0`）

### 3.1 官方工具与授权状态

- 本机已安装官方 `douyin-interact-bridge-cli` **1.3.0**（`channel: "release"`，`sdk_version: "3.0.0"`）与 `douyin-interact-bridge-skill` **1.3.0**。
- 授权核查（`auth status --json`）：**未登录（exit code `4`）**。按本轮要求，未调用 `login`、未重新申请权限、未执行 `upload` 或 `publish`。
- 离线尝试对临时副本 `dist-embedded/` 执行 `check --json`：同样返回 `exit_code: 4`（需登录后方可调用官方转换与校验命令）。因此 **官方抖音容器/模拟器预览当前为阻塞状态（待所有者本人完成 CLI 登录授权与资质确认）**，不得宣称已通过官方容器验收。

### 3.2 对照官方规范 `checklist.md`（1.3.0）逐项核查

| 维度 | 官方规范要求 | 当前仓库实测状态 | 结论 |
| --- | --- | --- | --- |
| 静态包体与条目上限 | ZIP < 50 MiB；解压 ≤ 256 MiB；条目 ≤ 10,000；单 JS/JSON ≤ 16 MiB | `public/assets/` 共 21 个文件、`1,981,017` bytes（1.89 MB）；`dist/` JS 单文件最大 ~358 kB | 符合 |
| 图片格式（`common.webp-asset`） | 包内禁止 `.webp`（平台打包会剔除，真机加载失败） | `public/assets/` 含 11 个 `.webp` 文件（原件 JPG 已保留在 `assets-originals/`） | **不兼容（需抖音专用构建导出 JPG/PNG）** |
| 字体（`.woff2`） | 禁止 `.woff2` | 0 个 `.woff2`；仅使用系统字体栈 `'Inter', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui` | 符合 |
| 音频（`.ogg`） | 禁止 `.ogg` | 0 个音频文件 | 符合 |
| 视频（`h5.video`） | 提醒：视频元素需转为序列帧 | `e03a-incident.mp4`（609 KB）；已有 4 张 JPG 关键帧等效替代 | **需在抖音专用包切换序列帧优先** |
| 运行时形态（DOM vs Canvas） | 官方小游戏容器要求 `game.js`/`game.json`/`project.config.json` 与 Canvas 主画布（纯 DOM 页面不显示/不可点） | 当前为 React 19 DOM 应用 | **需后续专用抖音适配层迁移，不可直接上传 `dist/`** |
| 双场景拆分与 `dy` SDK | Feed 与详情须拆为两文件；接入 `dy.deferFeedReady()` / `dy.onLifecycleChange()` | 尚未在 `main` 接入 `dy` SDK | **待独立抖音适配阶段完成** |
| 自由文本输入 | 官方容器禁止自由文本输入/粘贴/自绘键盘 | 推理笔记（`NotesPanel`）含标题与正文文本输入 | **需在抖音版改为预设选项或禁用自由输入** |
| 外部网络与外链 | 禁止运行时远程资源/API；避免外链跳转 | 零运行时 `fetch`/CDN/外部字体；页脚有 2 条开源署名 `<a>` 外链（`thewyj.uk` / `github.com`） | 运行时零依赖；外链在投稿前需确认合规处理 |
| 本地持久化存储 | `localStorage` 仅限本机，跨次进度需云档 | 游客全程零 `localStorage`/`sessionStorage`/`indexedDB` | 符合产品规则 |
| 危险/受限浏览器 API | 禁止 `eval`、`document.write`、`Worker`、`WebGPU`、`Socket` 等 | 静态扫描 0 命中 | 符合 |
| 触控、安全区与软键盘 | 支持 `viewport-fit=cover`、`env(safe-area-inset-*)`、`touch-action` | 已配置；真机软键盘与抖音宿主避让区**待真机实测** | 模拟通过 / 真机待测 |

---

## 4. 缺陷分级与处理清单

| 级别 | 编号 | 描述 | 状态 |
| --- | --- | --- | --- |
| P0 | — | 未发现阻断启动、无法通关、核心线索缺失、关键状态损坏或严重剧透问题 | 无未闭环 P0 |
| P1 | P1-01 | 相对路径/嵌入式容器下 `BrowserRouter` 路由匹配与资源相对路径风险 | **已修复** |
| P1 | P1-02 | 外层 `ErrorBoundary` 在 Router 上下文外渲染 `<Link>` 导致懒加载失败二次崩溃 | **已修复** |
| P1 | P1-03 | 生产懒加载路由缺乏真实构建 E2E 回归覆盖 | **已修复**（纳入 `npm run test:e2e`） |
| P1 | P1-04 | 抖音官方容器兼容性阻塞项（`.webp` 需回转 JPG、DOM→Canvas、两场景拆分、`dy` SDK 接入、自由文本笔记替代、视频序列帧默认） | **已记录，待官方 CLI 授权后在抖音适配 PR 专项推进** |
| P2 | P2-01 | `E01-B` 残留开发占位文案 | **已修复** |
| P2 | P2-02 | 部分 `recordedAt` 字段在英文模式下仍显示中文时间短语（如 `约 21:20`、`次日 02:10`） | 已记录（不影响核心推理，待后续双语打磨统一本地化） |
| P2 | P2-03 | 独立 `dist-embedded/` 通过 `file://` 直接打开时，ES module 受 Chromium CORS 限制（HTTP(S) 子路径正常） | 已记录（官方容器须经 HTTP(S) 或 IIFE 打包） |

---

## 5. 真人盲测完成情况

- **实际完成人数**：**0 / 5**（未招募到未阅读剧本的独立真人试玩者；**AI 自动化测试不计入真人盲测**）。
- **已交付材料**：[task20a-blind-test-kit.md](./task20a-blind-test-kit.md)（完全无剧透试玩说明、主持人禁剧透规范、空白匿名记录表与问卷）。
- **状态**：待真人试玩完成后回填真实记录，不阻止本轮技术验收与 PR 提交。
