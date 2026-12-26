# Task 22-W — 独立网站 `game.thewyj.uk` V1.0 Public Beta 正式上线记录

> [!NOTE]
> 项目所有者已于 2026-12-26 正式授权合并 PR、创建独立生产 D1、配置游戏专用 Secrets 及部署 `https://game.thewyj.uk`。
> 本版已上线为 **V1.0 Public Beta**，项目随即转入**维护阶段**（仅处理缺陷、安全漏洞与真实玩家反馈，不擅自新增功能或第二案）。

---

## 1. 正式发布基线与上线信息

- **发布版本**：`V1.0 Public Beta`
- **上线日期**：`2026-12-26`（UTC `2026-12-26T07:35Z` 生效；详见下述 Deployment ID）
- **正式访问地址**：`https://game.thewyj.uk`
- **独立盲测预览**：`https://d04-blind-test.game-thewyj-uk.pages.dev`（`9d68a0c6-8f53-44d6-ad9d-3ff1caa3e102`）
- **真人盲测状态**：`0 / 5`（按所有者决定调整为上线后持续开展，未虚报完成）

### 仓库与提交 SHA

| 仓库 | 已合并 PR / 分支 | 基线 / 合并 SHA | 说明 |
| --- | --- | --- | --- |
| `WYJ0904/thewyj.uk` | PR #311 | `c7f631b0` → `50fff034` | 新增 `/api/internal/game-identity/v1` 独立签名背靠背认证（默认关闭） |
| `WYJ0904/thewyj.uk` | PR #312 | `800e0845` → `130a240d` | 支持单 JSON Secret `AERIS_GAME_SSO_CONFIG`（规避 Cloudflare 128 text-binding 硬上限：`125 + 1 = 126 <= 128`） |
| `WYJ0904/game1` | PR #26 | `75ab46e` → `eb244d6` | 完整独立网站功能（Task 16 / 18-B / 19-B / 20-B / 21-B / 22-W） |
| `WYJ0904/game1` | `release/v1.0-public-beta` | `e1678c6` + `1587e5a` + 本次 `wrangler.toml` `fetch_redirect_error` 修复 | 绑定独立 D1 `case-fracture-prod`、启用生产环境开关、`globalThis.fetch` 绑定、JSON `503` 错误响应与 `fetch_redirect_error` 兼容标志 |

### 生产部署与回滚 ID

| 项目 | 当前生产 Deployment ID | URL | 回滚目标 ID |
| --- | --- | --- | --- |
| `game-thewyj-uk` | `b9ec575a-80f6-4c5c-a9d8-520133d02e89` | `https://b9ec575a.game-thewyj-uk.pages.dev` | `90e77085-9707-403f-8249-a2f17d7cccf9`（上线前生产部署） |
| `thewyj-uk` | `78aa1ff1-3409-4abf-a138-91b2c5b497ff` | `https://78aa1ff1.thewyj-uk.pages.dev` | `faa25342-9b22-48fa-80b3-c8c94d0838f6`（PR #311 后、未开开关）/ `4399cecf-f3be-4c30-9e37-64a74c21d2c9`（PR #311 前） |

---

## 2. 独立生产数据库与 Secrets 配置（不含任何敏感值）

- **D1 数据库名称**：`case-fracture-prod`
- **D1 Database ID**：`91ab51e7-d3e2-4de0-9efa-da17356bf14b`（区域 `APAC` / `HKG`，免费套餐，与 Aeris / DS 库完全隔离）
- **已应用迁移**：
  - `migrations/0001_game_saves_and_telemetry.sql`
  - `migrations/0002_telemetry_integrity_and_retention.sql`
- **数据表**：`game_saves`、`game_sessions`、`rate_limits`、`telemetry_dedupe`、`telemetry_events`
- **QA 流量清理**：线上验收产生的测试行（`26` 条 `telemetry_events`、`22` 条 `telemetry_dedupe`、`2` 条 `game_saves`、`5` 条 `game_sessions`，时间窗 `2026-12-26T07:37Z–07:40Z`）已从 `case-fracture-prod` 清除，正式报表自零起步；**未修改** Aeris 生产数据库表结构或业务数据。
- **Secrets 清单（均已通过 Cloudflare Pages 加密 Secret 配置，不写入仓库或报告）**：
  - `thewyj-uk`（production）：`AERIS_GAME_SSO_CONFIG`（单 JSON 对象，含独立 `clientId = game-production-v1`，**未复用** DS 凭证）
  - `game-thewyj-uk`（production）：`GAME_ENV`、`AERIS_GAME_SSO_ENABLED`、`AERIS_GAME_SSO_ISSUER`、`GAME_APP_ORIGIN`、`AERIS_GAME_SSO_CLIENT_ID`、`AERIS_GAME_SSO_CLIENT_SECRET`、`RATE_LIMIT_SALT`、`TELEMETRY_REPORT_TOKEN`

> [!IMPORTANT]
> **Cloudflare `workerd` 兼容性发现与修复**：
> 首次联调时 `aeris-client.mjs` 的 `redirect: 'error'` 在未开启 `fetch_redirect_error` 时抛出 `TypeError`。已在 `wrangler.toml` 显式增加 `compatibility_flags = ["fetch_redirect_error"]`，既保留 `redirect: 'error'` 安全不变量（单测 `tests/unit/task16AuthCloudSave.test.ts` 显式校验），又使 `game.thewyj.uk` → `thewyj.uk` 生产背靠背握手直接连通。

---

## 3. 生产环境最终验收结果（2026-12-26）

### 线上真实探测与 API 安全验收

| 检查项 | 结果 |
| --- | --- |
| `https://thewyj.uk/`、`https://thewyj.uk/api/status`、`https://ds.thewyj.uk/` | 全部 `200 OK`（Aeris / DS 既有业务正常） |
| `https://game.thewyj.uk/`、`/play` 及 CSP（含 `media-src 'self'`） | 全部 `200 OK`，响应头完整 |
| 未签名调用 `https://thewyj.uk/api/internal/game-identity/v1` | `401 {"error":"invalid_client"}` |
| 未登录 `GET /api/saves/case-001-final-command` | `401` |
| 跨站 `POST /api/auth/sign-in`（`Origin: https://evil.example`） | `403` |
| 未鉴权 `GET /api/telemetry/report` | `403` |
| 客户端伪造 `auth_success` / `save_result: ok` | 均返回 `403` |
| 真实 Aeris 注册（A / B）与 Cookie 安全属性 | `201`，`HttpOnly` + `Secure` |
| 伪造 `accountId` 保存、版本化 `r1→r2`、`409` 冲突拦截 | `400`、`revision: 1→2`、`409` |
| 双账号隔离（B 读取 A 进度） | B 仅见 `snapshot: null` |
| 退出撤销 Grant（旧 Cookie 读取存档） | `200` 退出后旧 Cookie `401` |
| 重新登录跨设备恢复 | `200`，恢复 `revision: 2` / `stage: "S2"` |
| 客户端合法 `game_open`（`isTest: true`） | `202` |
| 服务端真实 `event_source = 'server'` 写入校验（D1 实查） | `2` 次新注册、`3` 次登录、`2` 个云存档账户，无任何客户端伪造 `ok` 记录 |

### 线上真实 Chromium 浏览器验收

- **桌面端（`1440×900`）游客免登录**：首页无横向溢出、`localStorage.length === 0`、可进入 `/play` 并正常开始游戏。
- **移动端（`390×844`）游客免登录**：首页与 `/play` 均无横向溢出、`localStorage.length === 0`。
- **真实 UI 登录与自动云存档**：设备 1 通过 `AuthModal` 登录新账户后实际游玩至 `T01` 触发自动云端保存（`game_saves` 写入 `revision: 1` 及 `E01..E04` 证据 ID；脚本在 `r1` 徽章出现后立即退出，因此未等待 `T01` 防抖后的 `r2` 落盘，随后设备 2 在 `1.5s` 内点击触发了真实的 `save-conflict-dialog` 冲突保护对话框）。完整双上下文 UI `T01` 恢复已在此前真实双 SQLite E2E 中 `100% PASS`（`fh-t01-done-card` 跨设备恢复、`bobSawT01: 0`）。
- **MFA 与强制改密限制**：由 Aeris `qa/game-identity/provider.test.mjs`（真实 SQLite）验证返回 `403 additional_verification_required`，未改动生产真实用户 MFA。
- **四结局与两条真结局路线**：由本地与 CI 完整 Vitest + 浏览器回归验证通过（未重做玩法，复用已验收基线）。

---

## 4. 回滚步骤

1. **静态与 BFF 版本回滚**：在 Cloudflare Pages 控制台将 `game-thewyj-uk` 一键回滚至 `90e77085-9707-403f-8249-a2f17d7cccf9`。
2. **账户/云存档降级**：将 `game-thewyj-uk` 或 `thewyj-uk` 的 `AERIS_GAME_SSO_ENABLED`（或 `AERIS_GAME_SSO_CONFIG.enabled`）设为 `false`，网站自动保持 100% 游客免登录完整游玩，不删除任何云端存档。
3. **Aeris 完整回滚**：将 `thewyj-uk` 回滚至 `faa25342-9b22-48fa-80b3-c8c94d0838f6`（关闭背靠背开关）或 `4399cecf-f3be-4c30-9e37-64a74c21d2c9`（PR #311 前版本）。
4. **统计降级**：设置 `VITE_ENABLE_TELEMETRY=false` 并重新构建前端，不影响核心游玩与登录存档。

---

## 5. 上线 P0 门禁与收官核查

- [x] 新游客免登录可从首页完整游玩全部 6 阶段、11 触发器、4 结局（含两条真结局路线）
- [x] 无独立密码库、账户设置、个人中心、钱包、会员或付费功能
- [x] 游客无永久 `localStorage`；云存档仅限已登录用户，含版本化与冲突处理
- [x] 双账号隔离、伪造字段拒绝、过期/撤销会话、CSRF、`409`/`422`、fail-closed 认证与主体 `sub` 绑定全部通过
- [x] 14 类匿名漏斗事件、服务端防伪造、30 天原始事件留存清理、原子限流与受保护只读报表通过
- [x] 原创程序合成悬疑环境音与交互音效、静音/音量调节、无配音
- [x] 中英文切换、桌面/平板/手机适配、键盘焦点与无障碍已验证
- [x] 公开首页与分享卡无剧透检查通过
- [x] Aeris、DS 现有登录/首页/状态接口健康（`200 OK`）
- [x] `game1` 与 `thewyj.uk` 已合并上线，独立 `case-fracture-prod` D1 迁移并清理 QA 流量
- [ ] **持续进行（不阻塞 V1.0 Public Beta）**：≥ 5 名陌生玩家独立盲测（当前 `0 / 5`，按 [`task20b-blind-test-plan.md`](./task20b-blind-test-plan.md) 执行）
