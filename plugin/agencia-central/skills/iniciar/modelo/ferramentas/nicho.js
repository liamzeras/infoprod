#!/usr/bin/env node
// Onboarding por ramo: a Central já chega sabendo o típico de cada ramo (pesquisa do Sábio em
// sabio/nichos/<ramo>.md e dados/nichos.json) e o dono só confirma, em vez de responder tudo.
//
//   node ferramentas/nicho.js lista
//   node ferramentas/nicho.js detectar "<como o dono descreve a casa>"
//   node ferramentas/nicho.js <ramo> [--json]                 cartão: o que presumo, perguntas do ramo, frentes, datas
//   node ferramentas/nicho.js <ramo> --aplicar [--casa x] [--sem a,b] [--mais c,d] [--desde AAAA-MM-DD]
//        grava o ramo e as frentes ativas em dados/agencia.json (no perfil agência, só sugere as frentes do cliente), a seção "Ramo" no marca.md, as datas
//        do ramo dos próximos 12 meses no calendario.csv (status "ideia") e o voto em votos.md.
//        Rodar só depois do sim do dono no cartão.
'use strict';
const fs = require('fs');
const path = require('path');
const { RAIZ, lerCsv, gravarCsv, args, casa: acharCasa, lerJson, iso } = require('./comum');

function erro(m) { console.error('Erro: ' + m); process.exit(1); }
const N = lerJson(path.join(RAIZ, 'dados', 'nichos.json'), null);
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Palavras que o dono costuma usar para cada ramo (a ordem importa: o mais específico primeiro).
const PISTAS = [
  ['japones', /japon|sushi|temaki|sashimi|poke|niguiri|oriental|lamen|ramen/],
  ['pizzaria', /pizza/],
  ['hamburgueria', /hamburg|burger|burguer|smash|lanchonete/],
  ['cervejaria', /cervej|chope|chopp|choperia|brewpub|taproom|beer/],
  ['casa-de-shows', /casa de show|\bshows?\b|balada|boate|casa noturna|\bclub\b|danceteria/, /pagode|samba|forro|sertanej|ao vivo/],
  ['cafeteria', /cafeteria|cafe\b|coffee|brunch|espresso/],
  ['padaria', /padaria|panificadora|confeitaria|paes|pao\b/],
  ['doceria', /acai|sorvet|gelato|doceria|doces|brigadeir|chocolat|bolo/],
  ['delivery', /dark kitchen|cozinha fantasma|marmit|so delivery|apenas delivery|so entrega/],
  ['bar', /\bbar\b|boteco|buteco|botequim|petisc|drink|coquetel|pub\b|wine bar/],
  ['restaurante', /restaurante|almoco|executivo|self[- ]?service|por quilo|kilo|prato feito|\bpf\b|cantina|churrasc|bistro|frutos do mar/],
];

function detectar(texto) {
  const t = norm(texto);
  // forte = palavra que define o ramo; fraca (música ao vivo) só entra como segundo ramo
  const fortes = PISTAS.filter(([, rx]) => rx.test(t)).map(([id]) => id);
  const fracas = PISTAS.filter(([id, , fraca]) => fraca && fraca.test(t) && !fortes.includes(id)).map(([id]) => id);
  return [...fortes, ...fracas].filter((id) => !N || N.nichos[id]);
}

// "05-28" -> próxima ocorrência; "2º dom. de maio" -> n-ésimo domingo; o resto fica sem dia fixo.
const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
function proxima(dataTxt, desde) {
  const t = norm(dataTxt).trim();
  const d0 = new Date(desde + 'T12:00:00Z');
  let m = /^(\d{1,2})[-/](\d{1,2})$/.exec(t);
  if (m) {
    const [mm, dd] = t.includes('/') ? [+m[2], +m[1]] : [+m[1], +m[2]];
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
    let d = new Date(Date.UTC(d0.getUTCFullYear(), mm - 1, dd, 12));
    if (d < d0) d = new Date(Date.UTC(d0.getUTCFullYear() + 1, mm - 1, dd, 12));
    return iso(d.getTime());
  }
  m = /(\d)\s*[ºo°]?\s*(?:dom|domingo)\w*\.?\s+de\s+([a-z]+)/.exec(t);
  if (m) {
    const mes = MESES.findIndex((x) => x.startsWith(m[2].slice(0, 3)));
    if (mes < 0) return null;
    for (const ano of [d0.getUTCFullYear(), d0.getUTCFullYear() + 1]) {
      const d = new Date(Date.UTC(ano, mes, 1, 12));
      while (d.getUTCDay() !== 0) d.setUTCDate(d.getUTCDate() + 1);
      d.setUTCDate(d.getUTCDate() + 7 * (+m[1] - 1));
      if (d >= d0) return iso(d.getTime());
    }
  }
  return null;
}

function cartao(id, n, desde) {
  const L = [];
  L.push(`Ramo: ${n.nome} (pesquisa do Sábio em ${N.pesquisado_em}; detalhes e fontes em sabio/nichos/${id}.md)`, '');
  if ((n.presumir || []).length) { L.push('Já presumo, confirme com sim ou não:'); n.presumir.forEach((p, i) => L.push(`  ${i + 1}. ${p}`)); L.push(''); }
  if ((n.perguntas || []).length) { L.push('Só para o seu ramo:'); n.perguntas.forEach((p) => L.push(`  - ${p}`)); L.push(''); }
  L.push(`Frentes que ligo primeiro: ${(n.frentes_ligar || []).join(', ')}`);
  if ((n.frentes_desligar || []).length) L.push(`Deixo desligadas por enquanto: ${n.frentes_desligar.join(', ')}`);
  if (n.dia_fraco_tipico) L.push(`Dia fraco típico: ${n.dia_fraco_tipico}`);
  if ((n.ofertas_dia_fraco || []).length) L.push(`Ofertas que costumam resolver: ${n.ofertas_dia_fraco.slice(0, 3).join(' · ')}`);
  const datas = (n.datas || []).map((d) => ({ ...d, quando: proxima(d.data, desde) })).filter((d) => d.quando).sort((a, b) => a.quando.localeCompare(b.quando));
  if (datas.length) L.push(`Próximas datas do ramo: ${datas.slice(0, 5).map((d) => `${d.quando.slice(8, 10)}/${d.quando.slice(5, 7)} ${d.nome}`).join(' · ')}`);
  if ((n.pilares || []).length) L.push(`Pilares de conteúdo: ${n.pilares.join(' · ')}`);
  if ((n.kpis || []).length) L.push(`Números para acompanhar: ${n.kpis.join(' · ')}`);
  if ((n.avisos || []).length) { L.push('', 'Avisos do ramo (o Claude orienta; a decisão é do dono):'); n.avisos.forEach((a) => L.push(`  - ${a}`)); }
  return L.join('\n');
}

function secaoMarca(id, n, desde) {
  const datas = (n.datas || []).map((d) => ({ ...d, quando: proxima(d.data, desde) }));
  const L = [`## Ramo: ${n.nome} (pesquisa do Sábio, ${N.pesquisado_em})`, '',
    `> Ponto de partida do ramo, confirmado pelo dono no onboarding. O que a casa mostrar com números vale mais. Fontes: \`sabio/nichos/${id}.md\`.`, ''];
  if (n.dia_fraco_tipico) L.push(`- **Dia fraco típico:** ${n.dia_fraco_tipico}`);
  if ((n.ofertas_dia_fraco || []).length) L.push(`- **Ofertas para o dia fraco:** ${n.ofertas_dia_fraco.join('; ')}`);
  if ((n.pilares || []).length) L.push(`- **Pilares de conteúdo:** ${n.pilares.join(' · ')}`);
  if ((n.kpis || []).length) L.push(`- **Números para acompanhar:** ${n.kpis.join(' · ')}`);
  if (datas.length) L.push(`- **Datas do ramo:** ${datas.map((d) => `${d.nome} (${d.quando ? d.quando.slice(8, 10) + '/' + d.quando.slice(5, 7) : d.data})`).join(' · ')}`);
  if ((n.avisos || []).length) L.push(`- **Avisos do ramo:** ${n.avisos.join(' · ')}`);
  if ((n.erros_comuns || []).length) L.push(`- **Erros comuns a evitar:** ${n.erros_comuns.join(' · ')}`);
  return L.join('\n') + '\n';
}

function aplicar(id, n, a) {
  let c;
  try { c = acharCasa(a.casa); } catch (e) { erro(e.message); }
  const desde = typeof a.desde === 'string' ? a.desde : iso(Date.now());
  const frentes = lerJson(path.join(RAIZ, 'dados', 'frentes.json'), { frentes: [] }).frentes.map((f) => f.id);
  const lista = (s) => (typeof s === 'string' ? s.split(',').map((x) => x.trim()).filter(Boolean) : []);
  const sem = lista(a.sem), mais = lista(a.mais);
  for (const f of [...sem, ...mais]) if (!frentes.includes(f)) erro(`frente desconhecida: ${f} (veja dados/frentes.json)`);
  const ativas = [...new Set([...(n.frentes_ligar || []).filter((f) => frentes.includes(f)), ...mais])].filter((f) => !sem.includes(f));

  // 1. agencia.json: ramo e frentes ativas
  const agArq = path.join(RAIZ, 'dados', 'agencia.json');
  const ag = lerJson(agArq, {});
  const antes = ag.frentes_ativas || [];
  // Perfil agência: as frentes ativas são da agência inteira; o ramo é só deste cliente (marca.md).
  const agencia = ag.perfil === 'agencia';
  if (!agencia) {
    ag.ramo = id;
    ag.frentes_ativas = ativas;
    fs.writeFileSync(agArq, JSON.stringify(ag, null, 2) + '\n');
  }

  // 2. marca.md: seção do ramo (substitui a anterior, se houver)
  const mArq = path.join(RAIZ, 'clientes', c, 'marca.md');
  if (fs.existsSync(mArq)) {
    let t = fs.readFileSync(mArq, 'utf8').replace(/\r\n/g, '\n');
    t = t.replace(/\n## Ramo:[\s\S]*?(?=\n## |$)/, '\n');
    fs.writeFileSync(mArq, t.replace(/\n*$/, '\n\n') + secaoMarca(id, n, desde));
  }

  // 3. calendario.csv: datas do ramo nos próximos 12 meses, como ideia (sem duplicar)
  const cArq = path.join(RAIZ, 'clientes', c, 'calendario.csv');
  const cal = lerCsv(cArq) || { cabecalho: ['data', 'canal', 'formato', 'pilar', 'tema', 'frente', 'status', 'link'], linhas: [] };
  const cab = cal.cabecalho.length ? cal.cabecalho : ['data', 'canal', 'formato', 'pilar', 'tema', 'frente', 'status', 'link'];
  const limite = iso(new Date(desde + 'T12:00:00Z').getTime() + 365 * 86400000);
  let novas = 0;
  for (const d of n.datas || []) {
    const q = proxima(d.data, desde);
    if (!q || q > limite) continue;
    const tema = `${d.nome} (data do ramo${/mem[oó]ria/i.test(d.fonte || '') ? ', a confirmar' : ''})`;
    if (cal.linhas.some((l) => l.data === q && l.tema === tema)) continue;
    cal.linhas.push({ data: q, canal: 'instagram', formato: '', pilar: 'data', tema, frente: 'planejamento', status: 'ideia', link: '' });
    novas++;
  }
  cal.linhas.sort((x, y) => String(x.data).localeCompare(String(y.data)));
  gravarCsv(cArq, cab, cal.linhas);

  // 4. voto
  const vArq = path.join(RAIZ, '.claude', 'central', 'votos.md');
  if (fs.existsSync(vArq)) fs.appendFileSync(vArq, `| ${iso(Date.now())} | Ramo ${n.nome}${agencia ? ' (' + c + ')' : ''}: frentes ${agencia ? 'sugeridas' : 'ativas'} ${ativas.join(', ')} | ligar as do ramo / ajustar | ${sem.length || mais.length ? 'ajustar' : 'ligar as do ramo'} | onboarding |\n`);

  console.log(`Ramo ${n.nome} aplicado em ${c}:`);
  if (agencia) console.log(`  perfil agência: as frentes da agência não mudaram. Frentes sugeridas para este cliente: ${ativas.join(', ')} (marque em "Serviços contratados" do marca.md)`);
  else console.log(`  frentes ativas: ${ativas.join(', ')}${antes.length ? ` (antes: ${antes.join(', ')})` : ''}`);
  console.log(`  marca.md: seção "Ramo" ${fs.existsSync(mArq) ? 'gravada' : 'não gravada (sem marca.md)'}`);
  console.log(`  calendario.csv: ${novas} data(s) do ramo como ideia nos próximos 12 meses`);
}

function main() {
  const a = args();
  const [cmd, ...resto] = a._;
  if (!N || !N.nichos) erro('dados/nichos.json ausente: rode a pesquisa de ramos do Sábio ou reinstale o plugin');
  if (!cmd || cmd === 'lista') {
    console.log(`Ramos pesquisados (${N.pesquisado_em}):`);
    for (const [id, n] of Object.entries(N.nichos)) console.log(`  ${id.padEnd(14)} ${n.nome}`);
    return;
  }
  if (cmd === 'detectar') {
    const achou = detectar(resto.join(' '));
    if (a.json) { console.log(JSON.stringify(achou)); return; }
    if (!achou.length) { console.log('Não reconheci o ramo. Mostre a lista ("nicho.js lista") e pergunte qual é o mais perto.'); return; }
    console.log(`Ramo provável: ${achou[0]} (${N.nichos[achou[0]].nome})${achou.length > 1 ? `; também lembra: ${achou.slice(1).map((x) => N.nichos[x].nome).join(', ')}` : ''}`);
    return;
  }
  const n = N.nichos[cmd];
  if (!n) erro(`ramo desconhecido: ${cmd}. Use "nicho.js lista"`);
  if (a.aplicar) return aplicar(cmd, n, a);
  if (a.json) { console.log(JSON.stringify({ id: cmd, ...n }, null, 2)); return; }
  console.log(cartao(cmd, n, typeof a.desde === 'string' ? a.desde : iso(Date.now())));
}

main();
