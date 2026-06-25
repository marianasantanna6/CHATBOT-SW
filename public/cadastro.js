const { API_BASE, mostrarStatus, limparStatus } = window.AppUtils;

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("cadastro-form");
  const status = document.getElementById("cadastro-status");

  // Esta pagina cuida somente do cadastro do novo cliente.
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    limparStatus(status);

    const nome = document.getElementById("cadastro-nome").value.trim();
    const email = document.getElementById("cadastro-email").value.trim();
    const senha = document.getElementById("cadastro-senha").value.trim();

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
        mostrarStatus(status, data.mensagem, "error");
        return;
      }

      sessionStorage.setItem("abrirChatbot", "1");
      sessionStorage.setItem("chatbotAba", "login");
      mostrarStatus(status, data.mensagem, "success");
      form.reset();

      setTimeout(() => {
        window.location.href = "/";
      }, 1000);
    } catch (error) {
      mostrarStatus(status, "Nao foi possivel cadastrar agora.", "error");
    }
  });
});
