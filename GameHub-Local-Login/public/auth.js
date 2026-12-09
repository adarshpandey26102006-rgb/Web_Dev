/* GameHub account UI: communicates with the same-origin Express backend. */
(() => {
  const dialog = document.getElementById("authDialog");
  const form = document.getElementById("authForm");
  const title = document.getElementById("authTitle");
  const submit = document.getElementById("authSubmit");
  const nameLabel = document.getElementById("nameLabel");
  const nameInput = document.getElementById("authName");
  const emailInput = document.getElementById("authEmail");
  const passwordInput = document.getElementById("authPassword");
  const message = document.getElementById("authMessage");
  const loginTab = document.getElementById("showLogin");
  const signupTab = document.getElementById("showSignup");
  const loginOpen = document.getElementById("loginOpen");
  const signupOpen = document.getElementById("signupOpen");
  const logoutBtn = document.getElementById("logoutBtn");
  const userBadge = document.getElementById("userBadge");
  let mode = "login";

  function setMessage(text, isError = false) {
    message.textContent = text;
    message.classList.toggle("error", isError);
  }

  function setMode(nextMode) {
    mode = nextMode;
    const signup = mode === "signup";
    title.textContent = signup ? "Create your account" : "Welcome back";
    submit.textContent = signup ? "Create account" : "Login";
    nameLabel.hidden = !signup;
    nameInput.required = signup;
    passwordInput.autocomplete = signup ? "new-password" : "current-password";
    loginTab.classList.toggle("active", !signup);
    signupTab.classList.toggle("active", signup);
    setMessage("");
  }

  function openDialog(nextMode) {
    setMode(nextMode);
    if (!dialog.open) dialog.showModal();
  }

  async function api(path, options = {}) {
    const response = await fetch(path, {
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Something went wrong.");
    return data;
  }

  function showUser(user) {
    const loggedIn = Boolean(user);
    loginOpen.hidden = loggedIn;
    signupOpen.hidden = loggedIn;
    logoutBtn.hidden = !loggedIn;
    userBadge.hidden = !loggedIn;
    userBadge.textContent = loggedIn ? `Hi, ${user.name}` : "";
  }

  loginOpen.addEventListener("click", () => openDialog("login"));
  signupOpen.addEventListener("click", () => openDialog("signup"));
  document.getElementById("authClose").addEventListener("click", () => dialog.close());
  loginTab.addEventListener("click", () => setMode("login"));
  signupTab.addEventListener("click", () => setMode("signup"));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    submit.disabled = true;
    setMessage(mode === "signup" ? "Creating account..." : "Logging in...");
    try {
      const payload = {
        email: emailInput.value.trim(),
        password: passwordInput.value
      };
      if (mode === "signup") payload.name = nameInput.value.trim();
      const result = await api(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(payload)
      });
      showUser(result.user);
      dialog.close();
      form.reset();
      setMessage("");
      alert(mode === "signup" ? "Account created successfully!" : "Login successful!");
    } catch (error) {
      setMessage(error.message, true);
    } finally {
      submit.disabled = false;
    }
  });

  logoutBtn.addEventListener("click", async () => {
    try {
      await api("/api/auth/logout", { method: "POST", body: "{}" });
      showUser(null);
    } catch (error) {
      alert(error.message);
    }
  });

  api("/api/auth/me")
    .then((result) => showUser(result.user))
    .catch(() => showUser(null));
})();
