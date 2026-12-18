# 🎬 LidySync

![LidySync Logo](docs/assets/img/logo.png)

[![Versão](https://img.shields.io/badge/vers%C3%A3o-3.13.0-facc15?style=flat-square)](./lidysync.user.js)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg?style=flat-square)](./LICENSE)
[![Tampermonkey](https://img.shields.io/badge/Tampermonkey-userscript-00485B?style=flat-square&logo=tampermonkey&logoColor=white)](https://www.tampermonkey.net/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore%20%2B%20Auth-FFCA28?style=flat-square&logo=firebase&logoColor=white)](https://firebase.google.com/)
[![Sem backend próprio](https://img.shields.io/badge/backend-nenhum%20(serverless)-success?style=flat-square)](#-tecnologias)

**LidySync** é um userscript para Tampermonkey que transforma sites de vídeo compatíveis em uma experiência completa de **watch party**: reprodução sincronizada entre várias pessoas, chat em tempo real e um sistema de contas, tudo rodando direto no navegador, sem nenhum servidor próprio por trás.

---

## 📑 Sumário
- [✨ Visão Geral](#-visão-geral)
- [🚀 Funcionalidades](#-funcionalidades)
- [💬 Comandos do Chat](#-comandos-do-chat)
- [🛠️ Tecnologias](#-tecnologias)
- [📦 Instalação](#-instalação)
- [📖 Como Usar](#-como-usar)
- [🏗️ Estrutura do Projeto](#-estrutura-do-projeto)
- [🧪 Testes Automatizados](#-testes-automatizados)
- [🔒 Segurança](#-segurança)
- [🤝 Contribuição](#-contribuição)
- [📄 Licença](#-licença)

---

## ✨ Visão Geral

O LidySync cria salas privadas (com senha) onde várias pessoas assistem ao mesmo vídeo sincronizado enquanto conversam por um chat embutido na própria página, sem precisar sair do site que estão assistindo.

Funciona hoje nos sites abaixo (veja as diretivas `@match` em [`lidysync.loader.user.js`](./lidysync.loader.user.js) para a lista completa e sempre atualizada):

- Prime Video, Disney+, HBO Max / Max, Hulu, Paramount+, Apple TV, Crunchyroll, Peacock, Star+, Globoplay, Discovery+, Pluto TV, Tubi, Plex, Rakuten TV, Mubi
- Qualquer página com um elemento `<video>` HTML5 padrão

> ⚠️ **YouTube e Netflix ainda não são suportados.** Ambos os sites têm bloqueios ativos contra esse tipo de integração.

Tudo isso roda inteiramente no cliente: não há backend próprio, API ou servidor mantido pelo projeto. Toda a sincronização, autenticação e persistência usam o [Firebase](https://firebase.google.com/) (Firestore + Authentication anônimo) diretamente do navegador.

---

## 🚀 Funcionalidades

- 🎥 **Sincronização de vídeo em tempo real** entre todos os membros da sala
- 👑 **Controle de host**: só o host dá play/pause sincronizado, e pode repassar o posto a qualquer momento
- 🔐 **Contas com usuário + PIN**, sem e-mail ou cadastro externo (o PIN nunca é enviado nem guardado em texto puro; veja [Segurança](#-segurança))
- 🏠 **Salas privadas com senha**, lista de salas salvas e convites prontos para compartilhar
- 💬 **Chat em tempo real** com:
  - Emojis, GIFs e imagens
  - Menções (`@usuário`)
  - Respostas (reply) a mensagens específicas
  - Indicador de "digitando..."
  - Marcação de lido / não lido por sala
- 📊 **Enquetes interativas** (`/poll`), com duração configurável e encerramento automático
- 📢 **Anúncios globais administrativos** (`/anuncio`): veja a seção dedicada abaixo
- 🎉 **Modo festa**: efeitos visuais (confete, luzes giratórias, bola de discoteca) e sonoros sincronizados pra toda a sala (`/party1`)
- 🎭 **Modo Teatro**: fixa o chat ao lado do player, integrado ao layout do site
- ⏱️ **Timecodes clicáveis** no chat, pra pular direto pra um momento do vídeo
- 🎨 **Temas** (escuro, claro, vidro/glass) e cor de perfil personalizável
- 🛡️ **Sistema anti-flood** e expulsão de participantes de uma sala (pelo anfitrião, ou por OWNER/DEV em qualquer sala)
- 🔊 **Sons sintetizados via Web Audio API**: nenhum arquivo de áudio externo é baixado ou hospedado

### 📢 Anúncios Globais (`/anuncio`)

Um recurso pensado para a equipe (**MOD**, **DEV** ou **OWNER**) avisar **todos os usuários online no momento**, em qualquer sala ou ainda na tela de login; não é uma mensagem de uma sala específica. Totalmente personalizável:

| Opção | Descrição |
|---|---|
| 🎨 Cor | Cor de destaque do card exibido para todos |
| 🔊 Som | Um entre 5 sons sintetizados (Padrão, Alerta, Sino, Grave ou Nenhum) |
| 🎞️ GIF | Link de imagem/GIF opcional exibido junto ao aviso |
| ⏱️ Tempo de exibição | Fecha sozinho após alguns segundos, ou fica aberto até o usuário clicar em "Entendi" |
| 🗓️ Agendamento | Agende o envio para uma data/hora futura, e acompanhe os agendamentos pendentes em "Ver Agendados" |

Anúncios agendados disparam automaticamente assim que a hora marcada chega e algum membro da equipe está com o app aberto. Como o projeto não tem backend próprio, não existe um "servidor" rodando 24h para isso, então o disparo depende de pelo menos um cliente de staff online.

---

## 💬 Comandos do Chat

| Comando | Quem pode usar | O que faz |
|---|---|---|
| `/timestamp` | Todos | Mostra a data de criação da sala |
| `/poll` | Todos | Cria uma enquete interativa |
| `/endpoll` | Todos | Encerra a enquete ativa |
| `/givehost` | Host da sala | Passa o controle de host para outro membro |
| `/anuncio` | MOD, DEV, OWNER | Cria um aviso global para todos os usuários online |
| `/party1` | DEV, OWNER | Inicia o modo festa na sala |
| `/stopparty1` | DEV, OWNER | Encerra o modo festa |
| `/resetpin` | DEV, OWNER | Redefine o PIN de qualquer usuário que esqueceu o próprio |
| `/ban` | MOD, DEV, OWNER | Bane um usuário (MOD não pode banir DEV/OWNER) |
| `/unban` | MOD, DEV, OWNER | Remove o banimento de um usuário |

---

## 🛠️ Tecnologias

- **JavaScript (ES6+)**, como userscript Tampermonkey, injetado no site de destino
- **Firebase Firestore** para estado em tempo real (salas, mensagens, usuários, enquetes, anúncios)
- **Firebase Authentication** (modo anônimo) para identidade de sessão
- **Firestore Security Rules** como única camada de autorização: não há servidor próprio validando nada
- **Shadow DOM** para isolar a UI do LidySync do CSS/JS do site hospedeiro
- **Web Audio API** para todos os efeitos sonoros (sem arquivos de áudio)
- **Canvas API** para avatares/efeitos visuais

---

## 📦 Instalação

### 1. Instale o Tampermonkey

👉 [Chrome Web Store](https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo)
👉 [Site oficial (outros navegadores)](https://www.tampermonkey.net/)

### 2. Instale o Loader do LidySync

1. Abra o painel do Tampermonkey
2. Clique em **"Create a new script"**
3. Apague o conteúdo padrão e cole o código de [`lidysync.loader.user.js`](./lidysync.loader.user.js)
4. Salve (Ctrl+S)

### 3. Pronto!

Acesse qualquer site compatível (veja [Visão Geral](#-visão-geral)) e o LidySync carrega automaticamente.

✔️ O script se atualiza sozinho a partir do GitHub
✔️ Não é necessário reinstalar a cada nova versão

> 📘 Prefere um passo a passo mais visual? O [site do projeto](https://ofaceoff.github.io/LidySync/guide.html) tem as instruções de instalação explicadas com mais detalhe.

---

## 📖 Como Usar

1. Abra um site com vídeo compatível
2. Aguarde o carregamento do LidySync (ícone flutuante no canto da tela)
3. Crie uma conta (usuário + PIN de pelo menos 6 dígitos) ou entre com uma já existente
4. Crie ou entre em uma sala com senha
5. Compartilhe o nome da sala e a senha com quem for assistir junto
6. Use o chat e sincronize o vídeo: quem é host controla o play/pause para todos

---

## 🏗️ Estrutura do Projeto

```
docs/
 ├── assets/
 │   ├── css/
 │   ├── img/
 │   └── js/
 ├── index.html
 ├── guide.html
 └── 404.html

tests/
 └── firestore.rules.test.mjs

firestore.rules
lidysync.loader.user.js
lidysync.user.js
README.md
LICENSE
```

- **`lidysync.loader.user.js`**: o script que você instala no Tampermonkey; cuida só de carregar e manter atualizada a versão mais recente de `lidysync.user.js` direto do GitHub
- **`lidysync.user.js`**: toda a lógica da aplicação (UI, chat, sincronização, regras de permissão no cliente)
- **`firestore.rules`**: as regras de segurança do Firestore; é a única coisa que realmente impede um cliente malicioso de escrever o que quiser no banco
- **`tests/firestore.rules.test.mjs`**: suíte de testes automatizados que roda `firestore.rules` contra o emulador local do Firestore, cobrindo permissões de cada tag, banimento, limite de taxa e apagar mensagens. Roda sozinha a cada push via GitHub Actions (veja abaixo)

---

## 🧪 Testes Automatizados

As regras de segurança (`firestore.rules`) têm uma suíte de testes própria, rodada contra o emulador do Firestore (nunca contra o banco de produção).

Para rodar localmente:

```bash
npm install
npm test
```

Isso sobe o emulador, roda os 16 testes em `tests/firestore.rules.test.mjs` e desliga o emulador no final. Também existe uma GitHub Action (`.github/workflows/firestore-rules-tests.yml`) que roda essa mesma suíte a cada push em `tests/` ou `package.json`, além de poder ser disparada manualmente pela aba Actions do GitHub.

### Testando mudanças sem commitar a cada ajuste

O loader tem um "modo de testes" embutido, pra você ver o resultado de uma mudança em `lidysync.user.js` sem precisar commitar/dar push a cada ajuste (e sem floodar os outros usuários com o aviso de atualização disponível):

1. Rode um servidor estático na pasta do projeto, por exemplo `python -m http.server 8080`
2. No menu do Tampermonkey (clique no ícone da extensão), ative **"🧪 Ativar modo de testes (local)"**
3. Recarregue a página; o loader passa a carregar `lidysync.user.js` direto do seu servidor local em vez do GitHub
4. Quando terminar, desative o modo de testes pelo mesmo menu

Esse modo é salvo só no seu navegador (nunca afeta outros usuários) e nenhum aviso de atualização é disparado enquanto ele estiver ativo.

## 🔒 Segurança

Como não existe backend próprio, **toda a segurança do projeto depende das [Firestore Security Rules](./firestore.rules)**: o cliente nunca é confiável por si só. Pontos principais:

- PIN de acesso com no mínimo 6 dígitos, sempre hasheado (SHA-256) no próprio dispositivo antes de qualquer escrita, o texto puro nunca é enviado nem armazenado
- Identidade vinculada ao usuário anônimo do Firebase Auth (via um índice reverso `authIndex`), então um cliente não consegue forjar "estar logado como" outra pessoa
- Cada escrita no Firestore é validada campo a campo pelas regras (tamanhos de texto, tipos, listas de valores permitidos, quem pode fazer o quê)
- Ações administrativas (anúncios, encerrar enquete de terceiros, moderação) exigem as tags `MOD`/`DEV`/`OWNER` verificadas no próprio banco, nunca apenas no estado local do cliente
- Sistema anti-flood para conter spam de mensagens

---

## 🤝 Contribuição

Contribuições são bem-vindas:

1. Faça um fork do projeto
2. Crie uma branch (`git checkout -b minha-feature`)
3. Faça suas alterações
4. Abra um Pull Request descrevendo o que mudou e por quê

Quer usar este projeto como base para o seu, ou reaproveitar partes dele? Sem problema nenhum, só pedimos que, por gentileza, dê os créditos ao LidySync original. 🙂

---

## 📄 Licença

Distribuído sob a licença MIT. Veja [`LICENSE`](./LICENSE) para o texto completo.

---

## ⚠️ Aviso

O LidySync não hospeda, distribui, baixa nem altera nenhum conteúdo de vídeo. Ele apenas sincroniza a reprodução entre os navegadores dos usuários e permite que eles conversem enquanto assistem; todo o conteúdo continua vindo direto do serviço de streaming original, sob a conta e autorização de cada usuário.
