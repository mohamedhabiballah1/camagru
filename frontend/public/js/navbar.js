/* navbar.js — load components/navbar.html + components/footer.html, wire auth state */
(function () {

  function loadComponent(url, placeholderId, cb) {
    var el = document.getElementById(placeholderId);
    if (!el) { if (cb) cb(); return; }
    fetch(url)
      .then(function (r) { return r.text(); })
      .then(function (html) {
        el.innerHTML = html;
        if (cb) cb();
      })
      .catch(function () { if (cb) cb(); });
  }

  function getCurrentPage() {
    var path = window.location.pathname;
    if (path === '/' || path.indexOf('index') !== -1) return 'index';
    if (path.indexOf('editor')   !== -1) return 'editor';
    if (path.indexOf('profile')  !== -1) return 'profile';
    if (path.indexOf('login')    !== -1) return 'login';
    if (path.indexOf('register') !== -1) return 'register';
    return '';
  }

  function wireNavbar() {
    var token    = typeof getToken === 'function' ? getToken() : localStorage.getItem('token');
    var user     = null;
    try { user = JSON.parse(localStorage.getItem('user') || 'null'); } catch (e) {}

    var authUser = document.getElementById('nav-auth-user');
    var guestEl  = document.getElementById('nav-guest');
    var userEl   = document.getElementById('nav-user');
    var display  = document.getElementById('nav-username-display');
    var logoutBtn= document.getElementById('nav-logout');
    var hamburger= document.getElementById('hamburger');
    var links    = document.getElementById('nav-links');

    var page = getCurrentPage();

    /* active link */
    var allLinks = document.querySelectorAll('.nav-link[data-page]');
    for (var i = 0; i < allLinks.length; i++) {
      if (allLinks[i].getAttribute('data-page') === page) {
        allLinks[i].classList.add('active');
      }
    }

    /* auth state */
    if (token && user) {
      if (authUser) authUser.style.display = '';
      if (guestEl)  guestEl.style.display  = 'none';
      if (userEl)   userEl.style.display    = '';
      if (display)  display.textContent = user.username || '';
    } else {
      if (authUser) authUser.style.display = 'none';
      if (guestEl)  guestEl.style.display  = '';
      if (userEl)   userEl.style.display    = 'none';
    }

    /* logout */
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        localStorage.clear();
        window.location.href = '/login.html';
      });
    }

    /* hamburger */
    if (hamburger && links) {
      hamburger.addEventListener('click', function () {
        var open = links.classList.toggle('open');
        hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      document.addEventListener('click', function (e) {
        var navbar = document.getElementById('navbar');
        if (navbar && !navbar.contains(e.target)) {
          links.classList.remove('open');
          hamburger.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }

  loadComponent('/components/navbar.html', 'nav-placeholder', function () {
    wireNavbar();
  });
  loadComponent('/components/footer.html', 'footer-placeholder', null);

})();
