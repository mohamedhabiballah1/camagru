const form = document.getElementById("resetForm");
const resetBtn = document.getElementById("resetBtn");
const messageEl = document.getElementById("message");

const newPasswordInput = document.getElementById("newPassword");
const confirmPasswordInput = document.getElementById("confirmPassword");

// Get token from URL
const params = new URLSearchParams(window.location.search);
const token = params.get("token");

// Token check
if (!token) {
  messageEl.textContent = "Invalid or missing reset link.";
  messageEl.style.color = "#ed4956";
  form.style.display = "none";
}

function setLoading(state) {
  resetBtn.disabled = state;
  resetBtn.value = state ? "Resetting..." : "Reset password";
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  messageEl.textContent = "";

  const newPassword = newPasswordInput.value.trim();
  const confirmPassword = confirmPasswordInput.value.trim();

  if (!newPassword || !confirmPassword) {
    messageEl.textContent = "Please fill all fields.";
    messageEl.style.color = "#ed4956";
    return;
  }

  if (newPassword !== confirmPassword) {
    messageEl.textContent = "Passwords do not match.";
    messageEl.style.color = "#ed4956";
    return;
  }

  setLoading(true);

  try {
    const res = await fetch("http://localhost:3000/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, newPassword })
    });

    const data = await res.json();

    if (!res.ok) {
      messageEl.textContent = data.message || "Reset failed.";
      messageEl.style.color = "#ed4956";
      return;
    }

    messageEl.textContent = "Password reset successfully. Redirecting...";
    messageEl.style.color = "green";

    setTimeout(() => {
      window.location.href = "/login.html";
    }, 2000);

  } catch {
    messageEl.textContent = "Server error. Try again.";
    messageEl.style.color = "#ed4956";
  } finally {
    setLoading(false);
  }
});
