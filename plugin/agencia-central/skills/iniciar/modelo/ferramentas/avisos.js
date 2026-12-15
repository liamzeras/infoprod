#!/usr/bin/env node
// Confere um texto (legenda, roteiro, ficha de evento, mensagem) contra as condições de
// modelos/regras-checklist.md e lista os AVISOS que se aplicam. Só orienta: não bloqueia nada.
// A decisão e a responsabilidade são do dono ou do cliente.
//   node ferramentas/avisos.js <arquivo.md|txt>      ou      node ferramentas/avisos.js --texto "..."
// Saída: um aviso por bloco; código 0 sempre (aviso não é erro).
'use strict';
const fs = require('fs');

// Cada condição: id, título, gatilho (regex sem acento-sensibilidade forte), sugestão curta.
const CONDICOES = [
  { id: 'lista', titulo: 'Lista de clientes (LGPD)', rx: /(lista de (clientes|transmiss[aã]o|quem)|(pra|para) a lista|transmiss[aã]o no whatsapp|disparo|mand\p{L}* (pra|para) (todos|a base|a lista)|whatsapp em massa|aceitou receber|newsletter|e-?mail marketing)/iu,
    sugestao: 'Só para quem aceitou receber; incluir "responda SAIR para não receber mais".' },
  { id: 'sorteio', titulo: 'Sorteio ou prêmio por sorte', rx: /(sorteio|sortear|sorteamos|comente e ganhe|marque \d+ amigos|vai ganhar|concorra|concorrer)/iu,
    sugestao: 'Pode exigir autorização prévia (Lei 5.768/1971). Alternativa: concurso cultural; regulamento publicado.' },
  { id: 'bebida', titulo: 'Bebida alcoólica', rx: /(?<![\p{L}\p{N}])(cervejas?|chopes?|chopps?|drinks?|caipirinhas?|gin|vodka|whisky|u[ií]sque|vinhos?|happy hour|open bar|doses?|long necks?|baldes? de)(?![\p{L}\p{N}])/iu,
    sugestao: 'Frase de advertência ("Beba com moderação"); ninguém com aparência de menor; anúncio para 18+.' },
  { id: 'evento18', titulo: 'Evento +18 sem aviso de idade', teste: (t) => /(show|balada|festa|open bar|ao vivo|night|after|pista|dj\b|banda)/iu.test(t) && /(cervej|chop|drink|bebida|open bar|dose|balada|night|after)/iu.test(t) && !/(\+\s?18|18\+|maiores de 18|menores de 18|proibid\p{L}* para menores|classifica[cç][aã]o 18)/iu.test(t),
    sugestao: 'Colocar "+18 · entrada com documento com foto" e pedir autorização na Central antes de seguir.' },
  { id: 'publi', titulo: 'Parceria ou influenciador', rx: /(influenciador|influencer|parceria paga|permuta|collab|recebidos)/iu,
    sugestao: 'Identificar com #publi ou o recurso de parceria paga da plataforma.' },
  { id: 'preco', titulo: 'Preço, grátis ou desconto', rx: /(gr[aá]tis|de gra[cç]a|desconto|\d+\s?% off|em dobro|r\$\s?\d+(?:[.,]\d+)?|metade do pre[cç]o|leve \d+ pague)/iu,
    sugestao: 'Escrever a condição na peça (dia, horário, onde vale); preço anunciado = preço cobrado.' },
  { id: 'avaliacao', titulo: 'Avaliação em troca de algo', rx: /(avali\p{L}*[^.\n]{0,60}(ganh|brinde|desconto|cortesia|cupom)|(ganh|brinde|desconto|cortesia|cupom)[^.\n]{0,60}avali)/iu,
    sugestao: 'Pedir avaliação sem contrapartida; as plataformas costumam proibir brinde por avaliação.' },
  { id: 'direitos', titulo: 'Imagem, música ou marca de terceiros', rx: /(m[uú]sica de|trilha d[oa]|foto d[oa] cliente|rosto|celebridade|logo d[aeo] |marca d[aeo] (concorrente|parceiro))/iu,
    sugestao: 'Autorização de imagem; música e foto com licença comercial; marca de terceiro sem parecer endosso.' },
];

function avisos(texto) {
  const out = [];
  for (const c of CONDICOES) {
    if (c.teste) { if (c.teste(texto)) out.push({ id: c.id, titulo: c.titulo, trecho: 'evento com bebida, sem +18', sugestao: c.sugestao }); continue; }
    const m = texto.match(c.rx);
    if (m) out.push({ id: c.id, titulo: c.titulo, trecho: m[0], sugestao: c.sugestao });
  }
  return out;
}

if (require.main === module) {
  const a = process.argv.slice(2);
  let texto;
  if (a[0] === '--texto') texto = a.slice(1).join(' ');
  else if (a[0] && fs.existsSync(a[0])) texto = fs.readFileSync(a[0], 'utf8');
  else { console.error('uso: node ferramentas/avisos.js <arquivo> | --texto "..."'); process.exit(1); }
  const r = avisos(texto);
  if (!r.length) { console.log('Nenhum aviso de regras para este texto.'); process.exit(0); }
  console.log(`${r.length} aviso(s). O Claude orienta; a decisão e a responsabilidade são do dono.\n`);
  for (const x of r) console.log(`AVISO ${x.titulo} (achei: "${x.trecho}")\n  sugestão: ${x.sugestao}\n  opções: ajustar / seguir assim / consultar antes\n`);
}
module.exports = { avisos, CONDICOES };
