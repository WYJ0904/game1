# 《裂痕档案》/ Case Fracture — 抖音小站专用运行适配（Task 20-A2 / Task 21-A）

本文档说明抖音小站（移动端 Canvas 2D 容器）专用构建、兼容性处理、验收范围与遗留问题。**不包含任何正式剧情答案或未解锁秘密。**

## 1. 架构原则

- **零重复核心引擎**：完整保留现有 React 网页版（`src/`、`dist/`）与全部纯逻辑模块。抖音适配器位于 `douyin/`，通过 `vite.douyin.config.ts` 将共享纯 TypeScript 引擎打包为单一 ES 模块 `dist-douyin/detail/assets/engine.js`（约 565 kB，gzip 166 kB），直接复用：
  - `src/content/case001/*`（剧情数据、证据包、角色、时间线、结局与访谈树）
  - `src/modules/deduction/*`（推理引擎、命题判定、状态机与终局事实链）
  - `src/modules/workbench/*`（状态机、选择器、时间线、关系图、笔记模型与结案报告）
  - `src/modules/guidance/*`（引导与渐进提示）
  - `src/modules/i18n/messages/*`（中英双语词典）
- **双场景物理拆分**（符合官方容器规范）：
  - `douyin/scenes/feed.js`：推荐流 Feed 场景，仅使用独立单击，热区 ≥ 88×88 设计尺寸，遵守 `safeArea` / `avoidAreas`，仅展示无剧透开场与单按钮 `进入调查`（调用 `dy.enterDetail()`）。Feed 启动不加载核心引擎分包。
  - `douyin/scenes/detail.js`：详情页分包入口，进入后懒加载 `detail/assets/engine.js`，挂载新版 8 页签工作台（默认落地「调查」任务主台，保留「档案 / 阅卷 / 比对 / 人物 / 时间 / 笔记 / 结案」及顶部「提示 / 指引 / 中英」入口，并复用共享 `src/modules/investigation/*` 的线索提取门禁与自动归档逻辑）。
- **视觉规范**：严格遵守 [DESIGN.md](../DESIGN.md)（全站 `0px` 圆角、零阴影/无 `shadowBlur`、纯黑背景与冷灰层级、Rosso Corsa `#da291c` 仅用于关键主操作按钮）。

## 2. 兼容性处理

- **素材**：不使用 `.webp`、`.woff2`、`.ogg` 或外部 CDN。`scripts/build-douyin.mjs` 直接从 `assets-originals/` 复制 11 张未经重新生成的正式原图 JPG（`hero-opening.jpg` 放入 Feed 主包，其余 10 张放入 `detail/assets/`）。
- **监控**：不使用 `<video>` 或 `.mp4`（避免 `h5.video` 与移动端解码风险），复用 `public/assets/cctv/` 下已验收的 8 张高清关键帧（1280×720 JPG）。`E03-A` 明确标注为案发监控关键帧序列（非连续录像，仅提供「自动翻帧/暂停翻帧」），`E03-B` 移除播放/暂停与自动播放并严格标注「未记录精确时刻」；两者等效文字记录、动作特征及揭示线索的正文均默认折叠，加载失败时自动展开完整等效证据并支持重试。保留 1×/2×/3× 缩放拖拽、双画面对照与证据固定。
- **平面图**：`E01-B` 在 Canvas 2D 中按原结构绘制非血腥平面示意图与 4 个可点击区域热区，避免移动容器 SVG 解码差异。
- **交互**：抖音容器禁止自由文本输入，笔记页以固定预设模板、已固定证据引用收藏及人员关联替代，保留全部证据阅读、分支访谈、时间线、关系图、比对指证、渐进提示与结案流程。
- **宿主 SDK 与无依赖**：接入官方 `douyin-interact-bridge-cli` 1.3.0 / SDK 3.0.0 提供的 `dy.deferFeedReady()`、`dy.watchSafeArea()`、`dy.onLifecycleChange()` 与 `dy.enterDetail()`；不使用 `localStorage`、外部网络或账户登录，保留游客完整游玩能力。

## 3. 可复现构建与校验命令

```bash
# 1. 构建抖音专用产物 dist-douyin/
npm run build:douyin

# 2. 官方 CLI 静态校验与打包（需已登录授权的抖音小站 CLI 1.3.0）
douyin-interact-bridge-cli check dist-douyin --json
douyin-interact-bridge-cli pack dist-douyin --out <产物路径>/case-fracture-douyin-candidate.zip --json
douyin-interact-bridge-cli check <产物路径>/case-fracture-douyin-candidate.zip --json

# 3. 官方无头模拟器自检（双 DPR 触控 + 详情冷启动）
douyin-interact-bridge-cli preview <产物路径>/case-fracture-douyin-candidate.zip --json --no-open --port 0 --selftest-browser auto --scene feed --dpr both --actions <用例路径>/actions.json --evidence <截图目录>
douyin-interact-bridge-cli preview <产物路径>/case-fracture-douyin-candidate.zip --json --no-open --port 0 --selftest-browser auto --scene detail --dpr 1 --evidence <截图目录>
```

## 4. 验收层级区分与遗留项

1. **本地浏览器 / 单元测试**：已通过全部 24 个测试文件 / 127 项单元测试（含原有 117 项经典工作台测试 + 5 项新版 6 阶段统一交互、线索关联性与动态帧绑定测试 + 5 项抖音共享引擎适配测试）及桌面 `1440×900` / 移动 `360×800` 真实浏览器回归。
2. **官方 CLI 校验**：`check`（目录与 ZIP）与 `pack` 均通过（`errors: 0`，ZIP `7,250,871` bytes / `6.915 MiB`，SHA-256 `031AFDE3C0290B5C84FBD48B33BC5C35650F92CAEEBCDB43C6368969971B7C97`）。目录检查保留 6 项已知平台/模板提示，二次 ZIP 检查额外出现 1 项转译后 `perf.three-lifecycle-pause-no-resume` 静态提示（详情见 [task21a-acceptance-report.md](./task21a-acceptance-report.md)）。
3. **官方容器（Web 模拟器）测试**：已完成双 DPR 触控用例（Feed 档案切换、进入详情、跳过开场进入新版「调查」主台、`E03-A` 关键帧与线索提取面板/折叠等效文字、辅助「档案」库、「比对」检验台、返回 Feed 再入详情）与独立详情冷启动复核。
4. **真实手机测试**：**未验证**（须在所有者确认并安排真机预览/调试后，在 Android 与 iOS 抖音客户端内实测安全区、字体回退、触控手感、缩放与前后台切换）。
5. **真人盲测**：**未验证**（待 Task 21-A 完成后暂停，由所有者亲自体验审核）。
