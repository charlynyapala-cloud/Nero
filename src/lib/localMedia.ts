const DB_NAME = 'nero_local_media_v1';
const STORE_NAME = 'assets';

export interface LocalMediaEntry {
  front?: Blob;
  back?: Blob;
  video?: Blob;
}

export interface ResolvedMediaUrls {
  frontUrl?: string;
  backUrl?: string;
  videoUrl?: string;
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Unable to open local media storage.'));
  });
}

export async function saveLocalMediaSlot(
  key: string,
  slot: 'front' | 'back' | 'video',
  file: Blob,
): Promise<void> {
  const db = await openMediaDb();
  const existing: LocalMediaEntry =
    (await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const getReq = tx.objectStore(STORE_NAME).get(key);
      getReq.onsuccess = () => resolve((getReq.result as LocalMediaEntry) ?? {});
      getReq.onerror = () => resolve({});
    })) ?? {};

  const updated: LocalMediaEntry = { ...existing, [slot]: file };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(updated, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Unable to save media locally.'));
  });
  db.close();
}

export async function clearLocalMediaSlot(
  key: string,
  slot: 'front' | 'back' | 'video',
): Promise<void> {
  const db = await openMediaDb();
  const existing: LocalMediaEntry =
    (await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const getReq = tx.objectStore(STORE_NAME).get(key);
      getReq.onsuccess = () => resolve((getReq.result as LocalMediaEntry) ?? {});
      getReq.onerror = () => resolve({});
    })) ?? {};

  delete existing[slot];
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    if (!existing.front && !existing.back && !existing.video) {
      tx.objectStore(STORE_NAME).delete(key);
    } else {
      tx.objectStore(STORE_NAME).put(existing, key);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Unable to clear media.'));
  });
  db.close();
}

export async function loadAllLocalMedia(): Promise<Record<string, ResolvedMediaUrls>> {
  if (typeof window === 'undefined' || !window.indexedDB) return {};
  try {
    const db = await openMediaDb();
    const map: Record<string, ResolvedMediaUrls> = {};
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) {
          resolve();
          return;
        }
        const key = String(cursor.key);
        const val = cursor.value as LocalMediaEntry;
        map[key] = {
          frontUrl: val.front ? URL.createObjectURL(val.front) : undefined,
          backUrl: val.back ? URL.createObjectURL(val.back) : undefined,
          videoUrl: val.video ? URL.createObjectURL(val.video) : undefined,
        };
        cursor.continue();
      };
      req.onerror = () => resolve();
    });
    db.close();
    return map;
  } catch {
    return {};
  }
}
