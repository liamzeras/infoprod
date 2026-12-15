// Módulos 2: Cardápio, Delivery, Eventos, Tráfego, Financeiro, Relatórios, Sábio, Equipe, Central.
(() => {
  const { esc, brl, brl0, num, pct, dataBR, diaSem, relativo, avisos, kpis, vazio, chip, tabela, barras, linhaSvg, toast, modal, copiar, mudar } = B;
  const S = () => B.S, C = B.calc;
  const conf = (...a) => B.confirmarAcao(...a);
  const ligarIr = (el) => el.querySelectorAll('[data-ir]').forEach((k) => (k.onclick = () => (location.hash = k.dataset.ir)));
  const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];

  // ================= CARDÁPIO
  const cardapio = {
    id: 'cardapio', nome: 'Cardápio e ofertas', icone: 'cardapio', desc: 'Margem de cada item, o dia fraco e as mídias impressas (cardápio de mesa, QR, flyer).',
    abas: [{ id: 'itens', nome: 'Itens e margem', render: rItens }, { id: 'fraco', nome: 'Dia fraco', render: rFraco }, { id: 'impressos', nome: 'Mídias físicas', render: rImpressos }],
  };
  function rItens(el) {
    const s = S();
    const linhas = s.itens.map((i) => ({ ...i, margem: i.preco - i.custo, mpct: (i.preco - i.custo) / i.preco, lucro: (i.preco - i.custo) * i.vendidos }));
    const top = [...linhas].sort((a, b) => b.lucro - a.lucro)[0];
    const pior = [...linhas].filter((x) => x.cat === 'Burgers').sort((a, b) => a.mpct - b.mpct)[0];
    el.innerHTML = `${kpis([{ rotulo: 'Lucro bruto (30 dias)', valor: brl0(linhas.reduce((a, x) => a + x.lucro, 0)), sub: 'preço menos custo dos insumos' }, { rotulo: 'Quem mais dá lucro', valor: esc(top.nome), tom: 'bom', sub: brl0(top.lucro) + ' em 30 dias' }, { rotulo: 'Menor margem (burgers)', valor: esc(pior.nome), tom: 'alerta', sub: pct(pior.mpct) + ' de margem' }, { rotulo: 'Pão sobe em abril', valor: '+6%', tom: 'destaque', sub: 'áudio do fornecedor, 18/03' }])}
      <div class="card topo-m"><h3>Itens <span class="dica">clique num item para simular preço</span></h3>${tabela('titens', [{ t: 'Item', k: 'nome' }, { t: 'Categoria', k: 'cat' }, { t: 'Preço', k: 'preco', num: 1, fmt: (x) => brl(x.preco) }, { t: 'Custo', k: 'custo', num: 1, fmt: (x) => brl(x.custo) }, { t: 'Margem', k: 'mpct', num: 1, fmt: (x) => `<span class="${x.mpct < 0.55 ? 'vermelho' : ''}">${pct(x.mpct)}</span>` }, { t: 'Vendidos 30d', k: 'vendidos', num: 1, fmt: (x) => num(x.vendidos) }, { t: 'Lucro 30d', k: 'lucro', num: 1, fmt: (x) => brl0(x.lucro) }], linhas, { clic: true })}</div>`;
    el.querySelectorAll('tr.clicavel').forEach((tr) => (tr.onclick = () => simularPreco(tr.dataset.id)));
  }
  function simularPreco(id) {
    const i = S().itens.find((x) => x.id === id);
    modal(`Simular preço · ${i.nome}`, `<div class="campos"><label class="campo"><span>Preço novo (R$)</span><input type="number" step="0.5" id="p" value="${i.preco}"></label><label class="campo"><span>Custo (R$)</span><input type="number" step="0.1" id="c" value="${i.custo}"></label></div><div id="res" class="mt"></div><p class="dica">Estimativa: cada 1% de aumento perde cerca de 1,2% das vendas do item (média de hamburguerias). É um chute educado, não promessa.</p><div class="linha-acoes fim mt"><button class="btn primario" id="ap">Aplicar no cardápio (iFood e QR)</button></div>`, (m, fechar) => {
      const calc = () => { const p = +m.querySelector('#p').value, c = +m.querySelector('#c').value; const vol = Math.max(0, i.vendidos * (1 - 1.2 * (p / i.preco - 1))); const antes = (i.preco - i.custo) * i.vendidos, depois = (p - c) * vol; m.querySelector('#res').innerHTML = `<div class="kpis">${[['Margem', pct((p - c) / p)], ['Vendas estimadas (30d)', num(vol)], ['Lucro estimado (30d)', brl0(depois)], ['Diferença', `<span class="${depois >= antes ? 'verde' : 'vermelho'}">${depois >= antes ? '+' : ''}${brl0(depois - antes)}</span>`]].map(([r, v]) => `<div class="kpi"><span>${r}</span><strong>${v}</strong></div>`).join('')}</div>`; };
      m.querySelectorAll('input').forEach((x) => (x.oninput = calc)); calc();
      m.querySelector('#ap').onclick = () => { const p = +m.querySelector('#p').value, c = +m.querySelector('#c').value; fechar(); conf('Mudar preço no cardápio', `${esc(i.nome)}: ${brl(i.preco)} → <b>${brl(p)}</b> no iFood e no cardápio QR. Lembre de trocar no caixa também (preço anunciado = preço cobrado).`, 'Aplicar', () => mudar((s) => { const x = s.itens.find((y) => y.id === id); x.preco = p; x.custo = c; s.aprovacoes++; }, `Preço do ${i.nome} atualizado (simulado)`)); };
    }, 600);
  }
  function rFraco(el) {
    const s = S();
    const ult = s.vendas.slice(-28); const med = DIAS.map((d, i) => { const v = ult.filter((x) => x.wd === i); return v.reduce((a, x) => a + x.valor, 0) / v.length; });
    const ini = s.vendas.slice(0, 21); const medIni = DIAS.map((d, i) => { const v = ini.filter((x) => x.wd === i); return v.reduce((a, x) => a + x.valor, 0) / v.length; });
    const pior = med.indexOf(Math.min(...med));
    el.innerHTML = `<div class="grid"><div class="card"><h3>Média do salão por dia (últimas 4 semanas × dezembro)</h3>${barras(DIAS.map((d, i) => ({ r: d, v: [medIni[i], med[i]] })), { alt: 170, fmt: brl0, cada: 1, series: [{ n: 'dez/26', c: '#cfc6b6' }, { n: 'últimas 4 semanas', c: 'var(--ac)' }] })}
      <p class="mt">Dia mais fraco agora: <b>${DIAS[pior]}</b> (${brl0(med[pior])}). A terça saiu de ${brl0(medIni[1])} para ${brl0(med[1])} com o combo universitário.</p></div>
      <div class="card"><h3>Montar promoção</h3><div class="campos"><label class="campo"><span>Dia</span><select id="dia">${DIAS.map((d, i) => `<option value="${i}" ${i === pior ? 'selected' : ''}>${d}</option>`).join('')}</select></label><label class="campo"><span>Preço da oferta (R$)</span><input id="preco" type="number" step="0.1" value="9"></label>
      <label class="campo largo"><span>Texto da oferta</span><textarea id="txt" rows="3">Segunda do chope: chope 300 ml a R$ 9 das 18h às 21h, só no salão. Beba com moderação.</textarea></label></div><div id="av"></div>
      <div id="proj" class="mt"></div><div class="linha-acoes fim mt"><button class="btn primario" id="criar">Criar peças da promoção</button></div></div></div>
      <div class="card mt"><h3>Promoções que já rodaram</h3>${tabela('tpromo', [{ t: 'Promo', k: 'n' }, { t: 'Dia', k: 'd' }, { t: 'Desde', k: 'de' }, { t: 'Antes', k: 'a', num: 1, fmt: (x) => brl0(x.a) }, { t: 'Agora', k: 'g', num: 1, fmt: (x) => brl0(x.g) }, { t: 'Resultado', k: 'r', fmt: (x) => chip(x.r, x.r === 'manter' ? 'verde' : 'queijo') }], [{ id: 'x1', n: 'Combo universitário R$ 39,90', d: 'ter', de: '05/01', a: medIni[1], g: med[1], r: 'manter' }, { id: 'x2', n: 'Quarta do chope (rascunho)', d: 'qua', de: '—', a: medIni[2], g: med[2], r: 'testar' }])}</div>`;
    const ler = B.avisosAoVivo(el.querySelector('#txt'), el.querySelector('#av'));
    const proj = () => { const d = +el.querySelector('#dia').value; el.querySelector('#proj').innerHTML = `<div class="aviso ok">Projeção (simulada, base no combo de terça): <b>${DIAS[d]}</b> de ${brl0(med[d])} para cerca de <b>${brl0(med[d] * 1.25)}</b> em 6 semanas, se a divulgação rodar toda semana.</div>`; };
    el.querySelector('#dia').onchange = proj; proj();
    el.querySelector('#criar').onclick = () => { const d = +el.querySelector('#dia').value; const t = el.querySelector('#txt').value; const a = ler(); const alvo = ['2027-03-22', '2027-03-23', '2027-03-24', '2027-03-25', '2027-03-26', '2027-03-20', '2027-03-21'][d]; mudar((s) => { s.pecas.push({ id: 'pf' + Date.now(), data: alvo, canal: 'Instagram', formato: 'story', tema: t.split(':')[0].slice(0, 40), status: 'aprovação', frente: 'cardapio', legenda: t }); B.registrarAviso(a, 'Promo ' + DIAS[d], 'ajustar'); }, `Story da promo criado para ${dataBR(alvo)}: está em Conteúdo › Aprovar`); };
  }
  function rImpressos(el) {
    const s = S();
    const imp = s.impressos || (s.impressos = [
      { id: 'im1', nome: 'Cardápio de mesa com QR (30 un.)', status: 'aprovado', escolhido: 'Gráfica Centro', orc: [['Gráfica Centro', 380, '3 dias úteis', 'couchê 300 g, laminado'], ['Print Já', 345, '6 dias úteis', 'couchê 250 g'], ['Rápida Off', 412, '2 dias úteis', 'PVC lavável']] },
      { id: 'im2', nome: 'Flyer da Sexta-feira Santa (500 un.)', status: 'orçado', escolhido: null, orc: [['Gráfica Centro', 160, '2 dias úteis', 'A6, 4x0'], ['Print Já', 129, '4 dias úteis', 'A6, 4x0'], ['Rápida Off', 175, '1 dia útil', 'A6, 4x4']] },
      { id: 'im3', nome: 'Adesivo QR de avaliação (40 un.)', status: 'pedido', escolhido: null, orc: [] },
    ]);
    el.innerHTML = `<div class="grid"><div class="card"><h3>Cardápio QR (o que o cliente vê)</h3><div class="qr-card"><div class="qr">${B.qrFalso('brasa-cardapio')}</div><div><b>Cardápio Brasa Burger</b><p class="dica">Preços puxados do cardápio desta tela. Mudou aqui, mudou no QR.</p><small>QR ilustrativo da demo</small></div></div></div>
      <div class="card"><h3>Arquivo para a gráfica</h3><p class="dica">A Central gera o PDF com sangria de 3 mm, CMYK e fontes da marca. Você só escolhe o orçamento.</p><ul class="agenda"><li>${chip('pronto', 'verde')} cardapio-mesa-2027-03.pdf</li><li>${chip('pronto', 'verde')} flyer-sexta-santa.pdf</li><li>${chip('fila', 'cinza')} adesivo-qr-avaliacao.pdf</li></ul></div></div>
      ${imp.map((i) => `<div class="card mt"><h3>${esc(i.nome)} ${chip(i.status, i.status === 'aprovado' ? 'verde' : i.status === 'orçado' ? 'queijo' : 'cinza')}</h3>${i.orc.length ? `<div class="tw"><table class="stack"><thead><tr><th>Gráfica</th><th class="num">Preço</th><th>Prazo</th><th>Material</th><th></th></tr></thead><tbody>${i.orc.map(([g, v, p, m2]) => `<tr><td data-v="${esc(g)}">${esc(g)}</td><td class="num" data-v="${v}">${brl(v)}</td><td data-v="${esc(p)}">${esc(p)}</td><td data-v="">${esc(m2)}</td><td data-v="">${i.escolhido === g ? chip('escolhido', 'verde') : i.status !== 'aprovado' ? `<button class="btn peq" data-esc="${i.id}|${esc(g)}|${v}">Escolher</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : `<p class="dica">Pedido feito a 3 gráficas do bairro; orçamentos chegam por e-mail.</p><button class="btn peq" data-orc="${i.id}">Simular orçamentos chegando</button>`}</div>`).join('')}`;
    el.querySelectorAll('[data-esc]').forEach((b) => (b.onclick = () => { const [id, g, v] = b.dataset.esc.split('|'); const i = S().impressos.find((x) => x.id === id); conf('Fechar com a gráfica', `${esc(i.nome)} na <b>${esc(g)}</b> por <b>${brl(+v)}</b>. O pagamento é com você; a Central registra a conta em Financeiro.`, 'Fechar pedido', () => mudar((s) => { const x = s.impressos.find((y) => y.id === id); x.escolhido = g; x.status = 'aprovado'; s.contas.unshift({ id: 'ct' + Date.now(), venc: '2027-03-24', desc: `${g} · ${x.nome}`, valor: +v, status: 'a pagar' }); s.aprovacoes++; }, 'Pedido fechado; conta registrada em Financeiro')); }));
    el.querySelectorAll('[data-orc]').forEach((b) => (b.onclick = () => mudar((s) => { const x = s.impressos.find((y) => y.id === b.dataset.orc); x.status = 'orçado'; x.orc = [['Gráfica Centro', 96, '3 dias úteis', 'vinil fosco'], ['Print Já', 84, '5 dias úteis', 'vinil brilho'], ['Rápida Off', 110, '1 dia útil', 'vinil fosco, recorte']]; }, '3 orçamentos chegaram')));
  }

  // ================= DELIVERY
  const delivery = {
    id: 'delivery', nome: 'Delivery', icone: 'delivery', desc: 'iFood: pedidos, nota, atrasos e o que mudar no cardápio do app.',
    abas: [{ id: 'painel', nome: 'Painel', render: rDelivery }],
  };
  function rDelivery(el) {
    const s = S(); const d = s.deliverySem; const u = d[d.length - 1], p0 = d[0];
    el.innerHTML = `${kpis([{ rotulo: 'Pedidos na semana', valor: u.pedidos, tom: 'bom', sub: `eram ${p0.pedidos} em dezembro` }, { rotulo: 'Ticket médio', valor: brl(u.ticket), sub: `era ${brl(p0.ticket)}` }, { rotulo: 'Nota no iFood', valor: num(u.nota, 1), tom: 'bom' }, { rotulo: 'Cancelamentos', valor: u.cancel, tom: u.cancel <= 2 ? 'bom' : 'alerta', sub: `eram ${p0.cancel}/semana` }, { rotulo: 'Tempo de entrega', valor: u.tempo + ' min', sub: `era ${p0.tempo} min` }])}
      <div class="grid topo-m"><div class="card"><h3>Pedidos por semana</h3>${barras(d.map((x) => ({ r: dataBR(x.semana), v: [x.pedidos] })), { alt: 160, cada: 3 })}</div>
      <div class="card"><h3>Ações</h3><div class="fila">${s.acoesDelivery.map((a) => `<div class="item"><div><b>${esc(a.texto)}</b><p>${a.status === 'aplicada' ? 'aplicada' : 'proposta pela Central'}</p></div><div class="botoes">${a.status === 'proposta' ? `<button class="btn peq primario" data-ap="${a.id}">Aprovar</button><button class="btn peq" data-rj="${a.id}">Agora não</button>` : chip(a.status, a.status === 'aplicada' ? 'verde' : 'cinza')}</div></div>`).join('')}</div>
      <p class="dica mt">Sem API aberta do iFood: a Central lê o painel pelo navegador, com você logado.</p></div></div>`;
    el.querySelectorAll('[data-ap]').forEach((b) => (b.onclick = () => conf('Aprovar ação no iFood', esc(s.acoesDelivery.find((a) => a.id === b.dataset.ap).texto), 'Aprovar', () => mudar((s) => { s.acoesDelivery.find((a) => a.id === b.dataset.ap).status = 'aplicada'; s.aprovacoes++; }, 'Ação aprovada (simulado)'))));
    el.querySelectorAll('[data-rj]').forEach((b) => (b.onclick = () => mudar((s) => { s.acoesDelivery.find((a) => a.id === b.dataset.rj).status = 'adiada'; }, 'Ação adiada')));
  }

  // ================= EVENTOS
  const eventos = {
    id: 'eventos', nome: 'Eventos e parcerias', icone: 'eventos', desc: 'Shows, pacote de divulgação de cada evento e parcerias com criadores e vizinhos.',
    abas: [{ id: 'agenda', nome: 'Agenda', render: rEventos }, { id: 'parcerias', nome: 'Parcerias', render: rParcerias }],
  };
  const PAC = { post: 'Post no feed', stories: 'Stories (3)', google: 'Post no Google', whatsapp: 'WhatsApp (quem aceitou)', reels: 'Reels', pagina: 'Página do evento' };
  function rEventos(el) {
    const s = S();
    el.innerHTML = `${kpis([{ rotulo: 'Shows em março', valor: 4, sub: 'toda sexta' }, { rotulo: 'Ocupação média', valor: '84%', tom: 'bom', sub: 'reservas / capacidade' }, { rotulo: 'Último show', valor: brl0(6380), sub: 'Banda Lúpulo, 12/03' }, { rotulo: 'Cachê × faturamento', valor: '14%', sub: 'cachê de R$ 900' }])}
      <div class="fila topo-m">${s.eventos.map((e) => { const feito = Object.values(e.pacote).filter(Boolean).length; return `<div class="card"><div class="aval-topo"><b>${esc(e.nome)}</b> ${chip(e.status, e.status === 'hoje' ? 'brasa' : e.status === 'realizado' ? 'verde' : 'cinza')} <span class="dica">${diaSem(e.data)} ${dataBR(e.data)} · couvert ${brl0(e.couvert)}</span></div>
        <div class="barra-oc"><i style="width:${Math.min(100, e.reservas / e.cap * 100)}%"></i></div><p class="dica">${e.reservas} de ${e.cap} lugares reservados${e.fat ? ` · faturou ${brl0(e.fat)}` : ''}</p>
        <div class="pacote">${Object.entries(PAC).map(([k, n]) => `<button class="pk ${e.pacote[k] ? 'on' : ''}" data-ev="${e.id}" data-k="${k}" ${e.status === 'realizado' ? 'disabled' : ''}>${e.pacote[k] ? '✓ ' : ''}${n}</button>`).join('')}</div>
        <div class="linha-acoes fim"><span class="dica">pacote: ${feito}/6</span><span class="esp"></span>${e.status !== 'realizado' && feito < 6 ? `<button class="btn primario" data-tudo="${e.id}">Gerar pacote completo</button>` : ''}</div></div>`; }).join('')}</div>`;
    el.querySelectorAll('.pk').forEach((b) => (b.onclick = () => mudar((s) => { const e = s.eventos.find((x) => x.id === b.dataset.ev); e.pacote[b.dataset.k] = e.pacote[b.dataset.k] ? 0 : 1; }, 'Pacote atualizado')));
    el.querySelectorAll('[data-tudo]').forEach((b) => (b.onclick = () => { const e = S().eventos.find((x) => x.id === b.dataset.tudo); const falta = Object.keys(PAC).filter((k) => !e.pacote[k]); mudar((s) => { const x = s.eventos.find((y) => y.id === e.id); falta.forEach((k) => { x.pacote[k] = 1; }); if (x.data <= '2027-03-31') { const dia = B.util.iso(B.util.addDias(new Date(x.data + 'T12:00'), -2)); s.pecas.push({ id: 'pe' + Date.now(), data: dia < '2027-03-20' ? '2027-03-20' : dia, canal: 'Instagram', formato: 'post', tema: x.nome, status: 'aprovação', frente: 'eventos', legenda: `${x.nome}: ${diaSem(x.data)} (${dataBR(x.data)}) às 21h. Couvert R$ ${x.couvert}. Reserve pelo WhatsApp.` }); } }, `Pacote gerado: ${falta.length} peças foram para aprovação`); }));
  }
  function rParcerias(el) {
    const s = S(); const et = ['proposta', 'conversa', 'fechado', 'descartado'];
    el.innerHTML = `<div class="linha-acoes"><button class="btn primario" id="nova">+ Nova proposta</button><span class="dica">Toda parceria paga ou permuta leva #publi (aviso de regras).</span></div>
      <div class="kanban">${et.map((e) => `<div class="coluna"><h4>${e} <span>${s.parcerias.filter((p) => p.etapa === e).length}</span></h4>${s.parcerias.filter((p) => p.etapa === e).map((p) => `<div class="cartao"><b>${esc(p.perfil)}</b><small>${esc(p.tipo)} · ${num(p.seguidores)} seguidores</small><p>${esc(p.proposta)}</p>${p.alcance ? `<small>alcance gerado: <b>${num(p.alcance)}</b></small>` : ''}<select data-et="${p.id}" aria-label="Mudar etapa">${et.map((x) => `<option ${x === p.etapa ? 'selected' : ''}>${x}</option>`).join('')}</select></div>`).join('')}</div>`).join('')}</div>`;
    el.querySelectorAll('[data-et]').forEach((sel) => (sel.onchange = () => mudar((s) => { s.parcerias.find((p) => p.id === sel.dataset.et).etapa = sel.value; }, `Parceria movida para "${sel.value}"`)));
    el.querySelector('#nova').onclick = () => modal('Nova proposta de parceria', `<div class="campos"><label class="campo"><span>Perfil</span><input id="pf" value="@mari.foods"></label><label class="campo"><span>Seguidores</span><input id="sg" type="number" value="18200"></label></div><label class="campo mt"><span>Mensagem (rascunho)</span><textarea rows="4" id="tx">Oi, Mari! Curtimos muito seu conteúdo. Topa uma permuta: jantar para 2 na Brasa numa sexta de show, em troca de 1 reels e 3 stories? A gente pede só que marque como parceria paga.</textarea></label><div id="av"></div><div class="linha-acoes fim mt"><button class="btn primario" id="ok">Enviar proposta</button></div>`, (m, fechar) => {
      B.avisosAoVivo(m.querySelector('#tx'), m.querySelector('#av'));
      m.querySelector('#ok').onclick = () => { const pf = m.querySelector('#pf').value.trim(); const sg = +m.querySelector('#sg').value; fechar(); conf('Enviar proposta', `Direct para <b>${esc(pf)}</b>.`, 'Enviar', () => mudar((s) => { const ex = s.parcerias.find((p) => p.perfil === pf); if (ex) { ex.etapa = 'proposta'; ex.proposta = 'permuta: jantar para 2 + 1 reels e 3 stories, com #publi'; } else s.parcerias.unshift({ id: 'pa' + Date.now(), perfil: pf, tipo: 'criador', seguidores: sg, etapa: 'proposta', proposta: 'permuta com #publi', alcance: null }); }, 'Proposta enviada (simulado)')); };
    }, 560);
  }

  // ================= TRÁFEGO
  const trafego = {
    id: 'trafego', nome: 'Tráfego', icone: 'trafego', desc: 'Meta Ads: quanto cada campanha custa por reserva. O Piloto sugere; você aprova.',
    abas: [{ id: 'painel', nome: 'Painel', render: rTrafego }, { id: 'campanhas', nome: 'Campanhas', render: rCampanhas }, { id: 'piloto', nome: 'Piloto', render: rPiloto, badge: () => C.pendentes().trafego.length }, { id: 'revisor', nome: 'Revisor de anúncio', render: rRevisor }],
  };
  function rTrafego(el) {
    const s = S(); const t = C.trafego(); const meta = s.metaCpr || 30;
    const dias = [...new Set(s.ads.map((a) => a.data))];
    const linhas = s.campanhas.map((c) => ({ ...c, ...C.trafego(c.id) }));
    el.innerHTML = `${kpis([{ rotulo: 'Investido em março', valor: brl0(t.gasto), sub: 'até 18/03' }, { rotulo: 'Conversas iniciadas', valor: num(t.conversas), sub: brl(t.gasto / t.conversas) + ' por conversa' }, { rotulo: 'Reservas vindas do anúncio', valor: num(t.reservas) }, { rotulo: 'Custo por reserva', valor: brl(t.cpr), tom: t.cpr <= meta ? 'bom' : 'alerta', sub: `meta ${brl(meta)}` }, { rotulo: 'Alcance', valor: num(t.alcance), sub: 'pessoas (somado)' }])}
      <div class="grid topo-m"><div class="card"><h3>Investido × conversas por dia</h3>${barras(dias.map((d) => { const a = s.ads.filter((x) => x.data === d); return { r: d.slice(8), v: [a.reduce((q, x) => q + x.gasto, 0), a.reduce((q, x) => q + x.conversas, 0)] }; }), { alt: 150, cada: 3, fmt: (v) => num(v, 0), series: [{ n: 'investido (R$)', c: '#3b3631' }, { n: 'conversas iniciadas', c: 'var(--ac)' }] })}</div>
      <div class="card"><h3>Custo por reserva por campanha</h3>${barras(linhas.filter((l) => l.cpr).map((l) => ({ r: l.nome.split(' · ')[0], v: [l.cpr] })), { alt: 150, cada: 1, fmt: brl, meta })}</div></div>
      <div class="card mt"><h3>Campanhas no mês</h3>${tabela('tcamp', [{ t: 'Campanha', k: 'nome' }, { t: 'Status', k: 'status', fmt: (c) => chip(c.status, c.status === 'ativa' ? 'verde' : 'cinza') }, { t: 'Investido', k: 'gasto', num: 1, fmt: (c) => brl(c.gasto) }, { t: 'Conversas', k: 'conversas', num: 1 }, { t: 'Reservas', k: 'reservas', num: 1 }, { t: 'Custo/reserva', k: 'cpr', num: 1, fmt: (c) => c.cpr ? `<span class="${c.cpr > meta ? 'vermelho' : 'verde'}">${brl(c.cpr)}</span>` : '—' }], linhas)}
      <div class="linha-acoes mt"><button class="btn" id="cp">Copiar visão de tráfego p/ Claude</button></div></div>`;
    el.querySelector('#cp').onclick = () => copiar(`TRÁFEGO BRASA BURGER · março/2027 (até 18/03) · DADOS FICTÍCIOS DA DEMO\nMeta: custo por reserva ${brl(meta)}\n` + linhas.map((l) => `- ${l.nome} [${l.status}, ${brl(l.orc)}/dia]: investido ${brl(l.gasto)}, ${l.conversas} conversas, ${l.reservas} reservas, custo/reserva ${l.cpr ? brl(l.cpr) : '—'}`).join('\n') + `\nTotal: ${brl(t.gasto)}, ${t.reservas} reservas, ${brl(t.cpr)} por reserva.`);
  }
  function rCampanhas(el) {
    const s = S(); const linhas = s.campanhas.map((c) => ({ ...c, ...C.trafego(c.id) }));
    el.innerHTML = `<div class="aviso">Mudar orçamento ou ligar campanha mexe com dinheiro: sempre pede o seu sim. A trava do mês está no Piloto.</div>
      <div class="fila topo-m">${linhas.map((c) => `<div class="card"><div class="aval-topo"><b>${esc(c.nome)}</b> ${chip(c.status, c.status === 'ativa' ? 'verde' : 'cinza')} <span class="dica">objetivo: ${esc(c.objetivo)}</span></div>
        <p class="dica">${brl(c.orc)}/dia · investido ${brl(c.gasto)} · ${c.reservas} reservas · custo/reserva ${c.cpr ? brl(c.cpr) : '—'}</p>
        <div class="linha-acoes fim"><button class="btn" data-orc="${c.id}">Mudar orçamento</button><button class="btn" data-st="${c.id}">${c.status === 'ativa' ? 'Pausar' : 'Ativar'}</button></div></div>`).join('')}</div>`;
    el.querySelectorAll('[data-orc]').forEach((b) => (b.onclick = () => { const c = S().campanhas.find((x) => x.id === b.dataset.orc); modal(`Orçamento · ${c.nome}`, `<label class="campo"><span>Orçamento diário (R$)</span><input type="number" step="1" min="1" id="v" value="${c.orc}"></label><p class="dica" id="pr"></p><div class="linha-acoes fim mt"><button class="btn primario" id="ok">Aplicar</button></div>`, (m, fechar) => {
      const v = m.querySelector('#v'); const pr = () => { m.querySelector('#pr').textContent = `Até o fim do mês (13 dias): ${brl(+v.value * 13)}.`; }; v.oninput = pr; pr();
      m.querySelector('#ok').onclick = () => { const n = +v.value; fechar(); conf('Mudar orçamento', `${esc(c.nome)}: ${brl(c.orc)} → <b>${brl(n)}</b> por dia.`, 'Aplicar', () => mudar((s) => { s.campanhas.find((x) => x.id === c.id).orc = n; s.aprovacoes++; }, 'Orçamento alterado no Meta Ads (simulado)')); };
    }, 460); }));
    el.querySelectorAll('[data-st]').forEach((b) => (b.onclick = () => { const c = S().campanhas.find((x) => x.id === b.dataset.st); const novo = c.status === 'ativa' ? 'pausada' : 'ativa'; conf(`${novo === 'ativa' ? 'Ativar' : 'Pausar'} campanha`, esc(c.nome), novo === 'ativa' ? 'Ativar' : 'Pausar', () => mudar((s) => { s.campanhas.find((x) => x.id === c.id).status = novo; }, `Campanha ${novo} (simulado)`)); }));
  }
  function rPiloto(el) {
    const s = S(); const t = C.trafego();
    const limite = s.limiteMes || 1100; const projecao = t.gasto / 18 * 31;
    el.innerHTML = `<div class="grid"><div class="card"><h3>Sugestões do Piloto</h3><div class="fila">${s.sugestoesTrafego.map((x) => `<div class="item"><div><b>${esc(s.campanhas.find((c) => c.id === x.camp).nome)}</b><p>${esc(B.textoSugestao(x))}</p></div><div class="botoes">${x.status === 'pendente' ? `<button class="btn peq primario" data-ap="${x.id}">Aprovar</button><button class="btn peq" data-rj="${x.id}">Recusar</button>` : chip(x.status, x.status === 'aprovada' ? 'verde' : 'cinza')}</div></div>`).join('')}</div>
      <p class="dica mt">O Piloto roda terça e quinta às 10h. Ele sugere; quem aprova é você. Tudo fica no registro.</p></div>
      <div class="card"><h3>Trava de gasto do mês</h3><label class="campo"><span>Limite de março (R$)</span><input type="number" id="lim" step="50" value="${limite}"></label>
      <div class="barra-oc mt"><i style="width:${Math.min(100, t.gasto / limite * 100)}%"></i></div><p class="dica">Gasto até agora ${brl0(t.gasto)} · projeção do mês <b>${brl0(projecao)}</b> · ${projecao > limite ? '<span class="vermelho">vai passar do limite: o Piloto pausa as campanhas ao bater a trava</span>' : 'dentro do limite'}</p>
      <label class="campo mt"><span>Meta de custo por reserva (R$)</span><input type="number" id="meta" step="0.5" value="${s.metaCpr || 30}"></label>
      <div class="linha-acoes fim mt"><button class="btn primario" id="sal">Salvar trava e meta</button></div></div></div>`;
    el.querySelectorAll('[data-ap]').forEach((b) => (b.onclick = () => { const x = S().sugestoesTrafego.find((y) => y.id === b.dataset.ap); conf('Aprovar sugestão do Piloto', esc(B.textoSugestao(x)), 'Aprovar', () => mudar((s) => { const y = s.sugestoesTrafego.find((z) => z.id === x.id); y.status = 'aprovada'; if (y.delta) s.campanhas.find((c) => c.id === y.camp).orc += y.delta; s.aprovacoes++; }, 'Sugestão aplicada no Meta Ads (simulado)')); }));
    el.querySelectorAll('[data-rj]').forEach((b) => (b.onclick = () => mudar((s) => { s.sugestoesTrafego.find((z) => z.id === b.dataset.rj).status = 'recusada'; }, 'Sugestão recusada; o Piloto aprende com isso')));
    el.querySelector('#sal').onclick = () => { const l = +el.querySelector('#lim').value, m2 = +el.querySelector('#meta').value; conf('Salvar trava de gasto', `Limite de março: <b>${brl0(l)}</b> · meta por reserva: <b>${brl(m2)}</b>.`, 'Salvar', () => mudar((s) => { s.limiteMes = l; s.metaCpr = m2; }, 'Trava e meta salvas')); };
  }
  function rRevisor(el) {
    el.innerHTML = `<div class="grid"><div class="card"><h3>Texto do anúncio</h3><textarea rows="5" id="tx">Sexta tem rock na Brasa! Os Fervura às 21h e balde com 5 long necks por R$ 45. Reserve já pelo WhatsApp.</textarea>
      <div class="campos mt"><label class="campo"><span>Público</span><select id="pub"><option>18–45, 5 km</option><option>16–45, 5 km</option></select></label><label class="campo"><span>Formato</span><select><option>Stories 9:16</option><option>Feed 4:5</option></select></label></div>
      <div class="linha-acoes fim mt"><button class="btn primario" id="rev">Revisar</button></div></div>
      <div class="card" id="out"><h3>Parecer do revisor</h3>${vazio('O revisor lê com olho de quem não fez a peça.')}</div></div>`;
    el.querySelector('#rev').onclick = () => {
      const t = el.querySelector('#tx').value, pub = el.querySelector('#pub').value; const a = avisos(t);
      const checks = [
        [t.length <= 125, `Tamanho: ${t.length} caracteres ${t.length <= 125 ? '(cabe sem cortar)' : '(passa de 125, corta no "ver mais")'}`],
        [/reserv|whats|pe[cç]a|chama/i.test(t), 'Tem chamada para ação'],
        [/\d{1,2}h/.test(t), 'Diz o horário'],
        [!(a.some((x) => x.titulo.startsWith('Bebida')) && pub.startsWith('16')), a.some((x) => x.titulo.startsWith('Bebida')) ? 'Bebida: o público precisa ser 18+' : 'Público ok'],
        [!/gourmet|artesanal/i.test(t), 'Sem palavras vetadas pelo dono ("gourmet", "artesanal")'],
      ];
      const ok = checks.every((c) => c[0]);
      el.querySelector('#out').innerHTML = `<h3>Parecer do revisor ${chip(ok ? 'pode seguir' : 'ajustar antes', ok ? 'verde' : 'queijo')}</h3><ul class="checks">${checks.map(([b, x]) => `<li class="${b ? 'ok' : 'nok'}">${b ? '✓' : '✕'} ${esc(x)}</li>`).join('')}</ul>${a.length ? `<div class="aviso mt"><b>Avisos (o dono decide):</b><ul>${a.map((x) => `<li><b>${esc(x.titulo)}</b>: ${esc(x.sug)}</li>`).join('')}</ul></div>` : ''}`;
    };
  }

  // ================= FINANCEIRO
  const financeiro = {
    id: 'financeiro', nome: 'Financeiro', icone: 'financeiro', desc: 'Quanto foi gasto em marketing e quanto voltou. Contas a pagar. O Claude não paga nada.',
    abas: [{ id: 'retorno', nome: 'Verba × retorno', render: rRetorno }, { id: 'contas', nome: 'Contas', render: rContas }, { id: 'vendas', nome: 'Vendas', render: rVendas }],
  };
  function rRetorno(el) {
    const s = S(); const g = s.verbaRetorno.reduce((a, x) => a + x.gasto, 0), r = s.verbaRetorno.reduce((a, x) => a + (x.retorno || 0), 0);
    el.innerHTML = `${kpis([{ rotulo: 'Investido em ações', valor: brl0(g), sub: 'desde 15/12' }, { rotulo: 'Retorno medido', valor: brl0(r), tom: 'bom', sub: 'vendas atribuídas' }, { rotulo: 'Cada R$ 1 voltou', valor: brl(r / g), tom: 'bom' }, { rotulo: 'Ações medidas', valor: s.verbaRetorno.length }])}
      <div class="card topo-m"><h3>Ação por ação</h3>${tabela('tvr', [{ t: 'Início', k: 'data', fmt: (x) => dataBR(x.data) }, { t: 'Ação', k: 'acao' }, { t: 'Canal', k: 'canal' }, { t: 'Gasto', k: 'gasto', num: 1, fmt: (x) => brl0(x.gasto) }, { t: 'Retorno', k: 'retorno', num: 1, fmt: (x) => x.retorno == null ? '—' : brl0(x.retorno) }, { t: 'R$ por R$ 1', k: 'roi', num: 1, fmt: (x) => x.retorno == null || !x.gasto ? (x.gasto ? '—' : 'sem custo') : num(x.retorno / x.gasto, 1) + 'x' }, { t: 'Como medimos', k: 'como' }], s.verbaRetorno.map((x) => ({ ...x, roi: x.gasto && x.retorno != null ? x.retorno / x.gasto : 0 })))}
      <div class="linha-acoes mt"><button class="btn" id="nova">+ Registrar ação</button><span class="dica">Retorno só entra quando dá para medir (cupom, "como nos conheceu?", ingresso). Sem chute.</span></div></div>`;
    el.querySelector('#nova').onclick = () => modal('Registrar ação', `<div class="campos"><label class="campo largo"><span>Ação</span><input id="a" value="Flyer da Sexta-feira Santa"></label><label class="campo"><span>Canal</span><input id="c" value="impresso"></label><label class="campo"><span>Gasto (R$)</span><input id="g" type="number" value="129"></label><label class="campo"><span>Como medir</span><input id="m" value="cupom SANTA no flyer"></label></div><div class="linha-acoes fim mt"><button class="btn primario" id="ok">Salvar</button></div>`, (m, fechar) => {
      m.querySelector('#ok').onclick = () => { const x = { id: 'vr' + Date.now(), data: '2027-03-19', acao: m.querySelector('#a').value, canal: m.querySelector('#c').value, gasto: +m.querySelector('#g').value, retorno: null, como: m.querySelector('#m').value }; fechar(); mudar((s) => s.verbaRetorno.push(x), 'Ação registrada; o retorno entra quando o cupom aparecer'); };
    }, 520);
  }
  function rContas(el) {
    const s = S(); const ap = s.contas.filter((c) => c.status === 'a pagar');
    el.innerHTML = `${kpis([{ rotulo: 'A pagar', valor: brl0(ap.reduce((a, c) => a + c.valor, 0)), tom: 'destaque', sub: `${ap.length} contas` }, { rotulo: 'Pago em março', valor: brl0(s.contas.filter((c) => c.status === 'pago').reduce((a, c) => a + c.valor, 0)) }])}
      <div class="aviso topo-m">A Central organiza e lembra. Quem paga é você, no banco. Depois, marque como pago aqui.</div>
      <div class="card mt">${tabela('tcontas', [{ t: 'Vencimento', k: 'venc', fmt: (c) => dataBR(c.venc) }, { t: 'Descrição', k: 'desc' }, { t: 'Valor', k: 'valor', num: 1, fmt: (c) => brl(c.valor) }, { t: 'Status', k: 'status', fmt: (c) => c.status === 'pago' ? chip('pago', 'verde') : `<button class="btn peq" data-pg="${c.id}">Já paguei</button>` }], [...s.contas].sort((a, b) => a.venc.localeCompare(b.venc)))}</div>`;
    el.querySelectorAll('[data-pg]').forEach((b) => (b.onclick = () => mudar((s) => { s.contas.find((c) => c.id === b.dataset.pg).status = 'pago'; }, 'Marcado como pago')));
  }
  function rVendas(el) {
    const s = S(); const sem = {};
    s.vendas.forEach((v) => { const d = new Date(v.data + 'T12:00'); const seg = B.util.iso(B.util.addDias(d, -((d.getDay() + 6) % 7))); (sem[seg] = sem[seg] || { v: 0, p: 0, n: 0 }); sem[seg].v += v.valor; sem[seg].p += v.pedidos; sem[seg].n++; });
    const ks = Object.keys(sem).filter((k) => sem[k].n === 7);
    const mes = (m) => s.vendas.filter((v) => v.data.startsWith(m)).reduce((a, v) => a + v.valor, 0);
    el.innerHTML = `${kpis([{ rotulo: 'Dezembro (15 a 31)', valor: brl0(mes('2026-12')) }, { rotulo: 'Janeiro', valor: brl0(mes('2027-01')) }, { rotulo: 'Fevereiro', valor: brl0(mes('2027-02')) }, { rotulo: 'Março (até 18)', valor: brl0(mes('2027-03')), tom: 'bom', sub: 'ritmo de ' + brl0(mes('2027-03') / 18 * 31) + ' no mês' }])}
      <div class="card topo-m"><h3>Salão por semana (fechadas)</h3>${barras(ks.map((k) => ({ r: dataBR(k), v: [sem[k].v] })), { alt: 170, fmt: brl0, cada: 2 })}<p class="dica">Fonte: planilha do caixa (Planilhas Google). Delivery fica em Delivery. Réveillon com ingresso em 31/12.</p></div>`;
  }

  // ================= RELATÓRIOS
  const relatorios = {
    id: 'relatorios', nome: 'Relatórios', icone: 'relatorios', desc: 'A semana em uma tela, antes × agora e a visão para colar no Claude.',
    abas: [{ id: 'semana', nome: 'Semana', render: rSemana }, { id: 'antes', nome: 'Antes × agora', render: rAntes }],
  };
  B.visaoTexto = () => {
    const s = S(), t = C.trafego(), p = C.pendentes();
    return [`VISÃO BRASA BURGER · ${dataBR('2027-03-19')}/2027 18:40 · DADOS FICTÍCIOS DA DEMO`,
      `Google 4,5 (${s.totalGoogle} avaliações, meta 4,6) · iFood ${num(s.deliverySem.at(-1).nota, 1)} · ${s.deliverySem.at(-1).pedidos} pedidos na semana`,
      `Salão seg–qui: ${brl0(C.semanaAtual().reduce((a, v) => a + v.valor, 0))} · terça média ${brl0(C.tercaMedia())} (era R$ 1.850)`,
      `Reservas em março: ${C.reservasMes()} · hoje: ${s.reservas.filter((r) => r.data === '2027-03-19').reduce((a, r) => a + r.pessoas, 0)} pessoas (show Os Fervura 21h)`,
      `Tráfego março: ${brl(t.gasto)} investidos, ${t.reservas} reservas, ${brl(t.cpr)} por reserva (meta ${brl(s.metaCpr || 30)})`,
      `Verba × retorno desde 15/12: ${brl0(s.verbaRetorno.reduce((a, x) => a + x.gasto, 0))} → ${brl0(s.verbaRetorno.reduce((a, x) => a + (x.retorno || 0), 0))}`,
      `Pendente: ${p.avaliacoes.length} avaliações, ${p.directs.length} mensagens, ${p.pecas.length} peças, ${p.trafego.length} sugestões do Piloto, ${p.reservas.length} reservas a confirmar`,
      `Pergunta: o que devo priorizar nos próximos 7 dias?`].join('\n');
  };
  function rSemana(el) {
    const s = S(); const sem = C.semanaAtual(); const t = C.trafego();
    el.innerHTML = `<div class="grid"><div class="card largo2"><h3>Semana de 15 a 21/03 (parcial, até sexta 18:40)</h3>
      <ul class="rel"><li><b>Salão:</b> ${brl0(sem.reduce((a, v) => a + v.valor, 0))} de segunda a quinta. Terça fechou em ${brl0(sem.find((v) => v.wd === 1).valor)}, melhor terça desde a abertura.</li>
      <li><b>Avaliações:</b> 7 novas (média 3,7 por causa de 2 negativas). Uma é justa (fila de sábado) e virou ação: senha na fila a partir de amanhã.</li>
      <li><b>Conteúdo:</b> ${s.pecas.filter((p) => p.data >= '2027-03-15' && p.data <= '2027-03-19' && p.status === 'publicado').length} peças publicadas; o reels "Smash em 3 minutos" chegou a 11.650 pessoas.</li>
      <li><b>Tráfego:</b> custo por reserva do mês em ${brl(t.cpr)} (meta R$ 30). O anúncio do show é o melhor; o do combo está acima da meta.</li>
      <li><b>Delivery:</b> ${s.deliverySem.at(-1).pedidos} pedidos na semana passada, cancelamentos caíram para ${s.deliverySem.at(-1).cancel}.</li>
      <li><b>Seu tempo:</b> ${s.aprovacoes} aprovações desde 15/12; nesta semana, cerca de 3 h no total.</li></ul>
      <h3 class="mt">Próximos passos sugeridos</h3><ol class="passos"><li>Aprovar o post da Sexta-feira Santa (escolher a arte).</li><li>Testar o público novo do combo universitário (Piloto).</li><li>Votar o plano de abril amanhã.</li></ol>
      <div class="linha-acoes mt"><button class="btn primario" id="cp">Copiar visão p/ Claude</button><button class="btn" id="env">Mandar resumo no WhatsApp do sócio</button></div></div></div>`;
    el.querySelector('#cp').onclick = () => copiar(B.visaoTexto());
    el.querySelector('#env').onclick = () => conf('Mandar resumo', 'Resumo da semana para o WhatsApp do sócio (Rafa).', 'Enviar', () => mudar(() => {}, 'Resumo enviado ao sócio (simulado)'));
  }
  function rAntes(el) {
    const s = S(), b = s.linhaBase, t = C.trafego();
    const linhas = [
      ['Nota no Google', num(b.nota, 1) + ` (${b.aval})`, `4,5 (${s.totalGoogle})`, true], ['Terça (salão)', brl0(b.terca), brl0(C.tercaMedia()), true],
      ['Pedidos iFood por mês', b.ifoodMes, 760, true], ['Reservas por mês', b.reservasMes, C.reservasMes(), true],
      ['Seguidores no Instagram', num(b.seguidores), '5.200', true], ['Tempo para responder avaliação', '6 dias', '3 h', true],
      ['Horas do dono com marketing (semana)', b.horas + ' h', '3 h', true], ['Custo por reserva (anúncio)', 'sem medir', brl(t.cpr), true],
    ];
    el.innerHTML = `<div class="card"><h3>15/12/2026 × 19/03/2027</h3><div class="tw"><table class="stack"><thead><tr><th>Indicador</th><th class="num">Antes</th><th class="num">Agora</th></tr></thead><tbody>${linhas.map(([n, a, g]) => `<tr><td data-v="${esc(n)}">${esc(n)}</td><td class="num" data-v="">${esc(String(a))}</td><td class="num verde" data-v=""><b>${esc(String(g))}</b></td></tr>`).join('')}</tbody></table></div>
      <p class="dica mt">Tudo fictício: é uma casa inventada para a demo. Num cliente real, a linha de base é tirada no onboarding e nada é prometido.</p></div>`;
  }

  // ================= SÁBIO
  const sabio = {
    id: 'sabio', nome: 'Sábio', icone: 'sabio', desc: 'Concorrentes, tendências e perguntas sobre o seu negócio, respondidas com os seus números.',
    abas: [{ id: 'perguntar', nome: 'Perguntar', render: rPerguntar }, { id: 'concorrentes', nome: 'Concorrentes', render: rConc }, { id: 'tendencias', nome: 'Tendências', render: rTend }],
  };
  const PERG = [
    ['Qual o dia mais fraco e o que fazer?', /fraco|pior dia|dia ruim/i, () => { const s = S(); const u = s.vendas.slice(-28); const m = DIAS.map((d, i) => u.filter((x) => x.wd === i).reduce((a, x) => a + x.valor, 0) / 4); const i = m.indexOf(Math.min(...m)); return `O mais fraco nas últimas 4 semanas é <b>${DIAS[i]}</b>, com média de ${brl0(m[i])}. A terça saiu dessa posição com o combo universitário. Sugestão: repetir a fórmula (oferta simples + público certo + story toda semana). Já deixei uma promo montada em <a href="#cardapio-fraco">Cardápio › Dia fraco</a>.`; }],
    ['O que mais dá lucro no cardápio?', /lucro|margem|mais vende/i, () => { const l = S().itens.map((i) => ({ ...i, l: (i.preco - i.custo) * i.vendidos })).sort((a, b) => b.l - a.l); return `Em 30 dias: ${l.slice(0, 3).map((x) => `<b>${esc(x.nome)}</b> (${brl0(x.l)})`).join(', ')}. O chope é o campeão de margem por unidade. Vale foto nova e destaque no topo do iFood para o Brasa Bacon.`; }],
    ['O Smash da Esquina baixou o preço. E agora?', /concorr|esquina|pre[cç]o baixo|baixou/i, () => `Eles lançaram smash a R$ 24,90 em 13/03. Seu smash duplo custa R$ 34 e tem margem de ${pct((34 - 12.5) / 34)}. Não sugiro baixar: suas vendas de smash não caíram nesta semana. Melhor reforçar o que eles não têm (show às sextas, nota 4,5 vs 4,4) e acompanhar por 2 semanas.`],
    ['Quanto o anúncio trouxe este mês?', /an[uú]ncio|tr[aá]fego|meta ads/i, () => { const t = C.trafego(); return `Em março: ${brl(t.gasto)} investidos, ${t.conversas} conversas e <b>${t.reservas} reservas</b>, ou ${brl(t.cpr)} por reserva. Com ticket médio de mesa perto de R$ 160, cada real em anúncio trouxe cerca de ${num(t.reservas * 160 / t.gasto, 1)} em mesa (estimativa).`; }],
  ];
  function rPerguntar(el) {
    const h = el._hist || (el._hist = []);
    el.innerHTML = `<div class="card"><h3>Pergunte ao Sábio</h3><div class="chips">${PERG.map((p, i) => `<button class="pilula" data-p="${i}">${esc(p[0])}</button>`).join('')}</div>
      <div class="linha-acoes mt"><input id="q" class="cresce" placeholder="Pergunte sobre a casa (ex.: vale abrir na segunda?)"><button class="btn primario" id="ir">Perguntar</button></div>
      <div class="chat mt" id="conv">${h.map((x) => `<div class="msg lead">${esc(x.q)}</div><div class="msg eu">${x.r}</div>`).join('') || '<p class="dica">As respostas usam os números desta demo.</p>'}</div></div>`;
    const resp = (q, i) => { const p = i != null ? PERG[i] : PERG.find((x) => x[1].test(q)); h.push({ q, r: p ? p[2]() : 'Boa pergunta. Vou cruzar com vendas, avaliações e concorrentes e te trago a resposta na fila de amanhã (na demo, esta pergunta não tem resposta pronta).' }); rPerguntar(el); };
    el.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => resp(PERG[+b.dataset.p][0], +b.dataset.p)));
    const ir = () => { const q = el.querySelector('#q').value.trim(); if (q) resp(q); };
    el.querySelector('#ir').onclick = ir; el.querySelector('#q').onkeydown = (e) => e.key === 'Enter' && ir();
  }
  function rConc(el) {
    const s = S();
    el.innerHTML = `<div class="card">${tabela('tconc', [{ t: 'Casa', k: 'nome' }, { t: 'Distância', k: 'dist' }, { t: 'Smash', k: 'smash', num: 1, fmt: (c) => brl(c.smash) }, { t: 'Nota', k: 'nota', num: 1, fmt: (c) => num(c.nota, 1) }, { t: 'Avaliações', k: 'aval', num: 1 }, { t: 'Movimento recente', k: 'movimento' }], [{ nome: 'Brasa Burger (você)', dist: '—', smash: 34, nota: 4.5, aval: s.totalGoogle, movimento: 'Show às sextas; combo de terça' }, ...s.concorrentes])}
      <p class="dica mt">Rotina semanal: a Central olha perfis e Google dos concorrentes (só dados públicos) e avisa quando algo muda.</p></div>`;
  }
  function rTend(el) {
    const s = S();
    el.innerHTML = `<div class="fila">${s.tendencias.map((t) => `<div class="card"><div class="aval-topo"><b>${esc(t.t)}</b> ${chip(t.fase, t.fase === 'subindo' ? 'verde' : 'queijo')}</div><p class="dica">Onde: ${esc(t.onde)} · Como usar: ${esc(t.usar)}</p></div>`).join('')}</div>`;
  }

  // ================= EQUIPE (Professor)
  const equipe = {
    id: 'equipe', nome: 'Equipe', icone: 'equipe', desc: 'O Professor treina a equipe pelo WhatsApp em aulas de 3 minutos.',
    abas: [{ id: 'trilha', nome: 'Trilha da equipe', render: rEquipe }, { id: 'dono', nome: 'Aulas do dono', render: rDono }],
  };
  const AULAS = ['Pedir avaliação sem oferecer nada', 'Foto de prato no celular', 'Responder direct em 5 minutos', 'Reserva e aniversário', 'Avisos de regras (termo de ciência)'];
  function rEquipe(el) {
    const s = S();
    el.innerHTML = `<div class="card"><h3>Trilha: ${AULAS.length} aulas</h3><ol class="passos">${AULAS.map((a) => `<li>${esc(a)}</li>`).join('')}</ol></div>
      <div class="card mt">${tabela('teq', [{ t: 'Nome', k: 'nome' }, { t: 'Função', k: 'funcao' }, { t: 'Progresso', k: 'trilha', fmt: (e) => `<div class="barra-oc peq"><i style="width:${e.trilha / e.de * 100}%"></i></div><small>${e.trilha}/${e.de}</small>` }, { t: 'Próxima aula', k: 'trilha', fmt: (e) => e.trilha >= e.de ? chip('concluída', 'verde') : esc(AULAS[e.trilha]) }, { t: '', k: '', fmt: (e) => e.trilha < e.de ? `<button class="btn peq" data-env="${esc(e.nome)}">Mandar aula</button>` : '' }], s.equipe)}</div>`;
    el.querySelectorAll('[data-env]').forEach((b) => (b.onclick = () => { const e = S().equipe.find((x) => x.nome === b.dataset.env); conf('Mandar aula no WhatsApp', `Aula ${e.trilha + 1} para <b>${esc(e.nome)}</b>: "${esc(AULAS[e.trilha])}" (3 min, com 2 perguntas no fim).`, 'Mandar', () => mudar((s) => { s.equipe.find((x) => x.nome === e.nome).trilha++; }, `Aula enviada para ${e.nome}; conta como feita quando ele responder (simulado)`)); }));
  }
  function rDono(el) {
    const s = S(); const feitas = s.aulasDono || (s.aulasDono = ['Como aprovar pela fila', 'Ler o relatório da semana']);
    const todas = ['Como aprovar pela fila', 'Ler o relatório da semana', 'Avisos de regras: quem decide', 'Verba × retorno sem planilha', 'Pedir coisas por áudio'];
    el.innerHTML = `<div class="card"><h3>Para você (Professor)</h3><div class="fila">${todas.map((a) => `<div class="item"><div><b>${esc(a)}</b><p>${feitas.includes(a) ? 'feita' : '4 min'}</p></div><div class="botoes">${feitas.includes(a) ? chip('feita', 'verde') : `<button class="btn peq primario" data-a="${esc(a)}">Fazer agora</button>`}</div></div>`).join('')}</div></div>`;
    el.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => {
      const a = b.dataset.a; const termo = a.startsWith('Avisos');
      modal(a, `<p>${termo ? 'A Central avisa quando uma peça toca em regra (lista de clientes, sorteio, bebida, parceria, preço, avaliação em troca). <b>O Claude orienta; a decisão e a responsabilidade são suas.</b> Cada escolha fica registrada em Central › Registro.' : 'Aula curta com exemplo da sua própria casa. No real, chega em áudio ou texto pelo WhatsApp.'}</p>${termo ? '<label class="campo check mt"><input type="checkbox" id="ok"><span>Entendi e concordo</span></label>' : ''}<div class="linha-acoes fim mt"><button class="btn primario" id="fim">Concluir</button></div>`, (m, fechar) => {
        m.querySelector('#fim').onclick = () => { if (termo && !m.querySelector('#ok').checked) return toast('Marque "Entendi e concordo"', 'erro'); fechar(); mudar((s) => { s.aulasDono.push(a); if (termo) s.avisosLog.unshift({ data: '2027-03-19', aviso: 'Termo de ciência', peca: 'aula do Professor', escolha: 'entendi e concordo' }); }, 'Aula concluída'); };
      }, 520);
    }));
  }

  // ================= CENTRAL (configuração)
  const central = {
    id: 'central', nome: 'Central', icone: 'config', desc: 'Conexões, rotinas, as 20 frentes, o registro de decisões e o que a Central já aprendeu.',
    abas: [{ id: 'frentes', nome: 'Frentes', render: rFrentes }, { id: 'conexoes', nome: 'Conexões', render: rConexoes, badge: () => C.pendentes().conexoes.length }, { id: 'rotinas', nome: 'Rotinas', render: rRotinas }, { id: 'registro', nome: 'Registro', render: rRegistro }, { id: 'aprendizados', nome: 'Aprendizados', render: rAprend }, { id: 'tom', nome: 'Tom', render: rTom }, { id: 'demo', nome: 'Sobre a demo', render: rSobre }],
  };
  const FRENTES = [['planejamento', 'Planejamento', 'inteligência', 'Plano de abril pronto'], ['concorrentes', 'Concorrentes', 'inteligência', '4 casas acompanhadas'], ['tendencias', 'Tendências', 'inteligência', '3 tendências da semana'], ['redacao', 'Redação', 'criação', 'Legendas da Sexta-feira Santa', 1], ['criacao', 'Criação (feed e stories)', 'criação', '3 artes no Muse'], ['video', 'Videomaker', 'criação', 'Reels de 18/03'], ['midias-fisicas', 'Mídias físicas', 'criação', 'Cardápio de mesa na gráfica'], ['trafego', 'Gestão de tráfego', 'mídia', '3 sugestões do Piloto'], ['relatorios', 'Relatórios e performance', 'mídia', 'Relatório da semana'], ['google', 'Google e presença local', 'local', 'Post do show no Google'], ['avaliacoes', 'Avaliações e reputação', 'local', 'Respondendo as novas', 1], ['delivery', 'Delivery', 'local', '1 ação proposta'], ['eventos', 'Eventos e agenda', 'local', 'Pacote do show de hoje'], ['parcerias', 'Parcerias e influenciadores locais', 'local', '@mari.foods em conversa'], ['atendimento-social', 'Chat das redes sociais', 'atendimento', 'Directs da tarde', 1], ['whatsapp-sac', 'WhatsApp, FAQ e SAC', 'atendimento', '6 respostas prontas'], ['audios', 'Ouvir áudios', 'atendimento', 'Áudio do sócio'], ['crm-funil', 'CRM, reservas e fidelidade', 'comercial', 'Aniversários da semana'], ['financeiro', 'Financeiro do marketing', 'comercial', 'Verba × retorno'], ['cardapio', 'Cardápio e ofertas', 'comercial', 'Promo do dia fraco']];
  B.frenteDe = (t) => /post|story|legenda|arte|reels|v[ií]deo/i.test(t) ? (/reels|v[ií]deo/i.test(t) ? 'video' : 'redacao') : /an[uú]ncio|tr[aá]fego|campanha/i.test(t) ? 'trafego' : /avalia/i.test(t) ? 'avaliacoes' : /reserva|cliente|anivers/i.test(t) ? 'crm-funil' : /show|evento/i.test(t) ? 'eventos' : /card[aá]pio|pre[cç]o|promo|combo/i.test(t) ? 'cardapio' : /gr[aá]fica|flyer|impress|adesivo/i.test(t) ? 'midias-fisicas' : /conta|pagar|verba/i.test(t) ? 'financeiro' : 'planejamento';
  function rFrentes(el) {
    const s = S(); const tar = s.tarefas || [];
    const nucleos = [...new Set(FRENTES.map((f) => f[2]))];
    el.innerHTML = `${kpis([{ rotulo: 'Frentes ativas', valor: 20 }, { rotulo: 'Rodando em paralelo agora', valor: FRENTES.filter((f) => f[4]).length, tom: 'bom', sub: 'cada uma com dono e arquivos próprios' }, { rotulo: 'Tarefas no quadro', valor: tar.filter((t) => t.status !== 'feito').length, ir: '#hoje-tarefas' }, { rotulo: 'Aprovações suas desde 15/12', valor: s.aprovacoes }])}
      ${nucleos.map((n) => `<div class="card mt"><h3>${esc(n)}</h3><div class="frentes">${FRENTES.filter((f) => f[2] === n).map((f) => `<button class="frente" data-fr="${f[0]}"><b>${esc(f[1])}</b><small>${f[4] ? chip('rodando', 'verde') : chip('em dia', 'cinza')} ${esc(f[3])}</small>${tar.filter((t) => t.frente === f[0] && t.status !== 'feito').length ? `<em>${tar.filter((t) => t.frente === f[0] && t.status !== 'feito').length} na fila</em>` : ''}</button>`).join('')}</div></div>`).join('')}
      <p class="dica mt">A Central (orquestrador) divide o pedido entre as frentes, roda em paralelo quando os arquivos não se cruzam (donos.txt) e junta tudo na sua fila.</p>`;
    ligarIr(el);
    const ROTA = { planejamento: 'conteudo-plano', concorrentes: 'sabio-concorrentes', tendencias: 'sabio-tendencias', redacao: 'conteudo-aprovar', criacao: 'conteudo-criar', video: 'conteudo-video', 'midias-fisicas': 'cardapio-impressos', trafego: 'trafego', relatorios: 'relatorios', google: 'avaliacoes-nota', avaliacoes: 'avaliacoes', delivery: 'delivery', eventos: 'eventos', parcerias: 'eventos-parcerias', 'atendimento-social': 'atendimento', 'whatsapp-sac': 'atendimento-faq', audios: 'atendimento-audios', 'crm-funil': 'clientes', financeiro: 'financeiro', cardapio: 'cardapio' };
    el.querySelectorAll('[data-fr]').forEach((b) => (b.onclick = () => (location.hash = '#' + ROTA[b.dataset.fr])));
  }
  function rConexoes(el) {
    const s = S();
    el.innerHTML = `<div class="aviso">O Claude não faz login nem guarda senha. Conectar e reconectar é com você (Configurações › Conectores ou pelo navegador).</div>
      <div class="conex topo-m">${s.conexoes.map((c) => `<div class="card cx"><div class="aval-topo"><i class="ponto ${c.status === 'conectado' ? 'on' : ''}"></i><b>${esc(c.nome)}</b></div><p class="dica">${esc(c.para)}</p><p class="dica">último teste: ${esc(c.testado)}</p><div class="linha-acoes fim">${c.status === 'conectado' ? `<button class="btn peq" data-t="${c.id}">Testar</button>` : `<button class="btn peq acento" data-r="${c.id}">Reconectar</button>`}</div></div>`).join('')}</div>`;
    el.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { b.disabled = true; b.textContent = 'testando…'; setTimeout(() => mudar((s) => { s.conexoes.find((c) => c.id === b.dataset.t).testado = '19/03 18:41'; }, 'Conexão ok'), 700); }));
    el.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { const c = S().conexoes.find((x) => x.id === b.dataset.r); modal(`Reconectar ${c.nome}`, `<ol class="passos"><li>Abra o ${esc(c.nome.split(' (')[0])} no navegador e entre com a sua conta.</li><li>Volte aqui e clique em "Já entrei".</li></ol><p class="dica">A Central nunca digita senha nem código.</p><div class="linha-acoes fim mt"><button class="btn primario" id="ok">Já entrei</button></div>`, (m, fechar) => { m.querySelector('#ok').onclick = () => { fechar(); mudar((s) => { const x = s.conexoes.find((y) => y.id === c.id); x.status = 'conectado'; x.testado = '19/03 18:42'; }, `${c.nome} conectado de novo`); }; }, 480); }));
  }
  const SAIDA_ROTINA = { 'bom-dia': () => 'resumo enviado no WhatsApp (veja em Hoje › "bom dia")', avaliacoes: () => '3 avaliações novas trazidas; 3 rascunhos prontos em Avaliações.', pauta: () => '7 peças propostas para a semana; 5 aprovadas.', 'dia-fraco': () => 'Promo de segunda montada em Cardápio › Dia fraco.', aniversarios: () => 'mensagens de aniversário da semana prontas; 2 reservas já feitas.', tendencias: () => '3 tendências; 1 virou reels.', relatorio: () => 'Relatório da semana em Relatórios.', trafego: () => '3 sugestões do Piloto aguardando você.', mes: () => 'Plano do mês montado para votar.', contas: () => '3 contas vencem esta semana.' };
  function rRotinas(el) {
    const s = S();
    el.innerHTML = `<div class="card">${tabela('trot', [{ t: 'Rotina', k: 'nome' }, { t: 'Quando', k: 'quando' }, { t: 'Última vez', k: 'ultima' }, { t: 'Ligada', k: 'ativa', fmt: (r) => `<label class="tg"><input type="checkbox" data-tg="${r.id}" ${r.ativa ? 'checked' : ''}><span></span></label>` }, { t: '', k: '', fmt: (r) => `<button class="btn peq" data-run="${r.id}">Rodar agora</button>` }], s.rotinas)}<p class="dica mt">Rotina nova só entra com o seu voto. Nenhuma rotina publica nada sozinha: o que ela produz vai para a fila.</p></div>`;
    el.querySelectorAll('[data-tg]').forEach((c) => (c.onchange = () => mudar((s) => { s.rotinas.find((r) => r.id === c.dataset.tg).ativa = c.checked; }, c.checked ? 'Rotina ligada' : 'Rotina desligada')));
    el.querySelectorAll('[data-run]').forEach((b) => (b.onclick = () => { b.disabled = true; b.textContent = 'rodando…'; setTimeout(() => mudar((s) => { const r = s.rotinas.find((x) => x.id === b.dataset.run); r.ultima = '19/03 18:41'; }, `${S().rotinas.find((x) => x.id === b.dataset.run).nome}: ${SAIDA_ROTINA[b.dataset.run]?.() || 'feito'}`), 900); }));
  }
  function rRegistro(el) {
    const s = S();
    el.innerHTML = `<div class="grid"><div class="card"><h3>Avisos de regras e escolhas</h3>${tabela('tav2', [{ t: 'Data', k: 'data', fmt: (x) => dataBR(x.data) }, { t: 'Aviso', k: 'aviso' }, { t: 'Peça', k: 'peca' }, { t: 'Escolha', k: 'escolha', fmt: (x) => chip(x.escolha, x.escolha === 'ajustar' ? 'verde' : x.escolha === 'seguir assim' ? 'queijo' : 'cinza') }], s.avisosLog)}<p class="dica mt">É o <code>votos.md</code>. Quem decidiu: o dono.</p></div>
      <div class="card"><h3>Atividade nesta demo</h3>${s.log.length ? `<ul class="agenda">${s.log.map((l) => `<li><b>${new Date(l.quando).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</b> ${esc(l.texto)}</li>`).join('')}</ul>` : vazio('O que você fizer aqui aparece nesta lista.')}</div></div>`;
  }
  function rAprend(el) {
    const s = S();
    el.innerHTML = `<div class="card"><h3>O que a Central aprendeu com você</h3><p class="dica">Toda correção sua vira regra. É o <code>aprendizados.md</code>.</p><div class="fila">${s.aprendizados.map(([d, t], i) => `<div class="item"><div><b>${esc(t)}</b><p>${dataBR(d)}</p></div><div class="botoes"><button class="icone" data-del="${i}" aria-label="Apagar">${B.ic('x', 16)}</button></div></div>`).join('')}</div>
      <div class="linha-acoes mt"><input id="n" class="cresce" placeholder="Nova regra (ex.: nunca usar emoji de fogo)"><button class="btn primario" id="add">Ensinar</button></div></div>`;
    el.querySelector('#add').onclick = () => { const v = el.querySelector('#n').value.trim(); if (v) mudar((s) => s.aprendizados.unshift(['2027-03-19', v]), 'Aprendido: vale para todas as frentes'); };
    el.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => mudar((s) => s.aprendizados.splice(+b.dataset.del, 1), 'Regra apagada')));
  }
  const TONS = {
    central: { nome: 'Com você, na Central', op: { padrão: 'Fila: 7 itens. O mais quente é a crise do @ze.reclama. Respondo com o roteiro de calma?', detalhado: 'Bom dia! Hoje há 7 itens na fila. O mais urgente é a reclamação do @ze.reclama no Instagram, de 15:02; sugiro responder no privado com o roteiro de crise. Quer ver o rascunho?', 'bem curto': '7 na fila. Crise primeiro. Respondo?' } },
    redes: { nome: 'Redes sociais e peças', op: { 'formal/comercial': 'Sexta tem rock na Brasa: Os Fervura às 21h. Reserve pelo WhatsApp.', descontraído: 'Sexta é dia de rock e smash! Os Fervura sobem às 21h; chama a galera e reserva no zap.', direto: 'Sexta, 21h: Os Fervura. Reservas no WhatsApp.' } },
    publico: { nome: 'Respostas públicas', op: { estagiário: 'Oi, Fernanda! Obrigado por contar. Você tem razão sobre a espera; vou levar para o dono e te chamo no privado, tá?', formal: 'Fernanda, agradecemos o retorno. Lamentamos a espera e já ajustamos o atendimento de sábado. Entraremos em contato.', caloroso: 'Fernanda, poxa, desculpa pela espera! A gente quer muito que você volte; te chamo no privado.' } },
  };
  function rTom(el) {
    const s = S(); const t = s.tom || (s.tom = { central: 'padrão', redes: 'formal/comercial', publico: 'estagiário' });
    el.innerHTML = `<div class="card"><h3>Tom de cada situação</h3><p class="dica">Você escolhe no onboarding e muda quando quiser ("muda o tom das redes para descontraído"). Fica no marca.md.</p>
      <div class="fila">${Object.entries(TONS).map(([k, x]) => `<div class="item"><div><b>${esc(x.nome)}</b><p class="citacao">"${esc(x.op[t[k]])}"</p></div><div class="botoes"><select data-tom="${k}" aria-label="Tom: ${esc(x.nome)}">${Object.keys(x.op).map((o) => `<option ${o === t[k] ? 'selected' : ''}>${o}</option>`).join('')}</select></div></div>`).join('')}</div>
      <p class="dica mt">Em público o padrão é o "estagiário": educado e humilde, leva para o privado e não promete reembolso, desconto nem prazo sem você.</p></div>`;
    el.querySelectorAll('[data-tom]').forEach((sel) => (sel.onchange = () => mudar((s) => { s.tom[sel.dataset.tom] = sel.value; }, `Tom de "${TONS[sel.dataset.tom].nome}" agora é ${sel.value}`)));
  }
  function rSobre(el) {
    el.innerHTML = `<div class="card"><h3>Sobre esta demo</h3><p>Simulação do painel de uma casa que já comprou, fez o onboarding e conectou tudo. <b>A Brasa Burger não existe</b>; números, pessoas e avaliações são inventados e coerentes entre si. Nada é enviado, publicado ou pago.</p>
      <p>Tudo o que você clica fica salvo neste navegador. Para voltar ao começo:</p><button class="btn primario" id="rst">Restaurar a demo</button>
      <h3 class="mt">O que é real no produto</h3><ul class="agenda"><li>As 20 frentes, rotinas, votos e o registro (arquivos na pasta da casa).</li><li>Os avisos de regras: o detector desta tela é o mesmo do plugin.</li><li>O motor de vídeo: o reels da aba Vídeo foi montado com ffmpeg, a partir de 8 fotos CC0 da internet e narração em português (demo-cliente/video-v2/montar.js).</li><li>O que muda: no produto, cada "Publicar" ou "Enviar" passa pelo conector de verdade, sempre depois do seu sim.</li></ul></div>`;
    el.querySelector('#rst').onclick = () => B.confirmarAcao('Restaurar a demo', 'Apaga o que você fez aqui e volta ao estado inicial.', 'Restaurar', B.restaurar);
  }

  // QR ilustrativo (padrão determinístico, não é um QR de verdade)
  B.qrFalso = (sem) => { let h = 0; for (const c of sem) h = (h * 31 + c.charCodeAt(0)) >>> 0; const n = 21, q = []; const fixo = (x, y) => (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (fixo(x, y)) { const lx = x > 13 ? x - 14 : x, ly = y > 13 ? y - 14 : y; if (lx === 0 || ly === 0 || lx === 6 || ly === 6 || (lx > 1 && lx < 5 && ly > 1 && ly < 5)) q.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`); continue; } h = (h * 1103515245 + 12345) >>> 0; if (h % 100 < 46) q.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`); } return `<svg viewBox="-1 -1 23 23" role="img" aria-label="QR ilustrativo"><rect x="-1" y="-1" width="23" height="23" fill="#fff"/><g fill="#161514">${q.join('')}</g></svg>`; };

  B.mods2 = { cardapio, delivery, eventos, trafego, financeiro, relatorios, sabio, equipe, central };
})();
