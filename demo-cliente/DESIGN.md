# DESIGN.md · Brasa Burger (demo do cliente)

Casa fictícia. Este arquivo é a referência visual da demo e o modelo do que o `marca.md` de um
cliente vira quando a peça é uma página (landing, cardápio, página de evento).

## Cores
| Papel | Hex | Uso |
|---|---|---|
| Carvão (dominante) | #161514 fundo · #22201e painel · #34302c linha | fundo de tudo, noite de bar |
| Creme (texto) | #f7f1e6 · secundário #d4cabb | texto; nunca cinza claro sobre fundo claro |
| Queijo (destaque) | #f2b705 | número-chave, escolha aprovada, foco |
| Brasa (alerta) | #d7261e | aviso de regras, marca |

Contraste: creme e queijo sobre carvão passam AA. Sem gradiente decorativo; o único movimento de
cor é a borda do resultado em foco.

## Tipografia
- Títulos: Anton, 32–52 px, altura de linha 1,05, sempre em creme.
- Texto: Inter 16–17 px; rótulos 13–14 px, nunca menos de 13 px.
- Números grandes: Anton.
- Em site de cliente publicado, hospedar as fontes junto com a página (LGPD), não pelo Google Fonts.

## Espaço e forma
- Grade de 8 px; bandas com respiro de 28–64 px; conteúdo até 1240 px.
- Raio 14 px em cartões, 999 px em pílulas; borda de 1 px #34302c (estilo shadcn/ui).
- Alvo de toque mínimo 44 px; foco visível em queijo.

## Movimento (no máximo dois por tela)
- Contador de números nos resultados (ideia do Magic UI, feito com Anime.js).
- Mensagens do chat entrando em sequência; faixa de conexões rolando.
- Tudo desligado em `prefers-reduced-motion`.
