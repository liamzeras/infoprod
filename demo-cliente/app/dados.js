// Dados fictícios da Brasa Burger (demo). Gerados de forma determinística: os números batem entre as telas.
// "Hoje" da demo: sexta, 19/03/2027, 18:40. Linha de base: 15/12/2026.
window.B = window.B || {};
(() => {
  let s = 20271903;
  const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const d = (y, m, dd, h = 12, mi = 0) => new Date(y, m - 1, dd, h, mi);
  const iso = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  const addDias = (dt, n) => { const x = new Date(dt); x.setDate(x.getDate() + n); return x; };

  const HOJE = d(2027, 3, 19, 18, 40);
  const BASE = d(2026, 12, 15);

  // ---- vendas do salão por dia (15/12 a 18/03), com sazonalidade, tendência e o combo de terça desde 05/01
  const porDia = [1500, 1850, 2050, 2450, 5150, 5850, 3600]; // seg..dom no início
  const vendas = [];
  for (let dt = new Date(BASE), i = 0; dt < d(2027, 3, 19); dt = addDias(dt, 1), i++) {
    const wd = (dt.getDay() + 6) % 7; // 0 = seg
    let v = porDia[wd] * (1 + 0.11 * i / 93);
    if (wd === 1 && dt >= d(2027, 1, 5)) v = 2350 + Math.min(1, (dt - d(2027, 1, 5)) / (60 * 864e5)) * 900; // terça do combo
    if (iso(dt) === '2026-12-24' || iso(dt) === '2026-12-25' || iso(dt) === '2027-01-01') v *= 0.35;
    if (iso(dt) === '2026-12-31') v = 9800; // réveillon com ingresso
    v *= 0.93 + rnd() * 0.14;
    vendas.push({ data: iso(dt), wd, valor: Math.round(v / 10) * 10, pedidos: Math.round(v / 61) });
  }
  // a terça desta semana (16/03) fechou em R$ 3.240 e a quarta em R$ 2.050
  const fix = { '2027-02-23': 2980, '2027-03-02': 3060, '2027-03-09': 3120, '2027-03-15': 1600, '2027-03-16': 3240, '2027-03-17': 2050, '2027-03-18': 2480 };
  for (const v of vendas) if (fix[v.data]) { v.valor = fix[v.data]; v.pedidos = Math.round(v.valor / 61); }

  // ---- cardápio (preço, custo, vendidos nos últimos 30 dias)
  const itens = [
    ['smash', 'Smash duplo', 'Burgers', 34, 12.5, 820], ['bacon', 'Brasa Bacon', 'Burgers', 42, 14, 410],
    ['classico', 'Clássico da brasa', 'Burgers', 32, 11, 520], ['cheddar', 'Cheddar melt', 'Burgers', 38, 13.5, 360],
    ['veggie', 'Veggie na brasa', 'Burgers', 36, 10, 95], ['costela', 'Costela 300 g', 'Burgers', 58, 29, 60],
    ['frango', 'Frango crocante', 'Burgers', 33, 11.8, 210], ['batata', 'Batata da casa', 'Acompanhamentos', 18, 4.2, 900],
    ['batatacb', 'Batata cheddar e bacon', 'Acompanhamentos', 26, 7.5, 600], ['onion', 'Onion rings', 'Acompanhamentos', 22, 6, 180],
    ['uni', 'Combo universitário (terça)', 'Combos', 39.9, 15.8, 284], ['chope', 'Chope 300 ml', 'Bebidas', 12, 4.2, 1450],
    ['shake', 'Milkshake', 'Sobremesas', 22, 7, 240], ['brownie', 'Brownie na chapa', 'Sobremesas', 18, 5, 130],
  ].map(([id, nome, cat, preco, custo, vendidos]) => ({ id, nome, cat, preco, custo, vendidos }));

  // ---- avaliações
  const nomes = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabi', 'Heitor', 'Isa', 'João', 'Karen', 'Léo', 'Marina', 'Nando', 'Olívia', 'Paulo', 'Rafa', 'Sofia', 'Tiago', 'Vera', 'Wesley', 'Yara', 'Caio', 'Duda', 'Igor', 'Lara', 'Mateus', 'Nina', 'Otávio', 'Pietra'];
  const sobren = 'ABCDFGLMNPRSTV';
  const nomeF = () => `${pick(nomes)} ${pick(sobren)}.`;
  const novas = [
    { id: 'av1', fonte: 'Google', nota: 5, quem: 'Marina T.', quando: d(2027, 3, 19, 13, 12), texto: 'Melhor smash da região. A crosta da carne é outro nível e o chope estava trincando.', rasc: ['Valeu, Marina! A crosta é culpa da chapa no talo. Hoje tem rock ao vivo às 21h, aparece!', 'Obrigado, Marina! Chapa quente e chope gelado: é a regra da casa. Volta logo.'] },
    { id: 'av2', fonte: 'Google', nota: 2, quem: 'Fernanda R.', quando: d(2027, 3, 18, 22, 40), texto: 'Hambúrguer ótimo, mas esperei 25 minutos na porta no sábado sem ninguém avisar nada.', rasc: ['Você tem razão, 25 minutos na porta é muito. A partir deste sábado tem senha na fila, sem ficar de pé esperando. Volta e chama a gente no WhatsApp.', 'Fernanda, sentimos muito pela espera. Já mudamos o sábado: senha na fila e aviso pelo WhatsApp quando a mesa estiver pronta.'], tipo: 'negativa justa' },
    { id: 'av3', fonte: 'iFood', nota: 4, quem: 'Cliente iFood', quando: d(2027, 3, 18, 21, 5), texto: 'Lanche chegou quente, batata um pouco murcha.', rasc: ['Obrigado pelo toque! Trocamos a embalagem da batata, ela deve chegar mais crocante no próximo pedido.'] },
    { id: 'av4', fonte: 'Google', nota: 5, quem: 'Diego L.', quando: d(2027, 3, 18, 15, 30), texto: 'Fui na terça do combo universitário, preço justo e atendimento rápido. O Léo é gente boa demais.', rasc: ['Valeu, Diego! Vamos contar pro Léo. Terça que vem o combo tá lá te esperando.'] },
    { id: 'av5', fonte: 'TripAdvisor', nota: 1, quem: 'viajante2027', quando: d(2027, 3, 17, 20, 10), texto: 'Lugar horrível, nunca mais. Pior hambúrguer da cidade.', rasc: ['Sentimos muito pela experiência. Pode nos contar o que aconteceu pelo WhatsApp? Queremos entender.'], tipo: 'sem detalhe (pode ser injusta)' },
    { id: 'av6', fonte: 'Google', nota: 5, quem: 'Pietra S.', quando: d(2027, 3, 17, 12, 0), texto: 'Fiz meu aniversário lá, mandaram mensagem antes e a sobremesa foi cortesia. Amei!', rasc: ['Que bom que você comemorou com a gente, Pietra! Parabéns de novo, volta sempre.'] },
    { id: 'av7', fonte: 'Google', nota: 4, quem: 'Caio M.', quando: d(2027, 3, 16, 23, 20), texto: 'Muito bom, só achei a música alta demais no show.', rasc: ['Valeu pelo retorno, Caio! Vamos conversar com a banda sobre o volume nas próximas sextas.'] },
  ];
  const textos5 = ['Smash perfeito e atendimento rápido.', 'Chope gelado e batata crocante, voltarei.', 'Show de sexta muito bom, lanche no ponto.', 'Melhor hambúrguer do bairro.', 'Equipe simpática, ambiente gostoso.', 'Brasa Bacon é absurdo de bom.'];
  const textos4 = ['Muito bom, só demorou um pouco.', 'Gostei, mas estava cheio.', 'Lanche ótimo, preço ok.'];
  const respondidas = [];
  for (let i = 0; i < 46; i++) {
    const nota = rnd() < 0.86 ? 5 : rnd() < 0.7 ? 4 : 3;
    const q = addDias(d(2027, 3, 16, 12), -Math.floor(i * 1.9) - 1);
    respondidas.push({ id: 'r' + i, fonte: rnd() < 0.78 ? 'Google' : rnd() < 0.8 ? 'iFood' : 'TripAdvisor', nota, quem: nomeF(), quando: q, texto: nota === 5 ? pick(textos5) : pick(textos4), resposta: nota === 5 ? 'Valeu! A brasa agradece. Volta logo.' : 'Obrigado pelo retorno, já estamos ajustando.', respondidaEm: addDias(q, 0), horas: Math.round(1 + rnd() * 5) });
  }
  const notaSemanal = [4.30, 4.31, 4.32, 4.34, 4.35, 4.37, 4.39, 4.41, 4.43, 4.45, 4.47, 4.48, 4.50, 4.50];
  const totalGoogle = 330;

  // ---- clientes e reservas
  const clientes = [];
  for (let i = 0; i < 168; i++) {
    const visitas = Math.max(1, Math.round(Math.pow(rnd(), 2.2) * 22));
    const ult = addDias(HOJE, -Math.floor(rnd() * (visitas > 6 ? 40 : 110)));
    const nasc = addDias(d(2027, 1, 1), Math.floor(rnd() * 365));
    clientes.push({ id: 'c' + i, nome: `${pick(nomes)} ${pick(['Almeida', 'Barros', 'Costa', 'Dias', 'Freitas', 'Gomes', 'Lima', 'Moura', 'Nunes', 'Pereira', 'Rocha', 'Souza', 'Teixeira', 'Vieira'])}`,
      tel: `(11) 95555-${String(1000 + i * 37 % 9000).padStart(4, '0')}`, visitas, ultima: iso(ult), aniversario: `${String(nasc.getMonth() + 1).padStart(2, '0')}-${String(nasc.getDate()).padStart(2, '0')}`,
      aceita: rnd() < 0.72, origem: pick(['Instagram', 'Instagram', 'Google', 'Google', 'indicação', 'iFood', 'passou na frente']), gasto: Math.round(visitas * (55 + rnd() * 30)), prefere: pick(['Smash duplo', 'Brasa Bacon', 'Clássico', 'Cheddar melt', 'Veggie', 'Combo universitário']) });
  }
  // aniversariantes desta semana garantidos
  [['Carla Nunes', '03-20'], ['Mateus Lima', '03-21'], ['Sofia Rocha', '03-22']].forEach(([n, a], i) => Object.assign(clientes[i], { nome: n, aniversario: a, aceita: true, visitas: 6 + i, ultima: '2027-02-27' }));
  const reservas = [
    { id: 'rs1', data: '2027-03-19', hora: '20:00', nome: 'Lucas Barros', pessoas: 12, tipo: 'mesa grande', origem: 'Direct', obs: 'show; perto do palco', status: 'confirmada' },
    { id: 'rs2', data: '2027-03-19', hora: '21:00', nome: 'Bia Costa', pessoas: 9, tipo: 'mesa grande', origem: 'Direct', obs: '', status: 'confirmada' },
    { id: 'rs3', data: '2027-03-19', hora: '20:30', nome: 'Rafa Moura', pessoas: 4, tipo: 'mesa', origem: 'WhatsApp', obs: '', status: 'confirmada' },
    { id: 'rs4', data: '2027-03-19', hora: '21:30', nome: 'Isa Freitas', pessoas: 6, tipo: 'aniversário', origem: 'WhatsApp', obs: 'sobremesa cortesia', status: 'confirmada' },
    { id: 'rs5', data: '2027-03-20', hora: '20:00', nome: 'Carla Nunes', pessoas: 6, tipo: 'aniversário', origem: 'régua de aniversário', obs: 'sobremesa cortesia', status: 'confirmada' },
    { id: 'rs6', data: '2027-03-20', hora: '19:30', nome: 'Gabi Souza', pessoas: 2, tipo: 'mesa', origem: 'Google', obs: '', status: 'confirmada' },
    { id: 'rs7', data: '2027-03-21', hora: '13:00', nome: 'Mateus Lima', pessoas: 10, tipo: 'aniversário', origem: 'régua de aniversário', obs: 'mesa comprida', status: 'confirmada' },
    { id: 'rs8', data: '2027-03-23', hora: '19:00', nome: 'República Toca', pessoas: 14, tipo: 'evento fechado', origem: 'Instagram', obs: 'combo universitário', status: 'a confirmar' },
    { id: 'rs9', data: '2027-03-26', hora: '21:00', nome: 'Paulo Dias', pessoas: 8, tipo: 'mesa grande', origem: 'Google', obs: 'Sexta-feira Santa, show', status: 'a confirmar' },
  ];

  // ---- conteúdo de março
  const C = (dia, canal, formato, tema, status, frente, extra = {}) => ({ id: 'p' + dia + formato.slice(0, 2) + tema.length, data: `2027-03-${String(dia).padStart(2, '0')}`, canal, formato, tema, status, frente, ...extra });
  const pecas = [
    C(1, 'Instagram', 'post', 'Agenda de shows de março', 'publicado', 'eventos', { alcance: 4120 }),
    C(2, 'Instagram', 'story', 'Terça do combo universitário', 'publicado', 'cardapio', { alcance: 1890 }),
    C(3, 'Instagram', 'reels', 'Acendendo a brasa às 17h', 'publicado', 'video', { alcance: 9840 }),
    C(5, 'Instagram', 'post', 'Sexta tem Trio Brasa', 'publicado', 'eventos', { alcance: 3610 }),
    C(6, 'Google', 'post', 'Horário de sábado até 1h', 'publicado', 'google', { alcance: 760 }),
    C(8, 'Instagram', 'carrossel', '5 jeitos de pedir seu smash', 'publicado', 'redacao', { alcance: 5230 }),
    C(9, 'Instagram', 'story', 'Terça do combo universitário', 'publicado', 'cardapio', { alcance: 2010 }),
    C(10, 'Instagram', 'reels', 'Queijo derretendo em 8 s', 'publicado', 'video', { alcance: 14200 }),
    C(12, 'Instagram', 'post', 'Sexta tem Banda Lúpulo', 'publicado', 'eventos', { alcance: 3980 }),
    C(13, 'WhatsApp', 'mensagem', 'Aniversariantes da semana', 'enviado', 'crm-funil', { alcance: 4 }),
    C(15, 'Instagram', 'post', 'Bastidores: a chapa às 17h', 'publicado', 'redacao', { alcance: 2870 }),
    C(16, 'Instagram', 'story', 'Terça do combo universitário', 'publicado', 'cardapio', { alcance: 2230 }),
    C(17, 'Instagram', 'post', 'Sexta tem rock na brasa', 'publicado', 'eventos', { alcance: 4460, legenda: 'Sexta tem rock na brasa. Os Fervura sobem às 21h; o chope já está gelado. Balde com 5 long necks por R$ 45 até as 22h, no salão. Reserva pelo WhatsApp (link na bio). Beba com moderação.' }),
    C(18, 'Instagram', 'reels', 'Smash em 3 minutos', 'publicado', 'video', { alcance: 11650, video: true }),
    C(19, 'Google', 'post', 'Hoje tem Os Fervura', 'publicado', 'google', { alcance: 410 }),
    C(19, 'Instagram', 'story', 'Show hoje 21h (3 stories)', 'publicado', 'eventos', { alcance: 2540 }),
    C(20, 'Instagram', 'story', 'Sábado: senha na fila', 'aprovação', 'redacao', { legenda: 'Sábado sem fila em pé: pegue sua senha na porta e a gente te chama no WhatsApp quando a mesa estiver pronta.' }),
    C(21, 'Instagram', 'post', 'Sexta-feira Santa tem show', 'aprovação', 'eventos', { legenda: 'Sexta-feira Santa (26/03) tem show na Brasa! Trio Brasa às 21h, cozinha até 1h. Chope em dobro até as 22h. Reserve pelo WhatsApp.', variacoes: ['A · palco iluminado', 'B · smash e chope', 'C · mesa cheia'], escolha: null }),
    C(23, 'Instagram', 'story', 'Terça do combo universitário', 'agendado', 'cardapio', { legenda: 'Terça é dia de universitário: smash + batata + refri por R$ 39,90 com carteirinha. Das 18h às 23h, no salão.' }),
    C(24, 'Instagram', 'post', 'Quarta do chope', 'rascunho', 'cardapio', { legenda: 'Quarta do chope: chope 300 ml a R$ 9 das 18h às 23h. Traz a galera!' }),
    C(24, 'Instagram', 'reels', 'O segredo da chapa', 'produção', 'video', {}),
    C(26, 'Instagram', 'story', 'Hoje tem show (Sexta-feira Santa)', 'ideia', 'eventos', {}),
    C(27, 'Instagram', 'carrossel', 'Monte seu combo de sábado', 'ideia', 'redacao', {}),
    C(28, 'Instagram', 'post', 'Páscoa: brownie na chapa', 'ideia', 'cardapio', {}),
    C(30, 'Instagram', 'story', 'Terça do combo universitário', 'ideia', 'cardapio', {}),
  ];

  // ---- atendimento
  const directs = [
    { id: 'dm1', canal: 'Instagram', quem: '@lu.barros', quando: d(2027, 3, 19, 18, 22), texto: 'Oi! Ainda tem mesa pra 4 hoje no show?', tipo: 'reserva', rasc: 'Oi! Tem sim, mesa para 4 às 21h30. Pode confirmar o nome? Te mando a confirmação aqui.' },
    { id: 'dm2', canal: 'Instagram', quem: '@gui_rock', quando: d(2027, 3, 19, 18, 5), texto: 'Que horas começa o show?', tipo: 'dúvida', rasc: 'Os Fervura sobem às 21h! Cozinha aberta até 1h.' },
    { id: 'dm3', canal: 'Facebook', quem: 'Cláudia V.', quando: d(2027, 3, 19, 17, 48), texto: 'Vocês têm opção sem glúten?', tipo: 'dúvida', rasc: 'Temos o pão sem glúten para qualquer burger (+R$ 4). A chapa é compartilhada; se for doença celíaca, fala com a gente antes que preparamos separado.' },
    { id: 'dm4', canal: 'Instagram', quem: '@mari.foods', quando: d(2027, 3, 19, 16, 30), texto: 'Oi! Sou criadora de conteúdo de comida da região (18 mil seguidores), topam uma parceria?', tipo: 'parceria', rasc: 'Oi, Mari! Topamos conversar. Te mando a proposta por aqui ainda hoje.' },
    { id: 'dm5', canal: 'Instagram', quem: '@ze.reclama', quando: d(2027, 3, 19, 15, 2), texto: 'Achei um cabelo no meu lanche ontem!!! Vou postar', tipo: 'crise', rasc: 'Sentimos muito, isso não pode acontecer. Pode nos mandar a foto e o número do pedido aqui no direct? Queremos resolver hoje: reembolso ou um novo lanche, como você preferir.' },
    { id: 'dm6', canal: 'Instagram', quem: '@aninha', quando: d(2027, 3, 19, 14, 10), texto: 'Amei o reels da chapa kkkk', tipo: 'elogio', rasc: 'Valeu, Aninha! A chapa agradece.' },
  ];
  const faq = [
    ['Horário', 'Seg a qui 18h às 23h · sex e sáb 18h à 1h · dom 12h às 22h.'],
    ['Reserva', 'Pelo WhatsApp, com nome, horário e número de pessoas. Mesa grande (8+) com 1 dia de antecedência.'],
    ['Sem glúten', 'Pão sem glúten em qualquer burger (+R$ 4). Chapa compartilhada: avisar em caso de doença celíaca.'],
    ['Aniversário', 'Sobremesa cortesia para o aniversariante com reserva.'],
    ['Pet', 'Pets são bem-vindos na área externa.'],
    ['Estacionamento', 'Rua com vagas; estacionamento conveniado a 50 m (R$ 12).'],
  ];
  const audios = [
    { id: 'au1', de: 'Sócio (Rafa)', quando: d(2027, 3, 19, 11, 2), dur: '1:48', resumo: 'Quer testar um burger de costela desfiada em abril e cardápio de mesa novo com QR. Pediu orçamento de gráfica para 30 cardápios.', tarefas: [['cardapio', 'Ficha e preço do burger de costela desfiada'], ['midias-fisicas', 'Cardápio de mesa novo com QR + 3 orçamentos de gráfica'], ['criacao', 'Foto do burger novo (pedir ao dono)']], status: 'novo' },
    { id: 'au2', de: 'Fornecedor de pão', quando: d(2027, 3, 18, 9, 40), dur: '0:52', resumo: 'Pão brioche sobe 6% em abril.', tarefas: [['financeiro', 'Recalcular margem dos burgers com o pão novo']], status: 'feito' },
  ];

  // ---- delivery (semanas até 14/03)
  const deliverySem = [152, 149, 158, 161, 155, 163, 167, 170, 168, 174, 176, 179, 181].map((p, i) => ({ semana: iso(addDias(d(2026, 12, 14), i * 7)), pedidos: p, ticket: 48 + i * 0.3, nota: +(4.6 + Math.min(0.1, i * 0.01)).toFixed(1), cancel: Math.max(1, 6 - Math.floor(i / 2)), tempo: 42 - Math.floor(i * 0.7) }));
  const acoesDelivery = [
    { id: 'ad1', texto: 'Pausa de 20 min no sábado às 20h (atrasos no pico)', status: 'aplicada' },
    { id: 'ad2', texto: 'Foto nova do Brasa Bacon (o mais lucrativo)', status: 'aplicada' },
    { id: 'ad3', texto: 'Combo família no domingo (2 burgers + batata grande + 2 refris)', status: 'proposta' },
  ];

  // ---- eventos e parcerias
  const eventos = [
    { id: 'ev1', data: '2027-03-19', nome: 'Os Fervura (rock nacional)', cap: 80, reservas: 58, ingressos: 0, couvert: 15, pacote: { post: 1, stories: 1, google: 1, whatsapp: 1, reels: 0, pagina: 1 }, status: 'hoje' },
    { id: 'ev2', data: '2027-03-26', nome: 'Trio Brasa · Sexta-feira Santa', cap: 80, reservas: 21, ingressos: 0, couvert: 15, pacote: { post: 0, stories: 0, google: 0, whatsapp: 0, reels: 0, pagina: 0 }, status: 'divulgação' },
    { id: 'ev3', data: '2027-04-02', nome: 'Noite do vinil', cap: 80, reservas: 4, ingressos: 0, couvert: 10, pacote: { post: 0, stories: 0, google: 0, whatsapp: 0, reels: 0, pagina: 0 }, status: 'planejado' },
    { id: 'ev4', data: '2027-03-12', nome: 'Banda Lúpulo', cap: 80, reservas: 72, ingressos: 0, couvert: 15, fat: 6380, status: 'realizado', pacote: { post: 1, stories: 1, google: 1, whatsapp: 1, reels: 1, pagina: 1 } },
  ];
  const parcerias = [
    { id: 'pa1', perfil: '@mari.foods', tipo: 'criadora de comida', seguidores: 18200, etapa: 'conversa', proposta: 'permuta: jantar para 2 + 1 reels e 3 stories, com #publi', alcance: null },
    { id: 'pa2', perfil: '@rolê.zonasul', tipo: 'agenda cultural', seguidores: 41000, etapa: 'fechado', proposta: 'R$ 250 por divulgação do show de sexta, #publi', alcance: 12800 },
    { id: 'pa3', perfil: 'Cervejaria Lúpulo Bravo', tipo: 'fornecedor local', seguidores: 9300, etapa: 'fechado', proposta: 'chope em dobro na Sexta-feira Santa; divulgação cruzada', alcance: 5100 },
    { id: 'pa4', perfil: 'Academia Bairro Fit', tipo: 'negócio do bairro', seguidores: 6100, etapa: 'proposta', proposta: '10% off para alunos às terças', alcance: null },
    { id: 'pa5', perfil: '@dicas.de.sp', tipo: 'criador', seguidores: 95000, etapa: 'descartado', proposta: 'pediu R$ 2.500 por post: fora do orçamento', alcance: null },
  ];

  // ---- tráfego (Meta Ads): campanhas e dias de março
  const campanhas = [
    { id: 'cp1', nome: 'Show de sexta · reservas', status: 'ativa', orc: 15, objetivo: 'mensagens', fat: 1.5 },
    { id: 'cp2', nome: 'Combo universitário · raio 3 km', status: 'ativa', orc: 10, objetivo: 'mensagens', fat: 0.55 },
    { id: 'cp3', nome: 'Aniversário na Brasa', status: 'ativa', orc: 6, objetivo: 'mensagens', fat: 1.9 },
    { id: 'cp4', nome: 'Delivery · bairro', status: 'pausada', orc: 8, objetivo: 'tráfego iFood', fat: 0.4 },
  ];
  const ads = [];
  for (let dia = 1; dia <= 18; dia++) for (const c of campanhas) {
    if (c.status === 'pausada' && dia > 6) continue;
    const g = c.orc * (0.9 + rnd() * 0.2);
    const conv = Math.round(g / (2.1 + rnd() * 1.5) * c.fat);
    ads.push({ data: `2027-03-${String(dia).padStart(2, '0')}`, camp: c.id, gasto: +g.toFixed(2), alcance: Math.round(g * (180 + rnd() * 60)), cliques: Math.round(g * (4 + rnd() * 2)), conversas: conv, reservas: c.id === 'cp4' ? 0 : (() => { const r = conv * (0.09 + rnd() * 0.03); return Math.floor(r) + (rnd() < r % 1 ? 1 : 0); })() });
  }
  const sugestoesTrafego = [
    { id: 'st1', camp: 'cp1', texto: 'Subir o orçamento do "Show de sexta" de R$ 15 para R$ 18/dia até domingo: custo por reserva {cpr}, abaixo da meta de R$ 30.', delta: 3, status: 'pendente' },
    { id: 'st2', camp: 'cp4', texto: 'Manter "Delivery · bairro" pausada: custo por pedido R$ 14, acima da margem do delivery.', delta: 0, status: 'pendente' },
    { id: 'st3', camp: 'cp2', texto: 'Trocar o público do combo para 18–26 anos em 2 km das faculdades (teste de 7 dias, mesmo orçamento).', delta: 0, status: 'pendente' },
  ];

  // ---- financeiro
  const verbaRetorno = [
    { id: 'vr1', data: '2027-01-05', acao: 'Combo universitário (terças)', canal: 'Instagram + Meta Ads', gasto: 600, retorno: 8400, como: 'cupom UNI' },
    { id: 'vr2', data: '2027-01-08', acao: 'Shows de sexta (impulsionar)', canal: 'Meta Ads', gasto: 1200, retorno: 4800, como: '"como nos conheceu?"' },
    { id: 'vr3', data: '2027-01-10', acao: 'Aniversários pelo WhatsApp', canal: 'WhatsApp', gasto: 0, retorno: 2100, como: 'reservas de aniversário' },
    { id: 'vr4', data: '2026-12-31', acao: 'Réveillon na Brasa', canal: 'Instagram + ingressos', gasto: 300, retorno: 3600, como: 'ingressos vendidos' },
    { id: 'vr5', data: '2027-01-20', acao: 'Embalagem nova da batata', canal: 'iFood', gasto: 240, retorno: null, como: 'reclamações 9 → 1' },
  ];
  const contas = [
    { id: 'ct1', venc: '2027-03-25', desc: 'Gráfica · 30 cardápios de mesa com QR', valor: 380, status: 'a pagar' },
    { id: 'ct2', venc: '2027-03-26', desc: 'Os Fervura · cachê (sexta 19/03)', valor: 900, status: 'a pagar' },
    { id: 'ct3', venc: '2027-04-05', desc: 'Meta Ads · fatura de fevereiro (cartão do dono)', valor: 912.6, status: 'a pagar' },
    { id: 'ct4', venc: '2027-03-10', desc: 'Fotógrafo · cardápio novo', valor: 450, status: 'pago' },
    { id: 'ct5', venc: '2027-03-12', desc: '@rolê.zonasul · divulgação #publi', valor: 250, status: 'pago' },
    { id: 'ct6', venc: '2027-03-15', desc: 'Canva Pro', valor: 35, status: 'pago' },
  ];

  // ---- inteligência (Sábio)
  const concorrentes = [
    { nome: 'Smash da Esquina', dist: '1,2 km', smash: 24.9, nota: 4.4, aval: 512, movimento: 'Lançou smash a R$ 24,90 (13/03)', sinal: 'amarelo' },
    { nome: 'Burguinho Gourmet', dist: '2,0 km', smash: 36, nota: 4.6, aval: 1210, movimento: 'Reels diários de montagem; 3 colabs no mês', sinal: 'verde' },
    { nome: 'Boteco do Zé', dist: '0,6 km', smash: 29, nota: 4.1, aval: 288, movimento: 'Show às sextas desde fevereiro', sinal: 'amarelo' },
    { nome: 'Hamburgueria 22', dist: '3,1 km', smash: 31, nota: 4.3, aval: 640, movimento: 'Promo de delivery 30% no iFood', sinal: 'verde' },
  ];
  const tendencias = [
    { t: 'Smash com crosta (close na chapa)', onde: 'Reels de comida da cidade', fase: 'subindo', usar: 'Reels "O segredo da chapa" (24/03)' },
    { t: 'Senha na fila pelo WhatsApp', onde: 'Bares do bairro', fase: 'novo', usar: 'Story de sábado (20/03)' },
    { t: 'Chope em dobro no feriado', onde: 'Bares com música', fase: 'sazonal', usar: 'Post da Sexta-feira Santa' },
  ];

  // ---- configurações
  const conexoes = [
    ['google-meu-negocio', 'Google Meu Negócio', 'Avaliações, horário, posts', 'conectado'], ['instagram', 'Instagram e Facebook', 'Posts, stories, directs, comentários', 'conectado'],
    ['whatsapp', 'WhatsApp Business', 'Reservas, réguas, lista de quem aceitou', 'conectado'], ['ifood', 'iFood (pelo navegador)', 'Avaliações, cardápio, relatório', 'reconectar'],
    ['meta-ads', 'Meta Ads', 'Campanhas e relatórios', 'conectado'], ['canva', 'Canva', 'Modelos da casa', 'conectado'],
    ['muse', 'Muse (Meta AI)', 'Imagens das peças', 'conectado'], ['tripadvisor', 'TripAdvisor (pelo navegador)', 'Avaliações', 'conectado'],
    ['planilhas', 'Planilhas Google', 'Caixa e vendas por item', 'conectado'], ['drive', 'Google Drive', 'Fotos e peças', 'conectado'],
    ['deepgram', 'Transcrição de áudio', 'Áudios e vídeos', 'conectado'], ['ingressos', 'Venda de ingressos', 'Eventos com ingresso', 'conectado'],
    ['email', 'E-mail marketing', 'Quem prefere e-mail', 'conectado'], ['ga4', 'Google Analytics', 'Página da casa', 'conectado'],
    ['navegador', 'Claude in Chrome', 'Telas sem conector', 'conectado'], ['celular', 'Celular e voz', 'Pedidos por áudio', 'conectado'],
  ].map(([id, nome, para, status]) => ({ id, nome, para, status, testado: status === 'conectado' ? '19/03 08:00' : '19/03 08:00 (sessão expirou)' }));
  const rotinas = [
    ['bom-dia', 'Bom dia', 'dias úteis, 8h', true, '19/03 08:00'], ['avaliacoes', 'Avaliações novas', 'todo dia, 10h', true, '19/03 10:00'],
    ['pauta', 'Pauta da semana', 'segunda, 9h', true, '15/03 09:00'], ['dia-fraco', 'Promoção do dia fraco', 'quinta, 15h', true, '18/03 15:00'],
    ['aniversarios', 'Aniversários e reservas', 'todo dia, 9h', true, '19/03 09:00'], ['tendencias', 'Tendências da semana', 'sábado, 11h', true, '13/03 11:00'],
    ['relatorio', 'Relatório da semana', 'domingo, 20h', true, '14/03 20:00'], ['trafego', 'Revisão de tráfego', 'terça e quinta, 10h', true, '18/03 10:00'],
    ['mes', 'Abrir o mês', 'dia 20, 9h', true, '20/02 09:00'], ['contas', 'Contas da semana', 'segunda, 8h', false, '—'],
  ].map(([id, nome, quando, ativa, ultima]) => ({ id, nome, quando, ativa, ultima }));
  const avisosLog = [
    { data: '2027-03-18', aviso: 'Bebida + preço', peca: 'Quarta do chope', escolha: 'ajustar' },
    { data: '2027-03-16', aviso: 'Bebida + preço + parceria', peca: 'Post do show (19/03)', escolha: 'ajustar' },
    { data: '2027-03-04', aviso: 'Lista de clientes', peca: 'Mensagem de aniversário', escolha: 'ajustar' },
    { data: '2027-02-20', aviso: 'Sorteio', peca: 'Comente e ganhe (proposta)', escolha: 'consultar antes' },
    { data: '2027-02-11', aviso: 'Parceria', peca: '@rolê.zonasul', escolha: 'ajustar' },
    { data: '2027-01-28', aviso: 'Preço', peca: 'Combo universitário', escolha: 'seguir assim' },
  ];
  const aprendizados = [
    ['2027-03-12', 'Nunca usar "gourmet" nem "artesanal" (dono corrigiu 2x).'],
    ['2027-02-27', 'Legenda de reels: no máximo 2 linhas e sem ponto final.'],
    ['2027-02-14', 'Resposta de avaliação negativa: dizer o que mudou, nunca só pedir desculpa.'],
    ['2027-01-30', 'Foto do Muse só com fumaça e queijo; sem pessoas.'],
    ['2027-01-15', 'Terça: falar "universitário", não "estudante".'],
  ];
  const equipe = [
    { nome: 'Léo', funcao: 'garçom', trilha: 5, de: 5, pedeAvaliacao: 31 }, { nome: 'Duda', funcao: 'garçonete', trilha: 4, de: 5, pedeAvaliacao: 24 },
    { nome: 'Igor', funcao: 'caixa', trilha: 3, de: 5, pedeAvaliacao: 12 }, { nome: 'Nina', funcao: 'atendimento WhatsApp', trilha: 5, de: 5, pedeAvaliacao: 0 },
    { nome: 'Otávio', funcao: 'garçom (novo)', trilha: 1, de: 5, pedeAvaliacao: 2 },
  ];
  const linhaBase = { nota: 4.3, aval: 212, terca: 1850, ifoodMes: 640, reservasMes: 18, horas: 10, seguidores: 3900, respostaHoras: 144 };

  B.dados = { HOJE, BASE, vendas, itens, novas, respondidas, notaSemanal, totalGoogle, clientes, reservas, pecas, directs, faq, audios, deliverySem, acoesDelivery, eventos, parcerias, campanhas, ads, sugestoesTrafego, verbaRetorno, contas, concorrentes, tendencias, conexoes, rotinas, avisosLog, aprendizados, equipe, linhaBase };
  B.util = { iso, addDias, d };
})();
