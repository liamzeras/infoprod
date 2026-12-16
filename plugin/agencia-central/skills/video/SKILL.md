---
name: video
description: "Frentes de Videomaker e Ouvir áudios, com o motor do SMHUB: transcreve áudios e vídeos (WhatsApp, reunião, briefing falado, gravação bruta), resume em briefing com tarefas, escreve roteiro de Reels/TikTok/Shorts, acha os melhores trechos de uma gravação longa, corta em 9:16, queima legenda em português bem-feita e encaixa a narração do dono (ele grava as falas no celular, a ferramenta acha cada uma e põe no ponto certo). Usar em 'transcreve', 'ouve esse áudio', 'corta esse vídeo', 'faz os reels', 'legenda', 'roteiro de reels', 'narra esse vídeo', 'gravei as falas'."
argument-hint: "transcrever <arquivo> | roteiro <cliente> <tema> | cortes <arquivo> | legendar <video> | narrar <roteiro> | teste"
---

# Vídeo e áudio (motor SMHUB)

Vem do SMHUB, a ferramenta de vídeo curto do Liam, adaptada para clientes de agência. O que fez o
SMHUB funcionar continua: **a legenda tem que soar como gente falando**, e a equipe revisa até o
Claude acertar sozinho; cada correção vira exemplo para a próxima.

## Direção de arte: o Muse manda no visual

Antes de roteiro ou corte, leia `direcao-video.md` da peça (skill `muse`, seção 4b) em
`clientes/<id>/criacao/AAAA-MM/<peca>/`. Use dela o gancho (`--gancho`), o layout (`--layout`),
a duração, a curadoria dos trechos (filtre a saída do `momentos.js` pelo que ela prioriza) e a
capa. Sem direção: peça à skill `muse` antes de cortar, ou siga só com `--marca` e avise. O vídeo
mostra o produto real da casa; IA não substitui prato.

## Ferramentas (no espaço, em `ferramentas/video/`, portadas do SMHUB)

Só Node + ffmpeg, sem npm. Rode da raiz do espaço.

| Comando | Faz |
|---|---|
| `node ferramentas/video/transcrever.js <arquivo> --saida <base>` | Deepgram nova-3 em pt-BR, pedaços de 1 h para arquivo longo. Gera `<base>.json` (falas e palavras com tempo), `.txt` (uma fala por linha) e `.srt` (rascunho de legenda) |
| `node ferramentas/video/transcrever.js --de-resposta <json>` | Reprocessa uma resposta salva, sem internet (é o que a demo técnica usa) |
| `node ferramentas/video/momentos.js <base>.json --top 10` | Melhores trechos de uma gravação longa: `início fim pontos \| texto` |
| `node ferramentas/video/cortar.js --entrada <v> --inicio <hh:mm:ss> --fim <hh:mm:ss> --saida <mp4>` | Corte 9:16 (1080×1920, H.264, áudio em -14 LUFS) + `.json` com os parâmetros |
| `node ferramentas/video/narrar.js separar <roteiro.md> <gravação>` | Acha cada fala do roteiro na gravação do dono (Deepgram), corta e trata o som em `narracao/<id>/` |
| `node ferramentas/video/narrar.js montar <roteiro.md> --video <mp4>` | Encaixa as falas: congela o quadro, fala por cima com o som abaixado, abertura e fim; legenda da narração na cor de destaque da marca |
| `node ferramentas/video/narrar.js rascunho <roteiro.md>` | Voz do Windows só para o dono ouvir o tempo antes de gravar (nunca publicar) |

Opções do `cortar.js`: `--legenda <srt>` (tempos do vídeo original), `--gancho "texto"` (topo, 0 a
2,5 s), `--credito "@perfil"`, `--marca clientes/<id>/marca.md` (fonte e cores da legenda vêm da
seção Visual), `--layout auto|blur|center|stack` (auto: vídeo de celular → `center`; horizontal →
`blur`), `--destaque x,y,w,h` (com `stack`: rosto ou produto em cima), `--cobrir y,h` (esconde
legenda que já veio queimada).

`teste`: `node ferramentas/demo-tecnica.js` roda o fluxo inteiro com vídeo sintético e a resposta
de exemplo, sem chave nem internet.

## Requisitos (a skill `conexoes` confere)

- **ffmpeg** no PC (`winget install ffmpeg`). Sem ele: só roteiro e transcrição.
- **Deepgram** para transcrever: chave em `.env` como `DEEPGRAM_API_KEY`, colocada pela equipe.
  Sem chave: peça a transcrição pronta (ex.: legenda automática do app) ou só o roteiro.
- IA pesada (transcrição longa, geração de vídeo) roda em API, não no PC.
- **Sem chave:** o Claude não ouve áudio direto. O dono usa a transcrição do próprio WhatsApp ou
  do celular e cola o texto aqui; o resto do fluxo é igual.

## Modo dono (casa sem videomaker)
O Claude roteiriza com gancho, falas e lista de takes; o dono grava no celular (vertical, luz de
janela, áudio perto da boca) e edita num app simples (CapCut, InShot ou o editor do Instagram).
O Claude escreve as legendas e o texto na tela. Videomaker profissional só em campanha grande.

## transcrever (frente Ouvir áudios)

1. Arquivo em `inbox/audios/` (áudio do WhatsApp exportado, gravação de reunião, mp4).
2. Transcreva: `node ferramentas/video/transcrever.js inbox/audios/<arquivo> --saida clientes/<id>/briefings/AAAA-MM-DD-<assunto>`
   (`--termos "Brasa;smash"` ajuda com nomes da marca). Sem chave: texto colado pelo dono. Áudio de cliente é dado pessoal: transcrição e
   áudio ficam em `inbox/` e `clientes/`, nunca saem da pasta.
3. Escreva `clientes/<id>/briefings/AAAA-MM-DD-<assunto>.md`:

```text
QUEM FALOU / QUANDO: <cliente, data do áudio>
RESUMO: <3 linhas>
PEDIDOS: <um por linha, com a frente dona: [criacao] arte do dia das mães; [trafego] pausar campanha X>
DECISÕES DO CLIENTE: <o que ele aprovou ou recusou, com as palavras dele>
DÚVIDAS: <o que não ficou claro>
```

4. Devolva à Central os pedidos agrupados por frente. Pedido que mexe em verba ou publicação vira
   voto, mesmo que o cliente tenha pedido no áudio.

## roteiro

Formato de cada vídeo: **gancho nos 2 primeiros segundos** (texto na tela + fala), desenvolvimento
em blocos de 3 a 5 s, prova, CTA. Duração por objetivo: alcance 7–15 s; explicar 20–45 s;
venda com prova até 60 s. Use a voz de `marca.md` e as tendências recentes de `sabio/tendencias/`.
Salve em `clientes/<id>/video/AAAA-MM/<tema>/roteiro.md` com: falas, texto na tela, takes a
gravar, áudio sugerido (semáforo amarelo: confirmar licença comercial).

## cortes (gravação longa → vários curtos)

1. Transcreva e rode `momentos.js` no `.json`; depois leia os candidatos. Ache: frase forte que se sustenta sozinha, reação, dica completa,
   antes/depois. Traga o **dobro** da meta, porque parte vai ser recusada.
2. Liste para a equipe escolher (início, fim, gancho proposto, por quê). Registre aceito/recusado
   e o motivo em `clientes/<id>/video/escolhas.jsonl`: isso ordena os próximos candidatos.
3. Corte os escolhidos com `cortar.js` (layout `auto`; `--marca` da casa; gancho aprovado), em
   `clientes/<id>/video/AAAA-MM/cortes/<n>.mp4`. Confira um quadro do meio antes de entregar
   (`ffmpeg -ss <s> -i <mp4> -frames:v 1 quadro.png`): legenda na área segura, sem corte de rosto.

## legendar

1. Leia `clientes/<id>/video/glossario.md` (nomes, termos da marca) e as últimas 60 linhas de
   `clientes/<id>/video/correcoes-legenda.jsonl`, se existirem: o jeito certo segundo a equipe.
2. Parta do `.srt` do `transcrever.js` (já quebrado em até 2 linhas de 32) e revise: frases curtas (até ~32 caracteres por linha, 2 linhas), quebra no respiro,
   sem palavra cortada; tempos crescentes, sem sobreposição. Gíria e tom da marca, não tradução seca.
3. Queime com `cortar.js --legenda <srt> --marca clientes/<id>/marca.md` (vídeo inteiro: `--inicio 0
   --fim <duração>`). A legenda fica acima da área dos botões do Reels/TikTok.
4. Toda correção da equipe vira uma linha em `correcoes-legenda.jsonl`
   (`{"data","de","para","motivo"}`). Revisão de todos os vídeos até a equipe votar que pode
   virar amostragem.

## narrar (a voz do dono no vídeo)

Vídeo com a voz do dono vende mais que texto na tela e não pede que ele apareça. Ele grava todas as
falas de uma vez, no celular, e a ferramenta faz o resto.

1. No `roteiro.md`, uma linha por fala, com a marca de onde entra:
   `- **0 s**: "..."` (antes do vídeo, quadro congelado) · `- **⏸ 4 s**: "..."` (congela no segundo 4
   enquanto fala) · `- **▶ 2 s**: "..."` (fala por cima do vídeo andando; o som original abaixa) ·
   `- **fim**: "..."` (depois do último quadro). Falas curtas: até ~12 palavras.
   Vários vídeos: seções `### v01`, `### v02`; o dono diz "vídeo um", "vídeo dois" antes de cada bloco.
2. Opcional: `narrar.js rascunho` + `montar` para o dono ouvir o ritmo com a voz do Windows antes de gravar.
3. Peça ao dono: lugar quieto, celular a um palmo da boca, ler as falas na ordem; errou, repete a
   fala inteira (vale a última). Manda o áudio pelo WhatsApp e ele vai para `inbox/audios/`.
4. `narrar.js separar <roteiro> inbox/audios/<arquivo>` (`--termos "Brasa;smash"` ajuda com nomes).
   O relatório diz o que achou e o que ouviu; fala FALTANDO: peça ao dono para regravar só ela.
   Sem chave do Deepgram: o dono grava uma fala por áudio, você salva como `narracao/<id>/01.wav`,
   `02.wav`... e escreve o `narracao.json` na mesma ordem do roteiro (rode `rascunho` uma vez para ver o formato).
5. `narrar.js montar <roteiro> --video <corte.mp4> --marca clientes/<id>/marca.md` → `<corte>-narrado.mp4`.
   Confira um quadro de cada fala (legenda dentro da tela) e o aviso de falas sobrepostas.
   `--fundo 0.2` é o volume do som original sob a fala por cima (0 = mudo).
6. Pronto para sair: skill `publicar` (fila, com o sim do dono).

## Regras

- **Avisos (o dono decide, `modelos/regras-checklist.md`):** rosto de quem não é da casa ou da
  equipe pede autorização de imagem; música e trecho de terceiros pedem licença. O Claude
  sugere biblioteca liberada e mostra o aviso antes de entregar; a escolha vai para `votos.md`.
- Publicar é ação externa: o vídeo fica pronto na pasta e entra na fila da skill `publicar`; só sobe com o sim do dono.
- A gravação da voz do dono fica em `inbox/` e `clientes/` (os `.wav` ficam fora do git).
- Arquivos `.mp4`/`.mov` ficam fora do git (pesados).
