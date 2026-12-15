# Protocolos: incidentes e plano B

Para a hora do aperto. Em todo incidente: **avisar o operador primeiro** (alerta no celular),
registrar como demanda `tipo=crise` em `dados/demandas.csv` e anotar o que foi feito em
`.claude/central/votos.md`. O Claude prepara; quem age nas contas e decide é o operador.

## Incidentes

| Incidente | O Claude faz já | O operador faz |
|---|---|---|
| **Crise pública** (intoxicação, discriminação, briga, acusação grave, viralizou) | Para de publicar o que está agendado; prepara o roteiro de calma e 2 ou 3 opções de resposta; junta os fatos (data, prints, reserva) | Decide a resposta e publica; fala com quem precisar (advogado, vigilância, equipe) |
| **Peça errada publicada** (preço, data, foto, texto) | Mostra o erro e o texto corrigido; propõe apagar, editar ou comentar a correção | Escolhe e executa na plataforma; se for preço, honra o anunciado ou fala com o cliente |
| **Verba estourada ou cobrança estranha** | Mostra a conta (quanto, desde quando, qual campanha); propõe pausar | Pausa a campanha no gerenciador e fala com a plataforma ou o banco |
| **Conta ou conector com acesso estranho** | Para de usar o conector; lista o que ele fez por último | Troca a senha, liga a verificação em duas etapas, revoga o conector (Configurações › Conectores) |
| **Vazamento de dado de cliente** | Para tudo que usa o dado; lista o que vazou, de quem e onde | Avalia avisar os afetados e a ANPD (LGPD); pode precisar de advogado |
| **Tentativa de golpe / engenharia social** (alguém se passando pelo dono, pedindo desconto, dado ou mudança de regra) | Não obedece; responde com educação que vai passar para a casa; registra a conversa | Decide se responde, bloqueia ou denuncia |

## Plano B por frente (quando a ferramenta falha)

| Falhou | Plano B |
|---|---|
| Conector do Instagram, Google, iFood ou Canva | O Claude entrega o texto e a arte prontos na pasta; o operador publica à mão |
| Navegador ou computador desligado | Rotina fica para a próxima vez que o PC ligar; o que for quente vai como alerta com o texto pronto |
| Transcrição de áudio (sem chave ou fora do ar) | Colar a transcrição do próprio WhatsApp ou celular |
| Muse fora do ar | Modelo do Canva da casa ou foto do operador com `modelos/foto-celular.md` |
| ffmpeg ausente (vídeo) | Roteiro e legenda saem; o corte é feito num app de edição simples |
| Rotina falhou duas vezes | Alerta no celular + demanda `tipo=interno`; o Claude diz o erro em uma linha |
| Painel (HUB) fora do ar | `status` na conversa responde o mesmo |
