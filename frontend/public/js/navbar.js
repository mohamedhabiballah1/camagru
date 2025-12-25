const navbar = document.getElementById("navbar");

// Get user info from localStorage
const token = localStorage.getItem("token");
let user = null;
if (token) {
  try {
    user = JSON.parse(localStorage.getItem("user")); // store username + profile img on login
  } catch (e) {
    console.error("Invalid user data in localStorage");
  }
}

const loggedLinks = `
`;

const guestLinks = `
  <a href="/login.html">Login</a>
  <a href="/register.html">Sign Up</a>
`;

const profileHTML = user
  ? `<div class="profile" onclick="window.location.href='/profile.html'">
        <span>${user.username}</span>
       <img src="${user.profileImg || '/assets/default-profile.png'}" alt="Profile">
     </div>`
  : "";

navbar.innerHTML = `
    <div class="navbar-container">
        <div class="logo" onclick="window.location.href='/'"><img src="/assets/logo.png" class="logo-image"/></div>
        <div class="nav-links">
            ${user ? loggedLinks + profileHTML : guestLinks}
        </div>
    </div>
`;

