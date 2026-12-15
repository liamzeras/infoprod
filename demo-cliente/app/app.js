// Casca do app: menu lateral, barra "Pedir à Central" (texto ou voz simulada), badges.
(() => {
  const { esc, ic, toast, modal } = B;
  const m1 = B.mods1, m2 = B.mods2;
  B.MODULOS = [m1.hoje, m1.conteudo, m1.avaliacoes, m1.atendimento, m1.clientes, m2.cardapio, m2.delivery, m2.eventos, m2.trafego, m2.financeiro, m2.relatorios, m2.sabio, m2.equipe, m2.central];
  const GRUPOS = [['hoje'], ['conteudo', 'avaliacoes', 'atendimento', 'clientes'], ['cardapio', 'delivery', 'eventos', 'trafego'], ['financeiro', 'relatorios', 'sabio', 'equipe'], ['central']];

  document.getElementById('app').innerHTML = `
  <div class="faixa-demo">Simulação · casa e dados fictícios · nada é enviado ou publicado <button type="button" id="faixa-rst">Restaurar</button></div>
  <div class="shell">
    <aside class="lateral" id="lateral">
      <div class="marca"><span class="selo">BB</span><div><b>Brasa Burger</b><small>Central de marketing</small></div><button class="icone fechar-menu" id="fecha" aria-label="Fechar menu">${ic('x')}</button></div>
      <nav class="nav" aria-label="Módulos">${GRUPOS.map((g) => `<div class="grupo">${g.map((id) => { const m = B.MODULOS.find((x) => x.id === id); return `<a href="#${m.id}" data-mod="${m.id}">${ic(m.icone)}<span>${esc(m.nome)}</span><b class="badge" hidden></b></a>`; }).join('')}</div>`).join('')}</nav>
      <div class="rodape"><span class="ok-dot"></span> <span id="conex-ok"></span><br><span class="dica-l">Dono: Rafa e sócio · plano Casa</span></div>
    </aside>
    <main class="principal">
      <div class="barra">
        <button class="icone menu-btn" id="menu" aria-label="Abrir menu">${ic('menu', 22)}</button>
        <form class="pedir" id="pedir" autocomplete="off"><input id="pedido" placeholder="Pedir à Central: &quot;responde as avaliações&quot;, &quot;como foi a semana?&quot;…" aria-label="Pedir à Central"><button type="button" class="icone mic" id="mic" aria-label="Falar (simulado)">${ic('mic', 20)}</button><button class="btn primario" type="submit">Pedir</button></form>
      </div>
      <header class="topo"><h1 id="titulo"></h1><p class="sub" id="sub"></p><nav class="abas" id="abas"></nav></header>
      <section class="conteudo" id="conteudo"></section>
    </main>
  </div>`;

  // badges do menu
  B.badges = () => {
    const p = B.calc.pendentes();
    const n = { conteudo: p.pecas.length, avaliacoes: p.avaliacoes.length, atendimento: p.directs.length + p.audios.length, clientes: p.reservas.length, trafego: p.trafego.length, delivery: p.delivery.length, central: p.conexoes.length };
    n.hoje = Object.values(p).reduce((a, x) => a + x.length, 0);
    const cx = B.S.conexoes; document.getElementById('conex-ok').textContent = `${cx.filter((c) => c.status === 'conectado').length} de ${cx.length} conexões ok`;
    document.querySelectorAll('.nav a').forEach((a) => { const b = a.querySelector('.badge'); const v = n[a.dataset.mod] || 0; b.hidden = !v; b.textContent = v; });
    document.querySelectorAll('#abas .bd').forEach((x) => { if (x.textContent === '0' || x.textContent === '') x.hidden = true; });
  };

  // "Pedir à Central": entende pedidos comuns e leva à tela certa (Operador por texto ou voz)
  const INTENCOES = [
    [/avalia/i, '#avaliacoes', 'Abri as avaliações. As de 4 e 5 estrelas dá para aprovar de uma vez.'],
    [/semana|resultado|como foi|relat/i, '#relatorios', 'Aqui está a semana. Dá para copiar a visão e colar no Claude.'],
    [/reserva/i, '#clientes-reservas', 'Reservas abertas.'],
    [/anivers|sumid|mensagem para|whatsapp para/i, '#clientes-reguas', 'Mensagens automáticas: só vão para quem aceitou.'],
    [/promo|dia fraco|segunda|combo/i, '#cardapio-fraco', 'Montei a promo do dia mais fraco. Confere o texto e os avisos.'],
    [/an[uú]ncio|tr[aá]fego|campanha|piloto/i, '#trafego-piloto', 'O Piloto tem sugestões esperando você.'],
    [/reels|v[ií]deo|corta/i, '#conteudo-video', 'Trechos sugeridos do último bruto. Escolha e corte.'],
    [/show|evento|banda/i, '#eventos', 'Agenda de shows e o pacote de divulgação de cada um.'],
    [/parceri|influenc/i, '#eventos-parcerias', 'Parcerias em andamento.'],
    [/pagar|conta|verba|gastei|retorno/i, '#financeiro', 'Verba × retorno e contas.'],
    [/concorr|tend[eê]n|esquina/i, '#sabio', 'O Sábio responde com os seus números.'],
    [/equipe|treino|aula|gar[cç]om/i, '#equipe', 'Trilha da equipe com o Professor.'],
    [/pre[cç]o|margem|card[aá]pio|lucro/i, '#cardapio', 'Itens e margem. Clique num item para simular preço.'],
    [/ifood|delivery/i, '#delivery', 'Painel do delivery.'],
    [/direct|coment|inbox|mensagens/i, '#atendimento', 'Caixa de entrada com rascunhos prontos.'],
    [/conex|login|reconect/i, '#central-conexoes', 'Conexões. Reconectar é com você.'],
    [/plano|abril|m[eê]s que vem/i, '#conteudo-plano', 'Plano de abril para votar.'],
  ];
  const CRIAR = /^(cria|faz|fa[cç]a|monta|escreve|prepara)\b.*(post|story|stories|legenda|arte|carrossel)/i;
  function pedir(txt) {
    txt = txt.trim(); if (!txt) return;
    if (CRIAR.test(txt)) {
      location.hash = '#conteudo-criar';
      setTimeout(() => { const t = document.getElementById('tema'); if (t) { t.value = txt.replace(/^(cria|faz|fa[cç]a|monta|escreve|prepara)\s+(um|uma)?\s*(post|story|stories|legenda|arte|carrossel)\s*(pra|para|sobre|da|do)?\s*/i, '').replace(/^./, (c) => c.toUpperCase()) || 'Peça nova'; const f = document.getElementById('fmt'); const m = txt.match(/post|story|carrossel|reels/i); if (f && m) f.value = m[0].toLowerCase(); document.getElementById('gerar')?.click(); } }, 60);
      return toast('Abri a criação com o seu pedido; o resultado já está na tela');
    }
    const it = INTENCOES.find(([rx]) => rx.test(txt));
    if (it) { location.hash = it[1]; return toast(it[2]); }
    B.mudar(() => B.tarefa(B.frenteDe(txt), txt), `Anotado no quadro da Central (frente: ${B.frenteDe(txt)})`);
  }
  document.getElementById('pedir').onsubmit = (e) => { e.preventDefault(); const i = document.getElementById('pedido'); pedir(i.value); i.value = ''; };
  document.getElementById('mic').onclick = () => {
    const frases = ['cria um story pra Sexta-feira Santa com chope em dobro', 'como foi a semana?', 'responde as avaliações boas'];
    const f = frases[(B._mic = ((B._mic ?? -1) + 1) % frases.length)];
    const m = modal('Ouvindo…', `<div class="onda"><i></i><i></i><i></i><i></i><i></i></div><p class="dica" id="st">fale o pedido (simulado)</p>`, null, 420);
    setTimeout(() => { const s = m.el.querySelector('#st'); if (s) s.innerHTML = `transcrito: <b>"${esc(f)}"</b>`; }, 1100);
    setTimeout(() => { m.fechar(); pedir(f); }, 2100);
  };

  document.getElementById('menu').onclick = () => document.body.classList.add('menu-aberto');
  document.getElementById('fecha').onclick = () => document.body.classList.remove('menu-aberto');
  // Menu aberto no celular: o toque fora só fecha o menu (não aciona o que está por baixo).
  document.addEventListener('click', (e) => {
    if (!document.body.classList.contains('menu-aberto') || e.target.closest('.lateral') || e.target.closest('#menu')) return;
    e.preventDefault(); e.stopPropagation();
    document.body.classList.remove('menu-aberto');
  }, true);
  document.getElementById('faixa-rst').onclick = () => B.confirmarAcao('Restaurar a demo', 'Apaga o que você fez aqui e volta ao estado inicial.', 'Restaurar', B.restaurar);
  document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.kpi.clic')) { e.preventDefault(); e.target.click(); } });

  const rotaOrig = B.rota;
  window.addEventListener('hashchange', () => setTimeout(B.badges, 0));
  rotaOrig();
  B.badges();
})();
