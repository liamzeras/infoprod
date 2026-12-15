#!/usr/bin/env node
// Acha os melhores trechos de uma gravação longa a partir da transcrição (saída do transcrever.js).
// Portado do SMHUB (achar-momentos.js), com palavras de negócio no lugar das de gameplay.
//   node ferramentas/video/momentos.js <transcricao.json> [--top 10] [--janela 30] [--de hh:mm:ss] [--ate hh:mm:ss]
// Pontua janelas por reação, dica, oferta e densidade de fala; descarta papo de bastidor (pix, link, sorteio).
// Imprime "inicio fim pontos | texto". Traga o DOBRO da meta: parte vai ser recusada.
'use strict';
const fs = require('fs');

function erro(m) { console.error('Erro: ' + m); process.exit(1); }
const a = process.argv.slice(2);
if (!a[0] || !fs.existsSync(a[0])) erro('uso: node ferramentas/video/momentos.js <transcricao.json> [--top 10] [--janela 30]');
const op = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const seg = (t) => String(t).split(':').reduce((s, x) => s * 60 + +x, 0);
const hms = (s) => new Date(Math.max(0, s) * 1000).toISOString().slice(11, 19);

const FORTE = /(meu deus|n[aã]o acredito|olha isso|olha que|segredo|ningu[eé]m (sabe|conta)|o truque|a dica|nunca|sempre|erro|melhor|pior|antes e depois|incr[ií]vel|absurd|kkk|hahaha|caramba|nossa senhora)/giu;
const MEDIO = /(olha|gente|nossa|caraca|eita|vixe|sabe|imagina|promo[cç][aã]o|desconto|gr[aá]tis|novidade|lan[cç]amento|s[oó] hoje|[uú]ltim[oa]s?)/giu;
const LIXO = /(pix|link na bio|cupom de desconto do patrocinador|sorteio|inscrev|deixa o like|patrocin|chave pix|testando o som|t[aá] gravando)/iu;

function pontuar(falas, { de = 0, ate = Infinity, top = 10, janela = 30 } = {}) {
  const jan = [];
  for (let i = 0; i < falas.length; i++) {
    const f0 = falas[i];
    if (f0.ini < de || f0.ini > ate) continue;
    const grupo = [];
    for (let j = i; j < falas.length && falas[j].fim - f0.ini <= janela; j++) grupo.push(falas[j]);
    const txt = grupo.map((f) => f.texto).join(' ');
    if (LIXO.test(txt) || grupo.length < 2) continue;
    const p = (txt.match(FORTE) || []).length * 3 + (txt.match(MEDIO) || []).length + (txt.match(/[!?]/g) || []).length * 0.5 + grupo.length * 0.3;
    jan.push({ ini: f0.ini, fim: grupo.at(-1).fim, p, txt });
  }
  jan.sort((x, y) => y.p - x.p);
  const esc = [];
  for (const j of jan) { if (esc.some((e) => j.ini < e.fim + 5 && e.ini < j.fim + 5)) continue; esc.push(j); if (esc.length >= top) break; }
  return esc.sort((x, y) => x.ini - y.ini);
}

if (require.main === module) {
  const { falas } = JSON.parse(fs.readFileSync(a[0], 'utf8'));
  const r = pontuar(falas || [], { de: seg(op('de', '0')), ate: op('ate') ? seg(op('ate')) : Infinity, top: +op('top', 10), janela: +op('janela', 30) });
  if (!r.length) console.log('Nenhum trecho forte encontrado.');
  for (const e of r) console.log(`${hms(e.ini - 1.5)} ${hms(e.fim + 1)} ${e.p.toFixed(0).padStart(3)} | ${e.txt.slice(0, 170)}`);
}
module.exports = { pontuar };
