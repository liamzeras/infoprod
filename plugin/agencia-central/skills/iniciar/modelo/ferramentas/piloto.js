#!/usr/bin/env node
// Piloto de tráfego: sugere o orçamento de amanhã de cada campanha/conjunto pelo custo por
// RESULTADO de verdade (reserva, pedido, ingresso), com tetos diário e mensal, passo máximo por
// dia, pausa de quem gasta sem trazer resultado e rotação dos saturados.
// Portado do Piloto do ADM da Lista Limpa (lib/meta-gestao.mjs, só a lógica: nenhum dado).
// Modo único aqui: SUGERE. Quem aplica é o dono no Gerenciador de Anúncios (ou o Claude pelo
// navegador, com o sim na Central e a checagem do agente revisor). Nada é alterado na Meta.
//
//   node ferramentas/piloto.js                 plano de hoje (prévia)
//   node ferramentas/piloto.js --gravar        grava as sugestões em trafego/mudancas.csv e abre a demanda no termômetro
//   node ferramentas/piloto.js --json          tudo em JSON
// Opções: --casa <id>, --hoje AAAA-MM-DD (testes).
// Lê clientes/<casa>/trafego/campanhas.csv (uma linha por dia e por item, exportada do Gerenciador
// ou montada pelo Claude a partir do relatório) e clientes/<casa>/trafego/piloto.json (regras).
'use strict';
const path = require('path');
const C = require('./comum');

const PADRAO = {
  resultado: 'reserva', meta_custo_resultado: 30, janela_dias: 14,
  teto_diario: 0, teto_mensal: 0, minimo_diario: 10, passo_maximo: 20,
  permitir_aumento: true, pausar_sem_resultado: true, gasto_para_julgar: 0,
  freq_max: 3.5, rotacao_dias: 0, fila: [],
  principal: { nome: '', max_dia: 0 },
  guerrilha: { ativo: false, orcamento: 4, simultaneos: 2, fila: [] },
  escala: { resultados_mes: 0, meses: 3 },
};
const CAB_MUDANCAS = ['data', 'id', 'nome', 'acao', 'de', 'para', 'motivo', 'estado'];
const r2 = (v) => Math.round(v * 100) / 100;
const R = C.reais;
const ativo = (s) => /^(ativ|active|on|rodando)/i.test(String(s || ''));

function carregar(casa) {
  const dir = path.join(C.RAIZ, 'clientes', casa, 'trafego');
  const cfg = C.lerJson(path.join(dir, 'piloto.json'), null);
  const P = { ...PADRAO, ...(cfg || {}), principal: { ...PADRAO.principal, ...((cfg || {}).principal || {}) }, guerrilha: { ...PADRAO.guerrilha, ...((cfg || {}).guerrilha || {}) }, escala: { ...PADRAO.escala, ...((cfg || {}).escala || {}) } };
  const t = C.lerCsv(path.join(dir, 'campanhas.csv'));
  const linhas = (t ? t.linhas : []).filter((l) => l.data && l.id).map((l) => ({ ...l, gasto: C.num(l.gasto) || 0, conversas: C.num(l.conversas) || 0, resultados: C.num(l.resultados) || 0, frequencia: C.num(l.frequencia) || 0, orcamento_dia: C.num(l.orcamento_dia) || 0 }));
  return { dir, P, temConfig: !!cfg, linhas };
}

// Estado atual de cada item = a linha mais recente dele.
function itens(linhas) {
  const m = new Map();
  for (const l of [...linhas].sort((a, b) => a.data.localeCompare(b.data))) m.set(l.id, { id: l.id, nome: l.nome || l.id, campanha: l.campanha || '', status: ativo(l.status) ? 'ativo' : 'pausado', orcamento: l.orcamento_dia });
  return [...m.values()];
}

function desempenho(linhas, P, hoje) {
  const de = C.iso(hoje - (P.janela_dias - 1) * C.DIA), ate = C.iso(hoje);
  const s7 = C.iso(hoje - 6 * C.DIA), a7 = C.iso(hoje - 13 * C.DIA);
  const us = itens(linhas).map((u) => {
    const minhas = linhas.filter((l) => l.id === u.id && l.data >= de && l.data <= ate);
    const gasto = minhas.reduce((s, l) => s + l.gasto, 0);
    const conversas = minhas.reduce((s, l) => s + l.conversas, 0);
    const resultados = minhas.reduce((s, l) => s + l.resultados, 0);
    const diasAtivo = new Set(minhas.filter((l) => l.gasto > 0).map((l) => l.data)).size;
    const sem = linhas.filter((l) => l.id === u.id && l.data >= s7 && l.data <= ate), ant = linhas.filter((l) => l.id === u.id && l.data >= a7 && l.data < s7);
    const freq = Math.max(0, ...sem.map((l) => l.frequencia));
    const cc = (xs) => { const g = xs.reduce((s, l) => s + l.gasto, 0), c = xs.reduce((s, l) => s + l.conversas, 0); return c ? g / c : 0; };
    const cAt = cc(sem), cAn = cc(ant);
    return { ...u, gasto: r2(gasto), conversas, resultados, diasAtivo, freq: r2(freq), custoConversa7d: r2(cAt), custoConversaAnt: r2(cAn), alta: cAt && cAn ? cAt / cAn - 1 : 0 };
  });
  const totG = us.reduce((s, x) => s + x.gasto, 0), totR = us.reduce((s, x) => s + x.resultados, 0);
  const cprGlobal = totR ? totG / totR : P.meta_custo_resultado;
  for (const x of us) {
    x.cpr = x.resultados ? r2(x.gasto / x.resultados) : null;
    x.cprEstimado = r2((x.gasto + cprGlobal) / (x.resultados + 1)); // como se tivesse 1 resultado a mais ao custo médio
  }
  return { de, ate, cprGlobal: r2(cprGlobal), gasto: r2(totG), resultados: totR, unidades: us };
}

function escala(linhas, P, hoje) {
  if (!P.escala.resultados_mes) return null;
  const d = new Date(hoje), meses = [];
  for (let i = 1; i <= P.escala.meses; i++) { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1)); meses.push(x.toISOString().slice(0, 7)); }
  const cont = meses.map((m) => ({ mes: m, resultados: linhas.filter((l) => l.data.startsWith(m)).reduce((s, l) => s + l.resultados, 0) }));
  const media = cont.reduce((s, x) => s + x.resultados, 0) / (cont.length || 1);
  return { meses: cont, media: r2(media), meta: P.escala.resultados_mes, liberada: media >= P.escala.resultados_mes };
}

function planejarGuerrilha(linhas, P, hoje) {
  const G = P.guerrilha, acoes = [], avisos = [];
  if (!G.ativo) return { acoes, avisos, ids: new Set() };
  const ids = new Set(G.fila || []);
  const mapa = new Map(itens(linhas).map((u) => [u.id, u]));
  const ontem = C.iso(hoje - C.DIA), hojeS = C.iso(hoje);
  const testados = new Set(linhas.filter((l) => ids.has(l.id) && l.gasto > 0).map((l) => l.id));
  let ativos = [...ids].filter((id) => mapa.get(id)?.status === 'ativo');
  for (const id of [...ativos]) {
    const minhas = linhas.filter((l) => l.id === id && l.data < hojeS);
    const inicio = minhas.filter((l) => l.gasto > 0).map((l) => l.data).sort()[0];
    if (!inicio || inicio >= hojeS) continue; // ainda não completou um dia
    const teste = minhas.filter((l) => l.data >= inicio && l.data <= ontem);
    const conv = teste.reduce((s, l) => s + l.conversas, 0), gasto = teste.reduce((s, l) => s + l.gasto, 0);
    if (!gasto) continue;
    const u = mapa.get(id);
    if (!conv) { acoes.push({ acao: 'pausar', id, nome: u.nome, de: u.orcamento, guerrilha: true, motivo: `Guerrilha: ${R(gasto)} sem nenhuma conversa desde ${inicio.split('-').reverse().join('/')}` }); ativos = ativos.filter((x) => x !== id); }
    else avisos.push(`Guerrilha: "${u.nome}" passou no teste (${conv} conversa(s) por ${R(gasto)}). Se seguir bom, vale levar o público ou o texto para a campanha principal.`);
  }
  const livres = Math.max(0, G.simultaneos - ativos.length);
  const candidatos = (G.fila || []).filter((id) => mapa.get(id)?.status !== 'ativo' && !testados.has(id) && !ativos.includes(id));
  for (const id of candidatos.slice(0, livres)) acoes.push({ acao: 'ativar', id, nome: mapa.get(id)?.nome || id, para: G.orcamento, guerrilha: true, motivo: `Guerrilha: próximo teste da fila a ${R(G.orcamento)}/dia` });
  if (!candidatos.length && livres > 0) avisos.push('Guerrilha: a fila de testes acabou. Suba novos conjuntos de teste (pausados) e ponha os ids em guerrilha.fila.');
  const orc = Math.max(G.simultaneos * G.orcamento, ativos.reduce((s, id) => s + (mapa.get(id)?.orcamento || 0), 0));
  return { acoes, avisos, ids, orcamento: orc };
}

function planejar(dados, hoje) {
  const { P, linhas } = dados;
  const gq = planejarGuerrilha(linhas, P, hoje);
  const orcG = P.guerrilha.ativo ? gq.orcamento : 0;
  const tetoDiario = Math.max(0, (P.teto_diario || Infinity) - orcG);
  const tetoMensal = P.teto_mensal || 0;
  const d = desempenho(linhas, P, hoje);
  d.unidades = d.unidades.filter((u) => !gq.ids.has(u.id));
  const ativos = d.unidades.filter((u) => u.status === 'ativo');
  const fila = (P.fila || []).map((id) => d.unidades.find((u) => u.id === id && u.status !== 'ativo')).filter(Boolean);
  const acoes = [], avisos = [];
  const meta = Number(P.meta_custo_resultado) || 30;
  const julgar = Number(P.gasto_para_julgar) || meta * 2;
  const dt = new Date(hoje), diasMes = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate(), restantes = diasMes - dt.getUTCDate() + 1;
  const mes = C.iso(hoje).slice(0, 7);
  const gastoMes = r2(linhas.filter((l) => l.data.startsWith(mes)).reduce((s, l) => s + l.gasto, 0));
  const totalAtual = r2(ativos.reduce((s, u) => s + u.orcamento, 0));
  const fim = (extra = {}) => ({ hoje: C.iso(hoje), resultado: P.resultado, meta, d, acoes, avisos, gastoMes, totalAtual, tetoDiario: P.teto_diario, tetoMensal, ...extra });

  if (!linhas.length) { avisos.push('Sem dados: falta clientes/<casa>/trafego/campanhas.csv (exportação diária do Gerenciador).'); return fim({ totalNovo: 0 }); }
  if (!P.teto_diario || !P.teto_mensal) avisos.push('Sem teto diário ou mensal em piloto.json: defina os dois com o dono antes de qualquer aumento (trava de dinheiro).');

  // 1) teto mensal estourado: pausa tudo
  if (tetoMensal && gastoMes >= tetoMensal) {
    for (const u of ativos) acoes.push({ acao: 'pausar', id: u.id, nome: u.nome, de: u.orcamento, motivo: `Teto mensal atingido (${R(gastoMes)} de ${R(tetoMensal)})` });
    return fim({ totalNovo: 0 });
  }
  // 2) pausa quem gastou o suficiente para julgar e não trouxe nenhum resultado
  const pausar = new Set();
  if (P.pausar_sem_resultado) for (const u of ativos) {
    if (u.resultados < 0.5 && u.gasto >= julgar && u.diasAtivo >= 5 && ativos.length - pausar.size > 1) {
      pausar.add(u.id);
      acoes.push({ acao: 'pausar', id: u.id, nome: u.nome, de: u.orcamento, motivo: `Gastou ${R(u.gasto)} em ${P.janela_dias} dias sem nenhuma ${P.resultado} (limite para julgar: ${R(julgar)})` });
    }
  }
  // 3) rotação: saturado (frequência alta + conversa encarecendo) ou tempo vencido → entra o próximo da fila
  const filaLivre = [...fila];
  for (const u of ativos) {
    if (pausar.has(u.id)) continue;
    const saturado = u.freq >= P.freq_max && u.alta >= 0.3;
    const vencido = P.rotacao_dias > 0 && u.diasAtivo >= P.rotacao_dias;
    if ((saturado || vencido) && filaLivre.length) {
      const prox = filaLivre.shift();
      pausar.add(u.id);
      acoes.push({ acao: 'pausar', id: u.id, nome: u.nome, de: u.orcamento, motivo: saturado ? `Saturado: frequência ${u.freq} e conversa ${Math.round(u.alta * 100)}% mais cara que na semana anterior` : `Rotação a cada ${P.rotacao_dias} dias` });
      acoes.push({ acao: 'ativar', id: prox.id, nome: prox.nome, para: u.orcamento, motivo: `Entra no lugar de "${u.nome}" (fila de rotação)` });
    } else if (saturado) avisos.push(`"${u.nome}" está saturado (frequência ${u.freq}, conversa ${Math.round(u.alta * 100)}% mais cara). Ponha um item pausado na fila de rotação (piloto.json → fila).`);
  }
  // 4) redistribui o orçamento diário pelo custo por resultado
  const ficam = ativos.filter((u) => !pausar.has(u.id));
  let alvoTotal = totalAtual;
  if (d.resultados >= 1 && d.cprGlobal > meta * 1.3) alvoTotal = totalAtual * 0.9;
  else if (P.permitir_aumento && d.resultados >= 2 && d.cprGlobal <= meta) alvoTotal = totalAtual * (1 + P.passo_maximo / 100);
  alvoTotal = Math.min(alvoTotal, tetoDiario);
  const porDiaMes = tetoMensal ? Math.max(0, (tetoMensal - gastoMes) / restantes - orcG) : Infinity;
  if (porDiaMes < alvoTotal) { alvoTotal = porDiaMes; avisos.push(`Para não passar do teto mensal, o orçamento diário total fica em até ${R(porDiaMes)} (faltam ${restantes} dias, já gastos ${R(gastoMes)}).`); }
  const pesos = ficam.map((u) => 1 / (u.cprEstimado ** 2));
  const somaP = pesos.reduce((a, b) => a + b, 0) || 1;
  const passo = P.passo_maximo / 100;
  let novos = ficam.map((u, i) => Math.max(P.minimo_diario, Math.min(u.orcamento * (1 + passo), Math.max(u.orcamento * (1 - passo), alvoTotal * pesos[i] / somaP))));
  const limiteDuro = Math.min(tetoDiario, porDiaMes);
  const soma = novos.reduce((a, b) => a + b, 0);
  if (soma > limiteDuro) novos = novos.map((v) => Math.max(P.minimo_diario, v * limiteDuro / soma));
  // 5) se nem o mínimo por item cabe no teto, pausa os de pior custo até caber
  const ordemPior = ficam.map((u, i) => i).sort((a, b) => ficam[b].cprEstimado - ficam[a].cprEstimado);
  let somaMin = novos.reduce((a, b) => a + b, 0);
  for (const i of ordemPior) {
    if (somaMin <= limiteDuro + 0.5 || ficam.length - [...pausar].filter((id) => ficam.some((f) => f.id === id)).length <= 1) break;
    const u = ficam[i];
    pausar.add(u.id); somaMin -= novos[i]; novos[i] = 0;
    acoes.push({ acao: 'pausar', id: u.id, nome: u.nome, de: u.orcamento, motivo: `O teto (${R(limiteDuro)}/dia) não comporta o mínimo de ${R(P.minimo_diario)} por item: pausado o de pior custo (estimado ${R(u.cprEstimado)} por ${P.resultado})` });
  }
  ficam.forEach((u, i) => {
    if (pausar.has(u.id)) return;
    const v = Math.round(novos[i]);
    if (Math.abs(v - u.orcamento) >= Math.max(2, u.orcamento * 0.05)) acoes.push({ acao: 'orcamento', id: u.id, nome: u.nome, de: u.orcamento, para: v, motivo: `${v > u.orcamento ? 'Traz resultado mais barato' : 'Traz resultado mais caro'} que a média: ${u.cpr ? `${R(u.cpr)} por ${P.resultado}` : `nenhuma ${P.resultado} ainda`} (estimado ${R(u.cprEstimado)}; média ${R(d.cprGlobal)}; meta ${R(meta)})` });
  });
  // campanha principal não passa do limite dela
  if (P.principal.nome && P.principal.max_dia) {
    const eh = (u) => `${u.campanha} ${u.nome}`.toLowerCase().includes(P.principal.nome.toLowerCase());
    const princ = ficam.filter((u) => !pausar.has(u.id) && eh(u));
    const valor = (u) => { const a = acoes.find((x) => x.acao === 'orcamento' && x.id === u.id); return a ? a.para : u.orcamento; };
    const somaPr = princ.reduce((s, u) => s + valor(u), 0);
    if (somaPr > P.principal.max_dia) {
      const f = P.principal.max_dia / somaPr;
      for (const u of princ) {
        const a = acoes.find((x) => x.acao === 'orcamento' && x.id === u.id);
        const v = Math.max(P.minimo_diario, Math.floor(valor(u) * f));
        if (a) { a.para = v; a.motivo += ` · limitado a ${R(P.principal.max_dia)}/dia na campanha principal`; }
        else if (v !== u.orcamento) acoes.push({ acao: 'orcamento', id: u.id, nome: u.nome, de: u.orcamento, para: v, motivo: `A campanha principal (${P.principal.nome}) tem limite de ${R(P.principal.max_dia)}/dia` });
      }
    }
  }
  acoes.push(...gq.acoes); avisos.push(...gq.avisos);
  const esc = escala(linhas, P, hoje);
  if (esc && esc.liberada) avisos.push(`Meta de escala atingida: média de ${esc.media} ${P.resultado}(s)/mês nos últimos ${esc.meses.length} meses. A verba mensal pode subir (decisão do dono, com voto).`);
  const valorFinal = (u) => { const a = acoes.find((x) => x.acao === 'orcamento' && x.id === u.id); return a ? a.para : u.orcamento; };
  const totalNovo = r2(ficam.filter((u) => !pausar.has(u.id)).reduce((s, u) => s + valorFinal(u), 0) + acoes.filter((a) => a.acao === 'ativar' && !a.guerrilha).reduce((s, a) => s + (a.para || 0), 0) + orcG);
  if (P.teto_diario && totalNovo > P.teto_diario + 1) avisos.push(`O mínimo por item (${R(P.minimo_diario)}) não cabe no teto diário de ${R(P.teto_diario)}: pause algum item.`);
  if (!d.resultados) avisos.push(`Ainda não há ${P.resultado} ligada aos anúncios no período: o Piloto só pausa por gasto alto e não aumenta orçamento. Ligue o resultado ao anúncio (cupom, "como nos conheceu?", link rastreado).`);
  return fim({ totalNovo, escala: esc, guerrilha: P.guerrilha.ativo ? { orcamento_dia: orcG } : null });
}

function main() {
  const a = C.args();
  const hoje = a.hoje ? C.dia(a.hoje) : C.dia(new Date().toISOString());
  let casa;
  try { casa = C.casa(a.casa); } catch (e) { console.error(`PAROU: ${e.message}`); process.exit(2); }
  const dados = carregar(casa);
  const plano = planejar(dados, hoje);
  const ciencia = C.ciencia('trafego');
  if (a.json) { console.log(JSON.stringify({ casa, ciencia_trava: ciencia, ...plano }, null, 2)); return; }
  const d = plano.d;
  console.log(`Piloto · ${casa} · ${plano.hoje} · janela ${d.de} a ${d.ate} · resultado = ${plano.resultado} · meta ${R(plano.meta)}`);
  console.log(`Gasto na janela ${R(d.gasto)} · ${d.resultados} ${plano.resultado}(s) · custo médio ${R(d.cprGlobal)} · no mês ${R(plano.gastoMes)}${plano.tetoMensal ? ` de ${R(plano.tetoMensal)}` : ''}`);
  for (const u of d.unidades) console.log(`  ${u.status === 'ativo' ? '●' : '○'} ${u.nome.slice(0, 34).padEnd(34)} ${R(u.orcamento).padStart(10)}/dia  gasto ${R(u.gasto).padStart(10)}  conv ${String(u.conversas).padStart(3)}  ${plano.resultado} ${String(u.resultados).padStart(3)}  custo ${u.cpr ? R(u.cpr) : '—'}  freq ${u.freq}`);
  if (!plano.acoes.length) console.log('Sem ajuste sugerido hoje.');
  for (const x of plano.acoes) console.log(`SUGESTÃO ${x.acao === 'orcamento' ? `orçamento ${x.nome}: ${R(x.de)} → ${R(x.para)}` : `${x.acao} ${x.nome}${x.para ? ` a ${R(x.para)}/dia` : ''}`} · ${x.motivo}`);
  for (const v of plano.avisos) console.log(`AVISO: ${v}`);
  console.log(`Orçamento diário total: ${R(plano.totalAtual)} hoje → ${R(plano.totalNovo)} se aprovar${plano.tetoDiario ? ` (teto ${R(plano.tetoDiario)})` : ''}.`);
  if (!ciencia) console.log('TRAVA: o operador ainda não deu ciência da trava de dinheiro do tráfego (dados/agencia.json → ciencia_travas.trafego). Nada de verba antes disso.');
  if (!a.gravar) { console.log('Prévia. Nada foi alterado na Meta. Para levar à Central: --gravar.'); return; }
  if (!plano.acoes.length) return;
  const jaTem = new Set(((C.lerCsv(path.join(dados.dir, 'mudancas.csv')) || {}).linhas || []).map((l) => [l.data, l.id, l.acao, l.para].join('|')));
  const novas = plano.acoes.filter((x) => !jaTem.has([plano.hoje, x.id, x.acao, x.para ?? ''].join('|')));
  if (!novas.length) { console.log('Essas sugestões já estão em mudancas.csv de hoje.'); return; }
  C.anexarCsv(path.join(dados.dir, 'mudancas.csv'), CAB_MUDANCAS, novas.map((x) => ({ data: plano.hoje, id: x.id, nome: x.nome, acao: x.acao, de: x.de ?? '', para: x.para ?? '', motivo: x.motivo, estado: 'proposta' })));
  const dem = C.registrarDemanda({ frente: 'trafego', cliente: casa, demanda: `Piloto: ${plano.acoes.length} ajuste(s) de verba para votar (${R(plano.totalAtual)} → ${R(plano.totalNovo)}/dia)`, tipo: 'dinheiro', escopo: 'campanha', contexto: 'verba-ativa', origem: 'rotina', prazo: plano.hoje, criada: plano.hoje });
  console.log(`Gravado em clientes/${casa}/trafego/mudancas.csv (estado proposta)${dem ? ` · demanda ${dem} no termômetro` : ''}. Aplicar só com o sim e o revisor.`);
}

if (require.main === module) main();
module.exports = { planejar, desempenho, carregar, PADRAO };
