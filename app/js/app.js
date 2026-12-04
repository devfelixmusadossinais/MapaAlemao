/* Aplicativo estático. O login por e-mail e a liberação de extras são locais (conveniência de entrega), não autenticação de servidor. */
(() => {
  'use strict';
  const cfg = window.APP_CONFIG, EST = window.ESTRUTURA, LIB = window.MAPAS_LIBERADOS || {}, TIT = window.TITULOS || {};
  const TIPOS = { s: 'Sons', g: 'Gramática', v: 'Vocabulário', c: 'Situação', b: 'Para brasileiro', r: 'Revisão', k: 'Guia' }, DIAS = [1, 3, 7, 21];
  const app = document.querySelector('#app'), overlay = document.querySelector('#overlay');
  const store = {
    get(k, f = null) { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    remove(k) { try { localStorage.removeItem(k); } catch {} }
  };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const normalize = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const soLetras = s => normalize(s).replace(/[^a-z0-9]/g, '');
  const pad = n => String(n).padStart(2, '0');
  const money = n => new Intl.NumberFormat(cfg.localidade, { style: 'currency', currency: cfg.moeda }).format(n);
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

  const paths = { down: 'M12 3v12 M7 10l5 5 5-5 M4 21h16', home: 'M3 10 12 3l9 7 M5 9v12h5v-7h4v7h5V9', map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z M9 4v14 M15 6v14', chart: 'M4 20V10 M10 20V4 M16 20v-8 M22 20H2', gift: 'M3 8h18v4H3z M5 12v9h14v-9 M12 8v13 M12 8C4 9 5 1 9 4l3 4c8 1 7-7 3-4z', search: 'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0', shop: 'M5 7h14l1 14H4z M9 8V5a3 3 0 0 1 6 0v3', exit: 'M10 4H4v16h6 M8 12h13 M17 8l4 4-4 4', back: 'M14 6l-6 6 6 6', next: 'M10 6l6 6-6 6', lock: 'M6 10h12v11H6z M8 10V6a4 4 0 0 1 8 0v4', check: 'M5 12l5 5 9-10', clock: 'M12 7v5l3 2 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0', plus: 'M12 5v14 M5 12h14', minus: 'M5 12h14', full: 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5', phone: 'M7 2h10v20H7z M11 19h2', down: 'M12 3v12 M8 11l4 4 4-4 M5 19h14' };
  const icon = n => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]}"/></svg>`;

  // ---------- dados ----------
  const TODOS = [], POR = {};
  EST.forEach(v => { v.total = 0; v.blocos.forEach(b => { b.mapas = []; for (let n = b.de; n <= b.ate; n++) {
    const cod = `${v.id}·${pad(n)}`, l = LIB[cod], [pde, ppt, ptp] = ((TIT[v.id] || [])[n - 1] || '').split('|');
    const m = { cod, slug: cod.replace('·', '-'), vol: v, bloco: b, ok: !!l, de: pde || l?.de || '', pt: ppt || l?.pt || '', tipo: TIPOS[ptp] || '' };
    TODOS.push(m); POR[m.slug] = m; b.mapas.push(m); v.total++;
  } }); });
  const LIBERADOS = TODOS.filter(m => m.ok);
  const incompleto = LIBERADOS.length < TODOS.length;
  let email = store.get('email', ''), feitos = new Set(store.get('feitos', [])), granted = new Set(store.get('acessos', [])), datas = store.get('datas', {});
  const img = m => `files/mapas/${m.slug}.webp`, thumb = m => `files/thumbs/${m.slug}.webp`;
  const feitosEm = lista => lista.filter(m => feitos.has(m.cod)).length;
  const devida = m => { const d = datas[m.cod]; return !!d && feitos.has(m.cod) && d.n < DIAS.length && Date.now() >= d.t + DIAS[d.n] * 864e5; };
  const pendentes = () => LIBERADOS.filter(devida);
  // Trilha de estudo: o primeiro bloco em ordem, depois os outros intercalados; o mapa geral do volume fica por último.
  function trilha(v) {
    if (v.blocos.length < 3 || v.id === 'V0') return v.blocos.flatMap(b => b.mapas);
    const [b1, ...resto] = v.blocos, fim = resto[resto.length - 1].mapas[resto[resto.length - 1].mapas.length - 1];
    const meio = resto.flatMap((b, bi) => b.mapas.filter(m => m !== fim).map((m, i, a) => ({ m, f: (i + .5) / a.length, bi })));
    meio.sort((x, y) => x.f - y.f || x.bi - y.bi);
    return [...b1.mapas, ...meio.map(x => x.m), fim];
  }
  const liberado = x => cfg.liberarExtras || granted.has(x.id);

  function consumeGrants() {
    const url = new URL(location.href), v = url.searchParams.get('liberar');
    if (v === null) return;
    const validos = new Set(cfg.extras.map(x => x.id));
    v.split(',').map(s => s.trim()).filter(s => validos.has(s)).forEach(s => granted.add(s));
    store.set('acessos', [...granted]); url.searchParams.delete('liberar');
    history.replaceState({}, '', url.pathname + url.search + url.hash);
  }

  // ---------- peças ----------
  const rota = () => { const [p, q] = location.hash.replace(/^#\/?/, '').split('?'); return { partes: p.split('/').filter(Boolean), q: new URLSearchParams(q || '') }; };
  const NAV = [['', 'home', 'Início'], ['mapas', 'map', 'Mapas'], ['progresso', 'chart', 'Progresso'], ['bonus', 'gift', 'Bônus'], ['loja', 'shop', 'Loja']];
  function nav(atual) {
    return `<nav class="nav" aria-label="Menu principal">${NAV.map(([u, i, l]) => `<a href="#/${u}" class="${atual === u ? 'active' : ''}" ${atual === u ? 'aria-current="page"' : ''}>${icon(i)}<span>${l}</span></a>`).join('')}</nav>`;
  }
  function shell(atual, titulo, sub, corpo, extra = '') {
    app.innerHTML = `<header class="mast"><div class="container topbar"><a class="brand" href="#/"><img src="files/assets/icon-192.png" alt="">${esc(cfg.nome)}</a>${nav(atual)}
      <a class="round" href="#/buscar" aria-label="Buscar">${icon('search')}</a><button class="logout" data-logout>${icon('exit')}<span>Sair</span></button></div>
      <div class="container hero">${titulo}${sub ? `<p>${sub}</p>` : ''}${extra}</div></header>
      <main class="surface"><div class="container">${corpo}</div></main>`;
    window.scrollTo(0, 0);
  }
  const aviso = () => incompleto ? `<div class="notice">${icon('clock')}<span>${esc(cfg.aviso)}</span></div>` : '';
  const barra = (a, b, cor) => `<div class="bar"><i style="width:${pct(a, b)}%;${cor ? 'background:' + cor : ''}"></i></div>`;
  const buscaBox = (q = '') => `<form class="searchbox" data-busca role="search">${icon('search')}<input name="q" type="search" value="${esc(q)}" placeholder="Buscar por código (A1·67) ou título…" autocomplete="off" aria-label="Buscar mapa"></form>`;

  function sheet(titulo, texto, botao = '') {
    overlay.innerHTML = `<div class="modal-bg" data-close><section class="modal" role="dialog" aria-modal="true"><h2>${esc(titulo)}</h2><p>${esc(texto)}</p><div class="modal-actions">${botao}<button class="plain" data-close>Fechar</button></div></section></div>`;
  }
  const semMapa = cod => { const m = TODOS.find(x => x.cod === cod); sheet(m && m.de ? `${cod} · ${m.de}` : `${cod} · Em atualização`, cfg.aviso); };

  function linhaMapa(m) {
    const f = feitos.has(m.cod);
    if (!m.ok) return `<button class="row soon" type="button" data-soon="${m.cod}"><span class="cod">${m.cod}</span><span class="tit">${m.de ? `<b>${esc(m.de)}</b> = ${esc(m.pt)}` : '<em>Em atualização</em>'}<small>${m.tipo ? m.tipo + ' · ' : ''}Em atualização</small></span>${icon('clock')}</button>`;
    return `<a class="row ${f ? 'done' : ''}" href="#/mapa/${m.slug}"><span class="cod" style="--c:${m.vol.cor}">${m.cod}</span><span class="tit"><b>${esc(m.de)}</b> = ${esc(m.pt)}<small>${m.tipo}${devida(m) ? ' · <i class="rev">revisar hoje</i>' : ''}</small></span>${f ? `<span class="tick">${icon('check')}</span>` : icon('next')}</a>`;
  }
  function capa(x, tipo) {
    const src = `files/capas/${tipo === 'bonus' ? 'bonus' : 'extra'}-${x.id}.webp`, travado = tipo === 'extra' && !liberado(x);
    const pill = tipo === 'bonus' ? '<span class="pill">BÔNUS</span>' : '<span class="pill hot">EXTRA</span>';
    const flag = travado ? `<span class="lock">${icon('lock')}</span>` : !x.arquivo ? '<span class="soonflag">Em atualização</span>' : '';
    const dentro = `<div class="cover"><img src="${src}" alt="" loading="lazy" width="300" height="400">${pill}${flag}</div><h3>${esc(x.titulo)}</h3><small>${esc(x.detalhe)}</small>`;
    if (!travado && x.arquivo) return `<a class="book" href="${esc(x.arquivo)}" target="_blank" rel="noopener">${dentro}</a>`;
    return `<button class="book ${travado ? 'locked' : ''}" type="button" data-item="${tipo}:${x.id}">${dentro}${travado ? '<small class="hint">Bloqueado</small>' : ''}</button>`;
  }
  // Baixar os mapas: um PDF por volume (files/pdf/<vol>.pdf) e um botão que baixa todos
  const secPdf = () => `<section class="section" id="pdfs"><div class="section-head"><div><h2>Baixar os mapas em PDF</h2><p>Um PDF por volume, para imprimir ou estudar sem internet.</p></div></div>
      <div class="rows card">${EST.map(v => `<a class="row" href="files/pdf/${v.id}.pdf" download><span class="cod" style="--c:${v.cor}">${v.aba}</span><span class="tit"><b>${esc(v.curto)}</b><small>${v.total} mapas · PDF</small></span>${icon('down')}</a>`).join('')}</div>
      <button class="btn" type="button" data-baixartodos style="margin-top:14px">${icon('down')} Baixar todos os PDFs</button></section>`;
  const grade = (lista, tipo) => `<div class="books">${lista.map(x => capa(x, tipo)).join('')}</div>`;
  const comprar = (x, rotulo = 'Conhecer') => x.link?.trim() ? `<a class="btn pink" href="${esc(x.link)}" target="_blank" rel="noopener noreferrer">${rotulo} ›</a>` : `<button class="btn pink" type="button" data-indisponivel>${rotulo} ›</button>`;

  // ---------- telas ----------
  function login() {
    app.innerHTML = `<main class="login"><form class="login-card" data-login><img src="files/assets/icon-192.png" alt=""><h1>${esc(cfg.nome)}</h1>
      <label for="em">E-mail da compra</label><input id="em" name="email" type="email" required placeholder="E-mail da compra" autocomplete="email">
      <button class="btn big">Entrar</button></form></main>`;
  }

  function home() {
    const ultimo = POR[store.get('ultimo', '')], feitosN = feitos.size, rev = pendentes();
    const h = new Date().getHours(), oi = h < 12 ? 'Guten Morgen!' : h < 18 ? 'Guten Tag!' : 'Guten Abend!';
    const corpo = `
      <section class="section"><article class="principal"><img src="files/capas/kit.webp" alt="Capa do kit" width="300" height="400">
        <div><div class="eyebrow">SEU KIT</div><h3>${esc(cfg.titulo)}</h3><p>${esc(cfg.linha)}</p>
        <div class="stats"><div><b>${TODOS.length}</b><span>mapas</span></div><div><b>${EST.length}</b><span>volumes</span></div><div><b>${feitosN}</b><span>feitos</span></div></div>
        <a class="btn" href="#/mapas">${icon('map')} Escolher meu nível</a></div></article>${aviso()}</section>
      ${ultimo && ultimo.ok ? `<section class="section"><div class="section-head"><h2>Continuar de onde parou</h2></div><a class="continuar" href="#/mapa/${ultimo.slug}"><img src="${thumb(ultimo)}" alt="" loading="lazy"><div><span class="cod" style="--c:${ultimo.vol.cor}">${ultimo.cod}</span><h3>${esc(ultimo.de)}</h3><small>${esc(ultimo.pt)}</small></div>${icon('next')}</a></section>` : ''}
      ${rev.length ? `<section class="section"><div class="section-head"><div><h2>Para revisar hoje</h2><p>Rever em 1, 3, 7 e 21 dias fixa mais do que reler tudo de uma vez.</p></div></div><div class="rows card">${rev.slice(0, 5).map(linhaMapa).join('')}</div>${rev.length > 5 ? `<small class="muted">e mais ${rev.length - 5}</small>` : ''}</section>` : ''}
      <section class="section"><div class="section-head"><div><h2>Volumes</h2><p>Escolha por onde começar.</p></div><a href="#/progresso">Ver progresso ›</a></div>
        <div class="vols">${EST.map(v => `<a class="vol" href="#/mapas/${v.id}"><img src="files/capas/${v.id}.webp" alt="" loading="lazy" width="300" height="400"><h3>${esc(v.curto)}</h3><small>${v.total} mapas · ${feitosEm(TODOS.filter(m => m.vol === v))} feitos</small>${barra(feitosEm(TODOS.filter(m => m.vol === v)), v.total, v.cor)}</a>`).join('')}</div></section>
      ${secPdf()}
      <section class="section"><div class="section-head"><div><h2>Seus bônus</h2><p>Presentes que vieram com o seu kit.</p></div><a href="#/bonus">Ver todos ›</a></div>${grade(cfg.bonus, 'bonus')}</section>
      <section class="section"><div class="section-head"><div><h2>Seus extras</h2><p>Comprados à parte. Os ainda não liberados aparecem com cadeado.</p></div></div>${grade(cfg.extras, 'extra')}</section>
      <section class="section install"><div>${icon('phone')}<div><h3>Use como aplicativo</h3><small>No celular, abra o menu do navegador e toque em “Adicionar à tela inicial”.</small></div></div></section>`;
    shell('', `<div class="hello">${oi}</div><h1>Seus mapas</h1>`, esc(email), corpo, buscaBox());
  }

  function mapas(volId) {
    const v = EST.find(x => x.id === volId) || EST.find(x => x.id === store.get('volume', '')) || EST[1];
    store.set('volume', v.id);
    const todosV = TODOS.filter(m => m.vol === v), libV = todosV.filter(m => m.ok).length, fV = feitosEm(todosV);
    const aberto = v.blocos.find(b => b.mapas.some(m => m.ok)) || v.blocos[0];
    const modo = store.get('modo', 'bloco'), tr = trilha(v), etapas = [];
    for (let i = 0; i < tr.length; i += 10) etapas.push(tr.slice(i, i + 10));
    const etAberta = Math.max(0, etapas.findIndex(e => e.some(m => m.ok && !feitos.has(m.cod))));
    const corpo = `
      <div class="tabs" role="tablist">${EST.map(x => `<a role="tab" href="#/mapas/${x.id}" class="${x === v ? 'on' : ''}" style="--c:${x.cor}" ${x === v ? 'aria-selected="true"' : ''}>${x.aba}</a>`).join('')}</div>
      <article class="volhead" style="--c:${v.cor}"><img src="files/capas/${v.id}.webp" alt="" width="300" height="400"><div><div class="eyebrow">${v.total} MAPAS</div><h2>${esc(v.nome)}</h2><p>${esc(v.objetivo)}</p>
        ${barra(fV, v.total, v.cor)}<small>${fV} de ${v.total} feitos · ${libV} já liberados</small><a class="btn small pdfbtn" href="files/pdf/${v.id}.pdf" download>${icon('down')} Baixar o volume em PDF</a></div></article>
      ${libV < v.total ? aviso() : ''}
      <div class="modo"><button type="button" data-modo="bloco" class="${modo === 'bloco' ? 'on' : ''}">Por bloco</button><button type="button" data-modo="trilha" class="${modo === 'trilha' ? 'on' : ''}">Trilha de estudo</button></div>
      ${modo === 'trilha' ? `<p class="muted modo-dica">Ordem sugerida: alterna gramática, vocabulário e situação, com revisão no caminho. Cada etapa tem 10 mapas.</p><div class="acc">${etapas.map((e, i) => { const lib = e.filter(m => m.ok).length, fe = feitosEm(e);
        return `<details ${i === etAberta ? 'open' : ''}><summary><span class="bn" style="--c:${v.cor}">${i + 1}</span><span class="bt"><b>Etapa ${i + 1}</b><small>${e.length} mapas · ${lib} liberados · ${fe} feitos</small></span>${icon('next')}</summary><div class="rows">${e.map(linhaMapa).join('')}</div></details>`; }).join('')}</div>` : `
      <div class="acc">${v.blocos.map(b => { const lib = b.mapas.filter(m => m.ok).length, fb = feitosEm(b.mapas);
        return `<details ${b === aberto ? 'open' : ''}><summary><span class="bn" style="--c:${v.cor}">${b.n}</span><span class="bt"><b>${esc(b.nome)}</b><small>${b.mapas.length} mapas · ${lib} liberados · ${fb} feitos</small></span>${icon('next')}</summary><div class="rows">${b.mapas.map(linhaMapa).join('')}</div></details>`; }).join('')}</div>`}`;
    shell('mapas', '<h1>Mapas por nível</h1>', 'Escolha o volume e abra o bloco que quer estudar.', corpo);
  }

  function mapa(slug) {
    const m = POR[slug];
    if (!m) return go('mapas');
    if (!m.ok) { go('mapas/' + m.vol.id); return semMapa(m.cod); }
    store.set('ultimo', m.slug); store.set('volume', m.vol.id);
    const i = LIBERADOS.indexOf(m), ant = LIBERADOS[i - 1], prox = LIBERADOS[i + 1], f = feitos.has(m.cod);
    app.innerHTML = `<div class="leitor" style="--c:${m.vol.cor}">
      <header class="lbar"><a class="round" href="#/mapas/${m.vol.id}" aria-label="Voltar">${icon('back')}</a><div class="ltit"><span class="cod">${m.cod}</span><b>${esc(m.de)}</b><small>${esc(m.pt)} · ${esc(m.bloco.n + ' ' + m.bloco.nome)}</small></div>
        <div class="ztools"><a class="round" href="${img(m)}" download="${m.slug}.webp" aria-label="Baixar este mapa" title="Baixar este mapa">${icon('down')}</a><button class="round" data-zoom="-1" aria-label="Diminuir zoom">${icon('minus')}</button><button class="round" data-zoom="1" aria-label="Aumentar zoom">${icon('plus')}</button><button class="round" data-full aria-label="Tela cheia">${icon('full')}</button></div></header>
      <div class="viewer" id="viewer"><img id="vimg" src="${img(m)}" alt="${esc(m.cod + ' ' + m.de)}" draggable="false"></div>
      <footer class="lfoot">${ant ? `<a class="btn ghost" href="#/mapa/${ant.slug}">${icon('back')}<span>Anterior</span></a>` : '<span class="btn ghost off">' + icon('back') + '<span>Anterior</span></span>'}
        <button class="btn ${f ? 'feito' : ''}" data-feito="${m.cod}">${icon('check')}<span>${f ? 'Feito!' : 'Marcar como feito'}</span></button>
        ${prox ? `<a class="btn ghost" href="#/mapa/${prox.slug}"><span>Próximo</span>${icon('next')}</a>` : '<span class="btn ghost off"><span>Próximo</span>' + icon('next') + '</span>'}</footer>
      ${devida(m) ? `<button class="revisar" type="button" data-revisei="${m.cod}">${icon('clock')}<span>Hora de revisar: faça o exercício sem olhar o gabarito e toque aqui</span></button>` : ''}
      <p class="ldica">Toque duas vezes no mapa para ampliar. Use + e − para ajustar o zoom.</p></div>`;
    window.scrollTo(0, 0); zoomSetup();
  }

  function progresso() {
    const corpo = `<section class="section"><article class="total"><div><div class="eyebrow">NO KIT INTEIRO</div><h2>${feitos.size} de ${TODOS.length} mapas feitos</h2>${barra(feitos.size, TODOS.length)}<small>${pct(feitos.size, TODOS.length)}% concluído · ${LIBERADOS.length} mapas já liberados</small></div></article>${aviso()}</section>
      ${EST.map(v => { const tv = TODOS.filter(m => m.vol === v), fv = feitosEm(tv), fim = tv[tv.length - 1];
        return `<section class="section"><article class="pcard" style="--c:${v.cor}"><div class="phead"><span class="bn">${v.aba}</span><div><h3>${esc(v.nome)}</h3><small>${fv} de ${v.total} feitos</small></div><b>${pct(fv, v.total)}%</b></div>${barra(fv, v.total, v.cor)}
          <ul class="plist">${v.blocos.map(b => { const fb = feitosEm(b.mapas), ok = fb === b.mapas.length; return `<li class="${ok ? 'ok' : ''}"><span class="box">${ok ? icon('check') : ''}</span><span><b>${b.n}</b> ${esc(b.nome)}</span><small>${fb}/${b.mapas.length}</small></li>`; }).join('')}</ul>
          <div class="pfoot"><a class="btn small" href="#/mapas/${v.id}">Abrir volume</a>${fim.ok ? `<a class="btn small ghost" href="#/mapa/${fim.slug}">Checklist do volume (${esc(fim.de)})</a>` : `<small>${icon('clock')} Checklist do volume em atualização</small>`}</div></article></section>`; }).join('')}`;
    shell('progresso', '<h1>Seu progresso</h1>', 'Marque cada mapa como feito e acompanhe por volume.', corpo);
  }

  function bonus() {
    shell('bonus', '<h1>Seus bônus</h1>', 'Materiais que vieram com o seu kit.', `${aviso()}${grade(cfg.bonus, 'bonus')}
      <section class="section" style="margin-top:28px"><div class="section-head"><div><h2>Extras</h2><p>Comprados à parte.</p></div><a href="#/loja">Ver loja ›</a></div>${grade(cfg.extras, 'extra')}</section>`);
  }

  function loja() {
    const preco = x => x.preco != null ? `<div class="price">${x.anterior != null ? `<s>de ${money(x.anterior)}</s>` : ''}<b>${money(x.preco)}</b></div>` : '';
    const corpo = `<section class="section"><div class="section-head"><div><h2>Para estudar ainda melhor</h2><p>Materiais extras que combinam com os seus mapas.</p></div></div>
      <div class="offers">${cfg.extras.map(x => `<article class="offer"><img src="files/capas/extra-${x.id}.webp" alt="" loading="lazy" width="300" height="400"><div><span class="pill hot static">EXTRA</span><h3>${esc(x.titulo)}</h3><p>${esc(x.detalhe)}</p>${preco(x)}${liberado(x) ? '<span class="tag-ok">' + icon('check') + ' Já é seu</span>' : comprar(x)}</div></article>`).join('')}</div></section>
      <section class="section"><div class="section-head"><h2>Já são seus</h2></div><div class="books"><a class="book" href="#/mapas"><div class="cover"><img src="files/capas/kit.webp" alt="" loading="lazy"></div><h3>${esc(cfg.titulo)}</h3><small>${TODOS.length} mapas</small></a>${cfg.bonus.map(x => capa(x, 'bonus')).join('')}${cfg.extras.filter(liberado).map(x => capa(x, 'extra')).join('')}</div></section>`;
    shell('loja', '<h1>Loja</h1>', 'Mais conteúdos para o seu alemão.', corpo);
  }

  function resultados(q) {
    const n = normalize(q).trim(), c = soLetras(q);
    if (!n) return '<p class="muted center">Digite um código (ex.: A1·67, a1 67 ou a167) ou parte do título.</p>';
    const achou = TODOS.filter(m => (c && soLetras(m.cod).includes(c)) || normalize(m.de).includes(n) || normalize(m.pt).includes(n));
    if (!achou.length) return '<p class="muted center">Nenhum mapa encontrado. Tente o código (A1·67) ou outra palavra.</p>';
    achou.sort((a, b) => b.ok - a.ok);
    return `<small class="muted">${achou.length} resultado${achou.length > 1 ? 's' : ''}</small><div class="rows card">${achou.slice(0, 60).map(linhaMapa).join('')}</div>`;
  }
  function buscar(q) {
    shell('buscar', '<h1>Buscar</h1>', 'Por código ou por título, em alemão ou português.', `<div id="res">${resultados(q)}</div>`, buscaBox(q));
    const inp = app.querySelector('.searchbox input'); inp.focus(); inp.setSelectionRange(q.length, q.length);
    inp.addEventListener('input', () => { document.querySelector('#res').innerHTML = resultados(inp.value); history.replaceState({}, '', '#/buscar?q=' + encodeURIComponent(inp.value)); });
  }

  // ---------- zoom do mapa ----------
  let zoom = 1;
  function zoomSetup() {
    const v = document.querySelector('#viewer'), im = document.querySelector('#vimg');
    zoom = 1;
    const aplicar = (z, cx = .5, cy = .5) => {
      const antes = { x: (v.scrollLeft + v.clientWidth * cx) / v.scrollWidth, y: (v.scrollTop + v.clientHeight * cy) / v.scrollHeight };
      zoom = Math.max(1, Math.min(5, z)); im.style.width = zoom * 100 + '%'; v.classList.toggle('zoomed', zoom > 1);
      v.scrollLeft = antes.x * v.scrollWidth - v.clientWidth * cx; v.scrollTop = antes.y * v.scrollHeight - v.clientHeight * cy;
    };
    v.zoomTo = aplicar;
    const rel = e => { const r = v.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    v.addEventListener('dblclick', e => { const [x, y] = rel(e); aplicar(zoom > 1 ? 1 : 2.5, x, y); });
    let ultimoToque = 0, dist0 = 0, zoom0 = 1;
    v.addEventListener('touchend', e => { if (e.touches.length || e.changedTouches.length !== 1) return; const t = Date.now(); if (t - ultimoToque < 300) { e.preventDefault(); const [x, y] = rel(e.changedTouches[0]); aplicar(zoom > 1 ? 1 : 2.5, x, y); } ultimoToque = t; });
    const d = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    v.addEventListener('touchstart', e => { if (e.touches.length === 2) { dist0 = d(e.touches); zoom0 = zoom; } }, { passive: true });
    v.addEventListener('touchmove', e => { if (e.touches.length === 2 && dist0) { e.preventDefault(); aplicar(zoom0 * d(e.touches) / dist0); } }, { passive: false });
    v.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); const [x, y] = rel(e); aplicar(zoom * (e.deltaY < 0 ? 1.15 : 0.87), x, y); }, { passive: false });
  }

  // ---------- roteador e eventos ----------
  const go = h => { location.hash = '#/' + h; };
  function render() {
    overlay.innerHTML = '';
    if (!email) return login();
    const { partes: [a, b], q } = rota();
    if (!a) return home();
    if (a === 'mapas') return mapas(b);
    if (a === 'mapa') return mapa(b);
    if (a === 'progresso') return progresso();
    if (a === 'bonus') return bonus();
    if (a === 'loja') return loja();
    if (a === 'buscar') return buscar(q.get('q') || '');
    go('');
  }
  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.matches('[data-login]')) { e.preventDefault(); const v = f.email.value.trim().toLowerCase(); if (!v) return; email = v; store.set('email', v); render(); }
    if (f.matches('[data-busca]')) { e.preventDefault(); go('buscar?q=' + encodeURIComponent(f.q.value)); }
  });
  document.addEventListener('focusin', e => { if (e.target.matches('[data-busca] input') && rota().partes[0] !== 'buscar') go('buscar?q='); });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-baixartodos],[data-logout],[data-soon],[data-item],[data-indisponivel],[data-close],[data-feito],[data-zoom],[data-full],[data-modo],[data-revisei]');
    if (!t) return;
    if (t.matches('[data-close]')) { if (e.target === t || t.matches('button')) overlay.innerHTML = ''; return; }
    if (t.matches('[data-baixartodos]')) { EST.forEach((v, i) => setTimeout(() => { const a = document.createElement('a'); a.href = `files/pdf/${v.id}.pdf`; a.download = `Mapas-de-Alemao-${v.id}.pdf`; document.body.appendChild(a); a.click(); a.remove(); }, i * 900)); return; }
    if (t.matches('[data-logout]')) { email = ''; store.remove('email'); return render(); }
    if (t.matches('[data-soon]')) return semMapa(t.dataset.soon);
    if (t.matches('[data-modo]')) { store.set('modo', t.dataset.modo); const y = window.scrollY; render(); return window.scrollTo(0, y); }
    if (t.matches('[data-revisei]')) { const d = datas[t.dataset.revisei]; if (d) { d.n++; store.set('datas', datas); } return t.remove(); }
    if (t.matches('[data-indisponivel]')) return sheet('No momento não está disponível', 'Este conteúdo ainda não está à venda. Volte em breve.');
    if (t.matches('[data-item]')) {
      const [tipo, id] = t.dataset.item.split(':'), x = (tipo === 'bonus' ? cfg.bonus : cfg.extras).find(y => y.id === id);
      if (tipo === 'extra' && !liberado(x)) return sheet(x.titulo, 'Este é um conteúdo extra, comprado à parte. ' + x.detalhe + '.', comprar(x, 'Quero este extra'));
      return sheet(x.titulo + ' · Em atualização', cfg.aviso);
    }
    if (t.matches('[data-feito]')) {
      const c = t.dataset.feito; if (feitos.has(c)) { feitos.delete(c); delete datas[c]; } else { feitos.add(c); datas[c] = { t: Date.now(), n: 0 }; } store.set('feitos', [...feitos]); store.set('datas', datas);
      const f = feitos.has(c); t.classList.toggle('feito', f); t.querySelector('span').textContent = f ? 'Feito!' : 'Marcar como feito'; return;
    }
    const v = document.querySelector('#viewer');
    if (t.matches('[data-zoom]') && v) return v.zoomTo(zoom + Number(t.dataset.zoom) * 0.5);
    if (t.matches('[data-full]') && v) {
      const l = document.querySelector('.leitor');
      if (document.fullscreenElement) document.exitFullscreen();
      else if (l.requestFullscreen) l.requestFullscreen().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => l.classList.toggle('cheia'));
      else l.classList.toggle('cheia');
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') overlay.innerHTML = '';
    if (rota().partes[0] !== 'mapa' || e.target.matches('input')) return;
    const m = POR[rota().partes[1]], i = LIBERADOS.indexOf(m);
    if (e.key === 'ArrowLeft' && LIBERADOS[i - 1]) go('mapa/' + LIBERADOS[i - 1].slug);
    if (e.key === 'ArrowRight' && LIBERADOS[i + 1]) go('mapa/' + LIBERADOS[i + 1].slug);
  });
  window.addEventListener('hashchange', render);
  consumeGrants(); render();
})();
