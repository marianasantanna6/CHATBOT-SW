const express = require("express");

const conexao = require("../database/conexao");
const auth = require("../middlewares/auth");

const router = express.Router();

// Todas as rotas deste arquivo exigem usuario logado.
router.use(auth);

// Recebe a mensagem do cliente, salva no banco e gera uma resposta do bot.
router.post("/enviar", async (req, res) => {
  const { mensagem } = req.body;

  if (!mensagem || !mensagem.trim()) {
    return res.status(400).json({
      mensagem: "Digite uma mensagem para falar com o chatbot."
    });
  }

  try {
    // Cada usuario conversa dentro de um atendimento.
    const atendimentoId = await buscarOuCriarAtendimento(req.usuario.id);

    // Primeiro salva a fala do cliente no historico.
    await conexao.execute(
      "INSERT INTO mensagens (atendimento_id, remetente, conteudo) VALUES (?, ?, ?)",
      [atendimentoId, "cliente", mensagem.trim()]
    );

    // Depois monta o contexto e pede a resposta da IA.
    const historicoRecente = await buscarHistoricoRecente(atendimentoId);
    const respostaBot = await gerarRespostaBotComIA(
      historicoRecente,
      req.usuario.nome,
      mensagem.trim()
    );

    await conexao.execute(
      "INSERT INTO mensagens (atendimento_id, remetente, conteudo) VALUES (?, ?, ?)",
      [atendimentoId, "bot", respostaBot]
    );

    // No final devolve o historico completo do usuario.
    const historico = await buscarHistorico(req.usuario.id);

    return res.status(201).json({
      mensagem: "Atendimento registrado com sucesso.",
      resposta: respostaBot,
      mensagens: historico
    });
  } catch (error) {
    console.error("Erro ao enviar mensagem:", error);
    return res.status(error.statusCode || 500).json({
      mensagem: error.userMessage || "Erro interno ao registrar a mensagem."
    });
  }
});

// Retorna todas as mensagens do usuario logado.
router.get("/historico", async (req, res) => {
  try {
    const historico = await buscarHistorico(req.usuario.id);

    return res.json({
      historico
    });
  } catch (error) {
    console.error("Erro ao buscar historico:", error);
    return res.status(500).json({
      mensagem: "Erro interno ao buscar o historico."
    });
  }
});

// Reaproveita o ultimo atendimento aberto do usuario ou cria um novo.
async function buscarOuCriarAtendimento(usuarioId) {
  const [atendimentos] = await conexao.execute(
    "SELECT id FROM atendimentos WHERE usuario_id = ? ORDER BY criado_em DESC LIMIT 1",
    [usuarioId]
  );

  if (atendimentos.length > 0) {
    return atendimentos[0].id;
  }

  const [resultado] = await conexao.execute(
    "INSERT INTO atendimentos (usuario_id, assunto, status) VALUES (?, ?, ?)",
    [usuarioId, "Atendimento inicial pelo chatbot", "aberto"]
  );

  return resultado.insertId;
}

// Busca o historico completo para mostrar no frontend.
async function buscarHistorico(usuarioId) {
  const [historico] = await conexao.execute(
    `SELECT
      mensagens.id,
      mensagens.remetente,
      mensagens.conteudo,
      mensagens.criado_em
    FROM mensagens
    INNER JOIN atendimentos ON atendimentos.id = mensagens.atendimento_id
    WHERE atendimentos.usuario_id = ?
    ORDER BY mensagens.criado_em ASC, mensagens.id ASC`,
    [usuarioId]
  );

  return historico;
}

// Busca so as ultimas mensagens para mandar um contexto curto para a IA.
async function buscarHistoricoRecente(atendimentoId) {
  const [historico] = await conexao.execute(
    `SELECT remetente, conteudo
    FROM mensagens
    WHERE atendimento_id = ?
    ORDER BY criado_em DESC, id DESC
    LIMIT 6`,
    [atendimentoId]
  );

  return historico.reverse();
}

// Tenta usar a Gemini API e, se falhar, usa uma resposta local simples.
async function gerarRespostaBotComIA(historicoRecente, usuarioNome, mensagemAtual) {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  const modeloPrincipal = process.env.GEMINI_MODEL || "gemini-3.5-flash";
  const modeloFallback =
    process.env.GEMINI_FALLBACK_MODEL || "gemini-2.5-flash-lite";

  if (!apiKey) {
    return gerarRespostaBotLocal(mensagemAtual);
  }

  // Este prompt explica para a IA como o bot do delivery deve se comportar.
  const prompt = montarPromptDoChatbot(historicoRecente, usuarioNome);

  try {
    return await chamarGemini(apiKey, modeloPrincipal, prompt);
  } catch (error) {
    const podeTentarFallback =
      modeloFallback &&
      modeloFallback !== modeloPrincipal &&
      (error.statusCode === 429 ||
        error.statusCode === 503 ||
        error.userMessage
          ?.toLowerCase()
          .includes("experiencing high demand"));

    if (podeTentarFallback) {
      try {
        return await chamarGemini(apiKey, modeloFallback, prompt);
      } catch (fallbackError) {
        console.error("Gemini indisponivel. Usando fallback local:", fallbackError);
        return gerarRespostaBotLocal(mensagemAtual);
      }
    }

    console.error("Falha na Gemini. Usando fallback local:", error);
    return gerarRespostaBotLocal(mensagemAtual);
  }
}

// Junta dados fixos do delivery com o historico recente da conversa.
function montarPromptDoChatbot(historicoRecente, usuarioNome) {
  const historicoFormatado = historicoRecente
    .map((item) => {
      const autor = item.remetente === "cliente" ? "Cliente" : "Chatbot";
      return `${autor}: ${item.conteudo}`;
    })
    .join("\n");

  return `
Cliente logado: ${usuarioNome || "Cliente"}

Informacoes do delivery FastFood Express:
- Horario de atendimento: todos os dias, das 18h as 23h.
- Formas de pagamento: Pix, cartao de credito, cartao de debito e dinheiro.
- Cardapio principal: hamburgueres, pizzas, combos, batatas, bebidas e sobremesas.
- Para acompanhar pedido, oriente o cliente a informar ou consultar o numero do pedido.
- Para atraso, peca desculpas e diga que a equipe vai verificar.
- Para cancelamento, solicite numero do pedido e motivo.

Historico recente:
${historicoFormatado || "Sem historico anterior."}

Responda em portugues do Brasil, de forma curta, educada e objetiva, com no maximo 3 frases.
Se a pergunta fugir do contexto do delivery, diga que registrou a duvida e que a equipe pode continuar o atendimento.
  `.trim();
}

// A resposta da Gemini vem em partes; aqui elas sao unidas em um texto so.
function extrairTextoGemini(data) {
  const partes =
    data.candidates?.[0]?.content?.parts?.map((parte) => parte.text || "") || [];

  return partes.join(" ").trim();
}

// Este e o plano B: um bot local por palavras-chave.
function gerarRespostaBotLocal(mensagem) {
  const texto = normalizarTexto(mensagem);

  if (texto.includes("pedido") || texto.includes("entrega")) {
    return "Para acompanhar seu pedido, informe o numero do pedido para que a equipe possa verificar o andamento da entrega.";
  }

  if (
    texto.includes("pagamento") ||
    texto.includes("pix") ||
    texto.includes("cartao")
  ) {
    return "Aceitamos Pix, cartao de credito, cartao de debito e dinheiro na entrega.";
  }

  if (texto.includes("atraso") || texto.includes("demorando")) {
    return "Sentimos muito pela demora. Vamos verificar seu pedido com a equipe de entrega.";
  }

  if (texto.includes("cancelar") || texto.includes("cancelamento")) {
    return "Para cancelar, informe o numero do pedido e o motivo para que a equipe possa analisar.";
  }

  if (texto.includes("horario") || texto.includes("funcionamento")) {
    return "Nosso delivery funciona todos os dias, das 18h as 23h.";
  }

  if (
    texto.includes("cardapio") ||
    texto.includes("lanche") ||
    texto.includes("pizza")
  ) {
    return "Nosso cardapio tem hamburgueres, pizzas, combos, batatas, bebidas e sobremesas.";
  }

  return "Sua duvida foi registrada com sucesso. Se precisar, a equipe pode continuar o atendimento.";
}

// Remove acentos e padroniza o texto para facilitar as comparacoes.
function normalizarTexto(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

// Faz a chamada HTTP para a API do Google AI Studio.
async function chamarGemini(apiKey, modelo, prompt) {
  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      system_instruction: {
        parts: [
          {
            text: "Voce e o chatbot oficial do delivery FastFood Express."
          }
        ]
      },
      contents: [
        {
          parts: [
            {
              text: prompt
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.5,
        maxOutputTokens: 220
      }
    })
  });

  const data = await response.json();

  if (!response.ok) {
    const erro = new Error("Falha ao chamar a API Gemini.");
    erro.statusCode = response.status;
    erro.userMessage =
      data.error?.message ||
      "Nao foi possivel obter resposta da IA no momento.";
    throw erro;
  }

  const texto = extrairTextoGemini(data);

  if (!texto) {
    const erro = new Error("A API Gemini nao retornou texto.");
    erro.statusCode = 502;
    erro.userMessage =
      "A IA nao retornou uma resposta valida para esta mensagem.";
    throw erro;
  }

  return texto;
}

module.exports = router;
