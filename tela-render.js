// Renderizador da pagina publica das Telas. Mesma funcao para o servidor (/api/t, na Vercel) e para a previa do painel.
// Tudo que vem do dono da tela passa por escape; links e imagens so valem em https.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const https = (u) => { try { const x = new URL(String(u || '').trim()); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
const corHex = (c, pad) => (/^#[0-9a-fA-F]{6}$/.test(c || '') ? c : pad);
const brl = (n) => 'R$ ' + Number(n || 0).toFixed(2).replace('.', ',');
const inteiro = (v) => { const n = parseInt(String(v ?? '').replace(/\D/g, ''), 10); return Number.isFinite(n) ? n : 0; };
const compacto = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1).replace('.0', '') + 'k' : String(n));

const ICONES = {
  fotos: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  videos: '<rect x="2" y="2" width="20" height="20" rx="2.2"/><path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5"/>',
  bloqueados: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  curtidas: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
};
const NOMES_CONTADOR = { fotos: 'Fotos', videos: 'Vídeos', bloqueados: 'Bloqueados', curtidas: 'Curtidas' };

const SCRIPT_META = (id) => `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src='https://connect.facebook.net/en_US/fbevents.js';s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script');fbq('init','${id}');fbq('track','PageView');`;
const SCRIPT_TIKTOK = (id) => `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${id}');ttq.page();}(window,document,'ttq');`;
const SCRIPT_CLIQUE = `document.addEventListener('click',function(e){var a=e.target.closest('[data-cta]');if(!a)return;e.preventDefault();var u=a.href;try{if(window.fbq)fbq('track','InitiateCheckout');if(window.ttq)ttq.track('ClickButton')}catch(x){}setTimeout(function(){location.href=u},220)});`;

export function renderTela(d, op = {}) {
  const c = d.config || {};
  const p = c.perfil || {};
  const est = c.estilo || {};
  const cont = c.contadores || {};
  const claro = est.tema === 'claro';
  const acento = corHex(est.cor, '#8b5cf6');
  const foto = https(p.foto);
  const banner = https(p.banner);
  const preview = !!op.preview;
  const href = preview ? '#' : (op.base || '') + '/api/r?l=' + encodeURIComponent(d.cta || '');
  const nome = String(p.nome || d.nome || 'Seu nome').slice(0, 80);
  const usuario = String(p.usuario || '').replace(/^@+/, '').slice(0, 40);
  const inicial = esc((nome.trim()[0] || 'N').toUpperCase());

  const planos = (d.planos || []).map((pl, i) => `
      <a class="plano${pl.destaque ? ' dest' : ''}" data-cta href="${esc(href)}">
        ${pl.destaque ? '<span class="sel">Mais escolhido</span>' : ''}
        <span class="pl-nome">${esc(pl.rotulo || pl.name)}</span>
        <b>${esc(brl(pl.price))}</b>
      </a>`).join('');
  const semPlanos = !planos ? `<a class="plano dest" data-cta href="${esc(href)}"><span class="pl-nome">${esc(c.botao || 'Quero entrar')}</span><b>→</b></a>` : '';

  const NOMES_REDE = { instagram: 'Instagram', tiktok: 'TikTok', x: 'X', facebook: 'Facebook' };
  const redes = Object.keys(NOMES_REDE).map((k) => ({ titulo: NOMES_REDE[k], url: c.redes?.[k] }));
  const links = [...redes, ...(Array.isArray(c.links) ? c.links : [])].slice(0, 12).map((l) => {
    const u = https(l?.url);
    const t = String(l?.titulo || '').trim().slice(0, 60);
    return u && t ? `<a class="link" href="${esc(u)}" target="_blank" rel="noopener noreferrer"><span>${esc(t)}</span><i>↗</i></a>` : '';
  }).join('');

  const contadores = cont.mostrar
    ? ['fotos', 'videos', 'bloqueados', 'curtidas'].filter((k) => cont[k] !== undefined && cont[k] !== '').map((k) =>
        `<span class="ct" title="${NOMES_CONTADOR[k]}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONES[k]}</svg>${esc(compacto(inteiro(cont[k])))}</span>`).join('')
    : '';

  const metaId = /^\d{8,20}$/.test(String(c.pixel?.meta || '').trim()) ? String(c.pixel.meta).trim() : '';
  const ttId = /^[A-Za-z0-9]{8,30}$/.test(String(c.pixel?.tiktok || '').trim()) ? String(c.pixel.tiktok).trim() : '';
  const scripts = preview ? '' : `<script>${metaId ? SCRIPT_META(metaId) : ''}${ttId ? SCRIPT_TIKTOK(ttId) : ''}${SCRIPT_CLIQUE}</script>${metaId ? `<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${metaId}&ev=PageView&noscript=1"/></noscript>` : ''}`;

  const tema = claro
    ? '--bg:#f8f5f0;--card:#ffffff;--txt:#1a2233;--mut:#6b7385;--bor:rgba(26,34,51,.10);--soft:#efe8dd;--tela:#f3ede3'
    : '--bg:#07050d;--card:#100c1a;--txt:#ffffff;--mut:#a79fb8;--bor:rgba(255,255,255,.12);--soft:rgba(255,255,255,.06);--tela:#171126';

  const css = `
*{box-sizing:border-box}html,body{margin:0}
body{${tema};--ac:${acento};background:var(--bg);color:var(--txt);font-family:Poppins,Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased;min-height:100vh}
.pag{max-width:480px;margin:0 auto;padding:0 0 40px}
.barra{height:56px;display:grid;place-items:center;font-weight:600;font-size:19px;letter-spacing:-.3px;border-bottom:1px solid var(--bor);background:var(--card);padding:0 16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cartao{position:relative;margin:14px 14px 0;background:var(--card);border:1px solid var(--bor);border-radius:24px;overflow:hidden;padding-bottom:18px}
.ban{height:76px;background:${banner ? `url("${esc(banner)}") center/cover` : 'var(--soft)'}}
.corpo{padding:0 16px}
.av{width:80px;height:80px;border-radius:50%;margin-top:-40px;border:4px solid var(--card);background:var(--soft);display:grid;place-items:center;font-size:32px;font-weight:400;overflow:hidden;flex:0 0 auto}
.av img{width:100%;height:100%;object-fit:cover;display:block}
.topo{display:flex;align-items:flex-end;justify-content:space-between;gap:10px}
.cts{display:flex;gap:12px;flex-wrap:wrap;justify-content:flex-end;color:var(--mut);font-size:12.5px;padding:10px 0 0}
.ct{display:inline-flex;align-items:center;gap:5px}
h1{margin:10px 0 0;font-size:20px;line-height:1.2;font-weight:700;letter-spacing:-.4px}
.usr{margin:2px 0 0;color:var(--mut);font-size:14px}
.bio{margin:10px 0 0;opacity:.88;font-size:14px;line-height:1.55;white-space:pre-line}
h2{margin:18px 0 8px;font-size:15px;font-weight:700}
.plano{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 22px;margin-bottom:10px;border-radius:999px;background:var(--ac);color:#fff;text-decoration:none;font-weight:500;font-size:15px;transition:transform .15s,filter .15s}
.plano:hover{transform:translateY(-1px);filter:brightness(1.06)}
.plano.dest{box-shadow:0 0 0 3px color-mix(in srgb,var(--ac) 30%,transparent)}
.pl-nome{display:flex;flex-direction:column;line-height:1.2}
.pl-nome small{font-weight:500;font-size:11px;opacity:.85;margin-top:2px}
.plano b{font-weight:600;font-size:15px;white-space:nowrap}
.sel{position:absolute;top:-9px;left:18px;background:#fff;color:#111;font-size:9.5px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;padding:2px 9px;border-radius:99px;box-shadow:0 1px 4px rgba(0,0,0,.15)}
.link{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px 16px;margin-bottom:8px;border:1px solid var(--bor);background:var(--soft);border-radius:14px;color:var(--txt);text-decoration:none;font-size:14px;font-weight:500}
.link i{font-style:normal;color:var(--mut)}
.rod{margin:14px 0 0;text-align:center;color:var(--mut);font-size:12.5px;line-height:1.5}
.abas{display:grid;grid-template-columns:1fr 1fr;margin:14px 14px 0;background:var(--card);border:1px solid var(--bor);border-radius:18px;overflow:hidden}.aba svg{flex:0 0 auto}
.aba{display:flex;align-items:center;justify-content:center;gap:10px;padding:15px 8px;font-size:15px;font-weight:500;color:var(--mut);border-bottom:2px solid transparent}
.aba.on{color:var(--txt);border-bottom-color:var(--ac)}
.post{margin:14px 14px 0;background:var(--card);border:1px solid var(--bor);border-radius:20px;overflow:hidden}
.post-top{display:flex;align-items:center;gap:12px;padding:14px 16px}
.post-top .av{width:46px;height:46px;border:0;font-size:18px;margin:0}
.post-top>div:not(.av){flex:1;min-width:0;line-height:1.25;font-size:14px;font-weight:600}
.post-top small{display:block;color:var(--mut);font-weight:400;font-size:13px}
.post-top i{font-style:normal;color:var(--mut);font-size:20px;letter-spacing:1px}
.trava{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;min-height:200px;background:var(--tela);color:var(--mut);text-decoration:none}
.trava .ct{font-size:12px}
.trava-ct{display:flex;gap:10px}
.by{margin:18px 0 0;text-align:center;color:var(--mut);opacity:.6;font-size:11px}`;
  const titulo = esc(nome);
  const og = foto ? `<meta property="og:image" content="${esc(foto)}">` : '';
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${titulo}</title><meta property="og:title" content="${titulo}"><meta property="og:description" content="${esc(String(p.bio || '').slice(0, 140))}">${og}
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet"><meta name="robots" content="index,follow"><meta name="theme-color" content="${claro ? '#f4f2f8' : '#07050d'}"><style>${css}</style></head>
<body><div class="pag"><div class="barra">${titulo}</div>
<div class="cartao"><div class="ban"></div><div class="corpo"><div class="topo"><div class="av">${foto ? `<img src="${esc(foto)}" alt="">` : inicial}</div><div class="cts">${contadores}</div></div>
<h1>${titulo}</h1>${usuario ? `<p class="usr">@${esc(usuario)}</p>` : ''}${p.bio ? `<p class="bio">${esc(p.bio)}</p>` : ''}
<h2>${esc(c.textos?.planos || 'Assinaturas')}</h2>${planos}${semPlanos}
${links ? `<h2>${esc(c.textos?.links || 'Links')}</h2>${links}` : ''}
${c.rodape ? `<p class="rod">${esc(c.rodape)}</p>` : ''}</div></div>
${cont.mostrar ? `<div class="abas"><div class="aba on"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 19h4"/></svg>${inteiro(cont.fotos)} Postagens</div><div class="aba"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2.5"/><path d="m3 9 18-3M7.5 4.8 9 8M13 3.8 14.5 7"/><path d="m10.5 13 4.5 2.5-4.5 2.5z"/></svg>${inteiro(cont.videos)} Mídias</div></div>
<div class="post"><div class="post-top"><div class="av">${foto ? `<img src="${esc(foto)}" alt="">` : inicial}</div><div>${titulo}${usuario ? `<small>@${esc(usuario)}</small>` : ''}</div><i>&#8942;</i></div>
<a class="trava" data-cta href="${esc(href)}"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONES.bloqueados}</svg><span class="trava-ct">${contadores}</span></a></div>` : ''}
<p class="by">Feito com FalconBot</p></div>${scripts}</body></html>`;
}
