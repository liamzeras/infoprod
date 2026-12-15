// Monta o reels v2 da demo (Brasa Burger, casa fictícia) com fotos CC0 da internet.
// Uso: node montar.js   (precisa de ffmpeg no PATH; a narração usa a voz "Maria" do Windows, se existir)
// Saída: ../app/reels-v2.mp4 e ../app/reels-v2-capa.png
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const AQUI = __dirname, TMP = path.join(AQUI, '.tmp'), APP = path.join(AQUI, '..', 'app');
fs.mkdirSync(TMP, { recursive: true });
const W = 1080, H = 1920, FPS = 30;
const ANTON = path.join(AQUI, 'fontes', 'Anton-Regular.ttf').replace(/\\/g, '/').replace(':', '\\:');
const SEGOE = 'C\\:/Windows/Fonts/segoeuib.ttf';
const COR = { creme: '0xf7f1e6', queijo: '0xf2b705', carvao: '0x161514', brasa: '0xd7261e' };

const CENAS = [
  { foto: 'grelha', titulo: 'A CHAPA ACENDE', fala: 'Cinco da tarde. A chapa da Brasa acende.' },
  { foto: 'carne', titulo: 'PRENSADO NA HORA', fala: 'Carne fresca, prensada na hora.' },
  { foto: 'bacon', titulo: 'BRASA BACON', fala: 'Bacon crocante, queijo derretendo.' },
  { foto: 'queijo', titulo: 'SMASH EM 3 MIN', fala: 'Smash duplo, pronto em três minutos.' },
  { foto: 'batata', titulo: 'BATATA DA CASA', fala: 'Batata da casa, sequinha.' },
  { foto: 'chope', titulo: 'CHOPE TRINCANDO', fala: 'Chope trincando no balcão.' },
  { foto: 'guitarra', titulo: 'SEXTA TEM ROCK', fala: 'E sexta tem rock ao vivo.' },
  { foto: 'show', titulo: 'OS FERVURA · 21H', fala: 'Os Fervura sobem às nove da noite.' },
];
const FIM = { fala: 'Brasa Burger. Reserve pelo WhatsApp. Beba com moderação.' };

const ff = (args) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'inherit', 'inherit'] });
const dur = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());
const txt = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\u2019").replace(/:/g, '\\:').replace(/%/g, '\\%');

// 1) narração (voz do Windows; sem voz, segue sem áudio de fala)
function falar(texto, saida) {
  const ps = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; ` +
    `$v = $s.GetInstalledVoices() | ? { $_.VoiceInfo.Culture.Name -eq 'pt-BR' } | select -First 1; if ($v) { $s.SelectVoice($v.VoiceInfo.Name) }; ` +
    `$s.Rate = 1; $s.SetOutputToWaveFile('${saida}'); $s.Speak('${texto.replace(/'/g, "''")}'); $s.Dispose()`;
  try { execFileSync('powershell', ['-NoProfile', '-Command', ps]); return fs.existsSync(saida) && fs.statSync(saida).size > 1000; } catch { return false; }
}
const todas = [...CENAS, FIM];
let temVoz = true;
todas.forEach((c, i) => { c.wav = path.join(TMP, `fala-${i}.wav`); if (!falar(c.fala, c.wav)) temVoz = false; });
todas.forEach((c) => { c.d = Math.max(2.6, (temVoz ? dur(c.wav) : 2.2) + 0.45); });
FIM.d = Math.max(FIM.d, 3.6);

// 2) cada cena: fundo desfocado + foto com zoom lento + título no topo + legenda embaixo
CENAS.forEach((c, i) => {
  const n = Math.round(c.d * FPS);
  const out = path.join(TMP, `cena-${i}.mp4`);
  const fg = `[0:v]scale=${W * 1.25}:-2,zoompan=z='min(1+0.0011*on,1.15)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${n}:s=${W}x${Math.round(W * 0.75 / 2) * 2 + 120}:fps=${FPS}[fg]`;
  const bg = `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=28:2,eq=brightness=-0.22:saturation=1.1,loop=loop=${n}:size=1,fps=${FPS},trim=end_frame=${n}[bg]`;
  const t = `drawbox=x=0:y=0:w=${W}:h=420:color=${COR.carvao}@0.55:t=fill,` +
    `drawtext=fontfile='${ANTON}':text='${txt(c.titulo)}':fontcolor=${i === CENAS.length - 1 ? COR.queijo : COR.creme}:fontsize=118:x=(w-text_w)/2:y=230-text_h/2:alpha='min(1,t*3)',` +
    `drawbox=x=${W / 2 - 60}:y=330:w=120:h=8:color=${COR.queijo}:t=fill,` +
    `drawtext=fontfile='${SEGOE}':text='${txt(c.fala)}':fontcolor=${COR.creme}:fontsize=50:x=(w-text_w)/2:y=${H - 360}:box=1:boxcolor=${COR.carvao}@0.78:boxborderw=24:alpha='min(1,max(0,(t-0.15)*4))',` +
    `drawtext=fontfile='${SEGOE}':text='DEMO · CASA FICTÍCIA':fontcolor=${COR.creme}@0.55:fontsize=26:x=(w-text_w)/2:y=${H - 120}`;
  ff(['-i', path.join(AQUI, 'fotos', c.foto + '.jpg'), '-filter_complex', `${bg};${fg};[bg][fg]overlay=(W-w)/2:(H-h)/2+40,${t},format=yuv420p[v]`, '-map', '[v]', '-frames:v', String(n), '-r', String(FPS), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', out]);
  c.mp4 = out;
});

// 3) cartela final
{
  const n = Math.round(FIM.d * FPS); FIM.mp4 = path.join(TMP, 'cena-fim.mp4');
  const v = `color=c=${COR.carvao}:s=${W}x${H}:r=${FPS}:d=${FIM.d},` +
    `drawbox=x=0:y=${H / 2 - 330}:w=${W}:h=10:color=${COR.brasa}:t=fill,` +
    `drawtext=fontfile='${ANTON}':text='BRASA':fontcolor=${COR.creme}:fontsize=230:x=(w-text_w)/2:y=${H / 2 - 300}:alpha='min(1,t*2.5)',` +
    `drawtext=fontfile='${ANTON}':text='BURGER':fontcolor=${COR.queijo}:fontsize=230:x=(w-text_w)/2:y=${H / 2 - 60}:alpha='min(1,max(0,(t-0.2)*2.5))',` +
    `drawtext=fontfile='${SEGOE}':text='SEXTA · 21H · RESERVE PELO WHATSAPP':fontcolor=${COR.creme}:fontsize=46:x=(w-text_w)/2:y=${H / 2 + 230}:alpha='min(1,max(0,(t-0.5)*2.5))',` +
    `drawtext=fontfile='${SEGOE}':text='Beba com moderação · 18+':fontcolor=${COR.creme}@0.85:fontsize=38:x=(w-text_w)/2:y=${H / 2 + 320}:alpha='min(1,max(0,(t-0.7)*2.5))',` +
    `drawtext=fontfile='${SEGOE}':text='Imagens ilustrativas CC0 via Openverse · casa fictícia · demo':fontcolor=${COR.creme}@0.55:fontsize=26:x=(w-text_w)/2:y=${H - 130},format=yuv420p`;
  ff(['-f', 'lavfi', '-i', v, '-frames:v', String(n), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', FIM.mp4]);
}

// 4) junta as cenas com transição curta e põe a narração no tempo de cada cena
const X = 0.35; // duração da transição
const ins = todas.flatMap((c) => ['-i', c.mp4]);
let filtro = '', ult = '[0:v]', off = 0;
for (let i = 1; i < todas.length; i++) { off += todas[i - 1].d - X; const o = `[x${i}]`; filtro += `${ult}[${i}:v]xfade=transition=${i === todas.length - 1 ? 'fadeblack' : 'slideleft'}:duration=${X}:offset=${off.toFixed(3)}${o};`; ult = o; }
const total = todas.reduce((a, c) => a + c.d, 0) - X * (todas.length - 1);
const semAudio = path.join(TMP, 'video.mp4');
ff([...ins, '-filter_complex', filtro.replace(/;$/, ''), '-map', ult, '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', semAudio]);
const saida = path.join(APP, 'reels-v2.mp4');
if (temVoz) {
  let t = 0; const atrasos = todas.map((c, i) => { const a = Math.round((t + 0.2) * 1000); t += c.d - X; return a; });
  const ains = todas.flatMap((c) => ['-i', c.wav]);
  const mix = todas.map((c, i) => `[${i + 1}:a]aresample=48000,adelay=${atrasos[i]}|${atrasos[i]}[a${i}]`).join(';') +
    `;${todas.map((c, i) => `[a${i}]`).join('')}amix=inputs=${todas.length}:normalize=0,apad,atrim=0:${total.toFixed(3)},loudnorm=I=-14:TP=-1.5:LRA=11[a]`;
  ff(['-i', semAudio, ...ains, '-filter_complex', mix, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', saida]);
} else {
  ff(['-i', semAudio, '-c', 'copy', '-movflags', '+faststart', saida]);
}
ff(['-ss', '1.2', '-i', saida, '-frames:v', '1', path.join(APP, 'reels-v2-capa.png')]);
console.log(`ok: ${saida} · ${total.toFixed(1)} s · narração: ${temVoz ? 'voz pt-BR do Windows' : 'sem voz'}`);
