import seed from '../content/catalog.json' with {type:'json'};
import { today } from '../public/core.js';
import { approvedStaticMedia, imagePaths, mediaPermissions, publicMediaCatalog } from '../src/media.mjs';

export const cloudPhotoPattern = /^\/media\/opplastet-[a-f0-9]{24}\.(?:webp|png|jpg)$/;
export const initialRevision = 'seed';
const seedImages = new Set([...approvedStaticMedia,...imagePaths(seed)]);
let publicSeed;

// Draft and published snapshots can share a D1 row. Keep the storage budget per snapshot.
const snapshotLimit = 995_000;

async function encodeCatalog(data) {
  const json = JSON.stringify(data);
  const bytes = new TextEncoder().encode(json);
  if (bytes.byteLength <= snapshotLimit) return json;
  const stream = new Response(bytes).body.pipeThrough(new CompressionStream('gzip'));
  const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
  if (compressed.byteLength > snapshotLimit) throw Object.assign(new Error('Katalogen er for stor til å lagres.'),{status:413});
  return compressed;
}

async function decodeCatalog(value) {
  if (typeof value === 'string') return JSON.parse(value);
  const stream = new Response(new Uint8Array(value)).body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).json();
}

export async function loadLive(db) {
  // Keep the bundled catalog stable so repeated requests can reuse its search index.
  if (!db) return publicSeed ??= publicMediaCatalog(seed,approvedStaticMedia);
  const row = await db.prepare('SELECT live_catalog, last_published FROM guide_state WHERE id = 1').first();
  const data = row?.live_catalog ? await decodeCatalog(row.live_catalog) : seed;
  if (row?.live_catalog && row.last_published) data.publishedAt = row.last_published;
  const uploads = await matchingUploads(db,imagePaths(data));
  const publicImages = new Set([...approvedStaticMedia,...uploads.filter(row=>mediaPermissions.includes(row.permission)).map(row=>row.path)]);
  return publicMediaCatalog(data,publicImages);
}

export async function loadEditor(db) {
  const row = await db.prepare('SELECT revision, draft_catalog, live_catalog, last_published FROM guide_state WHERE id = 1').first();
  const draft = row?.draft_catalog;
  const live = row?.live_catalog;
  return {
    data: draft || live ? await decodeCatalog(draft || live) : seed,
    draft: !!draft,
    revision: row?.revision || initialRevision,
    lastPublished:row?.last_published || null
  };
}

export async function updateEditor(db, expected, data, publish) {
  if (typeof expected !== 'string' || !expected) return null;
  const now = new Date().toISOString();
  const content = publish ? {...data,updated:today(),publishedAt:now} : data;
  const serialized = await encodeCatalog(content);
  const revision = crypto.randomUUID();
  const result = await db.prepare(
    'INSERT INTO guide_state (id, revision, draft_catalog, live_catalog, last_published) '+
    'SELECT 1, ?1, ?2, ?3, ?4 WHERE ?5 = ?6 OR EXISTS (SELECT 1 FROM guide_state WHERE id = 1) '+
    'ON CONFLICT(id) DO UPDATE SET revision = excluded.revision, draft_catalog = excluded.draft_catalog, '+
    'live_catalog = COALESCE(excluded.live_catalog, guide_state.live_catalog), '+
    'last_published = COALESCE(excluded.last_published, guide_state.last_published) WHERE guide_state.revision = ?5'
  ).bind(revision,publish?null:serialized,publish?serialized:null,publish?now:null,expected,initialRevision).run();
  if (!result.meta.changes) return null;
  return {data:content,draft:!publish,revision,lastPublished:publish?now:null};
}

export async function availableImages(db, data) {
  const cars = Array.isArray(data?.cars) ? data.cars : [];
  const articles = Array.isArray(data?.articles) ? data.articles : [];
  const rows = await matchingUploads(db,[...cars,...articles].map(item=>item?.image));
  return new Set([...seedImages,...rows.map(row=>row.path)]);
}

async function matchingUploads(db, paths) {
  const selected = [...new Set(paths.filter(path=>typeof path==='string' && cloudPhotoPattern.test(path)))];
  if (!selected.length) return [];
  const rows = await db.prepare('SELECT path, permission FROM guide_images WHERE path IN (SELECT value FROM json_each(?))')
    .bind(JSON.stringify(selected)).all();
  return rows.results;
}
