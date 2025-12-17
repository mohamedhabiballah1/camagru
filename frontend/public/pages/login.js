document.getElementById("loginBtn").addEventListener("click", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const message = document.getElementById("message");

  try {
    const res = await fetch("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    console.log(res);
    const data = await res.json();

    if (!res.ok) {
      message.textContent = data.message;
      return;
    }

    localStorage.setItem("token", data.token);
    window.location.href = "/gallery.html";

  } catch (err) {
    message.textContent = "Network error";
  }
});
