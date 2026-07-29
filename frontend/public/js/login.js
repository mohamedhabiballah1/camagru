/* login.js — single-step login form */
(function () {
  'use strict';

  redirectIfAuth();

  var form       = document.getElementById('loginForm');
  var submitBtn  = document.getElementById('submitBtn');
  var togglePwd  = document.getElementById('togglePwd');
  var usernameIn = document.getElementById('username');
  var passwordIn = document.getElementById('password');
  var formError  = document.getElementById('formError');

  function showError(msg) {
    if (!formError) return;
    formError.textContent = msg;
    formError.classList.add('show');
  }
  function clearError() {
    if (!formError) return;
    formError.textContent = '';
    formError.classList.remove('show');
  }
  function resetBtn() {
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Sign in'; }
  }

  /* ── Prefill from demo account links (?u=&p=&auto=1) ─────────── */
  var prefillUser = getQueryParam('u');
  var prefillPass = getQueryParam('p');
  if (prefillUser && usernameIn) usernameIn.value = prefillUser;
  if (prefillPass && passwordIn) passwordIn.value = prefillPass;
  if (prefillUser && prefillPass && getQueryParam('auto') === '1' && form) {
    setTimeout(function () {
      if (form.requestSubmit) form.requestSubmit();
      else form.dispatchEvent(new Event('submit', { cancelable: true }));
    }, 150);
  }

  /* ── Show/hide password ─────────────────────────────────────── */
  if (togglePwd && passwordIn) {
    togglePwd.addEventListener('click', function () {
      var isText = passwordIn.type === 'text';
      passwordIn.type = isText ? 'password' : 'text';
      var icon = togglePwd.querySelector('i');
      if (icon) icon.className = isText ? 'ti ti-eye' : 'ti ti-eye-off';
    });
  }

  /* ── Submit ─────────────────────────────────────────────────── */
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearError();

      var username = usernameIn ? usernameIn.value.trim() : '';
      var password = passwordIn ? passwordIn.value : '';

      if (!username) { showError('Please enter your username.'); return; }
      if (!password) { showError('Please enter your password.'); return; }

      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Signing in…'; }

      apiFetch('/api/auth/login', {
        method: 'POST',
        body:   JSON.stringify({ username: username, password: password })
      })
        .then(function (r) {
          return r.json().then(function (d) { return { ok: r.ok, data: d }; });
        })
        .then(function (res) {
          if (!res.ok) {
            showError(res.data.message || 'Invalid username or password.');
            resetBtn();
            return;
          }
          localStorage.setItem('token', res.data.token);
          localStorage.setItem('user', JSON.stringify({
            id:                  res.data.data.id,
            username:            res.data.data.username,
            email:               res.data.data.email,
            email_notifications: res.data.data.email_notifications
          }));
          window.location.href = '/gallery.html';
        })
        .catch(function () {
          showError('Could not reach the server. Please try again.');
          resetBtn();
        });
    });
  }
})();
