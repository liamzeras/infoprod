# Ligar YouTube e TikTok na fila de publicação

Quem faz este passo a passo é o **dono** (ou quem ele indicar), uma vez por conta. O Claude
explica, mas não entra em conta, não abre `segredos/` e não roda o login. Sem isso tudo, a fila
funciona igual: o vídeo aprovado vira um pacote pronto para postar pelo celular.

| Rede | Como sai | Precisa |
|---|---|---|
| YouTube | Sobe pelo canal da casa: privado, não listado ou público. Público com data futura fica **agendado** (o YouTube publica sozinho) | Cliente OAuth do Google + login do dono |
| TikTok | Vai como **rascunho** para a caixa de entrada do app; o dono cola a legenda e posta | App no portal do TikTok + site com termos, privacidade e callback + login do dono |
| Instagram e Facebook | Pacote em `clientes/<casa>/publicacao/pacotes/` (arquivo, legenda, horário) para postar ou agendar no Meta Business Suite | Nada |

## YouTube (uns 15 minutos)

1. Entre em https://console.cloud.google.com com a conta Google **do canal da casa** e crie um
   projeto (ex.: "Central Brasa").
2. Em **APIs e serviços › Biblioteca**, ligue a **YouTube Data API v3**.
3. Em **Tela de consentimento OAuth**: tipo Externo, nome da Central, seu e-mail. Em **Usuários de
   teste**, adicione o e-mail do canal. (Em modo teste, o login vale 7 dias; para não vencer,
   publique o app na mesma tela. Uso só da casa não precisa de verificação do Google.)
4. Em **Credenciais › Criar credenciais › ID do cliente OAuth**, tipo **App para computador**.
   Baixe o JSON.
5. Salve o arquivo baixado como `segredos/youtube-cliente.json` na pasta da Central.
6. Abra o PowerShell na pasta da Central e rode:
   ```
   node ferramentas/publicar.js autorizar youtube
   ```
   O navegador abre; entre na conta do canal e aceite. Pronto: o token fica em `segredos/`.
7. Volte ao Claude e peça "confere o YouTube" (`publicar.js conexao youtube`).

Cota: o YouTube deixa subir uns 6 vídeos por dia por projeto. Se acabar, a fila avisa e o item
continua aprovado para o dia seguinte (a cota volta por volta das 5h).

## TikTok (uns 30 minutos, mais a análise do TikTok)

1. Publique o site de `docs/site-tiktok/` (o TikTok exige termos, privacidade e uma página de
   callback em https):
   - troque `NOME-DA-CENTRAL` pelo nome da casa e `SEU-EMAIL@exemplo.com` e `DATA-DE-HOJE` nos
     arquivos;
   - arraste a pasta em https://app.netlify.com/drop (grátis) e anote o endereço, ex.:
     `https://brasa-central.netlify.app`.
2. Em https://developers.tiktok.com, crie um app com **Login Kit** e **Content Posting API**
   (escopos `user.info.basic` e `video.upload`). Use o endereço do site para termos
   (`/terms.html`), privacidade (`/privacy.html`) e callback (`/callback.html`).
3. Crie `segredos/tiktok-cliente.json` com o que o portal mostra:
   ```json
   { "client_key": "...", "client_secret": "...", "redirect_uri": "https://SEU-SITE/callback.html" }
   ```
4. No PowerShell, na pasta da Central:
   ```
   node ferramentas/publicar.js autorizar tiktok
   ```
   Entre na conta do TikTok da casa e aceite. A página de callback devolve o login para o
   computador (porta 4322).
5. Volte ao Claude e peça "confere o TikTok".

Sem a análise do TikTok, o app já manda rascunhos para a sua própria conta. Postar direto (sem
passar pelo app) exige a análise e não é usado aqui: o dono sempre confere no app antes de postar.

## Segurança

- `segredos/` fica fora do git e não sai da pasta. Não mande esses arquivos por WhatsApp ou e-mail.
- Para desligar: apague o token em `segredos/` e tire o acesso nas configurações da conta
  (Google: myaccount.google.com/permissions; TikTok: Configurações › Segurança › Apps).
- Conta invadida ou post errado no ar: `docs/protocolos.md`.
