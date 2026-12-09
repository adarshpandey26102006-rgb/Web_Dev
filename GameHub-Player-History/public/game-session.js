(() => {
  const badge = document.getElementById("userBadge");
  const logout = document.getElementById("logoutBtn");

  fetch("/api/auth/me", { credentials: "same-origin" })
    .then(response => response.json())
    .then(({ user }) => {
      if (!user) {
        window.location.replace("/");
        return;
      }
      badge.hidden = false;
      badge.textContent = `Hi, ${user.name}`;
    })
    .catch(() => window.location.replace("/"));

  logout.addEventListener("click", async () => {
    logout.disabled = true;
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: "{}"
      });
      window.location.replace("/");
    } catch {
      logout.disabled = false;
      alert("Logout failed. Please try again.");
    }
  });
})();
