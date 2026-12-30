// Abertura com fotografias recortadas: a caixa toma a tela, encolhe um pouco, vira e derrama os chocolates, que somem. Tudo por tempo, sem rolagem.
(() => {
  const fontes = document.querySelector('.cx-fontes'), raiz = document.documentElement;
  // durante a abertura as secoes de baixo ficam fora da montagem (html.abre); depois entram uma por vez, ou todas juntas se a pessoa rolar
  const secoes = [...document.querySelectorAll('main > section')].slice(1), gestos = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  let montada = !raiz.classList.contains('abre');
  const segura = () => { secoes.forEach(x => { x.style.display = 'none'; }); raiz.classList.remove('abre'); };
  const tudo = () => { if (montada) return; montada = true; raiz.classList.remove('abre'); secoes.forEach(x => { x.style.display = ''; }); };
  const aosPoucos = () => { if (montada) return; const x = secoes.find(x => x.style.display); if (!x) { montada = true; return; } x.style.display = ''; setTimeout(aosPoucos, 60); };
  if (!montada) segura();
  gestos.forEach(g => addEventListener(g, tudo, { once: true, passive: true, capture: true }));
  if (!fontes || scrollY > 80 || matchMedia('(prefers-reduced-motion: reduce)').matches) { tudo(); document.querySelector('.cx-veu')?.remove(); return; }
  const veu = document.querySelector('.cx-veu'), ini = veu.querySelector('.cx-ini'), nitida = veu.querySelector('.cx-nitida');
  // o limite de espera fica no CSS (.cx-veu some sozinho): se ele ja comecou a sumir, a pagina segue sem a animacao
  const desiste = () => { tudo(); raiz.classList.remove('tem3d'); veu.animate([{ opacity: getComputedStyle(veu).opacity }, { opacity: 0 }], { duration: 500, fill: 'forwards' }).onfinish = () => veu.remove(); };
  veu.addEventListener('animationstart', e => { if (e.animationName === 'cxveu') tudo(); });
  // as fotos sao abertas em segundo plano a partir do arquivo (createImageBitmap de um <img> abre na linha principal e trava o zoom)
  const abre = async i => {
    i.loading = 'eager'; if (!i.complete) await new Promise((s, n) => { i.onload = s; i.onerror = n; });
    const u = i.currentSrc || i.src;
    try {
      if (!u.startsWith('data:')) return await createImageBitmap(await (await fetch(u)).blob());
      const t = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(t.length); for (let k = 0; k < t.length; k++) a[k] = t.charCodeAt(k);
      return await createImageBitmap(new Blob([a], { type: 'image/webp' }));
    } catch { await i.decode(); return createImageBitmap(i); }
  };
  let cheia, vazia, frente, folha;
  // se a foto grande demorar mais de 3,5 s, a animacao segue com a pequena que ja esta na tela
  const espera = new Promise(s => setTimeout(s, 3500)).then(() => abre(ini.querySelector('img')));
  Promise.all([Promise.race([abre(nitida), espera]), ...[...fontes.querySelectorAll('img')].map(abre)])
    .then(l => { [cheia, vazia, frente, folha] = l; if (+getComputedStyle(veu).opacity < 1) return desiste(); veu.style.animation = 'none'; iniciar(); }).catch(desiste);

  function iniciar() {
    let semente = 11; const rnd = () => ((semente = (semente * 16807) % 2147483647) / 2147483647), entre = (a, b) => a + (b - a) * rnd();
    const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = x => { x = lim(x); return x * x * x * (x * (x * 6 - 15) + 10); }, mix = (a, b, k) => a + (b - a) * k, PI = Math.PI;
    const tela = document.createElement('canvas'); tela.className = 'cx3d'; tela.setAttribute('aria-hidden', 'true'); const c = tela.getContext('2d');
    const celular = innerWidth < 768, dpr = Math.min(devicePixelRatio || 1, 2), LADO = 256;
    // medidas da foto, em fracoes da imagem (geradas por recorta.py)
    const F = JSON.parse(fontes.dataset.medidas), razao = cheia.width / cheia.height;
    const REDONDO = [1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0]; // trufas e rocher rolam livres; os outros assentam na base

    const N = celular ? 34 : 66, pecas = [];
    for (let i = 0; i < N; i++) {
      const visto = F.pecas[i], camada = visto ? 1 + (i % 2) : i % 3;
      pecas.push({ i, tipo: visto ? visto[2] : (i * 5 + (i / 12 | 0)) % 12, camada, esc: entre(.94, 1.06) * [.84, .95, 1.07][camada], u: visto ? visto[0] : entre(F.boca[0] + .1, F.boca[2] - .1), v: visto ? visto[1] : F.frente + .06, sai: visto ? .03 + rnd() * .14 : .15 + (i - F.pecas.length) * (celular ? .032 : .019), x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0, solta: false, pousou: 0, livre: 0 });
    }
    const ordem = [...pecas].sort((a, b) => a.camada - b.camada || a.i - b.i);

    // ---------- medidas da tela
    let vw, vh, base, R0;
    function medir() {
      vw = raiz.clientWidth; vh = innerHeight; tela.width = vw * dpr; tela.height = vh * dpr; tela.style.height = vh + 'px';
      base = { h0: ini.offsetHeight || base.h0, h1: Math.min(vh * .78, vw * 1.06 / razao) }; R0 = base.h1 * razao * (celular ? .112 : .1);
    }

    // ---------- estado
    let fase = 'cheia', t = 0, tD = 0, opac = 0, antes = 0, viva = true, s0 = 0, CX = { x: 0, y: 0, h: 1, a: 0 };
    const ponto = (u, v) => { const x = (u - .5) * CX.h * razao, y = (v - .5) * CX.h, s = Math.sin(CX.a), o = Math.cos(CX.a); return [CX.x + x * o - y * s, CX.y + x * s + y * o]; };

    function simular(dt) {
      const G = vh * 3.3, chao = [vh - 26, vh - 12, vh + 3];
      for (const b of pecas) {
        const r = R0 * b.esc;
        if (!b.solta) { if (tD < b.sai) continue; b.solta = true; [b.x, b.y] = ponto(b.u, b.v); b.a = CX.a; b.vx = entre(-.3, .3) * vw * (celular ? .55 : 1); b.vy = entre(.02, .2) * vh; b.w = entre(-6, 6); }
        b.livre += dt; if (b.pousou) b.pousou = Math.min(1, b.pousou + dt * 16); b.vy += G * dt; b.x += b.vx * dt * lim(b.livre * 4); b.y += b.vy * dt;
        const piso = chao[b.camada] - r;
        if (b.y > piso) {
          b.y = piso; if (b.vy > 0) b.vy *= b.vy > vh * .28 ? -.27 : 0; b.vx *= Math.exp(-dt * 2.8); b.pousou = b.pousou || .01;
          b.w += (b.vx / r - b.w) * lim(dt * 14);
          if (!REDONDO[b.tipo] && Math.abs(b.vx) < vw * .12) { const alvo = Math.round(b.a / (2 * PI)) * 2 * PI; b.w = 0; b.a += (alvo - b.a) * lim(dt * 7); }
        } else if (b.pousou) { if (!REDONDO[b.tipo]) { const alvo = Math.round(b.a / (2 * PI)) * 2 * PI + (b.tipo % 3 - 1) * .22; b.a += (alvo - b.a) * lim(dt * 4); } b.w *= Math.exp(-dt * 5); }
        if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx) * .4; } if (b.x > vw - r) { b.x = vw - r; b.vx = -Math.abs(b.vx) * .4; }
        b.a += b.w * dt;
      }
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
        const a = pecas[i], b = pecas[j]; if (!a.solta || !b.solta || a.camada !== b.camada || a.livre < .12 || b.livre < .12) continue;
        let dx = b.x - a.x, dy = b.y - a.y; const m = R0 * (a.esc + b.esc) * .94; if (Math.abs(dx) > m || Math.abs(dy) > m) continue; const d = Math.hypot(dx, dy) || 1; if (d >= m) continue;
        dx /= d; dy /= d; const e = (m - d) * .3; a.x -= dx * e; a.y -= dy * e; b.x += dx * e; b.y += dy * e;
        const vr = (b.vx - a.vx) * dx + (b.vy - a.vy) * dy; if (vr < 0) { const k = -vr * .56; a.vx -= dx * k; a.vy -= dy * k; b.vx += dx * k; b.vy += dy * k; if (a.y > vh * .6) { a.pousou = a.pousou || .01; b.pousou = b.pousou || .01; } }
      }
    }

    // ---------- desenho
    const recorte = (t, vista, D) => c.drawImage(folha, t % 6 * LADO, ((t / 6 | 0) + vista * 2) * LADO, LADO, LADO, -D / 2, -D / 2, D, D);
    function sombra(x, y, rx, ry, forca) { if (forca <= .01) return; c.save(); c.translate(x, y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(28,14,4,${forca})`); g.addColorStop(.55, `rgba(28,14,4,${forca * .42})`); g.addColorStop(1, 'rgba(28,14,4,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
    function peca(b) {
      const D = R0 * b.esc * 2.12; c.save(); c.translate(b.x, b.y); c.rotate(b.a);
      if (b.pousou < 1) recorte(b.tipo, 1, D); if (b.pousou > 0) { c.globalAlpha = b.pousou; recorte(b.tipo, 0, D); } c.restore();
    }
    function caixa(img) {
      const h = CX.h, w = h * razao; c.save(); c.translate(CX.x, CX.y); c.rotate(CX.a); c.transform(1, CX.sk, 0, 1, 0, 0);
      c.drawImage(img, -w / 2, -h / 2, w, h); c.restore();
    }

    function quadro(agora) {
      if (!viva) return; requestAnimationFrame(quadro);
      const dt = Math.min(.05, (agora - antes) / 1000 || .016); antes = agora; t += dt;
      if (!s0) { const m = new DOMMatrix(getComputedStyle(ini).transform); s0 = Math.hypot(m.a, m.b); ini.style.animation = 'none'; t = 0; }
      // o zoom continua o da abertura (mesma curva do CSS) | 0,05 a 1,05 s: encolhe | 0,5 a 1,4 s: vira | a queda comeca antes de a virada acabar
      const zoom = 1.06 + (s0 - 1.06) * Math.exp(-1.1 * t), enc = suave((t - .05) / 1), vira = suave((t - .5) / .9);
      if (fase === 'cheia' && vira > .72) fase = 'derrama';
      if (fase !== 'cheia') tD += dt;
      if (fase === 'derrama' && (tD > 2.6 || scrollY > vh * .9)) { fase = 'some'; raiz.classList.remove('tem3d'); }
      opac = fase === 'some' ? Math.max(0, opac - dt / 1.1) : Math.min(1, opac + dt / .18); tela.style.opacity = suave(opac);
      if (opac >= 1 && veu.isConnected) veu.remove();
      if (fase === 'some' && opac <= .002) { viva = false; tela.remove(); aosPoucos(); return; }
      const solto = fase !== 'cheia', sobe = suave((tD - 1.35) / .95) * vh * 1.05, sacode = solto ? Math.sin(tD * 19) * .026 * suave(tD * 4) * (1 - suave((tD - .8) / .6)) : 0;
      CX.h = Math.exp(mix(Math.log(base.h0 * zoom), Math.log(base.h1), enc)); CX.x = vw / 2; CX.y = mix(vh * .5, vh * .41, enc) - sobe + sacode * vh * .25; CX.a = PI * vira + sacode - .05 * (1 - enc); CX.sk = 0;
      if (veu.isConnected) ini.style.transform = `translate(-50%, -50%) translateY(${CX.y - vh / 2}px) rotate(${CX.a}rad) scale(${CX.h / base.h0})`;
      if (solto) { const n = Math.ceil(dt / .006); for (let i = 0; i < n; i++) simular(dt / n); }

      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, vw, vh); c.imageSmoothingQuality = 'high';
      for (const b of ordem) if (b.solta) { const r = R0 * b.esc, piso = [vh - 26, vh - 12, vh + 3][b.camada], alto = (piso - r - b.y) / vh; sombra(b.x, piso - 2, r * 1.12, r * .24, .42 * (1 - lim(alto * 5))); }
      const troca = solto ? lim(tD / .28) : 0;
      if (troca > 0) caixa(vazia); if (troca < 1) { c.globalAlpha = 1 - troca; caixa(cheia); c.globalAlpha = 1; }
      if (solto) { for (const b of ordem) if (b.solta) peca(b); caixa(frente); }
    }
    let ult = innerWidth; addEventListener('resize', () => { if (viva && innerWidth !== ult) { ult = innerWidth; medir(); } });
    document.body.append(tela); raiz.classList.add('tem3d'); medir();
    // desenha cada foto antes, invisivel, uma por quadro e com a mesma qualidade da cena, para nao engasgar na troca nem na queda
    let aquece = 0; const lista = [cheia, vazia, frente, folha], prepara = () => {
      const i = lista[aquece % 4]; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingQuality = 'high'; c.globalAlpha = .01;
      if (aquece < 4) { const h = i === cheia ? base.h0 * 1.2 : base.h1; c.drawImage(i, 0, 0, h * razao, h); } else if (aquece < 8) c.drawImage(i, 0, 0, base.h1 * razao, base.h1);
      if (i === folha) for (let k = 0; k < 24; k++) recorte(k % 12, k / 12 | 0, R0 * 2.12);
      c.globalAlpha = 1; if (++aquece < 10) requestAnimationFrame(prepara); else { antes = performance.now(); requestAnimationFrame(quadro); }
    };
    requestAnimationFrame(prepara);
  }
})();
