---
name: evento
description: "Evento da semana em um pedido só (casa de shows, noite temática, jogo, data comemorativa): monta a divulgação completa — posts, stories, roteiro de vídeo, página do evento, texto do ingresso e mensagem de WhatsApp — e o calendário de disparo até o dia. Usar em 'evento da semana', 'divulga o show', 'noite temática', 'tem jogo sábado', 'página do evento'."
argument-hint: "<evento> <data>"
---

# Evento da semana

Frente `eventos`. Venda de ingresso fica na plataforma do dono (Sympla e similares); o Claude
escreve, o dono publica e cuida do pagamento.

## 1. Ficha do evento (uma pergunta só, se faltar)
Nome, data e hora, atração, preço/entrada, como reservar ou comprar, capacidade, o que tem de
especial (cardápio do dia, promoção), público. Salve em
`clientes/<id>/eventos/AAAA-MM-DD-<evento>/ficha.md`.

## 2. Pacote de divulgação (tudo na mesma pasta)
| Peça | Quem faz |
|---|---|
| Calendário de disparo (anúncio D-7, lembrete D-3, "é amanhã" D-1, "hoje" e "acontecendo agora") | Claude |
| 2 posts de feed + 4 stories (texto e brief de arte) | `redacao` + skill `muse`/Canva |
| Roteiro de Reels de 15 s (gancho, falas, takes para gravar no celular) | skill `video` |
| Página do evento (link na bio e Google) | Claude (artefato/HTML) |
| Texto da página de ingresso | Claude |
| Mensagem de WhatsApp para a lista (só para quem aceitou receber) | `redacao` |
| Post e atualização do Google (evento/horário) | skill `avaliacoes` → `google` |
| Convite para parceiros/influenciadores locais, se fizer sentido | frente `parcerias` |

Links com UTM por canal (`utm_campaign=<evento>`) para saber de onde veio o público.

## 3. Aprovação e calendário
Junte tudo num pacote de aprovação, ponha as datas no `calendario.csv` (trava do planejamento) e
leve a voto. Publicação só com o ok, peça por peça ou "aprova o pacote".

## 4. Depois do evento
Público, faturamento da noite e origem (UTM, "como nos conheceu?") vão para
`dados/verba-retorno.csv` e para o relatório da semana.

Bebida alcoólica e sorteio: `modelos/regras-checklist.md`.
