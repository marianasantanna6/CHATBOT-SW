const mysql = require("mysql2/promise");
const dotenv = require("dotenv");

// le as configuracoes do banco no arquivo .env.
dotenv.config();

// O pool cria e reutiliza conexoes com o MySQL.
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "fastfood_express",
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// exporta a conexao para ser usada nas rotas.
module.exports = pool;
