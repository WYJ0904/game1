# Task 22-W — 独立网站 `game.thewyj.uk` 上线准备与 P0 门禁核查

> [!CAUTION]
> **未经项目所有者最终授权，本次任务未执行正式部署（`wrangler pages deploy`）、未修改 DNS/其他域名、未修改 Aeris/DS 生产环境、未合并 PR 至 `main`。**

---

## 1. 目标部署基线

- **仓库**：`WYJ0904/game1`
- **基线源码**：PR #25（`387b82c79f27de29f0ae7a12f52d45a96e623252`）
- **独立开发分支**：`antigravity/d04-web-remaining-tasks`
- **Cloudflare Pages 项目**：`game-thewyj-uk`
- **自定义域名目标**：`https://game.thewyj.uk`
- **构建输出目录**：`dist`（静态资源） + `functions/`（Pages Functions BFF，默认按环境开关启用）
- **SPA 回退**：`public/_redirects`（`/* /index.html 200`）
- **安全响应头**：`public/_headers`（已补充 `media-src 'self'` 及 `/api/*` 强制 `Cache-Control: no-store`、`Referrer-Policy: no-referrer`）
- **线上只读探测（2026-12-26）**：
  - `https://game.thewyj.uk`：`HTTP/1.1 200 OK`（HTTPS 与 Cloudflare 代理已连通，当前仍为旧版占位响应）
  - `https://game-thewyj-uk.pages.dev`：`HTTP/1.1 200 OK`（`content-security-policy: default-src 'none'...`，确认尚未部署新版候选构建）

---

## 2. 上线前环境变量与 Secrets 清单

前端公开配置（`.env.production` — **仅非敏感开关**；默认全部关闭直到所有者授权启用）：

| 变量名 | 默认候选值 | 启用条件 |
| --- | --- | --- |
| `VITE_APP_ENV` | `production` | 正式生产 |
| `VITE_APP_ORIGIN` | `https://game.thewyj.uk` | 正式生产 |
| `VITE_DEFAULT_LOCALE` | `zh-CN` | 正式生产 |
| `VITE_ENABLE_AERIS_AUTH` | `false`（待跨仓 PR 上线后改 `true`） | Task 16 Aeris PR 合并并配置 Secrets |
| `VITE_ENABLE_CLOUD_SAVE` | `false`（待 D1 绑定后改 `true`） | 同上 |
| `VITE_ENABLE_TELEMETRY` | `false`（待 D1 绑定后改 `true`） | 执行 `0001_game_saves_and_telemetry.sql` 后 |
| `VITE_AERIS_AUTH_BASE_URL` | `same-origin`（启用时） | 同源 `/api/auth/*` |
| `VITE_SAVE_API_BASE_URL` | `same-origin`（启用时） | 同源 `/api/saves/*` |
| `VITE_TELEMETRY_ENDPOINT` | `/api/telemetry/events`（启用时） | 同源 `/api/telemetry/events` |

Cloudflare Pages 服务端 Secrets & 绑定（**严禁提交 Git**）：
- D1 绑定：`DB`（依次执行 `migrations/0001_game_saves_and_telemetry.sql` 与 `migrations/0002_telemetry_integrity_and_retention.sql`）
- `GAME_ENV`（生产固定为 `production`，非本地强制 `https://` 且禁重定向 `redirect: 'error'`）
- `AERIS_GAME_SSO_ENABLED`、`AERIS_GAME_SSO_ISSUER`、`GAME_APP_ORIGIN`、`AERIS_GAME_SSO_CLIENT_ID`、`AERIS_GAME_SSO_CLIENT_SECRET`
- `RATE_LIMIT_SALT`（可选独立随机密钥，用于限流与服务端去重 HMAC；未设时复用 SSO Secret）
- `TELEMETRY_REPORT_TOKEN`（用于受保护 `GET /api/telemetry/report` 及 `scripts/telemetry-report.mjs`）

---

## 3. 安全整改与数据留存策略（复核后增强）

- **严格 fail-closed 认证**：`AERIS_GAME_SSO_ENABLED` 关闭、缺失 `aeris_grant`、`introspect` 主体 `sub` 不匹配或 `exp` 过期时一律禁止访问云存档；暂时性上游故障（`5xx` / 超时 / `429`）返回 `503`（`retryable: true`）且**不撤销有效会话、不删除云端存档**。
- **服务端真实统计**：客户端伪造 `auth_success` 或 `save_result: ok` 一律返回 `403`；新增注册、登录与云存档成功指标仅由服务端真实操作后以 `event_source = 'server'` 写入并单向 HMAC 去重（不在 `telemetry_events` 存储 `account_id`）。
- **限流与保留期**：D1 `rate_limits` 表采用加盐 HMAC 桶（不存明文 IP）：登录 20/60s、注册 10/300s、统计 60/60s；原始事件建议保留 30 天，去重键 30 天后机会式自动清理。

---

## 4. 数据迁移步骤（仅在授权后执行）

1. 在 Cloudflare 控制台或 `wrangler` 创建/确认独立 D1 数据库（与 Aeris 财务/用户库严格隔离）。
2. 先在预览环境执行：
   ```bash
   wrangler d1 migrations apply <PREVIEW_DB> --remote
   ```
3. 验证预览环境登录、MFA 拦截、云存档读写、409 冲突、暂时性中断恢复、匿名统计防伪造及受保护报表读取。
4. 生产环境备份（如已有数据）后执行迁移，绝不修改 Aeris/DS 数据库。

---

## 4. 回滚步骤

- **静态版本回滚**：Cloudflare Pages 控制台一键回滚至上一已验证 Deployment SHA。
- **账户/云存档降级**：关闭 `AERIS_GAME_SSO_ENABLED=false` 或 `VITE_ENABLE_AERIS_AUTH=false`，网站立即保持 100% 游客可完整通关，不删除任何云端存档。
- **统计降级**：关闭 `VITE_ENABLE_TELEMETRY=false`，零影响核心游玩与登录存档。
- **Aeris 跨仓回滚**：独立在 `thewyj.uk` 关闭 `AERIS_GAME_SSO_ENABLED=false`。

---

## 5. 上线 P0 门禁清单

- [x] 新游客免登录可从首页完整游玩全部 6 阶段、11 触发器、4 结局（含两条真结局路线）
- [x] 无独立密码库、账户设置、个人中心、钱包、会员或付费功能
- [x] 游客无永久 `localStorage` 存档；云存档仅限已登录用户，含版本化与冲突手动选择
- [x] 双账号隔离、伪造 `user_id` 拒绝、过期/撤销会话、CSRF 校验、409/422 处理、fail-closed 认证、主体 `sub` 绑定、暂时性故障不误删存档均通过自动化与真实双 SQLite 联调测试
- [x] 全部 14 类匿名漏斗事件契约、PII 拒绝、客户端伪造 `auth_success`/`save_result: ok` 返回 `403`、服务端真实 `event_source='server'` 统计、HMAC 限流与保留期策略、受保护只读报表均通过验证
- [x] 原创程序合成悬疑环境音与交互音效、静音/音量调节、无配音、不修改已验收视觉素材
- [x] 中英文切换、桌面（1440px）/ 平板（768px）/ 手机（360px）、键盘焦点与无障碍已验证
- [x] 公开首页与分享卡无剧透检查通过
- [x] `npm run format:check` / `lint` / `typecheck` / `validate:content` / `verify:media` / `test` / `build:preview` / `build` / Douyin 双版构建全绿
- [ ] **待完成（需所有者授权/外部配合）**：Aeris 跨仓 `game-identity/v1` PR 合并与联调实测
- [ ] **待完成（需真人招募）**：≥ 5 名陌生玩家独立盲测（当前 `0 / 5`）
- [ ] **待完成（需最终授权）**：`game.thewyj.uk` Cloudflare 域名/HTTPS 正式上线部署及线上核验
