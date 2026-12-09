(() => {
  const form = document.getElementById("authForm");
  const title = document.getElementById("authTitle");
  const subtitle = document.getElementById("authSubtitle");
  const submit = document.getElementById("authSubmit");
  const nameLabel = document.getElementById("nameLabel");
  const nameInput = document.getElementById("authName");
  const emailInput = document.getElementById("authEmail");
  const passwordInput = document.getElementById("authPassword");
  const message = document.getElementById("authMessage");
  const loginTab = document.getElementById("showLogin");
  const signupTab = document.getElementById("showSignup");
  let mode = "login";

  function setMessage(text, isError = false) {
    message.textContent = text;
    message.classList.toggle("error", isError);
  }

  function setMode(nextMode) {
    mode = nextMode;
    const signup = mode === "signup";
    title.textContent = signup ? "Create your account" : "Welcome back!";
    subtitle.textContent = signup ? "Create an account to enter GameHub." : "Login to continue to your games.";
    submit.textContent = signup ? "Create account" : "Login";
    nameLabel.hidden = !signup;
    nameInput.required = signup;
    passwordInput.autocomplete = signup ? "new-password" : "current-password";
    loginTab.classList.toggle("active", !signup);
    signupTab.classList.toggle("active", signup);
    setMessage("");
  }

  async function api(url, options = {}) {
    const response = await fetch(url, {
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      ...options
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Something went wrong.");
    return data;
  }

  loginTab.addEventListener("click", () => setMode("login"));
  signupTab.addEventListener("click", () => setMode("signup"));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    submit.disabled = true;
    setMessage(mode === "signup" ? "Creating account..." : "Logging in...");
    try {
      const payload = { email: emailInput.value.trim(), password: passwordInput.value };
      if (mode === "signup") payload.name = nameInput.value.trim();
      await api(`/api/auth/${mode}`, { method: "POST", body: JSON.stringify(payload) });
      window.location.assign("/game");
    } catch (error) {
      setMessage(error.message, true);
    } finally {
      submit.disabled = false;
    }
  });

  api("/api/auth/me").then(({ user }) => {
    if (user) window.location.replace("/game");
  }).catch(() => {});
})();
