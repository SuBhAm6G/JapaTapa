import {
  ActiveSessionStateSchema,
  JapaSessionRecordSchema,
  UserPreferencesSchema,
  createDefaultPreferences,
  type ActiveSessionState,
  type JapaSessionRecord,
  type UserPreferences,
} from '../domain';

const DB_NAME = 'japatapa-db';
const DB_VERSION = 1;

const STORE_SESSIONS = 'sessions';
const STORE_ACTIVE = 'activeSession';
const STORE_PREFERENCES = 'preferences';
const STORE_META = 'syncMeta';

const ACTIVE_KEY = 'current';
const PREF_KEY = 'user';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_SESSIONS)) {
        const store = db.createObjectStore(STORE_SESSIONS, { keyPath: 'id' });
        store.createIndex('endedAt', 'endedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_ACTIVE)) {
        db.createObjectStore(STORE_ACTIVE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_PREFERENCES)) {
        db.createObjectStore(STORE_PREFERENCES, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function runTransaction<T>(
  storeName: string,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = operation(store);

        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error(`IndexedDB request failed on ${storeName}`));
        tx.oncomplete = () => db.close();
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error(`IndexedDB transaction failed on ${storeName}`));
        };
      }),
  );
}

export async function saveActiveSession(state: ActiveSessionState): Promise<void> {
  const validated = ActiveSessionStateSchema.parse(state);
  await runTransaction(STORE_ACTIVE, 'readwrite', (store) =>
    store.put({ key: ACTIVE_KEY, value: validated }),
  );
}

export async function loadActiveSession(): Promise<ActiveSessionState | null> {
  try {
    const row = await runTransaction<{ key: string; value: unknown } | undefined>(
      STORE_ACTIVE,
      'readonly',
      (store) => store.get(ACTIVE_KEY) as IDBRequest<{ key: string; value: unknown } | undefined>,
    );
    if (!row) return null;
    const parsed = ActiveSessionStateSchema.safeParse(row.value);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function clearActiveSession(): Promise<void> {
  await runTransaction(STORE_ACTIVE, 'readwrite', (store) => store.delete(ACTIVE_KEY));
}

export async function saveSessionRecord(record: JapaSessionRecord): Promise<void> {
  const validated = JapaSessionRecordSchema.parse(record);
  await runTransaction(STORE_SESSIONS, 'readwrite', (store) => store.put(validated));
}

export async function saveSessionRecordsBatch(records: readonly JapaSessionRecord[]): Promise<void> {
  if (records.length === 0) return;
  const validated = records.map((r) => JapaSessionRecordSchema.parse(r));
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_SESSIONS, 'readwrite');
    const store = tx.objectStore(STORE_SESSIONS);
    for (const item of validated) {
      store.put(item);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to batch write sessions'));
    };
  });
}

export async function getAllSessionRecords(): Promise<JapaSessionRecord[]> {
  try {
    const rawRows = await runTransaction<unknown[]>(STORE_SESSIONS, 'readonly', (store) =>
      store.getAll(),
    );
    const valid: JapaSessionRecord[] = [];
    for (const row of rawRows) {
      const parsed = JapaSessionRecordSchema.safeParse(row);
      if (parsed.success) {
        valid.push(parsed.data);
      }
    }
    valid.sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt));
    return valid;
  } catch {
    return [];
  }
}

export async function softDeleteSessionRecord(id: string): Promise<JapaSessionRecord | null> {
  const all = await getAllSessionRecords();
  const target = all.find((s) => s.id === id);
  if (!target) return null;
  const nowIso = new Date().toISOString();
  const updated: JapaSessionRecord = {
    ...target,
    deletedAt: nowIso,
    updatedAt: nowIso,
  };
  await saveSessionRecord(updated);
  return updated;
}

export async function replaceAllSessions(records: readonly JapaSessionRecord[]): Promise<void> {
  const validated = records.map((r) => JapaSessionRecordSchema.parse(r));
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_SESSIONS, 'readwrite');
    const store = tx.objectStore(STORE_SESSIONS);
    store.clear();
    for (const item of validated) {
      store.put(item);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to replace sessions'));
    };
  });
}

export async function loadUserPreferences(): Promise<UserPreferences> {
  try {
    const row = await runTransaction<{ key: string; value: unknown } | undefined>(
      STORE_PREFERENCES,
      'readonly',
      (store) => store.get(PREF_KEY) as IDBRequest<{ key: string; value: unknown } | undefined>,
    );
    if (!row) {
      return createDefaultPreferences();
    }
    const parsed = UserPreferencesSchema.safeParse(row.value);
    return parsed.success ? parsed.data : createDefaultPreferences();
  } catch {
    return createDefaultPreferences();
  }
}

export async function saveUserPreferences(prefs: UserPreferences): Promise<void> {
  const validated = UserPreferencesSchema.parse(prefs);
  await runTransaction(STORE_PREFERENCES, 'readwrite', (store) =>
    store.put({ key: PREF_KEY, value: validated }),
  );
}

export async function getSyncMetaValue(key: string): Promise<string | null> {
  try {
    const row = await runTransaction<{ key: string; value: string } | undefined>(
      STORE_META,
      'readonly',
      (store) => store.get(key) as IDBRequest<{ key: string; value: string } | undefined>,
    );
    return row?.value ?? null;
  } catch {
    return null;
  }
}

export async function setSyncMetaValue(key: string, value: string): Promise<void> {
  await runTransaction(STORE_META, 'readwrite', (store) => store.put({ key, value }));
}
