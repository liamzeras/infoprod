# Mapa das frentes da agência

Fonte única: `dados/frentes.json` (o painel lê de lá). Este mapa é o resumo para a Central.
Donos das pastas: `donos.txt`. Fluxo de operação: skill `agencia-central:frentes`.

## Como as frentes rodam

- **Na Central (faixa 0–2):** pedido pequeno de qualquer frente. É o normal no dia a dia.
- **Em sessão paralela (faixa 4):** tarefa longa de uma frente, que anda enquanto a Central segue.
  Roda **na mesma pasta**, sem cópia isolada: cada frente só escreve na pasta dela
  (`bash .claude/frentes/frentes.sh dono <arquivo>`), e travas pedem reserva no quadro.
- **Limite:** até **3 frentes ao mesmo tempo**, uma tarefa por frente.
- **Modo** diz o que a frente pode fazer sozinha. `rascunho` = prepara, mas nada sai sem o sim.

## As 20 frentes

As ativas desta instalação estão em `dados/agencia.json` (`frentes_ativas`). No perfil dono,
"cliente" é a própria casa.

| Núcleo | Frente | Cuida de | Entrega em | Modo |
|---|---|---|---|---|
| Inteligência | `planejamento` | Plano mensal de cada cliente: objetivos, pilares, calendário de feed e stories, datas sazonais e campanhas | `clientes/<cliente>/planejamento/AAAA-MM.md` | automático com aprovação |
| Inteligência | `concorrentes` | Monitorar concorrentes de cada cliente: o que postam, o que anunciam, preço, oferta e o que funciona | `clientes/<cliente>/concorrentes/AAAA-MM.md` | automático |
| Inteligência | `tendencias` | Achar tendências, áudios, formatos e assuntos em alta que cabem no nicho de cada cliente, antes de saturar | `sabio/tendencias/AAAA-SS.md` | automático |
| Criação | `redacao` | Legendas, ganchos, roteiros, copy de anúncio, e-mail, blog e textos das peças, na voz de cada marca | `clientes/<cliente>/redacao/AAAA-MM/` | automático com aprovação |
| Criação | `criacao` | Peças estáticas do mês: posts, carrosséis, stories e KVs de campanha | `clientes/<cliente>/criacao/AAAA-MM/` | semiautomático (geração no Muse é feita no navegador) |
| Criação | `video` | Roteiro, corte, legenda queimada e formato vertical de Reels, TikTok e Shorts | `clientes/<cliente>/video/AAAA-MM/` | semiautomático |
| Criação | `midias-fisicas` | Panfleto, cartão, banner, fachada, outdoor e PDV: arte (Muse/Canva), especificação de gráfica e pedido de orçamento | `clientes/<cliente>/midias-fisicas/<peca>/` | rascunho |
| Mídia | `trafego` | Campanhas na Meta e no Google: estrutura, públicos, criativos, orçamento, testes e otimização semanal | `clientes/<cliente>/trafego/` | análise automática |
| Mídia | `relatorios` | Relatório semanal e mensal por cliente, em linguagem de dono: o que deu certo, o que mudar e quanto custou | `clientes/<cliente>/relatorios/AAAA-MM.md` | automático (rotina) |
| Casa e bairro | `google` | Perfil no Google (Meu Negócio): horários, fotos, posts, perguntas e atributos; página simples com link na bio, cardápio e reservas | `clientes/<cliente>/google/` | rascunho |
| Casa e bairro | `avaliacoes` | Rotina diária: lista avaliações novas no Google, iFood e TripAdvisor, rascunha respostas no tom da casa, separa as injustas e as de crise; o dono aprova e publica | `clientes/<cliente>/avaliacoes/AAAA-MM-DD.md` | rascunho |
| Casa e bairro | `delivery` | Cardápio, fotos, combos e promoções no iFood e outros apps; lê o relatório exportado e devolve três ações práticas | `clientes/<cliente>/delivery/AAAA-MM.md` | análise automática |
| Casa e bairro | `eventos` | Divulgação completa do evento num pedido só: posts, stories, roteiro de vídeo, página do evento, texto do ingresso e mensagem de WhatsApp | `clientes/<cliente>/eventos/AAAA-MM-DD-<evento>/` | automático com aprovação |
| Casa e bairro | `parcerias` | Acha perfis e negócios da região que combinam com a casa, escreve o convite e um acordo simples (entregas, permuta ou valor, #publi) | `clientes/<cliente>/parcerias/` | rascunho |
| Atendimento | `atendimento-social` | Direct e comentários no Instagram, Facebook e TikTok: triagem, resposta no tom da marca, crise e lead quente para o CRM | `clientes/<cliente>/atendimento/respostas-padrao.md` | rascunho |
| Atendimento | `whatsapp-sac` | Base de perguntas frequentes, respostas prontas, triagem de reclamação e roteiro do WhatsApp de cada cliente | `clientes/<cliente>/atendimento/faq.md` | rascunho |
| Atendimento | `audios` | Transcrever e resumir áudios de cliente (WhatsApp, reunião, briefing falado) e transformar em tarefas para as frentes | `inbox/audios/` | automático |
| Comercial | `crm-funil` | Leads da agência e dos clientes: entrada, qualificação, follow-up, proposta e etapa do funil | `dados/funil.csv` | rascunho de follow-up |
| Comercial | `financeiro` | Contratos, fee mensal, verba de mídia repassada, faturas em aberto e lembrete de cobrança | `dados/financeiro.csv` | rascunho |
| Comercial | `cardapio` | Cardápio vendedor (descrições, ordem, destaque, combos, preço psicológico) em PDF ou página, e a promoção do dia fraco a partir das vendas por dia da semana | `clientes/<cliente>/cardapio/` | automático |

Mais duas áreas que não são frentes de cliente: `fundacao` (o próprio espaço: painel, dados,
regras) e a base do Sábio em `sabio/`.

## Quem trabalha com quem

- `planejamento` alimenta `redacao`, `criacao` e `video`; espera `concorrentes` e `tendencias`.
- `audios` vira briefing para qualquer frente; lead quente do atendimento vai para `crm-funil`.
- `relatorios` fecha o mês e devolve a pauta do próximo `planejamento`.
- `trafego` usa as peças de `criacao`/`video` e os números de `relatorios`.
- `financeiro` lê os contratos fechados em `crm-funil` (agência) e mede verba × retorno de cada ação (dono).
- `cardapio` (dia fraco) aciona `redacao` + `criacao` e registra a ação para o `financeiro` medir.
- `eventos` aciona `google`, `parcerias` e o WhatsApp; `avaliacoes` e `google` andam juntas.
