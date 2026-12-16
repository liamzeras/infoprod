// Conexão com YouTube (Data API v3) e TikTok (Content Posting API). Portado do SMHUB (src/youtube.js e src/tiktok.js).
// Sem npm. As credenciais ficam em segredos/ (fora do git), colocadas pelo dono; nada daqui é impresso.
//   segredos/youtube-cliente.json        cliente OAuth "App para computador" do Google Cloud
//   segredos/youtube-<casa>-token.json   gravado pelo "autorizar" (o dono faz o login no navegador)
//   segredos/tiktok-cliente.json         { "client_key", "client_secret", "redirect_uri" } do portal do TikTok
//   segredos/tiktok-<casa>-token.json    gravado pelo "autorizar"
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const { spawn } = require('child_process');

const RAIZ = path.resolve(__dirname, '..', '..');
const SEGREDOS = path.join(RAIZ, 'segredos');
const falha = (m, codigo) => Object.assign(new Error(m), { codigo });

function lerSegredo(nome, comoObter) {
  const f = path.join(SEGREDOS, nome);
  if (!fs.existsSync(f)) throw falha(`falta segredos/${nome}. ${comoObter}`, 'sem-credencial');
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { throw falha(`segredos/${nome} não é um JSON válido: baixe ou salve de novo`, 'sem-credencial'); }
}
function gravarSegredo(nome, dados) {
  fs.mkdirSync(SEGREDOS, { recursive: true });
  fs.writeFileSync(path.join(SEGREDOS, nome), JSON.stringify(dados, null, 2), { mode: 0o600 });
}

function abrirNavegador(url) {
  const [cmd, args] = process.platform === 'win32' ? ['powershell', ['-NoProfile', '-Command', `Start-Process '${url.replace(/'/g, "''")}'`]]
    : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  try { spawn(cmd, args, { stdio: 'ignore', detached: true }).unref(); } catch { /* o link também é mostrado na tela */ }
}

async function postForm(url, dados, quem) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Cache-Control': 'no-cache' }, body: new URLSearchParams(dados) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw falha(`${quem} recusou (${r.status}): ${j.error_description || j.error || j.message || 'sem detalhe'}`, r.status === 400 || r.status === 401 ? 'login' : 'erro');
  return j;
}

// Espera o navegador voltar com ?code=... num servidor local. Devolve o código.
function esperarCodigo(srv, base, estado, okHtml) {
  return new Promise((ok, nao) => {
    srv.on('request', (req, res) => {
      const q = new URL(req.url, base).searchParams;
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (!q.get('code') && !q.get('error')) { res.end(); return; }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      if (q.get('error') || q.get('state') !== estado) {
        res.end('<h2>Autorização cancelada. Pode fechar esta aba.</h2>');
        nao(falha('autorização cancelada: ' + (q.get('error_description') || q.get('error') || 'estado não confere'), 'login'));
        return;
      }
      res.end(okHtml);
      ok(q.get('code'));
    });
  });
}
const PAGINA_OK = '<body style="font-family:system-ui;padding:40px"><h2>Conta conectada à Central.</h2><p>Pode fechar esta aba e voltar para o Claude.</p></body>';

// ---------------- YouTube ----------------
// Endereços trocáveis só para teste com API simulada (como o META_GRAPH_URL do ADM).
const YT = process.env.PUBLICAR_YOUTUBE_URL || 'https://www.googleapis.com';
const YT_ESCOPOS = ['https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube.readonly'];
const ytCliente = () => {
  const j = lerSegredo('youtube-cliente.json', 'Crie um cliente OAuth "App para computador" no Google Cloud (API YouTube Data v3 ligada), baixe o JSON e salve com esse nome (passo a passo: docs/publicar.md).');
  return j.installed || j.web || j;
};
const ytToken = (casa) => `youtube-${casa}-token.json`;

async function ytAutorizar(casa) {
  const c = ytCliente();
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  const estado = crypto.randomBytes(12).toString('hex');
  const srv = http.createServer();
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const redirect = `http://127.0.0.1:${srv.address().port}`;
  const url = `${c.auth_uri || 'https://accounts.google.com/o/oauth2/v2/auth'}?` + new URLSearchParams({
    client_id: c.client_id, redirect_uri: redirect, response_type: 'code', scope: YT_ESCOPOS.join(' '),
    access_type: 'offline', prompt: 'consent', state: estado, code_challenge: challenge, code_challenge_method: 'S256',
  });
  console.log('Abrindo o navegador para você entrar na conta Google do canal. Se não abrir, copie este link:\n' + url + '\n');
  abrirNavegador(url);
  try {
    const code = await esperarCodigo(srv, redirect, estado, PAGINA_OK);
    const t = await postForm(c.token_uri || 'https://oauth2.googleapis.com/token', { code, client_id: c.client_id, client_secret: c.client_secret, redirect_uri: redirect, grant_type: 'authorization_code', code_verifier: verifier }, 'O Google');
    if (!t.refresh_token) throw falha('o Google não devolveu a autorização permanente; rode autorizar de novo', 'login');
    gravarSegredo(ytToken(casa), { refresh_token: t.refresh_token, escopos: t.scope, data: new Date().toISOString() });
  } finally { srv.close(); }
}

async function ytAcesso(casa) {
  const c = ytCliente();
  if (!fs.existsSync(path.join(SEGREDOS, ytToken(casa)))) throw falha(`o canal do YouTube de ${casa} ainda não foi conectado: o dono roda "node ferramentas/publicar.js autorizar youtube" no terminal dele`, 'sem-login');
  const { refresh_token } = lerSegredo(ytToken(casa));
  const t = await postForm(c.token_uri || 'https://oauth2.googleapis.com/token', { client_id: c.client_id, client_secret: c.client_secret, refresh_token, grant_type: 'refresh_token' }, 'O Google');
  return t.access_token;
}

async function ytApi(casa, metodo, url, corpo) {
  const tok = await ytAcesso(casa);
  const r = await fetch(url, { method: metodo, headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw falha(`o YouTube recusou (${r.status}): ${j.error && j.error.message}`, 'erro');
  return j;
}

async function ytQuem(casa) {
  const j = await ytApi(casa, 'GET', YT + '/youtube/v3/channels?part=snippet,statistics&mine=true');
  if (!j.items || !j.items.length) throw falha('essa conta Google não tem canal do YouTube: crie o canal e conecte de novo', 'sem-login');
  const ch = j.items[0];
  return { nome: ch.snippet.title, seguidores: +ch.statistics.subscriberCount || 0, videos: +ch.statistics.videoCount || 0 };
}

// publicarEm (ISO): o vídeo sobe privado e o YouTube publica sozinho nessa hora.
async function ytEnviar(casa, arquivo, o) {
  if (!o.titulo) throw falha('falta o título', 'dados');
  if (o.titulo.length > 100) throw falha('o título passa de 100 caracteres', 'dados');
  const privacidade = o.privacidade || 'private';
  if (!['private', 'unlisted', 'public'].includes(privacidade)) throw falha('privacidade deve ser private, unlisted ou public', 'dados');
  const tok = await ytAcesso(casa);
  const status = { privacyStatus: o.publicarEm ? 'private' : privacidade, selfDeclaredMadeForKids: false };
  if (o.publicarEm) status.publishAt = o.publicarEm;
  const meta = {
    snippet: { title: o.titulo, description: o.descricao || '', tags: o.tags || [], categoryId: '26' /* Dicas e estilo: comida e bebida */, defaultLanguage: 'pt-BR', defaultAudioLanguage: 'pt-BR' },
    status,
  };
  const tam = fs.statSync(arquivo).size;
  const ini = await fetch(YT + '/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(tam) },
    body: JSON.stringify(meta),
  });
  if (!ini.ok) {
    const j = await ini.json().catch(() => ({}));
    const motivo = (j.error && j.error.errors && j.error.errors[0] && j.error.errors[0].reason) || '';
    if (/quota|uploadLimit|rateLimit/i.test(motivo)) throw falha(`a cota diária do YouTube acabou (${motivo}); ela volta por volta das 5h (Brasília)`, 'cota');
    throw falha(`o YouTube recusou o envio (${ini.status}): ${j.error && j.error.message}`, 'erro');
  }
  const up = await fetch(ini.headers.get('location'), { method: 'PUT', headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(tam) }, body: fs.readFileSync(arquivo) });
  const j = await up.json().catch(() => ({}));
  if (!up.ok) throw falha(`falha no envio do arquivo (${up.status}): ${j.error && j.error.message}`, 'erro');
  return { id: j.id, link: `https://youtube.com/shorts/${j.id}`, privacidade: j.status && j.status.privacyStatus, publicarEm: j.status && j.status.publishAt };
}

async function ytStatus(casa, id) {
  const j = await ytApi(casa, 'GET', `${YT}/youtube/v3/videos?part=status,statistics&id=${encodeURIComponent(id)}`);
  const v = (j.items || [])[0];
  if (!v) throw falha('vídeo não encontrado no canal (apagado?)', 'erro');
  return { situacao: v.status.uploadStatus, privacidade: v.status.privacyStatus, publicarEm: v.status.publishAt, views: +(v.statistics || {}).viewCount || 0 };
}

// ---------------- TikTok ----------------
const TT = (process.env.PUBLICAR_TIKTOK_URL || 'https://open.tiktokapis.com') + '/v2';
const TT_ESCOPOS = ['user.info.basic', 'video.upload'];
const TT_PORTA = 4322;
const ttCred = () => {
  const c = lerSegredo('tiktok-cliente.json', 'Crie o app no portal de desenvolvedores do TikTok (Login Kit + Content Posting API) e salve { "client_key", "client_secret", "redirect_uri" } com esse nome (passo a passo: docs/publicar.md).');
  if (!c.client_key || !c.client_secret || !c.redirect_uri) throw falha('segredos/tiktok-cliente.json precisa de client_key, client_secret e redirect_uri (o endereço https da sua callback.html)', 'sem-credencial');
  return c;
};
const ttToken = (casa) => `tiktok-${casa}-token.json`;
function ttSalvar(casa, t) {
  gravarSegredo(ttToken(casa), { open_id: t.open_id, scope: t.scope, access_token: t.access_token, refresh_token: t.refresh_token,
    expira: Date.now() + (t.expires_in - 60) * 1000, refresh_expira: Date.now() + (t.refresh_expires_in || 0) * 1000, data: new Date().toISOString() });
}

async function ttAutorizar(casa) {
  const c = ttCred();
  const verifier = crypto.randomBytes(48).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('hex'); // o TikTok pede em hexadecimal
  const estado = crypto.randomBytes(12).toString('hex');
  const url = 'https://www.tiktok.com/v2/auth/authorize/?' + new URLSearchParams({
    client_key: c.client_key, scope: TT_ESCOPOS.join(','), response_type: 'code', redirect_uri: c.redirect_uri, state: estado,
    code_challenge: challenge, code_challenge_method: 'S256',
  });
  const srv = http.createServer();
  await new Promise((ok, nao) => { srv.once('error', nao); srv.listen(TT_PORTA, '127.0.0.1', ok); }).catch(() => { throw falha(`a porta ${TT_PORTA} está ocupada; feche o que estiver usando e tente de novo`, 'erro'); });
  console.log('Abrindo o navegador para você entrar na conta do TikTok da casa. Se não abrir, copie este link:\n' + url + '\n');
  abrirNavegador(url);
  try {
    const code = await esperarCodigo(srv, `http://127.0.0.1:${TT_PORTA}`, estado, PAGINA_OK);
    const t = await postForm(`${TT}/oauth/token/`, { client_key: c.client_key, client_secret: c.client_secret, code, grant_type: 'authorization_code', redirect_uri: c.redirect_uri, code_verifier: verifier }, 'O TikTok');
    ttSalvar(casa, t);
  } finally { srv.close(); }
}

async function ttAcesso(casa) {
  if (!fs.existsSync(path.join(SEGREDOS, ttToken(casa)))) throw falha(`a conta do TikTok de ${casa} ainda não foi conectada: o dono roda "node ferramentas/publicar.js autorizar tiktok" no terminal dele`, 'sem-login');
  const tk = lerSegredo(ttToken(casa));
  if (Date.now() < tk.expira) return tk.access_token;
  if (tk.refresh_expira && Date.now() > tk.refresh_expira) throw falha('a conexão do TikTok venceu: o dono conecta de novo ("autorizar tiktok")', 'sem-login');
  const c = ttCred();
  const t = await postForm(`${TT}/oauth/token/`, { client_key: c.client_key, client_secret: c.client_secret, grant_type: 'refresh_token', refresh_token: tk.refresh_token }, 'O TikTok');
  ttSalvar(casa, t);
  return t.access_token;
}

async function ttApi(casa, metodo, rota, corpo) {
  const tok = await ttAcesso(casa);
  const r = await fetch(TT + rota, { method: metodo, headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json; charset=UTF-8' }, body: corpo ? JSON.stringify(corpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || (j.error && j.error.code && j.error.code !== 'ok')) throw falha(`o TikTok recusou ${rota} (${r.status}): ${(j.error && (j.error.message || j.error.code)) || 'sem detalhe'}`, 'erro');
  return j.data || {};
}

async function ttQuem(casa) {
  const d = await ttApi(casa, 'GET', '/user/info/?fields=open_id,display_name');
  return { nome: (d.user || {}).display_name || '(sem nome)' };
}

// Manda para a caixa de entrada do TikTok (rascunho): o dono escreve a legenda e posta pelo app.
async function ttRascunho(casa, arquivo) {
  const MB = 1024 * 1024, tam = fs.statSync(arquivo).size;
  const chunk = tam <= 64 * MB ? tam : 10 * MB, total = tam <= 64 * MB ? 1 : Math.floor(tam / chunk);
  const d = await ttApi(casa, 'POST', '/post/publish/inbox/video/init/', { source_info: { source: 'FILE_UPLOAD', video_size: tam, chunk_size: chunk, total_chunk_count: total } });
  const buf = fs.readFileSync(arquivo);
  for (let i = 0; i < total; i++) {
    const ini = i * chunk, fim = i === total - 1 ? tam - 1 : ini + chunk - 1;
    const r = await fetch(d.upload_url, { method: 'PUT', headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(fim - ini + 1), 'Content-Range': `bytes ${ini}-${fim}/${tam}` }, body: buf.subarray(ini, fim + 1) });
    if (![200, 201, 206].includes(r.status)) throw falha(`falha ao mandar o pedaço ${i + 1}/${total} (${r.status})`, 'erro');
  }
  return { publish_id: d.publish_id };
}

async function ttStatus(casa, publishId) {
  const d = await ttApi(casa, 'POST', '/post/publish/status/fetch/', { publish_id: publishId });
  return { situacao: d.status, motivo: d.fail_reason || '' };
}

module.exports = {
  SEGREDOS,
  youtube: { autorizar: ytAutorizar, quem: ytQuem, enviar: ytEnviar, status: ytStatus },
  tiktok: { autorizar: ttAutorizar, quem: ttQuem, rascunho: ttRascunho, status: ttStatus },
};
