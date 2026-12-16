// Confere a saúde do espaço da agência. Usado por: bash .claude/frentes/frentes.sh teste
// Saída 0 = tudo certo; 1 = há problema (lista cada um).
'use strict';
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');
const problemas = [];
const avisos = [];

function lerJson(rel) {
  try { return JSON.parse(fs.readFileSync(path.join(RAIZ, rel), 'utf8').replace(/^﻿/, '')); }
  catch (e) { problemas.push(`${rel}: JSON inválido ou ausente (${e.message.split('\n')[0]})`); return null; }
}

const frentes = lerJson('dados/frentes.json');
const conexoes = lerJson('dados/conexoes.json');
lerJson('dados/rotinas.json');
lerJson('dados/agencia.json');
lerJson('dados/alertas.json');

// Demandas do termômetro: cabeçalho e valores conhecidos.
try {
  const t = fs.readFileSync(path.join(RAIZ, 'dados/demandas.csv'), 'utf8').replace(/^\uFEFF/, '');
  const cab = t.split(/\r?\n/)[0].trim();
  if (cab !== 'id,frente,cliente,demanda,tipo,escopo,contexto,origem,prazo,criada,ultima_acao,dono,estado') problemas.push('dados/demandas.csv: cabeçalho diferente do esperado');
  else {
    const { termometro, PESO_TIPO, PESO_ESCOPO, PESO_ORIGEM, AGRAVANTES } = require(path.join(RAIZ, 'ferramentas/temperatura.js'));
    for (const d of termometro().demandas) {
      if (d.tipo && !(d.tipo in PESO_TIPO)) avisos.push(`demanda ${d.id}: tipo "${d.tipo}" desconhecido`);
      if (d.escopo && !(d.escopo in PESO_ESCOPO)) avisos.push(`demanda ${d.id}: escopo "${d.escopo}" desconhecido`);
      if (d.origem && !(d.origem in PESO_ORIGEM)) avisos.push(`demanda ${d.id}: origem "${d.origem}" desconhecida`);
      for (const c of (d.contexto || '').split(/[;|]/).map((s) => s.trim()).filter(Boolean)) if (!AGRAVANTES.includes(c)) avisos.push(`demanda ${d.id}: contexto "${c}" desconhecido`);
    }
  }
} catch (e) { avisos.push(`dados/demandas.csv ou ferramentas/temperatura.js: ${e.message.split('\n')[0]}`); }

if (frentes) {
  const nucleos = new Set((frentes.nucleos || []).map((n) => n.id));
  const ids = new Set();
  for (const f of frentes.frentes || []) {
    if (ids.has(f.id)) problemas.push(`frente repetida: ${f.id}`);
    ids.add(f.id);
    if (!nucleos.has(f.nucleo)) problemas.push(`frente ${f.id}: núcleo desconhecido "${f.nucleo}"`);
    for (const campo of ['nome', 'cuida', 'lider', 'entrega', 'modo']) {
      if (!f[campo]) problemas.push(`frente ${f.id}: falta "${campo}"`);
    }
  }
  // Toda frente precisa aparecer como dona em donos.txt.
  let donos = '';
  try { donos = fs.readFileSync(path.join(RAIZ, '.claude/frentes/donos.txt'), 'utf8'); }
  catch { problemas.push('.claude/frentes/donos.txt ausente'); }
  const comDono = new Set(donos.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'))
    .map((l) => l.trim().split(/\s+/)[1]));
  for (const id of ids) if (!comDono.has(id)) avisos.push(`frente ${id} não tem pasta própria em donos.txt`);
  if (conexoes) {
    const idsCon = new Set((conexoes.conexoes || []).map((c) => c.id));
    const extras = new Set(['biblioteca-anuncios-meta', 'agency-mcp', 'tiktok']);
    for (const f of frentes.frentes || []) {
      for (const c of f.conexoes || []) if (!idsCon.has(c) && !extras.has(c)) avisos.push(`frente ${f.id}: conexão "${c}" não está em conexoes.json`);
    }
  }
}

// Clientes: cada um precisa de marca.md com título.
const dirClientes = path.join(RAIZ, 'clientes');
if (fs.existsSync(dirClientes)) {
  for (const d of fs.readdirSync(dirClientes, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith('.')) continue;
    const marca = path.join(dirClientes, d.name, 'marca.md');
    if (!fs.existsSync(marca)) { problemas.push(`cliente ${d.name}: falta marca.md`); continue; }
    if (!/^# .+/m.test(fs.readFileSync(marca, 'utf8'))) problemas.push(`cliente ${d.name}: marca.md sem título`);
    // LGPD: a base de clientes não guarda documento, cartão nem senha.
    const base = path.join(dirClientes, d.name, 'clientes.csv');
    if (fs.existsSync(base)) {
      const cab = (fs.readFileSync(base, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)[0] || '').split(',').map((h) => h.trim());
      const ruins = cab.filter((h) => /^(cpf|rg|cnh|documento|doc|cartao|cartão|numero_cartao|cvv|senha|token|pix_chave|conta|agencia_bancaria)$/i.test(h));
      if (ruins.length) problemas.push(`cliente ${d.name}: clientes.csv guarda ${ruins.join(', ')} (LGPD: apagar a coluna)`);
      if (!cab.includes('optin_quando')) avisos.push(`cliente ${d.name}: clientes.csv sem a coluna optin_quando (ninguém entra nas réguas)`);
    }
  }
}

// Placeholders que a instalação deveria ter trocado.
for (const rel of ['CLAUDE.md', 'dados/agencia.json']) {
  try {
    if (fs.readFileSync(path.join(RAIZ, rel), 'utf8').includes('{{' + 'AGENCIA}}')) avisos.push(`${rel}: nome da agência ainda não preenchido`);
  } catch { problemas.push(`${rel} ausente`); }
}

// Ferramentas (motor de vídeo, avisos de regras, demo) e o modelo de regras.
for (const rel of ['ferramentas/video/cortar.js', 'ferramentas/video/transcrever.js', 'ferramentas/video/momentos.js', 'ferramentas/video/lib/legenda.js', 'ferramentas/avisos.js', 'ferramentas/temperatura.js', 'ferramentas/comum.js', 'ferramentas/clientes.js', 'ferramentas/piloto.js', 'ferramentas/margem.js', 'ferramentas/retorno.js', 'ferramentas/nicho.js', 'dados/nichos.json', 'ferramentas/video/narrar.js', 'ferramentas/publicar.js', 'ferramentas/publicar/redes.js', 'modelos/regras-checklist.md', 'docs/protocolos.md', 'docs/suporte.md', 'docs/publicar.md']) {
  if (!fs.existsSync(path.join(RAIZ, rel))) avisos.push(`${rel} ausente (reinstale as ferramentas do plugin)`);
}

// Segredos (logins de YouTube e TikTok) nunca vão para o git.
if (fs.existsSync(path.join(RAIZ, 'segredos'))) {
  const gi = fs.existsSync(path.join(RAIZ, '.gitignore')) ? fs.readFileSync(path.join(RAIZ, '.gitignore'), 'utf8') : '';
  if (!/^segredos\/?\s*$/m.test(gi)) problemas.push('segredos/ existe mas não está no .gitignore: acrescente a linha "segredos/" antes de qualquer commit');
}

for (const a of avisos) console.log(`AVISO: ${a}`);
for (const p of problemas) console.log(`ERRO:  ${p}`);
console.log(problemas.length ? `Espaço com ${problemas.length} problema(s).` : `Espaço saudável (${avisos.length} aviso(s)).`);
process.exit(problemas.length ? 1 : 0);
