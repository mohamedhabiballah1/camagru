/* verify.js — email verification via URL token */
(function () {
  'use strict';

  var spinner  = document.getElementById('verifySpinner');
  var iconEl   = document.getElementById('verifyIcon');
  var titleEl  = document.getElementById('verifyTitle');
  var msgEl    = document.getElementById('verifyMsg');
  var actionsEl = document.getElementById('verifyActions');

  function done(success, headline, detail) {
    if (spinner) spinner.style.display = 'none';
    if (iconEl) {
      iconEl.innerHTML = '';
      var i = document.createElement('i');
      i.className = success ? 'ti ti-circle-check verify-icon success' : 'ti ti-circle-x verify-icon error';
      iconEl.appendChild(i);
      iconEl.classList.remove('hidden');
    }
    if (titleEl)   titleEl.textContent = headline;
    if (msgEl)     msgEl.textContent   = detail;
    if (success && actionsEl) actionsEl.classList.remove('hidden');
  }

  var params = new URLSearchParams(window.location.search);
  var token  = params.get('token');

  if (!token) {
    done(false, 'Invalid link', 'The verification link is missing or has expired.');
  } else {
    fetch('http://localhost:3000/api/auth/verify?token=' + encodeURIComponent(token))
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        if (res.ok) {
          done(true, 'Email verified!', 'Your account is active. Redirecting to sign in…');
          setTimeout(function () { window.location.href = '/login.html'; }, 2200);
        } else {
          done(false, 'Verification failed', res.data.message || 'Please try registering again.');
        }
      })
      .catch(function () {
        done(false, 'Server error', 'Could not reach the server. Try again later.');
      });
  }
})();
