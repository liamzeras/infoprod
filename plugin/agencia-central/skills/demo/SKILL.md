---
name: demo
description: "Demo técnica rápida de todas as funcionalidades, sem conexões (sem login, sem chave, sem internet): roda o teste automático do espaço (saúde, frentes, HUB, motor de vídeo, avisos de regras, rotinas) e faz um tour de 5 minutos pelos comandos da Central com a casa de exemplo. Usar em 'demo', 'demonstração', 'mostra o que isso faz', 'testa tudo', antes de vender ou no primeiro teste."
argument-hint: "[rapida | tour | <comando>]"
---

# Demo técnica

Mostra o produto funcionando sem depender de nenhuma conexão. Tudo acontece na pasta da demo,
com a casa fictícia **Brasa Burger**; nada é publicado, enviado ou agendado.

## 0. Onde rodar

- Se a pasta atual tem `dados/agencia.json` com a Brasa Burger (instalada com `--exemplo`): use ela.
- Se não: crie uma pasta de demo (nunca a pasta real do cliente):
  `node "${CLAUDE_PLUGIN_ROOT}/skills/iniciar/instalar.mjs" "<Documentos>/Demo-Marketing" "Brasa Burger" --perfil=dono --exemplo`
  e siga nela. Se já existir, use a existente.

## 1. Parte automática (1 minuto)

Rode `node ferramentas/demo-tecnica.js` na raiz da pasta da demo. Ele gera
`demo-tecnica/index.html` e diz `OK / FALHA / PULADO` por parte:

| Parte | O que prova |
|---|---|
| Espaço | perfil, frentes ativas, casa |
| Saúde | `painel/checar.js`: JSONs, frentes, donos, conexões, placeholders |
| Frentes e donos | cada pasta tem uma frente dona (frentes paralelas não se atropelam) |
| HUB | o painel lê tudo; cópia estática em `demo-tecnica/hub.html` |
| Vídeo (SMHUB) | transcrição de exemplo → melhores trechos → legenda → corte 9:16 com marca |
| Termômetro | demandas de 0 a 100, alerta crítico, antecedência do próximo mês |
| Avisos de regras | detecção de sorteio, bebida, evento +18, preço, avaliação com brinde, parceria |
| Rotinas | as propostas (nada agendado sem voto) |
| Na conversa | o exemplo pronto de cada comando |

Mostre o relatório: abra `demo-tecnica/index.html` no navegador do app (ou diga o caminho). Sem
ffmpeg a parte de vídeo fica `PULADO`, com o motivo; o resto segue.

## 2. Tour (5 minutos, `tour`)

Um comando por vez, resposta curta, usando os arquivos da Brasa como se fosse a semana real.
Antes de cada um, diga em uma linha o que estaria conectado na vida real e que aqui é exemplo.

1. `status`: skill `hub`, em até 6 linhas, ordenado pelo termômetro (a crise do comentário
   aparece primeiro, como alerta). Mostre `node ferramentas/temperatura.js` e explique uma nota.
2. `responder avaliação`: leia `clientes/brasa-burger/avaliacoes/2026-12-15.md` e mostre a nº 3
   (negativa justa) com o porquê da resposta. Faça o voto de aprovação com `AskUserQuestion`.
3. `promoção do dia fraco`: a partir de `cardapio/vendedor-2026-12.md`, proponha a promoção e rode
   `node ferramentas/avisos.js --texto "<texto da peça>"`; mostre o aviso e as três opções.
4. `evento da semana`: mostre o pacote de `eventos/2026-12-18-rock/ficha.md` e os avisos dele.
5. `muse <post do evento>`: escreva 1 brief e 1 prompt (skill `muse`), sem gerar imagem.
6. `vídeo`: mostre os quadros de `demo-tecnica/video/` e explique o caminho real
   (gravação do dono → `transcrever.js` → revisar legenda → `cortar.js --marca`).
7. `relatório da semana`: resuma `relatorios/2026-11.md` em deu certo / não deu / fazer.
8. `painel`: `node painel/server.js` → http://127.0.0.1:4320.

Feche com: o que precisaria ser conectado para virar operação real (`conexoes`) e o que nunca é
automático (publicar, pagar, senha; `docs/o-que-nao-faz.md`).

## 3. Um comando só (`<comando>`)

Faça só o passo do tour correspondente.

## Regras da demo

- Nada sai da pasta: não publica, não envia, não agenda, não abre site logado.
- Votos da demo podem ser registrados em `.claude/central/votos.md` da pasta da demo, nunca de
  uma pasta real.
- Se algo falhar no `demo-tecnica.js`, mostre a linha da falha e o comando para repetir; não esconda.
