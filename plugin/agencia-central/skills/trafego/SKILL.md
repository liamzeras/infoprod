---
name: trafego
description: "Gestão de tráfego da casa (Meta Ads e Google Ads) com o Piloto: lê o desempenho diário das campanhas e sugere o orçamento de amanhã pelo custo por resultado de verdade (reserva, pedido, ingresso), com tetos diário e mensal, passo máximo de 20% por dia, pausa de quem gasta sem resultado, rotação dos saturados e testes de guerrilha. Só sugere: o dono aprova e aplica. Usar em 'tráfego', 'piloto', 'como estão os anúncios', 'quanto gastei', 'sobe a verba', 'pausa a campanha', 'custo por reserva', 'teto de gasto', 'anúncio saturado', 'verba × retorno', 'o anúncio deu retorno?', 'quanto voltou'."
argument-hint: "piloto | regras | importar | aplicar"
---

# Tráfego e Piloto

Frente `trafego`. Ferramenta: `node ferramentas/piloto.js` (lê `clientes/<casa>/trafego/campanhas.csv`
e `piloto.json`; grava sugestões em `trafego/mudancas.csv`). É o Piloto do ADM da Lista Limpa
(mesmo algoritmo, em operação desde nov/2026), trocando "contrato fechado" pelo resultado da casa.
**Risco alto: dinheiro do cliente.** Antes da primeira ação de verba, o operador dá ciência da trava
do tráfego (`dados/agencia.json` → `ciencia_travas.trafego`).

## regras (uma vez, com o dono)

Preencha `trafego/piloto.json` numa conversa curta:
- **resultado**: o que conta como sucesso (reserva, pedido, ingresso). Conversa iniciada é só sinal.
- **meta_custo_resultado** (R$), **teto_diario** e **teto_mensal** (R$). Sem os dois tetos, o Piloto
  não sugere aumento.
- **passo_maximo** (padrão 20% por dia), **minimo_diario** por item (padrão R$ 10).
- **fila**: itens pausados que entram no lugar de um saturado; **guerrilha**: testes de R$ 4/dia que
  saem no primeiro dia sem conversa; **escala**: quantos resultados/mês por quantos meses liberam
  propor verba maior.

## importar

O resultado precisa estar ligado ao anúncio: cupom, "como nos conheceu?", link rastreado ou código
na mensagem. Todo dia (ou na rotina), atualize `campanhas.csv` com uma linha por item e por dia:
`data,id,nome,campanha,status,orcamento_dia,gasto,conversas,resultados,frequencia`. Fonte:
exportação do Gerenciador colocada em `inbox/`, conector da Meta (`agency-mcp:meta-ads-manager`,
quando ligado) ou o relatório lido no navegador. Resultado sem fonte fica 0, nunca estimado.

## piloto

1. `node ferramentas/piloto.js` → tabela por item e as sugestões, cada uma com o motivo.
2. Mostre à Central em até 6 linhas: gasto no mês contra o teto, custo médio contra a meta e as
   sugestões (pausar, ativar, mudar orçamento). Diga o que muda em reais ("R$ 55 → R$ 44 por dia").
3. Para votar: `--gravar` (sugestões em `mudancas.csv`, estado `proposta`, e demanda `dinheiro`
   no termômetro). Voto com `AskUserQuestion`, checagem do agente `revisor` antes de aplicar.

## aplicar

Só depois do sim e do revisor. O dono aplica no Gerenciador, ou o Claude pelo navegador com o dono
logado (nunca digitar senha). Mudou? `estado` = aplicada em `mudancas.csv`, com a data. Nunca
cadastrar cartão, pagar boleto nem mudar forma de pagamento.

## retorno (verba × retorno, uma vez por mês e quando o dono perguntar)

O painel do Gerenciador conta "resultado" (conversa, clique no WhatsApp). O que paga a conta é a
reserva que aconteceu. `node ferramentas/retorno.js [--mes AAAA-MM]` liga cada reserva do
`reservas.csv` à campanha que a trouxe (manual > clique > período de 21 dias > principal do
`piloto.json`, a regra do ADM da Lista Limpa) e mostra, por campanha: gasto, reservas no livro
contra resultados do Gerenciador, custo por reserva de verdade, pessoas e retorno estimado (pessoas
× ticket médio do `marca.md`, ou a coluna `valor`). Junta as ações de `dados/verba-retorno.csv`.

1. Mostre em até 6 linhas: custo de verdade contra a meta e contra o painel, a campanha que mais
   devolve e a que só gasta. Número ruim não é suavizado.
2. Os **sinais** viram proposta: link de WhatsApp ou cupom por campanha (para o "clique" funcionar),
   confirmação na véspera se muita reserva não aparece, anotar a coluna `criada`.
3. `--gravar` salva `clientes/<casa>/relatorios/retorno-AAAA-MM.md` para o relatório do mês.
4. Para a atribuição ficar boa, a equipe anota na reserva a `origem` ("anúncio c1", "instagram",
   "google", "indicação"), a `criada` (dia em que o cliente reservou) e, depois, `compareceu`.
   `campanha` preenchida à mão nunca é sobrescrita; "organico" tira a reserva dos anúncios.

## Regras
- O Piloto nunca passa dos tetos: se o mês aperta, ele reduz sozinho e avisa.
- Criativo de bebida e evento +18 passa pelos avisos de regras antes de subir.
- Número de mercado (CPM, custo por clique "normal") só com fonte e data.
