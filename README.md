
## O projeto

- landing page apresentando o delivery e o chatbot;
- cadastro de usuario com senha criptografada;
- login com token JWT;
- rotas protegidas por middleware;
- envio de mensagens para um chatbot com IA;
- historico salvo no MySQL.

## Estrutura

public/
  index.html
  login.html
  cadastro.html
  atendimento.html
  style.css
  utils.js
  home.js
  login.js
  cadastro.js
  atendimento.js
src/
  server.js
  database/
    conexao.js
  middlewares/
    auth.js
  routes/
    usuarios.js
    mensagens.js
database.sql
README.md
package.json

## Tecnologias usadas

- Node.js
- Express
- MySQL
- JWT
- bcrypt
- Google AI Studio / Gemini API
- HTML, CSS e JavaScript puro

## Como rodar

Depois de instalar as dependencias e configurar o banco:

```bash
npm run dev
```

O sistema vai abrir em:

```text
http://localhost:3000
```


## Rotas principais

### Usuarios

- `POST /usuarios/cadastro`
- `POST /usuarios/login`

### Mensagens

- `POST /mensagens/enviar` - protegida por token
- `GET /mensagens/historico` - protegida por token

## Regras do chatbot

O chatbot usa a Gemini API para gerar respostas com base em um prompt simples no backend. O sistema envia para a IA:

- o nome do usuario logado;
- o historico recente da conversa;
- informacoes fixas do delivery, como horario, pagamento e cardapio;
- a orientacao para responder em portugues, de forma curta e objetiva.

Se o modelo principal estiver com muita demanda, o sistema tenta automaticamente o modelo configurado em `GEMINI_FALLBACK_MODEL`.
Se a Gemini estiver indisponivel ou a chave nao estiver configurada, o sistema ainda responde usando uma logica local simples por palavras-chave.

## Tratamento de erros

O sistema retorna mensagens amigaveis para os casos abaixo:

- campos vazios no cadastro e no login;
- e-mail ja cadastrado;
- usuario nao cadastrado;
- senha incorreta;
- token ausente, invalido ou expirado;
- mensagem vazia;
- chave da Gemini API nao configurada;
- erro interno do servidor.



1. `src/server.js`
   - inicia o Express;
   - libera JSON;
   - serve as paginas HTML;
   - conecta as rotas de usuarios e mensagens.

2. `src/database/conexao.js`
   - cria a conexao com o MySQL usando `mysql2/promise`.

3. `src/routes/usuarios.js`
   - faz o cadastro;
   - verifica se o e-mail ja existe;
   - criptografa a senha com `bcrypt`;
   - faz o login e gera o token JWT.

4. `src/middlewares/auth.js`
   - verifica se o token foi enviado;
   - valida o JWT enviado no header;
   - libera o acesso as rotas protegidas.

5. `src/routes/mensagens.js`
   - recebe a mensagem do cliente;
   - cria ou reaproveita um atendimento;
   - salva a mensagem no banco;
   - envia o historico recente para a Gemini API;
   - recebe a resposta da IA;
   - retorna o historico.

6. `public/utils.js`
   - guarda funcoes reaproveitadas no frontend;
   - salva e limpa a sessao local;
   - renderiza o historico de mensagens.

7. `public/home.js`
   - controla a landing page;
   - abre e fecha a caixinha do chatbot;
   - faz login, cadastro e envio de mensagens pela home.

8. `public/login.js`, `public/cadastro.js` e `public/atendimento.js`
   - cada arquivo cuida apenas da sua propria pagina;
   - isso deixa o projeto mais organizado e facil de explicar.

## Observacoes importantes

- A pagina de atendimento verifica se existe token no navegador. Sem login, o usuario e redirecionado para a tela de login.
- As rotas de mensagens sao protegidas por JWT, entao apenas usuarios autenticados conseguem conversar com o chatbot.
- Com `GEMINI_API_KEY` configurada, o chatbot usa a Gemini API; sem ela, ainda responde com uma logica local simples.
