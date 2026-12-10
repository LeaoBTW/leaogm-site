(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- animated background (WebGL) ---------- */
  const canvas = document.getElementById('bg');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (gl) {
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision mediump float;
uniform vec2 r;uniform float t;uniform vec2 m;uniform float s;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 pal(float x){
 vec3 c0=vec3(.027,.031,.047),c1=vec3(.04,.10,.26),c2=vec3(.05,.36,.45),c3=vec3(.89,.72,.40),c4=vec3(.86,.33,.20);
 x=clamp(x,0.,1.);
 if(x<.45)return mix(c0,c1,smoothstep(.2,.45,x));
 if(x<.62)return mix(c1,c2,smoothstep(.45,.62,x));
 if(x<.78)return mix(c2,c3,smoothstep(.62,.78,x));
 return mix(c3,c4,smoothstep(.78,.95,x));}
void main(){
 vec2 uv=gl_FragCoord.xy/r;vec2 p=uv*vec2(r.x/r.y,1.)*1.6;
 float tt=t*.045;
 vec2 q=vec2(fbm(p+tt),fbm(p+vec2(5.2,1.3)-tt));
 vec2 w=vec2(fbm(p+3.*q+vec2(1.7,9.2)+tt*1.3),fbm(p+3.*q+vec2(8.3,2.8)-tt));
 float d=length(uv-m);
 float v=fbm(p+2.6*w+s*.35)+.12*exp(-d*d*8.);
 vec3 col=pal(v*1.02);
 float vig=smoothstep(1.25,.25,length(uv-.5));
 col=mix(vec3(.027,.031,.047),col,.42*vig);
 gl_FragColor=vec4(col,1.);}`;
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      gl.useProgram(pr);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't'),
            uM = gl.getUniformLocation(pr, 'm'), uS = gl.getUniformLocation(pr, 's');
      const scale = 0.45; // render small, CSS scales up: soft look + cheap
      const size = () => {
        canvas.width = Math.max(1, Math.round(innerWidth * scale));
        canvas.height = Math.max(1, Math.round(innerHeight * scale));
        gl.viewport(0, 0, canvas.width, canvas.height);
      };
      size(); addEventListener('resize', size);
      let mx = .7, my = .6, tx = .7, ty = .6, sc = 0;
      addEventListener('pointermove', e => { tx = e.clientX / innerWidth; ty = 1 - e.clientY / innerHeight; }, { passive: true });
      addEventListener('scroll', () => { sc = scrollY / innerHeight; }, { passive: true });
      const start = performance.now();
      let raf = 0;
      const frame = now => {
        mx += (tx - mx) * .04; my += (ty - my) * .04;
        gl.uniform2f(uR, canvas.width, canvas.height);
        gl.uniform1f(uT, reduce ? 20 : (now - start) / 1000);
        gl.uniform2f(uM, mx, my);
        gl.uniform1f(uS, sc);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!reduce) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      document.addEventListener('visibilitychange', () => {
        cancelAnimationFrame(raf);
        if (!document.hidden && !reduce) raf = requestAnimationFrame(frame);
      });
    }
  }

  /* ---------- nav state ---------- */
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const nav = $('.nav');
  const onScroll = () => nav && nav.classList.toggle('scrolled', scrollY > 20);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });

  const navLinks = $$('.links a[href^="#"]');
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('active', a.hash === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => spy.observe(s));

  /* ---------- reveal on scroll ---------- */
  const rev = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); rev.unobserve(e.target); }
  }), { threshold: .12 });
  $$('.reveal').forEach(el => rev.observe(el));

  /* ---------- projects: active card follows scroll ---------- */
  const btns = $$('#projList button'), cards = $$('.proj-card');
  if (cards.length) {
    const setActive = i => {
      btns.forEach((b, j) => b.classList.toggle('active', i === j));
      cards.forEach((c, j) => c.classList.toggle('active', i === j));
    };
    setActive(0);
    const po = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) setActive(+e.target.dataset.p);
    }), { rootMargin: '-45% 0px -45% 0px' });
    cards.forEach(c => po.observe(c));
    btns.forEach(b => b.addEventListener('click', () => {
      cards[+b.dataset.p].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    }));
  }

  /* ---------- statement: words light up as you scroll ---------- */
  const statement = $('#statement');
  if (statement) {
    statement.innerHTML = statement.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
    const ws = statement.querySelectorAll('.w');
    const light = () => {
      const r = statement.getBoundingClientRect();
      const prog = Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (innerHeight * .5)));
      const lit = reduce ? ws.length : Math.round(prog * ws.length);
      ws.forEach((w, i) => w.classList.toggle('lit', i < lit));
    };
    light(); addEventListener('scroll', light, { passive: true });
  }

  /* ---------- copy e-mail ---------- */
  const toast = $('#toast'), copyBtn = $('#copyEmail');
  if (copyBtn && toast) copyBtn.addEventListener('click', async () => {
    const email = copyBtn.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      toast.textContent = (document.documentElement.lang.startsWith('pt') ? 'Copiado: ' : 'Copied: ') + email;
      toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2200);
    } catch { location.href = 'mailto:' + email; }
  });

  /* ---------- remember language choice ---------- */
  try { localStorage.setItem('lang', document.documentElement.lang.startsWith('pt') ? 'pt' : 'en'); } catch {}
})();
