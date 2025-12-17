document.getElementById("registerBtn").addEventListener("click", async () => {
  const username = document.getElementById("username").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;
  const message = document.getElementById("message");

  message.textContent = "";
  message.style.color = "#ed4956";

  // Basic validation
  if (!username || !email || !password || !confirmPassword) {
    message.textContent = "All fields are required.";
    return;
  }

  if (password !== confirmPassword) {
    message.textContent = "Passwords do not match.";
    return;
  }

  try {
    const res = await fetch("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ username, email, password })
    });

    const data = await res.json();

    if (!res.ok) {
      message.textContent = data.message || "Registration failed.";
      return;
    }

    message.style.color = "green";
    message.textContent = "Account created successfully!";

    setTimeout(() => {
      window.location.href = "/login.html";
    }, 800);

  } catch (err) {
    message.textContent = "Server error. Try again.";
  }
});
