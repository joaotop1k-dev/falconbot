/* Globo 3D do FalconBot (Dashboard e tela de login).
   Three.js (hospedado em /assets/three.module.min.js, licença MIT) com a textura /assets/terra-noite.jpg,
   feita a partir das imagens noturnas da NASA (Black Marble, domínio público) pintadas de azul.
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

    var tex = new T.TextureLoader().load('/assets/terra-noite.jpg?v=1', function(){ desenha(); });
    tex.anisotropy = Math.min(8, S.r.capabilities.getMaxAnisotropy());
    // Terra: textura + luz vindo da frente-esquerda + borda azul brilhando (fresnel)
    var matTerra = new T.ShaderMaterial({
      uniforms:{ mapa:{ value:tex } },
      vertexShader:'varying vec2 vUv;varying vec3 vN;void main(){vUv=uv;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'uniform sampler2D mapa;varying vec2 vUv;varying vec3 vN;void main(){vec3 c=texture2D(mapa,vUv).rgb;float l=clamp(dot(vN,normalize(vec3(-0.45,0.35,1.0))),0.0,1.0);c*=0.45+0.85*l;float f=pow(1.0-max(dot(vN,vec3(0.0,0.0,1.0)),0.0),2.6);c+=vec3(0.22,0.55,1.0)*f*1.15;c+=vec3(0.75,0.9,1.0)*pow(1.0-max(dot(vN,vec3(0.0,0.0,1.0)),0.0),9.0)*0.9;gl_FragColor=vec4(c,1.0);}'
    });
    S.terra = new T.Mesh(new T.SphereGeometry(1, 96, 96), matTerra);
    S.grupo.add(S.terra);
    // atmosfera: esfera maior, só o lado de trás, somando luz azul
    var atm = new T.Mesh(new T.SphereGeometry(1.13, 64, 64), new T.ShaderMaterial({
      vertexShader:'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'varying vec3 vN;void main(){float i=pow(max(0.0,0.62-dot(vN,vec3(0.0,0.0,1.0))),3.2);gl_FragColor=vec4(vec3(0.16,0.42,1.0)*i*3.4,i);}',
      side:T.BackSide, blending:T.AdditiveBlending, transparent:true, depthWrite:false
    }));
    S.cena.add(atm);

    // marcas (de onde vêm leads e vendas): pontos de luz ciano
    var cv = document.createElement('canvas'); cv.width = cv.height = 64;
    var g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(150,240,255,.95)'); gr.addColorStop(1, 'rgba(56,225,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    S.mat = new T.PointsMaterial({ size:0.13, map:new T.CanvasTexture(cv), transparent:true, depthWrite:false, blending:T.AdditiveBlending, sizeAttenuation:true });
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
    // o globo ocupa ~64% do menor lado, deixando espaço para o brilho
    S.cam.position.set(0, 0, h / (0.64 * Math.min(w, h) * Math.tan(15 * Math.PI / 180)));
    S.cam.lookAt(0, 0, 0);
    S.cam.updateProjectionMatrix();
    desenha();
  }

  function desenha(){
    if(!S.r) return;
    S.grupo.rotation.set(S.inclin, S.rotY, 0);
    if(S.mat) S.mat.size = 0.13 + 0.04 * Math.sin(S.t * 3);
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
