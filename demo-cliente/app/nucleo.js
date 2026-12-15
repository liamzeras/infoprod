// Núcleo do app de demo: estado (salvo no navegador), utilitários, componentes e roteador.
(() => {
  const CHAVE = 'brasa-demo-v3';
  const novoEstado = () => ({ ...JSON.parse(JSON.stringify(B.dados)), log: [], aprovacoes: 112, minutosDono: 41 });
  let S;
  try { S = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch { S = null; }
  if (!S || !S.pecas) S = novoEstado();
  let desfazer = null;
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch {} };
  // muda o estado guardando um ponto de desfazer
  function mudar(fn, msg, tipo) {
    const antes = JSON.stringify(S);
    fn(S);
    S.log.unshift({ quando: new Date().toISOString(), texto: msg });
    S.log = S.log.slice(0, 60);
    desfazer = antes;
    salvar();
    rota(null, true);
    B.badges();
    toast(msg, tipo || 'ok', true);
  }
  function restaurar() { S = novoEstado(); salvar(); location.hash = '#hoje'; rota(); B.badges(); toast('Demo restaurada ao estado inicial'); }

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = (n) => n == null ? '—' : (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const brl0 = (n) => n == null ? '—' : 'R$ ' + Math.round(Number(n) || 0).toLocaleString('pt-BR');
  const num = (n, dd = 0) => (Number(n) || 0).toLocaleString('pt-BR', { maximumFractionDigits: dd, minimumFractionDigits: dd });
  const pct = (n, dd = 0) => isFinite(n) ? num(n * 100, dd) + '%' : '—';
  const dt = (x) => { const t = new Date(x.length === 10 ? x + 'T12:00' : x); return t; };
  const dataBR = (x) => x ? dt(x).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '—';
  const diaSem = (x) => dt(x).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
  const hora = (x) => dt(x).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const HOJE = () => new Date(S.HOJE);
  function relativo(x) {
    const m = Math.round((HOJE() - dt(x)) / 60000);
    if (m < 60) return `há ${Math.max(1, m)} min`;
    if (m < 1440) return `há ${Math.round(m / 60)} h`;
    const dd = Math.round(m / 1440); return dd === 1 ? 'ontem' : `há ${dd} dias`;
  }
  const estrelas = (n) => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);

  // avisos de regras: mesmo detector do plugin (ferramentas/avisos.js)
  const REGRAS = [
    ['Lista de clientes (LGPD)', /(lista de (clientes|transmiss[aã]o|quem)|(pra|para) a lista|disparo|whatsapp em massa|aceitou receber|newsletter|e-?mail marketing)/iu, 'Só para quem aceitou receber; incluir "responda SAIR para não receber mais".'],
    ['Sorteio ou prêmio por sorte', /(sorteio|sortear|sorteamos|comente e ganhe|marque \d+ amigos|vai ganhar|concorra|concorrer)/iu, 'Pode exigir autorização prévia (Lei 5.768/1971). Alternativa: concurso cultural com regulamento.'],
    ['Bebida alcoólica', /(?<![\p{L}\p{N}])(cervejas?|chopes?|chopps?|drinks?|caipirinhas?|gin|vodka|whisky|u[ií]sque|vinhos?|happy hour|open bar|doses?|long necks?|baldes? de)(?![\p{L}\p{N}])/iu, '"Beba com moderação"; ninguém com aparência de menor; anúncio só para 18+.'],
    ['Parceria ou influenciador', /(influenciador|influencer|parceria paga|permuta|collab|recebidos)/iu, 'Identificar com #publi ou o recurso de parceria paga.'],
    ['Preço, grátis ou desconto', /(gr[aá]tis|de gra[cç]a|desconto|\d+\s?% off|em dobro|r\$\s?\d+(?:[.,]\d+)?|metade do pre[cç]o|leve \d+ pague)/iu, 'Escrever a condição (dia, horário, onde vale); preço anunciado = preço cobrado.'],
    ['Avaliação em troca de algo', /(avali\p{L}*[^.\n]{0,60}(ganh|brinde|desconto|cortesia|cupom)|(ganh|brinde|desconto|cortesia|cupom)[^.\n]{0,60}avali)/iu, 'Pedir avaliação sem contrapartida.'],
  ];
  const avisos = (t) => REGRAS.map(([titulo, rx, sug]) => { const m = String(t || '').match(rx); return m ? { titulo, trecho: m[0], sug } : null; }).filter(Boolean);

  // ---------- componentes
  const IC = {
    hoje: 'M12 3v9l5 3M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z', conteudo: 'M4 5h16v14H4zM4 9h16M9 9v10', avaliacoes: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
    atendimento: 'M4 5h16v11H9l-5 4z', clientes: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 1 0 0-6M22 21c0-3-2-5-5-5',
    cardapio: 'M6 3h12v18H6zM9 7h6M9 11h6M9 15h4', delivery: 'M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    eventos: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', trafego: 'M3 20h18M6 16l4-5 4 3 6-8',
    financeiro: 'M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6', relatorios: 'M6 3h9l4 4v14H6zM9 13h6M9 17h6M9 9h3', sabio: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
    equipe: 'M12 3l10 5-10 5L2 8zM6 10v5c0 2 3 3 6 3s6-1 6-3v-5', config: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .2-1.3-1.3.2-2-3-1-1 2h-2l-1-2-3 1 .2 2L5.8 7.2l-2-.2-1 3 2 1v2l-2 1 1 3 2-.2 1.3 1.3-.2 2 3 1 1-2h2l1 2 3-1-.2-2 1.3-1.3 2 .2 1-3-2-1z',
    chat: 'M4 5h16v11H9l-5 4z', menu: 'M4 6h16M4 12h16M4 18h16', x: 'M6 6l12 12M18 6L6 18', mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  };
  const ic = (n, t = 18) => `<svg class="ic" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n] || ''}"/></svg>`;
  const kpis = (itens) => `<div class="kpis">${itens.map((k) => `<div class="kpi ${k.tom || ''} ${k.ir ? 'clic' : ''}" ${k.ir ? `data-ir="${k.ir}" role="button" tabindex="0"` : ''}><span>${esc(k.rotulo)}</span><strong>${k.valor}</strong>${k.sub ? `<small>${k.sub}</small>` : ''}${k.ir ? '<em>ver e agir ›</em>' : ''}</div>`).join('')}</div>`;
  const vazio = (t) => `<div class="vazio">${esc(t)}</div>`;
  const chip = (t, cor) => `<span class="chip ${cor || ''}">${esc(t)}</span>`;
  // tabela ordenável: cols [{t, k, num, fmt, w}], linhas = objetos
  function tabela(id, cols, linhas, { clic, vaz = 'Nada aqui.', stack = true } = {}) {
    return `<div class="tw"><table id="${id}" class="${stack ? 'stack' : ''}" data-ord=""><thead><tr>${cols.map((c, i) => `<th data-i="${i}" class="${c.num ? 'num' : ''}">${esc(c.t)}</th>`).join('')}</tr></thead><tbody>${linhas.length ? linhas.map((l) => `<tr ${clic ? `class="clicavel" data-id="${esc(l.id)}"` : ''}>${cols.map((c) => `<td class="${c.num ? 'num' : ''}" data-v="${esc(c.k ? l[c.k] : '')}">${c.fmt ? c.fmt(l) : esc(l[c.k])}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cols.length}">${vazio(vaz)}</td></tr>`}</tbody></table></div>`;
  }
  // ordenação por clique no cabeçalho
  document.addEventListener('click', (e) => {
    const th = e.target.closest('th[data-i]'); if (!th) return;
    const tb = th.closest('table'), i = +th.dataset.i, tbody = tb.tBodies[0];
    const asc = th.dataset.ordem !== 'asc';
    tb.querySelectorAll('th').forEach((x) => delete x.dataset.ordem); th.dataset.ordem = asc ? 'asc' : 'desc';
    const val = (tr) => { const v = tr.cells[i]?.dataset.v ?? ''; const n = Number(v); return v !== '' && !isNaN(n) ? n : v.toLowerCase(); };
    [...tbody.rows].sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * (asc ? 1 : -1)).forEach((r) => tbody.appendChild(r));
  });
  // barras em HTML: dados [{r, v:[...]}], series [{n, c}]
  function barras(dados, { alt = 150, fmt = (v) => num(v), series = [{ n: '', c: 'var(--ac)' }], cada = 0, meta } = {}) {
    if (!dados.length) return vazio('Sem dados.');
    const max = Math.max(1, meta || 0, ...dados.flatMap((x) => x.v));
    const passo = cada || Math.ceil(dados.length / 10);
    return `<div class="gb"><span class="gbmax">${esc(fmt(max))}</span><div class="gba" style="height:${alt}px">${meta ? `<i class="gbmeta" style="bottom:${meta / max * 100}%" title="meta ${esc(fmt(meta))}"></i>` : ''}${dados.map((x, i) => `<div class="gbc"><div class="gbb">${x.v.map((v, j) => `<div class="gbbar" style="height:${Math.max(v / max * 100, v ? 1 : 0)}%;background:${series[j].c}" title="${esc(x.r)}${series[j].n ? ' · ' + esc(series[j].n) : ''}: ${esc(fmt(v))}"></div>`).join('')}</div><span class="gbr">${i % passo === 0 || i === dados.length - 1 ? esc(x.r) : ''}</span></div>`).join('')}</div></div>${series.length > 1 || meta ? `<div class="leg">${series.filter((x) => x.n).map((x) => `<span><i style="background:${x.c}"></i>${esc(x.n)}</span>`).join('')}${meta ? `<span><i class="lm"></i>meta</span>` : ''}</div>` : ''}`;
  }
  function linhaSvg(id, valores, { min, max, rot = [], fmt = (v) => num(v, 2), meta } = {}) {
    const desenha = () => {
      const el = document.getElementById(id); if (!el) return;
      const w = el.clientWidth || 400, h = 170, pl = 40, pr = 12, pt = 12, pb = 24;
      const lo = min ?? Math.min(...valores), hi = max ?? Math.max(...valores);
      const x = (i) => pl + i * (w - pl - pr) / Math.max(1, valores.length - 1), y = (v) => pt + (hi - v) / (hi - lo || 1) * (h - pt - pb);
      const ticks = [lo, (lo + hi) / 2, hi];
      el.setAttribute('viewBox', `0 0 ${w} ${h}`);
      el.innerHTML = ticks.map((v) => `<line x1="${pl}" x2="${w - pr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--ln)"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end" class="eixo">${esc(fmt(v))}</text>`).join('') +
        (meta != null ? `<line x1="${pl}" x2="${w - pr}" y1="${y(meta)}" y2="${y(meta)}" stroke="var(--br)" stroke-dasharray="4 4"/><text x="${w - pr}" y="${y(meta) - 5}" text-anchor="end" class="eixo">meta ${esc(fmt(meta))}</text>` : '') +
        `<path d="${valores.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--tinta)" stroke-width="2.5"/>` +
        `<circle cx="${x(valores.length - 1)}" cy="${y(valores[valores.length - 1])}" r="4.5" fill="var(--ac)" stroke="var(--tinta)"/>` +
        (rot[0] ? `<text x="${pl}" y="${h - 6}" class="eixo">${esc(rot[0])}</text><text x="${w - pr}" y="${h - 6}" text-anchor="end" class="eixo">${esc(rot[1])}</text>` : '');
    };
    setTimeout(() => { const el = document.getElementById(id); if (!el) return; const ro = new ResizeObserver(desenha); ro.observe(el); }, 0);
    return `<svg id="${id}" class="linha" role="img"></svg>`;
  }

  function toast(msg, tipo = 'ok', comDesfazer) {
    document.querySelectorAll('.toast').forEach((t) => t.remove());
    const t = document.createElement('div');
    t.className = 'toast ' + tipo;
    t.innerHTML = `<span>${esc(msg)}</span>${comDesfazer && desfazer ? '<button type="button">Desfazer</button>' : ''}`;
    document.body.appendChild(t);
    const b = t.querySelector('button');
    if (b) b.onclick = () => { S = JSON.parse(desfazer); desfazer = null; salvar(); t.remove(); rota(null, true); B.badges(); toast('Desfeito'); };
    setTimeout(() => t.classList.add('on'), 10);
    setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 300); }, 5200);
  }
  function modal(titulo, html, aoAbrir, larg = 680) {
    const f = document.createElement('div');
    f.className = 'mfundo';
    f.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(titulo)}" style="max-width:${larg}px"><div class="mtopo"><h3>${esc(titulo)}</h3><button class="icone" type="button" aria-label="Fechar">${ic('x')}</button></div><div class="mcorpo">${html}</div></div>`;
    document.body.appendChild(f);
    const fechar = () => { f.remove(); document.removeEventListener('keydown', esc_); };
    const esc_ = (e) => { if (e.key === 'Escape') fechar(); };
    document.addEventListener('keydown', esc_);
    f.querySelector('.mtopo button').onclick = fechar;
    f.addEventListener('mousedown', (e) => { if (e.target === f) fechar(); });
    const el = f.querySelector('.mcorpo');
    aoAbrir && aoAbrir(el, fechar);
    const foco = el.querySelector('textarea,input,button'); foco && foco.focus();
    return { el, fechar };
  }
  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); toast('Copiado'); }
    catch { modal('Copiar', `<p class="dica">O navegador não deixou copiar direto. Selecione e copie:</p><textarea rows="10" style="width:100%">${esc(texto)}</textarea>`); }
  }

  // ---------- roteador (#modulo ou #modulo-aba)
  function rota(ev, manter) {
    const [modId, abaId] = (location.hash.slice(1) || 'hoje').split('-');
    const mod = B.MODULOS.find((m) => m.id === modId) || B.MODULOS[0];
    const aba = mod.abas.find((a) => a.id === abaId) || mod.abas[0];
    document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('ativo', a.dataset.mod === mod.id));
    document.getElementById('titulo').textContent = mod.nome;
    document.getElementById('sub').textContent = mod.desc;
    const abas = document.getElementById('abas');
    abas.innerHTML = mod.abas.length > 1 ? mod.abas.map((a) => `<a href="#${mod.id}-${a.id}" class="${a === aba ? 'ativo' : ''}">${esc(a.nome)}${a.badge ? `<b class="bd">${a.badge() || ''}</b>` : ''}</a>`).join('') : '';
    abas.hidden = mod.abas.length < 2;
    const el = document.getElementById('conteudo');
    const y = window.scrollY;
    try { el.innerHTML = ''; aba.render(el); rotular(el); if (manter) window.scrollTo(0, y); }
    catch (e) { console.error(e); el.innerHTML = `<div class="aviso erro">Erro ao abrir esta tela: ${esc(e.message)}</div>`; }
    if (manter) return;
    document.body.classList.remove('menu-aberto');
    if (window.scrollY > 0) window.scrollTo(0, 0);
  }
  // rótulos das colunas para as tabelas empilhadas no celular
  function rotular(el) { el.querySelectorAll('table.stack').forEach((t) => { const th = [...t.querySelectorAll('thead th')].map((x) => x.textContent); t.querySelectorAll('tbody tr').forEach((tr) => [...tr.cells].forEach((td, i) => { if (!td.dataset.l && td.colSpan === 1) td.dataset.l = th[i] || ''; })); }); }
  B.rotular = rotular;
  window.addEventListener('hashchange', rota);

  Object.defineProperty(B, 'S', { get: () => S, configurable: true });
  Object.assign(B, { mudar, restaurar, salvar, esc, brl, brl0, num, pct, dt, dataBR, diaSem, hora, HOJE, relativo, estrelas, avisos, ic, kpis, vazio, chip, tabela, barras, linhaSvg, toast, modal, copiar, rota });
})();
