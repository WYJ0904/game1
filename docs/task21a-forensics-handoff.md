# Task 21-A 后半段接入说明

适用于第 001 案 Web。原型验收点为 `bc1e3271fd2a38ff150eec81e6150384f63fe1e2`，共同起点为 `17fd1f7b6b6803f33463b7d0e984d84791eebfed`。审核本轮差异用 `git diff bc1e327..HEAD`。若接入方尚未包含原型，核对共同起点以来的 `src/pages/forensics/`、两份 forensic 测试及 `src/app/router.tsx` 的独立入口。保留宿主的主流程与路由改动。

## 两个入口

- 正式入口从 `src/pages/forensics/ForensicChapter.tsx` 具名导入 `ForensicChapter`。在原有 I18nProvider 和全局 tokens.css、global.css 下渲染。章节自己提供 main 与页头，建议与工作台视图互斥显示。无需额外 Provider、API、素材或依赖。
- `/forensics` 仅用于 Web 试玩。路由组件 `ForensicsPage.tsx` 通过引擎重放 T01–T06，在页头标注测试起点。重新开始只重置此页内存。正式流程不要跳转到该 URL、导入该文件或复制其初始化逻辑。
- 本次没有连接前半段路由，也没有修改 Canvas 或抖音容器。Web 模块不可直接当作 Canvas 场景使用。

## 受控接口

示例直接放在已有 WorkbenchProvider 内。若统一流程已自行持有 InvestigationWorkbenchState，直接传入同一 state 与 setState，不要嵌套第二个 Provider。组件参数类型为 caseBridge.ts 的 ChapterProps 加可选的 trial。

```tsx
import { ForensicChapter } from '@/pages/forensics/ForensicChapter';
import { useWorkbenchSession } from '@/modules/workbench';

export function SecondHalf(props: { runId: string; onExit: () => void }) {
  const { state, setState } = useWorkbenchSession();
  return (
    <ForensicChapter
      key={props.runId}
      state={state}
      onChange={setState}
      onExit={props.onExit}
    />
  );
}
```

| 参数 | 约定 |
| --- | --- |
| `state: InvestigationWorkbenchState` | 当前完整会话，类型来自 `@/modules/workbench/types`。宿主是唯一持有者，勿只传 progress |
| `onChange(next): void` | 将 next 整体写回同一会话，下一次渲染同步传入。可直接使用 React 状态设置器。避免同时从旧快照另行写入 |
| `onExit(): void` | 宿主切回前段或主流程。组件不导航、不清档。离开前保留最新 state |
| `trial?: boolean` | 默认 false。仅供独立页面显示测试标志与重开确认，正式入口省略 |
| 示例中的 `runId` | 由宿主提供的稳定会话标识，仅在新开案件或替换存档时变化。不要随语言、步骤、进度变化 |

宿主可用 `ready(state)` 判断能否直接进入完整调查。须有 T02–T06 及 `caseBridge.ts` 中对应已开放版本，T01 与 T07 均非进入前提。缺项时显示返回入口，并根据已有进度保留提前提交机会。不要代解触发器。早期提交资格与实际命中由正式引擎判定。

## 数据往返

1. 访谈通过 `getVisibleCeoInterviewNodes`、`selectCeoInterviewTopic` 读写已开放的问题、父话题和当前发言。允许不进入访谈直接调查。
2. 时间与审计核验、访谈质证、因果复演在玩家完成相应操作时，按准确版本调用 `evaluateCaseTriggerCitations`。只有匹配预期触发器才调用 `applyCaseProgressUpdate`。已有触发器保持幂等。时间复核另使用 `requestDeathTimingReview`。
3. 假说生成报告草稿。玩家可在签署前排除或恢复单个版本。签署时以该草稿替换当前工作台草稿，通过 `submitClosingReport` 统一校验并写入历史与快照。打开预览不提交。自由文本仅用于对照，不能自动定罪。
4. 宿主从 `state.closingReport.activeEnding` 读取 `endingId`、`matchedPathId`、`submission`、`snapshotId` 及引擎返回的多语言叙述。不要从 UI 文案猜测结果。若显示宿主结局页，避免同时挂载两份结局。材料不足时只有 `lastInsufficient` 和提交历史，不计作结局。回退使用 `returnToPreSubmissionSnapshot`，历史序号继续递增。
5. 正式状态包含已完成推理、访谈、工作台笔记、版本与历史。未提交的拖放位置、临时假说、查询词、未完成复演等是界面状态。切换语言保留当前操作，离开具体视图可能清空局部输入。卸载章节后仅从正式进度恢复已完成的发现。需要保留未提交操作时保持挂载并隐藏视图。没有新增持久存储。

## 联调验收

- 前段交接时记录真实 progress、固定版本、笔记和报告序号。进入后确认无测试标志、不补齐缺项。完成一次操作后返回宿主，检查原有数据及新增推理。
- 用不同会话分别覆盖未访谈、访谈后、已有部分后段进度、已有正式结局、缺失前段材料。切换语言、撤销、重新进入，检查进度隔离。
- 验证 END-A 至 END-D 与两条原有验证路径。删掉必需引用、仅留旧版、传入锁定版本，应拦截并可继续。公开文档不列出答案或解锁组合。
- `npm run test -- tests/unit/forensicPrototype.test.ts tests/unit/forensicFlow.test.tsx` 覆盖引擎及界面回归。完整检查使用 `npm run check`、`npm run build:preview`、`npm run build:douyin`。
- 本机复现可在构建后运行 `npm run preview -- --port 5488 --strictPort`，浏览器访问 `http://127.0.0.1:5488/forensics`。若端口占用，请另选空闲端口。正式整合验收需在宿主流程中连续试玩，不能用独立试玩或构建成功替代。
