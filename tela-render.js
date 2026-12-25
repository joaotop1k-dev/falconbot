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
const REDES = {
  instagram: { nome: 'Instagram', base: 'https://www.instagram.com/', hosts: ['instagram.com'], svg: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/></svg>' },
  tiktok: { nome: 'TikTok', base: 'https://www.tiktok.com/@', hosts: ['tiktok.com'], svg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>' },
  x: { nome: 'X', base: 'https://x.com/', hosts: ['x.com', 'twitter.com'], svg: '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>' },
  facebook: { nome: 'Facebook', base: 'https://www.facebook.com/', hosts: ['facebook.com'], svg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-.95.4-1.7 1.8-1.7h1.6V3.8c-.3 0-1.3-.1-2.4-.1-2.5 0-4.1 1.5-4.1 4.2v2.6H7.6v3.3h2.8V22z"/></svg>' },
  youtube: { nome: 'YouTube', base: 'https://www.youtube.com/@', hosts: ['youtube.com'], svg: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor"/></svg>' },
  telegram: { nome: 'Telegram', base: 'https://t.me/', hosts: ['t.me'], svg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m22 3-20 8 7 2.5L12 21l3.5-5.5L20 19z"/><path d="m9 13.5 8-6"/></svg>' },
};
// aceita só o usuário (com ou sem @) ou o endereço completo da própria rede; devolve o link seguro ou ''
function urlRede(k, v) {
  const r = REDES[k]; v = String(v || '').trim();
  if (!r || !v) return '';
  if (/^https:\/\//i.test(v)) {
    try { const u = new URL(v); const h = u.hostname.replace(/^www\./, ''); return r.hosts.includes(h) ? u.href : ''; } catch { return ''; }
  }
  const h = v.replace(/^@/, '');
  return /^[A-Za-z0-9._-]{1,60}$/.test(h) ? r.base + h : '';
}
const PARAMS_OK = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'codigo'];
// link rastreado do botao; repassa a origem da campanha (utm_*, codigo de venda) que veio na URL da pagina
function ctaUrl(d, op) {
  const p = op.params || {}; let q = '';
  for (const k of PARAMS_OK) { const v = String(p[k] || '').slice(0, 80); if (v) q += '&' + k + '=' + encodeURIComponent(v); }
  return (op.base || '') + '/api/r?l=' + encodeURIComponent(d.cta || '') + q;
}
// o vídeo de prévia só baixa quando está chegando na tela, e para quando sai dela
// Fotos e videos enviados pelo painel saem pela CDN do site (/midia/...), que guarda o arquivo, em vez de baixar do Supabase a cada visita.
const ORIGEM_MIDIA = 'https://rfecpzzumlwaydbhopgu.supabase.co/storage/v1/object/public/midias/';
const RE_FOTO_MIDIA = new RegExp(ORIGEM_MIDIA.replace(/[.]/g, '\\.') + '([0-9a-f-]{36}/[A-Za-z0-9_-]+\\.(?:jpe?g|png|webp|gif|avif|bmp))(?![A-Za-z0-9._/-])', 'g');
// Android e computador tocam direto da CDN, enquanto baixa. A CDN nao entrega em partes e o iPhone so toca assim: nele a pagina baixa e toca do proprio aparelho. Se falhar, usa o endereco original.
const JS_VIDEO = `function fbVid(v,u,ok){var o=${JSON.stringify(ORIGEM_MIDIA)},p=u.split('#');function d(){v.src=u;ok()}if(p[0].indexOf(o)!==0||!window.fetch||!window.URL)return d();var n=navigator.userAgent;if(!/iP(hone|ad|od)/.test(n)&&(/Chrom|Android|Firefox/.test(n)||!/Safari/.test(n))){v.onerror=function(){v.onerror=null;d()};v.src='/midia/'+u.slice(o.length);return ok()}fetch('/midia/'+p[0].slice(o.length),{redirect:'manual'}).then(function(r){if(!r.ok||!/^video/.test(r.headers.get('content-type')||''))throw 0;return r.blob()}).then(function(b){v.onerror=function(){v.onerror=null;d()};v.src=URL.createObjectURL(b)+(p[1]?'#'+p[1]:'');ok()}).catch(d)}`;
const SCRIPT_VIDEO = `${JS_VIDEO}(function(){var v=document.currentScript.previousElementSibling,vis=false,foi=false;function t(){if(!vis||!v.src)return;var p=v.play();if(p&&p.catch)p.catch(function(){});}function l(){vis=true;if(foi)return t();foi=true;fbVid(v,v.getAttribute('data-src'),t);}if(!('IntersectionObserver' in window)){l();return;}new IntersectionObserver(function(e){if(e[e.length-1].isIntersecting)l();else{vis=false;if(v.src)v.pause();}},{rootMargin:'150px'}).observe(v);})();`;
const NOMES_CONTADOR = { fotos: 'Fotos', videos: 'Vídeos', bloqueados: 'Bloqueados', curtidas: 'Curtidas' };

const SCRIPT_META = (id) => `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src='https://connect.facebook.net/en_US/fbevents.js';s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script');fbq('init','${id}');fbq('track','PageView');`;
const SCRIPT_TIKTOK = (id) => `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${id}');ttq.page();}(window,document,'ttq');`;
const SCRIPT_CLIQUE = `document.addEventListener('click',function(e){var x=e.target.closest('[data-px]');if(x){try{if(window.fbq)fbq('track','InitiateCheckout');if(window.ttq)ttq.track('ClickButton')}catch(y){}return;}var a=e.target.closest('[data-cta]');if(!a||a.hasAttribute('data-plano'))return;e.preventDefault();var u=a.href;try{if(window.fbq)fbq('track','InitiateCheckout');if(window.ttq)ttq.track('ClickButton')}catch(x){}setTimeout(function(){location.href=u},220)});`;

// extras do pagamento (order bump e, se o dono ligou "na página", upsell e downsell); valor cobrado é recalculado no servidor
function listaExtras(d) {
  const arr = Array.isArray(d.extras) && d.extras.length ? d.extras : (d.bump ? [{ ...d.bump, tipo: 'bump' }] : []);
  const vistos = new Set();
  const out = [];
  for (const x of arr) {
    if (!x || typeof x.plan_id !== 'string') continue;
    const tipo = ['bump', 'upsell', 'downsell'].includes(x.tipo) ? x.tipo : 'bump';
    if (vistos.has(tipo)) continue;
    vistos.add(tipo);
    out.push({
      tipo, plan_id: x.plan_id, nome: String(x.nome || ''), preco: Number(x.preco), texto: String(x.texto || '').slice(0, 300),
      original: Number(x.preco_original) || 0, desc: Math.min(90, Math.max(0, parseInt(x.desconto, 10) || 0)), selo: String(x.selo || '').slice(0, 20),
    });
  }
  return out.slice(0, 3);
}

const SCRIPT_CK = String.raw`(function(){
var D=window.__T;if(!D||!D.planos||!D.planos.length)return;
var ov=document.getElementById('ck'),bd=document.getElementById('ck-body');
var EX=(D.extras&&D.extras.length)?D.extras:[];
var st={plano:null,ex:{},pix:null,timer:null,busy:false,cupom:'',totalCupom:null};
function brl(n){return 'R$ '+Number(n).toFixed(2).replace('.',',');}
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function pixel(){try{if(window.fbq)fbq('track','InitiateCheckout');if(window.ttq)ttq.track('ClickButton');}catch(x){}}
function exVis(){var r=[];for(var i=0;i<EX.length;i++){if(EX[i].plan_id!==st.plano.id)r.push(EX[i]);}return r;}
function exSel(){var r=[],v=exVis();for(var i=0;i<v.length;i++){if(st.ex[v[i].tipo])r.push(v[i]);}return r;}
function exTipos(){var r=[],s=exSel();for(var i=0;i<s.length;i++)r.push(s[i].tipo);return r;}
function total(){var t=Number(st.plano.price),s=exSel();for(var i=0;i<s.length;i++)t+=Number(s[i].preco);t=Math.round(t*100)/100;if(st.cupom&&st.totalCupom!=null)return st.totalCupom;return t;}
function limpa(){if(st.timer){clearTimeout(st.timer);st.timer=null;}}
/* o popup "Espera um minuto" pode já estar aberto (timer) quando o pagamento abre: fecha para não ficar por cima */
function semPopup(){var pp=document.getElementById('pp');if(pp)pp.classList.remove('on');}
function fecha(){limpa();ov.classList.remove('on');document.body.style.overflow='';
  /* fechou com o PIX aberto: ele fica na barrinha e a página continua conferindo o pagamento */
  var x=st.pix;st.pix=null;st.plano=null;if(x&&!st.pago)vigia(x.checkout_id,x);}
function abre(id){
  var p=null;for(var i=0;i<D.planos.length;i++){if(D.planos[i].id===id)p=D.planos[i];}
  if(!p)return;st.plano=p;st.pago=false;st.ex={};st.pix=null;st.cupom='';st.totalCupom=null;limpa();barra(null);form();
  semPopup();ov.classList.add('on');document.body.style.overflow='hidden';ov.scrollTop=0;
}
function topo(){
  var w=el('div','ck-topo');
  var b=el('div','ck-ban');if(D.banner){b.style.backgroundImage='url("'+D.banner+'")';}
  var x=el('button','ck-x','×');x.type='button';x.setAttribute('aria-label','Fechar');x.onclick=fecha;b.appendChild(x);
  var l=el('div','ck-id');var av=el('div','ck-av');
  if(D.foto){var im=el('img');im.src=D.foto;im.alt='';av.appendChild(im);}else{av.textContent=D.inicial;}
  var tx=el('div','ck-nm');tx.appendChild(el('b',null,D.nome));if(D.usuario)tx.appendChild(el('span',null,'@'+D.usuario));
  l.appendChild(av);l.appendChild(tx);w.appendChild(b);w.appendChild(l);return w;
}
function form(){var reaplica,atRes;
  bd.innerHTML='';bd.appendChild(topo());
  var c=el('div','ck-c');
  c.appendChild(el('h3','ck-h','Benefícios exclusivos'));
  var ul=el('ul','ck-ben');for(var i=0;i<D.beneficios.length;i++){ul.appendChild(el('li',null,D.beneficios[i]));}c.appendChild(ul);
  var nomeP=el('p','ck-plano',(st.plano.rotulo||st.plano.name)+(st.plano.dias>0?' \u00b7 '+st.plano.dias+(st.plano.dias===1?' dia':' dias')+' de acesso':''));c.appendChild(nomeP);
  var preco=el('p','ck-preco',brl(total()));preco.id='ck-preco';c.appendChild(preco);
  var comp=el('p','ck-comp');c.appendChild(comp);
  var vis=exVis();
  if(vis.length){
    c.appendChild(el('h3','ck-h','Aproveite também'));
    var mkCard=function(x){
      var lb=el('label','ck-bump');var cb=el('input');cb.type='checkbox';cb.onchange=function(){st.ex[x.tipo]=cb.checked;if(st.cupom){reaplica();}else{preco.textContent=brl(total());atRes();}};
      var tb=el('span');var tt=el('b',null,'Adicionar '+x.nome+' por ');var pv=el('span','ck-pv');
      if(x.desc>0&&x.original>x.preco){var rs=el('s','ck-de',brl(x.original));pv.appendChild(rs);pv.appendChild(document.createTextNode(' '));}
      pv.appendChild(document.createTextNode(brl(x.preco)));tt.appendChild(pv);tb.appendChild(tt);
      if(x.selo)lb.appendChild(el('i','ck-tg',x.selo));
      if(x.desc>0)lb.appendChild(el('i','ck-tg ck-of',x.desc+'% OFF'));
      if(x.texto)tb.appendChild(el('small',null,x.texto));
      lb.appendChild(cb);lb.appendChild(tb);c.appendChild(lb);
    };
    for(var vi=0;vi<vis.length;vi++)mkCard(vis[vi]);
  }
  var msgC=el('p','ck-cm');
  function aplica(cod){
    if(D.preview){msgC.className='ck-cm err';msgC.textContent='Pr\u00e9via: cupons s\u00f3 funcionam na p\u00e1gina publicada.';return;}
    msgC.className='ck-cm';msgC.textContent='Conferindo...';
    fetch(D.api+'?action=checkout-cupom',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug:D.slug,plan_id:st.plano.id,extras:exTipos(),cupom:cod})})
    .then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j};});})
    .then(function(x){
      if(!x.ok||!x.j.ok){st.cupom='';st.totalCupom=null;preco.textContent=brl(total());msgC.className='ck-cm err';msgC.textContent=(x.j&&x.j.error)||'Cupom inv\u00e1lido';return;}
      st.cupom=cod;st.totalCupom=x.j.total;preco.textContent=brl(total());msgC.className='ck-cm ok';msgC.textContent='Cupom aplicado: -'+brl(x.j.desconto);
    }).catch(function(){msgC.className='ck-cm err';msgC.textContent='Sem conex\u00e3o. Tente de novo.';});
  }
  reaplica=function(){aplica(st.cupom);};
  var abreC=el('button','ck-mais','Tem um cupom de desconto?');abreC.type='button';
  var linhaC=el('div','ck-cupom');linhaC.style.display='none';abreC.onclick=function(){linhaC.style.display='flex';abreC.style.display='none';inC.focus();};
  var inC=el('input');inC.type='text';inC.placeholder='Cupom de desconto';inC.maxLength=24;inC.autocomplete='off';
  inC.oninput=function(){if(!inC.value.trim()&&st.cupom){st.cupom='';st.totalCupom=null;preco.textContent=brl(total());msgC.className='ck-cm';msgC.textContent='';}};
  var btC=el('button',null,'Aplicar');btC.type='button';btC.onclick=function(){var v=inC.value.trim().toUpperCase();if(v)aplica(v);};
  inC.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();btC.click();}};
  linhaC.appendChild(inC);linhaC.appendChild(btC);
  /* o que entra no valor: plano + extras marcados (+ cupom) */
  atRes=function(){var sl=exSel(),t=[];if(sl.length){t.push((st.plano.rotulo||st.plano.name)+' '+brl(st.plano.price));for(var k=0;k<sl.length;k++)t.push(sl[k].nome+' '+brl(sl[k].preco));}if(st.cupom&&st.totalCupom!=null)t.push('cupom '+st.cupom);comp.textContent=t.join(' + ');};
  try{new MutationObserver(atRes).observe(preco,{childList:true,characterData:true,subtree:true});}catch(x){}
  atRes();
  c.appendChild(el('h3','ck-h','Formas de pagamento'));
  /* só o que funciona de verdade: PIX. Nada de botões de pagamento que não cobram. */
  var op=el('div','ck-op on');op.setAttribute('role','radio');op.setAttribute('aria-checked','true');
  op.appendChild(el('span','ck-op-r'));
  var opt=el('span','ck-op-t');opt.appendChild(el('b',null,'Pix'));opt.appendChild(el('small',null,'Aprovação na hora, direto pelo app do banco'));op.appendChild(opt);
  var ic=el('span','ck-op-i');ic.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v.01M14 21h7v-4"/></svg>';op.appendChild(ic);
  c.appendChild(op);
  c.appendChild(abreC);c.appendChild(linhaC);c.appendChild(msgC);
  var f=el('form','ck-f');f.noValidate=true;
  function campo(rot,nome,tipo,ph,ac){var g=el('div','ck-g');var lab=el('label',null,rot+' ');var s=el('span',null,'*');lab.appendChild(s);var inp=el('input');inp.type=tipo;inp.name=nome;inp.placeholder=ph;inp.autocomplete=ac;inp.maxLength=nome==='email'?120:80;g.appendChild(lab);g.appendChild(inp);f.appendChild(g);return inp;}
  /* sem pedir nome nem e-mail: o PIX sai direto pela API do gateway */
  var er=el('p','ck-erro');er.id='ck-erro';f.appendChild(er);
  var bt=el('button','ck-bt','Gerar PIX');bt.type='submit';f.appendChild(bt);
  f.appendChild(el('p','ck-seg','Pagamento seguro. O acesso é liberado pelo Telegram logo após a confirmação.'));
  f.onsubmit=function(ev){ev.preventDefault();envia(er,bt);};
  /* botão fixo no rodapé da folha: no celular o "Gerar PIX" ficava lá embaixo, depois dos benefícios e extras */
  f.className='ck-f ck-fixo';bd.appendChild(c);bd.appendChild(f);
}
/* o cliente não digita nada: vai um contato genérico, igual ao que o bot já usa no PIX pelo Telegram (tg<id>@telegram.org) */
function anonimo(){var r='';for(var i=0;i<10;i++)r+='abcdefghijklmnopqrstuvwxyz0123456789'.charAt(Math.floor(Math.random()*36));return 'pix'+r+'@telegram.org';}
function envia(er,bt){
  if(st.busy)return;er.textContent='';
  if(D.preview){er.textContent='Prévia: o PIX só é gerado na página publicada.';return;}
  st.busy=true;bt.disabled=true;bt.textContent='Gerando PIX...';var pl=st.plano;
  fetch(D.api+'?action=checkout-create',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug:D.slug,plan_id:st.plano.id,nome:'Cliente',email:anonimo(),extras:exTipos(),cupom:st.cupom||''})})
  .then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j};});})
  .then(function(x){st.busy=false;if(!x.ok||!x.j.ok){bt.disabled=false;bt.textContent='Gerar PIX';er.textContent=(x.j&&x.j.error)||'Não consegui gerar o PIX. Tente de novo.';return;}x.j.plan_id=pl.id;guarda(x.j.checkout_id);/* fechou enquanto gerava: não perde o PIX */if(!ov.classList.contains('on')||st.plano!==pl){vigia(x.j.checkout_id,x.j);return;}st.pix=x.j;pix();})
  .catch(function(){st.busy=false;bt.disabled=false;bt.textContent='Gerar PIX';er.textContent='Sem conexão. Tente de novo.';});
}
function qr(box,x){
  var b64=x.qr;
  if(b64){var im=el('img','ck-qr');im.alt='QR Code do PIX';im.src=/^data:image\//.test(b64)?b64:'data:image/png;base64,'+b64;box.appendChild(im);return;}
  var s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
  s.onload=function(){try{var q=qrcode(0,'M');q.addData(x.copia);q.make();var im=el('img','ck-qr');im.alt='QR Code do PIX';im.src=q.createDataURL(5);box.appendChild(im);}catch(e){}};
  document.head.appendChild(s);
}
/* link que abre o bot e guarda este PIX lá: o bot manda o código, lembra se faltar pagar e libera o acesso */
function linkBot(x){return x.bot&&/^[A-Za-z0-9_]{4,40}$/.test(x.bot)&&x.checkout_id?'https://t.me/'+x.bot+'?start=ck_'+x.checkout_id:'';}
function copiaBt(x,cp){
  var bt=el('button','ck-bt','Copiar código PIX');bt.type='button';
  bt.onclick=function(){function ok(){bt.textContent='Código copiado! Agora pague no banco';setTimeout(function(){bt.textContent='Copiar código PIX';},4000);}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(x.copia).then(ok,function(){cp.select();document.execCommand('copy');ok();});}else{cp.select();document.execCommand('copy');ok();}};
  return bt;
}
function pix(){
  var x=st.pix,vence=x.expira?new Date(x.expira).getTime():0;bd.innerHTML='';bd.appendChild(topo());
  var c=el('div','ck-c');
  c.appendChild(el('h2','ck-pix','Pague com PIX'));
  c.appendChild(el('p','ck-preco',brl(x.amount)));
  var tempo=el('p','ck-tempo');c.appendChild(tempo);
  var cp=el('input','ck-cod');cp.readOnly=true;cp.value=x.copia;cp.setAttribute('aria-label','Código PIX');
  var box=el('div','ck-qrbox');qr(box,x);
  /* no celular ninguém escaneia a própria tela: o botão de copiar vem primeiro */
  var pc=false;try{pc=matchMedia('(pointer:fine)').matches;}catch(e){}
  if(pc){c.appendChild(box);c.appendChild(el('p','ck-ajuda','Abra o app do seu banco, escolha Pix e escaneie o QR Code, ou copie o código abaixo.'));c.appendChild(cp);c.appendChild(copiaBt(x,cp));}
  else{c.appendChild(cp);c.appendChild(copiaBt(x,cp));c.appendChild(el('p','ck-ajuda ck-aj2','Depois de copiar, abra o app do seu banco, escolha Pix Copia e Cola, cole e pague.'));}
  if(D.msgPix)c.appendChild(el('p','ck-msg',D.msgPix));
  var s=el('p','ck-esp','Aguardando o pagamento...');s.id='ck-esp';s.setAttribute('role','status');c.appendChild(s);
  var lk=linkBot(x);
  if(lk){var tb=el('div','ck-tgb');tb.appendChild(el('b',null,'Vai pagar daqui a pouco?'));tb.appendChild(el('span',null,'Guarde este PIX no Telegram. O bot envia o código, te lembra se faltar pagar e libera o acesso por lá.'));
    var ta=el('a','ck-bt ck-bt2','Receber no Telegram');ta.href=lk;/* dentro do Instagram/TikTok a aba nova é bloqueada */if(!/Instagram|FBAN|FBAV|TikTok|musical_ly|Bytedance/i.test(navigator.userAgent)){ta.target='_blank';ta.rel='noopener';}tb.appendChild(ta);c.appendChild(tb);}
  if(!pc){c.appendChild(el('p','ck-ajuda ck-ou','Ou escaneie com outro celular'));c.appendChild(box);}
  bd.appendChild(c);
  limpa();var desde=Date.now();
  function fim(t){limpa();s.textContent=t;tempo.textContent='';if(st.plano&&!c.querySelector('.ck-novo')){var id=st.plano.id,n=el('button','ck-bt ck-novo','Gerar novo PIX');n.type='button';n.onclick=function(){abre(id);};c.insertBefore(n,s.nextSibling);}}
  function relogio(){if(!tempo.isConnected||!vence||st.pix!==x)return;var f=Math.max(0,Math.round((vence-Date.now())/1000));if(f>86400)return;var m=Math.floor(f/60),g=f%60;tempo.textContent=f?'Este PIX vale por mais '+(m>=60?Math.floor(m/60)+' h '+(m%60)+' min':m+':'+(g<10?'0':'')+g):'';if(f)setTimeout(relogio,1000);}
  relogio();
  function conferePix(){
    if(st.pix!==x)return;
    var passou=Date.now()-desde;
    if(passou>1620000&&(!vence||Date.now()>vence)){fim('Tempo esgotado. Gere um novo PIX.');return;}
    fetch(D.api+'?action=checkout-status&c='+encodeURIComponent(x.checkout_id)).then(function(r){return r.json();}).then(function(j){
      if(st.pix!==x)return;
      if(j&&j.pago){limpa();j.ck=x.checkout_id;ok(j);return;}
      if(j&&j.expirado){fim('Este PIX venceu. Gere um novo para continuar.');return;}
      // começa rápido (3s) e vai espaçando: PIX abandonado não fica batendo no servidor a cada 3s por meia hora
      st.timer=setTimeout(conferePix, passou<120000?3000:(passou<600000?8000:15000));
    }).catch(function(){if(st.pix===x)st.timer=setTimeout(conferePix, passou<120000?3000:(passou<600000?8000:15000));});
  }
  st.timer=setTimeout(conferePix, 3000);
}
/* checkout guardado no aparelho: quem sai para o app do banco e volta (a página recarrega) não perde o acesso */
var CHAVE='fb_ck_'+D.slug;
function guarda(id){try{if(id)localStorage.setItem(CHAVE,JSON.stringify({id:id,t:Date.now()}));}catch(x){}}
function esquece(){try{localStorage.removeItem(CHAVE);}catch(x){}}
function acha(id){for(var i=0;i<D.planos.length;i++){if(D.planos[i].id===id)return D.planos[i];}return null;}
/* barrinha no pé da página: o PIX que ficou aberto (Continuar) ou que venceu (Gerar outro) */
function barra(txt,botao,acao){
  var b=document.getElementById('ck-volta');if(b)b.remove();if(!txt)return;
  b=el('div','ck-volta');b.id='ck-volta';b.setAttribute('role','status');b.appendChild(el('span',null,txt));
  var a=el('button',null,botao);a.type='button';a.onclick=acao;b.appendChild(a);
  var f=el('button','ck-volta-x','×');f.type='button';f.setAttribute('aria-label','Fechar aviso');f.onclick=function(){barra(null);st.semBarra=true;};b.appendChild(f);
  document.body.appendChild(b);
}
function continua(x){barra(null);st.plano=acha(x.plan_id)||D.planos[0];st.pix=x;semPopup();ov.classList.add('on');document.body.style.overflow='hidden';ov.scrollTop=0;pix();}
/* confere o PIX guardado com a folha fechada: pago mostra o acesso, pendente fica na barrinha, vencido oferece outro */
var vg=0;
function vigia(id,x){
  var eu=++vg,n=0,desde=Date.now(),mostrou=false;
  function mostra(){if(x&&!mostrou&&!st.semBarra&&!(x.expira&&new Date(x.expira).getTime()<Date.now())){mostrou=true;barra('Seu PIX de '+brl(x.amount)+' está esperando.','Continuar',function(){continua(x);});}}
  function depois(ms){if(eu===vg&&++n<600&&Date.now()-desde<2400000)setTimeout(confere,ms);}
  function confere(){
    if(eu!==vg||st.pix)return;
    if(st.plano){mostrou=false;depois(5000);return;}
    var cod=0;
    fetch(D.api+'?action=checkout-status&c='+encodeURIComponent(id)+(x?'':'&full=1')).then(function(r){cod=r.status;return r.json();}).then(function(j){
      if(eu!==vg||st.pix)return;
      if(j&&j.pago){barra(null);j.retomado=true;j.ck=id;ok(j);return;}
      if(cod===400||cod===404){esquece();barra(null);return;}
      if(st.plano){mostrou=false;depois(5000);return;}
      if(j&&j.expirado){esquece();var pl=acha(j.plan_id||(x&&x.plan_id));if(pl)barra('Seu PIX venceu.','Gerar outro',function(){abre(pl.id);});else barra(null);return;}
      if(!x&&j&&j.copia)x={checkout_id:id,amount:j.amount,copia:j.copia,qr:j.qr,expira:j.expira,bot:j.bot,plan_id:j.plan_id};
      mostra();var p=Date.now()-desde;depois(p<120000?4000:(p<600000?10000:20000));
    }).catch(function(){depois(Date.now()-desde<120000?6000:20000);});
  }
  mostra();if(x)depois(3000);else confere();
}
/* destinos extras da tela de entrega: o servidor só devolve depois que o pagamento foi confirmado */
function destinos(c,lista){
  if(!lista||!lista.length)return;
  var w=el('div','ck-dest');
  for(var i=0;i<lista.length;i++){var a=el('a','ck-bt ck-bt2',lista[i].texto);a.href=lista[i].url;a.target='_blank';a.rel='noopener';w.appendChild(a);}
  c.appendChild(w);
}
/* oferta opcional depois do pagamento: fica ABAIXO do acesso já liberado e nunca bloqueia ele */
function ofertaPos(alvo,ckId,lista){
  if(!lista||!lista.length)return;
  var K='fb_of_'+ckId;try{if(!D.preview&&localStorage.getItem(K))return;}catch(x){}
  var feito=function(){try{if(!D.preview)localStorage.setItem(K,'1');}catch(x){}};
  var cx=el('section','ck-of2');cx.setAttribute('aria-label','Oferta opcional');alvo.appendChild(cx);
  function mostra(i){
    var o=lista[i];cx.innerHTML='';if(!o){feito();cx.remove();return;}
    if(o.selo)cx.appendChild(el('i','ck-of2-s',o.selo));
    cx.appendChild(el('p','ck-of2-a','Opcional. Seu acesso já está liberado.'));
    cx.appendChild(el('h3',null,o.nome));cx.appendChild(el('p','ck-of2-t',o.texto));
    var pr=el('p','ck-of2-p');if(o.original>o.valor){pr.appendChild(el('s',null,brl(o.original)));pr.appendChild(document.createTextNode(' '));}pr.appendChild(el('b',null,brl(o.valor)));cx.appendChild(pr);
    var er=el('p','ck-erro');er.setAttribute('role','alert');
    var b=el('button','ck-bt','Quero levar também');b.type='button';
    b.onclick=function(){
      if(st.abrir){clearTimeout(st.abrir);st.abrir=null;}
      if(D.preview){er.textContent='Prévia: o PIX só é gerado na página publicada.';return;}
      b.disabled=true;b.textContent='Gerando PIX...';er.textContent='';
      fetch(D.api+'?action=checkout-oferta',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({c:ckId,tipo:o.tipo})})
      .then(function(q){return q.json();}).then(function(x){if(!x||!x.ok){b.disabled=false;b.textContent='Quero levar também';er.textContent=(x&&x.error)||'Não consegui gerar o PIX. Tente de novo.';return;}paga(o,x);})
      .catch(function(){b.disabled=false;b.textContent='Quero levar também';er.textContent='Sem conexão. Tente de novo.';});
    };
    var n=el('button','ck-mais','Não, obrigado');n.type='button';n.onclick=function(){mostra(i+1);};
    cx.appendChild(b);cx.appendChild(er);cx.appendChild(n);
  }
  function paga(o,x){
    cx.innerHTML='';cx.appendChild(el('h3',null,o.nome));
    var pr=el('p','ck-of2-p');pr.appendChild(el('b',null,brl(x.amount)));cx.appendChild(pr);
    var q=el('div','ck-qrbox');cx.appendChild(q);qr(q,x);
    var cod=el('input','ck-cod');cod.readOnly=true;cod.value=x.copia;cod.setAttribute('aria-label','Código PIX');cx.appendChild(cod);
    var b=el('button','ck-bt','Copiar código');b.type='button';
    b.onclick=function(){function f(){b.textContent='Código copiado!';setTimeout(function(){b.textContent='Copiar código';},2000);}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(x.copia).then(f,function(){cod.select();document.execCommand('copy');f();});}else{cod.select();document.execCommand('copy');f();}};
    cx.appendChild(b);var e=el('p','ck-esp','Aguardando o pagamento...');e.setAttribute('role','status');cx.appendChild(e);
    var t0=Date.now();(function ve(){
      if(!cx.isConnected)return;var ps=Date.now()-t0;if(ps>1620000){e.textContent='Tempo esgotado. Atualize a página para gerar outro PIX.';return;}
      var dn=function(){setTimeout(ve,ps<120000?3000:10000);};
      fetch(D.api+'?action=checkout-status&c='+encodeURIComponent(x.checkout_id)).then(function(q){return q.json();}).then(function(j){
        if(j&&j.pago){feito();cx.innerHTML='';cx.appendChild(el('h3',null,'Tudo certo!'));cx.appendChild(el('p','ck-of2-t',o.nome+' foi confirmado e chega no mesmo Telegram. Se ainda não abriu, toque no botão de acesso acima.'));return;}
        if(j&&j.expirado){e.textContent='Este PIX expirou. Atualize a página para gerar outro.';return;}dn();
      }).catch(dn);
    })();
  }
  mostra(0);
}
function ok(j){
  limpa();semPopup();barra(null);st.pago=true;bd.innerHTML='';bd.appendChild(topo());
  ov.classList.add('on');document.body.style.overflow='hidden';
  var E=D.entrega||{};
  var c=el('div','ck-c ck-ok');
  c.appendChild(el('div','ck-check','✓'));
  c.appendChild(el('h2','ck-pix',E.titulo||'Pagamento confirmado!'));
  if(E.texto)c.appendChild(el('p','ck-ajuda',E.texto));
  var ph=el('div');
  if(D.preview){destinos(ph,E.destinos);}
  else if(j.ck){fetch(D.api.replace(/flow-engine$/,'tela-entrega')+'?c='+encodeURIComponent(j.ck)).then(function(r){return r.json();}).then(function(x){if(x&&x.pago&&x.destinos&&x.destinos.length)destinos(ph,x.destinos);}).catch(function(){});}
  var tg=j.telegram&&/^https:\/\/t\.me\//.test(j.telegram)?j.telegram:'';
  if(!tg){c.appendChild(el('p','ck-ajuda','Seu acesso chega pelo Telegram.'));c.appendChild(ph);bd.appendChild(c);return;}
  var aviso=el('p','ck-ajuda','Abrindo o Telegram para liberar seu acesso...');c.appendChild(aviso);
  var a=el('a','ck-bt',E.botao||'Acessar no Telegram');a.href=tg;c.appendChild(a);
  var cp=el('button','ck-bt ck-bt2','Copiar link de acesso');cp.type='button';
  cp.onclick=function(){function feito(){cp.textContent='Link copiado!';setTimeout(function(){cp.textContent='Copiar link de acesso';},2000);}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(tg).then(feito,function(){});}else{feito();}};
  c.appendChild(cp);c.appendChild(ph);
  c.appendChild(el('p','ck-seg','Não abriu? Toque em "'+(E.botao||'Acessar no Telegram')+'". No Instagram ou no TikTok, toque nos três pontinhos e escolha "Abrir no navegador". O link vale só para a sua conta do Telegram.'));
  bd.appendChild(c);
  if(D.preview)ofertaPos(c,'previa',D.ofertasPos);
  else if(j.ck)fetch(D.api+'?action=checkout-oferta&c='+encodeURIComponent(j.ck)).then(function(r){return r.json();}).then(function(x){if(x&&x.ofertas&&c.isConnected)ofertaPos(c,j.ck,x.ofertas);}).catch(function(){});
  if(D.preview){aviso.textContent='Prévia da tela de entrega. Na página publicada ela aparece quando o PIX é confirmado.';return;}
  /* abre sozinho: no navegador de dentro do Instagram/TikTok a aba nova costuma ser bloqueada, então vai na mesma aba */
  var g=null;try{g=JSON.parse(localStorage.getItem(CHAVE)||'null');}catch(x){}
  if(g&&g.aberto){aviso.textContent='Toque no botão abaixo para abrir o Telegram. O seu acesso chega por lá.';return;}
  try{if(g){g.aberto=true;localStorage.setItem(CHAVE,JSON.stringify(g));}}catch(x){}
  st.abrir=setTimeout(function(){try{location.href=tg;}catch(x){}},1500);
}
/* ao abrir a página: se este aparelho tem um PIX recente, retoma de onde parou */
(function(){
  if(D.preview)return;var g=null;
  try{g=JSON.parse(localStorage.getItem(CHAVE)||'null');}catch(x){}
  if(!g||!g.id||Date.now()-g.t>24*3600000)return;
  vigia(g.id,null);
})();
ov.addEventListener('click',function(e){if(e.target===ov)fecha();});
if(D.previaEntrega){st.plano=D.planos[0];ok({pago:true,telegram:'https://t.me/'+(D.usuario||'seubot')});}
document.addEventListener('keydown',function(e){if(e.key==='Escape')fecha();});
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('[data-plano]');if(!a)return;
  e.preventDefault();if(!D.preview)pixel();abre(a.getAttribute('data-plano'));
});
})();
`;
const CSS_CK = String.raw`.ck-of2{position:relative;margin:26px 0 4px;padding:20px 18px 10px;border:1px solid var(--bor);border-radius:18px;background:color-mix(in srgb,var(--ac) 6%,var(--card))}.ck-of2 h3{margin:4px 0 0;font-size:19px;line-height:1.25;overflow-wrap:break-word}.ck-of2-a{margin:0;font-size:13px;color:var(--mut)}.ck-of2-t{margin:8px 0 0;font-size:14.5px;line-height:1.5;color:var(--mut);overflow-wrap:break-word}.ck-of2-p{margin:12px 0 14px;font-size:15px;color:var(--mut)}.ck-of2-p b{font-size:26px;color:var(--txt)}.ck-of2 .ck-erro{margin:8px 0 0}.ck-of2 .ck-erro:empty{display:none}.ck-of2 .ck-mais{min-height:44px;margin-top:4px}.ck-of2-s{position:absolute;top:-11px;left:50%;transform:translateX(-50%);font-style:normal;font-size:12px;font-weight:700;color:#fff;background:var(--ac);padding:2px 12px;border-radius:99px;white-space:nowrap}
.ck{position:fixed;inset:0;background:rgba(10,12,20,.5);display:none;align-items:flex-end;justify-content:center;z-index:50;overflow:auto;-webkit-overflow-scrolling:touch}
.ck.on{display:flex}
.ck-sheet{background:var(--card);color:var(--txt);width:100%;max-width:520px;max-height:94vh;overflow:auto;border-radius:24px 24px 0 0;position:relative;animation:ckup .22s ease}
@media(min-width:560px){.ck{align-items:center}.ck-sheet{border-radius:24px;max-height:92vh}}
@keyframes ckup{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
.ck-ban{height:74px;background:var(--soft) center/cover no-repeat;position:relative}
.ck-x{position:absolute;top:12px;right:12px;width:42px;height:42px;border-radius:50%;border:0;background:var(--card);color:var(--txt);font-size:26px;line-height:1;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.15)}
.ck-id{display:flex;align-items:center;gap:14px;padding:0 20px;margin-top:-34px;position:relative;z-index:1}
.ck-av{width:68px;height:68px;border-radius:50%;background:var(--soft);display:grid;place-items:center;font-size:26px;overflow:hidden;flex:0 0 auto;border:3px solid var(--card)}
.ck-av img{width:100%;height:100%;object-fit:cover}
.ck-nm{display:flex;flex-direction:column;line-height:1.25;padding-top:36px;min-width:0}
.ck-nm b{font-size:16px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ck-nm span{font-size:14px;color:var(--mut)}
.ck-c{padding:14px 20px 26px}
.ck-h{margin:16px 0 8px;font-size:17px;font-weight:600}
.ck-ben{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.ck-ben li{position:relative;padding-left:26px;font-size:15px;color:var(--mut)}
.ck-ben li:before{content:"\2713";position:absolute;left:2px;color:var(--ac);font-weight:700}
.ck-plano{margin:16px 0 0;font-size:14px;color:var(--mut)}
.ck-preco{margin:2px 0 0;font-size:30px;font-weight:600}
.ck-c .ck-preco#ck-preco{font-size:36px;font-weight:800;letter-spacing:-.5px;margin:4px 0 0}
.ck-comp{margin:2px 0 0;font-size:12.5px;color:var(--mut)}.ck-comp:empty{display:none}
.ck-op{display:flex;align-items:center;gap:12px;margin-top:4px;padding:14px 16px;border:2px solid var(--ac);border-radius:16px;background:color-mix(in srgb,var(--ac) 7%,var(--card))}
.ck-op-r{width:20px;height:20px;border-radius:50%;border:2px solid var(--ac);flex:0 0 auto;display:grid;place-items:center}.ck-op-r:after{content:"";width:10px;height:10px;border-radius:50%;background:var(--ac)}
.ck-op-t{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}.ck-op-t b{font-size:16px}.ck-op-t small{font-size:12.5px;color:var(--mut)}
.ck-op-i{color:var(--ac);display:grid;place-items:center}
.ck-mais{display:block;margin:14px auto 0;padding:6px 10px;border:0;background:none;color:var(--mut);font:inherit;font-size:14px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.ck-res{margin-top:14px;padding:14px 16px;border:1px solid var(--bor);border-radius:14px;background:var(--card)}
.ck-rl{display:flex;justify-content:space-between;gap:12px;font-size:14px;color:var(--mut);padding:3px 0}.ck-rl b{color:var(--txt);font-weight:600}
.ck-rt{margin-top:8px;padding-top:10px;border-top:1px dashed var(--bor);font-size:17px;font-weight:700;color:var(--txt)}.ck-rt b{color:var(--ac);font-size:20px;font-weight:700}
.ck-pix{margin:22px 0 10px;font-size:23px;font-weight:600}
.ck-bump{display:flex;gap:12px;align-items:flex-start;margin-top:14px;padding:14px;border:1.5px dashed var(--ac);border-radius:14px;background:color-mix(in srgb,var(--ac) 8%,transparent);cursor:pointer}
.ck-bump input{margin-top:3px;width:18px;height:18px;accent-color:var(--ac);flex:0 0 auto}
.ck-bump{position:relative}.ck-tg{position:absolute;top:-10px;right:12px;font-style:normal;font-size:11px;font-weight:700;color:#fff;background:var(--ac);padding:2px 10px;border-radius:99px;text-transform:uppercase;letter-spacing:.3px}.ck-tg.ck-of{right:auto;left:12px;background:#22a55a}
.ck-bump+.ck-bump{margin-top:22px}
.ck-de{opacity:.6;font-weight:400}.ck-bump .ck-pv{display:inline;white-space:nowrap}
.ck-bump span{display:flex;flex-direction:column;gap:3px;font-size:14px}.ck-bump small{color:var(--mut);font-size:12.5px}
.ck-cupom{display:flex;gap:8px;margin-top:14px}
.ck-cupom input{flex:1;min-width:0;padding:12px 14px;border:1px solid var(--bor);border-radius:10px;font:inherit;font-size:15px;color:var(--txt);background:var(--card);text-transform:uppercase}
.ck-cupom input::placeholder{text-transform:none}
.ck-cupom button{padding:0 18px;border:1px solid var(--ac);border-radius:10px;background:transparent;color:var(--ac);font:inherit;font-weight:600;cursor:pointer}
.ck-cm{min-height:18px;margin:6px 0 0;font-size:13px;color:var(--mut)}.ck-cm.ok{color:#1f9d55}.ck-cm.err{color:#b3261e}
.ck-g{margin-bottom:14px}.ck-g label{display:block;margin-bottom:6px;font-size:14px;font-weight:500}.ck-g label span{color:#b3261e}
.ck-g input{width:100%;padding:14px;border:1px solid var(--bor);border-radius:10px;font:inherit;font-size:16px;color:var(--txt);background:var(--card)}
.ck-g input:focus{outline:2px solid var(--ac);border-color:transparent}
.ck-bt2{background:transparent!important;color:var(--txt)!important;border:1px solid var(--bor)!important;margin-top:10px;font-size:15px!important}
.ck-bt{display:block;width:100%;text-align:center;padding:15px;border:0;border-radius:999px;background:var(--ac);color:#fff;font:inherit;font-size:16px;font-weight:600;cursor:pointer;text-decoration:none}
.ck-bt:disabled{opacity:.6;cursor:wait}
.ck-erro{min-height:20px;margin:0 0 10px;color:#b3261e;font-size:13.5px}
.ck-fixo{position:sticky;bottom:0;z-index:3;background:var(--card);padding:10px 20px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--bor);box-shadow:0 -6px 16px rgba(0,0,0,.06)}
.ck-fixo .ck-erro:empty{min-height:0;margin:0}.ck-fixo .ck-seg{margin-top:8px;font-size:11.5px}
.ck-seg{margin:12px 0 0;text-align:center;color:var(--mut);font-size:12.5px;line-height:1.5}
.ck-qrbox{display:grid;place-items:center;margin:12px 0}.ck-qr{width:220px;height:220px;border:1px solid var(--bor);border-radius:12px;padding:8px;background:#fff}
.ck-ajuda{margin:10px 0 14px;color:var(--mut);font-size:14px;line-height:1.5;text-align:center}
.ck-cod{width:100%;margin-bottom:12px;padding:12px;border:1px solid var(--bor);border-radius:10px;font:12px monospace;color:var(--txt);background:var(--soft)}
.ck-esp{margin:16px 0 0;text-align:center;color:var(--mut);font-size:14px}
.ck-tempo{margin:2px 0 14px;color:var(--mut);font-size:13.5px;font-variant-numeric:tabular-nums}.ck-tempo:empty{display:none}
.ck-aj2{margin:12px 0 0}.ck-ou{margin:24px 0 0}.ck-novo{margin-top:14px}
.ck-tgb{margin-top:20px;padding:16px;border:1px solid var(--bor);border-radius:16px;background:var(--soft);text-align:center;font-size:13.5px;line-height:1.5;color:var(--mut)}.ck-tgb b{display:block;color:var(--txt);font-size:15px;margin-bottom:3px}
.ck-volta{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:45;max-width:520px;margin:0 auto;display:flex;align-items:center;gap:10px;padding:10px 6px 10px 16px;border:1px solid var(--bor);border-radius:16px;background:var(--card);color:var(--txt);box-shadow:0 10px 34px rgba(0,0,0,.28);font-size:14px;line-height:1.35}
.ck-volta span{flex:1;min-width:0}.ck-volta button{flex:0 0 auto;min-height:44px;padding:0 18px;border:0;border-radius:999px;background:var(--ac);color:#fff;font:inherit;font-weight:600;cursor:pointer}.ck-volta .ck-volta-x{padding:0 12px;background:none;color:var(--mut);font-size:20px}
.ck-ok{text-align:center}.ck-msg{margin:12px 0 0;padding:10px 12px;border-radius:12px;background:var(--soft);color:var(--txt);font-size:13.5px;line-height:1.45;white-space:pre-line}.ck-dest{display:grid;gap:8px;margin:14px 0 4px}.ck-check{width:64px;height:64px;margin:18px auto 0;border-radius:50%;background:#1f9d55;color:#fff;font-size:34px;display:grid;place-items:center}
`;
const BENEFICIOS_PADRAO = ['Acesso ao conteúdo', 'Chat exclusivo com o criador', 'Cancele a qualquer hora'];
const API_CHECKOUT = 'https://rfecpzzumlwaydbhopgu.supabase.co/functions/v1/flow-engine';

/* Link Bio (perfil + lista de links) e Presell (página de aquecimento antes da venda). Mesmos dados e mesmo tema da tela de venda. */
function renderOutro(d, op) {
  const c = d.config || {}, p = c.perfil || {}, est = c.estilo || {}, pr = c.presell || {};
  const bio = c.tipo === 'bio';
  const claro = est.tema === 'claro';
  const acento = corHex(est.cor, '#8b5cf6');
  const preview = !!op.preview;
  const href = preview ? '#' : ctaUrl(d, op);
  const nome = String(p.nome || d.nome || 'Seu nome').slice(0, 80);
  const usuario = String(p.usuario || '').replace(/^@+/, '').slice(0, 40);
  const foto = https(p.foto), logo = https(p.logo), imagem = https(pr.imagem);
  const inicial = esc((nome.trim()[0] || 'N').toUpperCase());
  const titulo = esc(nome);
  const redesHtml = Object.keys(REDES).map((k) => {
    const u = urlRede(k, c.redes?.[k]);
    return u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" aria-label="${REDES[k].nome}">${REDES[k].svg}</a>` : '';
  }).join('');
  const links = (Array.isArray(c.links) ? c.links : []).slice(0, 12).map((l) => {
    const u = https(l?.url), t = String(l?.titulo || '').trim().slice(0, 60);
    return u && t ? `<a class="lk" href="${esc(u)}" target="_blank" rel="noopener noreferrer"><span>${esc(t)}</span><i>↗</i></a>` : '';
  }).join('');
  const metaId = /^\d{8,20}$/.test(String(c.pixel?.meta || '').trim()) ? String(c.pixel.meta).trim() : '';
  const ttId = /^[A-Za-z0-9]{8,30}$/.test(String(c.pixel?.tiktok || '').trim()) ? String(c.pixel.tiktok).trim() : '';
  const scripts = preview ? '' : `<script>${metaId ? SCRIPT_META(metaId) : ''}${ttId ? SCRIPT_TIKTOK(ttId) : ''}${SCRIPT_CLIQUE}</script>${metaId ? `<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${metaId}&ev=PageView&noscript=1"/></noscript>` : ''}`;
  const tema = claro
    ? '--bg:#f8f5f0;--card:#ffffff;--txt:#1a2233;--mut:#6b7385;--bor:rgba(26,34,51,.10);--soft:#efe8dd;--tela:#f3ede3'
    : '--bg:#07050d;--card:#100c1a;--txt:#ffffff;--mut:#a79fb8;--bor:rgba(255,255,255,.12);--soft:rgba(255,255,255,.06);--tela:#171126';

  const planos = !bio && pr.destino === 'planos' ? (d.planos || []).filter((x) => !x.oculto) : [];
  const btnCta = (txt) => `<a class="plano dest" data-cta href="${esc(href)}"><span class="pl-nome">${esc(txt)}</span><b>→</b></a>`;
  const planosHtml = planos.map((pl) => `<a class="plano${pl.destaque ? ' dest' : ''}" data-cta data-plano="${esc(pl.id)}" href="${esc(href)}">${pl.destaque ? '<span class="sel">Mais escolhido</span>' : ''}<span class="pl-nome">${esc(pl.rotulo || pl.name)}</span><b>${esc(brl(pl.price))}</b></a>`).join('');
  const bullets = (Array.isArray(c.beneficios) ? c.beneficios : []).map((x) => String(x).trim().slice(0, 90)).filter(Boolean).slice(0, 6)
    .map((x) => `<li><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg><span>${esc(x)}</span></li>`).join('');

  let corpo;
  if (bio) {
    corpo = `<div class="bio-topo"><div class="av g">${foto ? `<img src="${esc(foto)}" alt="">` : inicial}</div><h1>${titulo}</h1>${usuario ? `<p class="usr">@${esc(usuario)}</p>` : ''}${p.bio ? `<p class="txt">${esc(p.bio)}</p>` : ''}${redesHtml ? `<div class="redes">${redesHtml}</div>` : ''}</div>
${c.bioCta ? btnCta(c.botao || 'Falar no Telegram') : ''}<div class="lista">${links || '<p class="vazio">Adicione links na etapa Links.</p>'}</div>`;
  } else {
    corpo = `${imagem ? `<img class="hero" src="${esc(imagem)}" alt="">` : ''}<h1 class="gr">${esc(String(pr.titulo || 'Seu título aqui').slice(0, 120))}</h1>${pr.subtitulo ? `<p class="txt">${esc(String(pr.subtitulo).slice(0, 400))}</p>` : ''}${bullets ? `<ul class="bl">${bullets}</ul>` : ''}
<div class="acao" id="sec-planos">${planosHtml || btnCta(pr.cta || 'Quero entrar')}</div>
${links ? `<div class="lista">${links}</div>` : ''}${redesHtml ? `<div class="redes c">${redesHtml}</div>` : ''}`;
  }
  const css = `*{box-sizing:border-box}html,body{margin:0}
body{${tema};--ac:${acento};background:var(--bg);color:var(--txt);font-family:Poppins,Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased;min-height:100vh}
.pag{max-width:480px;margin:0 auto;padding:0 18px 40px}
.barra{height:56px;line-height:56px;text-align:center;font-weight:600;font-size:18px;letter-spacing:-.3px;margin:0 -18px;border-bottom:1px solid var(--bor);background:var(--card);padding:0 16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.logo{max-height:34px;max-width:70%;object-fit:contain;display:inline-block;vertical-align:middle}
.bio-topo{text-align:center;padding-top:30px}
.av{width:88px;height:88px;border-radius:50%;margin:0 auto;background:var(--soft);display:grid;place-items:center;font-size:34px;overflow:hidden;border:3px solid var(--card)}.av img{width:100%;height:100%;object-fit:cover;display:block}
h1{margin:14px 0 0;font-size:22px;line-height:1.2;font-weight:700;letter-spacing:-.4px}
h1.gr{font-size:28px;line-height:1.15;margin-top:26px;letter-spacing:-.8px}
.usr{margin:2px 0 0;color:var(--mut);font-size:14px}
.txt{margin:12px 0 0;opacity:.88;font-size:15px;line-height:1.55;white-space:pre-line}
.redes{display:flex;gap:10px;margin:16px 0 0;justify-content:center;flex-wrap:wrap}.redes.c{margin-top:26px}.redes a{width:38px;height:38px;border-radius:50%;background:var(--soft);display:grid;place-items:center;color:var(--txt);text-decoration:none}
.hero{width:100%;max-height:280px;object-fit:cover;border-radius:18px;margin-top:20px;display:block}
.bl{list-style:none;margin:20px 0 0;padding:0;display:grid;gap:10px}.bl li{display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.4}.bl svg{flex:0 0 auto;color:var(--ac);margin-top:2px}
.acao{margin-top:26px}
.plano{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 22px;margin:0 0 12px;border-radius:999px;background:var(--ac);color:#fff;text-decoration:none;font-weight:500;font-size:16px;transition:transform .15s,filter .15s}.plano:hover{transform:translateY(-1px);filter:brightness(1.06)}
.plano.dest{box-shadow:0 0 0 3px color-mix(in srgb,var(--ac) 30%,transparent)}.pl-nome{display:flex;flex-direction:column;line-height:1.2;font-weight:700;font-size:18px;letter-spacing:-.2px}.plano b{font-weight:600;white-space:nowrap}
.plano.dest .pl-nome{margin-top:8px}.sel{position:absolute;top:-9px;left:18px;background:#fff;color:#111;font-size:9.5px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;padding:2px 9px;border-radius:99px;box-shadow:0 1px 4px rgba(0,0,0,.15)}
.lista{margin-top:22px;display:grid;gap:10px}
.lk{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:15px 18px;border:1px solid var(--bor);background:var(--card);border-radius:16px;color:var(--txt);text-decoration:none;font-size:15px;font-weight:500;transition:transform .15s,border-color .15s}.lk:hover{transform:translateY(-1px);border-color:var(--ac)}.lk i{font-style:normal;color:var(--mut)}
.vazio{text-align:center;color:var(--mut);font-size:13px}
.rod{margin:22px 0 0;text-align:center;color:var(--mut);font-size:12.5px;line-height:1.5}
.by{margin:18px 0 0;text-align:center;color:var(--mut);opacity:.6;font-size:11px}`;
  const dadosCk = {
    slug: d.slug, api: API_CHECKOUT, preview, nome, usuario, inicial: (nome.trim()[0] || 'N').toUpperCase(), foto, banner: https(p.banner),
    beneficios: (Array.isArray(c.beneficios) && c.beneficios.length ? c.beneficios : BENEFICIOS_PADRAO).map((x) => String(x).trim().slice(0, 80)).filter(Boolean).slice(0, 6),
    planos: planos.map((pl) => ({ id: pl.id, name: pl.name, rotulo: pl.rotulo || '', price: Number(pl.price) })),
    extras: listaExtras(d),
  };
  const modalCk = dadosCk.planos.length ? `<div class="ck" id="ck"><div class="ck-sheet" id="ck-body"></div></div><script>window.__T=${JSON.stringify(dadosCk).replace(/</g, '\\u003c')};</script><script>${SCRIPT_CK}</script>` : '';
  const desc = esc(String(bio ? (p.bio || '') : (pr.subtitulo || '')).slice(0, 140));
  const og = (bio ? foto : imagem) ? `<meta property="og:image" content="${esc(bio ? foto : imagem)}">` : '';
  const tit = esc(bio ? nome : (String(pr.titulo || nome).slice(0, 80)));
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${tit}</title><meta property="og:title" content="${tit}"><meta property="og:description" content="${desc}">${og}
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet"><meta name="robots" content="index,follow"><meta name="theme-color" content="${claro ? '#f4f2f8' : '#07050d'}"><style>${css}${CSS_CK}</style></head>
<body><div class="pag"><div class="barra">${logo ? `<img class="logo" src="${esc(logo)}" alt="${titulo}">` : esc(String(p.marca || '').trim().slice(0, 40) || nome)}</div>
${corpo}
${c.rodape ? `<p class="rod">${esc(c.rodape)}</p>` : ''}<p class="by">Feito com FalconBot</p></div>${modalCk}${scripts}</body></html>`;
}

/* Link Bio: foto no topo que some no fundo, título, redes e botões em lista. */
const ICONES_BIO = {
  telegram: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  whatsapp: '<path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.7-5.2A8.5 8.5 0 1 1 21 11.5z"/>',
  play: '<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z"/>',
  star: '<path d="m12 2 3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z"/>',
};
/* Link Bio: cores. Tudo que o dono nao mexeu continua igual ao visual padrao. */
const luz = (h) => { const f = (i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(1) + 0.7152 * f(3) + 0.0722 * f(5); };
export const contraste = (a, b) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const opcao = (mapa, k, pad) => (typeof k === 'string' && Object.hasOwn(mapa, k) ? mapa[k] : pad);
const melhorTexto = (fundo, escuro = '#1b1209') => (contraste(escuro, fundo) >= contraste('#ffffff', fundo) ? escuro : '#ffffff');
const mistura = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
export function coresBio(c) {
  const est = c.estilo || {}, v = c.bioVis || {}, tClaro = est.tema === 'claro';
  const pad = tClaro ? '#f6f2ec' : '#000000';
  const img = v.fundo === 'foto' ? https(v.fundoImg) : '';
  const tipo = ['cor', 'degrade'].includes(v.fundo) ? v.fundo : img ? 'foto' : '';
  const c1 = corHex(v.fundo1, pad), c2 = corHex(v.fundo2, mistura(c1, '#000000', 0.35));
  const vel = Math.min(90, Math.max(0, Number(v.veu ?? 50) || 0)) / 100;
  // cor chapada que representa o fundo: decide a cor do texto e serve para medir a leitura
  const base = tipo === 'cor' ? c1 : tipo === 'degrade' ? mistura(c1, c2, 0.5) : tipo === 'foto' ? mistura('#808080', pad, vel) : pad;
  const claro = tipo === 'cor' || tipo === 'degrade' ? melhorTexto(base, '#1a2233') !== '#ffffff' : tClaro;
  const tx = corHex(v.texto, claro ? '#1a2233' : '#ffffff');
  const botao = corHex(v.btnFundo, '');
  return { tipo, img, c1, c2, vel, pad, base, claro, tx, botao, botaoTx: corHex(v.btnTexto, botao ? melhorTexto(botao, '#1a2233') : tx) };
}
/* Video por link: abre so quando a pessoa toca, no player do proprio site. */
export function videoLink(u) {
  const s = String(u || '').trim(), y = idYoutube(s);
  if (y) return { src: `https://www.youtube-nocookie.com/embed/${y}?rel=0&autoplay=1&playsinline=1`, capa: `https://i.ytimg.com/vi/${y}/hqdefault.jpg`, em: /\/shorts\//.test(s) };
  let m = s.match(/^https:\/\/(?:www\.)?tiktok\.com\/@[\w.-]+\/video\/(\d{8,25})/);
  if (m) return { src: `https://www.tiktok.com/player/v1/${m[1]}?autoplay=1`, capa: '', em: true };
  m = s.match(/^https:\/\/(?:www\.)?vimeo\.com\/(\d{5,15})(?:\/([0-9a-f]{6,20}))?/);
  return m ? { src: `https://player.vimeo.com/video/${m[1]}?autoplay=1${m[2] ? '&h=' + m[2] : ''}`, capa: '', em: false } : null;
}
const JS_BIO_VIDEO = `document.addEventListener('click',function(e){var b=e.target.closest('[data-vid],[data-emb]');if(!b||b.getAttribute('data-foi'))return;b.setAttribute('data-foi','1');var x,cx=b.parentNode;if(b.hasAttribute('data-emb')){x=document.createElement('iframe');x.src=b.getAttribute('data-emb');x.title='Vídeo';x.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';x.allowFullscreen=true;cx.replaceChild(x,b);return;}b.className+=' ca';x=document.createElement('video');x.controls=true;x.playsInline=true;x.setAttribute('playsinline','');x.setAttribute('controlslist','nodownload');fbVid(x,b.getAttribute('data-vid'),function(){if(b.parentNode===cx)cx.replaceChild(x,b);var p=x.play();if(p&&p.catch)p.catch(function(){x.muted=true;var q=x.play();if(q&&q.catch)q.catch(function(){})})});});`;
function midiasBio(c, op) {
  const seta = '<i><svg viewBox="0 0 24 24" width="24" height="24" fill="#fff"><path d="M8 5v14l11-7z"/></svg></i>';
  const grupos = { antes: '', depois: '' }; let video = false;
  (Array.isArray(c.bioMidias) ? c.bioMidias : []).slice(0, 8).forEach((m) => {
    const u = https(m?.url); if (!u) return;
    const leg = String(m.legenda || '').trim().slice(0, 140), capa = https(m.capa), ir = https(m.link);
    const emb = m.tipo === 'link' ? videoLink(u) : null; if (m.tipo === 'link' && !emb) return;
    const forma = opcao({ quadrado: 'q', vertical: 'v', deitado: 'h' }, m.forma, '') || (m.tipo === 'link' ? (emb.em ? 'v' : 'h') : m.tipo === 'video' ? 'o' : '');
    let dentro;
    if (m.tipo === 'foto') { const im = `<img src="${esc(u)}" alt="${esc(leg)}" loading="lazy" decoding="async">`; dentro = ir ? `<a href="${esc(ir)}" target="_blank" rel="noopener noreferrer">${im}</a>` : im; }
    else {
      const cp = capa || emb?.capa || ''; video = true;
      dentro = `<button type="button" aria-label="Tocar vídeo${leg ? ': ' + esc(leg) : ''}" ${emb ? `data-emb="${esc(emb.src)}"` : `data-vid="${esc(u)}"`}>${cp ? `<img src="${esc(cp)}" alt="" loading="lazy" decoding="async">` : ''}${seta}</button>`;
    }
    grupos[m.pos === 'antes' ? 'antes' : 'depois'] += `<figure class="md ${m.tam === 'metade' ? 'mt' : ''}"><div class="mc ${forma ? 'f' + forma : ''}">${dentro}</div>${leg ? `<figcaption>${esc(leg)}</figcaption>` : ''}</figure>`;
  });
  const g = (h) => (h ? `<div class="mds">${h}</div>` : '');
  return { antes: g(grupos.antes), depois: g(grupos.depois), script: video && !op.preview ? JS_VIDEO + JS_BIO_VIDEO : '' };
}
function renderBio(d, op) {
  const c = d.config || {}, p = c.perfil || {}, est = c.estilo || {};
  const v = c.bioVis || {}, cr = coresBio(c), claro = cr.claro;
  const acento = corHex(est.cor, '#f68b3c');
  const preview = !!op.preview;
  const href = preview ? '#' : ctaUrl(d, op);
  const nome = String(p.nome || d.nome || 'Seu título').slice(0, 80);
  const usuario = String(p.usuario || '').replace(/^@+/, '').slice(0, 40);
  const foto = https(p.foto);
  const botoes = Array.isArray(c.bioBotoes) ? c.bioBotoes
    : [...(c.bioCta ? [{ texto: c.botao || 'Entrar no Telegram', destino: 'bot', estilo: 'discreto', icone: 'telegram' }] : []),
       ...(Array.isArray(c.links) ? c.links : []).map((l) => ({ texto: l.titulo, destino: 'link', url: l.url, estilo: 'discreto', icone: 'link' }))];
  const btnHtml = botoes.slice(0, 12).map((b) => {
    const t = String(b?.texto || '').trim().slice(0, 60);
    if (!t) return '';
    const bot = b.destino !== 'link';
    const u = bot ? href : https(b.url);
    if (!u) return '';
    const ic = ICONES_BIO[b.icone] || ICONES_BIO[bot ? 'telegram' : 'link'];
    const cb = corHex(b.cor, ''), im = https(b.img);
    return `<a class="bt ${b.estilo === 'grande' ? 'gr' : ''}"${cb ? ` style="background:${cb};border-color:${cb};color:${melhorTexto(cb)}"` : ''} ${bot ? 'data-cta' : 'target="_blank" rel="noopener noreferrer"'} href="${esc(u)}">${im ? `<img class="lg" src="${esc(im)}" alt="" decoding="async">` : `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ic}</svg>`}<span>${esc(t)}</span></a>`;
  }).join('');
  const redesHtml = Object.keys(REDES).map((k) => {
    const u = urlRede(k, c.redes?.[k]);
    return u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" aria-label="${REDES[k].nome}">${REDES[k].svg}</a>` : '';
  }).join('');
  const metaId = /^\d{8,20}$/.test(String(c.pixel?.meta || '').trim()) ? String(c.pixel.meta).trim() : '';
  const ttId = /^[A-Za-z0-9]{8,30}$/.test(String(c.pixel?.tiktok || '').trim()) ? String(c.pixel.tiktok).trim() : '';
  const md = midiasBio(c, op);
  const scripts = preview ? '' : `<script>${metaId ? SCRIPT_META(metaId) : ''}${ttId ? SCRIPT_TIKTOK(ttId) : ''}${SCRIPT_CLIQUE}${md.script}</script>${metaId ? `<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${metaId}&ev=PageView&noscript=1"/></noscript>` : ''}`;
  const proprio = !!cr.tipo, bg = cr.tipo === 'cor' || cr.tipo === 'degrade' ? cr.c1 : cr.pad, tx = cr.tx;
  const mu = proprio || v.texto ? `color-mix(in srgb,${tx} 74%,transparent)` : claro ? '#6b7385' : '#a8a39a', bd = claro ? 'rgba(26,34,51,.14)' : 'rgba(255,255,255,.14)';
  const cd = cr.botao || (proprio ? (claro ? 'rgba(255,255,255,.72)' : 'rgba(0,0,0,.34)') : claro ? '#fff' : '#0d0d0d');
  const redonda = v.foto === 'redonda', temCapa = !!foto && !redonda;
  const fonte = v.fonte === 'padrao' ? null : opcao(FONTES_TELA, v.fonte, null);
  const raio = opcao({ reto: 4, pilula: 40 }, v.forma, 14);
  const [bp, bf, gp, gf] = opcao({ p: [11, 14.5, 18, 15.5], g: [20, 18, 32, 20] }, v.btnTam, [15, 16, 26, 17]);
  const tt = opcao({ p: 24, g: 38 }, v.titTam, 30);
  // com fundo proprio a foto some aos poucos por transparencia; no padrao, por um degrade ate a cor do fundo
  const lados = 'linear-gradient(to right,transparent,#000 14%,#000 86%,transparent)', baixo = 'linear-gradient(#000 45%,transparent)';
  const fundoCss = cr.tipo === 'cor' ? cr.c1 : cr.tipo === 'degrade' ? `linear-gradient(170deg,${cr.c1},${cr.c2})` : cr.tipo === 'foto' ? `linear-gradient(${cr.claro ? `rgba(246,242,236,${cr.vel}),rgba(246,242,236,${cr.vel})` : `rgba(0,0,0,${cr.vel}),rgba(0,0,0,${cr.vel})`}),url("${esc(cr.img)}") center/cover` : '';
  const css = `*{box-sizing:border-box}html,body{margin:0}
body{--ac:${acento};background:${bg};color:${tx};font-family:${fonte ? fonte[0] + ',' : ''}'DM Sans',Poppins,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased;min-height:100vh}
.pag{max-width:480px;margin:0 auto;min-height:100vh;display:flex;flex-direction:column}
.hero{position:relative;${temCapa ? `height:min(112vw,500px);background:${proprio ? '' : `linear-gradient(to bottom,transparent 45%,${bg} 100%),`}url("${esc(foto)}") center 22%/cover${proprio ? `;-webkit-mask-image:${baixo};mask-image:${baixo}` : ''}` : redonda && foto ? 'height:56px' : 'height:min(24vh,190px)'}}${temCapa ? `
@media(min-width:520px){.hero{${proprio ? `-webkit-mask-image:${lados},${baixo};mask-image:${lados},${baixo};-webkit-mask-composite:source-in;mask-composite:intersect` : `-webkit-mask-image:${lados};mask-image:${lados}`}}}` : proprio ? '' : `
html{background:${bg}}body{background:linear-gradient(to bottom,${claro ? '#e8e1d6' : '#1c1c1c'},${bg} 420px) no-repeat ${bg}}`}${proprio ? `
html{background:${bg}}body{background:none}body::before{content:"";position:fixed;inset:0;z-index:-1;background:${fundoCss}}` : ''}
.av{width:132px;height:132px;border-radius:50%;object-fit:cover;display:block;margin:0 auto 18px;border:3px solid ${bd}}
.cab{position:relative;margin-top:${temCapa ? '-92px' : redonda && foto ? '0' : '-40px'};text-align:center;padding:0 22px}
h1{margin:0;font-size:${tt}px;line-height:1.1;font-weight:700;letter-spacing:-.8px;overflow-wrap:anywhere}
.ver{vertical-align:.12em;margin-left:8px;display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#3b82f6;color:#fff}
.usr{margin:6px 0 0;color:${mu};font-size:14px;overflow-wrap:anywhere}
.txt{margin:12px auto 0;max-width:360px;color:${proprio || v.texto ? tx : claro ? '#3b4256' : '#d6d1c8'};font-size:14.5px;line-height:1.55;white-space:pre-line;overflow-wrap:anywhere}
.redes{display:flex;gap:12px;margin:18px 0 0;justify-content:center;flex-wrap:wrap}.redes a{width:42px;height:42px;border-radius:50%;border:1px solid ${bd};display:grid;place-items:center;color:${tx};text-decoration:none;transition:transform .15s}.redes a:hover{transform:translateY(-1px)}
.lista{padding:22px 22px 0;display:grid;gap:12px}
.bt{display:flex;align-items:center;gap:14px;padding:${bp}px 18px;border:1px solid ${cr.botao || bd};background:${cd};border-radius:${raio}px;color:${cr.botaoTx};text-decoration:none;font-size:${bf}px;font-weight:600;transition:transform .15s,border-color .15s}.bt:hover{transform:translateY(-1px);border-color:var(--ac)}
.bt span{flex:1;min-width:0;overflow-wrap:anywhere;text-align:center;margin-right:34px}.bt svg{flex:0 0 auto}
.bt.gr{padding:${gp}px 18px;background:var(--ac);border-color:var(--ac);color:${melhorTexto(acento)};font-size:${gf}px}
.bt .lg{width:40px;height:40px;object-fit:cover;border-radius:50%;margin:-10px;flex:0 0 auto}
.mds{padding:22px 22px 0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}.md{margin:0;grid-column:1/-1;min-width:0}.md.mt{grid-column:auto}
.mc{position:relative;border-radius:${Math.min(raio, 22)}px;overflow:hidden;border:1px solid ${bd};background:rgba(127,127,127,.16)}.mc a{display:block}.mc img{display:block;width:100%;height:auto}
.fq{aspect-ratio:1}.fv{aspect-ratio:9/16}.fh{aspect-ratio:16/9}.fq a,.fv a,.fh a{height:100%}.fq img,.fv img,.fh img{height:100%;object-fit:cover}
.mc button{display:block;position:relative;width:100%;height:100%;min-height:120px;padding:0;border:0;background:none;cursor:pointer}.mc button i{position:absolute;inset:0;margin:auto;width:58px;height:58px;border-radius:50%;background:rgba(0,0,0,.62);display:grid;place-items:center}.mc button.ca i{animation:ca 1s ease-in-out infinite alternate}@keyframes ca{to{opacity:.35}}
.mc iframe,.mc video{display:block;width:100%;border:0;background:#000}.mc iframe{height:100%}.fq video,.fv video,.fh video{height:100%;object-fit:contain}
.md figcaption{margin:7px 2px 0;font-size:13px;line-height:1.4;color:${mu};overflow-wrap:anywhere}
.by{margin:auto 0 0;padding:34px 0 22px;text-align:center;color:${mu};opacity:.7;font-size:11.5px}`;
  const tit = esc(nome);
  const og = foto ? `<meta property="og:image" content="${esc(foto)}">` : '';
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${tit}</title><meta property="og:title" content="${tit}"><meta property="og:description" content="${esc(String(p.bio || '').slice(0, 140))}">${og}
<link rel="preconnect" href="https://fonts.googleapis.com">${!fonte || fonte[1] ? `<link href="https://fonts.googleapis.com/css2?family=${fonte ? fonte[1] : 'DM+Sans:wght@400;500;600;700'}&display=swap" rel="stylesheet">` : ''}<meta name="robots" content="index,follow"><meta name="theme-color" content="${bg}"><style>${css}</style></head>
<body><div class="pag"><div class="hero"></div><div class="cab">${redonda && foto ? `<img class="av" src="${esc(foto)}" alt="">` : ''}<h1>${tit}${c.bioVerificado ? '<span class="ver" title="Verificado"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg></span>' : ''}</h1>${usuario ? `<p class="usr">@${esc(usuario)}</p>` : ''}${p.bio ? `<p class="txt">${esc(p.bio)}</p>` : ''}${redesHtml ? `<div class="redes">${redesHtml}</div>` : ''}</div>
${md.antes}<div class="lista">${btnHtml}</div>${md.depois}<p class="by">Feito com FalconBot</p></div>${scripts}</body></html>`;
}

/* Presell: página de curiosidade antes do destino. Três temas (presente, prévia, telegram); o botão leva ao bot pelo link rastreado da tela. */
function renderPresell(d, op) {
  const c = d.config || {}, p = c.perfil || {}, pr = c.presell || {}, est = c.estilo || {};
  if (pr.tema === 'personalizado') {
    // landing própria: esta página só leva a pessoa até lá, mantendo os parâmetros da campanha (utm_*, codigo)
    const l = https(pr.urlLanding);
    if (op.preview || !l) {
      return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:system-ui,sans-serif;background:#0d0b09;color:#f5f1ea;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px"><div><p style="font-size:17px;font-weight:600;margin:0 0 8px">Landing própria</p><p style="margin:0;opacity:.7;font-size:14px;word-break:break-all">${l ? esc(l) : 'Informe o endereço da sua landing.'}</p></div></body>`;
    }
    return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Redirecionando…</title><noscript><meta http-equiv="refresh" content="0;url=${esc(l)}"></noscript></head><body style="background:#000"><script>(function(){var u=new URL(${JSON.stringify(l).replace(/</g, '\\u003c')});new URLSearchParams(location.search).forEach(function(v,k){u.searchParams.set(k,v)});location.replace(u.href)})();</script></body></html>`;
  }
  const tema = ['presente', 'previa', 'telegram'].includes(pr.tema) ? pr.tema : 'presente';
  const claro = est.tema !== 'escuro';
  const ac = corHex(est.cor, '#f68b3c');
  const preview = !!op.preview;
  const href = preview ? '#' : ctaUrl(d, op);
  const nome = String(p.nome || d.nome || 'Seu nome').slice(0, 80);
  const foto = https(p.foto), imagem = https(pr.imagem);
  const titulo = String(pr.titulo || (tema === 'previa' ? 'Sua prévia está pronta' : tema === 'telegram' ? 'Oi! Posso te mostrar uma coisa?' : 'Tem algo te esperando aqui...')).slice(0, 120);
  const cta = String(pr.cta || (tema === 'previa' ? 'Desbloquear prévia' : tema === 'telegram' ? 'Entrar no Telegram' : 'Abrir presente')).slice(0, 40);
  const desc = String(pr.descricao || '').slice(0, 400);
  const rod = String(c.rodape || '').slice(0, 160);
  const bg = claro ? '#fdf1ec' : '#0d0b09', tx = claro ? '#1d1a17' : '#f5f1ea', mu = claro ? '#7a6f66' : '#a8a39a';
  const avatar = `<span class="chip">${foto ? `<img src="${esc(foto)}" alt="">` : `<i>${esc((nome.trim()[0] || 'N').toUpperCase())}</i>`}${esc(nome)}</span>`;
  const presente = `<svg class="gift" viewBox="0 0 200 190" aria-hidden="true"><ellipse cx="100" cy="176" rx="64" ry="9" fill="rgba(0,0,0,.12)"/><rect x="32" y="84" width="136" height="86" rx="10" fill="${ac}"/><rect x="24" y="58" width="152" height="34" rx="9" fill="${ac}" style="filter:brightness(1.12)"/><rect x="90" y="58" width="20" height="112" fill="#fff6e8" opacity=".92"/><path d="M100 58c-8-26-38-30-38-12 0 14 24 14 38 12zm0 0c8-26 38-30 38-12 0 14-24 14-38 12z" fill="#fff6e8" stroke="${claro ? '#dba878' : 'none'}" stroke-width="3" stroke-linejoin="round"/></svg>`;
  // destino de um botão: o bot (link rastreado da tela) ou um link externo / grupo do Telegram
  // Localização: visitante de fora do Brasil pode ser enviado a outro link (regra por país primeiro, depois por idioma do navegador)
  const loc = pr.loc || {};
  const destinoGeo = () => {
    if (preview) return null;
    const pais = String(op.pais || '').toUpperCase(), lang = String(op.lang || '').toLowerCase();
    if (pais === 'BR') return null;
    if (loc.paisAtivo && pais) { const r = (Array.isArray(loc.paises) ? loc.paises : []).find((x) => String(x?.pais || '').toUpperCase() === pais && https(x?.url)); if (r) return https(r.url); }
    if (loc.idiomaAtivo && https(loc.idiomaUrl) && lang && lang !== 'pt') return https(loc.idiomaUrl);
    return null;
  };
  const geoUrl = destinoGeo();
  const alvo = (destino, url) => {
    // na conversa cada botão de link externo é uma escolha à parte; nos outros temas a regra de país vale para o botão único
    if (destino === 'link' && !(geoUrl && tema !== 'telegram')) { const u = https(url); return u ? { h: u, ext: true } : null; }
    if (geoUrl) return { h: geoUrl, ext: true };
    return { h: href, ext: false };
  };
  const aEl = (cls, destino, url, txt, extra = '') => {
    const a = alvo(destino, url);
    return a ? `<a class="${cls}" ${a.ext ? 'data-px target="_blank" rel="noopener noreferrer"' : 'data-cta'} href="${esc(a.h)}" ${extra}>${esc(txt)}</a>` : '';
  };
  const PAPEIS = { classico: '💬', pintinho: '🐥', neve: '⛄', diamante: '💎', estudos: '📚', flores: '🌷', coracao: '💜', natal: '🎄', jogos: '🎮' };
  const CORES_BT = { azul: '#2a8bd8', verde: '#2fa65a', vermelho: '#d64545', laranja: '#e8812e', roxo: '#7c5ce0' };
  const emo = PAPEIS[pr.papel] || PAPEIS.classico;
  const tile = encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='130' height='130'><text x='12' y='44' font-size='28' opacity='.2'>${emo}</text><text x='76' y='104' font-size='24' opacity='.14'>${emo}</text></svg>`);
  const MSGS_PADRAO = [
    { texto: 'Olá! 👋 Que bom ter você por aqui.' },
    { texto: 'Preparei um conteúdo especial para você. Vamos conversar?' },
    { texto: 'Escolha uma opção abaixo para continuar 👇', botoes: [{ texto: 'Abrir presente', destino: 'bot' }] },
  ];
  const hora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).format(new Date());
  const botNome = String(pr.botNome || p.nome || d.nome || 'Nome do bot').slice(0, 60);
  const botFoto = https(pr.botFoto);
  let nbt = 0;
  const msgsHtml = (Array.isArray(pr.mensagens) && pr.mensagens.length ? pr.mensagens : MSGS_PADRAO).slice(0, 30).map((m) => {
    const t = String(m?.texto || '').slice(0, 1000);
    if (!t.trim()) return '';
    const bts = (Array.isArray(m.botoes) ? m.botoes : []).map((b) => {
      const tx = String(b?.texto || '').trim().slice(0, 60);
      if (!tx || nbt >= 20) return '';
      const el = aEl('tb', b.destino, b.url, tx, CORES_BT[b.cor] ? `style="background:${CORES_BT[b.cor]}"` : '');
      if (el) nbt++;
      return el;
    }).join('');
    return `<div class="msg"><div class="bal">${esc(t)}<span class="hr">${hora}</span></div>${bts ? `<div class="bts">${bts}</div>` : ''}</div>`;
  }).join('');
  let corpo;
  if (tema === 'previa') {
    corpo = `<div class="full"><div class="vel"></div><div class="cen">${avatar}<h1>${esc(titulo)}</h1>${desc ? `<p class="d">${esc(desc)}</p>` : ''}${aEl('btn', pr.destino, pr.url, cta)}</div></div>`;
  } else if (tema === 'telegram') {
    corpo = `<div class="chat"><div class="cabc"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg><span class="bav">${botFoto ? `<img src="${esc(botFoto)}" alt="">` : esc((botNome.trim()[0] || 'N').toUpperCase())}</span><div><b>${esc(botNome)}</b><small>bot</small></div></div>
<div class="msgs"><p class="hoje"><span>Hoje</span></p>${msgsHtml}</div><div class="comp"><span>Você não pode conversar.</span></div></div>`;
  } else {
    corpo = `<div class="cen">${avatar}<h1>${esc(titulo)}</h1>${presente}${desc ? `<p class="d">${esc(desc)}</p>` : ''}${aEl('btn', pr.destino, pr.url, cta)}</div>`;
  }
  const metaId = /^\d{8,20}$/.test(String(c.pixel?.meta || '').trim()) ? String(c.pixel.meta).trim() : '';
  const ttId = /^[A-Za-z0-9]{8,30}$/.test(String(c.pixel?.tiktok || '').trim()) ? String(c.pixel.tiktok).trim() : '';
  const scripts = preview ? '' : `<script>${metaId ? SCRIPT_META(metaId) : ''}${ttId ? SCRIPT_TIKTOK(ttId) : ''}${SCRIPT_CLIQUE}</script>${metaId ? `<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${metaId}&ev=PageView&noscript=1"/></noscript>` : ''}`;
  const css = `*{box-sizing:border-box}html,body{margin:0}
body{background:${tema === 'previa' ? '#000' : bg};color:${tema === 'previa' ? '#fff' : tx};font-family:'DM Sans',Poppins,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased;min-height:100vh;overflow-wrap:anywhere}
.pag{max-width:480px;margin:0 auto;min-height:100vh;min-height:100dvh;display:flex;flex-direction:column}
.cen{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:28px 26px;gap:18px}
.chip{max-width:100%;display:inline-flex;align-items:center;gap:8px;padding:6px 14px 6px 6px;border-radius:99px;background:${claro ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.1)'};font-size:14px;font-weight:600}
.chip img,.chip i{width:26px;height:26px;border-radius:50%;object-fit:cover;display:grid;place-items:center;background:${ac};color:#1b1209;font-style:normal;font-size:13px;flex:none}
h1{margin:0;font-size:32px;line-height:1.12;font-weight:700;letter-spacing:-1px}
.d{margin:0;max-width:340px;font-size:15px;line-height:1.55;opacity:.8;white-space:pre-line}
.gift{width:190px;height:auto;margin:6px 0;animation:bal 3s ease-in-out infinite}@keyframes bal{50%{transform:translateY(-6px)}}
@media(prefers-reduced-motion:reduce){.gift{animation:none}}
.btn{display:inline-block;padding:15px 34px;border-radius:99px;background:${tema === 'previa' ? '#fff' : ac};color:${tema === 'previa' ? '#111' : '#1b1209'};text-decoration:none;font-weight:700;font-size:16px;transition:transform .15s}.btn:hover{transform:translateY(-1px)}.btn:active{transform:scale(.98)}
.btn.blue{background:#2aabee;color:#fff;align-self:stretch;text-align:center;margin-top:10px}
.full{position:relative;flex:1;display:flex;background:${imagem ? `url("${esc(imagem)}") center/cover` : 'linear-gradient(160deg,#6d3a52,#2a1420)'}}
.vel{position:absolute;inset:0;background:rgba(0,0,0,.38);backdrop-filter:blur(${imagem ? 6 : 0}px)}.full .cen{position:relative}
.chat{flex:1;display:flex;flex-direction:column;background:${claro ? '#9fc79a' : '#0e1621'} url("data:image/svg+xml,${tile}")}
.cabc{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:12px;padding:10px 14px;background:${claro ? '#fff' : '#17212b'};border-bottom:1px solid rgba(128,128,128,.2);color:${claro ? '#444' : '#9aa9b8'}}
.cabc svg{flex:none}.cabc div{min-width:0;display:flex;flex-direction:column;line-height:1.2;color:${tx}}.cabc b{font-size:16px}.cabc small{font-size:12.5px;color:${claro ? '#8a8f95' : '#6d7f91'}}
.bav{width:42px;height:42px;border-radius:50%;background:#4a9ee0;color:#fff;display:grid;place-items:center;font-weight:700;overflow:hidden;flex:0 0 auto}.bav img{width:100%;height:100%;object-fit:cover}
.msgs{flex:1;padding:16px 12px;display:flex;flex-direction:column;gap:8px;justify-content:flex-end}
.hoje{text-align:center;margin:0 0 6px}.hoje span{background:rgba(0,0,0,.32);color:#fff;font-size:12.5px;padding:3px 12px;border-radius:99px}
.msg{display:flex;flex-direction:column;gap:4px;align-self:flex-start;max-width:86%}
.bal{padding:8px 12px 6px;border-radius:14px 14px 14px 4px;background:${claro ? '#fff' : '#182533'};font-size:15.5px;line-height:1.4;white-space:pre-line;color:${tx}}
.hr{display:block;text-align:right;font-size:11px;color:${mu};margin-top:2px}
.bts{display:grid;gap:4px}.tb{display:block;text-align:center;padding:10px;border-radius:10px;background:rgba(0,0,0,.34);color:#fff;font-size:15px;font-weight:500;text-decoration:none;backdrop-filter:blur(4px)}.tb:active{opacity:.85}
.comp{position:sticky;bottom:0;z-index:2;padding:12px 16px;background:${claro ? '#fff' : '#17212b'};color:${mu};font-size:14px;text-align:center}
.rod{padding:14px 22px 22px;text-align:center;color:${mu};font-size:12px;${tema === 'previa' ? 'color:rgba(255,255,255,.7)' : ''}}`;
  // na conversa não existe "chamada": a aba e a prévia do link usam o bot e a primeira mensagem
  const tit = esc(tema === 'telegram' ? botNome : titulo);
  const resumo = tema === 'telegram' ? String((Array.isArray(pr.mensagens) ? pr.mensagens : MSGS_PADRAO).find((m) => String(m?.texto || '').trim())?.texto || '') : desc;
  const capa = tema === 'telegram' ? botFoto : tema === 'previa' ? imagem : foto;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${tit}</title><meta property="og:title" content="${tit}"><meta property="og:description" content="${esc(resumo.slice(0, 140))}">${capa ? `<meta property="og:image" content="${esc(capa)}">` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet"><meta name="robots" content="noindex"><meta name="theme-color" content="${tema === 'previa' ? '#000' : tema === 'telegram' ? (claro ? '#ffffff' : '#17212b') : bg}"><style>${css}</style></head>
<body><div class="pag">${corpo}${rod ? `<p class="rod">${esc(rod)}</p>` : ''}</div>${scripts}</body></html>`;
}


/* Popup "Espera um minuto": aparece uma vez por visita quando o visitante tenta sair (mouse sai pelo topo, no computador)
   ou depois de N segundos parado (celular). O botão seleciona um plano e abre o pagamento da própria página.
   Só mostra o que o dono escreveu; nada de prazo ou escassez inventados. */
const CSS_POPUP = `.pp{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;padding:20px;background:rgba(8,6,14,.62);backdrop-filter:blur(5px)}
.pp.on{display:flex}
.pp-c{width:100%;max-width:380px;background:var(--card);color:var(--txt);border:1px solid var(--bor);border-radius:24px;padding:26px 22px 18px;text-align:center;box-shadow:0 30px 80px -20px rgba(0,0,0,.55);animation:ppin .22s ease}
@keyframes ppin{from{transform:translateY(16px) scale(.97);opacity:0}to{transform:none;opacity:1}}
.pp-i{font-size:40px;line-height:1}.pp-t{margin:10px 0 8px;font-size:21px;font-weight:700;letter-spacing:-.3px;overflow-wrap:anywhere}
.pp-p{margin:0 0 18px;color:var(--mut);font-size:15px;line-height:1.5;overflow-wrap:anywhere;white-space:pre-line}
.pp-b{display:block;width:100%;padding:15px;border:0;border-radius:999px;background:var(--ac);color:#fff;font:inherit;font-size:16px;font-weight:600;text-align:center;text-decoration:none;cursor:pointer}
.pp-x{margin-top:12px;padding:8px;border:0;background:none;color:var(--mut);font:inherit;font-size:14px;text-decoration:underline;cursor:pointer}`;
function popupHtml(c, d, op) {
  const pp = c.popup;
  if (!pp || pp.ativo !== true) return '';
  const planos = (d.planos || []).filter((x) => !x.oculto);
  if (!planos.length) return '';
  const alvo = planos.find((x) => x.id === pp.plano_id) || planos.find((x) => x.destaque) || planos[0];
  const titulo = String(pp.titulo || 'Espera um minuto!').slice(0, 80);
  const texto = String(pp.texto || '').slice(0, 240);
  const botao = String(pp.botao || 'Quero aproveitar').slice(0, 40);
  const dispensar = String(pp.dispensar || 'Agora não').slice(0, 40);
  const seg = Math.max(0, Math.min(120, parseInt(pp.segundos, 10) || 0));
  const aberto = !!op.preview && op.foco === 'popup';
  const html = `<div class="pp${aberto ? ' on' : ''}" id="pp" role="dialog" aria-modal="true" aria-labelledby="pp-t"><div class="pp-c"><div class="pp-i" aria-hidden="true">⚠️</div><h2 class="pp-t" id="pp-t">${esc(titulo)}</h2>${texto ? `<p class="pp-p">${esc(texto)}</p>` : ''}<a class="pp-b" id="pp-ok" data-cta data-plano="${esc(alvo.id)}" href="#">${esc(botao)}</a><button type="button" class="pp-x" id="pp-no">${esc(dispensar)}</button></div></div>`;
  if (op.preview) return html;
  const js = `(function(){var b=document.getElementById('pp');if(!b)return;var k='fb_pp_'+${JSON.stringify(String(d.slug || ''))};${pp.sempre === true ? '' : 'try{if(sessionStorage.getItem(k))return;}catch(e){}'}
var ok=false;function ocupado(){var c=document.getElementById('ck'),v=document.getElementById('vm');return !!((c&&c.classList.contains('on'))||(v&&!v.hidden));}
function abre(){if(ok||ocupado())return;ok=true;try{sessionStorage.setItem(k,'1');}catch(e){}b.classList.add('on');}
function fecha(){b.classList.remove('on');}
document.getElementById('pp-no').onclick=fecha;document.getElementById('pp-ok').addEventListener('click',fecha);
b.addEventListener('click',function(e){if(e.target===b)fecha();});document.addEventListener('keydown',function(e){if(e.key==='Escape')fecha();});
document.addEventListener('mouseout',function(e){if(!e.relatedTarget&&e.clientY<=0)abre();});
${seg ? `setTimeout(abre,${seg * 1000});` : ''}})();`;
  return html + `<script>${js}</script>`;
}

/* ---- Seções extras da página de venda: grade de mídia, combo e FAQ. Tudo vem do que o dono cadastrou; desligado por padrão. ---- */
const CSS_EXTRAS = `.sec{margin:14px 14px 0;background:var(--card);border:1px solid var(--bor);border-radius:20px;padding:16px}
.sec h2{margin:0 0 12px}
.mf{position:absolute;opacity:0;pointer-events:none}
.mfs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}
.mfs label{padding:7px 14px;border-radius:99px;background:var(--soft);color:var(--mut);font-size:13px;font-weight:500;cursor:pointer;border:1px solid transparent}
#mf0:checked~.mfs [for=mf0],#mf1:checked~.mfs [for=mf1],#mf2:checked~.mfs [for=mf2],#mf3:checked~.mfs [for=mf3]{background:var(--ac);color:#fff}
#mf1:checked~.mg .mi:not([data-t=foto]),#mf2:checked~.mg .mi:not([data-t=video]),#mf3:checked~.mg .mi:not([data-v="1"]){display:none}
.mg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.mi{position:relative;border:0;padding:0;font:inherit;aspect-ratio:3/4;border-radius:12px;overflow:hidden;background:var(--soft);display:block;color:#fff;text-decoration:none}
.mi img{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;-webkit-user-drag:none}
div.mi{cursor:default;-webkit-user-select:none;user-select:none}
button.mi,a.mi{cursor:pointer}
.vm[hidden]{display:none}.vm{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.82);display:grid;place-items:center;padding:16px}
.vm-c{position:relative;width:100%;max-width:420px;display:grid;gap:12px}
.vm-c video{width:100%;max-height:70vh;border-radius:16px;background:#000;display:block}
.vm-x{position:absolute;top:-14px;right:-6px;z-index:1;width:34px;height:34px;border-radius:50%;border:0;background:#fff;color:#111;font-size:22px;line-height:1;cursor:pointer}
.mi[data-v="1"] img{filter:blur(14px) brightness(.8);transform:scale(1.15)}
.mi .tg{position:absolute;font-size:11px;font-weight:600;padding:2px 8px;border-radius:99px;background:rgba(0,0,0,.6)}
.mi .tg.vip{top:6px;left:6px;background:var(--ac)}
.mi .tg.du{bottom:6px;right:6px}
.mi .pl{position:absolute;top:6px;right:6px;width:24px;height:24px;border-radius:50%;background:rgba(0,0,0,.6);display:grid;place-items:center}
.cb{border:2px solid var(--ac)}
.cb ul{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:8px;font-size:14px}
.cb li{display:flex;gap:8px;align-items:flex-start}.cb li:before{content:"✓";color:var(--ac);font-weight:700}
.cb .plano{margin:0}
.fq details{border-top:1px solid var(--bor);padding:12px 0}.fq details:first-of-type{border-top:0;padding-top:0}
.fq summary{cursor:pointer;font-weight:600;font-size:14px;list-style:none;display:flex;justify-content:space-between;gap:10px}
.fq summary::-webkit-details-marker{display:none}.fq summary:after{content:"+";color:var(--mut);font-size:18px;line-height:1}
.fq details[open] summary:after{content:"–"}
.fq p{margin:8px 0 0;color:var(--mut);font-size:14px;line-height:1.55;white-space:pre-line}`;

function extrasHtml(c, d, href) {
  const planos = (d.planos || []).filter((x) => !x.oculto);
  const todos = d.planos || [];
  const alvoDe = (id) => planos.find((x) => x.id === id) || planos.find((x) => x.destaque) || planos[0] || null;
  let midias = '', combo = '', faq = '';

  const m = c.midias;
  if (m && m.ativo === true) {
    const itens = (Array.isArray(m.itens) ? m.itens : []).map((it) => ({
      url: https(it && it.url), tipo: it && it.tipo === 'video' ? 'video' : 'foto',
      duracao: String((it && it.duracao) || '').replace(/[^0-9:]/g, '').slice(0, 8), vip: !!(it && it.vip),
      clipe: it && it.tipo === 'video' ? https(it.clipe) : '',
    })).filter((it) => it.url).slice(0, 12);
    if (itens.length) {
      const alvo = alvoDe(m.plano_id);
      const alvoAttr = alvo ? ` data-plano="${esc(alvo.id)}"` : '';
      const temV = itens.some((i) => i.tipo === 'video'), temF = itens.some((i) => i.tipo === 'foto'), temP = itens.some((i) => i.vip);
      // Vídeo com clipe de prévia: toque abre o player. Vídeo VIP sem clipe: abre o pagamento. Foto e o resto: não clicam.
      const tile = (it) => {
        const toca = it.tipo === 'video' && it.clipe;
        const pago = !toca && it.tipo === 'video' && it.vip;
        const tag = toca ? 'button' : pago ? 'a' : 'div';
        const attrs = toca ? ` type="button" data-play="${esc(it.clipe)}" aria-label="Ver prévia"` : pago ? ` data-cta${alvoAttr} href="${esc(href)}"` : '';
        return `<${tag} class="mi" data-t="${it.tipo}" data-v="${it.vip ? 1 : 0}"${attrs}><img src="${esc(it.url)}" alt="" loading="lazy">${it.vip ? '<span class="tg vip">VIP</span>' : ''}${it.tipo === 'video' ? `<span class="pl"><svg viewBox="0 0 24 24" width="12" height="12" fill="#fff"><path d="M8 5v14l11-7z"/></svg></span>${it.duracao ? `<span class="tg du">${esc(it.duracao)}</span>` : ''}` : ''}</${tag}>`;
      };
      const temClipe = itens.some((i) => i.tipo === 'video' && i.clipe);
      const player = temClipe ? `<div class="vm" id="vm" hidden><div class="vm-c"><button type="button" class="vm-x" aria-label="Fechar">&times;</button><video id="vm-v" controls playsinline controlslist="nodownload noplaybackrate" disablepictureinpicture></video><a class="plano dest" data-cta${alvoAttr} href="${esc(href)}">${esc(String(c.botao || 'Quero entrar').slice(0, 40))}</a></div></div><script>(function(){var m=document.getElementById('vm');if(!m)return;var v=document.getElementById('vm-v');function f(){m.hidden=true;try{v.pause();}catch(e){}v.removeAttribute('src');v.load();}document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-play]');if(b){v.src=b.getAttribute('data-play');m.hidden=false;var p=v.play();if(p&&p.catch)p.catch(function(){});return;}if(e.target===m||(e.target.closest&&e.target.closest('.vm-x'))||(e.target.closest&&e.target.closest('#vm [data-cta]')))f();});document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!m.hidden)f();});})();</script>` : '';
      const filtros = `<input class="mf" type="radio" name="mf" id="mf0" checked><input class="mf" type="radio" name="mf" id="mf1"><input class="mf" type="radio" name="mf" id="mf2"><input class="mf" type="radio" name="mf" id="mf3"><div class="mfs"><label for="mf0">Todos</label>${temF ? '<label for="mf1">Fotos</label>' : ''}${temV ? '<label for="mf2">Vídeos</label>' : ''}${temP ? '<label for="mf3">Pagos</label>' : ''}</div>`;
      midias = `<div class="sec" id="sec-midias"><h2>${esc(String(m.titulo || 'Conteúdo').slice(0, 40))}</h2>${filtros}<div class="mg">${itens.map(tile).join('')}</div>${player}</div>`;
    }
  }

  const cb = c.combo;
  if (cb && cb.ativo === true && todos.length) {
    const itens = (Array.isArray(cb.itens) ? cb.itens : []).map((x) => String(x).trim().slice(0, 90)).filter(Boolean).slice(0, 8);
    const rot = String(cb.botao || 'Quero este pacote').slice(0, 40);
    const ids = Array.isArray(cb.plano_ids) ? cb.plano_ids : [];
    const escolhidos = ids.map((id) => todos.find((x) => x.id === id)).filter(Boolean).slice(0, 4);
    const lista = (escolhidos.length ? escolhidos : [alvoDe(cb.plano_id)]).filter(Boolean);
    const botoes = !lista.length ? '' : lista.length === 1
      ? `<a class="plano dest" data-cta data-plano="${esc(lista[0].id)}" href="${esc(href)}"><span class="pl-nome">${esc(rot)}</span><b>${esc(brl(lista[0].price))}</b></a>`
      : lista.map((pl, i) => `<a class="plano${i === 0 ? ' dest' : ''}" data-cta data-plano="${esc(pl.id)}" href="${esc(href)}"><span class="pl-nome">${esc(pl.rotulo || pl.name)}</span><b>${esc(brl(pl.price))}</b></a>`).join('');
    combo = `<div class="sec cb" id="sec-combo"><h2>${esc(String(cb.titulo || 'Pacote completo').slice(0, 50))}</h2>${itens.length ? `<ul>${itens.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${botoes}</div>`;
  }

  const fq = c.faq;
  if (fq && fq.ativo === true) {
    const itens = (Array.isArray(fq.itens) ? fq.itens : []).map((x) => ({ p: String((x && x.p) || '').trim().slice(0, 120), r: String((x && x.r) || '').trim().slice(0, 500) })).filter((x) => x.p && x.r).slice(0, 8);
    if (itens.length) faq = `<div class="sec fq" id="sec-faq"><h2>${esc(String(fq.titulo || 'Perguntas frequentes').slice(0, 50))}</h2>${itens.map((x) => `<details><summary>${esc(x.p)}</summary><p>${esc(x.r)}</p></details>`).join('')}</div>`;
  }
  return { css: (midias || combo || faq) ? CSS_EXTRAS : '', midias, combo, faq };
}

/* Visual claro com degradê (opcional: estilo.degrade) e extras de perfil */
const CSS_BASE_EXTRA = `.vf{display:inline-grid;place-items:center;vertical-align:middle;margin-left:6px;color:var(--ac)}
.promo{margin:0}.promo summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;margin:18px 0 8px;font-size:15px;font-weight:700}
.promo summary::-webkit-details-marker{display:none}.promo summary:after{content:"";width:8px;height:8px;border-right:2px solid var(--mut);border-bottom:2px solid var(--mut);transform:rotate(45deg);margin-right:4px;transition:transform .15s}
.promo[open] summary:after{transform:rotate(-135deg)}
.lm{position:absolute;opacity:0;pointer-events:none}
.bio.cl{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.lm:checked~.bio.cl{display:block;-webkit-line-clamp:unset}
.lm-b{display:inline-block;margin-top:6px;font-size:13px;font-weight:600;color:var(--ac);cursor:pointer}
.lm:checked~.lm-b{display:none}`;
const CSS_DEGRADE = `.plano{background:linear-gradient(45deg,var(--ac) 0%,color-mix(in srgb,var(--ac) 88%,#fff) 15%,color-mix(in srgb,var(--ac) 72%,#fff) 40%,color-mix(in srgb,var(--ac) 58%,#fff) 60%,color-mix(in srgb,var(--ac) 75%,#f3a0a0) 100%);color:#111;box-shadow:0 3px 10px color-mix(in srgb,var(--ac) 20%,transparent);min-height:48px;padding:6px 16px 6px 20px}
.plano b{background:rgba(255,255,255,.4);border-radius:99px;padding:3px 10px;font-weight:800;color:#111}
.plano.dest{box-shadow:0 0 0 2px color-mix(in srgb,var(--ac) 35%,transparent),0 3px 10px color-mix(in srgb,var(--ac) 20%,transparent)}`;

// fontes que o dono escolhe na Aparência (padrão continua Poppins)
const FONTES_TELA = {
  padrao: ['Poppins', 'Poppins:wght@400;500;600;700;800'],
  inter: ['Inter', 'Inter:wght@400;500;600;700;800'],
  jakarta: ["'Plus Jakarta Sans'", 'Plus+Jakarta+Sans:wght@400;500;600;700;800'],
  arredondada: ['Nunito', 'Nunito:wght@400;600;700;800'],
  serifada: ["'Playfair Display'", 'Playfair+Display:wght@400;600;700;800'],
  condensada: ['Oswald', 'Oswald:wght@400;500;600;700'],
  mono: ["'JetBrains Mono'", 'JetBrains+Mono:wght@400;600;700;800'],
  sistema: ['system-ui', ''],
};
/* ---------------- Página montada em blocos (config.blocos) ----------------
   Lista ordenada. Seções fixas: perfil, planos, links, feed, midias, combo, faq. O resto são blocos livres.
   Sem config.blocos a página sai exatamente na ordem antiga. */
const CSS_BLOCOS = `.bl{margin:14px 14px 0}.bl-c{background:var(--card);border:1px solid var(--bor);border-radius:20px;padding:16px}
.bl-tt{margin:0;font-weight:800;letter-spacing:-.02em;line-height:1.15;text-wrap:balance;overflow-wrap:break-word}.bl-tt.m{font-size:22px}.bl-tt.g{font-size:28px}.bl-tt.e{font-size:36px}
.bl-ol{margin:0 0 4px;font-size:13px;font-weight:600;color:var(--ac)}.bl-tx{margin:0;font-size:15px;line-height:1.6;white-space:pre-line;color:var(--mut);overflow-wrap:break-word}
.bl-cen{text-align:center}.bl-hr{border:0;border-top:1px solid var(--bor)}
.bl-img{display:block;width:100%;border-radius:20px}.bl-capa{height:180px;border-radius:20px;background:var(--soft) center/cover}
.bl-leg{margin:8px 0 0;font-size:13px;color:var(--mut);text-align:center}
.bl-gal{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.bl-gal img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:14px;display:block}
.bl-av{display:block;padding:11px 16px;border-radius:14px;background:color-mix(in srgb,var(--ac) 16%,var(--card));border:1px solid color-mix(in srgb,var(--ac) 40%,transparent);text-align:center;font-size:14px;font-weight:600}
.bl-rl{text-align:center}.bl-rl p{margin:0 0 10px;font-size:14px;font-weight:600;color:var(--mut)}.bl-rl div{display:flex;justify-content:center;gap:8px}
.bl-rl b{min-width:58px;padding:9px 6px;border-radius:12px;background:var(--soft);font-size:23px;line-height:1.1;font-variant-numeric:tabular-nums}.bl-rl small{display:block;margin-top:3px;font-size:11px;font-weight:500;color:var(--mut)}
.bl h2{margin:0 0 12px}.bl-ls{list-style:none;margin:0;padding:0;display:grid;gap:10px;font-size:15px;line-height:1.4}.bl-ls li{display:flex;gap:10px}.bl-ls svg{flex:0 0 auto;margin-top:1px;color:var(--ac)}
.bl-nm{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.bl-nm div{padding:14px;border-radius:14px;background:var(--soft)}.bl-nm b{display:block;font-size:21px;line-height:1.2;font-variant-numeric:tabular-nums;overflow-wrap:break-word}.bl-nm span{font-size:13px;color:var(--mut)}
.bl-dp{margin:0;font-size:17px;line-height:1.45;font-weight:600}.bl-dp+p{margin:8px 0 0;font-size:13px;color:var(--mut)}
.bl-vd{position:relative;aspect-ratio:16/9;border-radius:20px;overflow:hidden;background:#000 center/cover}.bl-vd iframe{position:absolute;inset:0;width:100%;height:100%;border:0}.bl-vd i{position:absolute;inset:0;margin:auto;width:62px;height:44px;border-radius:12px;background:rgba(0,0,0,.72);display:grid;place-items:center}
.bl-rc{display:flex;align-items:center;gap:10px;margin:0 0 14px}.bl-rc .av{width:40px;height:40px;margin:0;border:0;font-size:16px}.bl-rc p{margin:0;padding:9px 14px;border-radius:16px 16px 16px 4px;background:var(--soft);font-size:14px;line-height:1.4}
.bl-of .plano:last-child{margin-bottom:0}.bl-de{display:flex;justify-content:space-between;gap:10px;margin:-3px 6px 12px;font-size:13px;color:var(--mut)}.bl-de b{color:#1f9d55;font-weight:700}
.bl .plano{margin-bottom:10px}.bl .plano.dest .pl-nome{margin-top:0}.bl-bt .plano{margin:0}.cid{margin:6px 0 0;font-size:13px;color:var(--mut)}
[data-bl]{cursor:pointer}[data-bl].bl-on{outline:3px solid var(--ac);outline-offset:3px;border-radius:22px}`;
const SCRIPT_RELOGIO = `(function(){var l=[].slice.call(document.querySelectorAll('[data-fim]'));if(!l.length)return;function p(n){return n<10?'0'+n:''+n;}function t(){l.forEach(function(e){var s=Math.floor((Number(e.getAttribute('data-fim'))-Date.now())/1000);if(s<=0){e.style.display='none';return;}var v=[Math.floor(s/86400),Math.floor(s%86400/3600),Math.floor(s%3600/60),s%60],b=e.querySelectorAll('b');for(var i=0;i<4;i++)b[i].firstChild.nodeValue=p(v[i]);b[0].style.display=v[0]?'':'none';});}t();setInterval(t,1000);})();`;
const idYoutube = (u) => { const m = String(u || '').trim().match(/^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : ''; };
const FIXAS = ['perfil', 'planos', 'links', 'feed', 'midias', 'combo', 'faq'];
// devolve o HTML do bloco livre ou '' quando está vazio/inválido (na prévia, um aviso no lugar)
function blocoHtml(b, d, x) {
  const t = (v, n) => String(v ?? '').trim().slice(0, n);
  const vazio = (msg) => (x.preview ? `<div class="bl bl-c bl-cen"><p class="bl-tx">${esc(msg)}</p></div>` : '');
  const cen = b.alin === 'centro' ? ' bl-cen' : '';
  const linhas = (v, n, tam) => String(v ?? '').split('\n').map((l) => l.trim().slice(0, tam)).filter(Boolean).slice(0, n);
  const botao = (nome, preco, attr, dest) => `<a class="plano${dest ? ' dest' : ''}" data-cta${attr} href="${esc(x.href)}"><span class="pl-nome">${esc(nome)}</span><b>${esc(preco)}</b></a>`;
  if (b.t === 'capa') { const u = https(b.url); return u ? `<div class="bl bl-capa" style="background-image:url(&quot;${esc(u)}&quot;)"></div>` : vazio('Capa: envie uma imagem'); }
  if (b.t === 'titulo') { const v = t(b.texto, 120), o = t(b.olho, 60); return v ? `<div class="bl${cen}">${o ? `<p class="bl-ol">${esc(o)}</p>` : ''}<h2 class="bl-tt ${['m', 'g', 'e'].includes(b.tam) ? b.tam : 'g'}">${esc(v)}</h2></div>` : vazio('Título: escreva o texto'); }
  if (b.t === 'texto') { const v = t(b.texto, 1500); return v ? `<div class="bl${cen}"><p class="bl-tx">${esc(v)}</p></div>` : vazio('Texto: escreva o parágrafo'); }
  if (b.t === 'espaco') return `<div style="height:${Math.min(120, Math.max(8, parseInt(b.altura, 10) || 28))}px"></div>`;
  if (b.t === 'divisor') return '<hr class="bl bl-hr">';
  if (b.t === 'aviso') { const v = t(b.texto, 140); return v ? `<div class="bl bl-av">${esc(v)}</div>` : vazio('Aviso: escreva o texto'); }
  if (b.t === 'contador') {
    const f = Date.parse(b.fim || '');
    if (!Number.isFinite(f)) return vazio('Contador: escolha quando termina');
    if (f <= Date.now()) return vazio('Contador: o prazo já passou, então ele não aparece na página');
    return `<div class="bl bl-c bl-rl" data-fim="${f}"><p>${esc(t(b.texto, 60) || 'Termina em')}</p><div>${['dias', 'horas', 'min', 'seg'].map((n) => `<b>00<small>${n}</small></b>`).join('')}</div></div>`;
  }
  if (b.t === 'lista') { const it = linhas(b.itens, 12, 120), h = t(b.titulo, 60); return it.length ? `<div class="bl bl-c">${h ? `<h2>${esc(h)}</h2>` : ''}<ul class="bl-ls">${it.map((i) => `<li><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>${esc(i)}</span></li>`).join('')}</ul></div>` : vazio('Lista: escreva os itens'); }
  if (b.t === 'numeros') { const it = linhas(b.itens, 6, 60).map((l) => { const [n, ...q] = l.split('|'); return [n.trim(), q.join('|').trim()]; }).filter((q) => q[0]); return it.length ? `<div class="bl bl-c bl-nm">${it.map(([n, q]) => `<div><b>${esc(n)}</b><span>${esc(q)}</span></div>`).join('')}</div>` : vazio('Números: escreva os seus'); }
  if (b.t === 'depoimento') { const v = t(b.texto, 400), a = t(b.autor, 60); return v ? `<div class="bl bl-c"><p class="bl-dp">“${esc(v)}”</p>${a ? `<p>${esc(a)}</p>` : ''}</div>` : vazio('Depoimento: escreva a frase'); }
  if (b.t === 'imagem') { const u = https(b.url), l = t(b.legenda, 140); return u ? `<div class="bl"><img class="bl-img" src="${esc(u)}" alt="${esc(l)}" loading="lazy">${l ? `<p class="bl-leg">${esc(l)}</p>` : ''}</div>` : vazio('Imagem: envie uma foto'); }
  if (b.t === 'galeria') { const f = (Array.isArray(b.fotos) ? b.fotos : []).map(https).filter(Boolean).slice(0, 12); return f.length ? `<div class="bl bl-gal">${f.map((u) => `<img src="${esc(u)}" alt="" loading="lazy">`).join('')}</div>` : vazio('Galeria: envie as fotos'); }
  if (b.t === 'video') {
    const id = idYoutube(b.url); if (!id) return vazio('Vídeo: cole um link do YouTube');
    return x.preview ? `<div class="bl bl-vd" style="background-image:url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)"><i><svg viewBox="0 0 24 24" width="22" height="22" fill="#fff"><path d="M8 5v14l11-7z"/></svg></i></div>`
      : `<div class="bl bl-vd"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0" title="Vídeo" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
  }
  if (b.t === 'botao') {
    const v = t(b.texto, 40);
    if (b.acao === 'link') { const u = https(b.url); return v && u ? `<div class="bl bl-bt"><a class="plano dest" href="${esc(x.preview ? '#' : u)}" target="_blank" rel="noopener noreferrer"><span class="pl-nome">${esc(v)}</span><b>→</b></a></div>` : vazio('Botão: escreva o texto e o endereço https://'); }
    if (b.acao === 'bot') return `<div class="bl bl-bt"><a class="plano dest" data-cta href="${esc(x.bot)}"><span class="pl-nome">${esc(v || 'Entrar no Telegram')}</span><b>→</b></a></div>`;
    const pl = (d.planos || []).find((q) => q.id === b.plano_id);
    return pl ? `<div class="bl bl-bt">${botao(v || pl.rotulo || pl.name, brl(pl.price), ` data-plano="${esc(pl.id)}"`, true)}</div>` : vazio('Botão: escolha o plano');
  }
  if (b.t === 'ofertas') {
    const it = (Array.isArray(b.itens) ? b.itens : []).map((i) => ({ ...i, pl: (d.planos || []).find((q) => q.id === (i && i.plano_id)) })).filter((i) => i.pl).slice(0, 8);
    if (!it.length) return vazio('Ofertas: marque os planos');
    const h = t(b.titulo, 60), rc = t(b.recado, 140), mi = t(b.miudo, 200);
    return `<div class="bl bl-c bl-of">${h ? `<h2>${esc(h)}</h2>` : ''}${rc ? `<div class="bl-rc"><div class="av">${x.avatar}</div><p>${esc(rc)}</p></div>` : ''}${it.map((i, n) => {
      const de = Number(String(i.de ?? '').replace(',', '.')) || 0, por = Number(i.pl.price), pct = de > por ? Math.round((1 - por / de) * 100) : 0;
      return botao(t(i.nome, 60) || i.pl.rotulo || i.pl.name, brl(por), ` data-plano="${esc(i.pl.id)}"`, n === 0) + (de > por ? `<div class="bl-de"><span>Antes <s>${esc(brl(de))}</s></span>${pct ? `<b>Economize ${pct}%</b>` : ''}</div>` : '');
    }).join('')}${mi ? `<p class="bl-leg">${esc(mi)}</p>` : ''}</div>`;
  }
  return '';
}

export function renderTela(d, op = {}) {
  const html = montarTela(d, op);
  return op.preview || !op.base ? html : html.replace(RE_FOTO_MIDIA, (_, c) => op.base + '/midia/' + c);
}
function montarTela(d, op) {
  const c = d.config || {};
  if (c.tipo === 'bio') return renderBio(d, op);
  if (c.tipo === 'presell') return renderPresell(d, op);
  const p = c.perfil || {};
  const est = c.estilo || {};
  const cont = c.contadores || {};
  const claro = est.tema === 'claro';
  const acento = corHex(est.cor, '#8b5cf6');
  const foto = https(p.foto);
  const banner = https(p.banner);
  const logo = https(p.logo);
  const preview = !!op.preview;
  // "Quando o cliente toca no botão": gera o PIX na página (padrão) ou abre um link do dono
  const linkAcao = c.acao === 'link' ? https(c.acaoUrl) : '';
  const href = preview ? '#' : (linkAcao || ctaUrl(d, op));
  const fonte = FONTES_TELA[est.fonte] || FONTES_TELA.padrao;
  const nome = String(p.nome || d.nome || 'Seu nome').slice(0, 80);
  const usuario = String(p.usuario || '').replace(/^@+/, '').slice(0, 40);
  const inicial = esc((nome.trim()[0] || 'N').toUpperCase());

  const planoHtml = (pl) => `
      <a class="plano${pl.destaque ? ' dest' : ''}" data-cta data-plano="${esc(pl.id)}" href="${esc(href)}">
        ${pl.destaque ? '<span class="sel">Mais escolhido</span>' : ''}
        <span class="pl-nome">${esc(pl.rotulo || pl.name)}</span>
        <b>${esc(brl(pl.price))}</b>
      </a>`;
  const listaPl = (d.planos || []).filter((x) => !x.oculto);
  // O dono escolhe plano a plano quem vai para "Promoções" (pl.promo). Sem nenhuma escolha salva:
  // c.promoDesde (número) ou, se também não existir, o automático (1º plano fora, os demais dentro).
  const tituloPromo = esc(String(c.textos?.promocoes || 'Promoções').slice(0, 40));
  const explicito = listaPl.some((pl) => typeof pl.promo === 'boolean');
  let fora = listaPl, dentro = [];
  if (explicito) {
    fora = listaPl.filter((pl) => pl.promo !== true); dentro = listaPl.filter((pl) => pl.promo === true);
  } else {
    const corte = (c.promoDesde === undefined || c.promoDesde === null || c.promoDesde === '') ? 1 : (Math.floor(Number(c.promoDesde)) || 0);
    if (corte > 0 && corte < listaPl.length) { fora = listaPl.slice(0, corte); dentro = listaPl.slice(corte); }
  }
  const planos = fora.map(planoHtml).join('') + (dentro.length ? `<details class="promo" open><summary>${tituloPromo}</summary>${dentro.map(planoHtml).join('')}</details>` : '');
  const semPlanos = !planos ? `<a class="plano dest" data-cta href="${esc(href)}"><span class="pl-nome">${esc(c.botao || 'Quero entrar')}</span><b>→</b></a>` : '';


  const redesHtml = Object.keys(REDES).map((k) => {
    const u = urlRede(k, c.redes?.[k]);
    return u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" aria-label="${REDES[k].nome}">${REDES[k].svg}</a>` : '';
  }).join('');
  const links = (Array.isArray(c.links) ? c.links : []).slice(0, 8).map((l) => {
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

  // Aparência avançada: só entra o que o dono mudou
  const cx = est.cores || {}, hx = (v) => /^#[0-9a-fA-F]{6}$/.test(v || '');
  const temaDono = [['bg', 'fundo'], ['card', 'cartao'], ['txt', 'texto'], ['mut', 'apoio']].filter(([, k]) => hx(cx[k])).map(([v, k]) => `;--${v}:${cx[k]}`).join('')
    + (hx(cx.fundo) || hx(cx.cartao) || hx(cx.texto) ? ';--soft:color-mix(in srgb,var(--txt) 7%,var(--card));--tela:var(--soft)' : '');
  const raio = est.cantos === undefined || est.cantos === null || est.cantos === '' ? null : Math.min(36, Math.max(0, parseInt(est.cantos, 10) || 0));
  const larg = est.largura ? Math.min(720, Math.max(360, parseInt(est.largura, 10) || 480)) : null;
  const FT_MARCA = FONTES_TELA[est.marcaFonte] || null;
  const cssDono = `${hx(cx.botaoTexto) ? `.plano,.plano b,.plano .pl-nome{color:${cx.botaoTexto}}` : ''}${raio !== null ? `.cartao,.post,.abas,.sec,.bl-c,.bl-img,.bl-capa,.bl-vd{border-radius:${raio}px}` : ''}${larg ? `.pag{max-width:${larg}px}` : ''}${FT_MARCA ? `.barra{font-family:${FT_MARCA[0]},sans-serif}` : ''}${est.marcaPeso ? `.barra{font-weight:${[400, 500, 600, 700, 800].includes(Number(est.marcaPeso)) ? Number(est.marcaPeso) : 600}}` : ''}${est.marcaTam ? `.barra{font-size:${Math.min(34, Math.max(14, parseInt(est.marcaTam, 10) || 19))}px}` : ''}${est.marcaItalico === true ? '.barra{font-style:italic}' : ''}`;

  const css = `
*{box-sizing:border-box}html,body{margin:0}
body{${tema}${temaDono};--ac:${acento};background:var(--bg);color:var(--txt);font-family:${fonte[0]},Poppins,Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased;min-height:100vh}
.pag{max-width:480px;margin:0 auto;padding:0 0 40px}
.redes{display:flex;gap:10px;margin:12px 0 0;flex-wrap:wrap}.redes a{width:38px;height:38px;border-radius:50%;background:var(--soft);display:grid;place-items:center;color:var(--txt);text-decoration:none;transition:transform .15s}.redes a:hover{transform:translateY(-1px)}
.logo{max-height:34px;max-width:70%;object-fit:contain;display:inline-block;vertical-align:middle}
.barra{height:56px;line-height:56px;text-align:center;font-weight:600;font-size:19px;letter-spacing:-.3px;border-bottom:1px solid var(--bor);background:var(--card);padding:0 16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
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
.pl-nome{display:flex;flex-direction:column;line-height:1.2;font-weight:700;font-size:18px;letter-spacing:-.2px}
.pl-nome small{font-weight:500;font-size:11px;opacity:.85;margin-top:2px}
.plano b{font-weight:600;font-size:15px;white-space:nowrap}
.plano.dest .pl-nome{margin-top:8px}.sel{position:absolute;top:-9px;left:18px;background:#fff;color:#111;font-size:9.5px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;padding:2px 9px;border-radius:99px;box-shadow:0 1px 4px rgba(0,0,0,.15)}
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
.trava.tv{position:relative;display:block;width:100%;background:#0b0a10;overflow:hidden;color:#fff}
.trava.tv video{display:block;width:100%;height:auto;aspect-ratio:auto 4/5;max-height:85vh;object-fit:contain;background:#0b0a10}
.trava.tv.bl video{filter:blur(14px);transform:scale(1.12)}
.trava.tv .tv-fim{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;gap:6px;padding:36px 12px 14px;background:linear-gradient(to top,rgba(0,0,0,.65),rgba(0,0,0,0));color:#fff}
.trava.tv .tv-fim .trava-ct{color:#fff}
.by{margin:18px 0 0;text-align:center;color:var(--mut);opacity:.6;font-size:11px}`;
  const beneficios = (Array.isArray(c.beneficios) && c.beneficios.length ? c.beneficios : BENEFICIOS_PADRAO).map((x) => String(x).trim().slice(0, 80)).filter(Boolean).slice(0, 6);
  const dadosCk = {
    slug: d.slug, api: API_CHECKOUT, preview, nome, usuario, inicial: (nome.trim()[0] || 'N').toUpperCase(), foto, banner, beneficios,
    planos: (d.planos || []).map((pl) => ({ id: pl.id, name: pl.name, rotulo: pl.rotulo || '', price: Number(pl.price), dias: Math.max(0, parseInt(pl.duration_days, 10) || 0) })),
    extras: listaExtras(d),
    msgPix: String(c.msgPix || '').trim().slice(0, 300),
    entrega: (() => {
      const en = c.entrega || {};
      const o = { titulo: String(en.titulo || '').trim().slice(0, 60), texto: String(en.texto || '').trim().slice(0, 240), botao: String(en.botao || '').trim().slice(0, 40) };
      // a configuração privada (ofertas) só chega aqui na prévia do painel: a função pública tira 'ofertas' do que manda
      if (preview) o.destinos = (((c.ofertas || {}).entrega || {}).destinos || []).filter((x) => x && https(x.url) && String(x.texto || '').trim()).slice(0, 5).map((x) => ({ texto: String(x.texto).slice(0, 40), url: https(x.url) }));
      return o;
    })(),
    previaEntrega: preview && op.foco === 'entrega',
    ofertasPos: preview && Array.isArray(d.ofertasPos) ? d.ofertasPos : undefined,
  };
  const modalCk = dadosCk.planos.length && !linkAcao
    ? `<div class="ck" id="ck"><div class="ck-sheet" id="ck-body"></div></div><script>window.__T=${JSON.stringify(dadosCk).replace(/</g, '\\u003c')};</script><script>${SCRIPT_CK}</script>`
    : '';
  const ex = extrasHtml(c, d, href);
  // Vídeo de prévia no lugar do cadeado: c.postVideo {ativo, url (https), borrar}. Toque abre o pagamento.
  const pv = c.postVideo || {};
  const pvUrl = pv.ativo === true ? https(pv.url) : '';
  const travaHtml = pvUrl
    ? `<a class="trava tv${pv.borrar === true ? ' bl' : ''}" data-cta href="${esc(href)}">${preview ? `<video src="${esc(pvUrl)}#t=0.1" muted loop playsinline autoplay preload="metadata" disablepictureinpicture aria-hidden="true"></video>` : `<video data-src="${esc(pvUrl)}#t=0.1" muted loop playsinline preload="none" disablepictureinpicture aria-hidden="true"></video><script>${SCRIPT_VIDEO}</script>`}<span class="tv-fim"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONES.bloqueados}</svg><span class="trava-ct">${contadores}</span></span></a>`
    : `<a class="trava" data-cta href="${esc(href)}"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONES.bloqueados}</svg><span class="trava-ct">${contadores}</span></a>`;
  const FOCOS = { links: 'sec-links', planos: 'sec-planos', contadores: 'sec-abas', midias: 'sec-midias', video: 'sec-post', combo: 'sec-combo', faq: 'sec-faq' };
  // nas abas de oferta, a prévia abre o pagamento sozinha para mostrar os cartões de extras
  // só abre o pagamento na prévia quando a oferta da aba aparece mesmo nele (order bump, ou upsell/downsell com "mostrar no pagamento");
  // sem animação: a prévia recarrega a cada tecla e a folha ficava meio transparente por cima da página
  const ofertaNaPagina = ['bump', 'upsell', 'downsell'].includes(op.foco) && listaExtras(d).some((x) => x.tipo === op.foco);
  const abreOferta = preview && op.foco === 'entrega' ? '<style>.ck-sheet{animation:none!important}</style>' : preview && ofertaNaPagina ? `<style>.ck-sheet{animation:none!important}</style><script>window.addEventListener('load',function(){var a=document.querySelector('[data-plano]');if(a)a.click();});</script>` : '';
  const focoCk = preview && FOCOS[op.foco] ? `<script>(function(){var e=document.getElementById(${JSON.stringify(FOCOS[op.foco])});if(e)e.scrollIntoView({block:'center'});})();</script>` : '';
  const titulo = esc(nome);
  const tituloAba = esc(String(c.tituloAba || '').trim().slice(0, 70)) || titulo;
  const og = foto ? `<meta property="og:image" content="${esc(foto)}">` : '';
  const parte = {
    perfil: `<div class="topo"><div class="av">${foto ? `<img src="${esc(foto)}" alt="">` : inicial}</div><div class="cts">${contadores}</div></div>
<h1>${titulo}${p.verificado !== false ? '<span class="vf" title="Verificado"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 1.8 3-.1 1 2.8 2.4 1.8-.9 2.9.9 2.9-2.4 1.8-1 2.8-3-.1L12 22l-2.4-1.8-3 .1-1-2.8-2.4-1.8.9-2.9-.9-2.9 2.4-1.8 1-2.8 3 .1z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg></span>' : ''}</h1>${usuario ? `<p class="usr">@${esc(usuario)}</p>` : ''}${String(p.cidade || '').trim() ? `<p class="cid">${esc(String(p.cidade).trim().slice(0, 60))}</p>` : ''}${redesHtml ? `<div class="redes">${redesHtml}</div>` : ''}${p.bio ? (est.degrade === true && String(p.bio).length > 120 ? `<input class="lm" type="checkbox" id="lm"><p class="bio cl">${esc(p.bio)}</p><label class="lm-b" for="lm">Ler mais</label>` : `<p class="bio">${esc(p.bio)}</p>`) : ''}`,
    planos: `<h2 id="sec-planos">${esc(c.textos?.planos || 'Assinaturas')}</h2>${planos}${semPlanos}`,
    links: `${links ? `<h2 id="sec-links">${esc(c.textos?.links || 'Links')}</h2>${links}` : ''}`,
    feed: `${cont.mostrar ? `<div class="abas" id="sec-abas"><div class="aba on"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 19h4"/></svg>${inteiro(cont.fotos)} Postagens</div><div class="aba"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2.5"/><path d="m3 9 18-3M7.5 4.8 9 8M13 3.8 14.5 7"/><path d="m10.5 13 4.5 2.5-4.5 2.5z"/></svg>${inteiro(cont.videos)} Mídias</div></div>
<div class="post" id="sec-post"><div class="post-top"><div class="av">${foto ? `<img src="${esc(foto)}" alt="">` : inicial}</div><div>${titulo}${usuario ? `<small>@${esc(usuario)}</small>` : ''}</div><i>&#8942;</i></div>
${travaHtml}</div>` : ''}`,
    midias: ex.midias, combo: ex.combo, faq: ex.faq,
  };
  const rodapeHtml = `${c.rodape ? `<p class="rod">${esc(c.rodape)}</p>` : ''}`;
  const blocos = Array.isArray(c.blocos) && c.blocos.length ? c.blocos.filter((x) => x && typeof x === 'object' && !x.off).slice(0, 60) : null;
  let meio;
  if (!blocos) {
    meio = `<div class="cartao"><div class="ban"></div><div class="corpo">${parte.perfil}
${parte.planos}
${parte.links}
${rodapeHtml}</div></div>
${parte.feed}
${ex.midias}${ex.combo}${ex.faq}`;
  } else {
    // perfil, planos e links seguidos ficam no mesmo cartão; separados, cada um ganha o seu
    const feitos = new Set(), saida = [];
    let cartao = null;
    const sel = op.foco === 'blocos' ? op.bloco : null;
    const marca = (id) => (preview ? ` data-bl="${esc(id)}"${sel === id ? ' class="bl-on"' : ''}` : '');
    const fecha = () => { if (cartao) { saida.push(cartao); cartao = null; } };
    const cxBloco = { preview, href, bot: preview ? '#' : ctaUrl(d, op), avatar: foto ? `<img src="${esc(foto)}" alt="">` : inicial };
    for (const b of blocos) {
      const fixa = FIXAS.includes(b.t);
      if (fixa) { if (feitos.has(b.t)) continue; feitos.add(b.t); }
      const id = fixa ? b.t : String(b.id || '');
      if (['perfil', 'planos', 'links'].includes(b.t)) {
        const h = parte[b.t]; if (!h.trim()) continue;
        if (b.t === 'perfil') { fecha(); cartao = { ban: true, h: '' }; }
        if (!cartao) cartao = { ban: false, h: '' };
        cartao.h += `<div${marca(id)}>${h}</div>`;
        continue;
      }
      const h = fixa ? parte[b.t] : blocoHtml(b, d, cxBloco);
      if (!h) continue;
      fecha(); saida.push(preview ? `<div${marca(id)}>${h}</div>` : h);
    }
    fecha();
    const ult = saida.map((x) => typeof x === 'object').lastIndexOf(true);
    meio = saida.map((x, n) => (typeof x === 'object' ? `<div class="cartao">${x.ban ? '<div class="ban"></div>' : ''}<div class="corpo">${x.h}${n === ult ? rodapeHtml : ''}</div></div>` : x)).join('\n') + (ult < 0 ? rodapeHtml : '')
      + (blocos.some((x) => x.t === 'contador') ? `<script>${SCRIPT_RELOGIO}</script>` : '')
      + (preview && op.foco === 'blocos' ? `<script>document.addEventListener('click',function(e){var x=e.target.closest('[data-bl]');e.preventDefault();e.stopPropagation();if(x)parent.postMessage({telaBloco:x.getAttribute('data-bl')},'*');},true);(function(){var x=document.querySelector('.bl-on');if(x)x.scrollIntoView({block:'center'});})();</script>` : '');
  }
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${tituloAba}</title><meta property="og:title" content="${titulo}"><meta property="og:description" content="${esc(String(p.bio || '').slice(0, 140))}">${og}
${fonte[1] ? `<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=${fonte[1]}&display=swap" rel="stylesheet">` : ''}${FT_MARCA && FT_MARCA[1] && FT_MARCA[1] !== fonte[1] ? `<link href="https://fonts.googleapis.com/css2?family=${FT_MARCA[1]}&display=swap" rel="stylesheet">` : ''}<meta name="robots" content="index,follow"><meta name="theme-color" content="${claro ? '#f4f2f8' : '#07050d'}"><style>${css}${CSS_BASE_EXTRA}${est.degrade === true ? CSS_DEGRADE : ''}${CSS_CK}${ex.css}${c.popup && c.popup.ativo === true ? CSS_POPUP : ''}${blocos ? CSS_BLOCOS : ''}.cid{margin:6px 0 0;font-size:13px;color:var(--mut)}${cssDono}</style></head>
<body><div class="pag"><div class="barra">${logo ? `<img class="logo" src="${esc(logo)}" alt="${titulo}">` : esc(String(p.marca || '').trim().slice(0, 40) || nome)}</div>
${meio}
<p class="by">Feito com FalconBot</p></div>${modalCk}${popupHtml(c, d, op)}${focoCk}${abreOferta}${scripts}</body></html>`;
  // modo link: os botões dos planos viram links comuns (o clique conta no pixel e vai para o endereço do dono)
  return linkAcao ? html.replace(/\sdata-plano="[^"]*"/g, '') : html;
}
