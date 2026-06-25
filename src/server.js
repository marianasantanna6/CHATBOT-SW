const express = require("express");
const path = require("path");
const dotenv = require("dotenv");

const usuariosRoutes = require("./routes/usuarios");
const mensagensRoutes = require("./routes/mensagens");

// carrega as variaveis do arquivo .env para dentro do process.env.
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const publicPath = path.join(__dirname, "..", "public");

// permite receber JSON, formularios e arquivos estaticos do frontend.
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(publicPath));

// rotas que entregam as paginas HTML do projeto.
app.get("/", (req, res) => {
  res.sendFile(path.join(publicPath, "index.html"));
});

app.get("/login", (req, res) => {
  res.sendFile(path.join(publicPath, "login.html"));
});

app.get("/cadastro", (req, res) => {
  res.sendFile(path.join(publicPath, "cadastro.html"));
});

app.get("/atendimento", (req, res) => {
  res.sendFile(path.join(publicPath, "atendimento.html"));
});

// backend separa as rotas por assunto.
app.use("/usuarios", usuariosRoutes);
app.use("/mensagens", mensagensRoutes);

// se nenhuma rota responder, cai neste retorno padrao.
app.use((req, res) => {
  res.status(404).json({ mensagem: "Rota nao encontrada." });
});

// inicia o servidor na porta configurada.
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
