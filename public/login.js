const { API_BASE, salvarSessao, mostrarStatus, limparStatus } = window.AppUtils;

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("login-form");
  const status = document.getElementById("login-status");

  // esta pagina cuida somente do login do cliente.
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    limparStatus(status);

    const email = document.getElementById("login-email").value.trim();
    const senha = document.getElementById("login-senha").value.trim();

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
        mostrarStatus(status, data.mensagem, "error");
        return;
      }

      salvarSessao(data.token, data.usuario);
      sessionStorage.setItem("abrirChatbot", "1");
      mostrarStatus(status, data.mensagem, "success");

      setTimeout(() => {
        window.location.href = "/";
      }, 800);
    } catch (error) {
      mostrarStatus(status, "Não foi possível fazer login agora.", "error");
    }
  });
});
