#!/usr/bin/env node
// Narração do dono por cima do vídeo. Portado do SMHUB (src/narracao.js).
// O dono grava TODAS as falas do roteiro num áudio só (celular ou WhatsApp); a ferramenta acha cada
// fala, corta, trata o som e encaixa no ponto certo do vídeo.
//
//   node ferramentas/video/narrar.js separar <roteiro.md> <gravacao> [--de-resposta <deepgram.json>] [--termos "a;b"]
//   node ferramentas/video/narrar.js montar  <roteiro.md> --video <arquivo.mp4> [--id v01] [--saida <mp4>]
//        [--marca clientes/<id>/marca.md] [--sem-legenda] [--fundo 0.2]
//   node ferramentas/video/narrar.js rascunho <roteiro.md> [--id v01]
//        voz do Windows só para conferir o tempo das falas antes do dono gravar (não publicar)
//
// Marcas no roteiro (uma fala por linha, texto entre aspas):
//   - **0 s**: "..."     antes do vídeo começar (primeiro quadro congelado)
//   - **⏸ 4 s**: "..."   o vídeo congela no segundo 4 enquanto a fala toca, depois continua
//   - **▶ 2 s**: "..."   a fala entra por cima do vídeo andando (o som original abaixa)
//   - **fim**: "..."     depois do último quadro (congelado)
// Vários vídeos no mesmo roteiro: uma seção "### v01", "### v02"... e, na gravação, o dono diz
// "vídeo um", "vídeo dois" antes das falas de cada um. Repetiu uma fala? Vale a última tomada.
// Saída do separar: <pasta do roteiro>/narracao/<id>/NN.wav + narracao.json.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const ff = require('./lib/ffmpeg');
const leg = require('./lib/legenda');

function erro(m) { console.error('Erro: ' + m); process.exit(1); }
function rodar(exe, args, opts = {}) {
  const r = spawnSync(exe, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...opts });
  if (r.error || r.status !== 0) throw new Error(`${path.basename(exe)} falhou:\n${(r.stderr || (r.error && r.error.message) || '').slice(-1500)}`);
  return r.stdout;
}
const duracao = (arq) => parseFloat(rodar(ff.get().ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', arq]));
const temAudio = (arq) => rodar(ff.get().ffprobe, ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', arq]).trim() !== '';
const f3 = (x) => (+x).toFixed(3);
const pastaNarr = (roteiro, id) => path.join(path.dirname(path.resolve(roteiro)), 'narracao', id);

// ---------- roteiro ----------
function parseMarca(m) {
  const t = m.replace(/[*:]/g, ' ').trim();
  if (/\bfim\b/i.test(t)) return { marca: 'fim', segundo: null, tipo: 'congela' };
  const n = t.match(/(\d+(?:[.,]\d+)?)\s*s\b/i);
  if (!n) return null;
  const s = parseFloat(n[1].replace(',', '.'));
  if (/▶|por cima|sobre/i.test(t)) return { marca: `▶ ${s} s`, segundo: s, tipo: 'sobre' };
  return s === 0 ? { marca: '0 s', segundo: 0, tipo: 'congela' } : { marca: `⏸ ${s} s`, segundo: s, tipo: 'congela' };
}

function parseRoteiro(txt) {
  const out = {};
  let cur = 'v01', secoes = false;
  for (const l of txt.replace(/\r/g, '').split('\n')) {
    let m = l.match(/^###\s+([a-z]\d+)\b/i);
    if (m) { cur = m[1].toLowerCase(); out[cur] = out[cur] || []; secoes = true; continue; }
    if (secoes && /^#{1,3}\s/.test(l)) { cur = null; continue; }
    if (!cur) continue;
    m = l.match(/^\s*[-*]\s+\*\*(.+?)\*\*\s*[:—–-]?\s*(.*)$/);
    if (!m) continue;
    const marca = parseMarca(m[1]);
    if (!marca) continue;
    const q = m[2].match(/[“"](.+)[”"]\s*$/);
    if (!q) continue;
    (out[cur] = out[cur] || []).push({ ...marca, texto: q[1].trim() });
  }
  for (const k of Object.keys(out)) if (!out[k].length) delete out[k];
  return out;
}

function lerRoteiro(arq) {
  if (!arq || !fs.existsSync(arq)) erro('roteiro não encontrado: ' + arq);
  const r = parseRoteiro(fs.readFileSync(arq, 'utf8'));
  if (!Object.keys(r).length) erro('o roteiro não tem falas com marca. Formato: - **⏸ 4 s**: "texto da fala"  (veja o topo deste arquivo)');
  return r;
}

// ---------- texto ----------
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
const UN = 'zero um dois tres quatro cinco seis sete oito nove dez onze doze treze catorze quatorze quinze dezesseis dezessete dezoito dezenove'.split(' ');
const DEZ = { vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50 };
function numero(t, i) { // número por extenso ou dígito a partir de t[i]; devolve {n, len}
  const w = t[i];
  if (w === undefined) return null;
  if (/^\d+$/.test(w)) return { n: +w, len: 1 };
  if (w === 'uma') return { n: 1, len: 1 };
  if (w === 'duas') return { n: 2, len: 1 };
  if (DEZ[w]) {
    if (t[i + 1] === 'e' && t[i + 2] !== undefined) { const u = UN.indexOf(t[i + 2] === 'uma' ? 'um' : t[i + 2] === 'duas' ? 'dois' : t[i + 2]); if (u > 0 && u < 10) return { n: DEZ[w] + u, len: 3 }; }
    return { n: DEZ[w], len: 1 };
  }
  const u = UN.indexOf(w);
  return u >= 0 ? { n: u === 15 ? 14 : u > 15 ? u - 1 : u, len: 1 } : null;
}
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const igual = (a, b) => a === b || (a.length >= 5 && b.length >= 5 && lev(a, b) <= 1);
function dice(a, b) {
  const m = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = igual(a[i - 1], b[j - 1]) ? m[i - 1][j - 1] + 1 : Math.max(m[i - 1][j], m[i][j - 1]);
  return 2 * m[a.length][b.length] / (a.length + b.length);
}

// Janela de palavras mais parecida com `alvo` em pal[de..ate). Entre tomadas parecidas fica a última.
function acharFala(pal, de, ate, alvo, minimo = 0.6) {
  const n = alvo.length, cand = [];
  for (let s = de; s < ate; s++) {
    let melhor = null;
    for (let w = Math.max(1, Math.floor(n * 0.7)); w <= Math.ceil(n * 1.3) + 1 && s + w <= ate; w++) {
      const sc = dice(alvo, pal.slice(s, s + w).map((p) => p.n));
      if (!melhor || sc > melhor.sc + 1e-9) melhor = { s, e: s + w, sc };
    }
    if (melhor && melhor.sc >= minimo) cand.push(melhor);
  }
  if (!cand.length) return null;
  const top = Math.max(...cand.map((c) => c.sc));
  const picos = [];
  for (const c of [...cand].sort((x, y) => y.sc - x.sc || x.s - y.s)) if (!picos.some((p) => c.s < p.e && p.s < c.e)) picos.push(c);
  const bons = picos.filter((p) => p.sc >= Math.max(minimo, top - 0.15));
  return bons.reduce((x, y) => (y.s > x.s ? y : x));
}

// ---------- separar ----------
function tratar(entrada, ini, fim, saida) {
  const af = 'highpass=f=80,silenceremove=stop_periods=-1:stop_duration=0.6:stop_silence=0.25:stop_threshold=-45dB,afftdn,acompressor,loudnorm=I=-14:TP=-1.5:LRA=11';
  rodar(ff.get().ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-ss', ini.toFixed(3), '-t', (fim - ini).toFixed(3), '-i', entrada, '-af', af, '-ar', '48000', '-ac', '1', saida]);
}

async function separar(roteiroArq, audio, o) {
  const roteiro = lerRoteiro(roteiroArq);
  if (!audio || !fs.existsSync(audio)) erro('gravação não encontrada: ' + audio);
  const ids = Object.keys(roteiro);
  const base = path.join(path.dirname(path.resolve(roteiroArq)), 'narracao');
  fs.mkdirSync(base, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'narracao-'));
  try {
    const wav = path.join(tmp, 'voz.wav');
    rodar(ff.get().ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-i', audio, '-vn', '-ac', '1', '-ar', '48000', wav]);
    let resp;
    if (o['de-resposta']) resp = JSON.parse(fs.readFileSync(o['de-resposta'], 'utf8'));
    else {
      const chave = process.env.DEEPGRAM_API_KEY || ff.lerEnv().DEEPGRAM_API_KEY;
      if (!chave) erro('DEEPGRAM_API_KEY não está no .env. Sem a chave, a narração não é separada sozinha: o dono pode gravar uma fala por áudio e você usa "montar" com os arquivos em narracao/<id>/01.wav, 02.wav...');
      const ogg = path.join(tmp, 'voz.ogg');
      rodar(ff.get().ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-i', audio, '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'libopus', '-b:a', '32k', ogg]);
      const termos = (o.termos || '').split(';').map((s) => s.trim()).filter(Boolean);
      resp = await require('./transcrever').enviar(ogg, 'pt-BR', termos, chave);
      fs.writeFileSync(path.join(base, 'transcricao.json'), JSON.stringify(resp, null, 2));
    }
    const alt = (((resp.results || {}).channels || [])[0] || {}).alternatives?.[0] || {};
    const pal = [];
    for (const w of alt.words || []) for (const n of norm(w.punctuated_word || w.word)) pal.push({ n, ini: w.start, fim: w.end });
    if (!pal.length) erro('a transcrição veio vazia: a gravação tem voz?');

    // blocos: "vídeo <n>" ou "clipe <n>" (vale a última vez que o número foi dito)
    const toks = pal.map((p) => p.n), marcas = {};
    for (let i = 0; i < pal.length; i++) {
      if (!['video', 'clipe'].includes(pal[i].n)) continue;
      const r = numero(toks, i + 1);
      if (r) marcas[r.n] = { ini: i, corpo: i + 1 + r.len };
    }
    const pos = Object.values(marcas).map((m) => m.ini).sort((a, b) => a - b);

    let falhou = 0;
    for (const id of ids) {
      const dir = path.join(base, id), falas = roteiro[id];
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      let de = 0, ate = pal.length;
      if (ids.length > 1) {
        const mk = marcas[parseInt(id.slice(1), 10)];
        if (!mk) {
          console.log(`\n${id}: não ouvi "vídeo ${parseInt(id.slice(1), 10)}" na gravação (0/${falas.length} falas)`);
          falas.forEach((f) => { f.faltando = true; });
          fs.writeFileSync(path.join(dir, 'narracao.json'), JSON.stringify(falas, null, 2));
          falhou++; continue;
        }
        de = mk.corpo; ate = pos.find((p) => p > mk.ini) ?? pal.length;
      }
      let ach = 0;
      const linhas = [];
      falas.forEach((f, i) => {
        const nn = String(i + 1).padStart(2, '0');
        const r = acharFala(pal, de, ate, norm(f.texto));
        if (!r) { f.faltando = true; linhas.push(`  ${nn} FALTANDO  "${f.texto}"`); return; }
        const ini = Math.max(0, pal[r.s].ini - 0.12), fim = pal[r.e - 1].fim + 0.2;
        tratar(wav, ini, fim, path.join(dir, nn + '.wav'));
        f.arquivo = nn + '.wav'; f.duracao = +duracao(path.join(dir, nn + '.wav')).toFixed(3); f.similaridade = +r.sc.toFixed(2);
        f.ouvi = pal.slice(r.s, r.e).map((p) => p.n).join(' '); f.gravacao = { ini: +ini.toFixed(2), fim: +fim.toFixed(2) };
        ach++;
        linhas.push(`  ${nn} ok (${r.sc.toFixed(2)}, ${f.duracao.toFixed(1)} s) ouvi: "${f.ouvi}"`);
      });
      fs.writeFileSync(path.join(dir, 'narracao.json'), JSON.stringify(falas, null, 2));
      console.log(`\n${id}: ${ach}/${falas.length} falas achadas${ach < falas.length ? `, ${falas.length - ach} faltando (peça ao dono para regravar só essas)` : ''}`);
      linhas.forEach((x) => console.log(x));
      if (ach < falas.length) falhou++;
    }
    console.log(`\nPronto em ${path.relative(process.cwd(), base) || base}. Próximo: narrar.js montar <roteiro> --video <corte.mp4>${ids.length > 1 ? ' --id <v01>' : ''}`);
    return falhou;
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

// ---------- rascunho (voz do Windows) ----------
function rascunho(roteiroArq, o) {
  if (process.platform !== 'win32') erro('o rascunho usa a voz do Windows; neste computador, grave as falas e use "separar"');
  const roteiro = lerRoteiro(roteiroArq);
  const ids = o.id ? [o.id] : Object.keys(roteiro);
  for (const id of ids) {
    const falas = roteiro[id];
    if (!falas) erro(`o roteiro não tem a seção ${id}`);
    const dir = pastaNarr(roteiroArq, id);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    falas.forEach((f, i) => {
      const nn = String(i + 1).padStart(2, '0'), cru = path.join(dir, nn + '-cru.wav'), arq = path.join(dir, nn + '.wav');
      const txt = path.join(dir, nn + '.txt');
      fs.writeFileSync(txt, f.texto, 'utf8');
      const ps = "Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; " +
        "$v = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -eq 'pt-BR' } | Select-Object -First 1; if ($v) { $s.SelectVoice($v.VoiceInfo.Name) }; " +
        `$s.Rate = 1; $s.SetOutputToWaveFile('${cru.replace(/'/g, "''")}'); $s.Speak([IO.File]::ReadAllText('${txt.replace(/'/g, "''")}', [Text.Encoding]::UTF8)); $s.Dispose()`;
      const r = spawnSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8' });
      if (r.status !== 0 || !fs.existsSync(cru)) erro('a voz do Windows não respondeu: ' + (r.stderr || '').slice(0, 300));
      rodar(ff.get().ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-i', cru, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '1', arq]);
      fs.rmSync(cru, { force: true }); fs.rmSync(txt, { force: true });
      f.arquivo = nn + '.wav'; f.duracao = +duracao(arq).toFixed(3); f.rascunho = true;
    });
    fs.writeFileSync(path.join(dir, 'narracao.json'), JSON.stringify(falas, null, 2));
    console.log(`${id}: ${falas.length} falas com a voz do Windows (rascunho para conferir o tempo; o vídeo final usa a voz do dono)`);
  }
}

// ---------- montar ----------
function legendaAss(falas, estilo) {
  const fonte = (estilo.fonte || 'Arial').replace(/,/g, ' ');
  const cor = leg.corAss(estilo.destaque) || '&H0000D4FF'; // amarelo, para diferenciar da legenda do vídeo
  const contorno = leg.corAss(estilo.contorno) || '&H00000000';
  // mais alta que a legenda normal (MarginV 520), para não sobrepor
  const est = `Style: Narr,${fonte},68,${cor},${cor},${contorno},&H80000000,-1,0,0,0,100,100,0,0,1,6,2,2,30,30,980,1`;
  let ev = '';
  for (const p of falas) {
    const blocos = []; let cur = '';
    for (const w of p.texto.split(/\s+/)) { if (cur && (cur + ' ' + w).length > 64) { blocos.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
    if (cur) blocos.push(cur);
    const tot = blocos.reduce((a, b) => a + b.length, 0);
    let t = p.t0;
    for (const b of blocos) {
      const fim = t + (p.d * b.length) / tot;
      ev += `Dialogue: 1,${leg.assTempo(t)},${leg.assTempo(fim)},Narr,,0,0,0,,${leg.quebrar(b.replace(/\{/g, '(').replace(/\}/g, ')'))}\n`;
      t = fim;
    }
  }
  return `[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n${est}\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n` + ev;
}

function montar(roteiroArq, o) {
  const roteiro = lerRoteiro(roteiroArq);
  const ids = Object.keys(roteiro);
  const id = o.id || (ids.length === 1 ? ids[0] : erro(`o roteiro tem ${ids.length} vídeos (${ids.join(', ')}): diga qual com --id`));
  const dir = pastaNarr(roteiroArq, id);
  const nj = path.join(dir, 'narracao.json');
  if (!fs.existsSync(nj)) erro(`não achei ${path.relative(process.cwd(), nj)}: rode "separar" (ou "rascunho") antes`);
  if (!o.video || !fs.existsSync(o.video)) erro('vídeo não encontrado: ' + o.video + ' (use --video <corte.mp4>)');
  const todas = JSON.parse(fs.readFileSync(nj, 'utf8'));
  const falas = todas.filter((f) => f.arquivo && fs.existsSync(path.join(dir, f.arquivo)));
  const faltam = todas.length - falas.length;
  if (!falas.length) erro('nenhuma fala separada ainda');
  const estilo = o.marca ? require('./cortar').estiloDaMarca(o.marca) : {};
  const fundo = o.fundo !== undefined ? Number(o.fundo) : 0.2;
  if (!(fundo >= 0 && fundo <= 1)) erro('--fundo vai de 0 (mudo) a 1 (som original cheio)');
  const entrada = path.resolve(o.video);
  const D = duracao(entrada), tem = temAudio(entrada);
  const ult = Math.max(0, D - 0.07);

  // pedaços: trechos tocando + quadros congelados com a fala
  const congela = falas.filter((f) => f.tipo !== 'sobre');
  const ordem = [...congela.filter((f) => f.marca === '0 s'), ...congela.filter((f) => /^⏸/.test(f.marca)).sort((a, b) => a.segundo - b.segundo), ...congela.filter((f) => f.marca === 'fim')];
  const pecas = [];
  let cur = 0;
  const parte = (a, b) => { if (b - a > 0.02) pecas.push({ a, b }); };
  const frz = (f, T) => pecas.push({ freeze: true, T: Math.min(T, ult), d: f.duracao + 0.3, f, texto: f.texto });
  for (const f of ordem.filter((x) => x.marca !== 'fim')) {
    const s = Math.min(f.segundo, D);
    if (s > cur) { parte(cur, s); cur = s; }
    frz(f, s);
  }
  parte(cur, D);
  for (const f of ordem.filter((x) => x.marca === 'fim')) frz(f, ult);
  let t = 0;
  for (const p of pecas) { p.t0 = t; t += p.freeze ? p.d : p.b - p.a; }
  const T = t;

  // falas por cima: posição na linha do tempo final
  const posSaida = (s) => {
    const p = pecas.find((x) => !x.freeze && s >= x.a && s < x.b);
    if (p) return p.t0 + (s - p.a);
    const antes = pecas.filter((x) => !x.freeze && x.b <= s).pop();
    return antes ? antes.t0 + (antes.b - antes.a) : 0;
  };
  const sobre = falas.filter((f) => f.tipo === 'sobre').map((f) => ({ f, texto: f.texto, t0: posSaida(Math.min(f.segundo, D)), d: f.duracao }));
  const avisos = [];
  const tudo = [...pecas.filter((p) => p.freeze), ...sobre].sort((a, b) => a.t0 - b.t0);
  for (let i = 1; i < tudo.length; i++) if (tudo[i].t0 < tudo[i - 1].t0 + tudo[i - 1].d - 0.05) avisos.push(`"${tudo[i - 1].texto.slice(0, 30)}…" ainda está tocando quando entra "${tudo[i].texto.slice(0, 30)}…": afaste as marcas no roteiro`);
  const fimSobre = Math.max(0, ...sobre.map((s) => s.t0 + s.d + 0.2));
  const extra = Math.max(0, fimSobre - T);
  if (extra > 0) avisos.push(`a última fala por cima passa do fim do vídeo: o último quadro fica congelado por mais ${extra.toFixed(1)} s`);

  const saida = path.resolve(o.saida || entrada.replace(/\.[^.\\/]+$/, '') + '-narrado.mp4');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'narrar-'));
  try {
    const nPlay = pecas.filter((p) => !p.freeze).length;
    const AF = 'aformat=sample_rates=48000:channel_layouts=stereo';
    const g = [];
    g.push(`[0:v]split=${pecas.length}${pecas.map((_, i) => `[iv${i}]`).join('')}`);
    if (tem && nPlay) g.push(`[0:a]asplit=${nPlay}${Array.from({ length: nPlay }, (_, i) => `[ia${i}]`).join('')}`);
    let ia = 0, inp = 1;
    const entradas = [];
    pecas.forEach((p, i) => {
      if (p.freeze) {
        g.push(`[iv${i}]trim=start=${f3(p.T)}:end=${f3(p.T + 0.2)},setpts=PTS-STARTPTS,trim=end_frame=1,tpad=stop_mode=clone:stop_duration=${f3(p.d)},fps=30,setsar=1,format=yuv420p,trim=end=${f3(p.d)},setpts=PTS-STARTPTS[v${i}]`);
        g.push(`[${inp++}:a]${AF},apad,atrim=end=${f3(p.d)},asetpts=PTS-STARTPTS[a${i}]`);
        entradas.push(path.join(dir, p.f.arquivo));
      } else {
        g.push(`[iv${i}]trim=start=${f3(p.a)}:end=${f3(p.b)},setpts=PTS-STARTPTS,fps=30,setsar=1,format=yuv420p[v${i}]`);
        if (tem) g.push(`[ia${ia++}]atrim=start=${f3(p.a)}:end=${f3(p.b)},asetpts=PTS-STARTPTS,${AF}[a${i}]`);
        else g.push(`anullsrc=r=48000:cl=stereo,atrim=end=${f3(p.b - p.a)},asetpts=PTS-STARTPTS[a${i}]`);
      }
    });
    g.push(`${pecas.map((_, i) => `[v${i}][a${i}]`).join('')}concat=n=${pecas.length}:v=1:a=1[cv][ca]`);
    let v = 'cv', a = 'ca';
    if (extra > 0) { g.push(`[cv]tpad=stop_mode=clone:stop_duration=${f3(extra)}[cvp]`); v = 'cvp'; }
    if (sobre.length) {
      const janelas = sobre.map((s) => `between(t,${f3(s.t0)},${f3(s.t0 + s.d + 0.15)})`).join('+');
      g.push(`[ca]volume=${fundo}:enable='${janelas}'${extra > 0 ? `,apad=pad_dur=${f3(extra)}` : ''}[cad]`);
      sobre.forEach((s, k) => {
        const ms = Math.round(s.t0 * 1000);
        g.push(`[${inp++}:a]${AF},adelay=${ms}:all=1[s${k}]`);
        entradas.push(path.join(dir, s.f.arquivo));
      });
      g.push(`[cad]${sobre.map((_, k) => `[s${k}]`).join('')}amix=inputs=${sobre.length + 1}:normalize=0:duration=first[cam]`);
      a = 'cam';
    }
    const legendadas = [...pecas.filter((p) => p.freeze), ...sobre];
    if (o['sem-legenda'] === true) g.push(`[${v}]null[v]`);
    else { fs.writeFileSync(path.join(tmp, 'narr.ass'), legendaAss(legendadas, estilo)); g.push(`[${v}]ass=narr.ass[v]`); }
    g.push(`[${a}]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]`);
    fs.writeFileSync(path.join(tmp, 'filtro.txt'), g.join(';\n'));
    const args = ['-y', '-hide_banner', '-loglevel', 'error', '-i', entrada];
    for (const e of entradas) args.push('-i', e);
    args.push('-/filter_complex', 'filtro.txt', '-map', '[v]', '-map', '[a]', '-r', '30', '-c:v', 'libx264', '-crf', '20', '-preset', process.env.VIDEO_PRESET || 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', saida);
    rodar(ff.get().ffmpeg, args, { cwd: tmp });
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  const Dsai = duracao(saida);
  const info = { roteiro: path.resolve(roteiroArq), id, video: entrada, saida, duracao_original: +D.toFixed(2), duracao_narrado: +Dsai.toFixed(2), falas: falas.length, faltando: faltam, rascunho: falas.some((f) => f.rascunho), fundo, gerado_em: new Date().toISOString() };
  fs.writeFileSync(saida.replace(/\.mp4$/i, '') + '.json', JSON.stringify(info, null, 2));
  console.log(`Pronto: ${path.relative(process.cwd(), saida) || saida} (${D.toFixed(1)} s -> ${Dsai.toFixed(1)} s, ${falas.length} falas${faltam ? `, ${faltam} faltando` : ''})`);
  if (info.rascunho) console.log('Atenção: é a voz do Windows (rascunho). Para publicar, o dono grava e você roda "separar".');
  for (const x of avisos) console.log('Aviso: ' + x);
  return info;
}

function opcoes(v) {
  const o = { _: [] };
  for (let i = 0; i < v.length; i++) {
    if (v[i] === '--sem-legenda') { o['sem-legenda'] = true; continue; }
    if (v[i].startsWith('--')) { if (v[i + 1] === undefined) erro(`falta o valor de ${v[i]}`); o[v[i].slice(2)] = v[++i]; } else o._.push(v[i]);
  }
  return o;
}

async function main() {
  const [cmd, ...v] = process.argv.slice(2);
  const o = opcoes(v);
  const uso = 'uso: node ferramentas/video/narrar.js separar <roteiro.md> <gravacao> | montar <roteiro.md> --video <mp4> [--id v01] | rascunho <roteiro.md>';
  try { ff.get(); } catch (e) { erro(e.message); }
  try {
    if (cmd === 'separar') { if (!o._[1]) erro(uso); process.exit(await separar(o._[0], o._[1], o) ? 1 : 0); }
    if (cmd === 'montar') { montar(o._[0], o); return; }
    if (cmd === 'rascunho') { rascunho(o._[0], o); return; }
    erro(uso);
  } catch (e) { erro(e.message); }
}
if (require.main === module) main();
module.exports = { parseRoteiro, parseMarca, acharFala, norm, numero };
