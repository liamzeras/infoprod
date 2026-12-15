// Peças comuns das ferramentas (CRM, Piloto, margem): ler e gravar CSV, datas, dinheiro e a casa.
'use strict';
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');

function lerCsv(arquivo) {
  let texto;
  try { texto = fs.readFileSync(arquivo, 'utf8').replace(/^﻿/, ''); } catch { return null; }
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
  if (!linhas.length) return { cabecalho: [], linhas: [] };
  const cabecalho = linhas.shift().map((h) => h.trim());
  return { cabecalho, linhas: linhas.map((l) => Object.fromEntries(cabecalho.map((h, i) => [h, (l[i] || '').trim()]))) };
}

const celula = (v) => { const s = v == null ? '' : String(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
function gravarCsv(arquivo, cabecalho, linhas) {
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(arquivo, [cabecalho.join(','), ...linhas.map((l) => cabecalho.map((h) => celula(l[h])).join(','))].join('\n') + '\n');
}
function anexarCsv(arquivo, cabecalho, linhas) {
  if (!fs.existsSync(arquivo) || !fs.readFileSync(arquivo, 'utf8').trim()) return gravarCsv(arquivo, cabecalho, linhas);
  const atual = fs.readFileSync(arquivo, 'utf8');
  const cab = (lerCsv(arquivo).cabecalho.length ? lerCsv(arquivo).cabecalho : cabecalho);
  fs.appendFileSync(arquivo, (atual.endsWith('\n') ? '' : '\n') + linhas.map((l) => cab.map((h) => celula(l[h])).join(',')).join('\n') + '\n');
}

const DIA = 86400000;
const dia = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null; };
const iso = (t) => new Date(t).toISOString().slice(0, 10);
// Aceita 29.9, 29,90, R$ 1.234,56 e 1234.56 (com vírgula, é formato brasileiro: ponto = milhar).
const num = (s) => {
  if (s == null || String(s).trim() === '') return null;
  let t = String(s).replace(/R\$\s?|%/g, '').trim();
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};
const reais = (n) => n == null ? '—' : 'R$ ' + n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const pct = (n) => n == null ? '—' : `${(n * 100).toFixed(1).replace('.', ',')}%`;
const sim = (s) => /^(sim|s|yes|true|1|x)$/i.test(String(s || '').trim());

// Argumentos: --chave valor, --flag, e os soltos em ordem.
function args(argv = process.argv.slice(2)) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (v !== undefined) o[k] = v;
      else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) o[k] = argv[++i];
      else o[k] = true;
    } else o._.push(a);
  }
  return o;
}

// A casa (ou o cliente da agência): --casa <id>; sem isso, a única pasta em clientes/.
function casa(id) {
  let dirs = [];
  try { dirs = fs.readdirSync(path.join(RAIZ, 'clientes'), { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('_') && !d.name.startsWith('.')).map((d) => d.name); } catch { /* sem clientes */ }
  if (id) {
    if (!dirs.includes(id)) throw new Error(`cliente "${id}" não existe em clientes/ (há: ${dirs.join(', ') || 'nenhum'})`);
    return id;
  }
  if (dirs.length === 1) return dirs[0];
  if (!dirs.length) throw new Error('nenhum cliente em clientes/ ainda (crie com "cliente novo <nome>")');
  throw new Error(`há ${dirs.length} clientes; diga qual com --casa <id> (${dirs.join(', ')})`);
}

function lerJson(arquivo, padrao) {
  try { return JSON.parse(fs.readFileSync(arquivo, 'utf8').replace(/^﻿/, '')); } catch { return padrao; }
}

// Ciência da trava de dinheiro daquela frente (dados/agencia.json → ciencia_travas).
function ciencia(frente) {
  const ag = lerJson(path.join(RAIZ, 'dados', 'agencia.json'), {});
  return (ag.ciencia_travas || {})[frente] || null;
}

// Registra uma demanda nova no termômetro (dados/demandas.csv), sem duplicar a mesma no mesmo dia.
const CAB_DEMANDAS = ['id', 'frente', 'cliente', 'demanda', 'tipo', 'escopo', 'contexto', 'origem', 'prazo', 'criada', 'ultima_acao', 'dono', 'estado'];
function registrarDemanda(d) {
  const arq = path.join(RAIZ, 'dados', 'demandas.csv');
  const atual = lerCsv(arq) || { linhas: [] };
  if (atual.linhas.some((l) => l.demanda === d.demanda && l.criada === d.criada && !/feit|cancel|descart/i.test(l.estado))) return null;
  const maior = atual.linhas.reduce((m, l) => Math.max(m, Number(String(l.id).replace(/\D/g, '')) || 0), 0);
  const linha = { id: `D-${String(maior + 1).padStart(3, '0')}`, estado: 'aberta', dono: 'operador', ultima_acao: '', ...d };
  anexarCsv(arq, CAB_DEMANDAS, [linha]);
  return linha.id;
}

module.exports = { RAIZ, lerCsv, gravarCsv, anexarCsv, DIA, dia, iso, num, reais, pct, sim, args, casa, lerJson, ciencia, registrarDemanda };
