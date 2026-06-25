const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const conexao = require("../database/conexao");

const router = express.Router();

// Cadastra um novo usuario no banco.
router.post("/cadastro", async (req, res) => {
  const { nome, email, senha } = req.body;

  // Primeiro valida se o formulario veio completo.
  if (!nome || !email || !senha) {
    return res.status(400).json({
      mensagem: "Preencha nome, e-mail e senha para realizar o cadastro."
    });
  }

  try {
    // Verifica se o e-mail ja existe antes de criar outro usuario.
    const [usuarios] = await conexao.execute(
      "SELECT id FROM usuarios WHERE email = ?",
      [email]
    );

    if (usuarios.length > 0) {
      return res.status(409).json({
        mensagem: "Este e-mail ja esta cadastrado."
      });
    }

    // A senha nunca deve ser salva em texto puro no banco.
    const senhaCriptografada = await bcrypt.hash(senha, 10);

    await conexao.execute(
      "INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)",
      [nome, email, senhaCriptografada]
    );

    return res.status(201).json({
      mensagem: "Cadastro realizado com sucesso."
    });
  } catch (error) {
    console.error("Erro ao cadastrar usuario:", error);
    return res.status(500).json({
      mensagem: "Erro interno ao cadastrar usuario."
    });
  }
});

// Faz login e devolve o token que sera usado nas rotas protegidas.
router.post("/login", async (req, res) => {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({
      mensagem: "Preencha e-mail e senha para fazer login."
    });
  }

  try {
    // Busca o usuario pelo e-mail informado.
    const [usuarios] = await conexao.execute(
      "SELECT id, nome, email, senha FROM usuarios WHERE email = ?",
      [email]
    );

    if (usuarios.length === 0) {
      return res.status(404).json({
        mensagem: "Usuario nao cadastrado."
      });
    }

    const usuario = usuarios[0];

    // Compara a senha digitada com a senha criptografada do banco.
    const senhaValida = await bcrypt.compare(senha, usuario.senha);

    if (!senhaValida) {
      return res.status(401).json({
        mensagem: "Senha incorreta."
      });
    }

    // O token identifica o usuario nas rotas protegidas.
    const token = jwt.sign(
      {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email
      },
      process.env.JWT_SECRET || "fastfood_express_secreto",
      { expiresIn: "1d" }
    );

    return res.json({
      mensagem: "Login realizado com sucesso.",
      token,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email
      }
    });
  } catch (error) {
    console.error("Erro ao fazer login:", error);
    return res.status(500).json({
      mensagem: "Erro interno ao fazer login."
    });
  }
});

module.exports = router;
