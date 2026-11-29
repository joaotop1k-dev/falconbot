// Pagina publica de uma Tela (/t/<slug>): busca os dados no Supabase, conta a visita e devolve o HTML pronto.
import { renderTela } from '../tela-render.js';
export const config = { runtime: 'edge' };
const SUPABASE = 'https://rfecpzzumlwaydbhopgu.supabase.co';
const naoEncontrada = () => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Página não encontrada</title><body style="font-family:system-ui;background:#07050d;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center"><div><h1 style="margin:0 0 8px">Página não encontrada</h1><p style="color:#a79fb8;margin:0">Este endereço não existe ou ainda não foi publicado.</p></div>', { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
// Trafego automatico: nao conta como visita e, se o dono ligou a Protecao do presell, recebe uma pagina de acesso indisponivel.
// Verificadores de plataformas de anuncio e previas de link NUNCA sao bloqueados: veem exatamente a pagina do publico.
const PERMITIDOS = /facebookexternalhit|facebot|meta-externalagent|meta-externalfetcher|googlebot|adsbot-google|mediapartners-google|google-adwords|google-inspectiontool|bingbot|adidxbot|twitterbot|telegrambot|whatsapp|slackbot|linkedinbot|pinterest|tiktok|bytespider|applebot|discordbot|skypeuripreview|viber|snapchat/i;
const AUTOMACAO = /headless|phantomjs|puppeteer|playwright|selenium|webdriver|curl\/|wget\/|python-requests|python-urllib|aiohttp|scrapy|httpclient|go-http-client|libwww|node-fetch|axios\/|postmanruntime|crawler|spider|scraper|uptime|pingdom|gtmetrix|lighthouse|\bbot\b/i;
function ehAutomacao(req) {
  const ua = req.headers.get('user-agent') || '';
  if (!ua) return true;
  if (PERMITIDOS.test(ua)) return false;
  return AUTOMACAO.test(ua);
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bloqueada = (msg) => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Acesso indisponível</title><body style="font-family:system-ui;background:#07050d;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center"><p style="color:#a79fb8;margin:0">' + esc(msg || 'Acesso indisponível') + '</p>', { status: 403, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
export default async function handler(req) {
  const u = new URL(req.url);
  const slug = (u.searchParams.get('s') || '').trim().toLowerCase();
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return naoEncontrada();
  const auto = ehAutomacao(req);
  try {
    const r = await fetch(SUPABASE + '/functions/v1/tela?' + (auto ? '' : 'visita=1&') + 's=' + encodeURIComponent(slug), { headers: { 'x-geo-key': process.env.GEO_KEY || '' } });
    if (!r.ok) return naoEncontrada();
    const dados = await r.json();
    const prot = dados && dados.config && dados.config.tipo === 'presell' && dados.config.presell ? dados.config.presell.protecao : null;
    if (auto && prot && prot.ativo === true) return bloqueada(typeof prot.mensagem === 'string' ? prot.mensagem.slice(0, 120) : '');
    const pais = (req.headers.get('x-vercel-ip-country') || '').toUpperCase().slice(0, 2);
    const lang = ((req.headers.get('accept-language') || '').split(',')[0] || '').slice(0, 2).toLowerCase();
    const params = {};
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'codigo']) { const v = u.searchParams.get(k); if (v) params[k] = v.slice(0, 80); }
    const html = renderTela(dados, { base: u.origin, pais, lang, params });
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
  } catch (e) {
    return new Response('Erro temporario, tente de novo', { status: 502 });
  }
}
