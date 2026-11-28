import type { MantraDefinition, MantraId, ScriptId } from './types';

export const SCRIPT_LABELS: Readonly<Record<ScriptId, { label: string; nativeLabel: string }>> = {
  iast: { label: 'IAST', nativeLabel: 'IAST' },
  devanagari: { label: 'Devanagari', nativeLabel: 'देवनागरी' },
  bangla: { label: 'Bangla', nativeLabel: 'বাংলা' },
};

export const MANTRA_REGISTRY: Readonly<Record<MantraId, MantraDefinition>> = {
  'krishna-klesha-nashaya': {
    id: 'krishna-klesha-nashaya',
    name: 'Krishna Klesha Nashaya',
    sanskritTitle: 'Śrī Kṛṣṇa Kleśa-nāśāya Mantra',
    subtitle: 'Invocation for serenity and dissolution of inner distress',
    status: 'active',
    themeId: 'krishna',
    // Weights reflect natural Sanskrit syllabic density and end-of-verse breath pause.
    padas: [
      {
        index: 0,
        weight: 0.255,
        text: {
          iast: 'Kṛṣṇāya Vāsudevāya',
          devanagari: 'कृष्णाय वासुदेवाय',
          bangla: 'কৃষ্ণায় বাসুদেবায়',
        },
      },
      {
        index: 1,
        weight: 0.235,
        text: {
          iast: 'Haraye Paramātmane',
          devanagari: 'हरये परमात्मने ।',
          bangla: 'হরয়ে পরমাত্মনে ।',
        },
      },
      {
        index: 2,
        weight: 0.25,
        text: {
          iast: 'Praṇataḥ Kleśa-nāśāya',
          devanagari: 'प्रणतः क्लेशनाशाय',
          bangla: 'প্রণতঃ ক্লেশনাশায়',
        },
      },
      {
        index: 3,
        weight: 0.26,
        text: {
          iast: 'Govindāya Namo Namaḥ',
          devanagari: 'गोविन्दाय नमो नमः ॥',
          bangla: 'গোবিন্দায় নমো নমঃ ॥',
        },
      },
    ],
  },
  'gayatri-mantra': {
    id: 'gayatri-mantra',
    name: 'Gayatri Mantra',
    sanskritTitle: 'Sāvitrī Gāyatrī Mantra',
    subtitle: 'Solar invocation of illuminating wisdom (Coming Soon)',
    status: 'coming-soon',
    themeId: 'gayatri',
    padas: [],
  },
};

export const MANTRA_LIST: readonly MantraDefinition[] = [
  MANTRA_REGISTRY['krishna-klesha-nashaya'],
  MANTRA_REGISTRY['gayatri-mantra'],
];

export function getMantraById(id: MantraId): MantraDefinition {
  return MANTRA_REGISTRY[id];
}
