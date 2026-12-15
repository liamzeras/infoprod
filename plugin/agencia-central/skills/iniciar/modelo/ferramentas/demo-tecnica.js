#!/usr/bin/env node
// Demo técnica: passa por todas as funcionalidades do espaço SEM conexões (sem login, sem chave,
// sem internet) e gera um relatório visual em demo-tecnica/index.html.
//   node ferramentas/demo-tecnica.js            (da raiz do espaço)
// O que roda de verdade aqui: saúde do espaço, mapa de frentes e donos, HUB (cópia estática),
// motor de vídeo do SMHUB (transcrição de exemplo → legenda → trechos → corte 9:16), avisos de
// regras e rotinas. O que precisa do Claude na conversa aparece com o exemplo pronto da casa.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const RAIZ = path.resolve(__dirname, '..');
const OUT = path.join(RAIZ, 'demo-tecnica');
const rel = (...p) => path.join(RAIZ, ...p);
const ler = (p) => fs.readFileSync(p, 'utf8').replace(/^﻿/, '');
const lerJson = (p) => JSON.parse(ler(p));
const node = (args, env = {}) => spawnSync(process.execPath, args, { cwd: RAIZ, encoding: 'utf8', env: { ...process.env, ...env } });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const secoes = [];
let falhas = 0;
function secao(titulo, estado, html, linha) {
  secoes.push({ titulo, estado, html, linha });
  if (estado === 'falhou') falhas++;
  console.log(`${estado === 'ok' ? 'OK    ' : estado === 'falhou' ? 'FALHA ' : 'PULADO'} ${titulo}: ${linha}`);
}
const t0 = Date.now();

// 1. Espaço
const ag = lerJson(rel('dados', 'agencia.json'));
const frentes = lerJson(rel('dados', 'frentes.json'));
const conexoes = lerJson(rel('dados', 'conexoes.json'));
const casas = fs.readdirSync(rel('clientes'), { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('_')).map((d) => d.name);
const casa = casas[0];
const ativas = ag.frentes_ativas && ag.frentes_ativas.length ? ag.frentes_ativas : frentes.frentes.map((f) => f.id);
secao('Espaço', 'ok',
  `<p><b>${esc(ag.nome)}</b> · perfil <b>${esc(ag.perfil || 'agencia')}</b> · ${ativas.length} de ${frentes.frentes.length} frentes ativas em ${frentes.nucleos.length} núcleos · ${casas.length} ${ag.perfil === 'dono' ? 'casa' : 'cliente(s)'}: ${esc(casas.join(', ') || 'nenhum ainda')}</p>`,
  `${ag.nome}, perfil ${ag.perfil}, ${ativas.length} frentes ativas`);

// 2. Saúde
const ch = node([rel('painel', 'checar.js')]);
secao('Saúde do espaço (checar.js)', ch.status === 0 ? 'ok' : 'falhou', `<pre>${esc((ch.stdout + ch.stderr).trim())}</pre>`, (ch.stdout.trim().split('\n').pop() || ch.stderr.trim()));

// 3. Frentes e donos das pastas (mesma regra do frentes.sh dono, sem depender do bash)
const donos = ler(rel('.claude', 'frentes', 'donos.txt')).split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#')).map((l) => {
  const [padrao, dono] = l.trim().split(/\s+/);
  return { padrao, dono, rx: new RegExp('^' + padrao.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '§').replace(/\*/g, '[^/]*').replace(/§/g, '.*') + '(/.*)?$') };
});
const donoDe = (p) => (donos.find((d) => d.rx.test(p)) || {}).dono || '(sem dono)';
const exemplos = [`clientes/${casa || 'x'}/avaliacoes/hoje.md`, `clientes/${casa || 'x'}/cardapio/vendedor.md`, `clientes/${casa || 'x'}/video/2026-12/cortes/1.mp4`, `clientes/${casa || 'x'}/reservas.csv`, 'dados/verba-retorno.csv', 'sabio/tendencias/semana.md'];
const porNucleo = frentes.nucleos.map((n) => `<li><b style="color:${n.cor}">${esc(n.nome)}</b>: ${frentes.frentes.filter((f) => f.nucleo === n.id).map((f) => `${ativas.includes(f.id) ? '' : '<s>'}${esc(f.nome)}${ativas.includes(f.id) ? '' : '</s>'}`).join(' · ')}</li>`).join('');
secao('Frentes e donos das pastas', 'ok',
  `<ul>${porNucleo}</ul><table><tr><th>Arquivo</th><th>Frente dona</th></tr>${exemplos.map((p) => `<tr><td><code>${esc(p)}</code></td><td>${esc(donoDe(p))}</td></tr>`).join('')}</table><p class="nota">Frentes paralelas não se atropelam: cada pasta tem uma dona (riscadas = inativas nesta instalação).</p>`,
  `${frentes.frentes.length} frentes; ${exemplos.length} pastas conferidas`);

// 4. HUB: estado do painel e cópia estática
try {
  delete require.cache[require.resolve(rel('painel', 'server.js'))];
  const est = require(rel('painel', 'server.js')).estado();
  let h = ler(rel('painel', 'index.html'));
  const marcador = '<script>\n{';
  if (!h.includes(marcador)) throw new Error('index.html mudou: não achei o ponto de injeção');
  h = h.replace(marcador, '<script>window.ESTADO_DEMO=' + JSON.stringify(est).replace(/</g, '\\u003c') + ';</script>\n' + marcador);
  fs.writeFileSync(path.join(OUT, 'hub.html'), h);
  const con = est.conexoes || [];
  const ligadas = con.filter((c) => c.status === 'conectado').length;
  secao('HUB (painel)', 'ok',
    `<p>Estado lido de ${Object.keys(est).length} fontes: ${con.length} conexões (${ligadas} ligadas), ${(est.rotinas || []).length} rotinas, ${(est.votos || []).length} linha(s) de votos, ${(est.clientes || []).length} ${ag.perfil === 'dono' ? 'casa' : 'cliente(s)'}.</p><p><a href="hub.html">Abrir a cópia estática do HUB</a> · ao vivo: <code>node painel/server.js</code> → http://127.0.0.1:4320</p>`,
    `${con.length} conexões, ${(est.rotinas || []).length} rotinas`);
} catch (e) { secao('HUB (painel)', 'falhou', `<pre>${esc(e.stack)}</pre>`, e.message); }

// 5. Vídeo (motor SMHUB): transcrição de exemplo -> legenda -> trechos -> corte 9:16
(() => {
  const V = rel('ferramentas', 'video');
  let bin;
  try { bin = require(path.join(V, 'lib', 'ffmpeg.js')).get(); } catch (e) {
    return secao('Vídeo (motor SMHUB)', 'pulado', `<p>${esc(e.message)}</p><p>Transcrição e roteiro funcionam sem ffmpeg; corte e legenda queimada precisam dele.</p>`, 'ffmpeg não instalado');
  }
  const dir = path.join(OUT, 'video');
  fs.mkdirSync(dir, { recursive: true });
  const fonte = path.join(dir, 'gravacao-celular.mp4');
  // "gravação de celular" sintética: vertical, 20 s, gradiente nas cores da casa + tom de áudio
  let r = spawnSync(bin.ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'lavfi', '-i', 'gradients=s=1080x1920:c0=0x1d1d1b:c1=0xd7261e:c2=0xf2b705:x0=0:y0=0:x1=1080:y1=1920:speed=0.015:r=30:d=20',
    '-f', 'lavfi', '-i', 'sine=f=220:d=20', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', fonte], { encoding: 'utf8' });
  if (r.status !== 0) {
    r = spawnSync(bin.ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=30:d=20', '-f', 'lavfi', '-i', 'sine=f=220:d=20',
      '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', fonte], { encoding: 'utf8' });
  }
  if (r.status !== 0) return secao('Vídeo (motor SMHUB)', 'falhou', `<pre>${esc(r.stderr)}</pre>`, 'não gerei o vídeo de teste');
  const base = path.join(dir, 'transcricao');
  const tr = node([path.join(V, 'transcrever.js'), '--de-resposta', path.join(V, 'exemplo', 'resposta-deepgram.json'), '--saida', base]);
  if (tr.status !== 0) return secao('Vídeo (motor SMHUB)', 'falhou', `<pre>${esc(tr.stderr)}</pre>`, 'transcrição falhou');
  const mo = node([path.join(V, 'momentos.js'), base + '.json', '--top', '3', '--janela', '8']);
  const marca = casa ? rel('clientes', casa, 'marca.md') : null;
  const corte = path.join(dir, 'corte-1.mp4');
  const args = [path.join(V, 'cortar.js'), '--entrada', fonte, '--inicio', '00:00:00', '--fim', '00:00:11', '--saida', corte,
    '--legenda', base + '.srt', '--gancho', 'Smash em 3 minutos', '--credito', '@' + (casa || 'suacasa').replace(/-/g, '')];
  if (marca && fs.existsSync(marca)) args.push('--marca', marca);
  const ct = node(args, { VIDEO_PRESET: 'veryfast' });
  if (ct.status !== 0) return secao('Vídeo (motor SMHUB)', 'falhou', `<pre>${esc(ct.stderr)}</pre>`, 'corte falhou');
  const quadros = [];
  for (const [s, nome] of [[1, 'quadro-gancho.png'], [5.5, 'quadro-legenda.png']]) {
    spawnSync(bin.ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-ss', String(s), '-i', corte, '-frames:v', '1', '-vf', 'scale=360:-1', path.join(dir, nome)]);
    if (fs.existsSync(path.join(dir, nome))) quadros.push(nome);
  }
  const pr = spawnSync(bin.ffprobe, ['-v', 'error', '-show_entries', 'stream=codec_type,width,height:format=duration', '-of', 'json', corte], { encoding: 'utf8' });
  const info = JSON.parse(pr.stdout || '{}');
  const v = (info.streams || []).find((s) => s.codec_type === 'video') || {};
  const okFormato = v.width === 1080 && v.height === 1920;
  secao('Vídeo (motor SMHUB)', okFormato ? 'ok' : 'falhou',
    `<div class="video"><div>${quadros.map((q) => `<img src="video/${q}" alt="${q.replace('.png', '').replace('-', ' ')}">`).join('')}</div><div>
      <p><b>1. Transcrição</b> (resposta de exemplo no formato do Deepgram; com a chave, o mesmo comando transcreve o arquivo real):</p><pre>${esc(ler(base + '.txt'))}</pre>
      <p><b>2. Melhores trechos</b> (momentos.js):</p><pre>${esc(mo.stdout.trim())}</pre>
      <p><b>3. Rascunho de legenda</b> (até 2 linhas de 32):</p><pre>${esc(ler(base + '.srt').split('\n\n').slice(0, 3).join('\n\n'))}</pre>
      <p><b>4. Corte 9:16</b>: ${v.width}×${v.height}, ${parseFloat((info.format || {}).duration || 0).toFixed(1)} s, legenda e gancho nas cores da marca, crédito, áudio normalizado. <a href="video/corte-1.mp4">corte-1.mp4</a></p></div></div>`,
    `corte ${v.width}x${v.height}, ${quadros.length} quadros`);
})();

// 5b. Termômetro das demandas (0 a 100) e alertas
(() => {
  try {
    const { termometro } = require(rel('ferramentas', 'temperatura.js'));
    const t = termometro();
    const cor = { critica: '#ff5d73', quente: '#ffb36b', morna: '#e9d27a', fria: '#8fb8ff' };
    const linhas = t.demandas.slice(0, 8).map((d) => `<tr><td><b style="color:${cor[d.faixa]}">${d.temperatura}</b></td><td>${esc(d.demanda)}</td><td>${esc(d.frente)}</td><td>${Object.entries(d.parcelas).map(([k, v]) => `${k} ${v}`).join(' · ')}</td></tr>`).join('');
    const crit = t.demandas.filter((d) => d.faixa === 'critica');
    const ant = t.antecedencia.filter((a) => a.pecas).map((a) => `${esc(a.cliente)} ${a.mes}: ${a.aprovadas}/${a.pecas} peças aprovadas (${a.pct}%)`).join(' · ');
    secao('Termômetro das demandas', 'ok',
      t.demandas.length ? `<p>${t.contagem.critica} crítica(s) · ${t.contagem.quente} quente(s) · ${t.contagem.morna} morna(s) · ${t.contagem.fria} fria(s)${ant ? ' · ' + ant : ''}</p><table><tr><th>Nota</th><th>Demanda</th><th>Frente</th><th>De onde veio a nota</th></tr>${linhas}</table><p><b>Alertas para o celular:</b> ${crit.length ? crit.map((d) => esc(d.demanda)).join(' · ') : 'nenhum'}</p><p class="nota">A nota sobe com prazo, tipo, escopo, contexto, origem e tempo parada (+3 por dia sem ação). Crise nunca fica abaixo de 90.</p>` : '<p>Nenhuma demanda aberta em <code>dados/demandas.csv</code>.</p>',
      `${t.demandas.length} demanda(s), ${crit.length} alerta(s)`);
  } catch (e) { secao('Termômetro das demandas', 'falhou', `<pre>${esc(e.stack)}</pre>`, e.message); }
})();

// 5b. CRM, Piloto de tráfego e margem do cardápio (as três rodam sem conexão, com os dados da casa)
(() => {
  if (!casa) { secao('CRM, Piloto e margem', 'pulado', '<p>Sem casa em clientes/.</p>', 'sem casa'); return; }
  try {
    // Dados de exemplo envelhecem: o Piloto olha o dia seguinte ao último dado, se ele for antigo.
    const camp = rel('clientes', casa, 'trafego', 'campanhas.csv');
    const ult = fs.existsSync(camp) ? ler(camp).split(/\r?\n/).slice(1).map((l) => l.slice(0, 10)).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().pop() : null;
    const hojeP = ult && Date.parse(ult) + 2 * 86400000 < Date.now() ? ['--hoje', new Date(Date.parse(ult) + 86400000).toISOString().slice(0, 10)] : [];
    const crm = node([rel('ferramentas', 'clientes.js'), '--json', '--casa', casa]);
    const piloto = node([rel('ferramentas', 'piloto.js'), '--json', '--casa', casa, ...hojeP]);
    const margem = node([rel('ferramentas', 'margem.js'), '--json', '--casa', casa]);
    const falhou = [crm, piloto, margem].find((r) => r.status !== 0);
    if (falhou) throw new Error((falhou.stderr || falhou.stdout).trim());
    const c = JSON.parse(crm.stdout), p = JSON.parse(piloto.stdout), m = JSON.parse(margem.stdout);
    const R = (v) => v == null ? '—' : 'R$ ' + Number(v).toFixed(2).replace('.', ',');
    const htmlCrm = c.existe ? `<p><b>CRM:</b> ${c.total} clientes · aceitaram WhatsApp ${c.optin_whatsapp}, e-mail ${c.optin_email} · ${Object.entries(c.segmentos).map(([k, v]) => `${esc(k)} ${v.length}`).join(' · ')}</p><p>Réguas hoje (só com aceite registrado): ${Object.entries(c.reguas).map(([k, v]) => `${esc(k)} ${v}`).join(' · ')}${c.optin_sem_registro.length ? ` · fora por aceite sem registro: ${c.optin_sem_registro.length}` : ''}</p>` : '<p><b>CRM:</b> sem clientes.csv ainda.</p>';
    const htmlPil = p.d.unidades.length ? `<p><b>Piloto (${esc(p.resultado)}):</b> gasto na janela ${R(p.d.gasto)} · ${p.d.resultados} resultado(s) · custo médio ${R(p.d.cprGlobal)} (meta ${R(p.meta)}) · orçamento ${R(p.totalAtual)} → ${R(p.totalNovo)}/dia</p><table><tr><th>Sugestão</th><th>Por quê</th></tr>${p.acoes.map((a) => `<tr><td>${esc(a.acao === "orcamento" ? "orçamento" : a.acao)} ${esc(a.nome)}${a.para ? ' → ' + R(a.para) : ''}</td><td>${esc(a.motivo)}</td></tr>`).join('') || '<tr><td colspan="2">sem ajuste hoje</td></tr>'}</table>` : '<p><b>Piloto:</b> sem campanhas.csv ainda.</p>';
    const itens = (m.itens || []).filter((x) => !x.sem_custo);
    const htmlMar = itens.length ? `<p><b>Margem do cardápio:</b></p><table><tr><th>Item</th><th>CMV</th><th>Salão</th><th>App</th><th>Classe</th></tr>${itens.map((x) => `<tr><td>${esc(x.item)}</td><td>${(x.cmv * 100).toFixed(1)}%</td><td>${R(x.margem_salao)}</td><td>${R(x.margem_delivery)}</td><td>${esc(x.classe || '')}</td></tr>`).join('')}</table>` : '<p><b>Margem:</b> sem fichas.csv ainda.</p>';
    secao('CRM, Piloto e margem', 'ok', htmlCrm + htmlPil + htmlMar + '<p class="nota">Tudo aqui só sugere: o lote da régua é enviado pelo dono, a verba muda com voto e revisor, e preço é decisão do dono.</p>',
      `CRM ${c.total || 0} clientes · Piloto ${p.acoes.length} sugestão(ões) · margem de ${itens.length} itens`);
  } catch (e) { secao('CRM, Piloto e margem', 'falhou', `<pre>${esc(e.message)}</pre>`, e.message.split('\n')[0]); }
})();

// 6. Avisos de regras (orientação; o dono decide)
(() => {
  const { avisos } = require(rel('ferramentas', 'avisos.js'));
  const pecas = [];
  if (casa) {
    const evt = rel('clientes', casa, 'eventos');
    if (fs.existsSync(evt)) for (const d of fs.readdirSync(evt)) { const f = path.join(evt, d, 'ficha.md'); if (fs.existsSync(f)) pecas.push(f); }
    const leg = rel('clientes', casa, 'redacao');
    if (fs.existsSync(leg)) for (const d of fs.readdirSync(leg)) { const f = path.join(leg, d, 'legendas.md'); if (fs.existsSync(f)) pecas.push(f); }
  }
  const textos = pecas.map((f) => ({ nome: path.relative(RAIZ, f).replace(/\\/g, '/'), texto: ler(f) }));
  textos.push({ nome: 'peça de teste', texto: 'SORTEIO! Comente e ganhe um balde de chopp. Quem avaliar no Google ganha batata grátis.' });
  textos.push({ nome: 'peça de evento sem +18', texto: 'Sexta tem rock ao vivo com open bar de chopp até meia-noite.' });
  let total = 0;
  const html = textos.map((t) => {
    const r = avisos(t.texto);
    total += r.length;
    return `<p><code>${esc(t.nome)}</code>: ${r.length ? r.map((x) => `<span class="aviso" title="${esc(x.sugestao)}">${esc(x.titulo)}</span>`).join(' ') : 'nenhum aviso'}</p>`;
  }).join('');
  secao('Avisos de regras', 'ok', html + '<p class="nota">Cada aviso aparece antes de seguir, com ajustar / seguir assim / consultar antes. O Claude orienta; a decisão e a responsabilidade são do dono, e a escolha fica em votos.md. Passe o mouse num aviso para ver a sugestão.</p>', `${total} aviso(s) em ${textos.length} texto(s)`);
})();

// 7. Rotinas (propostas; nada é agendado sem voto)
(() => {
  const rot = lerJson(rel('dados', 'rotinas.json'));
  const lista = rot.rotinas || rot;
  secao('Rotinas', 'ok', `<table><tr><th>Rotina</th><th>Quando</th><th>Estado</th></tr>${lista.map((r) => `<tr><td>${esc(r.nome)}</td><td>${esc(r.quando || r.cron || '')}</td><td>${r.criada ? 'agendada' : 'proposta'}</td></tr>`).join('')}</table><p class="nota">Só viram tarefa agendada depois do voto na Central.</p>`, `${lista.length} propostas`);
})();

// 8. O que acontece na conversa (precisa do Claude): o exemplo pronto de cada comando
(() => {
  const c = casa ? `clientes/${casa}` : null;
  const itens = [
    ['status', 'hub', '.claude/central/quadro.md'],
    ['post da semana', 'frentes + muse', c && `${c}/redacao`],
    ['responder avaliação', 'avaliacoes', c && `${c}/avaliacoes`],
    ['promoção do dia fraco / cardápio vendedor / margem', 'cardapio', c && `${c}/cardapio`],
    ['clientes / régua de aniversário', 'crm', c && `${c}/clientes.csv`],
    ['piloto / como estão os anúncios', 'trafego', c && `${c}/trafego`],
    ['evento da semana', 'evento', c && `${c}/eventos`],
    ['relatório do iFood', 'delivery', c && `${c}/delivery`],
    ['atualiza o Google', 'avaliacoes (google)', c && `${c}/google`],
    ['roteiro de reels', 'video', c && `${c}/video`],
    ['relatório da semana', 'frente relatorios', c && `${c}/relatorios`],
    ['muse <peça>', 'muse', null],
    ['treina a equipe / aprovações', 'professor', null],
    ['concorrentes / tendências', 'agente sabio', 'sabio'],
    ['revisar', 'agente revisor', null],
    ['conexões', 'conexoes', 'dados/conexoes.json'],
  ];
  const html = `<table><tr><th>A equipe diz</th><th>Quem faz</th><th>Exemplo pronto</th></tr>${itens.map(([cmd, quem, p]) => {
    const existe = p && fs.existsSync(rel(p));
    let arqs = '';
    if (existe && fs.statSync(rel(p)).isDirectory()) {
      const achados = [];
      (function andar(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) andar(f); else if (/\.(md|csv)$/.test(e.name)) achados.push(path.relative(RAIZ, f).replace(/\\/g, '/')); } })(rel(p));
      arqs = achados.slice(0, 2).map((a) => `<code>${esc(a)}</code>`).join('<br>') || '<i>pasta pronta, vazia</i>';
    } else if (existe) arqs = `<code>${esc(p)}</code>`;
    else arqs = '<i>sai na conversa</i>';
    return `<tr><td>${esc(cmd)}</td><td>${esc(quem)}</td><td>${arqs}</td></tr>`;
  }).join('')}</table><p class="nota">Estes passos são o Claude escrevendo na conversa. Para a demo ao vivo: <code>/agencia-central:demo</code>.</p>`;
  secao('Na conversa (com o Claude)', 'ok', html, `${itens.length} comandos mapeados`);
})();

// Relatório
const seg = ((Date.now() - t0) / 1000).toFixed(1);
const cor = { ok: '#7fd1c2', falhou: '#ff8fa3', pulado: '#ffc46b' };
const pagina = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Demo técnica · ${esc(ag.nome)}</title>
<style>
:root{--bg:#1a0f1f;--card:#24172b;--tx:#f3e9f1;--mu:#b9a7c4;--ro:#ff8fa3;--li:#3a2a44}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--tx);font:15px/1.55 Inter,system-ui,sans-serif}
main{max-width:980px;margin:0 auto;padding:28px 18px 60px}h1{font:700 30px/1.15 "Inter Tight",Inter,sans-serif;margin:0 0 6px}
.sub{color:var(--mu);margin:0 0 22px}section{background:var(--card);border-radius:14px;padding:16px 18px;margin:0 0 14px;border-left:4px solid var(--li)}
h2{font:600 18px "Inter Tight",Inter,sans-serif;margin:0 0 8px;display:flex;gap:10px;align-items:center}.est{font-size:12px;padding:2px 8px;border-radius:99px;color:#1a0f1f}
pre{background:#140b18;padding:10px;border-radius:8px;overflow:auto;font-size:12.5px;white-space:pre-wrap}code{font-size:12.5px;color:#e7d3f0}
table{border-collapse:collapse;width:100%;font-size:14px}td,th{text-align:left;padding:5px 8px;border-bottom:1px solid var(--li);vertical-align:top}th{color:var(--mu);font-weight:500}
a{color:var(--ro)}.nota{color:var(--mu);font-size:13px}.aviso{display:inline-block;background:#3b2330;color:#ffc46b;border-radius:6px;padding:1px 7px;margin:2px;font-size:13px;cursor:help}
.video{display:grid;grid-template-columns:auto 1fr;gap:16px}.video img{width:160px;border-radius:10px;display:block;margin:0 0 8px}
@media(max-width:640px){.video{grid-template-columns:1fr}.video img{width:46%;display:inline-block;margin-right:3%}}
s{color:#7d6a87}ul{padding-left:18px;margin:6px 0 10px}
</style></head><body><main>
<h1>Demo técnica</h1>
<p class="sub">${esc(ag.nome)} · ${new Date().toLocaleString('pt-BR')} · ${seg} s · ${secoes.filter((s) => s.estado === 'ok').length}/${secoes.length} partes ok · sem conexões, sem login, sem internet</p>
${secoes.map((s) => `<section style="border-left-color:${cor[s.estado]}"><h2>${esc(s.titulo)} <span class="est" style="background:${cor[s.estado]}">${s.estado}</span></h2>${s.html}</section>`).join('\n')}
</main></body></html>`;
fs.writeFileSync(path.join(OUT, 'index.html'), pagina);
fs.writeFileSync(path.join(OUT, 'RELATORIO.md'), `# Demo técnica (${new Date().toISOString().slice(0, 10)})\n\n${secoes.map((s) => `- **${s.titulo}**: ${s.estado}, ${s.linha}`).join('\n')}\n\nRelatório visual: demo-tecnica/index.html\n`);
console.log(`\n${falhas ? falhas + ' parte(s) falharam' : 'Tudo ok'} em ${seg} s. Relatório: ${path.join(OUT, 'index.html')}`);
process.exit(falhas ? 1 : 0);
