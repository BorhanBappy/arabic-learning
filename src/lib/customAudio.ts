// ব্যবহারকারীর নিজের রেকর্ড/আপলোড করা আওয়াজ, ব্রাউজারের IndexedDB-তে রাখা হয়।
// key: "ba" (হরফের আওয়াজ) বা "ba-name" (হরফের নাম)

const DB = 'letter-audio';
const STORE = 'clips';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const getClip = (key: string) => run<Blob | undefined>('readonly', s => s.get(key));
export const putClip = (key: string, blob: Blob) => run('readwrite', s => s.put(blob, key));
export const deleteClip = (key: string) => run('readwrite', s => s.delete(key));
export const listClipKeys = () => run<IDBValidKey[]>('readonly', s => s.getAllKeys());

export function extFor(blob: Blob): string {
  const t = blob.type;
  if (t.includes('webm')) return 'webm';
  if (t.includes('ogg')) return 'ogg';
  if (t.includes('mp4') || t.includes('m4a') || t.includes('aac')) return 'm4a';
  if (t.includes('wav')) return 'wav';
  return 'mp3';
}
