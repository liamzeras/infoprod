#!/usr/bin/env node
// Transcrição de áudio ou vídeo (áudio do WhatsApp, reunião, gravação do celular, live).
// Portado do SMHUB (transcrever.js + transcrever-longo.js): Deepgram, pedaços de 1 h para arquivos longos.
//   node ferramentas/video/transcrever.js <arquivo> [--saida <base-sem-extensao>] [--idioma pt-BR|en|multi] [--termos "a;b"]
//   node ferramentas/video/transcrever.js --de-resposta <resposta-deepgram.json> [--saida <base>]   (sem internet: reprocessa uma resposta salva)
// Gera <base>.json (falas e palavras com tempo), <base>.txt (uma fala por linha) e <base>.srt (rascunho de legenda).
// A chave fica só no .env da raiz do espaço (DEEPGRAM_API_KEY) e nunca é impressa.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ff = require('./lib/ffmpeg');
const { falasDePalavras, srt } = require('./lib/legenda');

const PEDACO = 3600;
function erro(m) { console.error('Erro: ' + m); process.exit(1); }
const hms = (s) => new Date(Math.max(0, s) * 1000).toISOString().slice(11, 19);

// Resposta do Deepgram -> { duracao, falas[{ini,fim,texto}], palavras[{word,punctuated_word,start,end}] }, deslocada por `desloc`.
function daResposta(j, desloc = 0) {
  const alt = (((j.results || {}).channels || [])[0] || {}).alternatives?.[0] || {};
  const palavras = (alt.words || []).map((w) => ({ ...w, start: +(w.start + desloc).toFixed(3), end: +(w.end + desloc).toFixed(3) }));
  let falas = ((j.results || {}).utterances || []).map((u) => ({ ini: +(u.start + desloc).toFixed(2), fim: +(u.end + desloc).toFixed(2), texto: u.transcript }));
  if (!falas.length && alt.transcript) falas = [{ ini: desloc, fim: palavras.length ? palavras.at(-1).end : desloc, texto: alt.transcript }];
  const duracao = (j.metadata && j.metadata.duration) || (palavras.length ? palavras.at(-1).end - desloc + 0.5 : 0);
  return { duracao, falas, palavras };
}

function gravar(base, dados) {
  fs.mkdirSync(path.dirname(path.resolve(base)), { recursive: true });
  const legenda = falasDePalavras(dados.palavras, dados.duracao);
  fs.writeFileSync(base + '.json', JSON.stringify(dados, null, 2));
  fs.writeFileSync(base + '.txt', dados.falas.map((f) => `${hms(f.ini)} ${f.texto}`).join('\n') + '\n');
  fs.writeFileSync(base + '.srt', srt(legenda), 'utf8');
  console.log(`Pronto: ${dados.falas.length} falas, ${(dados.duracao / 60).toFixed(1)} min -> ${base}.json, .txt e .srt (rascunho de legenda: ${legenda.length} blocos)`);
}

async function enviar(arquivo, idioma, termos, chave) {
  const qs = new URLSearchParams({ model: 'nova-3', language: idioma, smart_format: 'true', punctuate: 'true', utterances: 'true' });
  for (const t of termos) qs.append('keyterm', t);
  for (let tent = 1; tent <= 3; tent++) {
    let resp;
    try {
      resp = await fetch('https://api.deepgram.com/v1/listen?' + qs, { method: 'POST', headers: { Authorization: 'Token ' + chave, 'Content-Type': 'audio/ogg' }, body: fs.readFileSync(arquivo) });
    } catch (e) {
      if (tent === 3) throw new Error(`sem conexão com o Deepgram (${(e.cause && e.cause.code) || e.message})`);
      continue;
    }
    if (resp.ok) return resp.json();
    if ([401, 402, 403].includes(resp.status)) {
      throw new Error(`o Deepgram respondeu HTTP ${resp.status}${resp.status === 402 ? ' (sem crédito)' : ' (chave recusada: confira DEEPGRAM_API_KEY no .env)'}`);
    }
    if (tent === 3) throw new Error(`o Deepgram respondeu HTTP ${resp.status}`);
  }
}

async function main() {
  const v = process.argv.slice(2);
  const op = (k, d) => { const i = v.indexOf('--' + k); return i >= 0 ? v[i + 1] : d; };
  const resposta = op('de-resposta');
  if (resposta) {
    if (!fs.existsSync(resposta)) erro(`arquivo não existe: ${resposta}`);
    const base = op('saida', resposta.replace(/\.json$/i, '') + '-transcricao');
    return gravar(base, daResposta(JSON.parse(fs.readFileSync(resposta, 'utf8'))));
  }
  const arquivo = v[0];
  if (!arquivo || arquivo.startsWith('--')) erro('uso: node ferramentas/video/transcrever.js <arquivo> [--saida <base>] [--idioma pt-BR] [--termos "a;b"]');
  if (!fs.existsSync(arquivo)) erro(`arquivo não existe: ${arquivo}`);
  const idioma = op('idioma', 'pt-BR');
  if (!['pt-BR', 'en', 'multi'].includes(idioma)) erro('--idioma deve ser pt-BR, en ou multi');
  const termos = (op('termos', '') || '').split(';').map((s) => s.trim()).filter(Boolean);
  const base = op('saida', arquivo.replace(/\.[^.\\/]+$/, '') + '-transcricao');
  const chave = process.env.DEEPGRAM_API_KEY || ff.lerEnv().DEEPGRAM_API_KEY;
  if (!chave) erro('DEEPGRAM_API_KEY não está no .env. Sem a chave: use a transcrição do próprio WhatsApp/celular e cole o texto na conversa.');
  let bin;
  try { bin = ff.get(); } catch (e) { erro(e.message); }
  const dur = parseFloat(spawnSync(bin.ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', arquivo], { encoding: 'utf8' }).stdout);
  if (!Number.isFinite(dur)) erro('não consegui ler a duração do arquivo');
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'transcricao-'));
  const total = { duracao: dur, falas: [], palavras: [] };
  try {
    for (let ini = 0, n = 0; ini < dur; ini += PEDACO, n++) {
      const pedaco = path.join(tmp, `p${n}.ogg`);
      const r = spawnSync(bin.ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-ss', String(ini), '-t', String(PEDACO), '-i', arquivo, '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'libopus', '-b:a', '32k', pedaco], { encoding: 'utf8' });
      if (r.status !== 0) erro(`o ffmpeg não conseguiu extrair o áudio (pedaço ${n + 1}):\n${r.stderr}`);
      let j;
      try { j = await enviar(pedaco, idioma, termos, chave); } catch (e) { erro(e.message + '. Nada foi gravado.'); }
      const p = daResposta(j, ini);
      total.falas.push(...p.falas);
      total.palavras.push(...p.palavras);
      if (dur > PEDACO) console.log(`pedaço ${n + 1}/${Math.ceil(dur / PEDACO)} ok (${p.falas.length} falas)`);
    }
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  gravar(base, total);
}

if (require.main === module) main();
module.exports = { daResposta, gravar, enviar };
