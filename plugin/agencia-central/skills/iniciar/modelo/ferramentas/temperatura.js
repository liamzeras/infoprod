#!/usr/bin/env node
// Termômetro das demandas: dá a cada demanda aberta uma temperatura de 0 a 100 e ordena da mais
// quente para a mais fria. Nada passa batido: a nota sobe sozinha enquanto a demanda fica parada.
//   node ferramentas/temperatura.js              tabela ordenada (para o status)
//   node ferramentas/temperatura.js --alertas    só as críticas (>= 90), uma por linha
//   node ferramentas/temperatura.js --json       tudo em JSON (painel e rotinas)
//   node ferramentas/temperatura.js --hoje 2026-12-15   simula outra data (testes)
// Lê dados/demandas.csv e, para a antecedência, clientes/*/calendario.csv.
//
// COMO A NOTA É FORMADA (soma das parcelas, limitada a 100):
//   prazo          0–35  quanto falta para o prazo (vencida = 35; hoje = 33; sem prazo = 8)
//   tipo           0–25  crise > dinheiro > legal > reputação > atendimento > conteúdo > planejamento > interno
//   escopo         0–10  pontual < campanha < casa toda < várias frentes ou clientes
//   contexto       0–15  +5 por agravante (evento próximo, fim de semana, data comemorativa, verba ativa,
//                        tema sensível, bloqueia outra demanda, cliente esperando resposta), até 15
//   origem         0–10  cliente em público > cliente no privado > plataforma = operador > rotina > Claude
//   tempo parado   0–15  +3 por dia sem ação (é o que impede uma demanda de ficar esquecida)
// Pisos: crise nunca fica abaixo de 90; demanda vencida nunca fica abaixo de 70.
// Faixas: 90–100 crítica (alerta no celular) · 70–89 quente · 40–69 morna · 0–39 fria.
// Conteúdo e planejamento: o prazo é a data de APROVAÇÃO, 30 dias antes de publicar (1 mês de antecedência).
'use strict';
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');

const PESO_TIPO = { crise: 25, dinheiro: 20, legal: 18, reputacao: 15, atendimento: 12, conteudo: 8, planejamento: 5, interno: 3 };
const PESO_ESCOPO = { pontual: 2, campanha: 5, casa: 8, varias: 10 };
const PESO_ORIGEM = { 'cliente-publico': 10, 'cliente-privado': 8, plataforma: 7, operador: 7, rotina: 4, claude: 3 };
const AGRAVANTES = ['evento-proximo', 'fim-de-semana', 'data-comemorativa', 'verba-ativa', 'tema-sensivel', 'bloqueia-outra', 'cliente-esperando'];
const FECHADAS = new Set(['feito', 'feita', 'cancelado', 'cancelada', 'descartado']);

function csv(texto) {
  const linhas = [];
  let campo = '', linha = [], aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === ',') { linha.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      linha.push(campo); campo = '';
      if (linha.some((v) => v.trim() !== '')) linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  linha.push(campo);
  if (linha.some((v) => v.trim() !== '')) linhas.push(linha);
  if (!linhas.length) return [];
  const cab = linhas.shift().map((h) => h.trim());
  return linhas.map((l) => Object.fromEntries(cab.map((h, i) => [h, (l[i] || '').trim()])));
}

const dia = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null; };
const DIA = 86400000;

function pontosPrazo(dias) {
  if (dias === null) return 8;
  if (dias < 0) return 35;
  if (dias === 0) return 33;
  if (dias <= 1) return 31;
  if (dias <= 3) return 26;
  if (dias <= 7) return 20;
  if (dias <= 14) return 13;
  if (dias <= 30) return 7;
  return 3;
}

function faixa(n) { return n >= 90 ? 'critica' : n >= 70 ? 'quente' : n >= 40 ? 'morna' : 'fria'; }

// Uma demanda → nota e o porquê (cada parcela), para a Central explicar a ordem.
function medir(d, hoje) {
  const prazo = dia(d.prazo);
  const dias = prazo === null ? null : Math.round((prazo - hoje) / DIA);
  const desde = dia(d.ultima_acao) ?? dia(d.criada) ?? hoje;
  const parado = Math.max(0, Math.round((hoje - desde) / DIA));
  const tipo = (d.tipo || '').toLowerCase();
  const ctx = (d.contexto || '').toLowerCase().split(/[;|]/).map((s) => s.trim()).filter((s) => AGRAVANTES.includes(s));
  const p = {
    prazo: pontosPrazo(dias),
    tipo: PESO_TIPO[tipo] ?? 8,
    escopo: PESO_ESCOPO[(d.escopo || '').toLowerCase()] ?? 2,
    contexto: Math.min(15, ctx.length * 5),
    origem: PESO_ORIGEM[(d.origem || '').toLowerCase()] ?? 5,
    parado: Math.min(15, parado * 3),
  };
  let nota = Object.values(p).reduce((a, b) => a + b, 0);
  if (tipo === 'crise') nota = Math.max(nota, 90);
  if (dias !== null && dias < 0) nota = Math.max(nota, 70);
  nota = Math.min(100, nota);
  return { ...d, temperatura: nota, faixa: faixa(nota), dias_para_prazo: dias, dias_parada: parado, parcelas: p, agravantes: ctx };
}

// Antecedência: quanto do próximo mês do calendário já está aprovado (meta: 100% antes do mês começar).
function antecedencia(hoje) {
  const d = new Date(hoje);
  const prox = `${d.getUTCMonth() === 11 ? d.getUTCFullYear() + 1 : d.getUTCFullYear()}-${String((d.getUTCMonth() + 1) % 12 + 1).padStart(2, '0')}`;
  const out = [];
  let dirs = [];
  try { dirs = fs.readdirSync(path.join(RAIZ, 'clientes'), { withFileTypes: true }).filter((x) => x.isDirectory() && !x.name.startsWith('_') && !x.name.startsWith('.')); } catch { /* sem clientes */ }
  for (const c of dirs) {
    let cal = [];
    try { cal = csv(fs.readFileSync(path.join(RAIZ, 'clientes', c.name, 'calendario.csv'), 'utf8').replace(/^﻿/, '')); } catch { continue; }
    const doMes = cal.filter((l) => (l.data || '').startsWith(prox));
    const prontas = doMes.filter((l) => /aprovad|agendad|publicad/i.test(l.status || '')).length;
    out.push({ cliente: c.name, mes: prox, pecas: doMes.length, aprovadas: prontas, pct: doMes.length ? Math.round(100 * prontas / doMes.length) : 0 });
  }
  return out;
}

function termometro(opts = {}) {
  const hoje = opts.hoje ? dia(opts.hoje) : dia(new Date().toISOString());
  let linhas = [];
  try { linhas = csv(fs.readFileSync(path.join(RAIZ, 'dados', 'demandas.csv'), 'utf8').replace(/^﻿/, '')); } catch { /* sem arquivo */ }
  const abertas = linhas.filter((l) => l.demanda && !FECHADAS.has((l.estado || '').toLowerCase()));
  const medidas = abertas.map((l) => medir(l, hoje)).sort((a, b) => b.temperatura - a.temperatura || (a.dias_para_prazo ?? 999) - (b.dias_para_prazo ?? 999));
  const contagem = { critica: 0, quente: 0, morna: 0, fria: 0 };
  for (const m of medidas) contagem[m.faixa]++;
  return { hoje: new Date(hoje).toISOString().slice(0, 10), demandas: medidas, contagem, antecedencia: antecedencia(hoje) };
}

if (require.main === module) {
  const a = process.argv.slice(2);
  const i = a.indexOf('--hoje');
  const t = termometro({ hoje: i >= 0 ? a[i + 1] : undefined });
  if (a.includes('--json')) { console.log(JSON.stringify(t, null, 2)); process.exit(0); }
  if (a.includes('--alertas')) {
    const crit = t.demandas.filter((d) => d.faixa === 'critica');
    if (!crit.length) { console.log('Nenhuma demanda crítica.'); process.exit(0); }
    for (const d of crit) console.log(`ALERTA ${d.temperatura} · ${d.frente} · ${d.demanda}${d.dias_para_prazo !== null ? ` · prazo ${d.dias_para_prazo < 0 ? 'vencido' : d.dias_para_prazo === 0 ? 'hoje' : 'em ' + d.dias_para_prazo + ' dia(s)'}` : ''}`);
    process.exit(0);
  }
  const ic = { critica: 'CRÍTICA', quente: 'quente ', morna: 'morna  ', fria: 'fria   ' };
  console.log(`Termômetro ${t.hoje}: ${t.contagem.critica} crítica(s), ${t.contagem.quente} quente(s), ${t.contagem.morna} morna(s), ${t.contagem.fria} fria(s).`);
  for (const d of t.demandas) {
    const pr = d.dias_para_prazo === null ? 'sem prazo' : d.dias_para_prazo < 0 ? `vencida há ${-d.dias_para_prazo}d` : `prazo ${d.dias_para_prazo}d`;
    console.log(`${String(d.temperatura).padStart(3)} ${ic[d.faixa]} ${d.frente.padEnd(14)} ${d.demanda} (${pr}, parada ${d.dias_parada}d)`);
  }
  for (const x of t.antecedencia) console.log(`Antecedência ${x.cliente} ${x.mes}: ${x.aprovadas}/${x.pecas} peças aprovadas (${x.pct}%).`);
}
module.exports = { termometro, medir, faixa, PESO_TIPO, PESO_ESCOPO, PESO_ORIGEM, AGRAVANTES };
