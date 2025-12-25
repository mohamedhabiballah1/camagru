/* ===============================
   ELEMENTS
================================ */
const stepUsername = document.getElementById("step-username");
const stepPassword = document.getElementById("step-password");

const nextBtn = document.getElementById("nextBtn");
const loginBtn = document.getElementById("loginBtn");
const backBtn = document.getElementById("backBtn");
const forgotBtn = document.getElementById("forgotBtn");

const messageEl = document.getElementById("message");
const togglePassword = document.getElementById("togglePassword");

const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");

let usernameValue = "";

/* ===============================
   HELPERS
================================ */
function showMessage(text, color = "#ed4956") {
  messageEl.textContent = text;
  messageEl.style.color = color;
}

function clearMessage() {
  messageEl.textContent = "";
}

function setLoading(button, text) {
  button.disabled = true;
  button.classList.add("loading");
  button.textContent = text;
}

function resetButton(button, text) {
  button.disabled = false;
  button.classList.remove("loading");
  button.textContent = text;
}

/* ===============================
   STEP 1 → CHECK USERNAME
================================ */
nextBtn.addEventListener("click", async () => {
  clearMessage();

  const username = usernameInput.value.trim();
  if (!username) {
    showMessage("Please enter your username");
    return;
  }

  setLoading(nextBtn, "Checking...");

  try {
    const res = await fetch("http://localhost:3000/api/auth/check-username", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username })
    });

    const data = await res.json();

    if (!res.ok) {
      showMessage(data.message || "Username not found");
      return;
    }

    usernameValue = username;

    stepUsername.classList.remove("active");
    stepPassword.classList.add("active");

    passwordInput.focus();

  } catch (err) {
    showMessage("Server error. Try again.");
  } finally {
    resetButton(nextBtn, "Next");
  }
});

/* ===============================
   LOGIN
================================ */
loginBtn.addEventListener("click", async () => {
  clearMessage();

  const password = passwordInput.value;
  if (!password) {
    showMessage("Enter your password");
    return;
  }

  setLoading(loginBtn, "Logging in...");

  try {
    const res = await fetch("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: usernameValue,
        password
      })
    });

    const data = await res.json();

    if (!res.ok) {
      showMessage(data.message || "Invalid credentials");
      return;
    }

    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify({
      username: data?.data.username,
      profileImg: data?.data.profileImg || null
    }));
    
    window.location.href = "/";

  } catch (err) {
    showMessage("Server error. Try again.");
  } finally {
    resetButton(loginBtn, "Log in");
  }
});

/* ===============================
   BACK TO USERNAME
================================ */
backBtn.addEventListener("click", () => {
  stepPassword.classList.remove("active");
  stepUsername.classList.add("active");

  passwordInput.value = "";
  clearMessage();
  usernameInput.focus();
});

/* ===============================
   SHOW / HIDE PASSWORD
================================ */
togglePassword.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  togglePassword.classList.toggle("active", isHidden);
});

/* ===============================
   FORGOT PASSWORD
================================ */
forgotBtn.addEventListener("click", () => {
  showMessage("Password recovery will be available soon.", "#8e8e8e");
});
