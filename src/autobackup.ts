import { db, TABLES } from './db';

// Backup otomatis mingguan — data lengkap disimpan snapshot ke IndexedDB (kv).
// Kalau user salah hapus / app rusak, snapshot terakhir bisa dipulihkan dari Setelan.
// Web: user juga bisa unduh file-nya. APK: snapshot tinggal dipulihkan in-app.
const BK_KEY = 'autobackup';
const WEEK = 7 * 24 * 60 * 60 * 1000;

export interface AutoBackup {
  at: string;          // ISO timestamp
  data: Record<string, any[]>;
}

export async function maybeAutoBackup(): Promise<AutoBackup | null> {
  try {
    const last = (await db.kv.get(BK_KEY))?.value as AutoBackup | undefined;
    const now = Date.now();
    if (last && now - new Date(last.at).getTime() < WEEK) return null; // belum waktunya
    const o: Record<string, any[]> = {};
    for (const t of [...TABLES, 'kv'] as any[]) {
      if (t === 'kv') continue; // jangan bunuh diri sendiri: snapshot tidak menyimpan kv
      o[t] = await (db as any)[t].toArray();
    }
    const snap: AutoBackup = { at: new Date().toISOString(), data: o };
    await db.kv.put({ key: BK_KEY, value: snap });
    return snap;
  } catch { return null; }
}

export async function getAutoBackup(): Promise<AutoBackup | null> {
  return ((await db.kv.get(BK_KEY))?.value as AutoBackup) || null;
}

export async function restoreAutoBackup(): Promise<boolean> {
  const snap = await getAutoBackup();
  if (!snap) return false;
  const all = [...TABLES] as any[];
  await db.transaction('rw', all.map(t => (db as any)[t]), async () => {
    for (const t of all) {
      await (db as any)[t].clear();
      if (snap.data[t]?.length) await (db as any)[t].bulkAdd(snap.data[t]);
    }
  });
  return true;
}
