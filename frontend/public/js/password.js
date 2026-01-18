const form = document.getElementById("forgotForm");
const forgotBtn = document.getElementById("forgotBtn");
const messageEl = document.getElementById("message");

document.addEventListener("DOMContentLoaded", () => {
    // Forgot password button
    if (forgotBtn) {
      forgotBtn.addEventListener("click", () => {
        window.location.href = "/forgot-password.html";
      });
    }
  
  
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        messageEl.textContent = "";
        const email = document.getElementById("email").value.trim();
        
        if (!email) {
            messageEl.textContent = "Please enter your email address.";
            return;
        }
        
        const check = await fetch("http://localhost:3000/api/auth/check-email", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email })
        });
  
        const checkData = await check.json();
        if (!check.ok) {
            messageEl.style.color = "red";
            messageEl.textContent = checkData.message || "Email not found.";
            return;
        }

        try {
          const res = await fetch("http://localhost:3000/api/auth/forgot-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email })
          });
  
          const data = await res.json();
          if (res.ok) {
            messageEl.style.color = "green";
            messageEl.textContent = data.message || "Password reset email sent!";
          } else {
            messageEl.style.color = "red";
            messageEl.textContent = data.message || "Something went wrong.";
          }
        } catch (err) {
          messageEl.style.color = "red";
          messageEl.textContent = "Server error. Please try again.";
        }
      });
  });
  
  