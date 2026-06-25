const {
  API_BASE,
  limparSessao,
  obterToken,
  mostrarStatus,
  limparStatus,
  renderizarMensagens,
  tratarFalhaDeAutenticacao
} = window.AppUtils;

document.addEventListener("DOMContentLoaded", () => {
  iniciarAtendimento();
});

async function iniciarAtendimento() {
  const token = obterToken();
  const usuarioNome = localStorage.getItem("usuarioNome");
  const usuarioEmail = localStorage.getItem("usuarioEmail");
  const usuarioLogado = document.getElementById("usuario-logado");
  const chatForm = document.getElementById("chat-form");
  const chatStatus = document.getElementById("chat-status");
  const mensagensLista = document.getElementById("mensagens-lista");
  const logoutBtn = document.getElementById("logout-btn");
  const mensagemInput = document.getElementById("mensagem");

  // a pagina de atendimento so funciona para quem ja fez login.
  if (!token) {
    alert("Voce precisa fazer login para acessar o atendimento.");
    window.location.href = "/";
    return;
  }

  usuarioLogado.textContent = `Usuario logado: ${usuarioNome || "Cliente"} (${usuarioEmail || "sem e-mail"})`;

  // o botao sair apaga a sessao local e retorna para a home.
  logoutBtn.addEventListener("click", () => {
    limparSessao();
    window.location.href = "/";
  });

  await carregarHistorico();

  // envia a nova mensagem do cliente para o backend protegido por JWT.
  chatForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    limparStatus(chatStatus);

    const mensagem = mensagemInput.value.trim();

    try {
      const response = await fetch(`${API_BASE}/mensagens/enviar`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ mensagem })
      });

      const data = await response.json();

      if (!response.ok) {
        tratarFalhaDeAutenticacao(response.status);
        mostrarStatus(chatStatus, data.mensagem, "error");
        return;
      }

      mensagemInput.value = "";
      mostrarStatus(chatStatus, "Mensagem enviada com sucesso.", "success");
      renderizarMensagens(mensagensLista, data.mensagens);
    } catch (error) {
      mostrarStatus(chatStatus, "Nao foi possivel enviar a mensagem agora.", "error");
    }
  });

  // carrega o histórico salvo do usuario autenticado.
  async function carregarHistorico() {
    try {
      const response = await fetch(`${API_BASE}/mensagens/historico`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        tratarFalhaDeAutenticacao(response.status);
        mostrarStatus(chatStatus, data.mensagem, "error");
        return;
      }

      renderizarMensagens(mensagensLista, data.historico);
    } catch (error) {
      mostrarStatus(
        chatStatus,
        "Não foi possível carregar o histórico de mensagens.",
        "error"
      );
    }
  }
}
