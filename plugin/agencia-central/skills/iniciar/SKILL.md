---
name: iniciar
description: "Instala e configura a Central de marketing — para o dono de uma casa (restaurante, bar, casa de shows) que não quer agência, ou para uma agência com vários clientes: cria a pasta com as 20 frentes, o HUB e as regras, faz o onboarding de 10 minutos pelo ramo (a Central já sabe o típico de 11 ramos — hamburgueria, pizzaria, restaurante, japonês, bar, cervejaria, casa de shows, cafeteria, padaria, doceria e delivery — e o dono só confirma) que vira o manual da marca, registra a linha de base para medir antes e depois, faz as entrevistas de configuração, confere as conexões, cadastra o primeiro cliente e propõe as rotinas. Usar na primeira vez, em '/agencia-central:iniciar', 'instala a central', 'configura a agência', ou 'refaz a entrevista N'."
argument-hint: "[pasta] | entrevista <1-4> | exemplo"
user-invocable: true
---

# Iniciar a Central da agência

Português do Brasil, simples. A pessoa do outro lado pode nunca ter usado o Claude Code: explique
cada passo em uma linha, sem jargão. Use o **diretório base desta skill** (aparece no topo quando
ela carrega) para achar `instalar.mjs` e `modelo/`.

## 0. Pré-requisitos (confira, não presuma)

| Item | Como conferir | Sem ele |
|---|---|---|
| App do Claude no computador (aba Code) | Esta sessão tem ferramentas de sessão (`mcp__ccd_session__*`) | Frentes paralelas e celular ficam de fora; o resto funciona |
| Node.js 18+ | `node --version` | Instalar: `winget install OpenJS.NodeJS.LTS` (com o sim) |
| Git | `git --version` | Instalar: `winget install Git.Git` (com o sim) |

## 1. Perfil e pasta

1. **Primeira pergunta, num cartão:** "Você é dono de um negócio e quer cuidar do marketing com o
   Claude, sem agência?" (`dono`, o padrão) ou "Você é uma agência com vários clientes?" (`agencia`).
2. Proponha a pasta: `~/Marketing-<casa>` (dono) ou `~/Agencia-<nome>` (agência). Confirme nome e
   pasta no mesmo cartão.
3. Rode: `node "<base>/instalar.mjs" "<pasta>" "<Nome>" --perfil=<dono|agencia>` (com `--exemplo`
   se a pessoa quiser ver o painel cheio com dados fictícios). O script **nunca sobrescreve**: se parar,
   mostre o motivo.
4. `git init` na pasta (histórico local, nada vai para a internet). Commit inicial só com o sim.
5. Rode `node painel/checar.js` dentro da pasta e mostre a última linha.

## 2a. Perfil dono: onboarding de 10 minutos pelo ramo (vira o manual da marca)

A Central já chega sabendo o típico de cada ramo (pesquisa do Sábio em `sabio/nichos/` e
`dados/nichos.json`: 11 ramos, com fonte). O dono **confirma** o que o ramo costuma ser em vez de
responder tudo do zero, e só responde o que é dele. Cartões curtos, uma linha de texto livre onde
opção não cabe. Crie `clientes/<casa>/` (skill `hub`, `cliente novo`) e preencha `marca.md`
com as palavras do dono.

1. **A casa em uma frase** (texto livre): "como você descreve a casa, e em que bairro e cidade?".
   Rode `node ferramentas/nicho.js detectar "<a frase>"` e confirme o ramo com sim/não (dois
   ramos, ex.: bar com shows: pergunte qual pesa mais; o outro entra em "Frentes"). Nenhum bate:
   mostre `nicho.js lista` e siga com o mais perto.
2. **O que já presumo** (um cartão): `node ferramentas/nicho.js <ramo>`. Mostre a lista "Já
   presumo" numerada e pergunte "está certo? (sim / corrigir os números ...)". No mesmo cartão, as
   até 4 perguntas que só o ramo precisa. Correção vira texto do dono no `marca.md`. Ticket médio
   e diferencial ("por que alguém atravessa a cidade pra vir aqui?") sempre com as palavras dele.
3. **Os canais e o tempo** (um cartão): quais usa hoje (Instagram, Google, WhatsApp, iFood,
   TripAdvisor, e-mail), quem cuida de cada um e quantas horas por semana o dono gasta com marketing.
4. **Tom e visual** (um cartão): 3 palavras da casa, palavras proibidas, cores e fontes (ou foto da
   fachada e do cardápio para o Claude ler), modelos do Canva se houver.

Peça também foto ou PDF do cardápio (vira `clientes/<casa>/cardapio/atual.*`) e preencha
`modelos/faq-whatsapp.md` com o que já souber.

**Linha de base (antes):** registre em `dados/agencia.json` → `linha_de_base` e em
`clientes/<casa>/kpis.csv`: nota e nº de avaliações no Google, seguidores, reservas por semana,
pedidos no delivery por mês e horas por semana do dono com marketing. Fonte: o que o dono
informar ou prints em `inbox/`. Sem número, escreva "não informado"; nunca estime.

**Ajustar os módulos ao negócio (sem sair do padrão).** Com o que o questionário contou, proponha
ligar, tirar ou ajustar os módulos pré-instalados, e só isso:

| O negócio diz | Ajuste proposto |
|---|---|
| Não tem delivery | Desliga `delivery` e tira a rotina dele |
| Tem shows, festas ou open bar | Liga `eventos`; aviso +18 vira padrão nas peças de evento |
| Não faz reserva | `crm-funil` fica só com aniversários e fidelidade |
| Dono sem tempo para gravar | `video` começa só com roteiro e cortes de material que já existe |
| Muitas avaliações por semana | Rotina "Avaliações novas" diária; senão, 3 vezes por semana |

Pode: ligar/desligar frentes, ligar/desligar rotinas, preencher modelos (`faq-whatsapp.md`,
`cardapio/`) e ajustar a ordem da trilha do Professor. **Não pode:** renomear ou criar frentes,
mudar pastas, `donos.txt`, `frentes.json` ou o protocolo da Central (mudança radical quebra
atualização e suporte). Cada ajuste é um item do mesmo cartão de voto; o que ficou de fora vira
linha em `docs/aprendizados.md` (`onde vale: produto`) para a pesquisa de segmentos.

Frentes ativas: proponha as `frentes_ligar` do ramo (o cartão do passo 2 já mostra, com o porquê
em `sabio/nichos/<ramo>.md`), ajustadas pela tabela acima. Leve a voto e, com o sim, rode
`node ferramentas/nicho.js <ramo> --aplicar [--sem a,b] [--mais c,d]`: grava o ramo e as frentes
em `dados/agencia.json`, a seção **Ramo** no `marca.md` (dia fraco, ofertas, pilares, números,
avisos e erros comuns do ramo) e as datas do ramo dos próximos 12 meses no `calendario.csv` como
ideia. A partir daí o planejamento, o cardápio e o Sábio partem do ramo, e o que a casa mostrar
com números passa por cima.

**Tom (um cartão):** mostre a seção **Tom** do `marca.md` com os padrões (padrão na Central,
formal/comercial nas redes, estagiário informal e leve nas respostas públicas) e pergunte, por
situação, "mantém?" (sim/não). Não: uma linha de texto livre e grave com as palavras do operador.

**Alertas no celular (sim/não):** mostre `dados/alertas.json` em 3 linhas e pergunte se liga.
Lembre que precisam do app do Claude no celular.

**Primeira demanda:** registre em `dados/demandas.csv` o que o questionário revelou de mais
urgente (ex.: avaliações sem resposta) e mostre o termômetro (`node ferramentas/temperatura.js`).

Termine com a aula `aprovacoes` da skill `professor` (obrigatória): o que o Claude faz, o que
prepara para aprovar e o que é sempre do dono (`docs/o-que-nao-faz.md`). Inclui a **ciência da
trava de dinheiro de cada frente ativa** que mexe com dinheiro (grava `ciencia_travas`), o
exemplo de engenharia social e o termo de ciência dos avisos de regras: o Claude orienta, a
decisão e a responsabilidade são do dono.

## 2b. Perfil agência: as 4 entrevistas (cartões de voto, até 4 perguntas por cartão)

Registre cada resposta, com as palavras da pessoa, em `docs/entrevistas.md`, um resumo na seção
**Configuração da agência** do `CLAUDE.md` e uma linha por cartão em `.claude/central/votos.md`.

1. **A agência:** tamanho da equipe (só eu · 2–5 · 6–15 · mais); quantos clientes ativos; o que
   vende (social media · tráfego · completo · outro); nível em marketing digital (iniciante ·
   médio · avançado) → define o quanto explicar.
2. **As frentes:** quais das 14 a agência opera hoje (multiseleção por núcleo); quais ficam com o
   Claude e quais com uma pessoa (nome e função); qual frente mais dói hoje → vira a primeira a
   ligar. Grave as ativas em `dados/agencia.json` (`frentes_ativas`, `humanos`).
3. **As ferramentas:** onde ficam as peças (Drive · Dropbox · PC); onde o cliente aprova
   (Asana · WhatsApp · Drive · reunião); CRM (HubSpot · HighLevel · planilha · nenhum); usa o
   **Muse** para estáticos? (sim · ainda não). Ferramenta marcada "não usa" vira `nao-usa` em
   `dados/conexoes.json`.
4. **Autonomia:** como entregar (só no chat · arquivo na pasta · os dois); o que o Claude pode
   fazer sem perguntar (pesquisar e rascunhar · também organizar pastas e calendário); o que
   **nunca** sai sem o sim (publicar, responder cliente, verba e cobrança já vêm travados e não
   entram no voto); celular (sim · não).

Em cada cliente novo (skill `hub`), comece pelo ramo como no perfil dono (passos 1, 2 e o
`--aplicar` com `--casa <id>`): a agência ganha o ponto de partida do nicho sem pesquisar de novo.

Depois da entrevista 4: tom das três situações (mesmo cartão do perfil dono, por cliente no `marca.md`), alertas no celular e a aula `aprovacoes` com a ciência das travas de dinheiro por frente.

"Refaz a entrevista N": repita só aquele cartão e substitua o resumo dela no `CLAUDE.md`.

## 3. Conexões

Rode a skill `agencia-central:conexoes` (conferir). Mostre as essenciais que faltam e como ligar.
O Claude não faz login nem abre OAuth: a pessoa liga pelo `/mcp` ou em Configurações › Conectores.

## 4. Primeiro cliente

Perfil agência: ofereça cadastrar agora (skill `hub`, `cliente novo`). Perfil dono: a casa já foi
criada no passo 2a. Se a pessoa quiser só testar, use o exemplo.

## 5. Rotinas

Mostre `dados/rotinas.json` e leve a voto quais ligar (multiseleção). Perfil dono: recomende
"Termômetro", "Avaliações novas", "Pauta da semana" e "Promoção do dia fraco"; avise que as que usam o
navegador só rodam com o computador ligado e o app aberto. Para as votadas, crie a
tarefa agendada (ferramentas `scheduled-tasks`, com `ToolSearch`), com o prompt da rotina e a
pasta da agência, e marque `criada: true`. Nada é agendado sem voto.

## 6. Abrir a Central

1. Ligue o HUB: `node painel/server.js` em segundo plano e abra http://127.0.0.1:4320 no navegador
   do app.
2. Explique em 3 linhas: a Central é **uma conversa aberta nesta pasta**; tudo se pede lá; o
   painel só mostra. Se esta sessão não estiver na pasta nova, peça para abrir uma conversa nova
   nela (no app: nova sessão › escolher pasta) e dizer `status`.
3. Ofereça a aula curta: skill `agencia-central:professor` → `central` (agência) ou a
   `trilha-dono`, bloco 1 (dono).
4. Diga quando volta a medir: em 30 dias, o `relatorios` compara com a linha de base. Proponha a
   rotina **Termômetro** (alerta de crítica no celular) junto com as do passo 5.
5. Teste rápido das ferramentas (opcional): `node ferramentas/demo-tecnica.js` numa pasta de demo
   (skill `agencia-central:demo`), nunca na pasta real.

## Regras da instalação

- Nada é apagado nem sobrescrito. Instalar de novo numa pasta existente: pare e pergunte.
- Nada de conta, cadastro, pagamento, login ou termo aceito pelo Claude.
- Versão do módulo e data ficam em `docs/versoes.md`.
