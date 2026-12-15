---
name: hub
description: "Entrada da Central (casa ou agência): status em 6 linhas ordenado pelo termômetro de demandas (0 a 100), abrir o painel HUB, cadastrar cliente novo, classificar a inbox, listar e propor rotinas e registrar aprendizados. Usar em 'status', 'o que tá rolando', 'painel', 'cliente novo <nome>', 'inbox', 'rotinas', 'aprendi'."
argument-hint: "status | termometro | demanda <texto> | painel | cliente novo <nome> | inbox | rotinas | aprendi <texto>"
---

# HUB da Central

Leia só o necessário (datas, últimas linhas, tabelas). Respostas curtas.

## status

Rode antes `node ferramentas/temperatura.js --json`. Até 6 linhas, só números e nomes:
0. **Crítica (>= 90)?** Vira a primeira linha, com a ação; se o alerta ainda não foi mandado,
   mande (seção `alertas`).
1. **Quentes (70–89)** e **votos esperando** (quadro, "Aguardando voto"), na ordem da temperatura.
   Perfil dono: em seguida, **avaliações novas sem resposta** e **reservas de hoje/aniversários**
   (`clientes/<casa>/avaliacoes/` mais recente e `reservas.csv`).
2. **Frentes rodando** e fila (quadro + `list_sessions` linked).
3. **Vence hoje/amanhã:** linhas de `clientes/*/calendario.csv` com data ≤ amanhã e status ≠ publicado.
4. **Inbox:** arquivos esperando em `inbox/`.
5. **Conexões essenciais faltando** (`dados/conexoes.json`).
6. **Financeiro:** faturas vencidas em `dados/financeiro.csv` (agência) ou gasto × retorno do mês
   em `dados/verba-retorno.csv` (dono).
Inclua, se houver calendário do próximo mês, a antecedência ("janeiro: 2 de 5 peças aprovadas").
Termine com **uma** pergunta de sim/não sobre a demanda mais quente ("respondo a avaliação de
sábado agora?"). Pasta vazia: "vazio" e siga.

## termometro

Rode `node ferramentas/temperatura.js` e mostre as 8 primeiras com o porquê de cada nota em uma
linha (as parcelas vêm no `--json`: prazo, tipo, escopo, contexto, origem, tempo parada).
Pergunte se alguma está com a nota errada; se o operador corrigir, ajuste a linha em
`dados/demandas.csv` (tipo, escopo, contexto, origem ou prazo) e registre em `docs/aprendizados.md`.

## demanda <texto>

Toda demanda nova vira uma linha em `dados/demandas.csv`:
`id,frente,cliente,demanda,tipo,escopo,contexto,origem,prazo,criada,ultima_acao,dono,estado`.

| Campo | Valores |
|---|---|
| tipo | crise · dinheiro · legal · reputacao · atendimento · conteudo · planejamento · interno |
| escopo | pontual · campanha · casa (a casa toda / o cliente todo) · varias (várias frentes ou clientes) |
| contexto | zero ou mais, separados por `;`: evento-proximo · fim-de-semana · data-comemorativa · verba-ativa · tema-sensivel · bloqueia-outra · cliente-esperando |
| origem | cliente-publico · cliente-privado · plataforma · operador · rotina · claude |
| prazo | AAAA-MM-DD; conteúdo e planejamento = data de **aprovação**, 30 dias antes de publicar |
| estado | aberta · andando · feito · cancelado |

Na dúvida sobre um campo, pergunte com sim/não ("isso é dinheiro? tem verba rodando?"). Mostre a
temperatura que saiu em uma linha.

## alertas

Regras em `dados/alertas.json`. Mande alerta só para o que está lá (crítico), respeitando o
horário de silêncio (crise passa por cima). Canal: a ferramenta de notificação do app
(`PushNotification`, via `ToolSearch`), se existir nesta sessão; senão, a primeira linha do próximo
`status`. Texto do alerta: até 2 linhas, o que aconteceu e a ação ("Comentário de intoxicação no
post do rock. Roteiro de calma pronto na Central; não respondi nada.").

## painel

Se http://127.0.0.1:4320 não responder, rode `node painel/server.js` em segundo plano. Abra no
navegador do app. O painel só lê: mudança se pede aqui.

## cliente novo <nome>

1. `id` = nome curto sem acento e espaços (`padaria-trigo`). Copie `clientes/_modelo/` para
   `clientes/<id>/` e troque `{{CLIENTE}}` pelo nome.
2. Entrevista do cliente em 2 cartões de voto: (a) negócio, objetivo de 3 meses, serviços
   contratados (multiseleção das frentes); (b) voz, visual, canais e quem aprova. O que não couber
   em opção, pergunte em uma linha. Preencha `marca.md` com as palavras da pessoa.
3. Ofereça: Sábio em concorrentes (frente 1) e, se o Asana estiver ligado, o quadro do cliente
   (skill `conexoes`, `asana <cliente>`).

## inbox

Para cada arquivo em `inbox/`: diga o que parece ser e para qual cliente e frente vai (áudio →
`audios`; CSV do Gerenciador de Anúncios → `relatorios`/`trafego`; print de direct →
`atendimento-social`). Mova só depois do ok (uma confirmação para o lote).

## rotinas

Mostre `dados/rotinas.json` (ligadas e propostas). Ligar ou desligar é voto; crie/remova a tarefa
agendada e atualize `criada`.

## aprendi <texto>

Uma linha em `docs/aprendizados.md`: data, onde vale (agência, cliente X, frente Y) e o
aprendizado com as palavras da pessoa. Confirme em uma linha.
