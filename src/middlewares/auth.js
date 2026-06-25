const jwt = require("jsonwebtoken");

// protege rotas que exigem login.
function auth(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return res.status(401).json({
      mensagem: "Token ausente. Faca login para acessar o atendimento."
    });
  }

  const [tipo, token] = authorization.split(" ");

  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({
      mensagem: "Token invalido. Envie o token no formato Bearer."
    });
  }

  try {
    // se o token for valido, os dados do usuario ficam no req.usuario.
    req.usuario = validarToken(token);
    next();
  } catch (error) {
    return res.status(401).json({
      mensagem: "Token invalido ou expirado. Faca login novamente."
    });
  }
}

// centraliza a validacao do JWT em uma funcao separada.
function validarToken(token) {
  return jwt.verify(
    token,
    process.env.JWT_SECRET || "fastfood_express_secreto"
  );
}

module.exports = auth;
