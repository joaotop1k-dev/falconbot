/* Globo 3D do FalconBot (Dashboard e tela de login).
   Three.js (hospedado em /assets/three.module.min.js, licença MIT) com o mapa /assets/terra-neon.webp,
   desenhado a partir dos países do Natural Earth (domínio público): preto = mar, cinza = países, branco = fronteiras e costa.
   Mesma API do globo antigo: window.Globo.iniciar(canvas, marcas) / .marcas(lista) / .parar().
   Sem WebGL (ou se o Three não carregar), cai sozinho no globo 2D antigo (/assets/globo.js). */
(function(){
  var API, velho = null, falhou = false;
  var S = { T:null, pronto:null, cv:null, r:null, cena:null, cam:null, grupo:null, terra:null, pontos:null,
            marcas:[], raf:0, ro:null, ultimo:0, rotY:0, inclin:0.24, vel:0.06, arr:null, quieto:false, t:0, mat:null };
  try{ S.quieto = matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  // pausa pedida pela pessoa (WCAG 2.2.2): para o giro e o pulso dos pontos, e fica lembrada no aparelho
  try{ S.pausado = localStorage.getItem('falcon_globo_pausado') === '1'; }catch(e){}

  function temWebGL(){
    try{ var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
    catch(e){ return false; }
  }
  // longitude que fica de frente para a câmera ao abrir (Brasil)
  function rotPara(lon){ return -(lon + 90) * Math.PI / 180; }
  function ponto(lat, lon, r){
    var u = (lon + 180) / 360, v = (90 - lat) / 180, phi = u * Math.PI * 2, th = v * Math.PI;
    return [-r * Math.cos(phi) * Math.sin(th), r * Math.cos(th), r * Math.sin(phi) * Math.sin(th)];
  }

  function carrega(){
    if(S.pronto) return S.pronto;
    if(!temWebGL()) return (S.pronto = Promise.reject(new Error('sem webgl')));
    S.pronto = import('/assets/three.module.min.js').then(function(T){ S.T = T; monta(); });
    return S.pronto;
  }

  function monta(){
    var T = S.T;
    S.cv = document.createElement('canvas');
    S.cv.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';
    S.r = new T.WebGLRenderer({ canvas:S.cv, antialias:true, alpha:true, powerPreference:'low-power' });
    S.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    S.r.setClearColor(0x000000, 0);
    S.cena = new T.Scene();
    S.cam = new T.PerspectiveCamera(30, 1, 0.1, 100);
    S.grupo = new T.Group(); S.cena.add(S.grupo);

    var tex = new T.TextureLoader().load('/assets/terra-neon.webp?v=1', function(){ desenha(); });
    tex.anisotropy = Math.min(8, S.r.capabilities.getMaxAnisotropy());
    var VERT = 'varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){vUv=uv;vN=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.0);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}';
    // Terra: mar azul-marinho, países em azul aceso, fronteiras finas e borda neon
    var matTerra = new T.ShaderMaterial({
      uniforms:{ mapa:{ value:tex }, claro:{ value:0 } }, vertexShader:VERT,
      fragmentShader:'uniform sampler2D mapa;uniform float claro;varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){' +
        'float m=texture2D(mapa,vUv).r,terra=smoothstep(0.10,0.30,m),linha=smoothstep(0.64,0.92,m),tom=clamp((m-0.38)/0.22,0.0,1.0);' +
        'vec3 n=normalize(vN);float q=max(dot(n,normalize(vV)),0.0),b=1.0-q,luz=clamp(dot(n,normalize(vec3(-0.35,0.62,0.75))),0.0,1.0);' +
        'vec3 mar=mix(vec3(0.004,0.035,0.17),vec3(0.01,0.12,0.52),pow(b,1.7));' +
        'vec3 chao=mix(vec3(0.0,0.13,0.62),vec3(0.03,0.31,1.0),0.18+0.82*luz)*(0.86+0.22*tom);' +
        'vec3 c=mix(mar,chao,terra);c=mix(c,vec3(0.22,0.52,1.0)*(0.72+0.38*luz),linha*0.85);' +
        'c+=vec3(0.02,0.22,0.95)*pow(b,3.0)*0.95;c+=vec3(0.30,0.78,1.0)*pow(b,8.0)*1.5;' +
        // tema branco: mar claro, países em cinza e sombra na borda
        'vec3 marC=vec3(0.80+0.185*pow(luz,0.8)),chaoC=vec3((0.34+0.27*luz)*(0.90+0.14*tom));vec3 k=mix(marC,chaoC,terra);k=mix(k,vec3(0.70),linha*0.45);k*=1.0-0.24*pow(b,2.6);' +
        'gl_FragColor=vec4(mix(c,k,claro),1.0);}'
    });
    S.terra = new T.Mesh(new T.SphereGeometry(1, 96, 96), matTerra);
    S.grupo.add(S.terra);
    // halo: um plano atrás do globo com o anel neon e a luz que se espalha em volta
    S.halo = new T.Mesh(new T.PlaneGeometry(4.4, 4.4), new T.ShaderMaterial({
      uniforms:{ aro:{ value:1.02 }, claro:{ value:0 } }, transparent:true, depthWrite:false,
      vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'varying vec2 vP;uniform float aro;uniform float claro;void main(){' +
        'if(claro>0.5){float s=max(0.0,length(vP-vec2(0.02,-0.10))-aro*0.96);gl_FragColor=vec4(vec3(0.07,0.08,0.09),exp(-s*7.5)*0.30*(1.0-smoothstep(0.45,1.0,s)));return;}' +
        'float r=length(vP),d=max(0.0,r-aro);' +
        'float anel=exp(-d*62.0),perto=exp(-d*13.0),longe=exp(-d*4.6)*0.42,fim=1.0-smoothstep(0.55,1.12,d);' +
        'float alto=0.80+0.20*clamp(vP.y/max(r,0.001),-1.0,1.0);' +
        'vec3 c=mix(vec3(0.02,0.22,1.0),vec3(0.05,0.42,1.0),perto);c=mix(c,vec3(0.62,0.93,1.0),anel);' +
        'gl_FragColor=vec4(c,clamp((anel+perto*0.72+longe)*alto*fim,0.0,1.0));}'
    }));
    S.halo.renderOrder = -1; S.cena.add(S.halo);

    // marcas (de onde vêm leads e vendas): pontos de luz ciano
    // no tema branco o ponto é um disco branco com contorno grafite, para aparecer em cima do cinza
    var cc = document.createElement('canvas'); cc.width = cc.height = 64; var gc = cc.getContext('2d');
    gc.beginPath(); gc.arc(32, 32, 17, 0, 7); gc.fillStyle = '#1d2024'; gc.fill(); gc.beginPath(); gc.arc(32, 32, 10.5, 0, 7); gc.fillStyle = '#fff'; gc.fill();
    var cv = document.createElement('canvas'); cv.width = cv.height = 64;
    var g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,1)'); gr.addColorStop(0.42, 'rgba(120,225,255,.75)'); gr.addColorStop(1, 'rgba(56,225,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    S.mat = new T.PointsMaterial({ size:0.15, map:new T.CanvasTexture(cv), transparent:true, depthWrite:false, blending:T.AdditiveBlending, sizeAttenuation:true });
    S.luzes = { escuro:S.mat.map, claro:new T.CanvasTexture(cc) };
    S.pontos = new T.Points(new T.BufferGeometry(), S.mat);
    S.grupo.add(S.pontos);
    aplicaMarcas();

    S.rotY = rotPara(-55);
    liga();
  }

  function aplicaMarcas(){
    if(!S.pontos) return;
    var T = S.T, pos = [];
    S.marcas.forEach(function(m){ if(typeof m.lat === 'number' && typeof m.lon === 'number') pos.push.apply(pos, ponto(m.lat, m.lon, 1.012)); });
    S.pontos.geometry.dispose();
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    S.pontos.geometry = geo;
  }

  function tamanho(){
    var c = S.cv; if(!c || !c.parentNode) return;
    var r = c.parentNode.getBoundingClientRect(), w = Math.max(10, r.width), h = Math.max(10, r.height);
    S.r.setSize(w, h, false);
    S.cam.aspect = w / h;
    // parte do menor lado que o globo ocupa: o resto é espaço para o halo. O Dashboard pede maior em data-globo
    var parte = Number(c.parentNode.getAttribute('data-globo')) || 0.64;
    // a tela de login é sempre escura; dentro do painel o globo segue o tema escolhido
    var claro = document.documentElement.getAttribute('data-theme') === 'azul' && !c.closest('#login-screen');
    if(claro && w > 700) parte *= 0.86;   // sem o halo, ele não passa por trás dos cartões
    var dist = h / (parte * Math.min(w, h) * Math.tan(15 * Math.PI / 180));
    S.cam.position.set(0, 0, dist);
    S.halo.material.uniforms.aro.value = dist / Math.sqrt(dist * dist - 1);
    S.halo.material.uniforms.claro.value = S.terra.material.uniforms.claro.value = claro ? 1 : 0;
    if(S.mat && S.luzes){ S.mat.map = claro ? S.luzes.claro : S.luzes.escuro; S.mat.blending = claro ? S.T.NormalBlending : S.T.AdditiveBlending; S.mat.needsUpdate = true; }
    S.cam.lookAt(0, 0, 0);
    S.cam.updateProjectionMatrix();
    desenha();
  }

  function desenha(){
    if(!S.r) return;
    S.grupo.rotation.set(S.inclin, S.rotY, 0);
    if(S.mat) S.mat.size = 0.15 + 0.045 * Math.sin(S.t * 3);
    S.r.render(S.cena, S.cam);
  }

  function quadro(ts){
    S.raf = 0;
    if(!S.cv || !S.cv.isConnected){ return; }
    if(document.hidden){ S.raf = requestAnimationFrame(quadro); S.ultimo = ts; return; }
    if(S.ultimo && ts - S.ultimo < 30){ S.raf = requestAnimationFrame(quadro); return; }
    var dt = Math.min(0.08, (ts - (S.ultimo || ts)) / 1000); S.ultimo = ts;
    if(!S.pausado){ S.t += dt; if(!S.arr && !S.quieto) S.rotY += S.vel * dt; }
    desenha();
    S.raf = requestAnimationFrame(quadro);
  }

  function liga(){
    var c = S.cv;
    c.addEventListener('pointerdown', function(e){ S.arr = { x:e.clientX, y:e.clientY, r:S.rotY, i:S.inclin }; c.style.cursor = 'grabbing'; try{ c.setPointerCapture(e.pointerId); }catch(x){} });
    c.addEventListener('pointermove', function(e){
      if(!S.arr) return;
      S.rotY = S.arr.r + (e.clientX - S.arr.x) * 0.008;
      S.inclin = Math.max(-0.9, Math.min(0.9, S.arr.i + (e.clientY - S.arr.y) * 0.005));
      if(S.quieto) desenha();
    });
    var solta = function(){ S.arr = null; c.style.cursor = 'grab'; };
    c.addEventListener('pointerup', solta); c.addEventListener('pointercancel', solta);
  }

  function parar(){ if(S.raf) cancelAnimationFrame(S.raf); S.raf = 0; if(S.ro){ S.ro.disconnect(); S.ro = null; } if(velho) velho.parar(); }

  function comVelho(cb){
    if(velho) return cb(velho);
    var s = document.createElement('script'); s.src = '/assets/globo.js?v=4'; s.async = true;
    s.onload = function(){ velho = window.Globo; window.Globo = API; cb(velho); };
    document.head.appendChild(s);
  }

  API = {
    iniciar: function(canvas, marcas){
      if(marcas) this.marcas(marcas);
      if(falhou) return comVelho(function(v){ v.iniciar(canvas, S.marcas); });
      carrega().then(function(){
        if(!canvas || !canvas.isConnected) return;
        // um canvas só, reaproveitado: o painel redesenha a página toda hora e cada contexto WebGL novo custa memória
        S.cv.id = canvas.id; S.cv.className = canvas.className;
        if(canvas.getAttribute('aria-label')) S.cv.setAttribute('aria-label', canvas.getAttribute('aria-label'));
        S.cv.setAttribute('role', 'img');
        if(canvas !== S.cv) canvas.replaceWith(S.cv);
        if(S.ro) S.ro.disconnect();
        if(window.ResizeObserver){ S.ro = new ResizeObserver(tamanho); S.ro.observe(S.cv.parentNode); }
        tamanho();
        if(!S.raf){ S.ultimo = 0; S.raf = requestAnimationFrame(quadro); }
      }).catch(function(err){
        console.warn('[globo 3D] usando o globo 2D:', err && err.message);
        falhou = true;
        comVelho(function(v){ if(canvas && canvas.isConnected) v.iniciar(canvas, S.marcas); });
      });
    },
    marcas: function(lista){
      S.marcas = (lista || []).slice(0, 200);
      aplicaMarcas();
      if(velho) velho.marcas(S.marcas);
    },
    parar: parar,
    girar: function(liga){ S.pausado = !liga; try{ localStorage.setItem('falcon_globo_pausado', liga ? '0' : '1'); }catch(e){} },
    girando: function(){ return !S.pausado && !S.quieto; }
  };
  window.Globo = API;
})();
