import type {
  CaseContentPack,
  CaseEnding,
  CaseProgressState,
  EvidenceCitation,
  EvidenceItemId,
  EvidenceVersionId,
  ReportSubmission,
} from '@/content';
import { versionKey } from '@/content';
import type { LocalizedText } from '@/modules/i18n/types';

export type EndingFeedbackTrackStatus =
  'locked' | 'unread' | 'read_pending_deduction' | 'verified_contradiction';

export interface EndingFeedbackTrackItem {
  readonly id: string;
  readonly status: EndingFeedbackTrackStatus;
  readonly label: LocalizedText;
  readonly message: LocalizedText;
  /** Only unlocked evidence item IDs may ever be referenced here. */
  readonly relatedUnlockedItemIds: readonly EvidenceItemId[];
  /** Exact unlocked (itemId, versionId) citations relevant to this track. */
  readonly relatedUnlockedCitations: readonly EvidenceCitation[];
}

export interface DynamicEndingFeedback {
  readonly summary: LocalizedText;
  readonly narrative: LocalizedText;
  readonly guidance: LocalizedText;
  readonly tracks: readonly EndingFeedbackTrackItem[];
  readonly hasVerifiedContradiction: boolean;
}

function formatCitationLabel(c: EvidenceCitation): string {
  return `${c.itemId} ${c.versionId}`;
}

function joinCitationLabels(citations: readonly EvidenceCitation[]): string {
  return citations.map(formatCitationLabel).join(' / ');
}

function isVersionRead(
  readVersionSet: ReadonlySet<string>,
  itemId: EvidenceItemId,
  versionId: EvidenceVersionId,
): boolean {
  return readVersionSet.has(versionKey(itemId, versionId));
}

function isVersionUnlockedKey(
  unlockedVersionSet: ReadonlySet<string>,
  itemId: EvidenceItemId,
  versionId: EvidenceVersionId,
): boolean {
  return unlockedVersionSet.has(versionKey(itemId, versionId));
}

function uniqueItemIds(
  citations: readonly EvidenceCitation[],
): readonly EvidenceItemId[] {
  return Array.from(new Set(citations.map((c) => c.itemId)));
}

function buildDeviceChainTrack(
  readVersionSet: ReadonlySet<string>,
  resolvedSet: ReadonlySet<string>,
  unlockedVersionSet: ReadonlySet<string>,
  contradictionMessage: LocalizedText,
  afterT09Message: LocalizedText,
): EndingFeedbackTrackItem {
  const verifiedCitations: readonly EvidenceCitation[] = (
    [
      { itemId: 'E05-B', versionId: 'v1' },
      { itemId: 'E09-B', versionId: 'v1' },
      { itemId: 'E10-B', versionId: 'v1' },
    ] as const
  ).filter((c) => isVersionUnlockedKey(unlockedVersionSet, c.itemId, c.versionId));

  if (resolvedSet.has('T10')) {
    return {
      id: 'device-chain',
      status: 'verified_contradiction',
      label: {
        'zh-CN': '设备运行与独立鉴定',
        'en-US': 'Device Runtime & Independent Forensics',
      },
      message: contradictionMessage,
      relatedUnlockedItemIds: uniqueItemIds(verifiedCitations),
      relatedUnlockedCitations: verifiedCitations,
    };
  }

  if (resolvedSet.has('T09')) {
    return {
      id: 'device-chain',
      status: 'read_pending_deduction',
      label: {
        'zh-CN': '设备运行与独立鉴定',
        'en-US': 'Device Runtime & Independent Forensics',
      },
      message: afterT09Message,
      relatedUnlockedItemIds: uniqueItemIds(verifiedCitations),
      relatedUnlockedCitations: verifiedCitations,
    };
  }

  const candidateCitations: readonly EvidenceCitation[] = [
    { itemId: 'E05-B', versionId: 'v1' },
    { itemId: 'E09-B', versionId: 'v1' },
    { itemId: 'E10-A', versionId: 'v1' },
    { itemId: 'E10-B', versionId: 'v1' },
  ];
  const unlockedCandidates = candidateCitations.filter((c) =>
    isVersionUnlockedKey(unlockedVersionSet, c.itemId, c.versionId),
  );
  if (unlockedCandidates.length === 0) {
    return {
      id: 'device-chain',
      status: 'locked',
      label: {
        'zh-CN': '待开放的客观核验链',
        'en-US': 'Locked Objective Verification Chain',
      },
      message: {
        'zh-CN':
          '仍有后续客观记录尚未开放；请继续核查当前已开放档案中的矛盾，以解锁更多卷宗。',
        'en-US':
          'Additional objective records are not yet unlocked. Continue checking contradictions in currently available files to open further records.',
      },
      relatedUnlockedItemIds: [],
      relatedUnlockedCitations: [],
    };
  }

  const unread = unlockedCandidates.filter(
    (c) => !isVersionRead(readVersionSet, c.itemId, c.versionId),
  );
  if (unread.length > 0) {
    const codes = joinCitationLabels(unread);
    return {
      id: 'device-chain',
      status: 'unread',
      label: {
        'zh-CN': '设备与设施核验档案',
        'en-US': 'Facility & Device Audit Records',
      },
      message: {
        'zh-CN': `你尚未查阅已开放的档案版本：${codes}。请先查阅对应记录并核对时间与状态字段。`,
        'en-US': `You have not yet reviewed the unlocked record versions: ${codes}. Inspect their timestamps and status fields before concluding.`,
      },
      relatedUnlockedItemIds: uniqueItemIds(unread),
      relatedUnlockedCitations: unread,
    };
  }

  const codes = joinCitationLabels(unlockedCandidates);
  return {
    id: 'device-chain',
    status: 'read_pending_deduction',
    label: {
      'zh-CN': '设备与设施核验档案',
      'en-US': 'Facility & Device Audit Records',
    },
    message: {
      'zh-CN': `你已查阅 ${codes}，但尚未完成记录之间的交叉核验。建议对比同一时间段及关联事件标识的差异。`,
      'en-US': `You have read ${codes}, but cross-verification is incomplete. Compare timestamps and shared event IDs across these records.`,
    },
    relatedUnlockedItemIds: uniqueItemIds(unlockedCandidates),
    relatedUnlockedCitations: unlockedCandidates,
  };
}

function buildEndATracks(
  readVersionSet: ReadonlySet<string>,
  resolvedSet: ReadonlySet<string>,
  unlockedVersionSet: ReadonlySet<string>,
): readonly EndingFeedbackTrackItem[] {
  const tracks: EndingFeedbackTrackItem[] = [];

  // Track 1: Death timing vs partner arrival (exact version E02-A@v2!)
  if (resolvedSet.has('T11')) {
    const cits: readonly EvidenceCitation[] = (
      [
        { itemId: 'E02-A', versionId: 'v2' },
        { itemId: 'E03-C', versionId: 'v1' },
      ] as const
    ).filter((c) => isVersionUnlockedKey(unlockedVersionSet, c.itemId, c.versionId));
    tracks.push({
      id: 'death-timing',
      status: 'verified_contradiction',
      label: {
        'zh-CN': '死亡时间与伴侣到访互证',
        'en-US': 'Death Timing vs. Partner Arrival',
      },
      message: {
        'zh-CN':
          '你已完成死亡时间与伴侣到访的交叉核验（T11）：已核实死亡区间早于约 21:10 的电梯到访，但报告仍认定伴侣造成死亡，与已核实事实矛盾。',
        'en-US':
          'You already reconciled the death window against the partner’s arrival (T11), confirming death occurred before the ~21:10 visit. Blaming the partner for causing death contradicts verified facts.',
      },
      relatedUnlockedItemIds: uniqueItemIds(cits),
      relatedUnlockedCitations: cits,
    });
  } else if (isVersionUnlockedKey(unlockedVersionSet, 'E02-A', 'v2')) {
    const v2Read = isVersionRead(readVersionSet, 'E02-A', 'v2');
    const cits: readonly EvidenceCitation[] = (
      [
        { itemId: 'E02-A', versionId: 'v2' },
        { itemId: 'E03-C', versionId: 'v1' },
      ] as const
    ).filter((c) => isVersionUnlockedKey(unlockedVersionSet, c.itemId, c.versionId));
    if (!v2Read) {
      tracks.push({
        id: 'death-timing',
        status: 'unread',
        label: {
          'zh-CN': '死亡时间补充鉴定（E02-A v2）',
          'en-US': 'Supplemental Death-Timing Forensics (E02-A v2)',
        },
        message: {
          'zh-CN':
            '死亡时间补充鉴定（E02-A v2）已开放但你尚未查阅该新版本（仅查阅旧版本 v1 不代表已查阅 v2）。请先打开 v2 并与到访日志对照。',
          'en-US':
            'The supplemental death-timing report (E02-A v2) is unlocked, but you have not yet opened v2 (reading v1 does not mark v2 as read). Open v2 and compare it with arrival logs.',
        },
        relatedUnlockedItemIds: ['E02-A'],
        relatedUnlockedCitations: [{ itemId: 'E02-A', versionId: 'v2' }],
      });
    } else {
      tracks.push({
        id: 'death-timing',
        status: 'read_pending_deduction',
        label: {
          'zh-CN': '死亡时间补充鉴定（E02-A v2）',
          'en-US': 'Supplemental Death-Timing Forensics (E02-A v2)',
        },
        message: {
          'zh-CN':
            '你已查阅 E02-A v2，但尚未完成死亡时间区间与伴侣到访记录（E03-C v1 / E04-B）的交叉核验。',
          'en-US':
            'You have read E02-A v2, yet cross-verification between the death-timing window and partner arrival records (E03-C v1 / E04-B) is still pending.',
        },
        relatedUnlockedItemIds: uniqueItemIds(cits),
        relatedUnlockedCitations: cits,
      });
    }
  } else if (isVersionUnlockedKey(unlockedVersionSet, 'E02-A', 'v1')) {
    const v1Read = isVersionRead(readVersionSet, 'E02-A', 'v1');
    tracks.push({
      id: 'death-timing',
      status: v1Read ? 'read_pending_deduction' : 'unread',
      label: {
        'zh-CN': '初步死亡时间评估（E02-A v1）',
        'en-US': 'Preliminary Death-Timing Review (E02-A v1)',
      },
      message: v1Read
        ? {
            'zh-CN':
              '你已查阅初步记录 E02-A v1，但其时间范围尚待补充复核。请结合其他已开放异常记录继续核查，不要将隐瞒到访直接视作死因。',
            'en-US':
              'You have read preliminary record E02-A v1, whose timing window remains subject to supplemental review. Keep investigating open anomalies instead of equating concealment with causation.',
          }
        : {
            'zh-CN':
              '你尚未查阅初步尸检及死亡时间记录（E02-A v1）。请先核对目前对死亡时间的证据边界。',
            'en-US':
              'You have not yet reviewed the preliminary autopsy and timing record (E02-A v1). Check its stated timing boundaries first.',
          },
      relatedUnlockedItemIds: ['E02-A'],
      relatedUnlockedCitations: [{ itemId: 'E02-A', versionId: 'v1' }],
    });
  }

  // Track 2: Physiological & lab anomaly chain
  if (resolvedSet.has('T04')) {
    const cits: readonly EvidenceCitation[] = (
      [
        { itemId: 'E02-B', versionId: 'v2' },
        { itemId: 'E06-B', versionId: 'v1' },
      ] as const
    ).filter((c) => isVersionUnlockedKey(unlockedVersionSet, c.itemId, c.versionId));
    tracks.push({
      id: 'anomaly-chain',
      status: 'verified_contradiction',
      label: {
        'zh-CN': '异常生理与研究核验',
        'en-US': 'Physiological & Research Review',
      },
      message: {
        'zh-CN':
          '你已完成相关异常征象与研究档案的交叉核验（T04）。单凭该发现与伴侣隐瞒到访，仍不足以支持“伴侣故意杀人”的结论。',
        'en-US':
          'You already verified the anomaly and research link (T04). Those findings together with a concealed visit still do not establish homicide by the partner.',
      },
      relatedUnlockedItemIds: uniqueItemIds(cits),
      relatedUnlockedCitations: cits,
    });
  } else if (resolvedSet.has('T03')) {
    const unlockedResearch: readonly EvidenceCitation[] = (
      [
        { itemId: 'E06-A', versionId: 'v1' },
        { itemId: 'E06-B', versionId: 'v1' },
      ] as const
    ).filter((c) => isVersionUnlockedKey(unlockedVersionSet, c.itemId, c.versionId));
    const unreadResearch = unlockedResearch.filter(
      (c) => !isVersionRead(readVersionSet, c.itemId, c.versionId),
    );
    if (unreadResearch.length > 0) {
      tracks.push({
        id: 'anomaly-chain',
        status: 'unread',
        label: {
          'zh-CN': '已开放研究档案',
          'en-US': 'Unlocked Research Dossier',
        },
        message: {
          'zh-CN': `你尚未查阅已开放的档案版本：${joinCitationLabels(unreadResearch)}。请阅读其内容并与实验室记录对照。`,
          'en-US': `You have not yet reviewed the unlocked record versions: ${joinCitationLabels(unreadResearch)}. Inspect them alongside laboratory findings.`,
        },
        relatedUnlockedItemIds: uniqueItemIds(unreadResearch),
        relatedUnlockedCitations: unreadResearch,
      });
    } else {
      const cits: readonly EvidenceCitation[] = (
        [{ itemId: 'E02-B', versionId: 'v1' }, ...unlockedResearch] as const
      ).filter((c) => isVersionUnlockedKey(unlockedVersionSet, c.itemId, c.versionId));
      tracks.push({
        id: 'anomaly-chain',
        status: 'read_pending_deduction',
        label: {
          'zh-CN': '已开放研究档案',
          'en-US': 'Unlocked Research Dossier',
        },
        message: {
          'zh-CN':
            '你已查阅已开放的研究记录，但尚未完成其与实验室异常征象（E02-B v1）的交叉核验。',
          'en-US':
            'You have read the unlocked research records, yet cross-checking them with laboratory anomalies (E02-B v1) remains incomplete.',
        },
        relatedUnlockedItemIds: uniqueItemIds(cits),
        relatedUnlockedCitations: cits,
      });
    }
  } else if (isVersionUnlockedKey(unlockedVersionSet, 'E05-A', 'v1')) {
    const e05Read = isVersionRead(readVersionSet, 'E05-A', 'v1');
    tracks.push({
      id: 'anomaly-chain',
      status: e05Read ? 'read_pending_deduction' : 'unread',
      label: {
        'zh-CN': '生理监测记录（E05-A v1）',
        'en-US': 'Physiological Telemetry (E05-A v1)',
      },
      message: e05Read
        ? {
            'zh-CN':
              '你已查阅 E05-A v1，但尚未将其与未解释的检验征象（E02-B v1）进行交叉核验。',
            'en-US':
              'You have read E05-A v1, but have not yet cross-checked it against unexplained lab findings (E02-B v1).',
          }
        : {
            'zh-CN':
              '你尚未查阅已开放的生理监测记录（E05-A v1）。请先检查案发前的客观数据变化。',
            'en-US':
              'You have not yet reviewed the unlocked physiological telemetry (E05-A v1). Check the objective pre-incident data first.',
          },
      relatedUnlockedItemIds: ['E05-A'],
      relatedUnlockedCitations: [{ itemId: 'E05-A', versionId: 'v1' }],
    });
  } else {
    tracks.push({
      id: 'anomaly-chain',
      status: 'locked',
      label: {
        'zh-CN': '待开放的异常线索',
        'en-US': 'Locked Anomaly Records',
      },
      message: {
        'zh-CN': '尚有未开放的关联记录；请继续核查当前已开放的案卷并比对疑点。',
        'en-US':
          'Further related records remain locked; continue checking currently available case files.',
      },
      relatedUnlockedItemIds: [],
      relatedUnlockedCitations: [],
    });
  }

  // Track 3: Device & independent forensics
  tracks.push(
    buildDeviceChainTrack(
      readVersionSet,
      resolvedSet,
      unlockedVersionSet,
      {
        'zh-CN':
          '你已完成独立设备运行与事故鉴定核验（T10），但报告仍认定伴侣造成死亡并定性为故意杀人，与已核实的设备事实存在矛盾。',
        'en-US':
          'You already verified the independent device and accident chain (T10). Classifying the death as homicide caused by the partner contradicts those verified facts.',
      },
      {
        'zh-CN':
          '你已核实管理端与设备端记录差异（T09），但尚未完成与独立鉴定及实际运行任务的交叉核验。',
        'en-US':
          'You verified the discrepancy across management and device logs (T09), but cross-checking with independent forensics and active runtime logs is still pending.',
      },
    ),
  );

  return tracks;
}

function buildEndBTracks(
  readVersionSet: ReadonlySet<string>,
  resolvedSet: ReadonlySet<string>,
  unlockedVersionSet: ReadonlySet<string>,
): readonly EndingFeedbackTrackItem[] {
  const tracks: EndingFeedbackTrackItem[] = [];

  // Track 1: Lawyer knowledge boundary (exact version E07-B@v2!)
  const e07V2Read = isVersionRead(readVersionSet, 'E07-B', 'v2');
  tracks.push({
    id: 'lawyer-boundary',
    status: e07V2Read ? 'verified_contradiction' : 'unread',
    label: {
      'zh-CN': '律师知情边界（E07-B v2）',
      'en-US': 'Lawyer Knowledge Boundary (E07-B v2)',
    },
    message: e07V2Read
      ? {
          'zh-CN':
            '你已完成律师往来核验并查阅 E07-B v2：其补充陈述明确界定了知情范围，未显示其知晓犯罪意图或参与致死。报告同时认定其“知情”并“造成死亡”，与已核实的陈述边界及因果要求冲突。',
          'en-US':
            'You verified the lawyer contact trail and reviewed E07-B v2: the supplemental account limits knowledge boundaries without showing intent knowledge or causation. Marking both “knew criminal intent” and “caused death” conflicts with those verified bounds.',
        }
      : {
          'zh-CN':
            '补充陈述 E07-B v2 已解锁，但你尚未打开阅读该版本（阅读旧版本 v1 不等于已查阅 v2）。请先查阅 v2 对律师知情范围的说明。',
          'en-US':
            'Supplemental statement E07-B v2 is unlocked, but you have not opened v2 yet (reading v1 does not mark v2 as read). Read v2 to verify the lawyer’s stated knowledge boundary.',
        },
    relatedUnlockedItemIds: ['E07-B'],
    relatedUnlockedCitations: [{ itemId: 'E07-B', versionId: 'v2' }],
  });

  // Track 2: Executive motive & risk notice
  if (resolvedSet.has('T07')) {
    const cits: readonly EvidenceCitation[] = (
      [
        { itemId: 'E08-A', versionId: 'v1' },
        { itemId: 'E09-A', versionId: 'v1' },
      ] as const
    ).filter((c) => isVersionUnlockedKey(unlockedVersionSet, c.itemId, c.versionId));
    tracks.push({
      id: 'executive-conduct',
      status: 'verified_contradiction',
      label: {
        'zh-CN': '管理层动机与行为核验',
        'en-US': 'Executive Motive & Conduct',
      },
      message: {
        'zh-CN':
          '你已完成管理层商业动机与历史风险知情质证（T07），但报告仍将相关意图与企图全部标为“否”，与你已核实的事实直接矛盾。',
        'en-US':
          'You already verified executive motive and prior risk awareness (T07), yet your report marked both intent and attempt as “No,” directly contradicting verified facts.',
      },
      relatedUnlockedItemIds: uniqueItemIds(cits),
      relatedUnlockedCitations: cits,
    });
  } else {
    const execCitations: readonly EvidenceCitation[] = (
      [
        { itemId: 'E08-A', versionId: 'v1' },
        { itemId: 'E09-A', versionId: 'v1' },
      ] as const
    ).filter((c) => isVersionUnlockedKey(unlockedVersionSet, c.itemId, c.versionId));
    if (execCitations.length === 0) {
      tracks.push({
        id: 'executive-conduct',
        status: 'locked',
        label: {
          'zh-CN': '待开放的管理层核验记录',
          'en-US': 'Locked Executive Records',
        },
        message: {
          'zh-CN': '仍有相关管理层记录尚未开放，请继续核查当前已开放的案卷线索。',
          'en-US':
            'Additional executive records remain locked; continue checking currently open case files.',
        },
        relatedUnlockedItemIds: [],
        relatedUnlockedCitations: [],
      });
    } else {
      const unreadExec = execCitations.filter(
        (c) => !isVersionRead(readVersionSet, c.itemId, c.versionId),
      );
      if (unreadExec.length > 0) {
        tracks.push({
          id: 'executive-conduct',
          status: 'unread',
          label: {
            'zh-CN': '权益与风险知情记录',
            'en-US': 'Active Rights & Risk Notice Records',
          },
          message: {
            'zh-CN': `你尚未查阅已开放的档案版本：${joinCitationLabels(unreadExec)}。请先查阅对应记录中的有效条款与签收信息。`,
            'en-US': `You have not yet reviewed the unlocked record versions: ${joinCitationLabels(unreadExec)}. Inspect the active terms and acknowledgment fields first.`,
          },
          relatedUnlockedItemIds: uniqueItemIds(unreadExec),
          relatedUnlockedCitations: unreadExec,
        });
      } else {
        tracks.push({
          id: 'executive-conduct',
          status: 'read_pending_deduction',
          label: {
            'zh-CN': '权益与风险知情记录',
            'en-US': 'Active Rights & Risk Notice Records',
          },
          message: {
            'zh-CN':
              '你已查阅 E08-A v1 与 E09-A v1，但尚未将两者交叉核验以厘清管理层的利益与事前知情范围。',
            'en-US':
              'You have read E08-A v1 and E09-A v1, yet cross-verification between active legal rights and prior risk acknowledgment is still pending.',
          },
          relatedUnlockedItemIds: uniqueItemIds(execCitations),
          relatedUnlockedCitations: execCitations,
        });
      }
    }
  }

  // Track 3: Device & independent forensics
  tracks.push(
    buildDeviceChainTrack(
      readVersionSet,
      resolvedSet,
      unlockedVersionSet,
      {
        'zh-CN':
          '你已完成独立设备运行与事故鉴定核验（T10），但报告仍认定律师造成死亡并定性为故意杀人，与已核实的设备事实直接矛盾。',
        'en-US':
          'You already verified the independent device and accident chain (T10), yet your report still attributes fatal causation to the lawyer, contradicting verified facts.',
      },
      {
        'zh-CN':
          '你已核实管理端与设备端记录差异（T09），但尚未完成与独立事故鉴定及运行链的交叉核验。',
        'en-US':
          'You verified the discrepancy across management and device logs (T09), but cross-verification with independent forensics and runtime records remains open.',
      },
    ),
  );

  return tracks;
}

function buildEndCTracks(
  readVersionSet: ReadonlySet<string>,
  resolvedSet: ReadonlySet<string>,
  unlockedVersionSet: ReadonlySet<string>,
): readonly EndingFeedbackTrackItem[] {
  const tracks: EndingFeedbackTrackItem[] = [];

  // Track 1: Startup sequence (T08 / E05-B@v1 vs E10-A@v1)
  const seqCitations: readonly EvidenceCitation[] = (
    [
      { itemId: 'E05-B', versionId: 'v1' },
      { itemId: 'E10-A', versionId: 'v1' },
    ] as const
  ).filter((c) => isVersionUnlockedKey(unlockedVersionSet, c.itemId, c.versionId));

  if (resolvedSet.has('T08')) {
    tracks.push({
      id: 'task-order',
      status: 'verified_contradiction',
      label: {
        'zh-CN': '任务启动先后核验',
        'en-US': 'Task Startup Sequence',
      },
      message: {
        'zh-CN':
          '你已核实 20:49 自动任务先于 20:51 管理端请求启动（T08），但报告仍直接将死亡归因于后者，忽视了已证实的先后顺序差异。',
        'en-US':
          'You already verified the 20:49 automated task started before the 20:51 management request (T08), yet your report still attributes death directly to the later request.',
      },
      relatedUnlockedItemIds: uniqueItemIds(seqCitations),
      relatedUnlockedCitations: seqCitations,
    });
  } else {
    const unreadSeq = seqCitations.filter(
      (c) => !isVersionRead(readVersionSet, c.itemId, c.versionId),
    );
    if (unreadSeq.length > 0) {
      tracks.push({
        id: 'task-order',
        status: 'unread',
        label: {
          'zh-CN': '任务启动先后核验',
          'en-US': 'Task Startup Sequence',
        },
        message: {
          'zh-CN': `你尚未查阅 ${joinCitationLabels(unreadSeq)}。请将事故前的任务启动记录与管理端请求放在同一时间轴上核对。`,
          'en-US': `You have not yet reviewed ${joinCitationLabels(unreadSeq)}. Compare pre-incident task startup timestamps with management requests on the same clock.`,
        },
        relatedUnlockedItemIds: uniqueItemIds(unreadSeq),
        relatedUnlockedCitations: unreadSeq,
      });
    } else if (seqCitations.length > 0) {
      tracks.push({
        id: 'task-order',
        status: 'read_pending_deduction',
        label: {
          'zh-CN': '任务启动先后核验',
          'en-US': 'Task Startup Sequence',
        },
        message: {
          'zh-CN': '你已查阅 E05-B v1 与 E10-A v1，但尚未提交两者的时间先后交叉核验。',
          'en-US':
            'You have read E05-B v1 and E10-A v1, yet you have not completed a formal timestamp cross-check between them.',
        },
        relatedUnlockedItemIds: uniqueItemIds(seqCitations),
        relatedUnlockedCitations: seqCitations,
      });
    }
  }

  // Track 2: Dual-tier audit (T09 / E10-A@v1 vs E10-B@v1)
  const auditCitations: readonly EvidenceCitation[] = (
    [
      { itemId: 'E10-A', versionId: 'v1' },
      { itemId: 'E10-B', versionId: 'v1' },
    ] as const
  ).filter((c) => isVersionUnlockedKey(unlockedVersionSet, c.itemId, c.versionId));

  if (resolvedSet.has('T09')) {
    tracks.push({
      id: 'dual-tier-audit',
      status: 'verified_contradiction',
      label: {
        'zh-CN': '双层审计执行结果',
        'en-US': 'Dual-Tier Execution Audit',
      },
      message: {
        'zh-CN':
          '你已完成双层审计核验（T09）并证实同一请求在设备端未执行、无延迟执行，但报告仍认定 CEO 造成死亡，与已核实的底层日志直接矛盾。',
        'en-US':
          'You already completed the dual-tier audit (T09), confirming the request never executed on the device with zero delayed execution. Concluding that the CEO caused death directly contradicts those verified logs.',
      },
      relatedUnlockedItemIds: uniqueItemIds(auditCitations),
      relatedUnlockedCitations: auditCitations,
    });
  } else {
    const unreadAudit = auditCitations.filter(
      (c) => !isVersionRead(readVersionSet, c.itemId, c.versionId),
    );
    if (unreadAudit.length > 0) {
      tracks.push({
        id: 'dual-tier-audit',
        status: 'unread',
        label: {
          'zh-CN': '双层审计执行结果',
          'en-US': 'Dual-Tier Execution Audit',
        },
        message: {
          'zh-CN': `你尚未查阅 ${joinCitationLabels(unreadAudit)}。管理端“已受理”记录不能替代底层设备端状态核查。`,
          'en-US': `You have not yet reviewed ${joinCitationLabels(unreadAudit)}. A management-tier “Accepted” log cannot substitute for inspecting device-tier status.`,
        },
        relatedUnlockedItemIds: uniqueItemIds(unreadAudit),
        relatedUnlockedCitations: unreadAudit,
      });
    } else if (auditCitations.length > 0) {
      tracks.push({
        id: 'dual-tier-audit',
        status: 'read_pending_deduction',
        label: {
          'zh-CN': '双层审计执行结果',
          'en-US': 'Dual-Tier Execution Audit',
        },
        message: {
          'zh-CN':
            '你已查阅管理端（E10-A v1）与设备端（E10-B v1）两份档案，但尚未完成针对同一事件标识的交叉核验。',
          'en-US':
            'You have opened both management-tier (E10-A v1) and device-tier (E10-B v1) records, yet cross-verification for the shared event ID is still pending.',
        },
        relatedUnlockedItemIds: uniqueItemIds(auditCitations),
        relatedUnlockedCitations: auditCitations,
      });
    }
  }

  // Track 3: Independent accident forensics (T10 / E09-B@v1)
  if (resolvedSet.has('T10')) {
    const e09bCits: readonly EvidenceCitation[] = isVersionUnlockedKey(
      unlockedVersionSet,
      'E09-B',
      'v1',
    )
      ? [{ itemId: 'E09-B', versionId: 'v1' }]
      : [];
    tracks.push({
      id: 'independent-forensics',
      status: 'verified_contradiction',
      label: {
        'zh-CN': '独立事故鉴定',
        'en-US': 'Independent Incident Forensics',
      },
      message: {
        'zh-CN':
          '你已完成独立事故链核验（T10），但报告仍认定死亡性质为故意杀人并由 CEO 造成，与已核实的独立事故事实矛盾。',
        'en-US':
          'You already verified the independent accident chain (T10), yet your report still classifies the death as homicide caused by the CEO, contradicting verified facts.',
      },
      relatedUnlockedItemIds: uniqueItemIds(e09bCits),
      relatedUnlockedCitations: e09bCits,
    });
  } else if (isVersionUnlockedKey(unlockedVersionSet, 'E09-B', 'v1')) {
    const e09bRead = isVersionRead(readVersionSet, 'E09-B', 'v1');
    tracks.push({
      id: 'independent-forensics',
      status: e09bRead ? 'read_pending_deduction' : 'unread',
      label: {
        'zh-CN': '独立事故鉴定（E09-B v1）',
        'en-US': 'Independent Incident Forensics (E09-B v1)',
      },
      message: e09bRead
        ? {
            'zh-CN':
              '你已查阅独立事故鉴定（E09-B v1），但尚未将其与实际运行任务的设备记录交叉核验。',
            'en-US':
              'You have read the independent incident report (E09-B v1), but have not yet cross-checked it against active runtime logs.',
          }
        : {
            'zh-CN':
              '你尚未查阅已开放的独立事故鉴定档案（E09-B v1）。请在定稿前核查外部请求与现场故障的关联结论。',
            'en-US':
              'You have not yet reviewed the unlocked independent incident report (E09-B v1). Check its findings on external request involvement before finalizing.',
          },
      relatedUnlockedItemIds: ['E09-B'],
      relatedUnlockedCitations: [{ itemId: 'E09-B', versionId: 'v1' }],
    });
  }

  return tracks;
}

/**
 * Generates strictly progress-aware, version-exact, spoiler-safe feedback for false
 * endings (END-A/B/C).
 * - Accepts exact `readVersionKeys` (e.g. `E07-B@v2`, `E02-A@v2`) so reading an older
 *   version NEVER marks a newly unlocked version as read.
 */
export function buildDynamicFalseEndingFeedback(
  _pack: CaseContentPack,
  progress: CaseProgressState,
  readVersionKeys: readonly string[],
  ending: CaseEnding,
  _submission: ReportSubmission,
): DynamicEndingFeedback {
  void _pack;
  void _submission;

  const readVersionSet = new Set(readVersionKeys);
  const resolvedSet = new Set(progress.resolvedTriggerIds);
  const unlockedVersionSet = new Set(progress.unlockedVersionKeys);

  const tracks =
    ending.id === 'END-A'
      ? buildEndATracks(readVersionSet, resolvedSet, unlockedVersionSet)
      : ending.id === 'END-B'
        ? buildEndBTracks(readVersionSet, resolvedSet, unlockedVersionSet)
        : buildEndCTracks(readVersionSet, resolvedSet, unlockedVersionSet);

  const hasVerifiedContradiction = tracks.some(
    (track) => track.status === 'verified_contradiction',
  );
  const hasUnread = tracks.some((track) => track.status === 'unread');
  const hasPendingDeduction = tracks.some(
    (track) => track.status === 'read_pending_deduction',
  );

  let summary: LocalizedText;
  let narrative: LocalizedText;
  let guidance: LocalizedText;

  if (hasVerifiedContradiction) {
    summary = {
      'zh-CN': '当前提交的结案方向与你已经核实的部分关键事实存在直接矛盾。',
      'en-US':
        'Your submitted closing direction directly contradicts key facts you have already verified.',
    };
    narrative = {
      'zh-CN':
        '系统核对你提交前的调查进度后发现：你此前已完成相关交叉核验并确认了关键事实边界，但本次报告仍作出了与之冲突的判断。下方逐项列出了冲突来源与尚未完成的部分。你可以返回提交前状态重新审视报告各项判定。',
      'en-US':
        'Checking your pre-submission progress shows that you already completed key cross-verifications, yet this report still records conclusions that conflict with those verified facts. The breakdown below lists each contradiction and any remaining open step. You may return to your snapshot to revise the report.',
    };
    guidance = {
      'zh-CN':
        '请返回提交前快照，逐项对照下方已核实的冲突记录，修正报告结论后再重新提交。',
      'en-US':
        'Return to your pre-submission snapshot, review each verified contradiction below, and revise the report conclusions before resubmitting.',
    };
  } else if (hasUnread) {
    summary = {
      'zh-CN': '当前提交的结案方向建立在局部材料上，仍有已开放档案版本尚未查阅。',
      'en-US':
        'This closing direction relies on partial records while unlocked record versions remain unread.',
    };
    narrative = {
      'zh-CN':
        '在你提交本份报告时，工作台中仍有尚未打开查阅的关键已开放版本。仅凭现有指控方向或旧版本内容无法排除其他客观可能性，也不能替代独立的因果核查。请返回提交前继续查阅对应版本后再作判断。',
      'en-US':
        'When this report was submitted, key unlocked record versions remained unread. Relying on an incomplete accusation or older versions cannot rule out alternative objective explanations or substitute for causal verification. Return to your snapshot to review those versions.',
    };
    guidance = {
      'zh-CN':
        '请优先查阅下方标注“尚未查阅”的已开放档案版本，并根据实际核查结果补充交叉比对。',
      'en-US':
        'Start by reviewing the unlocked record versions marked unread below, then cross-verify what you find.',
    };
  } else if (hasPendingDeduction) {
    summary = {
      'zh-CN': '你已查阅对应已开放档案版本，但尚未完成必要的交叉核验，结论依据不足。',
      'en-US':
        'You have opened the relevant unlocked record versions, yet required cross-verification remains incomplete.',
    };
    narrative = {
      'zh-CN':
        '仅阅读单份记录或局部供述并不足以形成定论。系统显示你已经看过关键已开放卷宗版本，但尚未通过交叉比对确立它们之间的先后顺序与因果边界。返回提交前完成比对后，再决定是否调整结案报告。',
      'en-US':
        'Reading individual files or isolated statements does not establish a closing conclusion. You have inspected key unlocked versions, yet still need to cross-check their sequence and causal boundaries. Return to your snapshot to run those comparisons.',
    };
    guidance = {
      'zh-CN':
        '请返回提交前快照，将下方已查阅但尚未核验的档案组合到比对栏或时间线中进一步核对。',
      'en-US':
        'Return to your snapshot and cross-check the read-but-unverified records listed below in the comparison rail or timeline.',
    };
  } else {
    summary = ending.summary;
    narrative = ending.narrative;
    guidance = {
      'zh-CN': '请返回提交前继续核查当前已开放的案卷线索，不要跳过独立的因果与时间核验。',
      'en-US':
        'Return to your snapshot and keep verifying currently open leads without skipping independent timing and causal checks.',
    };
  }

  return {
    summary,
    narrative,
    guidance,
    tracks,
    hasVerifiedContradiction,
  };
}
