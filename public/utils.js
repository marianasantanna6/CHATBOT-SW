const API_BASE = "";

// salva os dados minimos do usuario para manter a sessao no navegador.
function salvarSessao(token, usuario) {
  localStorage.setItem("token", token);
  localStorage.setItem("usuarioNome", usuario.nome);
  localStorage.setItem("usuarioEmail", usuario.email);
}

// limpa os dados locais quando o usuario sai ou perde a autenticacao.
function limparSessao() {
  localStorage.removeItem("token");
  localStorage.removeItem("usuarioNome");
  localStorage.removeItem("usuarioEmail");
}

// le o token atual salvo no navegador.
function obterToken() {
  return localStorage.getItem("token");
}

// mostra mensagens visuais de sucesso ou erro abaixo dos formularios.
function mostrarStatus(elemento, mensagem, tipo) {
  elemento.textContent = mensagem;
  elemento.className = `status-message ${tipo}`;
}

// remove a mensagem visual anterior para evitar confusao na tela.
function limparStatus(elemento) {
  elemento.textContent = "";
  elemento.className = "status-message";
}

// desenha o historico da conversa na tela da landing ou do atendimento.
function renderizarMensagens(container, mensagens) {
  container.innerHTML = "";

  if (!mensagens.length) {
    const vazio = document.createElement("div");
    vazio.className = "message bot";

    const titulo = document.createElement("strong");
    titulo.textContent = "Chatbot";

    vazio.appendChild(titulo);
    vazio.appendChild(
      document.createTextNode(
        "Seu historico ainda esta vazio. Envie sua primeira duvida."
      )
    );

    container.appendChild(vazio);
    return;
  }

  mensagens.forEach((item) => {
    const div = document.createElement("div");
    div.className = `message ${item.remetente === "cliente" ? "user" : "bot"}`;

    const titulo = document.createElement("strong");
    titulo.textContent = item.remetente === "cliente" ? "Cliente" : "Chatbot";

    div.appendChild(titulo);
    div.appendChild(document.createTextNode(item.conteudo));
    container.appendChild(div);
  });

  container.scrollTop = container.scrollHeight;
}

// quando o token expira, a sessao e limpa e o usuario volta para a home.
function tratarFalhaDeAutenticacao(status) {
  if (status === 401) {
    limparSessao();

    setTimeout(() => {
      window.location.href = "/";
    }, 1200);
  }
}

window.AppUtils = {
  API_BASE,
  salvarSessao,
  limparSessao,
  obterToken,
  mostrarStatus,
  limparStatus,
  renderizarMensagens,
  tratarFalhaDeAutenticacao
};
