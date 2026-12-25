// Fotos e videos das paginas publicas (/midia/<dono>/<arquivo>): busca uma vez no Supabase e deixa guardado na CDN da Vercel.
// Sem isto cada visita baixa o arquivo de novo do Supabase e estoura o limite de trafego de todo mundo.
// O nome do arquivo e unico e nunca muda de conteudo, por isso pode ficar guardado por 1 ano.
export const config = { runtime: 'edge' };
const ORIGEM = 'https://rfecpzzumlwaydbhopgu.supabase.co/storage/v1/object/public/midias/';
const LIMITE = 10 * 1024 * 1024; // acima disto a CDN nao guarda
const nada = () => new Response('Arquivo nao encontrado', { status: 404, headers: { 'cache-control': 'public, max-age=0, s-maxage=60' } });
export default async function handler(req) {
  const p = new URL(req.url).searchParams.get('p') || '';
  if (!/^[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,160}$/i.test(p) || p.includes('..')) return nada();
  let r;
  try { r = await fetch(ORIGEM + p); } catch (e) { return new Response('Erro temporario', { status: 502, headers: { 'cache-control': 'no-store' } }); }
  if (!r.ok) return r.status >= 500 ? new Response('Erro temporario', { status: 502, headers: { 'cache-control': 'no-store' } }) : nada();
  const tipo = r.headers.get('content-type') || '', tam = Number(r.headers.get('content-length') || 0);
  if (!/^(image|video)\//.test(tipo) || /svg/.test(tipo)) return nada();
  if (tam > LIMITE) return new Response(null, { status: 302, headers: { location: ORIGEM + p, 'cache-control': 'public, max-age=3600, s-maxage=86400' } });
  const h = { 'content-type': tipo, 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=2592000, s-maxage=31536000', 'x-content-type-options': 'nosniff' };
  if (tam) h['content-length'] = String(tam);
  return new Response(r.body, { status: 200, headers: h });
}
