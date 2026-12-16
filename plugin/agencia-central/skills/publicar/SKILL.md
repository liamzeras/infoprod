---
name: publicar
description: "Fila de publicação da casa (portada do SMHUB): põe a peça pronta na fila, mostra ao dono, registra o sim e só então sobe no YouTube (privado, não listado, público ou agendado) ou manda como rascunho para o app do TikTok; Instagram e Facebook viram pacote pronto para postar ou agendar no Meta Business Suite. Usar em 'publica', 'sobe no YouTube', 'manda pro TikTok', 'agenda o post', 'fila de publicação', 'o que falta publicar', 'liga o YouTube/TikTok'."
argument-hint: "fila | adicionar <peça> | enviar <P-001> | conexao youtube|tiktok"
---

# Publicar (fila de publicação)

Vem do SMHUB, onde subia os cortes aprovados para o YouTube e mandava rascunho para o TikTok.
Aqui a regra da Central manda: **nada sai sem o sim do dono**, por peça e por rede.

Ferramenta: `node ferramentas/publicar.js` (rode da raiz do espaço; `--casa <id>` se houver mais
de um cliente). A fila fica em `clientes/<casa>/publicacao/fila.csv`.

## Fluxo

1. **Pôr na fila** (peça pronta, já revisada pela frente dona):
   ```
   node ferramentas/publicar.js adicionar --rede youtube --arquivo clientes/<casa>/video/AAAA-MM/<tema>/narrado.mp4 \
     --titulo "..." --legenda-arquivo clientes/<casa>/redacao/<legenda>.md --quando "AAAA-MM-DD HH:MM" --privacidade public --tags "a,b"
   ```
   A ferramenta confere o formato (9:16, duração por rede), roda os **avisos de regras** no título
   e na legenda e registra a demanda "Aprovar publicação P-00N" no termômetro. Aviso apareceu:
   mostre ao dono com ajustar / seguir assim / consultar antes, antes de pedir o sim.
2. **Mostrar e pedir o sim** (cartão de voto): rede, horário, título, legenda, o arquivo (quadro ou
   link local) e os avisos. Uma pergunta: "publico assim?". "ok" solto ou emoji não aprova.
3. **Registrar o sim** só depois dele, com o nome de quem disse:
   `node ferramentas/publicar.js aprovar P-00N --por "<nome>"` (vai para `votos.md` e fecha a demanda).
4. **Enviar**: primeiro `enviar P-00N --simular` (mostra o que vai acontecer), depois `enviar P-00N`.
   - YouTube: privado por padrão; "public" com `--quando` no futuro fica agendado no próprio YouTube.
   - TikTok: rascunho na caixa de entrada do app. Entregue a legenda para o dono colar e postar.
   - Instagram e Facebook: pacote em `clientes/<casa>/publicacao/pacotes/`; o dono posta ou agenda.
5. **Conferir**: `status P-00N` (situação, privacidade, views). Atualize `calendario.csv` da casa
   com status `publicado` (ou `agendado`) e o link.

`metricas` junta as visualizações dos vídeos que já estão no YouTube em
`clientes/<casa>/publicacao/metricas.csv` (uma linha por vídeo por dia), para o relatório da
semana; os números do TikTok ficam no app. `fila` mostra o que está pendente; `fila --todas`, o histórico; `cancelar P-00N` tira da fila o que
ainda não saiu. O que já saiu se tira pelo app da rede (protocolo "peça errada publicada").

## Ligar as contas (`conexao`)

`node ferramentas/publicar.js conexao youtube` (ou `tiktok`) diz se a conta está ligada e o que
falta. Para ligar, mostre `docs/publicar.md`: o dono cria as credenciais e roda
`node ferramentas/publicar.js autorizar youtube|tiktok` **no terminal dele**. O Claude não roda o
login, não pede senha nem código, não abre, lê, copia ou mostra nada de `segredos/`. Sem conta
ligada, siga com o pacote manual: a fila funciona igual.

## Regras

- Publicar é ação externa: o sim é por peça e por rede, registrado com `aprovar`. Sim para o
  YouTube não vale para o TikTok. Automação sem sim só se o dono liberar por voto, por canal.
- Peça de evento ou bebida sem aviso +18 ou de moderação não vai para a fila (regra da Central).
- Música, imagem de pessoa e publi: avisos antes do sim (`modelos/regras-checklist.md`).
- Cota do YouTube acabou: o item fica aprovado e você avisa que sai no dia seguinte.
- Falhou: a fila marca `falhou` com o motivo; mostre ao dono e tente de novo só com o ok dele.
