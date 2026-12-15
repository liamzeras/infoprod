// HUB da agência: servidor local sem dependências.
// Uso: node painel/server.js  →  http://127.0.0.1:4320
// Lê os arquivos do espaço a cada requisição; nada é gravado.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');
const PORTA = Number(process.env.PORT) || 4320;

const ler = (rel) => {
  try { return fs.readFileSync(path.join(RAIZ, rel), 'utf8').replace(/^﻿/, ''); }
  catch { return ''; }
};
const json = (rel, padrao) => { try { return JSON.parse(ler(rel)); } catch { return padrao; } };

// CSV simples com aspas duplas.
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

// Linhas da primeira tabela markdown depois do título dado.
function tabelaMd(texto, aposTitulo) {
  let corpo = texto;
  if (aposTitulo) {
    const i = texto.indexOf(aposTitulo);
    if (i < 0) return [];
    corpo = texto.slice(i + aposTitulo.length);
    const prox = corpo.search(/\n#{1,3} /);
    if (prox >= 0) corpo = corpo.slice(0, prox);
  }
  const linhas = corpo.split(/\r?\n/);
  const ini = linhas.findIndex((l) => /^\|.*\|\s*$/.test(l));
  if (ini < 0) return [];
  const cab = linhas[ini].split('|').slice(1, -1).map((s) => s.trim());
  const out = [];
  for (let j = ini + 2; j < linhas.length && /^\|/.test(linhas[j]); j++) {
    const cels = linhas[j].split('|').slice(1, -1).map((s) => s.trim());
    out.push(Object.fromEntries(cab.map((h, k) => [h, cels[k] || ''])));
  }
  return out;
}

// Arquivos (não ocultos) dentro de uma pasta, recursivo, com data de alteração.
function arquivos(rel) {
  const base = path.join(RAIZ, rel);
  const out = [];
  const andar = (dir) => {
    let itens = [];
    try { itens = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const it of itens) {
      if (it.name.startsWith('.')) continue;
      const p = path.join(dir, it.name);
      if (it.isDirectory()) andar(p);
      else {
        let m = 0;
        try { m = fs.statSync(p).mtimeMs; } catch { /* some */ }
        out.push({ arquivo: path.relative(RAIZ, p).split(path.sep).join('/'), alterado: m });
      }
    }
  };
  andar(base);
  return out;
}

const PASTA_DA_FRENTE = {
  planejamento: 'planejamento', concorrentes: 'concorrentes', redacao: 'redacao', criacao: 'criacao',
  video: 'video', 'midias-fisicas': 'midias-fisicas', trafego: 'trafego', relatorios: 'relatorios',
  'atendimento-social': 'atendimento', 'whatsapp-sac': 'atendimento', audios: 'briefings',
  google: 'google', avaliacoes: 'avaliacoes', delivery: 'delivery', eventos: 'eventos', parcerias: 'parcerias', cardapio: 'cardapio'
};

function clientes() {
  let ids = [];
  try {
    ids = fs.readdirSync(path.join(RAIZ, 'clientes'), { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith('_') && !d.name.startsWith('.'))
      .map((d) => d.name);
  } catch { /* sem clientes */ }
  return ids.map((id) => {
    const marca = ler(`clientes/${id}/marca.md`);
    const titulo = (marca.match(/^# (.+)$/m) || [, id])[1].trim();
    const objetivo = (marca.match(/\*\*Objetivo dos próximos 3 meses:\*\*\s*(.*)/) || [, ''])[1].trim();
    const servicos = (marca.match(/\*\*Serviços contratados[^*]*:\*\*[^\n]*\n\s*(.*)/) || [, ''])[1].trim();
    const calendario = csv(ler(`clientes/${id}/calendario.csv`));
    const kpis = csv(ler(`clientes/${id}/kpis.csv`));
    const entregas = {};
    for (const [frente, pasta] of Object.entries(PASTA_DA_FRENTE)) {
      let lista = arquivos(`clientes/${id}/${pasta}`);
      // atendimento/ é dividido: faq.md é do WhatsApp/SAC, o resto é do chat das redes.
      if (frente === 'whatsapp-sac') lista = lista.filter((a) => /\/faq\.md$/.test(a.arquivo));
      if (frente === 'atendimento-social') lista = lista.filter((a) => !/\/faq\.md$/.test(a.arquivo));
      entregas[frente] = lista.length;
    }
    const recentes = arquivos(`clientes/${id}`)
      .filter((a) => !/\/(marca\.md|calendario\.csv|kpis\.csv)$/.test(a.arquivo))
      .sort((a, b) => b.alterado - a.alterado).slice(0, 5);
    const reservas = csv(ler(`clientes/${id}/reservas.csv`));
    return { id, nome: titulo, objetivo, servicos, calendario, kpis, entregas, recentes, reservas };
  });
}

function termometro() {
  try { return require(path.join(RAIZ, 'ferramentas', 'temperatura.js')).termometro(); }
  catch { return { demandas: [], contagem: {}, antecedencia: [] }; }
}

function estado() {
  const quadro = ler('.claude/central/quadro.md');
  return {
    gerado: new Date().toISOString(),
    agencia: json('dados/agencia.json', {}),
    frentes: json('dados/frentes.json', { nucleos: [], frentes: [] }),
    conexoes: json('dados/conexoes.json', { conexoes: [] }).conexoes,
    rotinas: json('dados/rotinas.json', { rotinas: [] }).rotinas,
    quadro: {
      andamento: tabelaMd(quadro, '## Em andamento'),
      voto: tabelaMd(quadro, '## Aguardando voto'),
      fila: tabelaMd(quadro, '## Fila'),
      concluidas: tabelaMd(quadro, '## Concluídas')
    },
    votos: tabelaMd(ler('.claude/central/votos.md')).slice(-8).reverse(),
    aprendizados: tabelaMd(ler('docs/aprendizados.md')).slice(-5).reverse(),
    funil: csv(ler('dados/funil.csv')),
    financeiro: csv(ler('dados/financeiro.csv')),
    verbaRetorno: csv(ler('dados/verba-retorno.csv')),
    inbox: arquivos('inbox').length,
    termometro: termometro(),
    clientes: clientes()
  };
}

const servidor = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === '/api/estado') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(estado()));
    return;
  }
  if (url.pathname === '/' || url.pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(path.join(__dirname, 'index.html')));
    return;
  }
  res.writeHead(404); res.end('não encontrado');
});

if (require.main === module) {
  servidor.listen(PORTA, '127.0.0.1', () => console.log(`HUB da agência em http://127.0.0.1:${PORTA}`));
}
module.exports = { estado, csv, tabelaMd };
