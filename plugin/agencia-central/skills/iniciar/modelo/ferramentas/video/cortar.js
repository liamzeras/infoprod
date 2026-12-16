#!/usr/bin/env node
// Cortador 9:16 com legenda, crédito e gancho. Portado do SMHUB (src/clip.js). Só Node + ffmpeg.
//   node ferramentas/video/cortar.js --entrada <video> --inicio <hh:mm:ss> --fim <hh:mm:ss> --saida <arquivo.mp4>
//     [--layout auto|blur|center|stack]   auto: vertical (celular) -> center; horizontal -> blur
//     [--destaque x,y,w,h]                obrigatório com stack (rosto ou produto, em pixels do original)
//     [--legenda <arquivo.srt|.ass>]      tempos relativos ao início do VÍDEO ORIGINAL
//     [--cobrir y,h]                      faixa escura para esconder legenda que já veio queimada
//     [--credito "@perfil"]               crédito fixo na tela
//     [--gancho "texto"]                  frase no topo nos primeiros 2,5 s
//     [--marca clientes/<id>/marca.md]    fonte e cores da legenda vêm da marca
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const ff = require('./lib/ffmpeg');
const { tempo, srtParaAss, overlayAss } = require('./lib/legenda');
const { montar } = require('./lib/layouts');

function erro(msg) { console.error('Erro: ' + msg); process.exit(1); }

function args(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) erro(`argumento inesperado: ${argv[i]}`);
    const k = argv[i].slice(2);
    if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) erro(`falta o valor de --${k}`);
    a[k] = argv[++i];
  }
  return a;
}

function nums(s, n, nome) {
  const v = String(s).split(',').map(Number);
  if (v.length !== n || v.some((x) => !Number.isFinite(x) || x < 0)) erro(`--${nome} deve ter ${n} números separados por vírgula`);
  return v;
}

// Lê fonte e cores da seção Visual do marca.md: "**Cores (hex):** #1d1d1b (carvão), #f2b705 ..." e "**Fontes:** Anton (títulos)".
function estiloDaMarca(arquivo) {
  if (!arquivo) return {};
  if (!fs.existsSync(arquivo)) erro(`marca não encontrada: ${arquivo}`);
  const t = fs.readFileSync(arquivo, 'utf8');
  const cores = ((t.match(/\*\*Cores \(hex\):\*\*([^\n]*)/) || [])[1] || '').match(/#[0-9a-f]{6}/gi) || [];
  const fonte = (((t.match(/\*\*Fontes:\*\*([^\n]*)/) || [])[1] || '').split(/[(,]/)[0] || '').trim();
  // legenda branca (legível); contorno na cor mais escura da marca; gancho na mais clara (contraste)
  const lum = (h) => { const n = parseInt(h.slice(1), 16); return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255); };
  const ord = [...cores].sort((a, b) => lum(a) - lum(b));
  const escura = ord[0] && lum(ord[0]) < 90 ? ord[0] : undefined;
  const clara = ord.length && lum(ord[ord.length - 1]) > 140 ? ord[ord.length - 1] : undefined;
  return { fonte: fonte || undefined, cor: '#ffffff', contorno: escura, destaque: clara };
}

function main() {
  const a = args(process.argv.slice(2));
  const conhecidos = ['entrada', 'inicio', 'fim', 'saida', 'layout', 'destaque', 'legenda', 'cobrir', 'credito', 'gancho', 'marca'];
  for (const k of Object.keys(a)) if (!conhecidos.includes(k)) erro(`opção desconhecida: --${k}`);
  for (const k of ['entrada', 'inicio', 'fim', 'saida']) if (!a[k]) erro(`falta --${k}`);
  if (!fs.existsSync(a.entrada)) erro(`arquivo de entrada não existe: ${a.entrada}`);
  const ini = tempo(a.inicio), fim = tempo(a.fim);
  if (isNaN(ini)) erro(`--inicio inválido: ${a.inicio} (use hh:mm:ss)`);
  if (isNaN(fim)) erro(`--fim inválido: ${a.fim} (use hh:mm:ss)`);
  if (fim <= ini) erro(`--fim (${a.fim}) precisa ser depois de --inicio (${a.inicio})`);
  const destaque = a.destaque ? nums(a.destaque, 4, 'destaque') : null;
  const cobrir = a.cobrir ? nums(a.cobrir, 2, 'cobrir') : null;
  if (a.legenda && !fs.existsSync(a.legenda)) erro(`arquivo de legenda não existe: ${a.legenda}`);
  if (a.legenda && !/\.(srt|ass)$/i.test(a.legenda)) erro('--legenda deve ser .srt ou .ass');
  const estilo = estiloDaMarca(a.marca);

  let bin;
  try { bin = ff.get(); } catch (e) { erro(e.message); }
  const { ffmpeg, ffprobe } = bin;
  const pr = spawnSync(ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', a.entrada], { encoding: 'utf8' });
  if (pr.status !== 0) erro('não consegui ler o vídeo de entrada (arquivo corrompido?)');
  const info = JSON.parse(pr.stdout);
  const { width: w, height: h } = info.streams[0];
  const durTotal = parseFloat(info.format.duration);
  if (ini >= durTotal) erro(`--inicio (${a.inicio}) está além do fim do vídeo (${durTotal.toFixed(1)} s)`);
  const fimReal = Math.min(fim, durTotal);
  const dur = fimReal - ini;

  let layout = a.layout || 'auto';
  if (layout === 'auto') layout = h > w ? 'center' : 'blur';
  if (!['blur', 'center', 'stack'].includes(layout)) erro(`--layout deve ser auto, blur, center ou stack (recebido: ${layout})`);
  if (layout === 'stack' && !destaque) erro('o layout stack exige --destaque x,y,w,h');
  if (destaque && (destaque[0] + destaque[2] > w || destaque[1] + destaque[3] > h)) erro(`--destaque sai do quadro (${w}x${h})`);

  // ffmpeg roda numa pasta temporária com nomes relativos nos filtros (evita escapar "C:\..." no Windows).
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'video-'));
  try {
    const m = montar(layout, { w, h, facecam: destaque });
    let g = m.graph, ultimo = 'base', n = 0;
    const prox = () => `s${++n}`;
    if (cobrir) {
      const o = prox();
      g += `;[${ultimo}]drawbox=x=0:y=${cobrir[0]}:w=1080:h=${cobrir[1]}:color=black@0.85:t=fill[${o}]`;
      ultimo = o;
    }
    if (a.legenda) {
      const o = prox();
      if (/\.srt$/i.test(a.legenda)) {
        fs.writeFileSync(path.join(tmp, 'leg.ass'), srtParaAss(fs.readFileSync(a.legenda, 'utf8'), ini, fimReal, estilo));
        g += `;[${ultimo}]ass=leg.ass[${o}]`;
      } else {
        fs.copyFileSync(a.legenda, path.join(tmp, 'leg.ass'));
        g += `;[${ultimo}]setpts=PTS+${ini}/TB,ass=leg.ass,setpts=PTS-${ini}/TB[${o}]`;
      }
      ultimo = o;
    }
    if (a.credito || a.gancho) {
      const o = prox();
      fs.writeFileSync(path.join(tmp, 'ov.ass'), overlayAss({ credit: a.credito, hook: a.gancho, creditoY: m.gameTop, duracao: dur, estilo }));
      g += `;[${ultimo}]ass=ov.ass[${o}]`;
      ultimo = o;
    }
    g += `;[${ultimo}]fps=30,format=yuv420p[v]`;

    const out = path.resolve(a.saida);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const cmd = ['-y', '-hide_banner', '-loglevel', 'error', '-ss', String(ini), '-t', String(dur), '-i', path.resolve(a.entrada),
      '-filter_complex', g, '-map', '[v]', '-map', '0:a:0?',
      '-c:v', 'libx264', '-preset', process.env.VIDEO_PRESET || 'medium', '-crf', '20',
      '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '160k',
      '-movflags', '+faststart', '-t', String(dur), out];
    const r = spawnSync(ffmpeg, cmd, { cwd: tmp, encoding: 'utf8' });
    if (r.status !== 0) erro('o ffmpeg falhou:\n' + (r.stderr || r.error));
    const params = { ...a, entrada: path.resolve(a.entrada), saida: out, layout, inicio_s: ini, fim_s: fimReal, duracao_s: dur, original: { w, h }, estilo, gerado_em: new Date().toISOString() };
    fs.writeFileSync(out.replace(/\.mp4$/i, '') + '.json', JSON.stringify(params, null, 2));
    console.log(`Pronto: ${out} (${dur.toFixed(2)} s, layout ${layout})`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
if (require.main === module) main();
module.exports = { estiloDaMarca };
