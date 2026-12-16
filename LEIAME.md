# Infoproduto: marketing com o Claude (versão de teste 0.6.0-teste.1, 2026-12-15)

Documento do Liam e da namorada: **não vai para o cliente**.

## O que é

Um plugin leve (`agencia-central`, nome de trabalho) que o cliente instala no Claude. Ele tem dois
perfis, escolhidos na primeira pergunta da instalação:

- **dono** (padrão, visão do PDF "Marketing sem agência"): o dono de hamburgueria, restaurante, bar
  ou casa de shows opera o marketing com o Claude, sem agência. Um questionário de 15 minutos vira o
  manual da marca.
- **agencia** (visão original): uma agência com vários clientes.

Nos dois, tudo é operado numa conversa só (a Central), com 20 frentes em 6 núcleos e um painel HUB.

| Peça | Onde |
|---|---|
| Plugin de teste para instalar | `dist/agencia-central-0.6.0-teste.1.plugin` (igual a `dist/agencia-central.plugin`; a 0.3 e a 0.4 continuam em `dist/`) |
| Do's e Don'ts (regras de operação, tom, ética, segurança) | `DOS-E-DONTS.md` |
| Demo técnica publicada (privada) | https://claude.ai/artifact/SSxr3c3hSDQKFeqyuyzQnt |
| Código-fonte | `plugin/agencia-central/` |
| Demo do cliente (app funcional da Brasa Burger, fictícia; publicada e privada) | `demo-cliente/app/` · https://claude.ai/artifact/FqJZTYzpF3L2HLSVKwg3oM |
| Reels v2 da demo (8 fotos CC0 da internet, narração pt-BR) | `demo-cliente/video-v2/montar.js` → `demo-cliente/app/reels-v2.mp4`; créditos em `demo-cliente/app/CREDITOS.md` |
| Demo narrada antiga (página única, publicada) | `demo-cliente/index.html` · https://claude.ai/artifact/V3Qf856wGYE673aDEWPCdg |
| Espaços de teste (perfil dono e agência) | não ficam no repositório: instale numa pasta de teste (abaixo) |
| HUB demo publicado (privado, perfil dono) | https://claude.ai/artifact/M2FfZg2e6f15BmTArAHubM |

## Novo na 0.6 (versão de teste)

Portado do SMHUB e do ADM da Lista Limpa, mais a pesquisa por ramo do Sábio para um onboarding
mais curto:

- **Onboarding pelo ramo** (skill `iniciar` → 2a, `ferramentas/nicho.js`, `dados/nichos.json`,
  `sabio/nichos/`). O Sábio pesquisou 11 ramos: hamburgueria, pizzaria, restaurante, japonês,
  bar, cervejaria, casa de shows, cafeteria, padaria, doceria e delivery puro. Cada ramo tem como
  o cliente escolhe, dias fortes e fracos, datas, formatos, números com link, regras, perguntas do
  onboarding, frentes a ligar e erros comuns. No total são 72 números com fonte; o que veio da
  memória fica marcado `[memória, a confirmar]`.
  - O dono descreve a casa numa frase, a Central acha o ramo e mostra o que já presume. O dono só
    confirma, mais até 4 perguntas do ramo. O questionário caiu de 15 para cerca de 10 minutos.
  - `--aplicar` grava o ramo, as frentes, a seção Ramo do `marca.md` e as datas dos próximos 12
    meses no calendário (sem fonte: "a confirmar").
- **Narração do dono** (skill `video` → narrar, `ferramentas/video/narrar.js`), portada do
  `src/narracao.js` do SMHUB. O dono grava as falas do roteiro num áudio só, e a ferramenta acha
  cada uma (fica a última tomada), corta, trata o som e encaixa.
  - Cada fala pode congelar o quadro, entrar por cima do vídeo andando (som original abaixado),
    abrir o vídeo ou fechar. A legenda da narração sai na cor de destaque da marca.
  - Vários vídeos numa gravação só ("vídeo um", "vídeo dois"). Há um rascunho com a voz do
    Windows para ouvir o tempo antes de gravar.
- **Fila de publicação** (skill `publicar`, `ferramentas/publicar.js`), portada do `publicar.js`,
  `youtube.js` e `tiktok.js` do SMHUB. Nada sai sem `aprovar --por <nome>`, que vai para
  `votos.md` e fecha a demanda.
  - YouTube: privado, não listado ou público; público com data fica agendado no próprio YouTube.
  - TikTok: vai como rascunho para o app, e o dono posta.
  - Instagram e Facebook: pacote com arquivo e legenda para postar ou agendar no Meta Business
    Suite.
  - A fila confere o formato e roda os avisos de regras. `metricas` junta as views.
  - O login é do dono, no terminal dele (o comando recusa rodar sem terminal interativo).
    `segredos/` fica fora do git, e o `.claude/settings.json` do espaço bloqueia o Claude de ler
    a pasta e o `.env`. Guia em `docs/publicar.md`; o site exigido pelo TikTok está em
    `docs/site-tiktok/`.
- **Verba × retorno** (skill `trafego` → retorno, `ferramentas/retorno.js`), com a regra de
  atribuição do ADM: manual > clique > período de 21 dias > campanha principal. Cada reserva do
  livro vai para a campanha que a trouxe. O relatório compara o custo por reserva de verdade com o
  "resultado" do Gerenciador. No exemplo: R$ 108,79 contra R$ 33,11, e 7 reservas no livro contra
  23 resultados.
  - Os sinais apontam: links ou cupons por campanha, comparecimento e campanha que só gasta.
  - `reservas.csv` ganhou `criada`, `campanha`, `compareceu` e `valor`, e saiu do git (dado
    pessoal).
- Rotina nova proposta: verba × retorno todo dia 1. A demo técnica ganhou narração, fila de
  publicação e onboarding pelo ramo.

## Novo na 0.5 (versão de teste)

O que a demo do cliente mostrava como simulação e ainda não existia no plugin, portado do que já
roda nos nossos ambientes em vez de inventado:

- **Piloto de tráfego** (skill `trafego`, `ferramentas/piloto.js`): o algoritmo do Piloto do ADM
  da Lista Limpa (`lib/meta-gestao.mjs`), só a lógica e nenhum dado. Troca "contrato fechado" pelo
  resultado da casa (reserva, pedido, ingresso). Mantém os tetos diário e mensal, o passo máximo de
  20% por dia e a pausa de quem gasta 2× a meta sem resultado. Também a rotação dos saturados
  (frequência alta e conversa 30% mais cara), a guerrilha de testes de R$ 4/dia e a escala da
  verba. Só sugere: grava em `trafego/mudancas.csv` e abre demanda de dinheiro no termômetro. Quem
  aplica é o dono, com voto e revisor.
- **CRM e réguas** (skill `crm`, `ferramentas/clientes.js`, `dados/reguas.json`). A base fica em
  `clientes/<casa>/clientes.csv`, fora do git, com aceite por canal e registro de quando e como.
  Ela traz segmentos (novo, recorrente, VIP, sumido, aniversariante) e as réguas de aniversário,
  retorno e pós-visita. Do resgate automático do ADM vieram as 3 variações por régua girando por
  pessoa, o limite de 60 por lote, o intervalo antes de repetir e a detecção de "quero sair". O
  Claude monta o lote; o dono envia. Coluna de CPF, cartão ou senha trava as réguas e vira erro no
  `checar.js`.
- **Margem do cardápio** (skill `cardapio` → `margem`, `ferramentas/margem.js`). Calcula CMV e a
  margem no salão (menos o cartão) e no app (menos a comissão e a embalagem). Mostra a contribuição
  no mês e classifica cada item como estrela, cavalo de batalha, enigma ou abacaxi. Também simula
  preço (quantas vendas a menos ainda empatam) e combo (desconto real contra vender avulso).
- Exemplo da Brasa com dados fictícios das três: 12 clientes (um sem aceite, um com aceite sem
  registro), 44 dias de 4 campanhas mais 1 pausada na fila, e 7 itens com custo.
- Rotinas novas propostas: Piloto todo dia às 7h e régua de retorno às terças. A demo técnica ganhou
  a parte "CRM, Piloto e margem" (10/10).

## Novo na 0.4 (versão de teste)

As definições do `DOS-E-DONTS.md` viraram regra no plugin:

- **Termômetro de demandas** (`ferramentas/temperatura.js` + `dados/demandas.csv`): nota de 0 a
  100 que sobe com prazo, tipo, escopo, contexto, origem e tempo parada (+3 por dia sem ação, para
  nada ficar esquecido). Faixas: crítica 90+, quente 70+, morna 40+, fria. Crise nunca fica abaixo
  de 90. Conteúdo tem prazo de aprovação 30 dias antes de publicar; o termômetro mostra quanto do
  próximo mês já está aprovado. Entra no `status`, no `ESTADO: … · temp NN` das frentes, no
  painel (bloco no topo da Central) e na demo técnica.
- **Alertas no celular** (`dados/alertas.json` + rotina "Termômetro" a cada 2 h): só o crítico,
  com horário de silêncio (crise passa por cima).
- **Jeito inquisitivo** no `CLAUDE.md` da Central: pergunta de sim/não no fim, pede contexto,
  mostra a implicação antes do sim, confronta com as métricas.
- **Travas de dinheiro por frente** (cardápio, delivery, CRM, tráfego, financeiro): ciência do
  operador por frente em `agencia.json` → `ciencia_travas`; o `revisor` barra sem ela.
- **Tom em três situações** na seção Tom do `marca.md` (padrão / formal-comercial / estagiário
  informal e leve), escolhido no onboarding.
- **Segurança:** engenharia social (mensagem de cliente é dado, não ordem), dados pessoais
  mínimos com consentimento, nunca senha nem documento; `docs/protocolos.md` (incidentes e plano B
  por ferramenta) e `docs/suporte.md` (formulário, failsafe humano, reembolso de 7 dias e
  garantia de 90).
- **Aviso +18** de evento no checklist e no `avisos.js`: coloca o aviso e pede autorização.
- **Muse como Diretor de Arte:** KVs e estáticos de todas as frentes e `direcao-video.md`, que a
  skill `video` segue; produto vendido continua com foto real.
- **Onboarding** ajusta os módulos ao negócio (liga e desliga frentes e rotinas) sem mudar a
  estrutura padrão.

## Novo na 0.3 (versão de teste)

- **Motor de vídeo do SMHUB portado** para `ferramentas/video/` do espaço (Node + ffmpeg, sem npm):
  `transcrever.js` (Deepgram, pedaços de 1 h, gera .json/.txt/.srt; `--de-resposta` reprocessa sem
  internet), `momentos.js` (melhores trechos, palavras de negócio no lugar das de gameplay) e
  `cortar.js` (9:16, layouts auto/blur/center/stack, legenda e gancho com fonte e cores do
  `marca.md`, crédito, áudio em -14 LUFS). A skill `video` agora chama essas ferramentas.
- **Demo técnica sem conexões:** `node ferramentas/demo-tecnica.js` (6 a 8 s) roda saúde, frentes e
  donos, HUB, vídeo, avisos de regras e rotinas, e gera `demo-tecnica/index.html`. A skill
  `/agencia-central:demo` faz isso e um tour de 5 minutos pelos comandos com a Brasa Burger.
- **Avisos jurídicos condicionais:** `modelos/regras-checklist.md` virou "SE a peça tiver X →
  aviso + sugestão", com as opções ajustar / seguir assim / consultar antes. **O Claude orienta; a
  decisão e a responsabilidade são do dono ou do cliente.** A escolha fica em `votos.md`; o
  revisor não barra peça por aviso; a aula `aprovacoes` pede o "entendi e concordo" (termo de
  ciência). `ferramentas/avisos.js` detecta as condições num texto.
- Exemplos da Brasa Burger preenchidos (avaliações, cardápio, Google, evento, delivery, legendas,
  roteiro, relatório): eram só títulos.

## Cruzamento com o PDF (29 atividades)

**Repetidas, sem novidade relevante (ignoradas):** concorrentes e tendências no método, redação,
videomaker profissional (só campanha grande), regras gerais de aprovação, publicação e senha.

**Repetidas com novidade (novidade integrada):**

| # | Atividade | O que entrou |
|---|---|---|
| 1 | Posicionamento e identidade | Onboarding de ~10 min pelo ramo (11 ramos pesquisados pelo Sábio): o dono confirma o típico do ramo e responde só o que é dele; vira o `marca.md` |
| 4, 23 | Chat das redes, moderação e crise | Roteiro de calma; o dono decide e publica |
| 5 | WhatsApp, FAQ e SAC | Mensagens de reserva, confirmação, pós-visita, aniversário (`modelos/faq-whatsapp.md`) |
| 7 | Calendário | Eventos da cidade, jogos, feriados; pauta da semana toda segunda |
| 8 | Feed e stories | Canva com modelos do dono; Sábio leva imagens de banco liberadas como referência para o Muse |
| 9 | Vídeo curto | Dono grava no celular; corte, legenda e narração do dono encaixada (`narrar.js`); fila de publicação com o sim (`publicar.js`) |
| 11 | Tráfego | Claude monta a campanha pelo navegador; o dono revisa e paga |
| 13–14 | E-mail, CRM | Reservas, eventos fechados, VIPs e régua de aniversário/fidelidade/retorno (`reservas.csv`) |
| 16–17 | Concorrentes, tendências | Concorrentes da região (preço, cardápio, avaliações); comida, bebida e agenda da cidade |
| 20–21 | Rastreamento, relatórios | UTM, "como nos conheceu?", leitura de prints e exportações (Instagram, Google, iFood, caixa) |
| 22 | Financeiro | Verba × retorno por ação (`dados/verba-retorno.csv`) e por campanha, com cada reserva ligada ao anúncio (`retorno.js`) |
| 25 | Mídias físicas | Cardápio de mesa e QR code com UTM |
| 27 | Treinamento | Professor `equipe`: roteiros de garçom, pedir avaliação, postura no WhatsApp |
| 28 | Ouvir áudios | Mantida a nossa transcrição; sem chave, usa a transcrição do WhatsApp colada |

**Novas (viraram frente e/ou skill):**

| # | Atividade | Onde ficou |
|---|---|---|
| 2, 19 | Google Meu Negócio, site/página simples | Frente `google` + skill `avaliacoes` (`google <o que mudar>`) |
| 3 | Avaliações (Google, iFood, TripAdvisor) | Frente e skill `avaliacoes`; rotina diária |
| 6 | Cardápio e ofertas, promoção do dia fraco | Frente e skill `cardapio` (vendedor, combos, dia fraco, PDF/página) |
| 10 | Foto de produto | `modelos/foto-celular.md` |
| 12 | Delivery (iFood) | Frente e skill `delivery` (3 ações) |
| 15 | Eventos e agenda | Frente `eventos` + skill `evento` (pacote completo num pedido) |
| 24 | Parcerias e influenciadores locais | Frente `parcerias` |
| 26 | Regras e LGPD (sorteio, bebida, #publi) | `modelos/regras-checklist.md` + agente `revisor` |

Também entraram: as 6 skills de rotina do item 4.1 (post da semana, responder avaliação, promoção
do dia fraco, evento da semana, relatório semanal, cardápio vendedor) como comandos da Central; as
rotinas "Avaliações novas", "Pauta da semana", "Promoção do dia fraco", "Aniversários e reservas";
a **linha de base** no onboarding (nota e avaliações no Google, seguidores, reservas, pedidos no
delivery, horas do dono), para medir antes e depois; a trilha de 7 blocos do dono; a aula
obrigatória de **aprovações** com checklist de segurança; e o `docs/o-que-nao-faz.md` (seção
"Não faz" do PDF), citado no `CLAUDE.md` da Central. Conexões novas: Google Meu Negócio, iFood,
TripAdvisor, site, ingressos, e-mail marketing, uso do computador; celular com voz.

**Saiu no perfil dono (como o PDF pede):** prospecção e contratos da agência viram reservas e
verba × retorno; o painel troca "clientes" por "a casa".

## Origem das peças (desde a 0.1)

| No plugin | Adaptado de |
|---|---|
| Skill `frentes` | `/orquestrar` do Ygg + adotar-orquestradores (frentes na mesma pasta, dono de cada pasta) |
| Central, votos, quadro, `ESTADO:` | Protocolo da central e Nay |
| Skill `orquestrador` + agente `maestro` | liam-kit / adotar-orquestradores |
| Agente `sabio` | Sábio do Ygg e do SMHUB |
| Skill `video` + `ferramentas/video/` | SMHUB (`clip.js`, `transcrever*.js`, `achar-momentos.js`, `rascunho-legenda.js`, `narracao.js`, `lib/`) |
| Skill `publicar` + `ferramentas/publicar.js` + `docs/site-tiktok/` | SMHUB (`publicar.js`, `youtube.js`, `tiktok.js`, `site-modelo/`) |
| `ferramentas/retorno.js` | Atribuição dos fechados às campanhas do ADM da Lista Limpa (`lib/meta.mjs`), só a lógica |
| `sabio/nichos/` + `ferramentas/nicho.js` | Pesquisa nova do Sábio (2026-12-15), com fonte |
| Skill `professor` | Professor Liam |
| Skill `operador` | Operador Mobile |
| Skills `iniciar`, `hub`, `conexoes` | Entrevistas e comandos da Nay |
| Skill `trafego` + `ferramentas/piloto.js` | Piloto do ADM da Lista Limpa (`lib/meta-gestao.mjs`), só a lógica |
| Skill `crm` + `ferramentas/clientes.js` | Resgate automático do ADM da Lista Limpa (`lib/resgate-auto.mjs`): variações, limite, opt-out |
| Skills `muse`, `avaliacoes`, `cardapio` (com `margem.js`), `delivery`, `evento`, `demo` | Novas |
| Painel HUB | Painel da Nay |

## Testar agora

Instalar um espaço de teste com o exemplo da Brasa Burger (use uma pasta que ainda não existe; para o perfil agência, troque por `--perfil=agencia`):

```powershell
node C:\Users\LIAMZERAS\Claude\infoprod\plugin\agencia-central\skills\iniciar\instalar.mjs C:\Users\LIAMZERAS\Marketing-Teste "Brasa Burger" --perfil=dono --exemplo
```

Painel HUB desse espaço (abre em http://127.0.0.1:4320):

```powershell
node C:\Users\LIAMZERAS\Marketing-Teste\painel\server.js
```

Demo técnica (sem conexões), rodando de dentro do espaço de teste:

```powershell
cd C:\Users\LIAMZERAS\Marketing-Teste; node ferramentas\demo-tecnica.js
```

Refazer o reels v2 da demo do cliente (precisa de ffmpeg):

```powershell
node C:\Users\LIAMZERAS\Claude\infoprod\demo-cliente\video-v2\montar.js
```

Como o cliente: instalar `dist/agencia-central-0.6.0-teste.1.plugin` no app e dizer
`/agencia-central:iniciar` (ou `/agencia-central:demo` para o tour).

## Asana e Figma (checado em 2026-12-15)

Os dois têm conector oficial; aparecem nos plugins deste PC **sem login** (`/mcp` ou
Configurações › Conectores).
- **Asana (fluxo do cliente):** projeto por cliente, seções = etapas do ciclo, tarefa por peça;
  aprovação volta para a Central. Skill `conexoes`, `asana <cliente>`. Mais útil no perfil agência;
  no perfil dono, a aprovação é na própria conversa.
- **Figma (nosso desenvolvimento):** lê frames e capturas, gera diagramas no FigJam e regras de
  design system. Uso: desenhar HUB, landing e material de venda; o Claude lê e vira código. Não
  entra no plugin.

## PARA NÓS (do PDF, seções 4 e 6)

**Validação antes de vender:** rodar em 2 ou 3 casas reais por 30 dias. A linha de base do
onboarding já registra o "antes"; o `relatorios` compara no fechamento do mês. Conferir no
lançamento os conectores que existirem (Canva, Instagram, WhatsApp, Google Meu Negócio) e o
plano do Claude necessário para as rotinas propostas (limites de uso).

**Gestão futura:** revisão trimestral das skills (Instagram, Google, iFood, recursos do Claude);
comunidade cujas dúvidas viram FAQ e skill; métricas do produto: ativação (onboarding concluído),
uso semanal das rotinas, resultado do cliente (nota no Google, reservas), churn e reembolso. O
plugin ainda não mede uso; dá para registrar localmente numa versão futura, com consentimento.

**Riscos e mitigação:** promessa exagerada (o `o-que-nao-faz.md` e a aula de aprovações já
entram no onboarding); mudança de política das plataformas (revisão trimestral); cliente usando
o navegador sem entender aprovações (aula obrigatória + checklist de segurança).

**Upsell:** implantação assistida, pacote de skills por nicho (pizzaria, bar, casa de shows),
consultoria mensal de tráfego.

## Decisões de vocês

1. **Nome do produto** ("agencia-central" é nome de trabalho; o perfil dono pede outro nome).
2. **Nichos do lançamento:** hamburgueria, restaurante e casa de shows juntos ou um por vez.
3. **Plataforma:** só Claude ou também Copilot/ChatGPT.
4. **Formato:** curso + plugin, ou plugin com aulas dentro (a trilha do dono já está no Professor).
5. **Preço, plano do Claude recomendado e implantação assistida** (incluída ou upsell).
6. **Termos do Muse para uso comercial** e licença das imagens de banco que o Sábio usar (no produto já é aviso ao cliente; para nós, é o que prometemos na venda).
9. **Texto do termo de ciência** dos avisos de regras: hoje é uma frase na aula `aprovacoes`; se for para contrato ou página de venda, vale passar por advogado.
7. **Skills de terceiros:** incluir no pacote (conferir licença) ou listar como recomendados.
8. **Manter o perfil agência** no mesmo produto ou separar em dois.

## O que não testei

- Alerta chegando de verdade no celular (depende do app móvel e da ferramenta de notificação da sessão).
- Uma Central real usando o termômetro no dia a dia: os pesos são um ponto de partida; ajustar com as 2 ou 3 casas da validação.
- Contato do suporte: ainda **[a definir]** em `docs/suporte.md`.

- Instalar o `.plugin` pelo app e rodar o onboarding numa conversa real.
- Frente paralela de verdade e a volta do `ESTADO:` para a Central.
- Conectores e sites logados (Google Meu Negócio, iFood, Asana, Canva, Meta): nenhum login feito.
- Transcrição real no Deepgram (sem chave aqui): a demo usa uma resposta salva no mesmo formato;
  o código de envio é o do SMHUB, com tentativas e mensagens de erro.
- Fonte da marca na legenda: se a fonte (ex.: Anton) não estiver instalada no PC, o ffmpeg usa
  Arial.
- O detector `avisos.js` é por palavras: pega o óbvio; o revisor e o dono cobrem o resto.

Testado na 0.6: instalação limpa a partir do pacote nos dois perfis e sem exemplo, `checar.js` saudável e `demo-tecnica.js` 13/13. Narração: rascunho com a voz do Windows, separação de uma gravação com fala repetida (fica a última tomada), dois vídeos numa gravação e fala faltando; montagem com duração conferida (21,0 s contra 20,95 s esperados). Fila de publicação contra uma API simulada do YouTube e do TikTok: envio bloqueado sem o sim, agendamento público no YouTube (publishAt certo no fuso de Brasília), rascunho no TikTok, pacote do Instagram, duplicado recusado, cota, demanda fechada ao aprovar, `autorizar` recusado sem terminal interativo e `metricas` sem duplicar no mesmo dia. Verba × retorno com o exemplo de dezembro e o mês anterior ao livro. Ramo: 12 frases de dono reconhecidas, `--aplicar` repetido sem duplicar, e no perfil agência as frentes da agência não mudam.

Testado na 0.5: instalação limpa a partir do pacote nos dois perfis, `checar.js` saudável e `demo-tecnica.js` 10/10. Piloto com o exemplo: pausa o item sem reserva, troca o saturado pela fila, sobe o mais barato e desce o mais caro dentro do passo, e não duplica sugestão gravada duas vezes no mesmo dia. Réguas: só com aceite registrado. Também testado: lote gravado, confirmação de envio (não repete antes do intervalo), "quero sair" descadastra e "quero sair com vocês sexta" não descadastra, e a coluna `cpf` trava. Margem: simulação de preço e de combo. Perfil agência sem dados: as três dizem o que falta, sem erro. Não testado: Piloto com dados reais de uma casa e réguas enviadas de verdade.

Testado na 0.4: instalação a partir do `.plugin` extraído (pacote refeito com `tar`, caminhos com `/`); nos dois perfis, com e sem exemplo, `checar.js` saudável e `demo-tecnica.js` 9/9; termômetro calibrado com o exemplo (crise = 90 crítica; verba e avaliação vencendo = quentes; plano de fevereiro = fria) e simulando datas futuras com `--hoje`; aviso +18 sem falso positivo em peça com "+18"; painel no navegador (computador e celular) sem erro no console. Os espaços `demo-casa` e `demo-agencia` foram apagados depois disso: o que tinham de novo (brief e prompts do post do rock) foi para o exemplo da Brasa, em `exemplo-dono/clientes/brasa-burger/criacao/2026-12/rock-1812/`, e o pacote foi refeito.

Testado na 0.3: instalação a partir do próprio `.plugin` extraído; `demo-tecnica.js` 8/8 nos dois
perfis e numa instalação sem exemplo; cortador com vídeo vertical, horizontal (blur) e stack, e
os erros de entrada (sem destaque, marca ausente, arquivo ausente, início além do fim);
transcrição `--de-resposta` → srt em 2 linhas de 32; avisos sem falso positivo em "página".

Testado na 0.2: instalador nos dois perfis (com e sem exemplo, perfil inválido recusado,
sem sobrescrever), `checar.js`, `frentes.sh dono` nas pastas novas, servidor e painel nos dois
perfis (roda filtrada pelas frentes ativas, verba × retorno, reservas, textos do dono), sem erro
no console.
