let optionsBtn = document.getElementById("optionsBtn");
let optionsMenu = document.getElementById("optionsMenu");
let logoutBtn = document.getElementById("logoutBtn");
let settingsBtn = document.getElementById("settingsBtn");
const settingsOverlay = document.getElementById("settingsOverlay");
const closeSettings = document.getElementById("closeSettings");
const logoutFromSettings = document.getElementById("logoutFromSettings");

// const user = JSON.parse(localStorage.getItem("user")) || {};
// const token = localStorage.getItem("token");

const usernameInput = document.getElementById("usernameInput");
const emailInput = document.getElementById("emailInput");
const saveUserBtn = document.getElementById("saveUserBtn");
const userMessage = document.querySelector(".user-message");

const currentPassword = document.getElementById("currentPassword");
const newPassword = document.getElementById("newPassword");
const confirmNewPassword = document.getElementById("confirmNewPassword");
const changePasswordBtn = document.getElementById("changePasswordBtn");
const passwordMessage = document.querySelector(".password-message");


document.addEventListener("DOMContentLoaded", () => {
  const optionsBtn = document.getElementById("optionsBtn");
  const optionsMenu = document.getElementById("optionsMenu");
  const logoutBtn = document.getElementById("logoutBtn");
  const settingsBtn = document.getElementById("settingsBtn");

  if (!optionsBtn || !optionsMenu || !logoutBtn || !settingsBtn) return;

  const token = localStorage.getItem("token");

  if (!token) {
    optionsBtn.style.display = "none";
    optionsMenu.style.display = "none";
    return;
  }

  optionsBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    optionsMenu.classList.toggle("show");
    optionsBtn.classList.toggle("rotate");
  });

  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login.html";
  });

  closeSettings.addEventListener("click", () => {
    settingsOverlay.classList.remove("show");
  });

  settingsOverlay.addEventListener("click", (e) => {
    if (e.target === settingsOverlay) {
      settingsOverlay.classList.remove("show");
    }
  });

  document.addEventListener("click", (e) => {
    if (!optionsBtn.contains(e.target) && !optionsMenu.contains(e.target)) {
      optionsMenu.classList.remove("show");
      optionsBtn.classList.remove("rotate");
    }
  });
});


usernameInput.value = user.username || "";
emailInput.value = user.email || "";

settingsBtn.addEventListener("click", () => {
  settingsOverlay.classList.add("show");
});

closeSettings.addEventListener("click", () => {
  settingsOverlay.classList.remove("show");
});

[usernameInput, emailInput].forEach(input => {
  input.addEventListener("input", () => {
    saveUserBtn.disabled = 
      usernameInput.value === (user.username || "") &&
      emailInput.value === (user.email || "");
  });
});

saveUserBtn.addEventListener("click", async () => {
  userMessage.textContent = "";
  saveUserBtn.disabled = true;
  saveUserBtn.textContent = "Saving...";

  try {
    const res = await fetch("http://localhost:3000/api/user/update", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        username: usernameInput.value,
        email: emailInput.value
      })
    });

    const data = await res.json();

    if (!res.ok) {
      userMessage.textContent = data.message || "Failed to update.";
      userMessage.style.color = "red";
      return;
    }

    userMessage.textContent = "Information updated successfully!";
    userMessage.style.color = "green";

    localStorage.setItem("user", JSON.stringify({
      ...user,
      username: usernameInput.value,
      email: emailInput.value
    }));

    saveUserBtn.disabled = true;
    saveUserBtn.textContent = "Save Changes";

  } catch (err) {
    userMessage.textContent = "Server error. Try again.";
    userMessage.style.color = "red";
  } finally {
    saveUserBtn.textContent = "Save Changes";
  }
});

changePasswordBtn.addEventListener("click", async () => {
  passwordMessage.textContent = "";

  if (!currentPassword.value || !newPassword.value || !confirmNewPassword.value) {
    passwordMessage.textContent = "Fill all fields.";
    passwordMessage.style.color = "red";
    return;
  }

  if (newPassword.value !== confirmNewPassword.value) {
    passwordMessage.textContent = "Passwords do not match.";
    passwordMessage.style.color = "red";
    return;
  }

  changePasswordBtn.disabled = true;
  changePasswordBtn.textContent = "Updating...";

  try {
    const res = await fetch("http://localhost:3000/api/user/change-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        currentPassword: currentPassword.value,
        newPassword: newPassword.value
      })
    });

    const data = await res.json();

    if (!res.ok) {
      passwordMessage.textContent = data.message || "Failed to update password.";
      passwordMessage.style.color = "red";
      return;
    }

    passwordMessage.textContent = "Password updated successfully!";
    passwordMessage.style.color = "green";

    currentPassword.value = "";
    newPassword.value = "";
    confirmNewPassword.value = "";

  } catch (err) {
    passwordMessage.textContent = "Server error. Try again.";
    passwordMessage.style.color = "red";
  } finally {
    changePasswordBtn.disabled = false;
    changePasswordBtn.textContent = "Update Password";
  }
});
