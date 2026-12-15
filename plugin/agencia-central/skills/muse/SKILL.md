---
name: muse
description: "O Muse (IA de imagem da Meta) como Diretor de Arte: prepara KVs e peças estáticas de todas as frentes para o Muse e o Canva, e escreve a direção do vídeo para a skill video: posts, carrosséis, stories, KVs de campanha e impressos. Lê a marca do cliente, escreve o brief criativo, gera os prompts prontos para colar no Muse (com variações e formato certo), organiza a pasta da peça e registra o que foi aprovado para o próximo prompt sair melhor. Usar em 'muse <cliente> <peça>', 'cria o KV', 'arte do post', 'peças do mês', 'faz o panfleto'."
argument-hint: "<cliente> <peça ou 'mes'>"
---

# Muse: brief e prompts de peças estáticas

O Muse é a ferramenta de imagem da agência para tudo que é estático. Ele não tem conector com o
Claude: **o Claude pensa, escreve e organiza; a geração acontece no Muse**, no navegador, com a
conta da agência logada. Quem aperta "gerar" e escolhe a melhor imagem é a equipe, até ela liberar
por voto que o Claude opere o navegador nessa etapa.

## 1. Entender a peça

1. Leia `clientes/<id>/marca.md` (seção **Visual**: cores, fontes, estilo, nunca usar) e as últimas
   linhas de `clientes/<id>/criacao/aprendizados-muse.md`, se existir: são o que a equipe aprovou
   e recusou antes. Valem mais que estas regras.
2. Se for do mês: pegue a linha em `calendario.csv` e o texto em `clientes/<id>/redacao/`.
3. Defina: objetivo da peça (parar o dedo, explicar, vender, lembrar), formato e onde vai rodar.

| Formato | Proporção | Observação |
|---|---|---|
| Post de feed | 4:5 (1080×1350) | Texto principal no terço de cima |
| Carrossel | 4:5, uma imagem por lâmina | Mesma luz e paleta em todas |
| Story / Reels capa | 9:16 (1080×1920) | Área segura: 250 px livres em cima e embaixo |
| KV de campanha | 16:9 e 4:5 e 9:16 | Uma ideia central que sobrevive ao corte nas três |
| Impresso | proporção do material | Sangria e resolução pedidas pela gráfica; ficha em `midias-fisicas/` |

## 1b. O Muse é o Diretor de Arte

O Muse (IA de imagem da Meta) é o **Diretor de Arte** da casa: faz os Key Visuals, os estáticos de
**todas** as frentes (redes, evento, cardápio, delivery, Google, impressos) e a **direção e curadoria
do vídeo** (seção 4b). Toda peça visual parte de um brief desta skill.

1. **Referências:** sempre que faltar, peça ao operador referências (do modelo de peça que ele gosta,
   de stock photo, de foto da casa) com uma pergunta de sim/não ("tem alguma referência de post
   que você curte? manda o print"). Onde couber, o agente `sabio` busca **stock com licença que
   permite uso comercial**, registrando link e licença em `sabio/referencias/`.
2. **Produto que a casa vende tem foto real.** Prato, bebida e combo saem de foto do operador
   (`modelos/foto-celular.md`); o Muse dirige a composição (ângulo, luz, fundo, espaço para texto)
   e faz cena, fundo, KV e ilustração em volta. Nunca prato gerado por IA nem foto de outro
   restaurante como se fosse da casa.
3. **Canva** com os modelos da casa para aplicar texto e logo por cima.

## 2. Brief criativo (`clientes/<id>/criacao/AAAA-MM/<peca>/brief.md`)

```text
PEÇA: <nome> · <formato> · <data de publicação>
OBJETIVO: <uma frase>
MENSAGEM: <o que a pessoa precisa entender em 2 segundos>
TEXTO NA PEÇA: <título curto + apoio; vem da redação>
IDEIA VISUAL: <cena, sujeito, ação, cenário>
ESTILO: <foto/ilustração/3D, luz, ângulo, paleta em hex da marca>
NÃO PODE: <da marca.md + direitos: rosto real sem autorização, marca de terceiros, logo inventado>
```

## 3. Prompts para o Muse (`prompts-muse.md`, na mesma pasta)

- **3 variações** por peça, cada uma com um ângulo diferente (ex.: produto em destaque, pessoa
  usando, composição gráfica). Prompt em português claro; repita a paleta pelo nome da cor e hex.
- Estrutura de cada prompt: sujeito e ação → cenário → estilo e luz → enquadramento e proporção →
  paleta → espaço livre para texto (onde) → o que evitar.
- **Texto dentro da imagem:** IA de imagem erra letras. Peça a imagem **sem texto** e com espaço
  livre; o texto entra depois no Canva ou na ferramenta de edição da equipe. Só peça texto na
  imagem se a equipe pedir.
- Logo do cliente nunca é gerado pela IA: entra por cima, a partir do arquivo oficial.
- Marque cada prompt com um código (`TRG-12-natal-A`) para a equipe dizer qual aprovou.

## 4. Gerar e trazer de volta

- A equipe gera no Muse e salva as escolhidas em `clientes/<id>/criacao/AAAA-MM/<peca>/pecas/`
  (fica fora do git). Se liberado por voto, a Central pode abrir o Muse no navegador do app (ou
  Claude in Chrome) com a sessão da equipe e colar os prompts, mas **quem confirma termos, login e
  publicação é a equipe**.
- Quando a peça voltar: confira contra o brief e a seção Visual. Atualize `calendario.csv` para
  `aprovação` (trava do planejamento: peça a reserva ou peça à frente `planejamento`).

## 4b. Direção do vídeo

Para toda peça com vídeo (Reels, evento, cardápio), escreva junto do brief
`direcao-video.md`, que a skill `video` segue:

```text
PEÇA: <código, o mesmo do KV>
GANCHO (0–2,5 s): <texto curto, até 5 palavras>
CORES E FONTE: da seção Visual do marca.md (o cortar.js lê com --marca)
LAYOUT: center (celular) | blur (horizontal) | stack (rosto ou produto em cima)
RITMO: <cortes rápidos / plano longo>; DURAÇÃO: <15–30 s>
CAPA: prompt do Muse (9:16, sem texto, espaço para o título)
CURADORIA: <quais trechos priorizar: produto, reação, palco>; o que cortar
```

Depois do corte, confira os quadros contra a direção e o KV (mesma paleta, mesmo gancho) antes de
mandar para aprovação.

## 5. Aprender

Toda escolha da equipe vira uma linha em `clientes/<id>/criacao/aprendizados-muse.md`:

```text
| Data | Código | Escolhida? | Por quê (palavras da equipe) |
```

Depois de 3 linhas parecidas, transforme em regra no topo do arquivo ("essa marca não usa fundo
escuro", "pessoa sempre de costas ou de perfil").

## Regras

- Rosto de pessoa real, celebridade, personagem ou marca de terceiros: não pedir ao Muse.
- Peça de campanha paga ou com promessa (preço, desconto, resultado): passa pelo agente `revisor`.
- **Aviso (uma vez, na primeira entrega):** o uso comercial do que o Muse gera segue os termos da
  Meta para a conta usada. O Claude orienta a conferir; a decisão e a responsabilidade são do
  dono ou da agência. Registre a escolha em `.claude/central/votos.md`.
