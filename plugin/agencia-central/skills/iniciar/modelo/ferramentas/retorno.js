#!/usr/bin/env node
// Verba × retorno: liga cada reserva do livro da casa à campanha que a trouxe e mostra o custo por
// reserva DE VERDADE, não o "resultado" que o Gerenciador de Anúncios conta. Portado do ADM da Lista
// Limpa (atribuição dos contratos fechados às campanhas; métrica que manda = custo por fechado).
//
//   node ferramentas/retorno.js [--casa x] [--mes AAAA-MM] [--ticket 62] [--json] [--gravar]
//
// Lê clientes/<casa>/reservas.csv (data, pessoas, origem e, se houver, criada, campanha,
// compareceu, valor), clientes/<casa>/trafego/campanhas.csv (gasto por dia), trafego/piloto.json
// (campanha principal) e dados/verba-retorno.csv (ações fora dos anúncios: cupom, flyer, parceria).
//
// Atribuição de cada reserva, nesta ordem (a mesma do ADM):
//   1. manual   coluna "campanha" preenchida (id ou nome; "organico" = não veio de anúncio)
//   2. clique   a origem cita a campanha (ex.: "anúncio c1", link ou cupom próprio da campanha)
//   3. período  origem de anúncio e só UMA campanha gastou nos 21 dias antes da reserva
//   4. padrão   origem de anúncio, várias gastando: vai para a principal do piloto.json
//   sem campanha: origem de anúncio, várias gastando e sem principal (sinal para separar links ou cupons)
// --gravar: escreve clientes/<casa>/relatorios/retorno-AAAA-MM.md. Nada sai da pasta.
'use strict';
const fs = require('fs');
const path = require('path');
const { RAIZ, lerCsv, args, casa: acharCasa, lerJson, num, reais, dia, iso, DIA } = require('./comum');

const JANELA = 21;
const DE_ANUNCIO = /an[uú]ncio|\bads?\b|patrocinad|tr[aá]fego|impulsion|meta ads|facebook ads|instagram ads/i;
const ORGANICO = /^(org[aâ]nico|organico|nao|não|-)$/i;
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function erro(m) { console.error('Erro: ' + m); process.exit(1); }

function ticketDaMarca(c) {
  const f = path.join(RAIZ, 'clientes', c, 'marca.md');
  if (!fs.existsSync(f)) return null;
  const m = fs.readFileSync(f, 'utf8').match(/Ticket m[eé]dio[^\n]*?R\$\s*([\d.,]+)/i);
  return m ? num(m[1]) : null;
}

function main() {
  const a = args();
  let c;
  try { c = acharCasa(a.casa); } catch (e) { erro(e.message); }
  const base = path.join(RAIZ, 'clientes', c);
  const res = lerCsv(path.join(base, 'reservas.csv'));
  const camp = lerCsv(path.join(base, 'trafego', 'campanhas.csv'));
  const piloto = lerJson(path.join(base, 'trafego', 'piloto.json'), {});
  const acoes = lerCsv(path.join(RAIZ, 'dados', 'verba-retorno.csv'));
  const reservas = (res && res.linhas) || [];
  const gastos = ((camp && camp.linhas) || []).filter((l) => dia(l.data) != null);

  // mês: o pedido, ou o do último dado (reserva ou gasto)
  const datas = [...reservas.map((r) => r.criada || r.data), ...gastos.map((g) => g.data)].filter((d) => dia(d) != null).sort();
  const mes = typeof a.mes === 'string' ? a.mes : (datas.length ? datas[datas.length - 1].slice(0, 7) : iso(Date.now()).slice(0, 7));
  if (!/^\d{4}-\d{2}$/.test(mes)) erro('--mes no formato AAAA-MM');
  const ticket = a.ticket !== undefined ? num(a.ticket) : ticketDaMarca(c);

  // campanhas: id -> nome, e gasto por dia
  const nomes = new Map();
  for (const g of gastos) if (g.id) nomes.set(g.id, g.nome || g.campanha || g.id);
  const acharCampanha = (txt) => {
    const t = norm(txt);
    if (!t) return null;
    for (const [id, nome] of nomes) {
      if (new RegExp(`(^|[^a-z0-9])${id.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`).test(t)) return id;
      if (norm(nome) && (t === norm(nome) || (norm(nome).length > 6 && t.includes(norm(nome))))) return id;
    }
    return null;
  };
  const gastaramEntre = (ini, fim) => {
    const m = new Map();
    for (const g of gastos) { const d = dia(g.data); if (d >= ini && d <= fim && num(g.gasto) > 0) m.set(g.id, (m.get(g.id) || 0) + num(g.gasto)); }
    return [...m.entries()].map(([id, gasto]) => ({ id, gasto }));
  };
  const principal = piloto.principal && piloto.principal.nome ? acharCampanha(piloto.principal.nome) : null;

  // atribuição de cada reserva do mês (pela data em que foi feita, se houver; senão a da reserva)
  const doMes = reservas.filter((r) => (r.criada || r.data || '').slice(0, 7) === mes);
  const atrib = doMes.map((r) => {
    const ref = dia(r.criada || r.data);
    const pessoas = num(r.pessoas) || 0;
    const compareceu = r.compareceu ? /^(s|sim|x|1|yes)$/i.test(r.compareceu.trim()) : null;
    const valor = num(r.valor);
    const out = { data: r.criada || r.data, pessoas, compareceu, valor, origem: r.origem || '', campanha: null, fonte: 'organico' };
    if (r.campanha && ORGANICO.test(r.campanha.trim())) return { ...out, fonte: 'manual-organico' };
    if (r.campanha) { const id = acharCampanha(r.campanha); if (id) return { ...out, campanha: id, fonte: 'manual' }; }
    const porOrigem = acharCampanha(r.origem);
    if (porOrigem) return { ...out, campanha: porOrigem, fonte: 'clique' };
    if (!DE_ANUNCIO.test(r.origem || '')) return out;
    const ativas = ref != null ? gastaramEntre(ref - JANELA * DIA, ref) : [];
    if (ativas.length === 1) return { ...out, campanha: ativas[0].id, fonte: 'periodo' };
    if (principal && (!ativas.length || ativas.some((x) => x.id === principal))) return { ...out, campanha: principal, fonte: 'padrao' };
    return { ...out, fonte: 'anuncio-sem-campanha', candidatas: ativas.map((x) => x.id) };
  });

  // por campanha no mês
  const linhasMes = gastos.filter((g) => g.data.slice(0, 7) === mes);
  const porCamp = new Map();
  for (const g of linhasMes) {
    const p = porCamp.get(g.id) || { id: g.id, nome: nomes.get(g.id), gasto: 0, resultados_gerenciador: 0, reservas: 0, pessoas: 0, compareceram: 0, com_presenca: 0, valor: 0, com_valor: 0, fontes: {} };
    p.gasto += num(g.gasto) || 0; p.resultados_gerenciador += num(g.resultados) || 0;
    porCamp.set(g.id, p);
  }
  for (const x of atrib.filter((y) => y.campanha)) {
    const p = porCamp.get(x.campanha) || { id: x.campanha, nome: nomes.get(x.campanha) || x.campanha, gasto: 0, resultados_gerenciador: 0, reservas: 0, pessoas: 0, compareceram: 0, com_presenca: 0, valor: 0, com_valor: 0, fontes: {} };
    p.reservas++; p.pessoas += x.pessoas; p.fontes[x.fonte] = (p.fontes[x.fonte] || 0) + 1;
    if (x.compareceu !== null) { p.com_presenca++; if (x.compareceu) p.compareceram++; }
    if (x.valor != null) { p.valor += x.valor; p.com_valor++; }
    porCamp.set(x.campanha, p);
  }
  const camps = [...porCamp.values()].map((p) => {
    const receita = p.com_valor === p.reservas && p.reservas ? p.valor : ticket ? p.pessoas * ticket : null;
    return { ...p, custo_reserva: p.reservas ? p.gasto / p.reservas : null, receita_estimada: receita, retorno_por_real: receita != null && p.gasto ? receita / p.gasto : null, receita_medida: p.com_valor === p.reservas && p.reservas > 0 };
  }).sort((x, y) => y.gasto - x.gasto);

  const organicas = {};
  for (const x of atrib.filter((y) => !y.campanha && y.fonte !== 'anuncio-sem-campanha')) { const k = norm(x.origem) || 'sem origem'; organicas[k] = (organicas[k] || 0) + 1; }
  const semCamp = atrib.filter((x) => x.fonte === 'anuncio-sem-campanha');
  const acoesMes = ((acoes && acoes.linhas) || []).filter((l) => (l.data || '').slice(0, 7) === mes).map((l) => ({ data: l.data, acao: l.acao, canal: l.canal, gasto: num(l.gasto) || 0, retorno: num(l.retorno), como_medido: l.como_medido }));
  const tot = {
    gasto_anuncios: camps.reduce((s, x) => s + x.gasto, 0),
    resultados_gerenciador: camps.reduce((s, x) => s + x.resultados_gerenciador, 0),
    reservas_anuncio: atrib.filter((x) => x.campanha).length + semCamp.length,
    reservas_total: atrib.length,
    gasto_acoes: acoesMes.reduce((s, x) => s + x.gasto, 0),
    retorno_acoes: acoesMes.reduce((s, x) => s + (x.retorno || 0), 0),
  };
  tot.custo_reserva_real = tot.reservas_anuncio ? tot.gasto_anuncios / tot.reservas_anuncio : null;
  tot.custo_resultado_gerenciador = tot.resultados_gerenciador ? tot.gasto_anuncios / tot.resultados_gerenciador : null;
  const meta = num(piloto.meta_custo_resultado);

  const sinais = [];
  if (!reservas.length) sinais.push('sem reservas.csv: sem o livro de reservas não dá para saber o retorno real; peça ao dono para anotar as reservas com a origem');
  const inicioLivro = reservas.map((r) => r.criada || r.data).filter((d) => dia(d) != null).sort()[0];
  if (inicioLivro && mes < inicioLivro.slice(0, 7)) sinais.push(`o livro de reservas começa em ${inicioLivro}: antes disso não dá para comparar com o Gerenciador`);
  if (doMes.length && !doMes.some((r) => r.criada)) sinais.push('as reservas não têm a coluna "criada" (dia em que o cliente reservou): a atribuição usa o dia da reserva, que pode cair depois do anúncio');
  if (semCamp.length) sinais.push(`${semCamp.length} reserva(s) vieram de anúncio, mas havia várias campanhas no ar: use um link de WhatsApp ou um cupom por campanha, ou defina a principal no piloto.json`);
  if (tot.resultados_gerenciador && tot.reservas_anuncio < tot.resultados_gerenciador * 0.6 && !(inicioLivro && mes < inicioLivro.slice(0, 7))) sinais.push(`o Gerenciador contou ${tot.resultados_gerenciador} resultado(s), mas o livro tem ${tot.reservas_anuncio} reserva(s) de anúncio: o custo de verdade é maior que o do painel`);
  const antesDoLivro = !!(inicioLivro && mes < inicioLivro.slice(0, 7));
  if (!antesDoLivro) for (const x of camps) if (x.gasto >= (meta || 30) * 2 && !x.reservas) sinais.push(`${x.nome}: ${reais(x.gasto)} no mês sem nenhuma reserva no livro`);
  const presencas = camps.reduce((s, x) => s + x.com_presenca, 0);
  if (presencas) { const foram = camps.reduce((s, x) => s + x.compareceram, 0); if (foram / presencas < 0.8) sinais.push(`só ${foram} de ${presencas} reservas de anúncio apareceram: confirmação na véspera pelo WhatsApp costuma ajudar`); }
  if (!ticket) sinais.push('sem ticket médio (marca.md ou --ticket): o retorno em reais não foi estimado');

  const r = { casa: c, mes, ticket, meta_custo: meta, totais: tot, campanhas: camps, organicas, anuncio_sem_campanha: semCamp.length, acoes: acoesMes, sinais };
  if (a.json) { console.log(JSON.stringify(r, null, 2)); return; }

  const L = [];
  L.push(`# Verba × retorno · ${c} · ${mes}`, '');
  L.push(`Anúncios: ${reais(tot.gasto_anuncios)} · ${tot.reservas_anuncio} reserva(s) de anúncio no livro (o Gerenciador contou ${tot.resultados_gerenciador})`);
  L.push(`Custo por reserva de verdade: ${reais(tot.custo_reserva_real)}${meta ? ` (meta ${reais(meta)})` : ''} · no painel do Gerenciador: ${reais(tot.custo_resultado_gerenciador)}`);
  if (tot.gasto_acoes || acoesMes.length) L.push(`Ações fora dos anúncios: ${reais(tot.gasto_acoes)} → retorno anotado ${reais(tot.retorno_acoes)}`);
  L.push(`Reservas no mês: ${tot.reservas_total} (${Object.entries(organicas).map(([k, v]) => `${k} ${v}`).join(', ') || 'nenhuma orgânica'}${semCamp.length ? `, anúncio sem campanha ${semCamp.length}` : ''})`, '');
  if (camps.length) {
    L.push('| Campanha | Gasto | Reservas (livro) | Gerenciador | Custo/reserva | Pessoas | Retorno estimado | R$ por R$ 1 | Como ligou |', '|---|---|---|---|---|---|---|---|---|');
    for (const x of camps) L.push(`| ${x.nome} | ${reais(x.gasto)} | ${x.reservas} | ${x.resultados_gerenciador} | ${reais(x.custo_reserva)} | ${x.pessoas} | ${x.receita_estimada == null ? '—' : reais(x.receita_estimada) + (x.receita_medida ? '' : ' (est.)')} | ${x.retorno_por_real == null ? '—' : x.retorno_por_real.toFixed(1).replace('.', ',')} | ${Object.entries(x.fontes).map(([k, v]) => `${k} ${v}`).join(', ') || '—'} |`);
    L.push('');
  }
  if (acoesMes.length) {
    L.push('| Ação | Canal | Gasto | Retorno | Como mediu |', '|---|---|---|---|---|');
    for (const x of acoesMes) L.push(`| ${x.acao} | ${x.canal} | ${reais(x.gasto)} | ${reais(x.retorno)} | ${x.como_medido || '—'} |`);
    L.push('');
  }
  if (sinais.length) { L.push('**Sinais:**'); sinais.forEach((s) => L.push(`- ${s}`)); L.push(''); }
  L.push(`Retorno estimado = pessoas × ticket médio${ticket ? ` (${reais(ticket)})` : ''}, ou a soma da coluna "valor" quando todas as reservas da campanha a têm. Atribuição: manual > clique > período (${JANELA} dias) > padrão.`);
  const texto = L.join('\n');
  console.log(texto);
  if (a.gravar) {
    const f = path.join(base, 'relatorios', `retorno-${mes}.md`);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, texto + '\n');
    console.log(`\nGravado em ${path.relative(RAIZ, f).replace(/\\/g, '/')}`);
  }
}

main();
