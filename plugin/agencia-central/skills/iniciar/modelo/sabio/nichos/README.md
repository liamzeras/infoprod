# Nichos: o que o plugin já sabe de cada ramo

Pesquisado em 2026-12-15 pelo Sábio

**Para que serve:** o onboarding chega "educado". O plugin já sabe o típico do ramo, presume isso e só **confirma com sim/não**. Pergunta no máximo 4 coisas específicas do ramo. Cada arquivo tem 11 seções:
1. Decisão do cliente
2. Dias fortes e fracos
3. Datas
4. Conteúdo e pilares
5. Delivery
6. Números com fonte
7. Regras e riscos
8. KPIs
9. Onboarding
10. Frentes
11. Erros comuns

O onboarding lê a versão resumida em `dados/nichos.json`.

## Os 11 ramos
| id | Ramo | O que mais diferencia |
|---|---|---|
| `hamburgueria` | Hamburgueria | Item número 1 do iFood. Mais de 80% no jantar, mas almoço (+21%) e tarde (+46%) crescem. O combo da moda é "2 lanches com desconto" |
| `pizzaria` | Pizzaria | 62% dos pedidos de sexta a domingo, 95% no jantar. Cerca de 80% são meio a meio. Mais de 40 mil pizzarias e crescendo 10% ao ano |
| `restaurante` | Restaurante (à la carte, executivo, quilo) | Dois negócios: almoço de dia útil (Google e hábito) contra ocasião (Instagram, reserva, datas). Preço médio de R$ 37 a R$ 96 conforme o formato |
| `japones` | Japonês e sushi | Vende confiança no frescor. 122 mil pedidos por dia no iFood. O transporte no pico é o ponto fraco |
| `bar` | Bar e boteco | Vende programa (jogo, música, happy hour). Até +150% em dia de jogo. Público 18+ e destilados com procedência depois do metanol |
| `cervejaria` | Choperia e cervejaria artesanal | 1.954 cervejarias registradas, mas independentes têm cerca de 1,5% do mercado. "Artesanal" não tem definição legal. Vence com lançamento e evento |
| `casa-de-shows` | Casa de shows e balada | Venda antecipada por lote. Meia-entrada em 40% dos ingressos, Lei Kiss, ECAD e 18+ |
| `cafeteria` | Cafeteria | O café atrai e a comida paga. Doces são 51,9% dos acompanhamentos, e a preocupação é o ticket baixo. Fidelidade da manhã |
| `padaria` | Padaria e confeitaria | Cresce pelo ticket (R$ 36,61, +5,46%), não pelo fluxo (+1,27%). Dona do café da manhã no app (54%). Rótulo da Anvisa para embalados |
| `doceria` | Açaí, sorveteria e doceria | Clima e trend mandam (verão +70%, morango do amor +2.300%). Açaí é o 3º item do iFood. Pistache e castanhas são alergênicos |
| `delivery` | Delivery puro (dark kitchen e marmitaria) | O app é a loja. Comissão de 12% a 23% mais taxas. iFood com 92% das transações. Marmita = almoço de dia útil (38%) |

## Semáforo de reuso
- **Verde:** número com fonte de 2025 ou 2026 (Abrasel, Ideal/ABIP, iFood, Apubra, ABIC, MAPA, Abrape, ABBT, Sebrae) e lei federal citada pelo texto no Planalto. Pode usar com a fonte.
- **Amarelo:** tudo marcado `[memória, a confirmar]`, números de pesquisa encomendada ou com amostra não probabilística (pesquisa de Instagram da Brazil Panels, Abrasel e 99Food), e dados de 2024 (ABBT, Sebrae cafeterias). Use como presunção e confirme com o dono ou com fonte nova.
- **Vermelho:** regra de plataforma ou regra que muda. Confira antes de usar:
  - Comissão, mensalidade e taxa do iFood: as fontes divergem entre R$ 100 e R$ 150 e entre 3,2% e 3,5%.
  - Política de anúncios de álcool da Meta e do Google.
  - Tabela do ECAD (regulamento revisado em ago/2026).
  - Rotulagem da Anvisa (revisão aberta em 2025).
  - Regras municipais de som, alvará e calçada.
  - Regras de transmissão de jogos.

## Lacunas conhecidas (não achei fonte confiável)
- Movimento por dia da semana para restaurante, bar, cafeteria e casa de shows. Só há fonte para hambúrguer e pizza no iFood.
- Ticket médio por ramo, exceto padaria (Ideal) e almoço (ABBT 2024).
- CMV por ramo. Só existe a faixa geral de 25% a 40%, atribuída à Abrasel por fonte secundária.
- Página oficial do iFood com os planos atuais. Os valores vêm de blogs de parceiros.
- Redação vigente do Anexo P do CONAR sobre a frase "Beba com moderação".

## Como atualizar
- Refazer a pesquisa uma vez por ano, em dezembro, quando saem as retrospectivas do iFood e do setor.
- Refazer sempre que o dono contestar um número.
- Ao trocar um número, atualizar o `.md` do ramo **e** o `dados/nichos.json`.
