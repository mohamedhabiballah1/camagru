let optionsBtn = document.getElementById("optionsBtn");
let optionsMenu = document.getElementById("optionsMenu");
let logoutBtn = document.getElementById("logoutBtn");
let settingsBtn = document.getElementById("settingsBtn");

optionsBtn.addEventListener("click", () => {
    optionsMenu.classList.toggle("show");
    optionsBtn.classList.toggle("rotate"); // optional rotation
});

  // Logout
logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login.html";
});

  // Settings
settingsBtn.addEventListener("click", () => {
    window.location.href = "/settings.html";
});

  // Close menu if clicking outside
document.addEventListener("click", (e) => {
    if (!optionsBtn.contains(e.target) && !optionsMenu.contains(e.target)) {
      optionsMenu.classList.remove("show");
      optionsBtn.classList.remove("rotate");
    }
});