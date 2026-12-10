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
  const nav = document.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 20);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });

  const navLinks = [...document.querySelectorAll('.links a')];
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('active', a.hash === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach(s => spy.observe(s));

  /* ---------- reveal on scroll ---------- */
  const rev = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); rev.unobserve(e.target); }
  }), { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(el => rev.observe(el));

  /* ---------- projects: active card follows scroll ---------- */
  const btns = [...document.querySelectorAll('#projList button')];
  const cards = [...document.querySelectorAll('.proj-card')];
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

  /* ---------- statement: words light up as you scroll ---------- */
  const statement = document.getElementById('statement');
  const splitWords = () => {
    statement.innerHTML = statement.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
    lightWords();
  };
  const lightWords = () => {
    const ws = statement.querySelectorAll('.w');
    const r = statement.getBoundingClientRect();
    const prog = Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (innerHeight * .5)));
    const lit = reduce ? ws.length : Math.round(prog * ws.length);
    ws.forEach((w, i) => w.classList.toggle('lit', i < lit));
  };
  addEventListener('scroll', lightWords, { passive: true });

  /* ---------- copy e-mail ---------- */
  const toast = document.getElementById('toast');
  const showToast = msg => { toast.textContent = msg; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2200); };
  const copyBtn = document.getElementById('copyEmail');
  copyBtn.addEventListener('click', async () => {
    const email = copyBtn.dataset.email;
    try { await navigator.clipboard.writeText(email); showToast(T('toast.copied') + ' ' + email); }
    catch { location.href = 'mailto:' + email; }
  });

  /* ---------- i18n (EN default, PT-BR) ---------- */
  const PT = {
    'nav.projects': 'Projetos', 'nav.journey': 'Trajetória', 'nav.skills': 'Habilidades', 'nav.contact': 'Contato', 'nav.cv': 'Currículo',
    'hero.status': 'Disponível para trabalho remoto · UTC−3',
    'hero.role': 'Desenvolvedor de Software Júnior · TypeScript, Python e Dados',
    'hero.lede': 'Construo sistemas web internos, automatizo o trabalho repetitivo com Python e transformo dados operacionais bagunçados em dashboards que as pessoas realmente abrem. Hoje faço isso para a rede pública de saúde de Juiz de Fora.',
    'hero.cta1': 'Ver projetos', 'hero.cta2': 'Baixar currículo (PDF)',
    'facts.stack': 'Stack', 'facts.mode': 'Disponibilidade', 'facts.modeV': 'Remoto, tempo integral · início imediato',
    'facts.lang': 'Idiomas', 'facts.langV': 'Português (nativo) · Inglês (B2) · Espanhol (A1)',
    'projects.title': 'Projetos', 'p5.name': 'Pacotes de Viagens',
    'tag.solo': 'Solo · no ar', 'tag.work': 'Estágio · em uso', 'tag.daily': 'Solo · uso diário', 'tag.team': 'Equipe · minha parte: CI/CD', 'tag.pair': 'Projeto em dupla', 'tag.teamPlain': 'Projeto em equipe',
    'btn.live': 'Abrir app', 'btn.code': 'Ver código',
    'mock.reception': 'Recepção', 'mock.month': 'Este mês',
    'p0.desc': 'App web de estudo para o concurso de um banco: simulados cronometrados com o peso do edital, correção oficial, caderno de erros com repetição espaçada e funciona offline. Feito com IA como par de programação: eu cuidei do produto, do modelo de dados e do pipeline de validação das questões.',
    'p1.desc': 'Portal de tutoriais que os servidores da Saúde de Juiz de Fora usam para aprender os sistemas da secretaria, do chamado técnico ao prontuário. Feito no estágio, com área administrativa para escrever novos tutoriais.',
    'p2.desc': 'App Android de finanças pessoais que puxa contas, cartões, transações e investimentos do Open Finance via Pluggy. Sincronização diária com Edge Functions e pg_cron, RLS em todas as tabelas, cache criptografado no aparelho e atualizações OTA. Três pessoas usam todo dia.',
    'p3.desc': 'Projeto de qualidade de software em torno de um app Spring Boot: inspeção de requisitos, plano de testes, testes JUnit e Selenium. Eu montei o pipeline de CI/CD no GitLab que testa cada push e publica em homologação e produção na AWS EC2.',
    'p4.desc': 'Sistema de acompanhamento de nutrição e treino com autenticação e perfis de usuário, renderizado no servidor com Thymeleaf sobre MySQL.',
    'p5.desc': 'App mobile para consultar e reservar pacotes de viagem, com API REST publicada na AWS EC2.',
    'journey.title': 'Trajetória',
    'journey.statement': 'Gosto da parte do software que encosta em gente de verdade: a enfermeira que precisa que o sistema simplesmente funcione, o gestor que precisa do número até segunda.',
    'j1.date': 'Dez 2025 – atual', 'j1.role': 'Estagiário de Programação, Dados e TI', 'j1.org': 'Prefeitura de Juiz de Fora · Secretaria de Saúde',
    'j1.a': 'Implantação de sistemas em UBSs, HPS, UPAs e Regionais de saúde.',
    'j1.b': 'Dois sites internos em TypeScript usados pelos servidores, entre eles o Portal Saber.',
    'j1.c': 'Relatórios em Python e dashboards no Looker Studio com indicadores dos serviços de saúde.',
    'j2.date': 'Mar 2025 – atual', 'j2.role': 'Assistente Administrativo', 'j2.org': 'Ultrimagem · clínica de diagnóstico por imagem',
    'j2.a': 'Automatizo relatórios e tarefas administrativas recorrentes com Python.',
    'j2.b': 'Dashboards de NPS, tempo de entrega de laudos e atendimento por telefone/WhatsApp que a gestão usa para decidir escala e prioridades.',
    'j2.c': 'Entrei como Jovem Aprendiz em 2025 e fui contratado como assistente em 2026.',
    'j3.date': 'Jul 2025 – Jun 2026', 'j3.role': 'Professor de Tecnologia (projeto social)', 'j3.org': 'AMAAD JF · inclusão digital',
    'j3.a': 'Ensinei informática básica, Word, Excel e Canva para alunos de 8 a 18 anos. Explicar tecnologia de um jeito simples é algo que uso todo dia com usuários.',
    'j4.date': 'Fev 2024 – Nov 2026', 'j4.role': 'Tecnólogo em Análise e Desenvolvimento de Sistemas',
    'j4.a': 'Graduação. Projetos em equipe com Java/Spring, React Native e Node, com testes e CI/CD na AWS.',
    'skills.title': 'Ferramentas', 'skills.web': 'Web e mobile', 'skills.back': 'Back-end e bancos', 'skills.data': 'Dados e automação', 'skills.ops': 'Entrega',
    'contact.status': 'Disponível para vagas remotas', 'contact.title': 'Contratando um dev júnior?<br>Vamos conversar.',
    'contact.sub': 'Respondo rápido, em português, inglês ou espanhol. Baixe meu currículo ou veja o código antes.',
    'contact.copy': 'Copiar e-mail', 'foot.remote': 'remoto', 'toast.copied': 'Copiado:'
  };
  const EN = { 'toast.copied': 'Copied:' };
  const nodes = [...document.querySelectorAll('[data-i18n]')];
  nodes.forEach(n => { EN[n.dataset.i18n] = n.innerHTML; });
  let lang = 'en';
  const T = k => (lang === 'pt' ? PT : EN)[k] || EN[k] || k;
  const cvFile = { en: 'assets/cv/Gabriel-Leao-Magalhaes-Resume-EN.pdf', pt: 'assets/cv/Gabriel-Leao-Magalhaes-Curriculo-PT.pdf' };
  const langBtn = document.getElementById('lang');
  const apply = l => {
    lang = l;
    document.documentElement.lang = l === 'pt' ? 'pt-BR' : 'en';
    nodes.forEach(n => { const v = T(n.dataset.i18n); if (v) n.innerHTML = v; });
    document.querySelectorAll('.cv-link').forEach(a => a.setAttribute('href', cvFile[l]));
    langBtn.setAttribute('aria-label', l === 'pt' ? 'Switch to English' : 'Mudar para português');
    document.title = l === 'pt' ? 'Gabriel Leão Magalhães · Desenvolvedor de Software Júnior' : 'Gabriel Leão Magalhães · Junior Software Developer';
    splitWords();
    try { localStorage.setItem('lang', l); } catch {}
  };
  langBtn.addEventListener('click', () => apply(lang === 'en' ? 'pt' : 'en'));
  const qs = new URLSearchParams(location.search).get('lang');
  let saved = null; try { saved = localStorage.getItem('lang'); } catch {}
  apply(qs === 'pt' || qs === 'en' ? qs : saved || 'en');
})();
