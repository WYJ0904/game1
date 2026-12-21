import type { EpistemicStatus, EvidenceItemCategory, MediaAssetEntry } from '@/content';
import type { MessageDictionary } from '@/modules/i18n';

export function getEpistemicLabel(
  messages: MessageDictionary,
  status: EpistemicStatus,
): string {
  switch (status) {
    case 'objective_fact':
      return messages.epistemicObjectiveFact;
    case 'witness_testimony':
      return messages.epistemicWitnessTestimony;
    case 'investigation_hypothesis':
      return messages.epistemicHypothesis;
    case 'final_conclusion':
      return messages.epistemicFinalConclusion;
  }
}

export function getEpistemicClass(status: EpistemicStatus): string {
  switch (status) {
    case 'objective_fact':
      return 'is-fact';
    case 'witness_testimony':
      return 'is-testimony';
    case 'investigation_hypothesis':
      return 'is-hypothesis';
    case 'final_conclusion':
      return 'is-conclusion';
  }
}

export function getCategoryLabel(
  messages: MessageDictionary,
  category: EvidenceItemCategory,
): string {
  switch (category) {
    case 'dossier':
      return messages.catDossier;
    case 'forensic':
      return messages.catForensic;
    case 'cctv':
      return messages.catCctv;
    case 'statement':
      return messages.catStatement;
    case 'reservation':
      return messages.catReservation;
    case 'telemetry':
      return messages.catTelemetry;
    case 'research':
      return messages.catResearch;
    case 'communication':
      return messages.catCommunication;
    case 'legal':
      return messages.catLegal;
    case 'maintenance':
      return messages.catMaintenance;
    case 'audit':
      return messages.catAudit;
  }
}

export function getAttachmentKindLabel(
  messages: MessageDictionary,
  kind: MediaAssetEntry['kind'],
): string {
  switch (kind) {
    case 'scene_diagram':
      return messages.readerAttachmentKindScene;
    case 'cctv_clip':
    case 'cctv_keyframe':
      return messages.readerAttachmentKindCctv;
    case 'audio':
      return messages.readerAttachmentKindAudio;
    default:
      return messages.readerAttachmentKindDefault;
  }
}
