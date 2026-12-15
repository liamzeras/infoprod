// Acha ffmpeg/ffprobe: FFMPEG_PATH (.env na raiz do espaço) > PATH > pasta do winget. Portado do SMHUB.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function lerEnv() {
  const f = path.join(__dirname, '..', '..', '..', '.env');
  const o = {};
  if (!fs.existsSync(f)) return o;
  for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m) o[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return o;
}

function funciona(exe) {
  const r = spawnSync(exe, ['-version'], { encoding: 'utf8' });
  return !r.error && r.status === 0;
}

function achar() {
  const cand = [];
  const env = process.env.FFMPEG_PATH || lerEnv().FFMPEG_PATH;
  if (env) cand.push(env);
  cand.push('ffmpeg');
  const la = process.env.LOCALAPPDATA;
  if (la) {
    const pk = path.join(la, 'Microsoft', 'WinGet', 'Packages');
    if (fs.existsSync(pk)) {
      for (const d of fs.readdirSync(pk).filter(n => /ffmpeg/i.test(n))) {
        const base = path.join(pk, d);
        for (const s of fs.readdirSync(base)) cand.push(path.join(base, s, 'bin', 'ffmpeg.exe'));
      }
    }
  }
  for (const c of cand) {
    if (funciona(c)) {
      const probe = c === 'ffmpeg' ? 'ffprobe' : path.join(path.dirname(c), 'ffprobe' + path.extname(c));
      return { ffmpeg: c, ffprobe: probe };
    }
  }
  throw new Error('ffmpeg não encontrado. Instale (winget install Gyan.FFmpeg) ou defina FFMPEG_PATH no .env.');
}

let cache;
module.exports = { get: () => (cache = cache || achar()), lerEnv };
