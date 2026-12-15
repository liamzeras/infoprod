---
name: cardapio
description: "Cardápio vendedor e promoção do dia fraco: reescreve descrições, ordena e destaca pratos, monta combos e preço psicológico, diagrama o cardápio em PDF ou página, e lê as vendas por dia da semana para propor a ação do dia mais fraco com texto e arte. Usar em 'cardápio vendedor', 'melhora o cardápio', 'combo', 'preço', 'promoção do dia fraco', 'terça vazia', 'cardápio de mesa', 'margem', 'CMV', 'quanto sobra no iFood', 'e se eu subir o preço'."
argument-hint: "margem | simular <item> <preço> | vendedor | combos | dia-fraco | pdf | pagina"
---

# Cardápio e ofertas

Frente `cardapio`. O dono valida **preço e custo**: o Claude propõe, nunca decide preço sozinho.
Entrada: foto ou PDF do cardápio atual, ficha de custo (se houver) e exportação de vendas
(caixa, iFood) em `inbox/`. Saída em `clientes/<id>/cardapio/`.

## margem (antes de mexer em preço ou combo)

Ferramenta: `node ferramentas/margem.js`. Lê `clientes/<id>/cardapio/fichas.csv` (preço no salão e no
app, custo, embalagem e vendas do mês de cada item, **informados pelo dono**) e `margem.json`
(taxa do app, taxa do cartão, CMV alvo). Devolve CMV, margem por unidade no salão e no app,
contribuição no mês e a classe de cada item: **estrela** (vende e dá margem), **cavalo de batalha**
(vende, margem baixa), **enigma** (dá margem, pouca gente pede) e **abacaxi**. Avisa CMV acima do
alvo e item que no app sobra menos da metade (ou dá prejuízo).

- Simular preço: `--simular "<item>" --preco 36,90 [--canal delivery]` → margem antes e depois,
  lucro do mês com o mesmo volume e quantas vendas a menos ainda empatam. Mostre a conta ao dono.
- Simular combo: `--combo "A+B+C" --preco 49,90` → desconto real, CMV e margem do combo contra
  vender avulso.
- Sem custo do item, não há simulação: peça o custo ao dono (ficha técnica ou nota do fornecedor).

## vendedor

1. Leia o cardápio atual (foto/PDF) e, se houver, as vendas por item.
2. Para cada item: nome que dá vontade, descrição de 1 linha com textura/origem/preparo
   (sem adjetivo vazio como "delicioso"), e marque **campeões** (vendem e dão margem) e
   **âncoras** (preço alto que faz o resto parecer justo). Com `fichas.csv`, use as classes do
   `margem.js`: estrela no topo, enigma com foto e destaque, cavalo de batalha com custo revisto.
3. Ordem e destaque: campeões no topo à direita ou primeiro de cada seção, um destaque por seção,
   sem cifrão gigante; preço alinhado no fim da descrição, não em coluna.
4. Entregue o antes/depois em `vendedor-AAAA-MM.md` com o porquê de cada mudança.

## combos

Monte 2 a 4 combos a partir dos itens que mais saem juntos (vendas) ou da lógica da casa
(prato + bebida + sobremesa). Para cada um: preço sugerido, desconto real vs. avulso, margem estimada
(se houver custo) e nome. Preço psicológico (R$ 39,90 vs. R$ 40) é sugestão: o dono decide.

## dia-fraco (rotina "Promoção do dia fraco")

1. Leia as vendas por dia da semana das últimas 4 a 8 semanas (exportação do caixa ou iFood).
   Calcule faturamento e pedidos por dia; aponte o mais fraco e quanto ele fica abaixo da média.
   Análise em código (planilha → números); mostre a conta.
2. Proponha **uma** ação para o próximo dia fraco: combo, happy hour, rodízio, noite temática,
   "aniversariante da semana", parceria local. Diga custo estimado, meta (ex.: +20 pedidos) e
   como medir (cupom, palavra-chave, "como nos conheceu?").
3. Com o ok: texto do post, story e WhatsApp (frente `redacao`) e brief de arte (skill `muse`).
4. Registre a ação em `dados/verba-retorno.csv` para o `financeiro` medir o retorno depois.

## pdf / pagina

Diagrame o cardápio com as cores e fontes de `marca.md`: PDF para impressão e mesa (QR code
com link rastreado, UTM `utm_source=mesa`) ou página simples (artefato/HTML) para link na bio e
Google. Publicar em domínio próprio exige a ferramenta de site do dono.

## Regras
- Alergênicos e "sem glúten/vegano" só com confirmação do dono.
- Preço anunciado é o preço cobrado; promoção com condição clara (CDC).
- Bebida alcoólica: `modelos/regras-checklist.md`.
