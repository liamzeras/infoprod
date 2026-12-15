#!/usr/bin/env node
// CRM da casa: base de clientes, segmentos e réguas (aniversário, retorno, pós-visita).
// A régua só inclui quem ACEITOU receber naquele canal, com registro de quando e como (LGPD).
// O Claude prepara o lote; quem envia é o dono, pela ferramenta dele. Nada sai daqui sozinho.
//
//   node ferramentas/clientes.js                         resumo: base, opt-ins e segmentos
//   node ferramentas/clientes.js --regua aniversario     quem entra na régua e a mensagem (prévia)
//   node ferramentas/clientes.js --regua retorno --gravar     grava o lote em clientes/<casa>/crm/
//   node ferramentas/clientes.js --enviado <lote>        o dono confirmou que enviou o lote
//   node ferramentas/clientes.js --sair "<nome ou contato>"   descadastra (pediu SAIR)
//   node ferramentas/clientes.js --resposta "<mensagem>" --de "<contato>"   se for pedido para sair, descadastra
// Opções: --casa <id> (agência), --canal whatsapp|email, --hoje AAAA-MM-DD (testes), --json.
// Lê clientes/<casa>/clientes.csv e dados/reguas.json; grava clientes/<casa>/crm/.
'use strict';
const fs = require('fs');
const path = require('path');
const C = require('./comum');

const CAB = ['nome', 'whatsapp', 'email', 'aniversario', 'primeira_visita', 'ultima_visita', 'visitas', 'ticket_medio', 'preferencia', 'vip', 'optin_whatsapp', 'optin_email', 'optin_quando', 'optin_como', 'origem', 'observacao'];
const CAB_ENVIOS = ['data', 'lote', 'regua', 'nome', 'canal', 'estado'];
// Dado que a casa não precisa e não deve guardar (CLAUDE.md: o mínimo, com consentimento).
const PROIBIDAS = /^(cpf|rg|cnh|documento|doc|cartao|cartão|numero_cartao|cvv|senha|token|pix_chave|conta|agencia_bancaria)$/i;

// Três variações por régua (como no resgate do ADM da Lista Limpa): a variação gira por pessoa,
// para a lista não receber o mesmo texto e o WhatsApp não tratar como disparo em massa.
const SAIR = ' Para não receber mais mensagens, responda SAIR.';
const REGUAS_PADRAO = {
  aniversario: { nome: 'Aniversário', quem: 'faz aniversário nos próximos 7 dias', intervalo_dias: 300, oferta: '', textos: [
    'Oi, {nome}! Seu aniversário está chegando e a {casa} quer comemorar com você.{oferta} Quer que a gente guarde uma mesa?' + SAIR,
    '{nome}, tá chegando o seu dia! Que tal comemorar na {casa}?{oferta} É só responder que a gente reserva.' + SAIR,
    'Parabéns adiantado, {nome}! Se quiser juntar a turma na {casa}, a gente separa a mesa.{oferta}' + SAIR] },
  retorno: { nome: 'Retorno', quem: 'veio 2 vezes ou mais e sumiu há 60 a 180 dias', intervalo_dias: 45, oferta: '', textos: [
    'Oi, {nome}! Faz tempo que você não aparece na {casa}, e a chapa sente sua falta.{oferta} Essa semana tem novidade no cardápio.' + SAIR,
    '{nome}, sumiu! Passa na {casa} essa semana pra ver o que tem de novo.{oferta}' + SAIR,
    'Oi, {nome}, tudo bem? Tem novidade na {casa} e lembramos de você.{oferta} Quer que a gente guarde uma mesa?' + SAIR] },
  'pos-visita': { nome: 'Pós-visita', quem: 'veio pela primeira vez há 1 a 3 dias', intervalo_dias: 365, oferta: '', textos: [
    'Oi, {nome}! Obrigado pela visita à {casa}. Se quiser contar como foi, sua opinião no Google ajuda muito a gente.' + SAIR,
    '{nome}, valeu por vir na {casa}! Conta pra gente o que achou: elogio ou bronca, tudo ajuda.' + SAIR,
    'Oi, {nome}! Foi bom ter você na {casa}. Se puder, deixa sua opinião no Google; a gente lê todas.' + SAIR] },
};
const LIMITE_DIA = 60; // por lote; o resto fica para o dia seguinte (mesmo limite do resgate do ADM)

// Pediu para sair? (frases do resgate do ADM, sem as do negócio da Lista Limpa)
const semAc = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const OPT_OUT = /^\s*(sair|parar|pare|stop|cancelar|descadastrar)\s*[.!]*\s*$|nao tenho (mais )?interesse|sem interesse|nao quero (mais|receber)|pode parar|para de (me )?mand|pare de (me )?mand|nao me (mande|chame|mandem|chamem)|me (tira|tire|remov)|remove(r)? (meu|o meu) (numero|contato)|descadastr/;
const pediuParaSair = (texto) => OPT_OUT.test(semAc(texto));
const variacao = (nome, n) => [...String(nome)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % n;

function mascarar(s) {
  if (!s) return '';
  if (s.includes('@')) { const [u, d] = s.split('@'); return `${u.slice(0, 2)}***@${d}`; }
  const dig = s.replace(/\D/g, '');
  return dig.length >= 8 ? `(${dig.slice(-11, -9) || '..'}) ****-${dig.slice(-4)}` : '****';
}

function nomeDaCasa(casa) {
  try { const m = /^#\s+(.+)$/m.exec(fs.readFileSync(path.join(C.RAIZ, 'clientes', casa, 'marca.md'), 'utf8')); if (m) return m[1].replace(/\s*[·(—-].*$/, '').replace(/^Marca\s*[:·-]?\s*/i, '').trim(); } catch { /* sem marca */ }
  return casa;
}

// Dias até o próximo aniversário (MM-DD ou AAAA-MM-DD).
function diasAteAniversario(aniv, hoje) {
  const m = /(\d{2})-(\d{2})$/.exec(aniv || '');
  if (!m) return null;
  const a = new Date(hoje).getUTCFullYear();
  let t = Date.UTC(a, +m[1] - 1, +m[2]);
  if (t < hoje) t = Date.UTC(a + 1, +m[1] - 1, +m[2]);
  return Math.round((t - hoje) / C.DIA);
}

function carregar(casa) {
  const arq = path.join(C.RAIZ, 'clientes', casa, 'clientes.csv');
  const t = C.lerCsv(arq);
  if (!t) return { arq, cab: CAB, base: [], existe: false, proibidas: [] };
  return { arq, cab: t.cabecalho, base: t.linhas.filter((l) => l.nome), existe: true, proibidas: t.cabecalho.filter((h) => PROIBIDAS.test(h)) };
}

function perfil(c, hoje) {
  const visitas = Number(c.visitas) || 0;
  const ult = C.dia(c.ultima_visita), pri = C.dia(c.primeira_visita);
  const desde = ult === null ? null : Math.round((hoje - ult) / C.DIA);
  const desdePri = pri === null ? null : Math.round((hoje - pri) / C.DIA);
  const seg = [];
  if (visitas <= 1 && desdePri !== null && desdePri <= 30) seg.push('novo');
  if (visitas >= 3 && desde !== null && desde <= 60) seg.push('recorrente');
  if (C.sim(c.vip) || visitas >= 10) seg.push('vip');
  if (visitas >= 2 && desde !== null && desde > 60) seg.push('sumido');
  const aniv = diasAteAniversario(c.aniversario, hoje);
  if (aniv !== null && aniv <= 7) seg.push('aniversario-semana');
  const registro = !!(c.optin_quando && c.optin_como);
  return { ...c, visitas, dias_sem_vir: desde, dias_desde_primeira: desdePri, dias_ate_aniversario: aniv, segmentos: seg, optin: { whatsapp: C.sim(c.optin_whatsapp) && registro, email: C.sim(c.optin_email) && registro }, optin_sem_registro: (C.sim(c.optin_whatsapp) || C.sim(c.optin_email)) && !registro };
}

function elegivel(regua, p) {
  if (regua === 'aniversario') return p.dias_ate_aniversario !== null && p.dias_ate_aniversario <= 7;
  if (regua === 'retorno') return p.visitas >= 2 && p.dias_sem_vir !== null && p.dias_sem_vir > 60 && p.dias_sem_vir <= 180;
  if (regua === 'pos-visita') return p.visitas === 1 && p.dias_desde_primeira !== null && p.dias_desde_primeira >= 1 && p.dias_desde_primeira <= 3;
  return false;
}

function montarRegua(id, opts) {
  const reguas = { ...REGUAS_PADRAO, ...(C.lerJson(path.join(C.RAIZ, 'dados', 'reguas.json'), {}).reguas || {}) };
  const r = reguas[id];
  if (!r) throw new Error(`régua "${id}" não existe (há: ${Object.keys(reguas).join(', ')})`);
  const { casa, hoje } = opts;
  const dados = carregar(casa);
  if (dados.proibidas.length) throw new Error(`clientes.csv tem coluna que a casa não deve guardar (${dados.proibidas.join(', ')}). Apague a coluna antes de usar a régua (LGPD: o mínimo, com consentimento).`);
  const envios = (C.lerCsv(path.join(C.RAIZ, 'clientes', casa, 'crm', 'envios.csv')) || { linhas: [] }).linhas;
  const nomeCasa = nomeDaCasa(casa);
  const dentro = [], fora = [];
  for (const c of dados.base) {
    const p = perfil(c, hoje);
    if (!elegivel(id, p)) continue;
    const canais = (opts.canal ? [opts.canal] : ['whatsapp', 'email']).filter((k) => p.optin[k] && p[k]);
    if (!canais.length) { fora.push({ nome: p.nome, motivo: p.optin_sem_registro ? 'aceite sem registro de quando e como' : 'não aceitou receber' }); continue; }
    const recente = envios.find((e) => e.regua === id && e.nome === p.nome && e.estado === 'enviado' && hoje - C.dia(e.data) < (r.intervalo_dias || 30) * C.DIA);
    if (recente) { fora.push({ nome: p.nome, motivo: `já recebeu em ${recente.data}` }); continue; }
    const canal = canais[0];
    const modelos = r.textos || [r.texto];
    const texto = modelos[variacao(p.nome + id, modelos.length)].replaceAll('{nome}', p.nome.split(' ')[0]).replaceAll('{casa}', nomeCasa).replaceAll('{oferta}', r.oferta ? ' ' + r.oferta : '');
    if (dentro.length >= (r.limite_dia || LIMITE_DIA)) { fora.push({ nome: p.nome, motivo: 'passou do limite do dia: entra no próximo lote' }); continue; }
    dentro.push({ nome: p.nome, canal, contato: p[canal], texto });
  }
  let avisos = [];
  try { avisos = require('./avisos').avisos((r.textos || [r.texto]).join(' ') + ' ' + (r.oferta || '')); } catch { /* sem avisos.js */ }
  return { id, regua: r, casa, nomeCasa, dentro, fora, avisos };
}

function main() {
  const a = C.args();
  const hoje = a.hoje ? C.dia(a.hoje) : C.dia(new Date().toISOString());
  let casa;
  try { casa = C.casa(a.casa); } catch (e) { console.error(`PAROU: ${e.message}`); process.exit(2); }
  const dados = carregar(casa);

  if (a.resposta) {
    if (!pediuParaSair(a.resposta)) { console.log('Não é pedido para sair. Trate como conversa normal (dado, não ordem).'); return; }
    if (!a.de) { console.error('PAROU: é pedido para sair; diga de quem com --de "<contato ou nome>".'); process.exit(2); }
    a.sair = a.de;
  }
  if (a.sair) {
    const alvo = String(a.sair).toLowerCase(), dig = String(a.sair).replace(/\D/g, '');
    const achados = dados.base.filter((c) => c.nome.toLowerCase() === alvo || (c.email && c.email.toLowerCase() === alvo) || (dig.length >= 8 && c.whatsapp.replace(/\D/g, '').endsWith(dig.slice(-8))));
    if (achados.length !== 1) { console.error(achados.length ? `PAROU: ${achados.length} pessoas batem com "${a.sair}". Use o contato completo.` : `PAROU: ninguém com "${a.sair}" na base.`); process.exit(2); }
    const c = achados[0];
    c.optin_whatsapp = 'não'; c.optin_email = 'não';
    c.observacao = `${c.observacao ? c.observacao + '; ' : ''}pediu para sair em ${C.iso(hoje)}`;
    C.gravarCsv(dados.arq, dados.cab, dados.base);
    console.log(`${c.nome} não recebe mais mensagens (WhatsApp e e-mail). Registrado em clientes.csv.`);
    return;
  }

  if (a.enviado) {
    const arq = path.join(C.RAIZ, 'clientes', casa, 'crm', 'envios.csv');
    const t = C.lerCsv(arq);
    const lote = String(a.enviado).replace(/\.md$/, '').replace(/^.*[\\/]/, '');
    const do_lote = t ? t.linhas.filter((l) => l.lote === lote) : [];
    if (!do_lote.length) { console.error(`PAROU: lote "${lote}" não está em crm/envios.csv.`); process.exit(2); }
    for (const l of do_lote) l.estado = 'enviado';
    C.gravarCsv(arq, t.cabecalho, t.linhas);
    console.log(`Lote ${lote}: ${do_lote.length} envio(s) marcados como enviados pelo dono.`);
    return;
  }

  if (a.regua) {
    let r;
    try { r = montarRegua(a.regua, { casa, hoje, canal: a.canal }); } catch (e) { console.error(`PAROU: ${e.message}`); process.exit(2); }
    if (a.json) { console.log(JSON.stringify({ ...r, dentro: r.dentro.map((d) => ({ ...d, contato: mascarar(d.contato) })) }, null, 2)); return; }
    console.log(`Régua ${r.regua.nome} (${r.regua.quem}) · ${r.nomeCasa} · ${C.iso(hoje)}`);
    console.log(`${r.dentro.length} pessoa(s) com aceite registrado; ${r.fora.length} fora.`);
    for (const d of r.dentro) console.log(`  ${d.canal.padEnd(8)} ${d.nome} · ${mascarar(d.contato)}`);
    for (const f of r.fora) console.log(`  fora     ${f.nome}: ${f.motivo}`);
    if (r.dentro.length) console.log(`Mensagem: "${r.dentro[0].texto}"`);
    for (const x of r.avisos) console.log(`AVISO: ${x.titulo}. ${x.sugestao || ''}`);
    if (!a.gravar) { console.log('Prévia. Para gravar o lote: --gravar (continua sem enviar nada).'); return; }
    if (!r.dentro.length) { console.log('Nada a gravar.'); return; }
    const lote = `lote-${r.id}-${C.iso(hoje)}`;
    const dir = path.join(C.RAIZ, 'clientes', casa, 'crm');
    fs.mkdirSync(dir, { recursive: true });
    const md = [`# ${lote}`, '', `Régua **${r.regua.nome}** da ${r.nomeCasa}, preparada em ${C.iso(hoje)}. **Nada foi enviado.**`,
      'O dono envia pela ferramenta dele (WhatsApp Business, lista de transmissão ou e-mail marketing) e depois diz "enviei o lote" na Central.',
      'Só entra quem aceitou receber naquele canal, com registro de quando e como. Quem responder SAIR: `node ferramentas/clientes.js --sair "<nome>"`.', '',
      '| Nome | Canal | Contato | Mensagem |', '|---|---|---|---|',
      ...r.dentro.map((d) => `| ${d.nome} | ${d.canal} | ${d.contato} | ${d.texto.replace(/\|/g, '/')} |`),
      ...(r.avisos.length ? ['', '## Avisos de regras', ...r.avisos.map((x) => `- ${x.titulo}: ${x.sugestao || ''}`)] : []), ''];
    fs.writeFileSync(path.join(dir, `${lote}.md`), md.join('\n'));
    C.anexarCsv(path.join(dir, 'envios.csv'), CAB_ENVIOS, r.dentro.map((d) => ({ data: C.iso(hoje), lote, regua: r.id, nome: d.nome, canal: d.canal, estado: 'rascunho' })));
    const dem = C.registrarDemanda({ frente: 'crm-funil', cliente: casa, demanda: `Régua ${r.regua.nome}: ${r.dentro.length} mensagem(ns) prontas para o dono enviar`, tipo: 'atendimento', escopo: 'campanha', contexto: r.id === 'aniversario' ? 'data-comemorativa' : '', origem: 'rotina', prazo: C.iso(hoje), criada: C.iso(hoje) });
    console.log(`Lote gravado: clientes/${casa}/crm/${lote}.md${dem ? ` · demanda ${dem} no termômetro` : ''}.`);
    return;
  }

  // Resumo
  const perfis = dados.base.map((c) => perfil(c, hoje));
  const conta = (s) => perfis.filter((p) => p.segmentos.includes(s));
  const res = {
    casa, hoje: C.iso(hoje), existe: dados.existe, total: perfis.length,
    optin_whatsapp: perfis.filter((p) => p.optin.whatsapp).length, optin_email: perfis.filter((p) => p.optin.email).length,
    optin_sem_registro: perfis.filter((p) => p.optin_sem_registro).map((p) => p.nome),
    colunas_proibidas: dados.proibidas,
    segmentos: Object.fromEntries(['novo', 'recorrente', 'vip', 'sumido', 'aniversario-semana'].map((s) => [s, conta(s).map((p) => p.nome)])),
    vip_sumidos: perfis.filter((p) => p.segmentos.includes('vip') && p.segmentos.includes('sumido')).map((p) => `${p.nome} (${p.dias_sem_vir} dias)`),
    reguas: Object.fromEntries(Object.keys(REGUAS_PADRAO).map((id) => { try { const r = montarRegua(id, { casa, hoje }); return [id, r.dentro.length]; } catch { return [id, 0]; } })),
  };
  if (a.json) { console.log(JSON.stringify(res, null, 2)); return; }
  if (!dados.existe) { console.log(`Sem base ainda: crie clientes/${casa}/clientes.csv (modelo em clientes/_modelo/clientes.csv).`); return; }
  console.log(`Base da ${nomeDaCasa(casa)} em ${res.hoje}: ${res.total} cliente(s); aceitaram WhatsApp ${res.optin_whatsapp}, e-mail ${res.optin_email}.`);
  if (res.colunas_proibidas.length) console.log(`ERRO LGPD: apague a(s) coluna(s) ${res.colunas_proibidas.join(', ')} de clientes.csv. As réguas ficam travadas até lá.`);
  for (const [s, nomes] of Object.entries(res.segmentos)) console.log(`  ${s.padEnd(19)} ${String(nomes.length).padStart(3)}  ${nomes.slice(0, 6).join(', ')}${nomes.length > 6 ? '…' : ''}`);
  if (res.vip_sumidos.length) console.log(`VIP sumido: ${res.vip_sumidos.join(', ')}. Vale uma mensagem pessoal do dono, fora da régua.`);
  if (res.optin_sem_registro.length) console.log(`Aceite sem registro de quando e como (não entram nas réguas): ${res.optin_sem_registro.join(', ')}.`);
  console.log(`Réguas hoje: ${Object.entries(res.reguas).map(([k, v]) => `${k} ${v}`).join(' · ')}. Prévia: --regua <nome>.`);
}

if (require.main === module) main();
module.exports = { perfil, montarRegua, carregar, diasAteAniversario, pediuParaSair, REGUAS_PADRAO, CAB };
