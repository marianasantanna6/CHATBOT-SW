const {
  API_BASE,
  salvarSessao,
  limparSessao,
  obterToken,
  mostrarStatus,
  limparStatus,
  renderizarMensagens
} = window.AppUtils;

document.addEventListener("DOMContentLoaded", () => {
  iniciarLandingComChatbot();
});

function iniciarLandingComChatbot() {
  const widget = document.getElementById("chat-widget");
  const chatToggle = document.getElementById("chat-toggle");
  const closeButton = document.getElementById("chat-close");
  const openButtons = document.querySelectorAll(".js-open-chat");
  const authView = document.getElementById("chat-auth-view");
  const conversationView = document.getElementById("chat-conversation-view");
  const loginForm = document.getElementById("widget-login-form");
  const cadastroForm = document.getElementById("widget-cadastro-form");
  const authStatus = document.getElementById("widget-auth-status");
  const chatForm = document.getElementById("widget-chat-form");
  const chatStatus = document.getElementById("widget-chat-status");
  const messagesList = document.getElementById("widget-messages");
  const userLabel = document.getElementById("widget-user");
  const logoutButton = document.getElementById("widget-logout");
  const authTabs = document.querySelectorAll("[data-auth-tab]");
  const loginEmailInput = document.getElementById("widget-login-email");
  const loginSenhaInput = document.getElementById("widget-login-senha");
  const cadastroNomeInput = document.getElementById("widget-cadastro-nome");
  const cadastroEmailInput = document.getElementById("widget-cadastro-email");
  const cadastroSenhaInput = document.getElementById("widget-cadastro-senha");
  const widgetMessageInput = document.getElementById("widget-message");

  // Abre o chatbot a partir dos botoes espalhados pela landing.
  openButtons.forEach((button) => {
    button.addEventListener("click", abrirChat);
  });

  // O botao flutuante alterna entre abrir e fechar a caixinha.
  chatToggle.addEventListener("click", () => {
    if (widget.classList.contains("is-open")) {
      fecharChat();
      return;
    }

    abrirChat();
  });

  closeButton.addEventListener("click", fecharChat);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      fecharChat();
    }
  });

  // Alterna entre a aba de login e a aba de cadastro dentro do widget.
  authTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      alternarAbaAuth(tab.dataset.authTab);
    });
  });

  // Faz o login direto no chatbot sem sair da landing page.
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    limparStatus(authStatus);

    const email = loginEmailInput.value.trim();
    const senha = loginSenhaInput.value.trim();

    try {
      const response = await fetch(`${API_BASE}/usuarios/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, senha })
      });

      const data = await response.json();

      if (!response.ok) {
        mostrarStatus(authStatus, data.mensagem, "error");
        return;
      }

      salvarSessao(data.token, data.usuario);
      mostrarStatus(authStatus, data.mensagem, "success");
      mostrarAreaDeConversa();
      await carregarHistoricoDaLanding();
      loginForm.reset();
      widgetMessageInput.focus();
    } catch (error) {
      mostrarStatus(authStatus, "Nao foi possivel fazer login agora.", "error");
    }
  });

  // Faz o cadastro do novo cliente pelo proprio widget.
  cadastroForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    limparStatus(authStatus);

    const nome = cadastroNomeInput.value.trim();
    const email = cadastroEmailInput.value.trim();
    const senha = cadastroSenhaInput.value.trim();

    try {
      const response = await fetch(`${API_BASE}/usuarios/cadastro`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ nome, email, senha })
      });

      const data = await response.json();

      if (!response.ok) {
        mostrarStatus(authStatus, data.mensagem, "error");
        return;
      }

      mostrarStatus(authStatus, `${data.mensagem} Agora faca login.`, "success");
      cadastroForm.reset();
      loginEmailInput.value = email;
      alternarAbaAuth("login");
      loginSenhaInput.focus();
    } catch (error) {
      mostrarStatus(authStatus, "Nao foi possivel cadastrar agora.", "error");
    }
  });

  // Envia a mensagem para o backend e atualiza a conversa.
  chatForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    limparStatus(chatStatus);

    const mensagem = widgetMessageInput.value.trim();
    const token = obterToken();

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
        if (response.status === 401) {
          limparSessao();
          mostrarAreaDeAutenticacao();
        }

        mostrarStatus(chatStatus, data.mensagem, "error");
        return;
      }

      widgetMessageInput.value = "";
      mostrarStatus(chatStatus, "Mensagem enviada com sucesso.", "success");
      renderizarMensagens(messagesList, data.mensagens);
    } catch (error) {
      mostrarStatus(chatStatus, "Nao foi possivel enviar a mensagem agora.", "error");
    }
  });

  // O logout local remove os dados da sessao e volta para a tela de login.
  logoutButton.addEventListener("click", () => {
    limparSessao();
    mostrarAreaDeAutenticacao();
    alternarAbaAuth("login");
    limparStatus(chatStatus);
    messagesList.innerHTML = "";
  });

  // Quando a pagina volta do login ou cadastro, reabre o widget automaticamente.
  if (sessionStorage.getItem("abrirChatbot") === "1") {
    abrirChat();
    sessionStorage.removeItem("abrirChatbot");
  }

  const abaInicial = sessionStorage.getItem("chatbotAba");

  if (abaInicial) {
    alternarAbaAuth(abaInicial);
    sessionStorage.removeItem("chatbotAba");
  } else {
    alternarAbaAuth("login");
  }

  if (obterToken()) {
    mostrarAreaDeConversa();
    carregarHistoricoDaLanding();
  } else {
    mostrarAreaDeAutenticacao();
  }

  function abrirChat() {
    widget.classList.add("is-open");
    widget.setAttribute("aria-hidden", "false");
  }

  function fecharChat() {
    widget.classList.remove("is-open");
    widget.setAttribute("aria-hidden", "true");
  }

  function alternarAbaAuth(aba) {
    authTabs.forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.authTab === aba);
    });

    loginForm.classList.toggle("is-hidden", aba !== "login");
    cadastroForm.classList.toggle("is-hidden", aba !== "cadastro");
  }

  function mostrarAreaDeAutenticacao() {
    authView.classList.remove("is-hidden");
    conversationView.classList.add("is-hidden");
    limparStatus(chatStatus);
  }

  function mostrarAreaDeConversa() {
    const usuarioNome = localStorage.getItem("usuarioNome");
    const usuarioEmail = localStorage.getItem("usuarioEmail");

    authView.classList.add("is-hidden");
    conversationView.classList.remove("is-hidden");
    userLabel.textContent = `Logado como ${usuarioNome || "Cliente"} (${usuarioEmail || "sem e-mail"})`;
    limparStatus(authStatus);
  }

  // Busca as mensagens antigas do cliente para continuar a conversa.
  async function carregarHistoricoDaLanding() {
    try {
      const response = await fetch(`${API_BASE}/mensagens/historico`, {
        headers: {
          Authorization: `Bearer ${obterToken()}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          limparSessao();
          mostrarAreaDeAutenticacao();
        }

        mostrarStatus(chatStatus, data.mensagem, "error");
        return;
      }

      renderizarMensagens(messagesList, data.historico);
    } catch (error) {
      mostrarStatus(
        chatStatus,
        "Nao foi possivel carregar o historico de mensagens.",
        "error"
      );
    }
  }
}
