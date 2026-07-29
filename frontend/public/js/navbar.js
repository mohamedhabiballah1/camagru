/* navbar.js — load components/navbar.html + components/footer.html, wire auth state */
(function () {

  /* XHR helper for loading local HTML components (does NOT go to API) */
  function loadComponent(url, placeholderId, cb) {
    var el = document.getElementById(placeholderId);
    if (!el) { if (cb) cb(); return; }
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      if (xhr.status === 200) {
        el.innerHTML = xhr.responseText;
      }
      if (cb) cb();
    };
    xhr.onerror = function () { if (cb) cb(); };
    xhr.send();
  }

  function getCurrentPage() {
    var path = window.location.pathname;
    if (path === '/' || path.indexOf('index') !== -1) return 'landing';
    if (path.indexOf('gallery')  !== -1) return 'gallery';
    if (path.indexOf('editor')   !== -1) return 'editor';
    if (path.indexOf('profile')  !== -1) return 'profile';
    if (path.indexOf('login')    !== -1) return 'login';
    return '';
  }

  function wireNavbar() {
    var token = typeof getToken === 'function' ? getToken() : localStorage.getItem('token');
    var user  = null;
    try { user = JSON.parse(localStorage.getItem('user') || 'null'); } catch (e) {}

    var authUser = document.getElementById('nav-auth-user');
    var guestEl  = document.getElementById('nav-guest');
    var userEl   = document.getElementById('nav-user');
    var display  = document.getElementById('nav-username-display');
    var logoutBtn= document.getElementById('nav-logout');
    var hamburger= document.getElementById('hamburger');
    var links    = document.getElementById('nav-links');

    var page = getCurrentPage();

    /* Active link highlight */
    var allLinks = document.querySelectorAll('.nav-link[data-page]');
    for (var i = 0; i < allLinks.length; i++) {
      if (allLinks[i].getAttribute('data-page') === page) {
        allLinks[i].classList.add('active');
      }
    }

    /* Auth state */
    if (token && user) {
      if (authUser) authUser.style.display = '';
      if (guestEl)  guestEl.style.display  = 'none';
      if (userEl)   userEl.style.display   = '';
      if (display)  display.textContent    = user.username || '';
    } else {
      if (authUser) authUser.style.display = 'none';
      if (guestEl)  guestEl.style.display  = '';
      if (userEl)   userEl.style.display   = 'none';
    }

    /* Logout */
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        localStorage.clear();
        window.location.href = '/login.html';
      });
    }

    /* Hamburger — opens a right-side mobile drawer with a dimmed backdrop */
    var backdrop = document.getElementById('navBackdrop');
    var hamburgerIcon = hamburger ? hamburger.querySelector('i') : null;

    function setMenuOpen(open) {
      if (links)    links.classList.toggle('open', open);
      if (backdrop) backdrop.classList.toggle('open', open);
      if (hamburger) hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (hamburgerIcon) hamburgerIcon.className = open ? 'ti ti-x' : 'ti ti-menu-2';
      document.body.classList.toggle('nav-open', open);
    }

    if (hamburger && links) {
      hamburger.addEventListener('click', function () {
        setMenuOpen(!links.classList.contains('open'));
      });
      if (backdrop) {
        backdrop.addEventListener('click', function () { setMenuOpen(false); });
      }
      var navLinkEls = links.querySelectorAll('a, button');
      for (var n = 0; n < navLinkEls.length; n++) {
        navLinkEls[n].addEventListener('click', function () { setMenuOpen(false); });
      }
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') setMenuOpen(false);
      });
    }
  }

  function wireDemoBanner() {
    var banner = document.getElementById('demoBanner');
    var closeBtn = document.getElementById('demoBannerClose');
    if (!banner) return;

    if (localStorage.getItem('demoBannerDismissed') === '1') {
      banner.style.display = 'none';
      return;
    }
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        banner.style.display = 'none';
        localStorage.setItem('demoBannerDismissed', '1');
      });
    }
  }

  loadComponent('/components/demo-banner.html', 'demo-banner-placeholder', function () {
    wireDemoBanner();
  });
  loadComponent('/components/navbar.html', 'nav-placeholder', function () {
    wireNavbar();
  });
  loadComponent('/components/footer.html', 'footer-placeholder', null);

})();
