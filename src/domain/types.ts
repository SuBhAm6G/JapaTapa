export type MantraId = 'krishna-klesha-nashaya' | 'gayatri-mantra';

export type ScriptId = 'iast' | 'devanagari' | 'bangla';

export type PaceId = 'vilambita' | 'madhya' | 'druta';

export type PracticeMode = 'manual' | 'pravaha';

export type SoundStyle = 'wooden-bead' | 'brass-chime' | 'temple-bell' | 'mute';

export type GlassMode = 'auto' | 'glass' | 'enhanced' | 'lightweight';

export interface PadaDefinition {
  readonly index: number;
  readonly weight: number;
  readonly text: Readonly<Record<ScriptId, string>>;
}

export interface MantraDefinition {
  readonly id: MantraId;
  readonly name: string;
  readonly sanskritTitle: string;
  readonly subtitle: string;
  readonly status: 'active' | 'coming-soon';
  readonly themeId: 'krishna' | 'gayatri';
  readonly padas: readonly PadaDefinition[];
}

export interface JapaSessionRecord {
  readonly id: string;
  readonly mantraId: MantraId;
  readonly startedAt: string;
  readonly endedAt: string;
  readonly localDate: string;
  readonly targetCount: number;
  readonly completedCount: number;
  readonly extendedCount: number;
  readonly durationSeconds: number;
  readonly pace: PaceId;
  readonly mode: PracticeMode;
  readonly completed: boolean;
  readonly updatedAt: string;
  readonly deletedAt?: string | null;
}

export interface ActiveSessionState {
  readonly id: string;
  readonly mantraId: MantraId;
  readonly script: ScriptId;
  readonly targetCount: number;
  readonly initialTargetCount: number;
  readonly completedCount: number;
  readonly elapsedActiveMs: number;
  readonly pace: PaceId;
  readonly mode: PracticeMode;
  readonly startedAt: string;
  readonly lastUpdatedAt: string;
  readonly isPaused: boolean;
}

export interface UserPreferences {
  readonly schemaVersion: number;
  readonly defaultScript: ScriptId;
  readonly defaultPace: PaceId;
  readonly defaultTarget: number;
  readonly tapSound: SoundStyle;
  readonly completionSound: SoundStyle;
  readonly hapticsEnabled: boolean;
  readonly eyesClosedMode: boolean;
  readonly glassMode: GlassMode;
  readonly updatedAt: string;
}

export interface JapaBackupPayload {
  readonly app: 'JapaTapa';
  readonly schemaVersion: number;
  readonly exportedAt: string;
  readonly preferences: UserPreferences;
  readonly sessions: readonly JapaSessionRecord[];
}
