const registerBtn = document.getElementById("registerBtn");
const messageEl = document.getElementById("message");
const passwordInput = document.getElementById("password");
const confirmInput = document.getElementById("confirmPassword");
const strengthBar = document.getElementById("strengthBar");

// Password strength function
function getPasswordStrength(password) {
  let strength = 0;
  if (password.length >= 8) strength += 1;
  if (/[A-Z]/.test(password)) strength += 1;
  if (/[0-9]/.test(password)) strength += 1;
  if (/[\W]/.test(password)) strength += 1; // special char
  return strength; // 0-4
}

// Update the bar dynamically
passwordInput.addEventListener("input", () => {
  const password = passwordInput.value;
  const strength = getPasswordStrength(password);

  const colors = ["#ed4956","#fbbf24","#facc15","#22c55e"]; // red → yellow → green
  const widths = ["25%","50%","75%","100%"];

  if (strength === 0) {
    strengthBar.style.width = "0%";
  } else {
    strengthBar.style.width = widths[strength-1];
    strengthBar.style.backgroundColor = colors[strength-1];
  }
});

// Register button click
registerBtn.addEventListener("click", async () => {
  messageEl.textContent = "";
  const username = document.getElementById("username").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = passwordInput.value;
  const confirmPassword = confirmInput.value;

  // Basic validations
  if (!username || !email || !password || !confirmPassword) {
    messageEl.textContent = "All fields are required.";
    return;
  }

  if (password !== confirmPassword) {
    messageEl.textContent = "Passwords do not match.";
    return;
  }

  if (!/^.*(?=.{8,})(?=.*[A-Z])(?=.*\d).*$/.test(password)) {
    messageEl.textContent = "Password must be at least 8 chars, include 1 uppercase letter and 1 number.";
    return;
  }

  // Send data to backend
  try {
    const res = await fetch("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password })
    });

    const data = await res.json();
    if (!res.ok) {
      messageEl.textContent = data.message || "Registration failed";
      return;
    }

    messageEl.style.color = "green";
    messageEl.textContent = "Registered successfully! Check your email to verify.";

  } catch {
    messageEl.textContent = "Server error. Try again.";
  }
});
