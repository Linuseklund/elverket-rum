// Inbyggda miljöer som admin har tagit bort från listan (filerna ligger kvar och kan visas igen).
import { list, put } from '@vercel/blob';
import { readRole, json } from '../lib/auth.js';
const KEY = 'config/hidden.json';

async function load() {
  const r = await list({ prefix: KEY });
  const b = r.blobs.find(x => x.pathname === KEY);
  if (!b) return [];
  try { const res = await fetch(b.url + '?v=' + new Date(b.uploadedAt).getTime(), { cache: 'no-store' }); const d = await res.json(); return Array.isArray(d.hidden) ? d.hidden : []; } catch (e) { return []; }
}
export async function GET(request) {
  if (!(await readRole(request))) return json({ error: 'inte inloggad' }, 401);
  return json({ hidden: await load() });
}
export async function POST(request) {
  if ((await readRole(request)) !== 'admin') return json({ error: 'kräver adminlösenord' }, 403);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'fel format' }, 400); }
  const id = String(b.id || '');
  if (!/^[a-z0-9-]{1,80}$/.test(id)) return json({ error: 'fel id' }, 400);
  const set = new Set(await load());
  if (b.hidden) set.add(id); else set.delete(id);
  const hidden = [...set];
  await put(KEY, JSON.stringify({ hidden }), { access: 'public', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60 });
  return json({ hidden });
}
