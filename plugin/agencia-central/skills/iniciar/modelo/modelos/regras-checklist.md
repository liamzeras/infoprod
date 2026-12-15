# Avisos de regras: LGPD, sorteio, bebida alcoólica, publicidade

**Como funciona:** o Claude orienta; **a decisão e a responsabilidade são do dono** (ou do
cliente, no perfil agência). Nada aqui é parecer jurídico. Quando uma peça ou ação cai numa das
condições abaixo, o Claude mostra o aviso **antes** de seguir, com as opções:

- **Ajustar:** o Claude aplica a sugestão do aviso.
- **Seguir assim:** a decisão fica registrada (abaixo).
- **Consultar antes:** a peça espera; o dono fala com contador, advogado ou o órgão.

O Claude nunca bloqueia nem decide sozinho por causa de um aviso, e nunca diz que algo "é
legal" ou "está liberado". Se a regra mudar, vale a fonte oficial, não este arquivo.

**Registro:** toda escolha vira uma linha em `.claude/central/votos.md`:
`AAAA-MM-DD | aviso: <qual> | peça: <qual> | escolha: ajustar / seguir assim / consultar | quem decidiu`.

## SE a ação usa lista de clientes (WhatsApp, e-mail, SMS)
- **Aviso:** pela LGPD, mandar promoção pede consentimento claro e um jeito fácil de sair da lista.
- **Sugestão:** guardar só nome, contato, aniversário e preferência; registrar quando e como a
  pessoa aceitou; incluir "responda SAIR para não receber mais".
- **O Claude sempre faz, sem perguntar:** a lista fica na pasta do dono, não vai para pesquisa
  na web, para parceiro nem para conector que o dono não ligou.

## SE a peça tem sorteio, "comente e ganhe" ou prêmio por sorte
- **Aviso:** promoção por sorteio feita por empresa pode exigir autorização prévia do governo
  federal (Lei 5.768/1971). Concurso **cultural** (vence a melhor resposta, sem sorte e sem
  exigir compra) costuma ter regra diferente. Instagram e Facebook têm regras próprias para
  promoções (ex.: isentar a plataforma no regulamento).
- **Sugestão:** transformar em concurso cultural, ou confirmar a exigência antes de publicar;
  publicar regulamento com prazo, quem participa, prêmio, como escolhe e como avisa.
- **Se o prêmio for bebida alcoólica:** participação só para maiores de 18.

## SE a peça mostra ou anuncia bebida alcoólica
- **Aviso:** a autorregulamentação publicitária (CONAR, anexo de bebidas) pede frase de
  advertência e restringe como a bebida aparece.
- **Sugestão:** incluir "Beba com moderação" ou "Se beber, não dirija"; ninguém com aparência
  de menor de 18; não ligar bebida a direção, esporte, sucesso ou sexo; anúncio pago segmentado
  para maiores de 18.

## SE a peça divulga evento ou festa para maiores de 18 (show, balada, open bar, casa de shows)
- **Aviso:** evento com venda ou consumo de álcool, ou classificação +18, precisa deixar a idade
  clara para o público; a entrada de menores segue a classificação do evento e as regras locais.
- **O Claude sempre faz (fiscalizar e orientar):** se a peça não tem "Proibido para menores de 18
  anos" (ou "+18", "entrada só com documento"), **coloca o aviso e manda para a Central pedir
  autorização** antes de seguir. Não publica sem o aviso e não tira peça do ar por conta própria.
- **Sugestão:** "+18 · entrada com documento com foto"; anúncio pago segmentado para 18+;
  ninguém com aparência de menor nas fotos.

## SE a peça tem influenciador, parceria paga ou permuta
- **Aviso:** parceria precisa ser identificada para o público.
- **Sugestão:** #publi ou o recurso de parceria paga da própria plataforma.

## SE a peça anuncia preço, "grátis", desconto ou comparação
- **Aviso:** pelo Código de Defesa do Consumidor, o preço anunciado é o preço cobrado, e a
  condição tem que estar clara.
- **Sugestão:** escrever a condição na peça ("válido terça, das 18h às 23h, no salão"); comparar
  com concorrente só com dado verificável.

## SE a ação pede avaliação em troca de algo
- **Aviso:** as regras do Google e de outras plataformas costumam proibir brinde ou desconto em
  troca de avaliação; avaliação pode ser removida e o perfil, penalizado.
- **Sugestão:** pedir avaliação sem contrapartida (roteiro em `modelos/respostas-avaliacao.md`).

## SE a peça usa imagem, música ou marca de terceiros
- **Aviso:** pessoa reconhecível pede autorização de uso de imagem; música e foto precisam de
  licença para uso comercial; marca de terceiros não pode parecer endosso.
- **Sugestão:** foto do dono ou da equipe com autorização, biblioteca liberada (Canva, áudios
  comerciais da plataforma), imagem de banco com licença registrada pelo Sábio.
