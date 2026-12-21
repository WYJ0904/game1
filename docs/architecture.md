# 工程目录与架构说明（Task 01）

本工程采用轻量级、数据驱动的 **Vite + TypeScript + React 19** 静态前端架构，核心推理引擎与外部服务完全解耦，可在无登录、无网络后端条件下运行。

## 目录结构

```text
.github/
  workflows/ci.yml              # GitHub Actions CI（format/lint/typecheck/test/build）
docs/
  architecture.md               # 本文档
  deployment.md                 # 环境与 Cloudflare Pages 部署说明
public/
  _headers                      # Cloudflare Pages 安全响应头与缓存策略
  _redirects                    # SPA 路由回退（/* /index.html 200）
  favicon.svg                   # 几何占位徽标（无剧透）
src/
  app/
    App.tsx                     # I18nProvider + ErrorBoundary + RouterProvider
    ErrorBoundary.tsx           # 视图级错误边界
    WorkbenchShell.tsx          # 顶部导航、主内容区（skip-link）与页脚
    routes.tsx                  # 路由表（/、/workbench、* 404）
  components/
    FooterNotice.tsx            # 页脚状态提示
    HeaderBar.tsx               # 响应式顶栏与实时语言切换
    StatusBadge.tsx             # 克制的等宽状态徽标
  config/
    env.ts                      # 强类型环境解析（dev / preview / production）
  content/                      # [预留边界 · Task 02]
    schema.ts                   # 稳定 ID 类型契约（S1-S6 / E01-E10 / T01-T11 / END-A-D）
    mockFixture.ts              # 仅用于 Task 01 的合成占位数据（isDemoOnly: true）
    index.ts
  modules/
    i18n/                       # [预留边界] 中英双语（zh-CN / en-US）字典与上下文
    evidence/                   # [预留边界] 证据仓库、已读/版本/固定状态操作
    deduction/                  # [预留边界] 纯前端无序双条目推理评估器（幂等）
    auth/                       # [预留边界 · Task 16] Aeris 统一账户适配器（空实现）
    save/                       # [预留边界 · Task 16] 内存游客快照 + 云存档接口（空实现）
    telemetry/                  # [预留边界 · Task 21] 14 类匿名漏斗事件契约（空实现）
  pages/
    HomePage.tsx                # 无剧透占位首页
    WorkbenchPage.tsx           # 最小可操作工作台原型（桌面三栏 / 移动三页签）
    NotFoundPage.tsx            # 404 页面
  styles/
    tokens.css                  # DESIGN.md 约束下的直角深色设计令牌与 reduced-motion 支持
    global.css                  # 响应式样式（覆盖 360px 至桌面宽屏）
  test/setup.ts                 # Vitest + jest-dom 初始化
  main.tsx
  vite-env.d.ts
tests/
  unit/
    config.test.ts              # 环境解析与安全默认开关测试
    i18n.test.ts                # 中英键完整度与占位数据双语检查
    deduction.test.ts           # 无序匹配、幂等性与负例测试
    boundaries.test.ts          # Auth / Redirect / Save / 14 项 Telemetry 边界测试
    workbench.test.tsx          # 路由、版本切换、固定、推理、不丢状态切换语言测试
```

## 关键架构约定

1. **逻辑 ID 与展示文本分离**：`src/content/schema.ts` 定义稳定的字符串 ID 类型；所有界面文案通过 `src/modules/i18n` 索引。
2. **语言切换不重置进度**：`I18nProvider` 位于路由与页面状态外层，在 `/workbench` 内切换 `zh-CN` / `en-US` 会完整保留选中记录、版本页签、固定条目与已完成推理结果。
3. **纯客户端核心循环**：`modules/evidence` 与 `modules/deduction` 不依赖 `fetch`、`localStorage` 或任何登录态。
4. **双端无障碍适配**：桌面端呈现三栏工作台；视口 `<= 980px` 切换为“档案列表 / 记录阅读 / 推理比对”三页签模式，兼容 `360px` 宽度，避免横向溢出与缩小桌面布局。
5. **外部服务默认关闭**：`env.ts` 在缺少对应开关或端点 URL 时强制保持 `aerisAuth`、`cloudSave`、`telemetry` 为 `false`。
