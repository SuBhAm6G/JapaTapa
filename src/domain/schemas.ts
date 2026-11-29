import { z } from 'zod';
import type {
  ActiveSessionState,
  JapaBackupPayload,
  JapaSessionRecord,
  UserPreferences,
} from './types';

export const CURRENT_SCHEMA_VERSION = 1;

export const MantraIdSchema = z.enum(['krishna-klesha-nashaya', 'gayatri-mantra']);
export const ScriptIdSchema = z.enum(['iast', 'devanagari', 'bangla']);
export const PaceIdSchema = z.enum(['vilambita', 'madhya', 'druta']);
export const PracticeModeSchema = z.enum(['manual', 'pravaha']);
export const SoundStyleSchema = z.enum(['wooden-bead', 'brass-chime', 'temple-bell', 'mute']);
export const GlassModeSchema = z.enum(['auto', 'glass', 'enhanced', 'lightweight']);

const IsoTimestampSchema = z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
  error: 'Invalid ISO timestamp',
});

const LocalDateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid YYYY-MM-DD localDate');

export const JapaSessionRecordSchema: z.ZodType<JapaSessionRecord> = z.object({
  id: z.string().min(1),
  mantraId: MantraIdSchema,
  startedAt: IsoTimestampSchema,
  endedAt: IsoTimestampSchema,
  localDate: LocalDateKeySchema,
  targetCount: z.number().int().min(3).refine((n) => n % 3 === 0, {
    error: 'targetCount must be a multiple of 3',
  }),
  completedCount: z.number().int().min(0),
  extendedCount: z.number().int().min(0),
  durationSeconds: z.number().int().min(0),
  pace: PaceIdSchema,
  mode: PracticeModeSchema,
  completed: z.boolean(),
  updatedAt: IsoTimestampSchema,
  deletedAt: IsoTimestampSchema.nullable().optional(),
});

export const ActiveSessionStateSchema: z.ZodType<ActiveSessionState> = z.object({
  id: z.string().min(1),
  mantraId: MantraIdSchema,
  script: ScriptIdSchema,
  targetCount: z.number().int().min(3).refine((n) => n % 3 === 0, {
    error: 'targetCount must be a multiple of 3',
  }),
  initialTargetCount: z.number().int().min(3).refine((n) => n % 3 === 0, {
    error: 'initialTargetCount must be a multiple of 3',
  }),
  completedCount: z.number().int().min(0),
  elapsedActiveMs: z.number().min(0),
  pace: PaceIdSchema,
  mode: PracticeModeSchema,
  startedAt: IsoTimestampSchema,
  lastUpdatedAt: IsoTimestampSchema,
  isPaused: z.boolean(),
});

export const UserPreferencesSchema: z.ZodType<UserPreferences> = z.object({
  schemaVersion: z.number().int().min(1),
  defaultScript: ScriptIdSchema,
  defaultPace: PaceIdSchema,
  defaultTarget: z.number().int().min(3).refine((n) => n % 3 === 0, {
    error: 'defaultTarget must be a multiple of 3',
  }),
  tapSound: SoundStyleSchema,
  completionSound: SoundStyleSchema,
  hapticsEnabled: z.boolean(),
  eyesClosedMode: z.boolean(),
  glassMode: GlassModeSchema,
  updatedAt: IsoTimestampSchema,
});

export const JapaBackupPayloadSchema: z.ZodType<JapaBackupPayload> = z.object({
  app: z.literal('JapaTapa'),
  schemaVersion: z.number().int().min(1).max(CURRENT_SCHEMA_VERSION),
  exportedAt: IsoTimestampSchema,
  preferences: UserPreferencesSchema,
  sessions: z.array(JapaSessionRecordSchema),
});

export function createDefaultPreferences(nowIso = new Date().toISOString()): UserPreferences {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    defaultScript: 'iast',
    defaultPace: 'madhya',
    defaultTarget: 108,
    tapSound: 'wooden-bead',
    completionSound: 'brass-chime',
    hapticsEnabled: true,
    eyesClosedMode: true,
    glassMode: 'auto',
    updatedAt: nowIso,
  };
}

/**
 * Validates and migrates backup JSON payloads to the current schema version.
 */
export function parseAndMigrateBackup(rawJson: unknown): JapaBackupPayload {
  const parsed = JapaBackupPayloadSchema.parse(rawJson);
  return {
    ...parsed,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
}
