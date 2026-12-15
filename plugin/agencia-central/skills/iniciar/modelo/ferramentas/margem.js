#!/usr/bin/env node
// Margem do cardápio: CMV, margem no salão e no delivery (descontadas taxa do app, cartão e
// embalagem), contribuição no mês e a classe de cada prato (engenharia de cardápio).
// Simula preço novo e combo antes de o dono decidir. O Claude propõe; preço é decisão do dono.
//
//   node ferramentas/margem.js                                   tabela de margem e classes
//   node ferramentas/margem.js --simular "Smash duplo" --preco 36,90 [--canal delivery]
//   node ferramentas/margem.js --combo "Smash duplo+Batata cheddar+Refrigerante" --preco 49,90
// Opções: --casa <id>, --json.
// Lê clientes/<casa>/cardapio/fichas.csv (preço e custo de cada item, informados pelo dono)
// e clientes/<casa>/cardapio/margem.json (taxas). Não grava nada.
'use strict';
const path = require('path');
const C = require('./comum');

const PADRAO = { taxa_cartao_pct: 3.5, taxa_app_pct: 27, cmv_alvo_pct: 32 };
const R = C.reais;
const r2 = (v) => Math.round(v * 100) / 100;
const CLASSES = {
  estrela: 'Estrela: vende muito e dá margem. Manter, destacar, não mexer no preço sem motivo.',
  cavalo: 'Cavalo de batalha: vende muito, margem baixa. Rever custo ou porção, ou subir pouco o preço.',
  enigma: 'Enigma: dá margem, pouca gente pede. Subir no cardápio, foto, combo, sugestão do garçom.',
  abacaxi: 'Abacaxi: vende pouco e dá pouca margem. Repensar ou tirar (com cuidado com quem gosta).',
};

function carregar(casa) {
  const dir = path.join(C.RAIZ, 'clientes', casa, 'cardapio');
  const cfg = { ...PADRAO, ...C.lerJson(path.join(dir, 'margem.json'), {}) };
  const t = C.lerCsv(path.join(dir, 'fichas.csv'));
  const itens = (t ? t.linhas : []).filter((l) => l.item).map((l) => ({
    item: l.item, categoria: l.categoria || '', preco_salao: C.num(l.preco_salao), preco_delivery: C.num(l.preco_delivery),
    custo: C.num(l.custo), embalagem: C.num(l.embalagem) || 0, vendas_mes: C.num(l.vendas_mes) || 0, vendas_delivery_mes: C.num(l.vendas_delivery_mes) || 0,
  }));
  return { dir, cfg, itens, existe: !!t };
}

function margens(it, cfg, preco = {}) {
  const ps = preco.salao ?? it.preco_salao, pd = preco.delivery ?? it.preco_delivery;
  const out = { ...it, preco_salao: ps, preco_delivery: pd };
  if (it.custo == null) return { ...out, sem_custo: true };
  if (ps) { out.cmv = it.custo / ps; out.margem_salao = r2(ps - it.custo - ps * cfg.taxa_cartao_pct / 100); out.margem_salao_pct = out.margem_salao / ps; }
  if (pd) { out.margem_delivery = r2(pd - it.custo - it.embalagem - pd * cfg.taxa_app_pct / 100); out.margem_delivery_pct = out.margem_delivery / pd; }
  out.contribuicao_mes = r2((out.margem_salao || 0) * it.vendas_mes + (out.margem_delivery || 0) * it.vendas_delivery_mes);
  return out;
}

// Engenharia de cardápio (Kasavana-Smith) dentro de cada categoria: popular = vende pelo menos 70%
// da média da categoria; lucrativo = margem por item acima da média ponderada da categoria.
function classificar(lista) {
  const porCat = new Map();
  const comCusto = lista.filter((x) => !x.sem_custo);
  for (const x of comCusto) { const k = x.categoria || 'geral'; if (!porCat.has(k)) porCat.set(k, []); porCat.get(k).push(x); }
  // categoria com um item só (ex.: um prato, um acompanhamento) é comparada com o cardápio todo
  const sozinhos = [...porCat.values()].filter((xs) => xs.length < 2).flat();
  const grupos = [...porCat.values()].filter((xs) => xs.length >= 2).map((xs) => ({ xs, alvo: xs }));
  if (sozinhos.length && comCusto.length >= 2) grupos.push({ xs: comCusto, alvo: sozinhos });
  for (const { xs, alvo } of grupos) {
    const vol = (x) => x.vendas_mes + x.vendas_delivery_mes;
    const marg = (x) => (vol(x) ? x.contribuicao_mes / vol(x) : x.margem_salao || 0);
    const totV = xs.reduce((s, x) => s + vol(x), 0);
    const mediaVol = totV / xs.length;
    const mediaMarg = totV ? xs.reduce((s, x) => s + x.contribuicao_mes, 0) / totV : 0;
    for (const x of alvo) {
      const pop = vol(x) >= mediaVol * 0.7, luc = marg(x) >= mediaMarg;
      x.classe = pop && luc ? 'estrela' : pop ? 'cavalo' : luc ? 'enigma' : 'abacaxi';
    }
  }
  return lista;
}

// Preço psicológico: o ,90 mais próximo abaixo (ou o próprio, se já termina em ,90).
const psicologico = (p) => { const b = Math.floor(p) + 0.9; return r2(b > p + 0.001 ? b - 1 : b); };

function achar(itens, nome) {
  const n = nome.trim().toLowerCase();
  return itens.find((x) => x.item.toLowerCase() === n) || (() => { const c = itens.filter((x) => x.item.toLowerCase().includes(n)); return c.length === 1 ? c[0] : null; })();
}

function simular(dados, nome, novo, canal = 'salao') {
  const it = achar(dados.itens, nome);
  if (!it) throw new Error(`item "${nome}" não está em fichas.csv (ou bate com mais de um)`);
  if (it.custo == null) throw new Error(`"${it.item}" está sem custo em fichas.csv: o dono precisa informar o custo antes da simulação`);
  const antes = margens(it, dados.cfg), depois = margens(it, dados.cfg, { [canal]: novo });
  const k = canal === 'salao' ? 'margem_salao' : 'margem_delivery', vk = canal === 'salao' ? 'vendas_mes' : 'vendas_delivery_mes';
  const lucroAntes = antes[k] * it[vk];
  const vendasEquilibrio = depois[k] > 0 ? Math.ceil(lucroAntes / depois[k]) : null;
  return {
    item: it.item, canal, preco_antes: canal === 'salao' ? it.preco_salao : it.preco_delivery, preco_depois: novo,
    margem_antes: antes[k], margem_depois: depois[k], cmv_antes: antes.cmv, cmv_depois: canal === 'salao' ? depois.cmv : antes.cmv,
    vendas_mes: it[vk], lucro_mes_antes: r2(lucroAntes), lucro_mes_depois_mesmo_volume: r2(depois[k] * it[vk]),
    vendas_para_empatar: vendasEquilibrio, variacao_volume_para_empatar: vendasEquilibrio && it[vk] ? vendasEquilibrio / it[vk] - 1 : null,
    preco_psicologico: psicologico(novo),
  };
}

function combo(dados, nomes, preco, canal = 'salao') {
  const its = nomes.map((n) => { const x = achar(dados.itens, n); if (!x) throw new Error(`item "${n}" não está em fichas.csv`); return x; });
  const semCusto = its.filter((x) => x.custo == null).map((x) => x.item);
  if (semCusto.length) throw new Error(`sem custo em fichas.csv: ${semCusto.join(', ')}`);
  const pk = canal === 'salao' ? 'preco_salao' : 'preco_delivery';
  const avulso = r2(its.reduce((s, x) => s + (x[pk] || 0), 0));
  const custo = r2(its.reduce((s, x) => s + x.custo + (canal === 'delivery' ? x.embalagem : 0), 0));
  const taxa = canal === 'salao' ? dados.cfg.taxa_cartao_pct : dados.cfg.taxa_app_pct;
  const m = (p) => r2(p - custo - p * taxa / 100);
  return { itens: its.map((x) => x.item), canal, preco_avulso: avulso, preco_combo: preco, desconto: avulso ? 1 - preco / avulso : null, custo, cmv: custo / preco, margem_combo: m(preco), margem_avulso: m(avulso), preco_psicologico: psicologico(preco) };
}

function main() {
  const a = C.args();
  let casa;
  try { casa = C.casa(a.casa); } catch (e) { console.error(`PAROU: ${e.message}`); process.exit(2); }
  const dados = carregar(casa);
  if (!dados.existe && a.json) return console.log(JSON.stringify({ casa, config: dados.cfg, itens: [] }, null, 2));
  if (!dados.existe) { console.log(`Sem fichas ainda: crie clientes/${casa}/cardapio/fichas.csv (modelo em clientes/_modelo/cardapio/fichas.csv) com preço e custo que o dono informar.`); return; }
  const cfg = dados.cfg;
  const canal = a.canal === 'delivery' ? 'delivery' : 'salao';
  try {
    if (a.simular) {
      const s = simular(dados, String(a.simular), C.num(a.preco), canal);
      if (a.json) return console.log(JSON.stringify(s, null, 2));
      console.log(`${s.item} (${canal === 'salao' ? 'salão' : 'delivery'}): ${R(s.preco_antes)} → ${R(s.preco_depois)}`);
      console.log(`  margem por unidade ${R(s.margem_antes)} → ${R(s.margem_depois)}${canal === 'salao' ? ` · CMV ${C.pct(s.cmv_antes)} → ${C.pct(s.cmv_depois)}` : ''}`);
      console.log(`  no mês (${s.vendas_mes} vendas): ${R(s.lucro_mes_antes)} → ${R(s.lucro_mes_depois_mesmo_volume)} se o volume não mudar`);
      if (s.vendas_para_empatar != null) console.log(`  para empatar o lucro de hoje: ${s.vendas_para_empatar} vendas/mês (${s.variacao_volume_para_empatar >= 0 ? '+' : ''}${C.pct(s.variacao_volume_para_empatar)} de volume)`);
      if (Math.abs(s.preco_psicologico - s.preco_depois) > 0.001) console.log(`  preço psicológico: ${R(s.preco_psicologico)}`);
      console.log('Simulação. Preço é decisão do dono; preço anunciado é o preço cobrado (CDC).');
      return;
    }
    if (a.combo) {
      const k = combo(dados, String(a.combo).split('+'), C.num(a.preco), canal);
      if (a.json) return console.log(JSON.stringify(k, null, 2));
      console.log(`Combo (${canal === 'salao' ? 'salão' : 'delivery'}): ${k.itens.join(' + ')}`);
      console.log(`  avulso ${R(k.preco_avulso)} → combo ${R(k.preco_combo)} (desconto real ${C.pct(k.desconto)})`);
      console.log(`  custo ${R(k.custo)} · CMV ${C.pct(k.cmv)} · margem ${R(k.margem_combo)} por combo (vendendo avulso: ${R(k.margem_avulso)})`);
      if (k.cmv > cfg.cmv_alvo_pct / 100) console.log(`AVISO: CMV do combo acima do alvo de ${cfg.cmv_alvo_pct}%.`);
      console.log('Simulação. O combo só vale se trouxer pedido a mais: medir com cupom ou código no caixa.');
      return;
    }
  } catch (e) { console.error(`PAROU: ${e.message}`); process.exit(2); }

  const lista = classificar(dados.itens.map((it) => margens(it, cfg)));
  if (a.json) return console.log(JSON.stringify({ casa, config: cfg, itens: lista }, null, 2));
  console.log(`Margem do cardápio · ${casa} · cartão ${cfg.taxa_cartao_pct}% · app ${cfg.taxa_app_pct}% · CMV alvo ${cfg.cmv_alvo_pct}%`);
  for (const x of [...lista].sort((p, q) => (q.contribuicao_mes || 0) - (p.contribuicao_mes || 0))) {
    if (x.sem_custo) { console.log(`  ${x.item.padEnd(24)} sem custo: peça ao dono`); continue; }
    console.log(`  ${x.item.slice(0, 24).padEnd(24)} CMV ${C.pct(x.cmv).padStart(6)}  salão ${R(x.margem_salao).padStart(9)}  app ${x.margem_delivery != null ? R(x.margem_delivery).padStart(9) : '        —'}  mês ${R(x.contribuicao_mes).padStart(11)}  ${x.classe || ''}`);
  }
  const alertas = [];
  for (const x of lista) {
    if (x.sem_custo) continue;
    if (x.cmv > cfg.cmv_alvo_pct / 100) alertas.push(`${x.item}: CMV ${C.pct(x.cmv)} acima do alvo (${cfg.cmv_alvo_pct}%).`);
    if (x.margem_delivery != null && x.margem_delivery <= 0) alertas.push(`${x.item}: no app dá prejuízo (${R(x.margem_delivery)} por pedido).`);
    else if (x.margem_delivery != null && x.margem_salao && x.margem_delivery < x.margem_salao * 0.5) alertas.push(`${x.item}: no app sobra menos da metade da margem do salão (${R(x.margem_delivery)} contra ${R(x.margem_salao)}). Rever preço no app ou embalagem.`);
  }
  for (const v of alertas) console.log(`AVISO: ${v}`);
  for (const [k, txt] of Object.entries(CLASSES)) { const n = lista.filter((x) => x.classe === k).map((x) => x.item); if (n.length) console.log(`${txt} → ${n.join(', ')}`); }
  console.log('Custo e preço vêm do dono. Simular: --simular "<item>" --preco <valor> · combo: --combo "A+B" --preco <valor>.');
}

if (require.main === module) main();
module.exports = { margens, classificar, simular, combo, psicologico, carregar, PADRAO };
