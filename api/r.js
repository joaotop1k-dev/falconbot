// Link de rastreio com localizacao: le pais/estado/cidade que a Vercel ja entrega no cabecalho
// (nunca o IP), registra no Supabase e redireciona para o bot.
export const config = { runtime: 'edge' };
const SUPABASE = 'https://rfecpzzumlwaydbhopgu.supabase.co';
export default async function handler(req) {
  const u = new URL(req.url);
  const slug = (u.searchParams.get('l') || '').trim().slice(0, 64);
  if (!slug) return new Response('Link nao encontrado', { status: 404 });
  const h = req.headers;
  let cidade = '';
  try { cidade = decodeURIComponent(h.get('x-vercel-ip-city') || ''); } catch (e) {}
  const q = new URLSearchParams({
    l: slug, json: '1', cidade,
    pais: h.get('x-vercel-ip-country') || '',
    uf: h.get('x-vercel-ip-country-region') || '',
  });
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'codigo']) { const v = u.searchParams.get(k); if (v) q.set(k, v.slice(0, 80)); }
  try {
    const r = await fetch(SUPABASE + '/functions/v1/r?' + q.toString(), { headers: { 'x-geo-key': process.env.GEO_KEY || '' } });
    if (!r.ok) return new Response('Link nao encontrado', { status: 404 });
    const j = await r.json();
    if (!j || !/^https:\/\/t\.me\//.test(j.to || '')) return new Response('Link nao encontrado', { status: 404 });
    return new Response(null, { status: 302, headers: { Location: j.to, 'Cache-Control': 'no-store' } });
  } catch (e) {
    return new Response('Erro temporario, tente de novo', { status: 502 });
  }
}
