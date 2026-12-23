/* Mapa do Brasil em 3D (Dashboard > Geolocalização).
   Usa o Three.js que o globo já carrega. Cada estado é um bloco que sobe conforme o valor.
   Só desenha quando algo muda (dado, arrasto, passar o mouse): parado, não gasta bateria.
   API: window.Mapa3D.iniciar(host, { formas, vb, dados:{UF:{pct}}, sel, aoPassar, aoClicar }) devolve Promise.
   Sem WebGL a Promise falha e o painel continua com o mapa plano. */
(function(){
  var S = { T:null, pronto:null, host:null, cv:null, rot:null, r:null, cena:null, cam:null, mapa:null, ufs:{}, op:{}, raf:0, ro:null, giro:-0.12, inclin:0.72, sobre:null, arr:null, quieto:false };
  try{ S.quieto = matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  var BASE = 5, ALTO = 34;

  function temWebGL(){ try{ var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }catch(e){ return false; } }
  function carrega(){
    if(S.pronto) return S.pronto;
    if(!temWebGL()) return (S.pronto = Promise.reject(new Error('sem webgl')));
    return (S.pronto = import('/assets/three.module.min.js').then(function(T){ S.T = T; }));
  }
  function aneis(d){
    return d.split('M').filter(Boolean).map(function(p){ return p.replace(/Z/g, '').split('L').map(function(x){ var n = x.trim().split(/\s+/).map(Number); return [n[0], n[1]]; }).filter(function(n){ return isFinite(n[0]) && isFinite(n[1]); }); }).filter(function(a){ return a.length > 2; });
  }
  function area(a){ var s = 0; for(var i = 0, j = a.length - 1; i < a.length; j = i++) s += a[j][0] * a[i][1] - a[i][0] * a[j][1]; return s / 2; }
  function centro(a){ var A = area(a) * 6, x = 0, y = 0; for(var i = 0, j = a.length - 1; i < a.length; j = i++){ var c = a[j][0] * a[i][1] - a[i][0] * a[j][1]; x += (a[j][0] + a[i][0]) * c; y += (a[j][1] + a[i][1]) * c; } return [x / A, y / A]; }

  function monta(formas, vb){
    var T = S.T, cx = vb[2] / 2, cy = vb[3] / 2;
    S.cv = document.createElement('canvas');
    S.cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';
    S.cv.setAttribute('aria-hidden', 'true');
    S.rot = document.createElement('div'); S.rot.className = 'geo-rot'; S.rot.setAttribute('aria-hidden', 'true');
    S.r = new T.WebGLRenderer({ canvas:S.cv, antialias:true, alpha:true, powerPreference:'low-power' });
    S.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); S.r.setClearColor(0, 0);
    S.cena = new T.Scene(); S.cam = new T.PerspectiveCamera(28, 1, 10, 4000);
    S.cena.add(new T.AmbientLight(0xffffff, 1.5));
    var sol = new T.DirectionalLight(0xffffff, 2.2); sol.position.set(-260, 180, 520); S.cena.add(sol);
    S.mapa = new T.Group(); S.cena.add(S.mapa);
    var df = formas.DF ? aneis(formas.DF)[0] : null;
    Object.keys(formas).forEach(function(uf){
      var as = aneis(formas[uf]), maior = as.slice().sort(function(a, b){ return Math.abs(area(b)) - Math.abs(area(a)); })[0], pts = [];
      var P = function(n){ return new T.Vector2(n[0] - cx, cy - n[1]); };
      var shapes = as.map(function(a){ return new T.Shape(a.map(P)); });
      if(uf === 'GO' && df) shapes[0].holes.push(new T.Path(df.map(P)));
      as.forEach(function(a){ for(var i = 0; i < a.length; i++){ var p = P(a[i]), q = P(a[(i + 1) % a.length]); pts.push(p.x, p.y, 1.004, q.x, q.y, 1.004); } });
      var topo = new T.MeshLambertMaterial(), lado = new T.MeshLambertMaterial(), g = new T.Group();
      var m = new T.Mesh(new T.ExtrudeGeometry(shapes, { depth:1, bevelEnabled:false, curveSegments:1 }), [topo, lado]); m.userData.uf = uf;
      var lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
      var lm = new T.LineBasicMaterial({ transparent:true }), l = new T.LineSegments(lg, lm);
      g.add(m, l); g.scale.z = BASE; S.mapa.add(g);
      var c = P(centro(maior)), sp = document.createElement('span'); sp.textContent = uf; S.rot.appendChild(sp);
      S.ufs[uf] = { g:g, m:m, topo:topo, lado:lado, linha:lm, c:c, sp:sp, area:Math.abs(area(maior)), z:BASE, alvo:BASE, pct:0 };
    });
    S.raio = new T.Raycaster(); S.pt = new T.Vector2();
    eventos();
    S.ro = new ResizeObserver(function(){ medir(); pede(); });
  }
  function cor(nome, reserva){ var v = getComputedStyle(S.host).getPropertyValue(nome).trim() || reserva; var c = new S.T.Color(); try{ c.set(v); }catch(e){ c.set(reserva); } return c; }
  function pinta(){
    var claro = document.documentElement.getAttribute('data-theme') === 'azul';
    var sinal = cor('--signal', '#2f7bff'), base = new S.T.Color(claro ? '#dbe4f3' : '#142a5e'), forte = new S.T.Color(claro ? '#0b2a66' : '#d8e8ff');
    Object.keys(S.ufs).forEach(function(uf){
      var u = S.ufs[uf], c = base.clone(), sel = S.op.sel === uf, so = S.sobre === uf;
      if(u.pct > 0) c.lerp(sinal, .22 + .78 * Math.pow(u.pct, .7));
      if(so) c.lerp(forte, .18);
      u.topo.color.copy(c); u.topo.emissive.copy(sinal).multiplyScalar(u.pct > 0 && !claro ? .12 + .2 * u.pct : 0);
      u.lado.color.copy(c).multiplyScalar(.62);
      u.linha.color.copy(sel || so ? forte : sinal); u.linha.opacity = sel || so ? 1 : (u.pct > 0 ? .75 : .38);
      u.sp.className = (sel ? 'sel ' : '') + (u.pct > 0 ? 'tem' : '');
    });
  }
  function medir(){
    if(!S.host) return; var w = S.host.clientWidth, h = S.host.clientHeight; if(!w || !h) return;
    S.w = w; S.h = h; S.r.setSize(w, h, false); S.cam.aspect = w / h;
    var meia = Math.tan(14 * Math.PI / 180), d = Math.max(178 / meia, 210 / (meia * S.cam.aspect)) * 1.02;
    S.d = d; S.cam.updateProjectionMatrix();
  }
  function desenha(){
    S.raf = 0; if(!S.host || !S.host.isConnected || !S.w) return;
    var mexe = false;
    Object.keys(S.ufs).forEach(function(k){ var u = S.ufs[k], f = u.alvo - u.z; if(Math.abs(f) > .15 && !S.quieto){ u.z += f * .14; mexe = true; } else u.z = u.alvo; u.g.scale.z = u.z; });
    S.mapa.rotation.z = S.giro;
    S.cam.position.set(0, -9 - Math.sin(S.inclin) * S.d, Math.cos(S.inclin) * S.d); S.cam.up.set(0, 1, 0); S.cam.lookAt(0, -9, 8);
    S.r.render(S.cena, S.cam); rotulos();
    if(mexe) pede();
  }
  function rotulos(){
    var v = new S.T.Vector3(), postos = [];
    Object.keys(S.ufs).sort(function(a, b){ return (b === S.op.sel) - (a === S.op.sel) || S.ufs[b].pct - S.ufs[a].pct || S.ufs[b].area - S.ufs[a].area; }).forEach(function(k){
      var u = S.ufs[k]; v.set(u.c.x, u.c.y, u.z + 1).applyAxisAngle(new S.T.Vector3(0, 0, 1), S.giro).project(S.cam);
      var x = (v.x + 1) / 2 * S.w, y = (1 - v.y) / 2 * S.h;
      var cabe = u.pct > 0 || u.area > 1500, bate = postos.some(function(p){ return Math.abs(p[0] - x) < 19 && Math.abs(p[1] - y) < 12; });
      if(!cabe || bate){ u.sp.style.display = 'none'; return; }
      postos.push([x, y]); u.sp.style.display = ''; u.sp.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)';
    });
  }
  function pede(){ if(!S.raf) S.raf = requestAnimationFrame(desenha); }
  function acha(ev){
    var b = S.cv.getBoundingClientRect(); S.pt.set((ev.clientX - b.left) / b.width * 2 - 1, 1 - (ev.clientY - b.top) / b.height * 2);
    S.raio.setFromCamera(S.pt, S.cam); var h = S.raio.intersectObjects(Object.keys(S.ufs).map(function(k){ return S.ufs[k].m; }), false)[0]; return h ? h.object.userData.uf : null;
  }
  function eventos(){
    var c = S.cv;
    c.addEventListener('pointerdown', function(ev){ S.arr = { x:ev.clientX, y:ev.clientY, g:S.giro, i:S.inclin, andou:false, toque:ev.pointerType === 'touch' }; try{ c.setPointerCapture(ev.pointerId); }catch(e){} });
    c.addEventListener('pointermove', function(ev){
      if(S.arr){
        var dx = ev.clientX - S.arr.x, dy = ev.clientY - S.arr.y; if(!S.arr.andou && Math.hypot(dx, dy) < 6) return;
        S.arr.andou = true; c.style.cursor = 'grabbing'; passar(null, ev);
        S.giro = Math.max(-.9, Math.min(.9, S.arr.g + dx * .006)); if(!S.arr.toque) S.inclin = Math.max(.15, Math.min(1.05, S.arr.i - dy * .005)); pede(); return;
      }
      if(ev.pointerType !== 'touch') passar(acha(ev), ev);
    });
    c.addEventListener('pointerup', function(ev){ var a = S.arr; S.arr = null; c.style.cursor = 'grab'; if(a && !a.andou){ var uf = acha(ev); if(uf && S.op.aoClicar) S.op.aoClicar(uf); } });
    c.addEventListener('pointercancel', function(){ S.arr = null; c.style.cursor = 'grab'; });
    c.addEventListener('pointerleave', function(ev){ if(!S.arr) passar(null, ev); });
  }
  function passar(uf, ev){
    if(uf !== S.sobre){ S.sobre = uf; if(!S.arr) S.cv.style.cursor = uf ? 'pointer' : 'grab'; pinta(); pede(); }
    if(S.op.aoPassar) S.op.aoPassar(uf, ev);
  }
  window.Mapa3D = {
    iniciar: function(host, op){
      return carrega().then(function(){
        if(!host.isConnected) return;
        if(!S.r) monta(op.formas, op.vb);
        S.op = op;
        if(S.host !== host){ if(S.host) S.ro.unobserve(S.host); S.host = host; host.append(S.cv, S.rot); S.ro.observe(host); medir(); }
        Object.keys(S.ufs).forEach(function(k){ var u = S.ufs[k], p = op.dados[k] ? Math.max(0, Math.min(1, op.dados[k].pct)) : 0; u.pct = p; u.alvo = p > 0 ? BASE + 3 + ALTO * Math.pow(p, .75) : BASE; });
        S.sobre = null; pinta(); pede();
      });
    }
  };
})();
