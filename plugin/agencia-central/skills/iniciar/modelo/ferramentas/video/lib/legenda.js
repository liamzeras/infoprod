// Legendas. Portado do SMHUB (lib/legenda.js + rascunho-legenda.js), com o estilo vindo da marca.
//   srtParaAss: SRT -> ASS queimável, com fonte e cores da marca, tempos deslocados ao trecho.
//   overlayAss: crédito (fixo) e gancho (0 a 2,5 s).
//   falasDePalavras: palavras com tempo (transcrição) -> falas de legenda (até 2 linhas de 32).
//   srt / parseSrt / tempo: utilitários.
const W = 1080, H = 1920;
const MAX_LINHA = 32, MAX_FALA = 64, MAX_DUR = 4.5, MIN_DUR = 0.8, PAUSA = 0.6, CAUDA = 0.15, EMENDA = 0.2;

function tempo(s) { // "hh:mm:ss[.,ms]", "mm:ss" ou segundos -> segundos
  s = String(s).trim().replace(',', '.');
  if (/^\d+(\.\d+)?$/.test(s)) return parseFloat(s);
  let m = s.match(/^(\d+):(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/);
  if (m) return parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60 + parseFloat(m[3]);
  m = s.match(/^(\d+):(\d{1,2}(?:\.\d+)?)$/);
  if (m) return parseInt(m[1], 10) * 60 + parseFloat(m[2]);
  return NaN;
}

function assTempo(t) {
  const cs = Math.round(Math.max(0, t) * 100);
  const h = Math.floor(cs / 360000), m = Math.floor(cs / 6000) % 60, s = Math.floor(cs / 100) % 60, c = cs % 100;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(c).padStart(2, '0')}`;
}

function srtTempo(s) {
  const ms = Math.max(0, Math.round(s * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
  const p = (n, k = 2) => String(n).padStart(k, '0');
  return `${p(h)}:${p(m)}:${p(sec)},${p(ms % 1000, 3)}`;
}

function parseSrt(txt) {
  txt = txt.replace(/^﻿/, '').replace(/\r/g, '');
  const out = [];
  for (const bloco of txt.split(/\n\s*\n/)) {
    const ls = bloco.split('\n').filter((l) => l.trim() !== '');
    const i = ls.findIndex((l) => l.includes('-->'));
    if (i < 0) continue;
    const [a, b] = ls[i].split('-->');
    const ini = tempo(a), fim = tempo(b.trim().split(/\s+/)[0]);
    if (isNaN(ini) || isNaN(fim)) continue;
    out.push({ ini, fim, texto: ls.slice(i + 1).join(' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() });
  }
  return out;
}

// Quebra em até 2 linhas equilibradas, preferindo quebrar depois de vírgula/ponto.
function quebrar(t, max = MAX_LINHA, sep = '\\N') {
  if (t.length <= max) return t;
  const pal = t.split(' ');
  let melhor = null;
  for (let i = 1; i < pal.length; i++) {
    const a = pal.slice(0, i).join(' '), b = pal.slice(i).join(' ');
    const sc = Math.max(a.length, b.length) + (/[,.!?]$/.test(a) ? -4 : 0);
    if (!melhor || sc < melhor.sc) melhor = { a, b, sc };
  }
  return melhor ? `${melhor.a}${sep}${melhor.b}` : t;
}

const esc = (t) => t.replace(/\{/g, '(').replace(/\}/g, ')');

// "#d7261e" -> "&H001E26D7" (ASS usa BGR).
function corAss(hex, alfa = '00') {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return null;
  const [r, g, b] = [m[1].slice(0, 2), m[1].slice(2, 4), m[1].slice(4, 6)];
  return `&H${alfa}${b}${g}${r}`.toUpperCase();
}

function cabecalho(estilos) {
  return `[Script Info]
ScriptType: v4.00+
PlayResX: ${W}
PlayResY: ${H}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
${estilos}

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
}

// estilo: { fonte, cor, contorno } da marca (opcional). Padrão: Arial branco, contorno preto.
function estiloLegenda(estilo = {}) {
  const fonte = (estilo.fonte || 'Arial').replace(/,/g, ' ');
  const cor = corAss(estilo.cor) || '&H00FFFFFF';
  const contorno = corAss(estilo.contorno) || '&H00000000';
  return `Style: Leg,${fonte},68,${cor},${cor},${contorno},&H80000000,-1,0,0,0,100,100,0,0,1,6,2,2,30,30,520,1`;
}

// Tempos da legenda são do original; desloca por `inicio` e descarta o que cai fora de [inicio, fim].
function srtParaAss(srtTxt, inicio, fim, estilo) {
  let ev = '';
  for (const c of parseSrt(srtTxt)) {
    if (c.fim <= inicio || c.ini >= fim || !c.texto) continue;
    const a = Math.max(c.ini, inicio) - inicio, b = Math.min(c.fim, fim) - inicio;
    ev += `Dialogue: 0,${assTempo(a)},${assTempo(b)},Leg,,0,0,0,,${quebrar(esc(c.texto))}\n`;
  }
  return cabecalho(estiloLegenda(estilo)) + ev;
}

function overlayAss({ credit, hook, creditoY, duracao, estilo = {} }) {
  const destaque = corAss(estilo.destaque) || '&H00FFFFFF';
  const fonte = (estilo.fonte || 'Arial').replace(/,/g, ' ');
  const est = [
    `Style: Cred,${fonte},40,&H33FFFFFF,&H33FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,1,7,0,0,0,1`,
    `Style: Hook,${fonte},84,${destaque},${destaque},&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,7,2,8,50,50,140,1`,
  ].join('\n');
  let ev = '';
  if (credit) ev += `Dialogue: 1,${assTempo(0)},${assTempo(duracao)},Cred,,0,0,0,,{\\pos(30,${creditoY + 24})}${esc(credit)}\n`;
  if (hook) ev += `Dialogue: 1,${assTempo(0)},${assTempo(Math.min(2.5, duracao))},Hook,,0,0,0,,${quebrar(esc(hook), 22)}\n`;
  return cabecalho(est) + ev;
}

// Palavras [{word|punctuated_word, start, end}] -> falas [{ini, fim, txt}] com as regras do SMHUB.
function falasDePalavras(words, duracao) {
  const out = [];
  let cur = null;
  for (const w of words) {
    const txt = w.punctuated_word || w.word;
    if (cur) {
      const gap = w.start - cur.fim;
      const novoTxt = cur.txt + ' ' + txt;
      const fimDeFrase = /[.!?]$/.test(cur.txt) && cur.txt.length > 12;
      const virgula = /,$/.test(cur.txt) && cur.txt.length > 28;
      if (gap > PAUSA || w.end - cur.ini > MAX_DUR || novoTxt.length > MAX_FALA || fimDeFrase || virgula) { out.push(cur); cur = null; }
    }
    if (!cur) cur = { ini: w.start, fim: w.end, txt };
    else { cur.fim = w.end; cur.txt += ' ' + txt; }
  }
  if (cur) out.push(cur);
  for (let i = 0; i < out.length; i++) {
    const f = out[i], prox = out[i + 1];
    f.txt = quebrar(f.txt.replace(/[.]+$/, '').replace(/\s+/g, ' ').trim(), MAX_LINHA, '\n');
    f.fim = Math.min(f.fim + CAUDA, prox ? prox.ini : duracao);
    if (f.fim - f.ini < MIN_DUR) f.fim = Math.min(f.ini + MIN_DUR, prox ? prox.ini : duracao);
    if (prox && prox.ini - f.fim < EMENDA) f.fim = prox.ini;
  }
  return out.filter((f) => f.txt);
}

const srt = (falas) => falas.map((f, i) => `${i + 1}\n${srtTempo(f.ini)} --> ${srtTempo(f.fim)}\n${f.txt}\n`).join('\n');

module.exports = { tempo, srtTempo, parseSrt, quebrar, corAss, srtParaAss, overlayAss, falasDePalavras, srt, assTempo };
