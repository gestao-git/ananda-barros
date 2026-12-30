(() => {
  const $ = i => document.getElementById(i), $$ = (s, b = document) => [...b.querySelectorAll(s)];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // entrada suave dos blocos, como na landing original
  const alvo = $$('[class*="sessao1_cartaoGiro"],[class*="sessao1_chapeu"],[class*="sessao1_linha"],[class*="sessao1_apoio"],[class*="sessao2_titulo"],[class*="sessao2_subtitulo"],[class*="sessao2_grande__"],[class*="sessao2_cartao__"],[class*="sessao3_titulo"],[class*="sessao3_lado"],[class*="sessao3_quadro__"],[class*="sessao3_peca__"],[class*="sessao4_titulo"],[class*="sessao4_apoio"],[class*="sessao4_bloco__"],[class*="sessao5_pontos"] li,[class*="sessao5_titulo"],[class*="sessao5_foto"] ,[class*="sessao5_calc__"],[class*="sessao6_titulo__"],[class*="sessao6_foto__"],[class*="sessao6_caminho__"],.wc-cartao,.wp-cabeca,.wp-faixa,.wp-cartao,.wp-pecas,.wp-metodo,.wpl-palco,.pd-passos li,.pd-demo');
  if (!calmo && 'IntersectionObserver' in window) {
    const olho = new IntersectionObserver(l => l.forEach(e => {
      if (!e.isIntersecting) return;
      olho.unobserve(e.target);
      const irmaos = [...e.target.parentElement.children];
      e.target.animate([{ opacity: 0, translate: '0 34px' }, { opacity: 1, translate: '0 0' }],
        { duration: 800, delay: Math.min(irmaos.indexOf(e.target), 5) * 80, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    }), { rootMargin: '0px 0px -6% 0px' });
    alvo.forEach(e => olho.observe(e));
  }

  // marca-texto da secao A Parceria: liga quando aparece
  const carta = document.querySelector('.wc-sessao');
  if (calmo || !('IntersectionObserver' in window)) carta.classList.add('wc-ligado');
  else { const o = new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) { carta.classList.add('wc-ligado'); o.disconnect(); } }, { threshold: .15 }); o.observe(carta); }

  // escolha "a pergunta e simples"
  const op = $$('[class*="sessao2_opcao__"]');
  const ligada = [...(op.find(o => o.getAttribute('aria-checked') === 'true')?.classList || [])].find(c => c.includes('opcaoOn'));
  op.forEach(o => o.onclick = () => op.forEach(x => { x.setAttribute('aria-checked', x === o); x.classList.toggle(ligada, x === o); }));

  // calculadora: a mesma conta da proposta, em centavos
  const E = { n: 1000, p: 30, v: 5000, b: 300 }, A = 2000;
  const mil = n => n.toLocaleString('pt-BR'), R = c => 'R$ ' + (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const regua = $('c-n');
  const vendas = x => { const n = 10 ** (1 + x / 100), e = n < 100 ? 5 : n < 1000 ? 50 : 500; return Math.max(10, Math.round(n / e) * e); };
  function conta() {
    const { n, p, v, b } = E, q = Math.round((v - A - b) * p / 100), t = A + b + q;
    $('v-n').textContent = mil(n); $('v-p').textContent = p + '%'; $('v-v').textContent = 'R$ ' + v / 100; $('v-b').textContent = 'R$ ' + b / 100;
    $('o-r').textContent = `Com ${mil(n)} vendas, vocês recebem`; $('o-t').textContent = R(n * t);
    $('o-c').textContent = `${mil(n)} vendas × ${R(t)} por unidade`;
    $('o-a').textContent = R(n * A); $('o-b').textContent = R(n * b); $('o-x').textContent = R(n * q); $('o-u').textContent = R(t);
    $('o-l').href = $('o-l').href.replace(/#.*$/, '') + '#' + ['c', v, A, b, p, n].join('-');
    regua.style.setProperty('--p', regua.value / 3 + '%'); regua.setAttribute('aria-valuetext', mil(n) + ' vendas');
  }
  regua.oninput = () => { E.n = vendas(+regua.value); conta(); };
  $$('[data-g]').forEach(g => {
    const b = $$('button', g), on = [...b.find(x => x.getAttribute('aria-checked') === 'true').classList].find(c => c.includes('_on_'));
    b.forEach(x => x.onclick = () => { b.forEach(y => { y.setAttribute('aria-checked', y === x); y.classList.toggle(on, y === x); }); E[g.dataset.g] = +x.dataset.v; conta(); });
  });
  conta();

  // pedidos: exemplo do frete por regiao e do estoque (valores ficticios, em centavos)
  const FRETES = [['Sudeste', 1790], ['Sul', 2240], ['Centro-Oeste', 2670], ['Nordeste', 3250], ['Norte', 4180]];
  const regioes = document.querySelector('.pd-regioes');
  regioes.innerHTML = FRETES.map(([n]) => `<button type="button" role="radio">${n}</button>`).join('');
  const regiao = k => {
    const [nome, frete] = FRETES[k];
    $$('button', regioes).forEach((b, i) => b.setAttribute('aria-checked', i === k));
    $('pd-f').textContent = $('pd-mf').textContent = R(frete);
    $('pd-s').textContent = $('pd-mt').textContent = R(3110 + frete);
    $('pd-mc').textContent = 'Região ' + nome;
  };
  $$('button', regioes).forEach((b, i) => b.onclick = () => regiao(i));
  regiao(3);
  let estoque = 3;
  const estoca = d => { estoque = Math.max(0, estoque + d); $('pd-q').textContent = estoque; $('pd-e').textContent = estoque ? `${estoque} ${estoque > 1 ? 'disponíveis' : 'disponível'}` : 'Esgotado'; };
  $('pd-menos').onclick = () => estoca(-1); $('pd-mais').onclick = () => estoca(1); estoca(0);

  // fotos da faixa e carrossel dos trabalhos
  const fundo = $$('.wp-fundoFoto'); let f = 0;
  const cart = $$('#trabalhos .wpl-cartao'); let at = 0;
  const poe = () => cart.forEach((c, i) => { const n = cart.length; let d = ((i - at) % n + n) % n; if (d > n / 2) d -= n; c.dataset.pos = d === 0 ? 'frente' : d === 1 ? 'direita' : d === -1 ? 'esquerda' : 'fora'; c.setAttribute('aria-hidden', d !== 0); });
  poe();
  cart.forEach((c, i) => c.onclick = () => { at = i; poe(); });
  if (!calmo) {
    setInterval(() => { fundo[f].classList.remove('wp-ativa'); f = (f + 1) % fundo.length; fundo[f].classList.add('wp-ativa'); }, 5000);
    setInterval(() => { at = (at + 1) % cart.length; poe(); }, 3000);
  }

  // telas do case em 4K: carregam so perto da secao, para nao travar a animacao
  new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); cart.forEach(c => { c.querySelector('img').loading = 'eager'; }); }, { rootMargin: '1800px' }).observe(document.querySelector('#trabalhos'));

  // FAQ
  const it = $$('[class*="faq_item__"]'), aberta = [...it[0].classList].find(c => c.includes('itemOn'));
  it.forEach(li => $$('button', li)[0].onclick = () => { const abre = !li.classList.contains(aberta); it.forEach(x => { const s = x === li && abre; x.classList.toggle(aberta, s); $$('button', x)[0].setAttribute('aria-expanded', s); x.querySelector('[role=region]').hidden = !s; }); });
})();
