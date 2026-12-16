#!/usr/bin/env node
// Fila de publicação: o Claude prepara, o dono aprova, a ferramenta sobe. Portado do SMHUB
// (publicar.js, youtube.js, tiktok.js), com a trava da Central: nada sai sem "aprovar".
//
//   node ferramentas/publicar.js fila [--casa x] [--todas]
//   node ferramentas/publicar.js adicionar --rede youtube|tiktok|instagram|facebook --arquivo <mp4|jpg|png>
//        --titulo "..." [--legenda "..." | --legenda-arquivo <md>] [--quando "AAAA-MM-DD HH:MM"]
//        [--privacidade private|unlisted|public] [--tags "a,b"]
//   node ferramentas/publicar.js aprovar  <P-001> --por "<nome>"    (só depois do sim do dono na conversa)
//   node ferramentas/publicar.js enviar   <P-001> [--simular]
//   node ferramentas/publicar.js status   <P-001>
//   node ferramentas/publicar.js cancelar <P-001>
//   node ferramentas/publicar.js metricas                          (views dos vídeos já no YouTube -> publicacao/metricas.csv)
//   node ferramentas/publicar.js conexao  youtube|tiktok             (confere a conta; não abre login)
//   node ferramentas/publicar.js autorizar youtube|tiktok            (SÓ no terminal do dono: login no navegador)
//
// YouTube: sobe pelo canal da casa. Privado por padrão; "public" com --quando no futuro agenda (o
// YouTube publica sozinho na hora). TikTok: vai como rascunho para a caixa de entrada do app; o dono
// confere e posta. Instagram e Facebook: sem envio automático; vira um pacote pronto para o dono
// postar ou agendar no Meta Business Suite.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { RAIZ, lerCsv, gravarCsv, args, casa: acharCasa, registrarDemanda, iso } = require('./comum');

const CAB = ['id', 'criado', 'rede', 'arquivo', 'titulo', 'legenda', 'tags', 'quando', 'privacidade', 'estado', 'aprovado_por', 'aprovado_em', 'enviado_em', 'link', 'publish_id', 'observacao'];
const REDES = ['youtube', 'tiktok', 'instagram', 'facebook'];
const AUTOMATICAS = ['youtube', 'tiktok'];
const ABERTOS = ['rascunho', 'aprovado', 'falhou'];

function erro(m) { console.error('Erro: ' + m); process.exit(1); }
const agora = () => new Date();
const hojeIso = () => iso(Date.now() - agora().getTimezoneOffset() * 60000);
const rel = (p) => path.relative(RAIZ, p).replace(/\\/g, '/');
const arqFila = (c) => path.join(RAIZ, 'clientes', c, 'publicacao', 'fila.csv');
const lerFila = (c) => (lerCsv(arqFila(c)) || { linhas: [] }).linhas;
const gravarFila = (c, linhas) => gravarCsv(arqFila(c), CAB, linhas);

function quando(s) { // "AAAA-MM-DD HH:MM" (hora de Brasília, -03:00) -> Date
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?$/.exec(String(s).trim());
  if (!m) erro('--quando no formato "AAAA-MM-DD HH:MM" (ex.: "2026-12-19 18:30")');
  return new Date(`${m[1]}-${m[2]}-${m[3]}T${String(m[4] || '12').padStart(2, '0')}:${m[5] || '00'}:00-03:00`);
}

// Formato do vídeo: duração e orientação (ffprobe do motor de vídeo, se houver).
function formato(arquivo) {
  if (!/\.(mp4|mov|m4v)$/i.test(arquivo)) return null;
  try {
    const bin = require('./video/lib/ffmpeg').get();
    const r = spawnSync(bin.ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', arquivo], { encoding: 'utf8' });
    const j = JSON.parse(r.stdout || '{}'), v = (j.streams || [])[0] || {};
    return { w: v.width, h: v.height, dur: parseFloat((j.format || {}).duration) || 0 };
  } catch { return null; }
}

function conferirFormato(rede, f) {
  const out = [];
  if (!f) return out;
  const vertical = f.h > f.w;
  if (!vertical) out.push(`o vídeo não é vertical (${f.w}×${f.h}); Reels, TikTok e Shorts pedem 9:16 (1080×1920). Corte com ferramentas/video/cortar.js`);
  if (rede === 'youtube' && f.dur > 180) out.push(`${f.dur.toFixed(0)} s: passa de 3 min, não vai como Short`);
  if (rede === 'tiktok' && f.dur < 3) out.push('o TikTok pede pelo menos 3 s');
  if (rede === 'instagram' && f.dur > 180) out.push(`${f.dur.toFixed(0)} s: Reels passa de 3 min e perde alcance`);
  return out;
}

function mostrar(l) {
  const q = l.quando ? ` · ${l.quando}` : '';
  return `${l.id}  ${l.estado.padEnd(16)} ${l.rede.padEnd(9)} "${l.titulo}"${q}${l.link ? ' · ' + l.link : ''}${l.observacao ? ' · ' + l.observacao : ''}`;
}

function achar(c, id) {
  const linhas = lerFila(c);
  const l = linhas.find((x) => x.id.toUpperCase() === String(id || '').toUpperCase());
  if (!l) erro(`não achei ${id} na fila de ${c} (veja com "fila --todas")`);
  return { linhas, l };
}

// Fecha a demanda "Aprovar publicação P-00N" do termômetro quando o dono decide.
function fecharDemanda(id, acao) {
  const arq = path.join(RAIZ, 'dados', 'demandas.csv');
  const d = lerCsv(arq);
  if (!d) return;
  let mudou = false;
  for (const l of d.linhas) if (l.demanda && l.demanda.startsWith(`Aprovar publicação ${id} `) && !/feit|cancel|descart/i.test(l.estado)) { l.estado = 'feito'; l.ultima_acao = `${hojeIso()} ${acao}`; mudou = true; }
  if (mudou) gravarCsv(arq, d.cabecalho, d.linhas);
}

function votos(linha) {
  const f = path.join(RAIZ, '.claude', 'central', 'votos.md');
  if (fs.existsSync(f)) fs.appendFileSync(f, linha + '\n');
}

async function main() {
  const a = args();
  const [cmd, alvo] = a._;
  let c;
  try { c = acharCasa(a.casa); } catch (e) { erro(e.message); }

  if (!cmd || cmd === 'fila') {
    const linhas = lerFila(c).filter((l) => a.todas || ABERTOS.includes(l.estado));
    if (!linhas.length) { console.log(a.todas ? 'Fila vazia.' : 'Nada pendente na fila (use --todas para ver o histórico).'); return; }
    console.log(`Fila de publicação de ${c}:`);
    linhas.forEach((l) => console.log('  ' + mostrar(l)));
    const falta = linhas.filter((l) => l.estado === 'rascunho').length;
    if (falta) console.log(`\n${falta} esperando o sim do dono.`);
    return;
  }

  if (cmd === 'adicionar') {
    const rede = String(a.rede || '').toLowerCase();
    if (!REDES.includes(rede)) erro(`--rede deve ser ${REDES.join(', ')}`);
    if (!a.arquivo || a.arquivo === true) erro('falta --arquivo');
    const arq = path.resolve(RAIZ, a.arquivo);
    if (!fs.existsSync(arq)) erro('arquivo não existe: ' + a.arquivo);
    if (!a.titulo || a.titulo === true) erro('falta --titulo');
    if (rede === 'youtube' && a.titulo.length > 100) erro('título do YouTube vai até 100 caracteres');
    const legenda = a['legenda-arquivo'] ? fs.readFileSync(path.resolve(RAIZ, a['legenda-arquivo']), 'utf8').trim() : (a.legenda === true ? '' : a.legenda || '');
    const priv = a.privacidade || (rede === 'youtube' ? 'private' : '');
    if (rede === 'youtube' && !['private', 'unlisted', 'public'].includes(priv)) erro('--privacidade deve ser private, unlisted ou public');
    const dq = quando(a.quando);
    const linhas = lerFila(c);
    if (linhas.some((l) => l.rede === rede && l.arquivo === rel(arq) && ABERTOS.concat('enviado', 'no-app', 'manual').includes(l.estado))) erro(`esse arquivo já está na fila para ${rede}`);
    const id = `P-${String(linhas.reduce((m, l) => Math.max(m, +l.id.replace(/\D/g, '') || 0), 0) + 1).padStart(3, '0')}`;
    const nova = { id, criado: new Date().toISOString(), rede, arquivo: rel(arq), titulo: a.titulo, legenda, tags: a.tags === true ? '' : a.tags || '', quando: a.quando || '', privacidade: priv, estado: 'rascunho' };
    gravarFila(c, [...linhas, nova]);
    console.log(`${id} na fila (${rede}, rascunho): "${a.titulo}"`);
    for (const x of conferirFormato(rede, formato(arq))) console.log('Formato: ' + x);
    const av = require('./avisos').avisos(`${a.titulo}\n${legenda}`);
    for (const x of av) console.log(`AVISO ${x.titulo} (achei: "${x.trecho}")\n  sugestão: ${x.sugestao}\n  opções: ajustar / seguir assim / consultar antes`);
    if (!AUTOMATICAS.includes(rede)) console.log(`${rede}: não sai automático; depois do sim, "enviar" monta o pacote para o dono postar ou agendar no Meta Business Suite.`);
    const dem = registrarDemanda({ frente: 'planejamento', cliente: c, demanda: `Aprovar publicação ${id} (${rede}): ${a.titulo}`.slice(0, 140), tipo: 'conteudo', escopo: 'pontual', contexto: '', origem: 'claude', prazo: dq ? iso(dq.getTime() - 3 * 3600000) : hojeIso(), criada: hojeIso() });
    if (dem) console.log(`Demanda ${dem} no termômetro. Próximo: mostrar a peça ao dono e, com o sim, "aprovar ${id} --por <nome>".`);
    return;
  }

  if (cmd === 'aprovar') {
    const { linhas, l } = achar(c, alvo);
    if (!a.por || a.por === true) erro('falta --por "<nome de quem disse sim>"');
    if (l.estado !== 'rascunho' && l.estado !== 'falhou') erro(`${l.id} está ${l.estado}; só rascunho ou falhou pode ser aprovado`);
    l.estado = 'aprovado'; l.aprovado_por = a.por; l.aprovado_em = new Date().toISOString();
    gravarFila(c, linhas);
    fecharDemanda(l.id, 'aprovado por ' + a.por);
    votos(`| ${hojeIso()} | Publicar ${l.id} (${l.rede}${l.quando ? ', ' + l.quando : ''}): "${l.titulo.replace(/\|/g, '/')}" | publicar / não | publicar | ${a.por} |`);
    console.log(`${l.id} aprovado por ${a.por}. Próximo: "enviar ${l.id}" (teste antes com --simular).`);
    return;
  }

  if (cmd === 'cancelar') {
    const { linhas, l } = achar(c, alvo);
    if (!ABERTOS.includes(l.estado)) erro(`${l.id} já está ${l.estado}; o que já saiu se tira pelo app da rede`);
    l.estado = 'cancelado';
    gravarFila(c, linhas);
    fecharDemanda(l.id, 'cancelado');
    console.log(`${l.id} cancelado.`);
    return;
  }

  const redes = require('./publicar/redes');

  if (cmd === 'enviar') {
    const { linhas, l } = achar(c, alvo);
    if (l.estado === 'rascunho') erro(`${l.id} ainda não tem o sim do dono. Mostre a peça e, com o sim, rode "aprovar ${l.id} --por <nome>"`);
    if (l.estado !== 'aprovado') erro(`${l.id} está ${l.estado}; só "aprovado" é enviado`);
    const arq = path.resolve(RAIZ, l.arquivo);
    if (!fs.existsSync(arq)) erro('o arquivo saiu do lugar: ' + l.arquivo);
    const dq = quando(l.quando);
    const futuro = dq && dq > agora();
    const desc = [l.legenda, l.tags ? l.tags.split(',').map((t) => '#' + t.trim().replace(/^#/, '')).join(' ') : ''].filter(Boolean).join('\n\n');
    let plano;
    if (l.rede === 'youtube') plano = futuro && l.privacidade === 'public' ? `sobe privado e o YouTube publica sozinho em ${l.quando}` : `sobe como ${l.privacidade}`;
    else if (l.rede === 'tiktok') plano = `vai como rascunho para o app do TikTok${futuro ? `; o dono posta em ${l.quando}` : ''}`;
    else plano = 'monta o pacote para o dono postar ou agendar no Meta Business Suite';
    if (a.simular) { console.log(`[simulação] ${l.id} ${l.rede}: "${l.titulo}" ← ${l.arquivo}: ${plano}`); return; }
    try {
      if (l.rede === 'youtube') {
        const r = await redes.youtube.enviar(c, arq, { titulo: l.titulo, descricao: desc, tags: l.tags ? l.tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean) : [], privacidade: l.privacidade || 'private', publicarEm: futuro && l.privacidade === 'public' ? dq.toISOString() : null });
        Object.assign(l, { estado: 'enviado', enviado_em: new Date().toISOString(), link: r.link, publish_id: r.id, observacao: r.publicarEm ? `agendado para ${l.quando}` : `privacidade: ${r.privacidade}` });
      } else if (l.rede === 'tiktok') {
        const r = await redes.tiktok.rascunho(c, arq);
        Object.assign(l, { estado: 'no-app', enviado_em: new Date().toISOString(), publish_id: r.publish_id, observacao: 'rascunho no app: o dono cola a legenda e posta' });
      } else {
        const dir = path.join(RAIZ, 'clientes', c, 'publicacao', 'pacotes');
        fs.mkdirSync(dir, { recursive: true });
        const pac = path.join(dir, `${l.id}-${l.rede}.md`);
        fs.writeFileSync(pac, `# ${l.id} · ${l.rede} · pronto para postar\n\nAprovado por ${l.aprovado_por} em ${l.aprovado_em.slice(0, 10)}.\n\n- **Arquivo:** ${l.arquivo}\n- **Quando:** ${l.quando || 'assim que puder'}\n- **Como:** pelo app no celular, ou agende no Meta Business Suite (Planejador › Criar post/Reel).\n\n## Legenda (copiar e colar)\n\n${desc || l.titulo}\n`);
        Object.assign(l, { estado: 'manual', enviado_em: new Date().toISOString(), observacao: `pacote: ${rel(pac)}` });
      }
      gravarFila(c, linhas);
      console.log(mostrar(l));
      if (l.estado === 'no-app') console.log(`Legenda para colar no TikTok:\n${desc || l.titulo}`);
    } catch (e) {
      l.estado = e.codigo === 'cota' ? 'aprovado' : 'falhou';
      l.observacao = e.message.slice(0, 200);
      gravarFila(c, linhas);
      erro(`${l.id}: ${e.message}`);
    }
    return;
  }

  if (cmd === 'status') {
    const { linhas, l } = achar(c, alvo);
    if (!l.publish_id) { console.log(mostrar(l)); return; }
    try {
      if (l.rede === 'youtube') {
        const s = await redes.youtube.status(c, l.publish_id);
        l.observacao = `${s.privacidade}${s.publicarEm ? ', publica em ' + s.publicarEm : ''} · ${s.views} views`;
      } else if (l.rede === 'tiktok') {
        const s = await redes.tiktok.status(c, l.publish_id);
        l.observacao = `TikTok: ${s.situacao}${s.motivo ? ' (' + s.motivo + ')' : ''}`;
      }
      gravarFila(c, linhas);
      console.log(mostrar(l));
    } catch (e) { erro(e.message); }
    return;
  }

  if (cmd === 'metricas') {
    const linhas = lerFila(c).filter((l) => l.rede === 'youtube' && l.estado === 'enviado' && l.publish_id);
    if (!linhas.length) { console.log('Nenhum vídeo no YouTube pela fila ainda.'); return; }
    const arq = path.join(RAIZ, 'clientes', c, 'publicacao', 'metricas.csv');
    const ant = (lerCsv(arq) || { linhas: [] }).linhas;
    const novas = [];
    for (const l of linhas) {
      try {
        const s = await redes.youtube.status(c, l.publish_id);
        novas.push({ data: hojeIso(), id: l.id, rede: 'youtube', titulo: l.titulo, privacidade: s.privacidade, views: s.views });
        console.log(`${l.id}  ${String(s.views).padStart(6)} views  ${s.privacidade}  "${l.titulo}"`);
      } catch (e) { console.log(`${l.id}: ${e.message}`); }
    }
    const fica = ant.filter((x) => !novas.some((n) => n.id === x.id && n.data === x.data));
    gravarCsv(arq, ['data', 'id', 'rede', 'titulo', 'privacidade', 'views'], [...fica, ...novas]);
    console.log(`\nGravado em ${rel(arq)} (para o relatório da semana). TikTok: os números ficam no app (rascunho postado pelo dono).`);
    return;
  }

  if (cmd === 'conexao') {
    if (!AUTOMATICAS.includes(alvo)) erro('conexao youtube | conexao tiktok');
    try {
      const q = await redes[alvo].quem(c);
      console.log(`${alvo}: conectado (${q.nome}${q.seguidores != null ? `, ${q.seguidores} inscritos` : ''})`);
    } catch (e) { console.log(`${alvo}: não conectado. ${e.message}`); process.exit(2); }
    return;
  }

  if (cmd === 'autorizar') {
    if (!AUTOMATICAS.includes(alvo)) erro('autorizar youtube | autorizar tiktok');
    // O login é do dono: o Claude não entra em conta de ninguém. Sem terminal interativo, não abre.
    if (!process.stdin.isTTY) erro('o login roda só no terminal do dono. Abra o PowerShell na pasta da Central e rode este mesmo comando.');
    try {
      await redes[alvo].autorizar(c);
      const q = await redes[alvo].quem(c);
      console.log(`Pronto: ${alvo} conectado (${q.nome}). Pode voltar para o Claude.`);
    } catch (e) { erro(e.message); }
    return;
  }

  erro('comando desconhecido. Use: fila | adicionar | aprovar | enviar | status | cancelar | metricas | conexao | autorizar');
}

main();
