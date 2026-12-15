// Módulos 1: Hoje, Conteúdo, Avaliações, Atendimento, Clientes.
(() => {
  const { esc, brl, brl0, num, pct, dataBR, diaSem, hora, relativo, estrelas, avisos, kpis, vazio, chip, tabela, barras, linhaSvg, toast, modal, copiar, mudar } = B;
  const S = () => B.S;
  const hojeISO = () => B.util.iso(B.HOJE());

  // ---------- cálculos que várias telas usam
  const C = B.calc = {
    tercaMedia: () => { const t = S().vendas.filter((v) => v.wd === 1).slice(-4); return t.reduce((a, v) => a + v.valor, 0) / t.length; },
    semanaAtual: () => S().vendas.filter((v) => v.data >= '2027-03-15'),
    semanaPassada4: () => S().vendas.filter((v) => v.data >= '2027-02-15' && v.data <= '2027-02-18'),
    trafego: (campId) => {
      const a = S().ads.filter((x) => !campId || x.camp === campId);
      const g = a.reduce((s, x) => s + x.gasto, 0), cv = a.reduce((s, x) => s + x.conversas, 0), rs = a.reduce((s, x) => s + x.reservas, 0);
      return { gasto: g, conversas: cv, reservas: rs, cpr: rs ? g / rs : null, alcance: a.reduce((s, x) => s + x.alcance, 0) };
    },
    reservasMes: () => 32 + S().reservas.filter((r) => r.data.startsWith('2027-03')).length,
    pendentes: () => {
      const s = S();
      return {
        pecas: s.pecas.filter((p) => p.status === 'aprovação'),
        avaliacoes: s.novas.filter((a) => !a.resposta),
        directs: s.directs.filter((d) => !d.respondido),
        trafego: s.sugestoesTrafego.filter((x) => x.status === 'pendente'),
        audios: s.audios.filter((a) => a.status === 'novo'),
        conexoes: s.conexoes.filter((c) => c.status !== 'conectado'),
        reservas: s.reservas.filter((r) => r.status === 'a confirmar'),
        delivery: s.acoesDelivery.filter((a) => a.status === 'proposta'),
        plano: s.planoAbril?.status === 'aprovado' ? [] : [1],
      };
    },
  };

  function confirmarAcao(titulo, texto, botao, fn) {
    modal(titulo, `<p>${texto}</p><p class="dica">Na versão real, nada sai sem este sim. Aqui é simulação: nada é enviado de verdade.</p><div class="linha-acoes fim"><button class="btn" data-n>Agora não</button><button class="btn primario" data-s>${esc(botao)}</button></div>`, (el, fechar) => {
      el.querySelector('[data-n]').onclick = fechar;
      el.querySelector('[data-s]').onclick = () => { fechar(); fn(); };
    }, 480);
  }
  B.confirmarAcao = confirmarAcao;
  // caixa de avisos de regras ao vivo para um textarea
  function avisosAoVivo(ta, alvo) {
    const pinta = () => {
      const a = avisos(ta.value);
      alvo.innerHTML = a.length ? `<div class="aviso"><b>Avisos de regras (você decide):</b><ul>${a.map((x) => `<li><b>${esc(x.titulo)}</b> · trecho "${esc(x.trecho)}" · ${esc(x.sug)}</li>`).join('')}</ul><small>O Claude orienta; a decisão e a responsabilidade são do dono.</small></div>` : '<div class="aviso ok">Nenhum aviso de regras neste texto.</div>';
    };
    ta.addEventListener('input', pinta); pinta();
    return () => avisos(ta.value);
  }
  B.avisosAoVivo = avisosAoVivo;
  function registrarAviso(lista, peca, escolha) {
    if (!lista.length) return;
    S().avisosLog.unshift({ data: hojeISO(), aviso: lista.map((x) => x.titulo.split(' (')[0]).join(' + '), peca, escolha });
  }
  B.registrarAviso = registrarAviso;
  function tarefa(frente, texto) { (S().tarefas = S().tarefas || []).unshift({ id: 't' + Date.now() + Math.random().toString(36).slice(2, 5), frente, texto, status: 'na fila', criada: new Date().toISOString() }); }
  B.tarefa = tarefa;

  // ================= HOJE
  const hoje = {
    id: 'hoje', nome: 'Hoje', icone: 'hoje', desc: 'O que precisa de você agora. Sexta, 19/03/2027, 18:40 (dia simulado).',
    abas: [{ id: 'fila', nome: 'Fila do dia', render: rHoje }, { id: 'tarefas', nome: 'Quadro da Central', render: rQuadro }],
  };
  function rHoje(el) {
    const s = S(), p = C.pendentes();
    const sem = C.semanaAtual().reduce((a, v) => a + v.valor, 0);
    const semAnt = s.vendas.filter((v) => v.data >= '2027-01-18' && v.data <= '2027-01-21').reduce((a, v) => a + v.valor, 0);
    const tf = C.trafego();
    const hojeRes = s.reservas.filter((r) => r.data === '2027-03-19');
    const pessoasHoje = hojeRes.reduce((a, r) => a + r.pessoas, 0);
    const itens = [];
    p.avaliacoes.forEach((a) => itens.push({ tom: a.nota <= 2 ? 'urg' : '', fr: 'Avaliações', t: `${a.fonte} · ${estrelas(a.nota)} · ${a.quem}`, d: a.texto, ir: '#avaliacoes', acao: a.nota >= 4 ? { rot: 'Responder com o rascunho', fn: () => responderAval(a.id, a.rasc[0]) } : null, extra: a.nota <= 2 ? 'negativa: revisar antes' : '' }));
    p.directs.filter((d) => d.tipo === 'crise').forEach((d) => itens.unshift({ tom: 'urg', fr: 'Atendimento · crise', t: `${d.canal} · ${d.quem}`, d: d.texto, ir: '#atendimento', extra: 'o Claude não responde crise sozinho' }));
    p.directs.filter((d) => d.tipo !== 'crise').forEach((d) => itens.push({ fr: 'Atendimento', t: `${d.canal} · ${d.quem} · ${relativo(d.quando)}`, d: d.texto, ir: '#atendimento', acao: { rot: 'Responder com o rascunho', fn: () => responderDirect(d.id, d.rasc) } }));
    p.pecas.forEach((x) => itens.push({ quando: x.data, fr: 'Conteúdo', t: `${x.canal} · ${x.formato} · ${dataBR(x.data)}`, d: x.tema, ir: '#conteudo-aprovar', acao: x.variacoes ? null : { rot: 'Aprovar', fn: () => aprovarPeca(x.id) } }));
    p.trafego.forEach((x) => itens.push({ fr: 'Tráfego · Piloto', t: 'Sugestão do Piloto', d: textoSugestao(x), ir: '#trafego-piloto' }));
    p.reservas.forEach((r) => itens.push({ fr: 'Reservas', t: `${dataBR(r.data)} ${r.hora} · ${r.pessoas} pessoas`, d: `${r.nome} (${r.tipo}) · a confirmar`, ir: '#clientes-reservas', acao: { rot: 'Confirmar pelo WhatsApp', fn: () => confirmarReserva(r.id) } }));
    p.audios.forEach((a) => itens.push({ fr: 'Ouvir áudios', t: `Áudio de ${a.de} · ${a.dur}`, d: a.resumo, ir: '#atendimento-audios' }));
    p.delivery.forEach((a) => itens.push({ fr: 'Delivery', t: 'Ação proposta', d: a.texto, ir: '#delivery' }));
    p.conexoes.forEach((c) => itens.push({ tom: 'urg', fr: 'Conexões', t: c.nome, d: 'A sessão expirou. Só você entra de novo (o Claude não digita senha).', ir: '#central-conexoes' }));
    if (p.plano.length) itens.push({ fr: 'Planejamento', t: 'Plano de abril pronto (rotina do dia 20)', d: '4 shows, lançamento do burger de costela, Tiradentes e verba de R$ 900.', ir: '#conteudo-plano' });
    const TEMP = (x) => x.tom === 'urg' ? 'quente' : /Reservas|Atendimento|Tráfego/.test(x.fr) ? 'quente' : x.fr === 'Planejamento' ? 'fria' : x.fr === 'Conteúdo' ? (x.quando <= '2027-03-26' ? 'quente' : 'morna') : 'morna';
    const ORD = { quente: 0, morna: 1, fria: 2 }; itens.forEach((x) => { x.temp = TEMP(x); }); itens.sort((a, b) => ORD[a.temp] - ORD[b.temp]);
    const minutos = itens.length;

    el.innerHTML = `
      ${kpis([
        { rotulo: 'Precisa de você', valor: itens.length, tom: itens.length ? 'destaque' : 'bom', sub: `cerca de ${Math.ceil(minutos)} min para limpar a fila` },
        { rotulo: 'Salão na semana (seg–qui)', valor: brl0(sem), tom: sem >= semAnt ? 'bom' : 'alerta', sub: `${sem >= semAnt ? '+' : ''}${pct(sem / semAnt - 1)} vs mesma semana de jan.`, ir: '#financeiro-vendas' },
        { rotulo: 'Nota no Google', valor: '4,5', tom: 'bom', sub: `${s.totalGoogle} avaliações · meta 4,6 · era 4,3`, ir: '#avaliacoes-nota' },
        { rotulo: 'Terça (média de 4)', valor: brl0(C.tercaMedia()), tom: 'bom', sub: 'era R$ 1.850 antes do combo', ir: '#cardapio-fraco' },
        { rotulo: 'Custo por reserva (anúncio)', valor: brl(tf.cpr), tom: tf.cpr <= (s.metaCpr || 30) ? 'bom' : 'alerta', sub: `meta ${brl0(s.metaCpr || 30)} · ${num(tf.reservas)} reservas em março`, ir: '#trafego' },
        { rotulo: 'Hoje no salão', valor: `${pessoasHoje} pessoas`, sub: `${hojeRes.length} reservas · show 21h · capacidade 80`, ir: '#clientes-reservas' },
      ])}
      <div class="linha-acoes topo-m"><button class="btn primario" id="copiar">Copiar visão p/ Claude</button><button class="btn" id="bomdia">Ver o "bom dia" de hoje</button><span class="esp"></span><span class="dica">Temperatura: quente (até 7 dias, crise, dinheiro) › morna (8 a 30 dias) › fria (mais de 30).</span></div>
      <div class="grid">
        <div class="card largo2"><h3>Fila do dia <span class="tag">${itens.length}</span></h3>
          <div class="fila">${itens.map((x, i) => `<div class="item ${x.tom || ''}"><div>${chip(x.temp, { quente: 'vermelho', morna: 'queijo', fria: 'azul' }[x.temp])} <span class="fr">${esc(x.fr)}</span> <b>${esc(x.t)}</b>${x.extra ? ` ${chip(x.extra, 'vermelho')}` : ''}<p>${esc(x.d)}</p></div><div class="botoes">${x.acao ? `<button class="btn peq primario" data-i="${i}">${esc(x.acao.rot)}</button>` : ''}<a class="btn peq" href="${x.ir}">Abrir</a></div></div>`).join('') || vazio('Fila limpa. A Central segue com as rotinas.')}</div></div>
        <div class="card"><h3>Agenda de hoje</h3>
          <ul class="agenda"><li><b>18:00</b> Casa aberta</li>${hojeRes.sort((a, b) => a.hora.localeCompare(b.hora)).map((r) => `<li><b>${r.hora}</b> ${esc(r.nome)} · ${r.pessoas} pessoas${r.tipo !== 'mesa' ? ' · ' + esc(r.tipo) : ''}</li>`).join('')}<li><b>21:00</b> Os Fervura no palco</li><li><b>22:00</b> Fim do balde a R$ 45</li></ul>
          <h3 class="mt">Rodando agora</h3>
          <ul class="agenda"><li>${chip('rodando', 'verde')} Avaliações: respondendo as de 4 e 5 estrelas</li><li>${chip('rodando', 'verde')} Redação: legendas da Sexta-feira Santa</li><li>${chip('agendado', 'cinza')} 21:30 stories do show (já aprovados)</li></ul>
          <h3 class="mt">Alertas no celular</h3>
          <ul class="agenda"><li><b>15:03</b> Crise no Instagram (@ze.reclama)</li><li><b>08:00</b> iFood desconectado: sessão expirou</li><li><b>ontem</b> Avaliação 1 estrela no TripAdvisor</li></ul>
          <p class="dica">Só o crítico vira alerta: crise, 1 estrela, teto de gasto, rotina que falhou, demanda quente parada.</p>
        </div>
      </div>`;
    el.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => itens[+b.dataset.i].acao.fn()));
    el.querySelectorAll('[data-ir]').forEach((k) => (k.onclick = () => (location.hash = k.dataset.ir)));
    el.querySelector('#copiar').onclick = () => copiar(B.visaoTexto());
    el.querySelector('#bomdia').onclick = () => modal('Bom dia (rotina das 8h, pelo WhatsApp)', `<div class="chat"><div class="msg eu">Bom dia! Resumo da Brasa para sexta, 19/03:
• Ontem (qui): salão R$ 2.480, 41 pedidos no iFood, nota 4,7 no iFood.
• Hoje tem Os Fervura às 21h: 4 reservas (31 pessoas) até agora. Stories do show agendados.
• 7 avaliações novas desde terça (1 negativa justa: espera na porta no sábado). Rascunhos prontos.
• Piloto: o anúncio do show está com custo por reserva abaixo da meta; sugiro subir R$ 3/dia.
• Amanhã (20) eu abro o plano de abril para você votar.
Responda "fila" para ver tudo ou mande um áudio.</div></div>`);
  }
  function rQuadro(el) {
    const s = S(); const t = s.tarefas || [];
    const col = (st) => t.filter((x) => x.status === st);
    el.innerHTML = `<div class="linha-acoes"><input id="nova" placeholder="Pedir algo para a Central (ex.: arte do show de abril)" class="cresce"><button class="btn primario" id="add">Adicionar</button></div>
      <div class="kanban">${['na fila', 'fazendo', 'esperando você', 'feito'].map((st) => `<div class="coluna"><h4>${esc(st)} <span>${col(st).length}</span></h4>${col(st).map((x) => `<div class="cartao"><small>${esc(x.frente)}</small>${esc(x.texto)}<div class="mini">${st !== 'feito' ? `<button class="btn peq" data-av="${x.id}">avançar ›</button>` : ''}<button class="icone" data-del="${x.id}" aria-label="Apagar">${B.ic('x', 14)}</button></div></div>`).join('') || '<p class="dica">vazio</p>'}</div>`).join('')}</div>
      <p class="dica mt">É o <code>quadro.md</code> da pasta. Cada frente pega o que é dela; o que depende de você vai para "esperando você".</p>`;
    const add = () => { const v = el.querySelector('#nova').value.trim(); if (!v) return; mudar(() => tarefa(B.frenteDe(v), v), 'Pedido na fila da Central'); };
    el.querySelector('#add').onclick = add;
    el.querySelector('#nova').onkeydown = (e) => e.key === 'Enter' && add();
    el.querySelectorAll('[data-av]').forEach((b) => (b.onclick = () => mudar((s) => { const x = s.tarefas.find((y) => y.id === b.dataset.av); const o = ['na fila', 'fazendo', 'esperando você', 'feito']; x.status = o[o.indexOf(x.status) + 1]; }, 'Tarefa avançou')));
    el.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => mudar((s) => { s.tarefas = s.tarefas.filter((y) => y.id !== b.dataset.del); }, 'Tarefa apagada')));
  }

  // ================= CONTEÚDO
  const conteudo = {
    id: 'conteudo', nome: 'Conteúdo', icone: 'conteudo', desc: 'Calendário de março, peças para aprovar, criação com o Muse e vídeo.',
    abas: [{ id: 'calendario', nome: 'Calendário', render: rCalendario }, { id: 'aprovar', nome: 'Aprovar', render: rAprovar, badge: () => C.pendentes().pecas.length }, { id: 'criar', nome: 'Criar peça', render: rCriar }, { id: 'video', nome: 'Vídeo', render: rVideo }, { id: 'plano', nome: 'Plano de abril', render: rPlano }],
  };
  const corStatus = { publicado: 'verde', enviado: 'verde', agendado: 'azul', aprovação: 'queijo', rascunho: 'cinza', produção: 'roxo', ideia: 'cinza' };
  function rCalendario(el) {
    const s = S();
    const filtro = el.dataset.f || 'todos';
    const canais = ['todos', 'Instagram', 'Google', 'WhatsApp'];
    const pecas = s.pecas.filter((p) => filtro === 'todos' || p.canal === filtro);
    const pub = s.pecas.filter((p) => ['publicado', 'enviado'].includes(p.status));
    const alc = pub.reduce((a, p) => a + (p.alcance || 0), 0);
    const reels = pub.filter((p) => p.formato === 'reels');
    const dias = []; const ini = new Date(2027, 2, 1); const pad = (ini.getDay() + 6) % 7;
    for (let i = 0; i < pad; i++) dias.push(null);
    for (let d = 1; d <= 31; d++) dias.push(d);
    el.innerHTML = `${kpis([
      { rotulo: 'Publicadas em março', valor: pub.length, sub: `de ${s.pecas.length} no calendário` },
      { rotulo: 'Alcance somado', valor: num(alc), sub: 'Instagram + Google' },
      { rotulo: 'Reels (média de alcance)', valor: num(reels.reduce((a, p) => a + p.alcance, 0) / Math.max(1, reels.length)), tom: 'bom', sub: '3,1x o post de foto' },
      { rotulo: 'Esperando você', valor: C.pendentes().pecas.length, tom: C.pendentes().pecas.length ? 'destaque' : 'bom', ir: '#conteudo-aprovar' },
    ])}
    <div class="linha-acoes topo-m">${canais.map((c) => `<button class="pilula ${c === filtro ? 'on' : ''}" data-f="${c}">${c}</button>`).join('')}<span class="esp"></span><a class="btn primario" href="#conteudo-criar">+ Nova peça</a></div>
    <div class="cal"><div class="cal-h">${['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((x) => `<span>${x}</span>`).join('')}</div><div class="cal-g">${dias.map((d) => d ? `<div class="cal-d ${d === 19 ? 'hoje' : ''}"><b>${d}</b>${pecas.filter((p) => +p.data.slice(8) === d).map((p) => `<button class="pc ${corStatus[p.status]}" data-id="${p.id}" title="${esc(p.tema)} · ${esc(p.status)}">${esc(p.formato)} · ${esc(p.tema)}</button>`).join('')}</div>` : '<div class="cal-d vazio-d"></div>').join('')}</div></div>
    <div class="leg mt">${Object.entries(corStatus).map(([k, c]) => `<span><i class="${c}"></i>${k}</span>`).join('')}</div>`;
    el.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { el.dataset.f = b.dataset.f; rCalendario(el); }));
    el.querySelectorAll('.pc').forEach((b) => (b.onclick = () => abrirPeca(b.dataset.id)));
    el.querySelectorAll('[data-ir]').forEach((k) => (k.onclick = () => (location.hash = k.dataset.ir)));
  }
  function abrirPeca(id) {
    const p = S().pecas.find((x) => x.id === id);
    const editavel = !['publicado', 'enviado'].includes(p.status);
    modal(`${p.formato} · ${dataBR(p.data)} · ${p.canal}`, `
      <p><b>${esc(p.tema)}</b> ${chip(p.status, corStatus[p.status])} <span class="dica">frente: ${esc(p.frente)}</span></p>
      ${p.alcance ? `<p class="dica">Alcance: <b>${num(p.alcance)}</b>${p.formato === 'reels' ? ' · retenção média 62%' : ''}</p>` : ''}
      ${p.video ? '<video src="reels-v2.mp4" controls playsinline poster="reels-v2-capa.png" class="vid-p"></video>' : ''}
      <label class="campo"><span>Legenda</span><textarea rows="4" id="leg" ${editavel ? '' : 'readonly'}>${esc(p.legenda || '')}</textarea></label>
      <div id="av"></div>
      ${editavel ? `<div class="linha-acoes fim mt"><button class="btn perigo" data-x>Tirar do calendário</button><span class="esp"></span><button class="btn" data-salvar>Salvar</button>${p.status !== 'agendado' ? '<button class="btn primario" data-ok>Aprovar e agendar</button>' : ''}</div>` : ''}`, (el, fechar) => {
      const ta = el.querySelector('#leg'); const lerAvisos = avisosAoVivo(ta, el.querySelector('#av'));
      el.querySelector('[data-salvar]')?.addEventListener('click', () => { fechar(); mudar((s) => { s.pecas.find((x) => x.id === id).legenda = ta.value; }, 'Legenda salva'); });
      el.querySelector('[data-ok]')?.addEventListener('click', () => { const a = lerAvisos(); fechar(); mudar((s) => { const x = s.pecas.find((y) => y.id === id); x.legenda = ta.value; x.status = 'agendado'; registrarAviso(a, x.tema, 'seguir assim'); }, `Aprovada e agendada para ${dataBR(p.data)}`); });
      el.querySelector('[data-x]')?.addEventListener('click', () => { fechar(); mudar((s) => { s.pecas = s.pecas.filter((y) => y.id !== id); }, 'Peça tirada do calendário'); });
    });
  }
  function aprovarPeca(id, escolha) { mudar((s) => { const x = s.pecas.find((y) => y.id === id); x.status = 'agendado'; if (escolha) x.escolha = escolha; s.aprovacoes++; registrarAviso(avisos(x.legenda), x.tema, 'seguir assim'); }, 'Peça aprovada e agendada'); }
  function rAprovar(el) {
    const s = S(); const lista = s.pecas.filter((p) => p.status === 'aprovação');
    const prox = s.pecas.filter((p) => p.status === 'agendado');
    el.innerHTML = `<div class="fila">${lista.map((p) => `<div class="card peca"><div class="peca-topo"><div><b>${esc(p.tema)}</b><div class="dica">${esc(p.canal)} · ${esc(p.formato)} · vai ao ar ${diaSem(p.data)} ${dataBR(p.data)}</div></div>${chip('esperando você', 'queijo')}</div>
      ${p.variacoes ? `<div class="vars">${p.variacoes.map((v, i) => `<button class="var ${p.escolha === v ? 'on' : ''}" data-var="${i}" data-id="${p.id}"><span class="arte a${i}"><b>SEXTA-FEIRA SANTA</b><i>TEM SHOW</i></span>${esc(v)}</button>`).join('')}</div><p class="dica">3 opções geradas no Muse com os modelos da casa. Escolha uma.</p>` : `<div class="arte-story"><b>${esc(p.tema.toUpperCase())}</b></div>`}
      <label class="campo"><span>Legenda</span><textarea rows="3" data-leg="${p.id}">${esc(p.legenda)}</textarea></label><div data-av="${p.id}"></div>
      <div class="linha-acoes fim"><button class="btn" data-pedir="${p.id}">Pedir ajuste</button><button class="btn primario" data-aprovar="${p.id}">Aprovar e agendar</button></div></div>`).join('') || `<div class="card">${vazio('Nada esperando aprovação.')}</div>`}</div>
      <div class="card mt"><h3>Próximas agendadas <span class="tag">${prox.length}</span></h3>${tabela('tprox', [{ t: 'Data', k: 'data', fmt: (x) => `${diaSem(x.data)} ${dataBR(x.data)}` }, { t: 'Canal', k: 'canal' }, { t: 'Formato', k: 'formato' }, { t: 'Tema', k: 'tema' }], prox, { vaz: 'Nada agendado.' })}</div>`;
    const ler = {};
    lista.forEach((p) => { ler[p.id] = avisosAoVivo(el.querySelector(`[data-leg="${p.id}"]`), el.querySelector(`[data-av="${p.id}"]`)); });
    el.querySelectorAll('[data-var]').forEach((b) => (b.onclick = () => { const p = S().pecas.find((x) => x.id === b.dataset.id); p.escolha = p.variacoes[+b.dataset.var]; B.salvar(); el.querySelectorAll(`[data-id="${p.id}"]`).forEach((x) => x.classList.toggle('on', x === b)); }));
    el.querySelectorAll('[data-aprovar]').forEach((b) => (b.onclick = () => {
      const id = b.dataset.aprovar; const p = S().pecas.find((x) => x.id === id);
      if (p.variacoes && !p.escolha) return toast('Escolha uma das 3 opções antes', 'erro');
      const txt = el.querySelector(`[data-leg="${id}"]`).value; const a = ler[id]();
      const fazer = (escolha) => mudar((s) => { const x = s.pecas.find((y) => y.id === id); x.legenda = txt; x.status = 'agendado'; s.aprovacoes++; registrarAviso(a, x.tema, escolha); }, `Aprovada e agendada para ${dataBR(p.data)}`);
      if (!a.length) return fazer();
      modal('Avisos nesta peça', `<p>A peça tem ${a.length} aviso(s): ${a.map((x) => `<b>${esc(x.titulo)}</b>`).join(', ')}.</p><p class="dica">O Claude orienta; a decisão e a responsabilidade são suas. Sua escolha fica registrada.</p><div class="linha-acoes fim"><button class="btn" data-e="ajustar">Ajustar o texto</button><button class="btn" data-e="consultar antes">Consultar antes</button><button class="btn primario" data-e="seguir assim">Seguir assim</button></div>`, (m, fechar) => {
        m.querySelectorAll('[data-e]').forEach((x) => (x.onclick = () => { fechar(); if (x.dataset.e === 'ajustar') return el.querySelector(`[data-leg="${id}"]`).focus(); if (x.dataset.e === 'consultar antes') return mudar((s) => registrarAviso(a, p.tema, 'consultar antes'), 'Registrado: consultar antes de publicar'); fazer('seguir assim'); }));
      }, 520);
    }));
    el.querySelectorAll('[data-pedir]').forEach((b) => (b.onclick = () => modal('Pedir ajuste', `<label class="campo"><span>O que mudar?</span><textarea rows="3" id="aj" placeholder="ex.: tira o preço e põe o horário do show"></textarea></label><div class="linha-acoes fim mt"><button class="btn primario" id="ok">Mandar para a Redação</button></div>`, (m, fechar) => {
      m.querySelector('#ok').onclick = () => { const v = m.querySelector('#aj').value.trim() || 'ajuste pedido'; fechar(); mudar((s) => { const x = s.pecas.find((y) => y.id === b.dataset.pedir); x.status = 'rascunho'; tarefa('redacao', `Ajustar "${x.tema}": ${v}`); }, 'Ajuste pedido; a peça voltou para rascunho'); };
    }, 480)));
  }
  function rCriar(el) {
    el.innerHTML = `<div class="grid"><div class="card"><h3>Pedido</h3>
      <div class="campos"><label class="campo"><span>Data</span><input type="date" id="data" value="2027-03-25" min="2027-03-19" max="2027-03-31"></label>
      <label class="campo"><span>Formato</span><select id="fmt"><option>story</option><option>post</option><option>carrossel</option><option>reels</option></select></label>
      <label class="campo largo"><span>Sobre o quê</span><input id="tema" value="Quinta do chope em dobro"></label>
      <label class="campo largo"><span>Detalhes (preço, horário, condição)</span><input id="det" value="chope 300 ml em dobro das 18h às 21h, só no salão"></label></div>
      <div class="linha-acoes mt"><button class="btn primario" id="gerar">Gerar legenda e prompt do Muse</button></div>
      <p class="dica">Usa o tom de voz da casa (marca.md) e os aprendizados: sem "gourmet", sem "artesanal", reels com no máximo 2 linhas.</p></div>
      <div class="card" id="saida"><h3>Resultado</h3>${vazio('Preencha e clique em gerar.')}</div></div>`;
    el.querySelector('#gerar').onclick = () => {
      const tema = el.querySelector('#tema').value.trim(), det = el.querySelector('#det').value.trim(), fmt = el.querySelector('#fmt').value, data = el.querySelector('#data').value;
      const leg = fmt === 'reels' ? `${tema} na Brasa\n${det}` : `${tema} na Brasa! ${det.charAt(0).toUpperCase() + det.slice(1)}. Chama a galera e reserva pelo WhatsApp (link na bio).`;
      const prompt = `Foto vertical 1080x1920, close de ${/chope|cerveja/i.test(tema + det) ? 'dois copos de chope gelados com espuma, balcão de madeira escura' : 'smash duplo com queijo derretendo, fumaça da chapa'}, luz quente lateral, fundo carvão #161514, espaço livre no topo para o título "${tema.toUpperCase()}" em Anton creme #f7f1e6, detalhe em amarelo queijo #f2b705. Sem pessoas, sem texto gerado na imagem.`;
      const s2 = el.querySelector('#saida');
      s2.innerHTML = `<h3>Resultado</h3><label class="campo"><span>Legenda (editável)</span><textarea rows="4" id="leg">${esc(leg)}</textarea></label><div id="av"></div>
        <label class="campo mt"><span>Prompt para o Muse</span><textarea rows="4" readonly>${esc(prompt)}</textarea></label>
        <div class="linha-acoes mt"><button class="btn" id="cp">Copiar prompt</button><span class="esp"></span><button class="btn primario" id="cal">Mandar para aprovação</button></div>`;
      const ler = avisosAoVivo(s2.querySelector('#leg'), s2.querySelector('#av'));
      s2.querySelector('#cp').onclick = () => copiar(prompt);
      s2.querySelector('#cal').onclick = () => { const l = s2.querySelector('#leg').value; const a = ler(); mudar((s) => { s.pecas.push({ id: 'n' + Date.now(), data, canal: 'Instagram', formato: fmt, tema, status: 'aprovação', frente: 'redacao', legenda: l }); }, `Peça criada para ${dataBR(data)}: está em Aprovar${a.length ? ` com ${a.length} aviso(s)` : ''}`); };
    };
  }
  function rVideo(el) {
    const s = S();
    const trechos = s.trechos || (s.trechos = [
      { id: 'tr1', ini: '00:00', fim: '00:08', fala: 'A chapa tá no talo desde as cinco da tarde.', nota: 8.6 },
      { id: 'tr2', ini: '00:04', fim: '00:12', fala: 'Smash duplo, queijo derretendo, três minutos e sai.', nota: 8.1 },
      { id: 'tr3', ini: '00:12', fim: '00:20', fala: 'Sexta tem rock, chega cedo que lota.', nota: 7.4 },
      { id: 'tr4', ini: '00:08', fim: '00:16', fala: 'O segredo é a crosta, não tem pressa.', nota: 6.9 },
    ]);
    el.innerHTML = `<div class="grid"><div class="card"><h3>Último reels <span class="dica">18/03 · 11.650 de alcance</span></h3>
      <video src="reels-v2.mp4" controls playsinline poster="reels-v2-capa.png" class="vid"></video>
      <p class="dica">Vertical 1080x1920, 35 s, 8 fotos com zoom lento, título e legenda nas cores da marca, narração em português e áudio normalizado. Cartela final com "Beba com moderação · 18+" (aviso de bebida). As fotos são ilustrativas, de bancos livres (CC0): na casa real, prato que a casa vende usa foto real. Fontes e licenças em CREDITOS.md.</p></div>
      <div class="card"><h3>Trechos sugeridos do bruto <span class="tag">bruto-1803.mp4 · 4 min</span></h3>
      <p class="dica">Transcrito e pontuado por palavras de negócio (horário, oferta, chamada). Escolha e corte.</p>
      <div class="fila">${trechos.map((t) => `<div class="item"><div><b>${t.ini}–${t.fim}</b> ${chip('nota ' + num(t.nota, 1), t.nota >= 8 ? 'verde' : 'cinza')}<p>"${esc(t.fala)}"</p></div><div class="botoes"><button class="btn peq primario" data-cortar="${t.id}">Cortar</button></div></div>`).join('')}</div>
      <div class="campos mt"><label class="campo"><span>Layout</span><select id="lay"><option>auto</option><option>blur</option><option>center</option><option>stack</option></select></label><label class="campo"><span>Gancho no topo</span><input id="gancho" value="3 MINUTOS NA CHAPA"></label><label class="campo check"><input type="checkbox" id="leg" checked><span>Legenda queimada</span></label></div></div></div>
      <div class="card mt"><h3>Cortes feitos</h3>${tabela('tcortes', [{ t: 'Quando', k: 'q' }, { t: 'Trecho', k: 't' }, { t: 'Layout', k: 'l' }, { t: 'Gancho', k: 'g' }, { t: 'Status', k: 's', fmt: (x) => chip(x.s, x.s === 'publicado' ? 'verde' : 'queijo') }], s.cortes || (s.cortes = [{ id: 'k1', q: '18/03 16:10', t: '00:04–00:12', l: 'center', g: 'SMASH EM 3 MINUTOS', s: 'publicado' }, { id: 'k2', q: '10/03 15:40', t: '01:12–01:20', l: 'center', g: 'QUEIJO DERRETENDO', s: 'publicado' }]))}</div>`;
    el.querySelectorAll('[data-cortar]').forEach((b) => (b.onclick = () => {
      const t = trechos.find((x) => x.id === b.dataset.cortar); const lay = el.querySelector('#lay').value, g = el.querySelector('#gancho').value;
      const m = modal('Cortando…', '<div class="progresso"><i></i></div><p class="dica" id="et">transcrevendo o trecho…</p>');
      const et = ['transcrevendo o trecho…', 'aplicando layout ' + lay + '…', 'queimando legenda com as cores da marca…', 'normalizando áudio para -14 LUFS…'];
      let i = 0; const iv = setInterval(() => { i++; if (i < et.length) { const e2 = m.el.querySelector('#et'); if (e2) e2.textContent = et[i]; } else { clearInterval(iv); m.fechar(); mudar((s) => { s.cortes.unshift({ id: 'k' + Date.now(), q: '19/03 18:40', t: `${t.ini}–${t.fim}`, l: lay, g, s: 'para aprovar' }); }, 'Corte pronto (simulado): está em "Cortes feitos"'); } }, 600);
    }));
  }
  function rPlano(el) {
    const s = S();
    const p = s.planoAbril || (s.planoAbril = { status: 'proposta', itens: [
      { id: 'pl1', on: true, t: 'Lançar o burger de costela desfiada (sexta, 09/04)', fr: 'cardapio', custo: 450, por: 'pedido do sócio no áudio de 19/03' },
      { id: 'pl2', on: true, t: '5 sextas de show: 02, 09, 16, 23 e 30/04 (pacote de divulgação em cada)', fr: 'eventos', custo: 0, por: 'shows enchem: 72 reservas na Banda Lúpulo' },
      { id: 'pl3', on: true, t: 'Véspera de Tiradentes (terça, 20/04): combo universitário + chope em dobro', fr: 'cardapio', custo: 0, por: 'feriado na quarta' },
      { id: 'pl4', on: true, t: '12 reels (3 por semana): chapa, queijo, bastidores, show', fr: 'video', custo: 0, por: 'reels alcançam 3,1x mais que foto' },
      { id: 'pl5', on: false, t: 'Parceria com a Academia Bairro Fit (10% às terças)', fr: 'parcerias', custo: 0, por: 'proposta parada desde 10/03' },
      { id: 'pl6', on: true, t: 'Tráfego: R$ 900 no mês (show R$ 450, combo R$ 270, aniversário R$ 180)', fr: 'trafego', custo: 900, por: 'custo por reserva abaixo da meta' },
      { id: 'pl7', on: false, t: 'Cardápio de mesa novo com QR (30 unidades)', fr: 'midias-fisicas', custo: 380, por: 'orçamento já aprovado em março' },
    ] });
    const total = p.itens.filter((x) => x.on).reduce((a, x) => a + x.custo, 0);
    el.innerHTML = `<div class="card"><h3>Plano de abril ${chip(p.status === 'aprovado' ? 'aprovado' : 'para votar', p.status === 'aprovado' ? 'verde' : 'queijo')} <span class="dica">rotina do dia 20, montada com os números de março</span></h3>
      <div class="fila">${p.itens.map((x) => `<label class="item sel"><input type="checkbox" data-on="${x.id}" ${x.on ? 'checked' : ''} ${p.status === 'aprovado' ? 'disabled' : ''}><div><b>${esc(x.t)}</b><p>${esc(x.fr)} · por quê: ${esc(x.por)}</p></div><span class="num">${x.custo ? brl0(x.custo) : '—'}</span></label>`).join('')}</div>
      <div class="linha-acoes mt"><span>Verba do mês: <b>${brl0(total)}</b></span><span class="esp"></span>${p.status === 'aprovado' ? '<button class="btn" id="reabrir">Reabrir</button>' : '<button class="btn primario" id="aprovar">Aprovar o plano</button>'}</div></div>`;
    el.querySelectorAll('[data-on]').forEach((c) => (c.onchange = () => mudar((s) => { s.planoAbril.itens.find((x) => x.id === c.dataset.on).on = c.checked; }, c.checked ? 'Item entrou no plano' : 'Item saiu do plano')));
    el.querySelector('#aprovar')?.addEventListener('click', () => confirmarAcao('Aprovar o plano de abril', `${p.itens.filter((x) => x.on).length} itens e verba de <b>${brl0(total)}</b>. As frentes começam a produzir e cada peça ainda passa por você antes de sair.`, 'Aprovar', () => mudar((s) => { s.planoAbril.status = 'aprovado'; s.aprovacoes++; s.planoAbril.itens.filter((x) => x.on).forEach((x) => tarefa(x.fr, x.t)); }, 'Plano de abril aprovado; tarefas criadas no quadro')));
    el.querySelector('#reabrir')?.addEventListener('click', () => mudar((s) => { s.planoAbril.status = 'proposta'; }, 'Plano reaberto'));
  }

  // ================= AVALIAÇÕES
  const avaliacoes = {
    id: 'avaliacoes', nome: 'Avaliações', icone: 'avaliacoes', desc: 'Google, iFood e TripAdvisor num lugar só. Rascunho pronto; você aprova.',
    abas: [{ id: 'responder', nome: 'Responder', render: rResponder, badge: () => C.pendentes().avaliacoes.length }, { id: 'historico', nome: 'Histórico', render: rHistAval }, { id: 'nota', nome: 'Nota e prazo', render: rNota }, { id: 'pedir', nome: 'Pedir avaliação', render: rPedir }],
  };
  function responderAval(id, texto) {
    const a = S().novas.find((x) => x.id === id);
    confirmarAcao(`Publicar resposta no ${a.fonte}`, `Para <b>${esc(a.quem)}</b> (${estrelas(a.nota)}):<br>"${esc(texto)}"`, 'Publicar', () => mudar((s) => { const x = s.novas.find((y) => y.id === id); x.resposta = texto; x.respondidaEm = new Date(s.HOJE).toISOString(); s.aprovacoes++; }, `Resposta publicada no ${a.fonte} (simulado)`));
  }
  function rResponder(el) {
    const s = S(); const pend = s.novas.filter((a) => !a.resposta); const feitas = s.novas.filter((a) => a.resposta);
    el.innerHTML = `${kpis([{ rotulo: 'Para responder', valor: pend.length, tom: pend.length ? 'destaque' : 'bom' }, { rotulo: 'Negativas abertas', valor: pend.filter((a) => a.nota <= 2).length, tom: pend.some((a) => a.nota <= 2) ? 'alerta' : 'bom', sub: 'revisar antes de publicar' }, { rotulo: 'Respondidas hoje', valor: feitas.length }, { rotulo: 'Tempo médio de resposta', valor: '3 h', tom: 'bom', sub: 'era 6 dias' }])}
      ${pend.length > 1 && pend.some((a) => a.nota >= 4) ? '<div class="linha-acoes topo-m"><button class="btn primario" id="lote">Aprovar todas de 4 e 5 estrelas</button><span class="dica">As negativas ficam para você ler uma por uma.</span></div>' : ''}
      <div class="fila topo-m">${pend.map((a) => `<div class="card aval ${a.nota <= 2 ? 'neg' : ''}"><div class="aval-topo"><b>${esc(a.quem)}</b> <span class="estr">${estrelas(a.nota)}</span> ${chip(a.fonte, 'cinza')} <span class="dica">${relativo(a.quando)}</span>${a.tipo ? ` ${chip(a.tipo, 'vermelho')}` : ''}</div>
        <p class="citacao">"${esc(a.texto)}"</p>
        <div class="rasc">${a.rasc.map((r, i) => `<button class="pilula ${i === 0 ? 'on' : ''}" data-r="${a.id}" data-i="${i}">Rascunho ${i + 1}</button>`).join('')}</div>
        <textarea rows="3" data-t="${a.id}">${esc(a.rasc[0])}</textarea>
        ${a.nota <= 2 ? '<p class="dica">Regra da casa: dizer o que mudou, nunca só pedir desculpa. Ofensa ou mentira? Dá para pedir remoção ao Google.</p>' : ''}
        <div class="linha-acoes fim">${a.tipo && a.tipo.includes('injusta') ? `<button class="btn" data-den="${a.id}">Pedir remoção</button>` : ''}<button class="btn primario" data-pub="${a.id}">Publicar resposta</button></div></div>`).join('') || `<div class="card">${vazio('Tudo respondido. A rotina das 10h traz as novas.')}</div>`}</div>
      ${feitas.length ? `<div class="card mt"><h3>Respondidas agora</h3>${feitas.map((a) => `<p><b>${esc(a.quem)}</b> ${estrelas(a.nota)} · <span class="dica">"${esc(a.resposta)}"</span></p>`).join('')}</div>` : ''}`;
    el.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { const a = S().novas.find((x) => x.id === b.dataset.r); el.querySelector(`[data-t="${a.id}"]`).value = a.rasc[+b.dataset.i]; el.querySelectorAll(`[data-r="${a.id}"]`).forEach((x) => x.classList.toggle('on', x === b)); }));
    el.querySelectorAll('[data-pub]').forEach((b) => (b.onclick = () => responderAval(b.dataset.pub, el.querySelector(`[data-t="${b.dataset.pub}"]`).value)));
    el.querySelectorAll('[data-den]').forEach((b) => (b.onclick = () => confirmarAcao('Pedir remoção ao TripAdvisor', 'Motivo: avaliação sem detalhe de visita, possível perfil falso. A plataforma decide; pode levar dias. A resposta educada continua valendo.', 'Enviar pedido', () => mudar((s) => tarefa('avaliacoes', 'Acompanhar pedido de remoção (TripAdvisor, viajante2027)'), 'Pedido de remoção registrado (simulado)'))));
    el.querySelector('#lote')?.addEventListener('click', () => { const ok = pend.filter((a) => a.nota >= 4); confirmarAcao('Publicar respostas em lote', `${ok.length} respostas para avaliações de 4 e 5 estrelas, com o rascunho que está na tela.`, `Publicar ${ok.length}`, () => mudar((s) => { ok.forEach((a) => { const x = s.novas.find((y) => y.id === a.id); x.resposta = el.querySelector(`[data-t="${a.id}"]`).value; x.respondidaEm = new Date(s.HOJE).toISOString(); }); s.aprovacoes++; }, `${ok.length} respostas publicadas (simulado)`)); });
  }
  function rHistAval(el) {
    const s = S(); const f = el.dataset.f || 'todas';
    const todas = [...s.novas.filter((a) => a.resposta).map((a) => ({ ...a, horas: 0 })), ...s.respondidas];
    const lista = todas.filter((a) => f === 'todas' || (f === 'negativas' ? a.nota <= 3 : a.fonte === f));
    el.innerHTML = `<div class="linha-acoes">${['todas', 'Google', 'iFood', 'TripAdvisor', 'negativas'].map((x) => `<button class="pilula ${x === f ? 'on' : ''}" data-f="${x}">${x}</button>`).join('')}<span class="esp"></span><span class="dica">${lista.length} avaliações</span></div>
      ${tabela('tav', [{ t: 'Data', k: 'quando', fmt: (a) => dataBR(a.quando) }, { t: 'Fonte', k: 'fonte' }, { t: 'Nota', k: 'nota', num: 1, fmt: (a) => estrelas(a.nota) }, { t: 'Quem', k: 'quem' }, { t: 'Texto', k: 'texto' }, { t: 'Resposta', k: 'resposta', fmt: (a) => `<span class="dica">${esc(a.resposta)}</span>` }], lista)}`;
    el.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { el.dataset.f = b.dataset.f; rHistAval(el); }));
  }
  function rNota(el) {
    const s = S();
    el.innerHTML = `${kpis([{ rotulo: 'Nota no Google', valor: '4,5', tom: 'bom', sub: 'era 4,3 em 15/12' }, { rotulo: 'Avaliações no Google', valor: s.totalGoogle, sub: '+118 desde 15/12' }, { rotulo: 'Média das novas', valor: '4,86', tom: 'bom', sub: 'é o que puxa a nota' }, { rotulo: 'Respondidas', valor: '100%', tom: 'bom', sub: 'era 22%' }])}
      <div class="grid topo-m"><div class="card"><h3>Nota no Google por semana</h3>${linhaSvg('gnota', s.notaSemanal, { min: 4.2, max: 4.7, meta: 4.6, rot: ['15/12', '15/03'], fmt: (v) => num(v, 2) })}</div>
      <div class="card"><h3>Para chegar a 4,6</h3><p>Com ${s.totalGoogle} avaliações e média 4,50, faltam cerca de <b>${Math.ceil((4.6 * s.totalGoogle - 4.5 * s.totalGoogle) / (4.9 - 4.6))}</b> avaliações novas com média 4,9.</p><p class="dica">No ritmo atual (9 por semana) isso dá umas 13 semanas. O que acelera: QR na mesa e o garçom pedir no fim da conta (aba Pedir avaliação).</p>
      <h3 class="mt">Tempo até responder (horas)</h3>${barras(['dez', 'jan', 'fev', 'mar'].map((m, i) => ({ r: m, v: [[144, 20, 6, 3][i]] })), { alt: 110, fmt: (v) => num(v) + ' h' })}</div></div>`;
  }
  function rPedir(el) {
    const s = S();
    el.innerHTML = `<div class="grid"><div class="card"><h3>QR de avaliação para a mesa</h3><div class="qr-card"><div class="qr">${B.qrFalso('brasa-avaliacao')}</div><div><b>Gostou? Conta pra gente no Google</b><p class="dica">Aponte a câmera. Leva 30 segundos.</p><small>QR ilustrativo da demo</small></div></div>
      <div class="aviso mt"><b>Aviso de regras:</b> não oferecer brinde, desconto ou cortesia em troca de avaliação (as plataformas punem e pode ser prática enganosa). Pedir, sim; pagar, não.</div>
      <div class="linha-acoes mt"><button class="btn primario" id="imp">Pedir orçamento de 40 adesivos</button></div></div>
      <div class="card"><h3>Quem mais pede avaliação (março)</h3>${barras(s.equipe.filter((e) => e.pedeAvaliacao).map((e) => ({ r: e.nome, v: [e.pedeAvaliacao] })), { alt: 130, cada: 1 })}
      <p class="dica">Contagem pelo "quem te atendeu?" no link. A aula 1 do Professor ensina o pedido em 1 frase.</p>
      <label class="campo mt"><span>Frase que a equipe usa</span><input value="Se curtiu, deixa uma avaliação no Google pelo QR da mesa? Ajuda muito a casa."></label></div></div>`;
    el.querySelector('#imp').onclick = () => mudar(() => tarefa('midias-fisicas', '3 orçamentos: 40 adesivos QR de avaliação (8x8 cm)'), 'Pedido de orçamento na fila de Mídias físicas');
  }

  // ================= ATENDIMENTO
  const atendimento = {
    id: 'atendimento', nome: 'Atendimento', icone: 'atendimento', desc: 'Directs, comentários e WhatsApp com rascunho pronto; crise sobe para você.',
    abas: [{ id: 'caixa', nome: 'Caixa de entrada', render: rCaixa, badge: () => C.pendentes().directs.length }, { id: 'faq', nome: 'Respostas prontas', render: rFaq }, { id: 'audios', nome: 'Áudios', render: rAudios, badge: () => C.pendentes().audios.length }],
  };
  function responderDirect(id, texto) { mudar((s) => { const d = s.directs.find((x) => x.id === id); d.respondido = texto; s.aprovacoes++; }, 'Resposta enviada (simulado)'); }
  function rCaixa(el) {
    const s = S(); const f = el.dataset.f || 'todos';
    const lista = s.directs.filter((d) => !d.respondido && (f === 'todos' || d.tipo === f)).sort((a, b) => (b.tipo === 'crise') - (a.tipo === 'crise'));
    const tipos = ['todos', 'crise', 'reserva', 'dúvida', 'parceria', 'elogio'];
    el.innerHTML = `${kpis([{ rotulo: 'Sem resposta', valor: s.directs.filter((d) => !d.respondido).length, tom: 'destaque' }, { rotulo: 'Tempo médio de resposta', valor: '6 min', tom: 'bom', sub: 'meta 15 min · era 5 h' }, { rotulo: 'Viraram reserva (março)', valor: 23, sub: 'pelo direct e WhatsApp' }, { rotulo: 'Respondidas pela FAQ', valor: '61%', sub: 'sem precisar de você' }])}
      <div class="linha-acoes topo-m">${tipos.map((t) => `<button class="pilula ${t === f ? 'on' : ''}" data-f="${t}">${t}</button>`).join('')}</div>
      <div class="fila">${lista.map((d) => `<div class="card dm ${d.tipo === 'crise' ? 'neg' : ''}"><div class="aval-topo"><b>${esc(d.quem)}</b> ${chip(d.canal, 'cinza')} ${chip(d.tipo, d.tipo === 'crise' ? 'vermelho' : d.tipo === 'reserva' ? 'verde' : 'cinza')} <span class="dica">${relativo(d.quando)}</span></div><p class="citacao">"${esc(d.texto)}"</p>
        ${d.tipo === 'crise' ? '<div class="aviso erro">Crise: o Claude não responde sozinho. Rascunho abaixo; leia, ajuste e decida. Não apague o comentário.</div>' : ''}
        <textarea rows="2" data-t="${d.id}">${esc(d.rasc)}</textarea>
        <div class="linha-acoes fim">${d.tipo === 'crise' ? `<button class="btn" data-proto="${d.id}">Protocolo de crise</button>` : ''}${d.tipo === 'reserva' ? `<button class="btn" data-res="${d.id}">Responder e criar reserva</button>` : ''}${d.tipo === 'parceria' ? `<a class="btn" href="#eventos-parcerias">Ver parcerias</a>` : ''}<button class="btn primario" data-env="${d.id}">Enviar</button></div></div>`).join('') || `<div class="card">${vazio('Caixa limpa.')}</div>`}</div>`;
    el.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { el.dataset.f = b.dataset.f; rCaixa(el); }));
    el.querySelectorAll('[data-env]').forEach((b) => (b.onclick = () => { const d = S().directs.find((x) => x.id === b.dataset.env); const t = el.querySelector(`[data-t="${d.id}"]`).value; if (d.tipo === 'crise') confirmarAcao('Responder a crise', `"${esc(t)}"`, 'Enviar', () => responderDirect(d.id, t)); else responderDirect(d.id, t); }));
    el.querySelectorAll('[data-res]').forEach((b) => (b.onclick = () => { const t = el.querySelector(`[data-t="${b.dataset.res}"]`).value; mudar((s) => { s.directs.find((x) => x.id === b.dataset.res).respondido = t; s.reservas.push({ id: 'rs' + Date.now(), data: '2027-03-19', hora: '21:30', nome: 'Lu Barros (@lu.barros)', pessoas: 4, tipo: 'mesa', origem: 'Direct', obs: 'show', status: 'confirmada' }); }, 'Respondido e reserva criada para hoje 21:30'); }));
    el.querySelectorAll('[data-proto]').forEach((b) => (b.onclick = () => modal('Protocolo de crise', `<ol class="passos"><li><b>Não apagar</b> e não discutir em público.</li><li><b>Responder em até 1 h</b> no privado, pedindo foto e número do pedido.</li><li><b>Resolver</b>: reembolso ou lanche novo, a escolha do cliente.</li><li><b>Checar a cozinha</b> hoje (touca, bancada) e registrar o que mudou.</li><li>Se virar post público: resposta curta e igual, dizendo o que foi feito.</li></ol><p class="dica">Rotina de 2 h: a Central olha de novo e te avisa se a pessoa postou.</p>`)));
  }
  function rFaq(el) {
    const s = S();
    el.innerHTML = `<div class="card"><h3>Respostas prontas <span class="dica">a base que o atendimento usa (FAQ)</span></h3>${s.faq.map(([p, r], i) => `<div class="faq"><b>${esc(p)}</b><textarea rows="2" data-i="${i}">${esc(r)}</textarea></div>`).join('')}
      <div class="linha-acoes mt"><input id="np" placeholder="Nova pergunta (ex.: Aceita vale-refeição?)" class="cresce"><button class="btn" id="add">Adicionar</button><button class="btn primario" id="sal">Salvar mudanças</button></div></div>`;
    el.querySelector('#sal').onclick = () => mudar((s) => { el.querySelectorAll('[data-i]').forEach((t) => { s.faq[+t.dataset.i][1] = t.value; }); }, 'Respostas prontas salvas');
    el.querySelector('#add').onclick = () => { const v = el.querySelector('#np').value.trim(); if (v) mudar((s) => s.faq.push([v, '(escreva a resposta)']), 'Pergunta adicionada'); };
  }
  function rAudios(el) {
    const s = S();
    el.innerHTML = `<div class="linha-acoes"><button class="btn primario" id="grav">${B.ic('mic', 16)} Simular áudio novo</button><span class="dica">No real: você manda o áudio no WhatsApp; a Central transcreve e separa as tarefas.</span></div>
      <div class="fila">${s.audios.map((a) => `<div class="card"><div class="aval-topo"><b>${esc(a.de)}</b> ${chip(a.dur, 'cinza')} <span class="dica">${relativo(a.quando)}</span> ${chip(a.status === 'novo' ? 'novo' : 'tarefas criadas', a.status === 'novo' ? 'queijo' : 'verde')}</div><p>${esc(a.resumo)}</p>
        <ul class="tarefas">${a.tarefas.map(([fr, t]) => `<li><span class="fr">${esc(fr)}</span> ${esc(t)}</li>`).join('')}</ul>
        ${a.status === 'novo' ? `<div class="linha-acoes fim"><button class="btn primario" data-cria="${a.id}">Criar ${a.tarefas.length} tarefas</button></div>` : ''}</div>`).join('')}</div>`;
    el.querySelectorAll('[data-cria]').forEach((b) => (b.onclick = () => mudar((s) => { const a = s.audios.find((x) => x.id === b.dataset.cria); a.status = 'feito'; a.tarefas.forEach(([fr, t]) => tarefa(fr, t)); }, 'Tarefas criadas no quadro da Central')));
    el.querySelector('#grav').onclick = () => {
      const m = modal('Ouvindo…', '<div class="onda"><i></i><i></i><i></i><i></i><i></i></div><p class="dica" id="st">gravando 0:21…</p>', null, 420);
      setTimeout(() => { const st = m.el.querySelector('#st'); if (st) st.textContent = 'transcrevendo…'; }, 900);
      setTimeout(() => { m.fechar(); mudar((s) => s.audios.unshift({ id: 'au' + Date.now(), de: 'Dono (você)', quando: new Date(s.HOJE).toISOString(), dur: '0:21', resumo: 'Faltou cheddar hoje; comprar 4 kg amanhã cedo. E quero um story avisando que a cozinha vai até 1h na Sexta-feira Santa.', tarefas: [['financeiro', 'Registrar compra de 4 kg de cheddar'], ['redacao', 'Story: cozinha até 1h na Sexta-feira Santa']], status: 'novo' }), 'Áudio transcrito: 2 tarefas encontradas'); }, 2000);
    };
  }

  // ================= CLIENTES
  const clientes = {
    id: 'clientes', nome: 'Clientes', icone: 'clientes', desc: 'Reservas, quem são os clientes e as mensagens automáticas (só para quem aceitou).',
    abas: [{ id: 'reservas', nome: 'Reservas', render: rReservas, badge: () => C.pendentes().reservas.length }, { id: 'base', nome: 'Clientes', render: rBase }, { id: 'reguas', nome: 'Mensagens automáticas', render: rReguas }],
  };
  function confirmarReserva(id) { mudar((s) => { s.reservas.find((r) => r.id === id).status = 'confirmada'; }, 'Reserva confirmada; mensagem enviada no WhatsApp (simulado)'); }
  function rReservas(el) {
    const s = S(); const datas = [...new Set(s.reservas.map((r) => r.data))].sort();
    el.innerHTML = `${kpis([{ rotulo: 'Reservas em março', valor: C.reservasMes(), tom: 'bom', sub: 'eram 18 em dezembro' }, { rotulo: 'Hoje', valor: s.reservas.filter((r) => r.data === '2027-03-19').reduce((a, r) => a + r.pessoas, 0) + ' pessoas', sub: 'capacidade 80' }, { rotulo: 'Aniversários (próx. 7 dias)', valor: s.reservas.filter((r) => r.tipo === 'aniversário').length }, { rotulo: 'A confirmar', valor: s.reservas.filter((r) => r.status === 'a confirmar').length, tom: 'destaque' }])}
      <div class="linha-acoes topo-m"><button class="btn primario" id="nova">+ Nova reserva</button><span class="dica">Reserva pelo direct ou WhatsApp entra aqui sozinha.</span></div>
      ${datas.map((d) => { const rs = s.reservas.filter((r) => r.data === d).sort((a, b) => a.hora.localeCompare(b.hora)); return `<div class="card"><h3>${diaSem(d)} ${dataBR(d)} <span class="tag">${rs.reduce((a, r) => a + r.pessoas, 0)} pessoas</span></h3>${tabela('tr' + d, [{ t: 'Hora', k: 'hora' }, { t: 'Nome', k: 'nome' }, { t: 'Pessoas', k: 'pessoas', num: 1 }, { t: 'Tipo', k: 'tipo' }, { t: 'Origem', k: 'origem' }, { t: 'Obs.', k: 'obs' }, { t: 'Status', k: 'status', fmt: (r) => r.status === 'a confirmar' ? `<button class="btn peq acento" data-conf="${r.id}">Confirmar</button>` : chip('confirmada', 'verde') }], rs)}</div>`; }).join('')}`;
    el.querySelectorAll('[data-conf]').forEach((b) => (b.onclick = () => confirmarReserva(b.dataset.conf)));
    el.querySelector('#nova').onclick = () => modal('Nova reserva', `<div class="campos"><label class="campo"><span>Nome</span><input id="n" value=""></label><label class="campo"><span>Pessoas</span><input id="p" type="number" min="1" value="4"></label><label class="campo"><span>Data</span><input id="d" type="date" value="2027-03-20" min="2027-03-19"></label><label class="campo"><span>Hora</span><input id="h" type="time" value="20:00"></label><label class="campo"><span>Tipo</span><select id="t"><option>mesa</option><option>mesa grande</option><option>aniversário</option><option>evento fechado</option></select></label></div><div class="linha-acoes fim mt"><button class="btn primario" id="ok">Salvar e mandar confirmação</button></div>`, (m, fechar) => {
      m.querySelector('#ok').onclick = () => { const n = m.querySelector('#n').value.trim(); if (!n) return toast('Falta o nome', 'erro'); const r = { id: 'rs' + Date.now(), nome: n, pessoas: +m.querySelector('#p').value || 2, data: m.querySelector('#d').value, hora: m.querySelector('#h').value, tipo: m.querySelector('#t').value, origem: 'manual', obs: '', status: 'confirmada' }; fechar(); mudar((s) => s.reservas.push(r), `Reserva salva: ${n}, ${dataBR(r.data)} ${r.hora}`); };
    }, 520);
  }
  const SEG = {
    todos: () => true, vip: (c) => c.visitas >= 8, sumidos: (c) => c.visitas >= 3 && (new Date('2027-03-19') - new Date(c.ultima)) / 864e5 > 45,
    aniversario: (c) => c.aniversario >= '03-19' && c.aniversario <= '03-26', 'sem permissão': (c) => !c.aceita,
  };
  function rBase(el) {
    const s = S(); const seg = el.dataset.seg || 'todos'; const q = (el.dataset.q || '').toLowerCase();
    const lista = s.clientes.filter(SEG[seg]).filter((c) => !q || c.nome.toLowerCase().includes(q) || c.tel.includes(q));
    el.innerHTML = `${kpis([{ rotulo: 'Clientes na base', valor: s.clientes.length }, { rotulo: 'Aceitaram mensagens', valor: pct(s.clientes.filter((c) => c.aceita).length / s.clientes.length), sub: 'só esses recebem WhatsApp' }, { rotulo: 'VIP (8+ visitas)', valor: s.clientes.filter(SEG.vip).length }, { rotulo: 'Sumidos (45+ dias)', valor: s.clientes.filter(SEG.sumidos).length, tom: 'destaque', ir: '#clientes-reguas' }])}
      <div class="linha-acoes topo-m"><input class="busca" id="q" placeholder="Buscar nome ou telefone" value="${esc(el.dataset.q || '')}">${Object.keys(SEG).map((k) => `<button class="pilula ${k === seg ? 'on' : ''}" data-seg="${k}">${k} (${s.clientes.filter(SEG[k]).length})</button>`).join('')}</div>
      ${tabela('tcli', [{ t: 'Nome', k: 'nome' }, { t: 'Visitas', k: 'visitas', num: 1 }, { t: 'Última', k: 'ultima', fmt: (c) => dataBR(c.ultima) }, { t: 'Gasto total', k: 'gasto', num: 1, fmt: (c) => brl0(c.gasto) }, { t: 'Prefere', k: 'prefere' }, { t: 'Veio por', k: 'origem' }, { t: 'Mensagens', k: 'aceita', fmt: (c) => c.aceita ? chip('aceita', 'verde') : chip('não aceita', 'cinza') }], lista.slice(0, 80), { clic: true })}
      ${lista.length > 80 ? `<p class="dica">Mostrando 80 de ${lista.length}. Use a busca.</p>` : ''}
      <p class="dica">Dados de clientes ficam na pasta da casa; não vão para pesquisa na internet (LGPD).</p>`;
    const qi = el.querySelector('#q'); qi.oninput = () => { el.dataset.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(() => { rBase(el); const n = el.querySelector('#q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
    el.querySelectorAll('[data-seg]').forEach((b) => (b.onclick = () => { el.dataset.seg = b.dataset.seg; rBase(el); }));
    el.querySelectorAll('[data-ir]').forEach((k) => (k.onclick = () => (location.hash = k.dataset.ir)));
    el.querySelectorAll('tr.clicavel').forEach((tr) => (tr.onclick = () => {
      const c = S().clientes.find((x) => x.id === tr.dataset.id);
      modal(c.nome, `<div class="campos"><div><span class="dica">Telefone</span><br>${esc(c.tel)}</div><div><span class="dica">Visitas</span><br>${c.visitas}</div><div><span class="dica">Gasto total</span><br>${brl0(c.gasto)}</div><div><span class="dica">Aniversário</span><br>${c.aniversario.split('-').reverse().join('/')}</div><div><span class="dica">Prefere</span><br>${esc(c.prefere)}</div><div><span class="dica">Veio por</span><br>${esc(c.origem)}</div></div>
        ${c.aceita ? `<label class="campo mt"><span>Mensagem</span><textarea rows="3" id="m">Oi, ${esc(c.nome.split(' ')[0])}! Saudade de você na Brasa. Sexta tem show e o ${esc(c.prefere)} está te esperando. Responda SAIR para não receber mais.</textarea></label><div class="linha-acoes fim mt"><button class="btn primario" id="env">Enviar no WhatsApp</button></div>` : '<div class="aviso mt">Esse cliente não aceitou receber mensagens. A Central não manda nada para ele (LGPD).</div>'}`, (m, fechar) => {
        m.querySelector('#env')?.addEventListener('click', () => { fechar(); mudar(() => {}, `Mensagem enviada para ${c.nome.split(' ')[0]} (simulado)`); });
      }, 560);
    }));
  }
  function rReguas(el) {
    const s = S();
    const reguas = s.reguas || (s.reguas = [
      { id: 'aniv', nome: 'Aniversário', seg: 'aniversario', quando: '7 dias antes, 10h', ativa: true, txt: 'Oi, {nome}! Seu aniversário está chegando e a sobremesa é por nossa conta se você comemorar na Brasa. Quer que eu reserve a mesa? Responda SAIR para não receber mais.', enviadas: 38, voltaram: 14 },
      { id: 'volta', nome: 'Volta (sumidos)', seg: 'sumidos', quando: 'segunda, 11h', ativa: true, txt: 'Oi, {nome}! Faz tempo que você não aparece. Essa semana tem show na sexta e o {prefere} continua do jeito que você gosta. Responda SAIR para não receber mais.', enviadas: 52, voltaram: 9 },
      { id: 'vip', nome: 'Convite VIP do show', seg: 'vip', quando: 'quarta, 17h', ativa: false, txt: 'Oi, {nome}! Você é de casa: guardamos uma mesa perto do palco na sexta. Quer? Responda SAIR para não receber mais.', enviadas: 0, voltaram: 0 },
    ]);
    el.innerHTML = `<div class="aviso">Só vai para quem <b>aceitou receber</b> e sempre com "responda SAIR". Quem não aceitou fica de fora sozinho.</div>
      <div class="fila topo-m">${reguas.map((r) => { const alvo = s.clientes.filter(SEG[r.seg]); const ok = alvo.filter((c) => c.aceita); return `<div class="card"><div class="aval-topo"><b>${esc(r.nome)}</b> ${chip(r.ativa ? 'ligada' : 'desligada', r.ativa ? 'verde' : 'cinza')} <span class="dica">${esc(r.quando)}</span><span class="esp"></span><label class="tg"><input type="checkbox" data-tg="${r.id}" ${r.ativa ? 'checked' : ''}><span></span></label></div>
        <p class="dica">Público agora: ${alvo.length} clientes · <b>${ok.length} aceitaram</b> · ${alvo.length - ok.length} ficam de fora · histórico: ${r.enviadas} enviadas, ${r.voltaram} voltaram (${pct(r.voltaram / Math.max(1, r.enviadas))})</p>
        <textarea rows="3" data-t="${r.id}">${esc(r.txt)}</textarea><div data-av="${r.id}"></div>
        <p class="dica">Prévia para ${esc(ok[0]?.nome || '—')}: "${esc((r.txt).replace('{nome}', (ok[0]?.nome || '').split(' ')[0]).replace('{prefere}', ok[0]?.prefere || ''))}"</p>
        <div class="linha-acoes fim"><button class="btn" data-sal="${r.id}">Salvar texto</button><button class="btn primario" data-env="${r.id}" ${ok.length ? '' : 'disabled'}>Enviar agora para ${ok.length}</button></div></div>`; }).join('')}</div>`;
    reguas.forEach((r) => avisosAoVivo(el.querySelector(`[data-t="${r.id}"]`), el.querySelector(`[data-av="${r.id}"]`)));
    el.querySelectorAll('[data-tg]').forEach((c) => (c.onchange = () => mudar((s) => { s.reguas.find((r) => r.id === c.dataset.tg).ativa = c.checked; }, c.checked ? 'Mensagem automática ligada' : 'Mensagem automática desligada')));
    el.querySelectorAll('[data-sal]').forEach((b) => (b.onclick = () => mudar((s) => { s.reguas.find((r) => r.id === b.dataset.sal).txt = el.querySelector(`[data-t="${b.dataset.sal}"]`).value; }, 'Texto salvo')));
    el.querySelectorAll('[data-env]').forEach((b) => (b.onclick = () => { const r = S().reguas.find((x) => x.id === b.dataset.env); const n = S().clientes.filter(SEG[r.seg]).filter((c) => c.aceita).length; const txt = el.querySelector(`[data-t="${r.id}"]`).value; confirmarAcao(`Enviar "${r.nome}"`, `${n} mensagens no WhatsApp, uma por pessoa, só para quem aceitou.`, `Enviar ${n}`, () => mudar((s) => { const x = s.reguas.find((y) => y.id === r.id); x.txt = txt; x.enviadas += n; s.aprovacoes++; registrarAviso(avisos(txt), 'Mensagem: ' + r.nome, 'seguir assim'); }, `${n} mensagens enviadas (simulado)`)); }));
  }

  B.mods1 = { hoje, conteudo, avaliacoes, atendimento, clientes };
  B.acoes = { responderAval, responderDirect, aprovarPeca, confirmarReserva };
  function textoSugestao(x) { return x.texto.replace('{cpr}', brl(C.trafego(x.camp).cpr)); }
  B.textoSugestao = textoSugestao;
})();
