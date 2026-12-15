# Suporte

**Como o suporte fala:** respeito máximo, mesmo com a pessoa irritada. Sem jargão, sem culpar o
operador, sempre dizendo o próximo passo.

## Antes de chamar uma pessoa: o formulário

O Claude tenta resolver aqui primeiro. Se não der, monta este formulário com o operador (o que
souber, ele mesmo preenche lendo o espaço) e só então encaminha:

```text
SUPORTE · <data>
Casa / agência: <nome>            Operador: <nome>
Versão do plugin: <dados/agencia.json → versao_modulo>
O que estava tentando fazer: <uma frase>
O que aconteceu: <uma frase + mensagem de erro exata>
O que já tentou: <lista curta>
Prints ou arquivos: <caminhos em inbox/>
Urgência: baixa | média | alta
```

Nunca colocar no formulário senha, chave, dado de cliente da casa ou print com dado de pagamento.

## Failsafe: atendimento humano urgente

Vai **direto**, sem formulário longo (só casa, operador e uma frase), quando houver:
- crise pública em andamento;
- dinheiro sendo gasto errado agora (verba, cobrança);
- dado de cliente vazado ou conta invadida;
- o plugin fazendo algo que o operador não autorizou.

Contato do suporte: **[a definir pelo time antes do lançamento]**.

## Reembolso e garantia (o que dizer)

- **7 dias para experimentar e desistir**, com reembolso integral, sem precisar justificar
  (direito de arrependimento, CDC art. 49). Perguntar o motivo só para aprender.
- **90 dias de garantia** contra defeito do produto.
- Pedido de reembolso: encaminhar ao suporte com o formulário acima (urgência média).
