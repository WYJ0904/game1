# Task 16 — Aeris 统一账户最小集成方案（只读审计与跨仓 PR 草案）

> [!IMPORTANT]
> 本次开发严格遵守边界约束：**未修改 `WYJ0904/thewyj.uk` 或 `ds.thewyj.uk` 任何代码、数据库、配置或生产环境**。本文基于对本地 `thewyj.uk` 仓库的**只读源码审计**，提出最小可审阅的跨仓集成方案；正式启用前须经项目所有者审核并另行提交独立 PR。

---

## 1. Aeris 现有认证架构只读审计结论

经只读审查 `thewyj.uk` 仓库核心文件：

- `functions/_lib/task12-auth.mjs`：通过 `resolveTask12Account` 解析服务端已验证会话（`WYJ_DB` D1）。Web Cookie 使用严格同源防护（`cookieOnlyWebSession` 校验 `Sec-Fetch-Site === 'same-origin'` 及 `Origin` 匹配）。
- `functions/_lib/task20-model.mjs`：Web 会话 Cookie 为 `__Host-wyj_web_download`（`HttpOnly; SameSite=Strict; Secure; Path=/`，7 天有效期），禁止跨子域直接共享。
- `functions/_lib/task12-api.mjs`：提供 `POST /api/login`、`POST /api/register`、`GET /api/me`、`POST /api/logout`，且注册要求显式同意条款与隐私政策（Task 27 `validateConsent`）。
- `functions/_lib/ds-native-api.mjs` & `ds-native-crypto.mjs`：**已有成熟的跨子域服务端反向通道（Backchannel）先例**——`POST /api/internal/ds-identity/v1`，采用 HMAC-SHA256 签名（`Client` / `Time` / `Nonce` / `Proof`）、防重放 nonce 与 AES-GCM 封装 Grant，**未放宽 `SameSite=Strict` 同源 Cookie 策略**。

**关键结论**：`thewyj.uk` 当前**没有**为 `game.thewyj.uk` 注册反向通道客户端，因此无法在不改动 Aeris 的情况下直接完成真实跨站登录；而 `game1` 严禁自建独立密码库。

---

## 2. 最小跨仓变更方案（仅需在 `thewyj.uk` 独立 PR 中实施）

完全复用 `ds-native-api.mjs` 的安全模式，**零新增密码库、零修改 DS、零修改会员/钱包/支付/财务、零放宽现有 Cookie 策略**：

1. 新增轻量路由 `POST /api/internal/game-identity/v1`（仅限已签名的 `game-thewyj-uk` 服务端 BFF 调用）：
   - 校验请求头 `X-Game-Client`、`X-Game-Time`（±30s）、`X-Game-Nonce`（防重放）、`X-Game-Proof`（HMAC-SHA256，签名原文为 `game-native-v1\n<issuer>\n<origin>\n<clientId>\n<timestamp>\n<nonce>\n<body>`）。
   - 仅开放 4 个最小操作（全部转发至既有 `task12-api`）：
     - `login`（返回 opaque `accountId`、`displayHint`、`grant`）
     - `register`（要求 `terms_accepted: true`，返回 `accountId`、`displayHint`、`grant`；仅此处允许标记 `new_registration`）
     - `introspect`（校验 `grant` 是否仍有效）
     - `revoke`（退出登录时撤销 `grant`）
   - 响应头固定 `Cache-Control: no-store`、`Referrer-Policy: no-referrer`、`X-Content-Type-Options: nosniff`。
2. 在 Aeris Cloudflare Secrets 中按环境配置（不写入仓库）：
   - `AERIS_GAME_SSO_ENABLED=true`
   - `AERIS_GAME_SSO_CLIENT_ID`
   - `AERIS_GAME_SSO_CLIENT_SECRET`（≥32 字节随机密钥）
3. 在 `game-thewyj-uk` Cloudflare Pages 中配置对应 Secrets + 独立 D1 数据库（执行 `migrations/0001_game_saves_and_telemetry.sql`）：
   - `AERIS_GAME_SSO_ENABLED=true`
   - `AERIS_GAME_SSO_ISSUER=https://thewyj.uk`
   - `GAME_APP_ORIGIN=https://game.thewyj.uk`
   - `AERIS_GAME_SSO_CLIENT_ID` / `AERIS_GAME_SSO_CLIENT_SECRET`
   - `TELEMETRY_REPORT_TOKEN`（独立只读报表令牌）

**成本评估**：全部运行于既有 Cloudflare Pages Functions + D1 免费额度边界内；无需新增付费订阅或第三方认证服务。如需独立 D1 实例超出免费额度，须另行授权。

---

## 3. `game1` 已完成的实施与安全验证

- `migrations/0001_game_saves_and_telemetry.sql`：最小化隔离 schema（`game_sessions` 仅存 token SHA-256 哈希；`game_saves` 按 `(account_id, case_id)` 隔离且不含证词全文/密码/PII；`telemetry_events` 完全独立）。
- `functions/_lib/aeris-client.mjs`、`http.mjs`、`crypto.mjs`、`validation.mjs`、`handlers.mjs`、`functions/api/[[path]].js`：完整 BFF 代理、同源 CSRF 校验、`HttpOnly; Secure; SameSite=Lax` Cookie、乐观锁并发冲突（`409`）、版本兼容保护（`422`）、未配置 fail-closed（`503`）。
- 前端 `src/modules/auth/*`、`src/modules/save/*`、`src/components/auth/AuthModal.tsx`：默认游客零阻塞、登录中保留进度、无云存档自动上传、有差异弹出手动冲突选择（禁止静默覆盖）、退出立即清理内存态、网络失败优雅降级。
- 自动化测试 `tests/unit/task16AuthCloudSave.test.ts` 已验证：双账号隔离、伪造 `user_id`/`accountId` 拒绝、过期/撤销会话、退出撤销、并发冲突 `409`、不兼容版本 `422`、CSRF `403`、未配置 fail-closed、快照最小化与往返还原。

---

## 4. 回滚方案

1. 在 `game-thewyj-uk` 将 `VITE_ENABLE_AERIS_AUTH=false`、`VITE_ENABLE_CLOUD_SAVE=false` 或关闭 `AERIS_GAME_SSO_ENABLED=false`：网站立即退回纯游客可完整游玩模式，不影响任何已有 D1 存档数据。
2. 在 `thewyj.uk` 关闭 `AERIS_GAME_SSO_ENABLED=false`：反向通道立即返回 `404`，零影响 Aeris 现有登录与 DS。
3. **绝对禁止**在未备份情况下删除 `game_saves` 表。
