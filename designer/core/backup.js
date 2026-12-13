// One-file backup of everything on this device, and restore from it.

import * as db from './db.js';
import { reload, state, setSetting } from './store.js';
import { migrate } from './schema.js';
import { download, today } from './util.js';
import { VERSION } from '../version.js';
import { isV2Backup, importV2 } from './migrate-v2.js';

export const FORMAT = 'morosa-designer-v3-backup';

export async function exportAll() {
  const out = { format: FORMAT, appVersion: VERSION, dbVersion: db.DB_VERSION, exported: new Date().toISOString() };
  for (const s of ['designs', 'revisions', 'assets', 'notes', 'library']) out[s] = await db.all(s);
  out.standards = await db.kvGet('standards') || null;
  const settings = Object.assign({}, await db.kvGet('settings') || {});
  delete settings.apiKey; // a key never leaves the device inside a backup
  out.settings = settings;
  const name = `morosa-designer-backup-${today()}.json`;
  download(name, JSON.stringify(out));
  await setSetting('backupAt', out.exported);
  return { name, designs: out.designs.length };
}

// Look at a file before importing, so the person can confirm what it holds.
export function inspect(json) {
  if (json && json.format === FORMAT) return { kind: 'v3', designs: (json.designs || []).length, notes: (json.notes || []).length, revisions: (json.revisions || []).length, photos: (json.assets || []).length, exported: json.exported };
  if (isV2Backup(json)) return { kind: 'v2', designs: json.designs.length, notes: (json.notes || []).length, revisions: json.designs.reduce((a, d) => a + ((d && d.revisions) || []).length, 0), photos: json.designs.reduce((a, d) => a + ((d && d.photos) || []).length, 0), exported: json.saved };
  return null;
}

// Merge a backup into this device. Records with the same id are replaced by the backup's copy.
export async function importAll(json) {
  const info = inspect(json);
  if (!info) throw new Error('not-a-backup');
  if (info.kind === 'v2') return { kind: 'v2', report: await importV2(json) };
  await db.putMany('designs', (json.designs || []).map(migrate));
  for (const s of ['revisions', 'assets', 'notes', 'library']) if (Array.isArray(json[s])) await db.putMany(s, json[s]);
  if (json.standards) await db.kvSet('standards', json.standards);
  if (json.settings) {
    const keep = state.settings.apiKey;
    const s = Object.assign({}, json.settings); if (keep) s.apiKey = keep;
    await db.kvSet('settings', s);
  }
  await reload();
  return { kind: 'v3', report: info };
}

export async function resetAll() {
  for (const s of db.STORES) await db.clear(s);
  await reload();
}
