# 《裂痕档案》Task 21-A · 抖音发布候选版整改与最终验收报告

> [!NOTE]
> 本文件位于公开仓库 `docs/`，严格遵守 [AGENTS.md](../AGENTS.md) 无剧透原则：仅记录工程整改、官方 CLI 校验结果、6 项保留警告说明、双层验收边界及待办清单，不包含任何正式剧情答案、内部剧本代称或未解锁秘密。

- **开发基线（main）**：`16e0376f204ae2239a02318467a156c474223c18`（PR #22 已合并，CI `51750458165` 通过）
- **开发分支**：`antigravity/task21a-douyin-release-candidate`
- **日期**：2026-12-25
- **交付状态**：**Task 21-A 完成后已停止**，未合并 PR、未提交抖音正式审核、未公开发布、未部署 `game.thewyj.uk`、未修改 Aeris/DS。

---

## 1. GPT 审核问题整改汇总

| 序号 | 问题与整改要求 | 实际改动文件 | 核验状态 |
| --- | --- | --- | --- |
| 1 | 抖音 `E03-A` 明确标注为案发监控关键帧序列，不得冒充连续录像 | `douyin/core/mediaMap.ts`、`douyin/core/detailView.ts`、`douyin/scenes/feed.js` | 已通过单测 + 模拟器截图核验（`案发监控关键帧序列（非连续录像）`，控制键改为「自动翻帧/暂停翻帧」） |
| 2 | `E03-B` 移除播放、暂停及自动播放功能，仅保留逐帧查阅；不编造历史时间戳 | `douyin/core/detailView.ts` | 已通过单测 + 模拟器截图核验（无 `cctv:play:E03-B` / `cctv:step:E03-B`，`update(dt)` 仅对 `E03-A` 自动翻帧，`E03-B` 始终标注「未记录精确时刻」） |
| 3 | 恢复公平推理体验：`E03-A/B` 等效文字、动作特征及直接揭示线索的正文默认折叠，支持主动展开与加载失败自动回退 | `douyin/core/detailView.ts` | 已通过单测（验证初始渲染不含动作特征/正文，手动展开可见，模拟图片失败自动展开并保留重试按钮）+ 模拟器双 DPR 截图核验 |
| 4 | 不修改网页版已验收的监控实现、核心剧情或推理规则 | 未改动 `src/components/workbench/CctvPlayerPanel.tsx` 与 `src/content/` | `git diff` 零改动；网页构建与原有 117 项测试全部通过 |
| 5 | 修复 Canvas 内容高度变化后滚动位置、点击热区与画面不同步问题，并修复窄屏排版边界 | `douyin/core/detailView.ts` | 在 `render()` 内改为两遍同步渲染（若新 `maxScrollY < scrollY` 同帧重排重绘），保护 `panningCctv` 仅在可视区内触发，修复顶栏标题与阶段防重叠、关系图节点钳位、时间线/笔记横向换行及提示横幅换行 |
| 6 | 补齐 GitHub Actions：纳入 `npm run build:douyin` 并核验产物 | `.github/workflows/ci.yml` | 已添加独立构建与关键文件存在性检查，零私人凭证 |
| 7 | 复核并尝试修复官方 CLI 原有 7 项警告 | `douyin/main.js`、`douyin/scenes/detail.js` | 原有 7 项降至 **6 项**（`perf.three-lifecycle-pause-no-resume` 已消除），其余 6 项逐条说明见第 3 节 |

---

## 2. 构建产物与官方 CLI 校验汇总

- **工程检查与 Web 构建**：
  - `npm run format:check`：通过
  - `npm run lint`（`--max-warnings 0`）：通过
  - `npm run typecheck`（Web + `tsconfig.douyin.json`）：通过
  - `npm run validate:content`：通过（`stages=6/6 items=23/23 versions=29/29 triggers=11/11`）
  - `npm run verify:media`：通过（`publicAssetFiles=21 cctvVerified=9 archivedOriginals=11`）
  - `npm run test`：**24 个测试文件 / 127 项测试全部通过**（含原有 117 项经典工作台测试 + 5 项新版统一 6 阶段交互体验与线索关联/动态帧绑定测试 + 5 项抖音适配器正负向及公平性/滚动同步测试）
  - `npm run build:preview` 与 `npm run build`：通过
  - `npm run build:douyin`：通过（`files=32`, `totalBytes=7913921` ≈ `7.55 MiB`, `originals=11`, `cctvKeyframes=8`, `engineSha256=AB35DEA33EB4DB85`）
- **官方 CLI（`douyin-interact-bridge-cli 1.3.0` / `SDK 3.0.0`）**：
  - 目录 `check dist-douyin --json`：`ok: true`, `errors: []`, `warnings: 6`
  - `pack dist-douyin --out case-fracture-douyin-task21a-rc.zip --json`：`ok: true`
  - ZIP 二次 `check case-fracture-douyin-task21a-rc.zip --json`：`ok: true`, `errors: []`, `warnings: 7`（目录源码 6 项；二次校验打包产物时对转译后 `dy-web-chunks/index.js` 的 `perf.three-lifecycle-pause-no-resume` 出现已知静态误报，无新增代码风险）
- **候选 ZIP 信息**（位于工作区外独立发布目录，不提交至 Git）：
  - 路径：`C:\Users\78252\Documents\裂痕档案-Task21A-发布候选包\case-fracture-douyin-task21a-rc.zip`
  - 文件大小：`7,250,871` bytes（`6.915 MiB`）
  - SHA-256：`031AFDE3C0290B5C84FBD48B33BC5C35650F92CAEEBCDB43C6368969971B7C97`
  - 对应源码 Commit SHA：见 PR #23 最新 HEAD Commit（将在 PR 评论/最终交付消息中精确列出）

---

## 2.1 全阶段任务驱动交互专项整改（S1–S6 三端同步）

经原型审核通过后，已在 PR #23 分支将统一交互架构（`src/modules/investigation/*`）同步推广至全部六个调查阶段及三端（电脑网页 `/workbench`、移动网页 `360px` 窄屏、抖音 Canvas 2D 版）：

- **主动观察与线索提取**：玩家必须先在监控画面中标记观察位置（或选择中性等效观察项），或在文档/日志/访谈中提取具体字段、审计行或核心摘录，才可将未归档的新版本放入检验台；零强制观看时长、零无意义点击、零答案预标。
- **自动归档与清空检验台**：推理匹配成功后自动保存引用版本与结论，并清空当前检验台与待验证判断；历史证据仍可从「已归档推理」一键回查与重新引用。错误指证保留当前证据组合，便于调整后重试。
- **非剧透、非引导式任务主台**：开局与阶段推进仅告知「当前需要解决的问题」及最多 3 项可执行行动，移除「建议优先」等答案暗示及停滞的 `1/6` 教程条；保留顶部「提示」入口按需调用三级渐进提示、完整「档案库」自由探索及认罪前真相路径。
- **视觉与内容冻结**：保持全部剧情、11 条推理规则、4 种结局、正式人物/监控素材与 Runway × Ferrari 规范（`0px` 圆角、零阴影、既有字号体系不变）。
- **验证覆盖**：
  - 真实桌面浏览器（`1440×900`）与窄屏移动浏览器（`360×800`）Playwright 实测：零 console/page 错误、零横向溢出、提取门禁、空间标记、错误保留、匹配自动归档清空、历史回查及 `Stage 1 → Stage 2` 视觉复核全部通过。
  - 抖音官方模拟器实测（`selftest-ux-desk`）：Feed 切卡 → 详情 → 跳过开场进入新版 8 页签「调查」主台（全部行动一屏可读）→ 点击行动打开 `E03-A`（验证关键帧序列标注、线索提取面板、等效文字默认折叠）→ 上滑滚动 → 「档案」辅助档案库 → 「比对」检验台 → 返回 Feed 再入详情，`exit_code: 0`。

---

## 3. 官方 CLI 警告逐项说明（原 7 项 → 现 6 项）

| 序号 | 规则名 | 文件与位置 | 当前状态 | 详细说明与风险评估 |
| --- | --- | --- | --- | --- |
| 1 | `perf.three-lifecycle-pause-no-resume` | `douyin/main.js` | **已修复** | 在 `dy.onLifecycleChange` 恢复可见分支内直接补齐 `if (frameId === null) { last = performance.now(); frameId = requestAnimationFrame(frame); }`，静态分析确认恢复路径完整 |
| 2 | `canvas2d.review-ondemand-pointer-invalidate` | `scenes/detail.js:45` | 保留（已知误报） | 已在 `detail.js` 的 `onPointer()` 中无条件调用 `hostApp?.invalidate?.()`，但 CLI 静态正则仅识别字面量 `app.invalidate()` 命名；实际运行态双 DPR 触控重绘完全正常 |
| 3 | `api.budget` | `detail/dy-web-chunks/engine-*.js` | 保留（工具预算限制） | 共用 Case 001 纯逻辑引擎 + 中英双语词典包约 `570 kB`，超出 CLI 静态绑定追踪的 50,000 节点上限；运行态 Node VM 与无头模拟器均正常通过 |
| 4 | `api.escape` | `dy-web-chunks/index.js:65` | 保留（官方模板） | 源自官方模板 `douyin/vendor/layer-cache.js` 内 `screenCtx.drawImage(canvas2, ...)`，为标准离屏 Canvas 绘制写法 |
| 5 | `api.escape` | `dy-web-chunks/index.js:71` | 保留（官方模板） | 源自官方模板 `douyin/vendor/layer-cache.js` 内 `drawBackground(ctx2, ...)`，宿主上下文跨函数传递 |
| 6 | `api.ignored` | `dy-web-chunks/index.js:882` | 保留（已探测降级） | `douyin/main.js` 调用 `dy.vibrateShort({})` 前已做 `typeof dy.vibrateShort === 'function'` 防护；模拟器为空实现，真机振动表现待实测 |
| 7 | `api.escape` | `dy-web-chunks/index.js:1059` | 保留（编译转译） | `douyin/main.js` 中 `dy.loadFont?.(path)` 经转译后变为 `_a.call(dy, path)`，静态分析将其标记为宿主对象作为参数传递；已做失败回退（`FontFace` + 系统字体栈） |

---

## 4. 验收覆盖边界说明（严格区分层级，绝不虚报）

### 4.1 官方抖音 CLI 模拟器（真实浏览器触控与滑动，双 DPR 1 & 2）

由于官方 CLI `preview --actions` 每次启动全新会话且单个 JSON 用例上限为 **12 步**，本次拆分为 4 套独立真实触控 Suite + 1 次独立详情冷启动，全部通过（`exit_code: 0`, `ok: true`）：

- **Suite 1（往返 + 档案 + 上滑）**：Feed 切换开放档案预览 1/3→2/3、点击「进入调查」切至详情、跳过开场、打开档案页签、真实触控上滑列表、返回 Feed 并再次进入详情（含 `reenter-detail` 防黑屏视觉门禁）。**DPR 1 & 2 全通过**。
- **Suite 2（CCTV 公平性与介质诚实性）**：打开 `E03-A`（验证关键帧序列标注、正文默认折叠）、切换帧 02、放大 2×、放大态拖拽平移、开启双画面对照（左侧 `E03-A`、右侧 `E03-B · 未记录时刻`）、返回档案打开 `E03-B`（验证无播放/暂停按钮、无伪造时间戳、正文默认折叠）。**DPR 1 & 2 全通过**。
- **Suite 3（全部 7 页签 + 提示 + 双语）**：依次真实点击「比对」「人物（含关系图）」「时间」「笔记」「结案」，切换英文界面、展开渐进提示面板、切回中文界面并保持状态。**DPR 1 & 2 全通过**。
- **Suite 4（固定证据 + 展开正文 + 滚动）**：`E03-A` 固定至比对栏、主动展开等效文字与档案正文、展开后真实上滑至底部、打开 `E03-B` 并固定、进入「比对」页签确认两条槽位均已锁定。**DPR 1 & 2 全通过**。
- **独立详情冷启动**：`--scene detail --dpr 1`，`startup: passed`、`stability: passed`。

### 4.2 自动化单元测试覆盖（非真实浏览器坐标，明确区分）

`tests/unit/douyinAdapter.test.ts` 通过 `tapHit` 与渲染文本断言覆盖：
- `T01–T11` 全部 11 条触发器、错误指证、证据不足、分级提示（1→2→3 级）。
- `END-A`、`END-B`、`END-C`、`END-D`（含 `objective_pre_confession` 与 `post_confession` 两条真结局路径）。
- 错误结局返回提交前快照保留进度、两步确认重新开始。
- 预设笔记增删、中英文切换保持状态、CCTV 图片加载失败自动展开完整等效证据及重试恢复。
- 内容高度收缩时的同帧滚动钳位与热区同步。

### 4.3 尚未验证 / 待用户亲自实测项（不虚报）

1. **官方抖音模拟器内从 0 到 1 连续 ~160 步手动通关**：受限于 CLI 单 JSON 用例 12 步且每次重置会话的机制，未通过单份自动脚本走完 160 步连续触控全流程；已交付可立即运行的本地模拟器预览入口，交由所有者亲自体验审核。
2. **真实 Android / iOS 抖音客户端测试**：**未验证**（含真机安全区、刘海/灵动岛避让、物理 360px 窄屏字号可读性、振动反馈、系统字体回退、真实前后台切换与长时间稳定性）。
3. **非公开真机预览二维码（`real-device-preview`）**：需先执行 `douyin-interact-bridge-cli upload`（该命令会创建云端草稿并自动触发首屏样式送审）。因本轮严禁在未经授权下提交审核，故本次**未执行 `upload`**；待所有者确认封面与候选包后可执行对应命令扫码体验。
4. **真人盲测（独立试玩者）**：仍为 `0 / 5`，待后续安排。

---

## 5. 尚未完成的任务清单

- **Task 21-A 后续（需所有者授权）**：审核正式封面与候选 ZIP、在本地模拟器或真机预览内亲自体验审核、授权是否合并本 PR。
- **Task 22-D（未启动）**：抖音最终审核材料复核、真实投稿提交与上线跟踪（须获所有者单独明确授权）。
- **Task 16 / 18-B / 19-B / 20-B / 21-B / 22-W（D04 独立站阶段，未启动）**：Aeris 账户与云存档、独立站增强素材与桌面体验、14 类匿名漏斗统计与 `game.thewyj.uk` 生产部署。
