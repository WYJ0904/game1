# 《裂痕档案》前半段玩法重构与后半段交接规范（Task 21-A）

> 以下为前段交接时的工程记录。整合版以 [当前接入说明](task21a-forensics-handoff.md) 为准。`/play` 在原容器内完成调查与结案，章节转场不展示调试数据，经典工作台保留为独立入口。

> [!NOTE]
> 本文件位于公开仓库 `docs/`，严格遵守 [AGENTS.md](../AGENTS.md) 无剧透原则：仅说明模块边界、交互结构、`T01–T07` / `T08–T11` 接口契约及真实状态交接格式，不包含未解锁秘密、正式答案或内部剧本代称。

- **前半段分支**：`antigravity/task21a-douyin-release-candidate`（PR #23）
- **前半段试玩路由**：`/play`（懒加载，完全遵循 [DESIGN.md](../DESIGN.md)）
- **原版回退基线**：`/workbench`（完整保留，100% 共享内存会话状态）
- **纵向原型参考**：`/prototype`（保留 `T01` / `T02` 认可版本供对照）
- **协作红线**：未修改 Codex 分支或工作树，未合并 Codex 代码，未适配抖音端，未发布正式环境。

---

## 1. 前后半段职责划分（依据正式 `T01–T11` 规则）

| 范围 | 负责方 | 阶段 | 触发规则 | 主要证据包 |
| --- | --- | --- | --- | --- |
| **前半段 + 统一游戏容器** | Antigravity | `S1`–`S4` | `T01`–`T07` | `E01`–`E04`、`E05-A`、`E06`、`E07`、`E08`、`E09-A` |
| **后半段（独立开发中）** | Codex | `S5`–`S6` | `T08`–`T11` + 四种结局 | `E05-B`、`E09-B`、`E10-A`、`E10-B`、`E10-C`、`E02-A@v2` |

### 非线性路径保证
- 玩家在 `T02` 成立后，真实引擎会自动开放 `E05-B`、`E09-B`、`E10-A` 与 `E10-B`。
- 因此玩家可在 `T07` 之前通过**调查工具 → 档案库**提前查证后半段记录；交接契约中 `nonLinearAuditEligible` 会实时反映这一合法状态，绝不硬编码线性锁。
- 玩家若只走完 `S4` 商业动机线而未完成 `S3` 药物复核线，交接台会诚实列出未完成项（`unresolvedFirstHalfTriggers`），绝不伪造已完成状态。

---

## 2. 前半段证据原生交互设计

| 幕次 | 路由状态 (`FirstHalfActId`) | 交互机制 | 对应真实规则 |
| --- | --- | --- | --- |
| 开场简报 | `opening` | 两幕式电影开场，可随时跳过直达现场 | — |
| `01` 案发现场 | `scene` | 复用官方平面示意图热点勘查 + 「现场事实 / 警方推测」归类校准 | 铺垫 `E01-A/B`、`E02-A/B` |
| `02` 电梯监控 | `cctv` | 双画面（连续录像 + 4 静止关键帧）、逐帧、缩放、空间标记、去提示化的中性观察分类 + 同步 `E03-C` 时间日志 | `T01`（真实引擎校验） |
| `03` 伴侣询问 | `interrogation` | 逐句推进对话、自主追问、情绪状态指示、现场出示证据反驳、身份反转演出与版本分立（v1→v2→v3） | `T02`、返场 `T05`（真实引擎） |
| `04` 药物秘密与法医复核 | `medical` | SVG 监测曲线定位异常峰值 → 档案条项逐条核验 → 返场质证 → 申请独立死亡时间复核 | `T03`、`T04`、`E02-A@v2` |
| `05` 律师与商业动机 | `lawyer` | 往来与草案窗口时间轴叠合排查 + 律师实时访谈 → 法律效力双栏对照 → 维修风险工单与签收单合卷 | `T06`、`T07`（真实引擎） |
| `06` 交接台 | `handoff` | 动态展示真实触发进度、后半段就绪度与交接 JSON 预览，一键携带内存进度跳转 `/workbench` | 导出 `SecondHalfHandoffSnapshot` |

**辅助工具抽屉（默认收起）**：`档案库`、`人物`、`时间线`、`笔记`、`逐级提示` 收纳于顶栏右侧 `调查工具` 抽屉中，不抢占主调查舞台。

---

## 3. 后半段接入接口契约（`src/modules/firstHalf/handoffContract.ts`）

交接 Schema 版本：`HANDOFF_SCHEMA_VERSION = '1.0.0'`。

```ts
export interface SecondHalfHandoffSnapshot {
  readonly schemaVersion: '1.0.0';
  readonly caseId: string;
  readonly contentVersion: string;
  readonly sourceContainer: 'first-half-play';
  readonly exportedAt: string;
  readonly handoffReason:
    | 't07_confession_reached'
    | 'nonlinear_early_audit'
    | 'manual_review';
  readonly progress: CaseProgressState;
  readonly workbenchState: InvestigationWorkbenchState;
  readonly sceneFindings: FirstHalfSceneFindings;
  readonly resolvedFirstHalfTriggers: readonly TriggerId[];
  readonly unresolvedFirstHalfTriggers: readonly TriggerId[];
  readonly resolvedSecondHalfTriggers: readonly TriggerId[];
  readonly unlockedEvidenceVersions: readonly UnlockedVersionRef[];
  readonly nonLinearAuditEligible: boolean;
  readonly secondHalfReadiness: {
    readonly hasE05B: boolean;
    readonly hasE09B: boolean;
    readonly hasE10A: boolean;
    readonly hasE10B: boolean;
    readonly hasConfessionV2: boolean;
    readonly hasIndependentDeathReviewV2: boolean;
    readonly hasPartnerFinalStatementV3: boolean;
    readonly canResolveT08: boolean;
    readonly canResolveT09: boolean;
    readonly canResolveT10: boolean;
    readonly canResolveT11: boolean;
  };
}
```

### 接入建议（供 Codex 后续对接）
1. **读取共享内存会话**：`/play` 与 `/workbench` 均挂载于 `WorkbenchShell` 提供的 `WorkbenchSessionSlotContext` 下，零 `localStorage` 写入、零后端依赖。Codex 新增正式后半段路由时，直接消费同一 `slot.state`（类型为 `InvestigationWorkbenchState`）即可无缝承接。
2. **校验交接快照**：调用 `buildSecondHalfHandoffSnapshot(pack, state, findings)` 与 `validateSecondHalfHandoffSnapshot(snapshot)`，可保证所有 `resolvedFirstHalfTriggers`、`unlockedVersionKeys` 与 `handoffReason` 严格等于底层引擎状态。
3. **禁止假设前半段已全部完成**：请以 `secondHalfReadiness` 与 `unresolvedFirstHalfTriggers` 动态显示待核验项，保持非线性提前审计路径畅通。
4. **保持既有真实引擎写入**：后半段触发 `T08`–`T11` 时继续通过 `submitWorkbenchDeduction` / `resolveTriggerViaRealEngine` 写入 `CaseProgressState`，确保四种结局（`closingReport`）判定逻辑 100% 统一。

---

## 4. 新增与改动文件清单

- 接口与引擎桥：`src/modules/firstHalf/{handoffContract,engineBridge,sceneData,index}.ts`
- 前半段场景与统一容器：`src/components/firstHalf/{OpeningBriefScene,CrimeSceneAct,ElevatorSurveillanceAct,PartnerInterrogationAct,MedicalResearchAct,LawyerMotiveAct,SecondHalfHandoffAct,FirstHalfGameContainer}.tsx`
- 路由与页面：`src/pages/FirstHalfPage.tsx`、`src/app/LazyFirstHalf.tsx`、`src/app/router.tsx`、`src/pages/HomePage.tsx`
- 样式：`src/styles/firstHalf.css`（严格引用 `tokens.css`，`0px` 圆角、零阴影）
- 单元与流程测试：`tests/unit/firstHalfHandoff.test.ts`、`tests/unit/firstHalfGameplay.test.tsx`
