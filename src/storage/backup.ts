import {
  CURRENT_SCHEMA_VERSION,
  parseAndMigrateBackup,
  type JapaBackupPayload,
  type JapaSessionRecord,
  type UserPreferences,
} from '../domain';
import {
  getAllSessionRecords,
  loadUserPreferences,
  replaceAllSessions,
  saveSessionRecordsBatch,
  saveUserPreferences,
} from './db';

export async function buildBackupPayload(): Promise<JapaBackupPayload> {
  const [preferences, sessions] = await Promise.all([
    loadUserPreferences(),
    getAllSessionRecords(),
  ]);

  return {
    app: 'JapaTapa',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    preferences,
    sessions,
  };
}

export function triggerBackupDownload(payload: JapaBackupPayload): void {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStamp = payload.exportedAt.slice(0, 10);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `japatapa-backup-${dateStamp}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export interface ImportSummary {
  readonly sessionsImported: number;
  readonly totalSessionsAfter: number;
  readonly preferences: UserPreferences;
  readonly sessions: readonly JapaSessionRecord[];
}

export async function importBackupFromJson(
  rawJsonText: string,
  strategy: 'merge' | 'replace' = 'merge',
): Promise<ImportSummary> {
  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(rawJsonText);
  } catch {
    throw new Error('Selected file is not valid JSON.');
  }

  const backup = parseAndMigrateBackup(parsedRaw);

  if (strategy === 'replace') {
    await replaceAllSessions(backup.sessions);
    await saveUserPreferences(backup.preferences);
    const updatedSessions = await getAllSessionRecords();
    return {
      sessionsImported: backup.sessions.length,
      totalSessionsAfter: updatedSessions.length,
      preferences: backup.preferences,
      sessions: updatedSessions,
    };
  }

  // Merge strategy: keep record with the latest updatedAt timestamp per session ID
  const existingSessions = await getAllSessionRecords();
  const existingPrefs = await loadUserPreferences();
  const mergedMap = new Map<string, JapaSessionRecord>();

  for (const existing of existingSessions) {
    mergedMap.set(existing.id, existing);
  }

  let newOrUpdatedCount = 0;
  for (const incoming of backup.sessions) {
    const current = mergedMap.get(incoming.id);
    if (!current || Date.parse(incoming.updatedAt) > Date.parse(current.updatedAt)) {
      mergedMap.set(incoming.id, incoming);
      newOrUpdatedCount += 1;
    }
  }

  const toWrite = Array.from(mergedMap.values());
  await saveSessionRecordsBatch(toWrite);

  const chosenPrefs =
    Date.parse(backup.preferences.updatedAt) > Date.parse(existingPrefs.updatedAt)
      ? backup.preferences
      : existingPrefs;
  await saveUserPreferences(chosenPrefs);

  const updatedSessions = await getAllSessionRecords();
  return {
    sessionsImported: newOrUpdatedCount,
    totalSessionsAfter: updatedSessions.length,
    preferences: chosenPrefs,
    sessions: updatedSessions,
  };
}
