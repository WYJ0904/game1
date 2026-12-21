import type { ContentPackManifest } from './schema';

/**
 * TASK 01 SYNTHETIC DEMO FIXTURE ONLY.
 *
 * This file contains NO formal plot, NO real characters, NO spoilers, and NO Task 02 data.
 * It exists solely to verify the workbench UI, version history switching, order-independent
 * pair deduction, and live zh-CN / en-US language switching without resetting state.
 */
export const DEMO_CONTENT_PACK: ContentPackManifest = {
  caseId: 'case-000-architecture-demo',
  contentVersion: '0.1.0-demo',
  isDemoOnly: true,
  records: [
    {
      id: 'DEMO-01',
      code: 'REF-01',
      category: 'log',
      isDemoFixture: true,
      source: {
        'zh-CN': '合成日志样本 · 仅用于架构测试',
        'en-US': 'Synthetic Log Sample · Architecture Test Only',
      },
      title: {
        'zh-CN': '示例记录 A（入口时间戳）',
        'en-US': 'Sample Record A (Entry Timestamp)',
      },
      tags: [
        { 'zh-CN': '占位数据', 'en-US': 'Placeholder' },
        { 'zh-CN': '时间戳', 'en-US': 'Timestamp' },
      ],
      versions: [
        {
          versionId: 'v1',
          versionLabel: { 'zh-CN': 'v1 · 初始录入', 'en-US': 'v1 · Initial Entry' },
          recordedAt: '09:00',
          summary: {
            'zh-CN': '示例记录 A 的初始版本：用于验证阅读器字段与固定功能。',
            'en-US':
              'Initial version of Sample Record A: used to verify reader fields and pinning.',
          },
          body: {
            'zh-CN':
              '这是一条完全虚构的非剧情占位数据。系统记录某测试工位在 09:00 生成了校验令牌 #T-100，用于验证前端数据驱动渲染与证据条目固定流程。',
            'en-US':
              'This is a strictly synthetic non-story placeholder record. A test station emitted verification token #T-100 at 09:00 to validate data-driven rendering and item pinning.',
          },
          keyFields: [
            {
              label: { 'zh-CN': '事件标识', 'en-US': 'Event ID' },
              value: { 'zh-CN': '#T-100', 'en-US': '#T-100' },
            },
            {
              label: { 'zh-CN': '记录状态', 'en-US': 'Status' },
              value: { 'zh-CN': '已录入（测试）', 'en-US': 'Logged (Test)' },
            },
          ],
        },
        {
          versionId: 'v2',
          versionLabel: { 'zh-CN': 'v2 · 修订补充', 'en-US': 'v2 · Revision Note' },
          recordedAt: '09:05',
          summary: {
            'zh-CN': '保留 v1 原始内容，追加修订记录，验证非破坏性版本历史。',
            'en-US':
              'Preserves original v1 entry and appends a revision to verify non-destructive version history.',
          },
          body: {
            'zh-CN':
              '版本化测试：切换至 v2 后不会覆盖 v1 原始记录。时钟校对字段标记为 UTC+0 合成基准，仅用于证明界面能够区分原始与补充条目。',
            'en-US':
              'Versioning check: switching to v2 does not overwrite the original v1 entry. The clock-sync field uses a synthetic UTC+0 reference solely to demonstrate version distinction.',
          },
          keyFields: [
            {
              label: { 'zh-CN': '事件标识', 'en-US': 'Event ID' },
              value: { 'zh-CN': '#T-100', 'en-US': '#T-100' },
            },
            {
              label: { 'zh-CN': '时钟基准', 'en-US': 'Clock Ref' },
              value: { 'zh-CN': '合成 UTC+0', 'en-US': 'Synthetic UTC+0' },
            },
          ],
        },
      ],
    },
    {
      id: 'DEMO-02',
      code: 'REF-02',
      category: 'statement',
      isDemoFixture: true,
      source: {
        'zh-CN': '合成备注样本 · 仅用于架构测试',
        'en-US': 'Synthetic Note Sample · Architecture Test Only',
      },
      title: {
        'zh-CN': '示例记录 B（校验回执）',
        'en-US': 'Sample Record B (Check Receipt)',
      },
      tags: [
        { 'zh-CN': '占位数据', 'en-US': 'Placeholder' },
        { 'zh-CN': '回执', 'en-US': 'Receipt' },
      ],
      versions: [
        {
          versionId: 'v1',
          versionLabel: { 'zh-CN': 'v1 · 初始录入', 'en-US': 'v1 · Initial Entry' },
          recordedAt: '09:02',
          summary: {
            'zh-CN': '与示例记录 A 共享合成标识 #T-100，用于验证双条无序比对引擎。',
            'en-US':
              'Shares synthetic ID #T-100 with Sample Record A to test order-independent pair matching.',
          },
          body: {
            'zh-CN':
              '将 REF-01 与 REF-02 任意顺序固定到证据栏并提交比对，即可触发推理引擎的模拟匹配分支。本操作完全在浏览器本地完成，不依赖登录或云端服务。',
            'en-US':
              'Pin REF-01 and REF-02 in either order and submit a pair check to trigger the deduction engine mock match. This runs entirely in the browser without login or cloud services.',
          },
          keyFields: [
            {
              label: { 'zh-CN': '关联标识', 'en-US': 'Linked ID' },
              value: { 'zh-CN': '#T-100', 'en-US': '#T-100' },
            },
            {
              label: { 'zh-CN': '比对结论', 'en-US': 'Check Result' },
              value: { 'zh-CN': '待交叉核验', 'en-US': 'Pending Cross-Check' },
            },
          ],
        },
      ],
    },
    {
      id: 'DEMO-03',
      code: 'REF-03',
      category: 'reference',
      isDemoFixture: true,
      source: {
        'zh-CN': '合成参考卡 · 仅用于架构测试',
        'en-US': 'Synthetic Reference Card · Architecture Test Only',
      },
      title: {
        'zh-CN': '示例记录 C（无关对照项）',
        'en-US': 'Sample Record C (Unrelated Control)',
      },
      tags: [
        { 'zh-CN': '占位数据', 'en-US': 'Placeholder' },
        { 'zh-CN': '对照组', 'en-US': 'Control' },
      ],
      versions: [
        {
          versionId: 'v1',
          versionLabel: { 'zh-CN': 'v1 · 初始录入', 'en-US': 'v1 · Initial Entry' },
          recordedAt: '09:15',
          summary: {
            'zh-CN': '用于验证“证据不足”非惩罚性反馈分支的无关对照条目。',
            'en-US':
              'Unrelated control record used to verify non-punitive insufficient-evidence feedback.',
          },
          body: {
            'zh-CN':
              '此条目使用不同的合成编号 #Z-999。将其与其他条目组合提交时，推理引擎将返回“材料不足”的温和提示，不会扣除任何进度或锁定操作。',
            'en-US':
              'This record uses a different synthetic ID (#Z-999). Pairing it with another item returns a gentle insufficient-evidence message without penalizing progress.',
          },
          keyFields: [
            {
              label: { 'zh-CN': '事件标识', 'en-US': 'Event ID' },
              value: { 'zh-CN': '#Z-999', 'en-US': '#Z-999' },
            },
            {
              label: { 'zh-CN': '用途', 'en-US': 'Purpose' },
              value: { 'zh-CN': '负例测试', 'en-US': 'Negative Case' },
            },
          ],
        },
      ],
    },
  ],
  rules: [
    {
      id: 'DEMO-T01',
      pair: ['DEMO-01', 'DEMO-02'],
      isDemoFixture: true,
      hypothesisLabel: {
        'zh-CN': '两条合成记录共享同一测试标识 #T-100（架构演示）',
        'en-US': 'Both synthetic records share test ID #T-100 (architecture demo)',
      },
      successFeedback: {
        'zh-CN':
          '模拟指证通过：无序双条目匹配成功，状态机已幂等记录结果。正式剧情规则将在 Task 02 / Task 05 接入。',
        'en-US':
          'Mock check passed: order-independent pair matched and recorded idempotently. Formal case rules arrive in Task 02 / Task 05.',
      },
    },
  ],
};
