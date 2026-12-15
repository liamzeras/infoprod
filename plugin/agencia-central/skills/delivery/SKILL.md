---
name: delivery
description: "Delivery inteligente (iFood e outros apps): lê o relatório exportado ou os prints do painel e devolve três ações práticas, revisa cardápio, fotos e combos do app, planeja promoções e responde avaliações do delivery. Usar em 'relatório do iFood', 'delivery', 'vendas do iFood caíram', 'promoção no iFood', 'cardápio do app'."
argument-hint: "analisar | cardapio | promocao"
---

# Delivery

Frente `delivery`. Sem conector: o dono exporta o relatório (PDF/planilha) para `inbox/` ou o
Claude lê o painel do parceiro pelo navegador, com o login do dono. Mudança no painel (preço,
promoção, pausa de item) só com o ok.

## analisar (o padrão)

1. Leia o relatório: pedidos, faturamento, ticket médio, taxa de conversão (visitas → pedidos),
   cancelamentos e motivos, tempo de entrega, avaliação, itens mais e menos vendidos, por dia e
   horário. Faça as contas em código e cite o período.
2. Compare com o período anterior (e com a linha de base do onboarding).
3. Entregue **3 ações**, cada uma com: o problema em número, a ação, quem faz (Claude prepara /
   dono aprova no painel / equipe da cozinha), e como medir na próxima semana. Exemplos de
   alavanca: foto do item campeão, ordem do cardápio, combo para subir ticket, horário com mais
   cancelamento, item que sempre atrasa.
4. Salve em `clientes/<id>/delivery/AAAA-MM-DD.md`.

## cardapio

Mesmo método da skill `cardapio` (vendedor), adaptado ao app: nomes curtos, foto quadrada,
descrição com o que vem e quantas pessoas serve, adicionais que sobem o ticket.

## promocao

Proponha promoção dentro das regras do app (cupom, frete, desconto em item), com custo da casa
(a parte do desconto que o restaurante paga) e meta. Taxas e regras de promoção do app mudam:
leia no painel antes de propor `[memória, a confirmar]`. Registre em `dados/verba-retorno.csv`.

## Regras
- Ativar promoção, mudar preço ou pausar item: o dono confirma no painel.
- Avaliações do app seguem a skill `avaliacoes`.
