/* reset-password.js — set new password via reset token */
(function () {
  'use strict';

  var params    = new URLSearchParams(window.location.search);
  var resetToken = params.get('token');

  var form       = document.getElementById('resetForm');
  var resetBtn   = document.getElementById('resetBtn');
  var togglePwd  = document.getElementById('togglePwd');
  var newPwdIn   = document.getElementById('newPassword');
  var confirmIn  = document.getElementById('confirmPassword');
  var newPwdErr  = document.getElementById('newPwdErr');
  var confirmErr = document.getElementById('confirmErr');
  var formError  = document.getElementById('formError');
  var formSuccess = document.getElementById('formSuccess');
  var strengthSegs = [
    document.getElementById('seg0'),
    document.getElementById('seg1'),
    document.getElementById('seg2'),
    document.getElementById('seg3')
  ];

  if (!resetToken) {
    if (formError) {
      formError.textContent = 'Invalid or missing reset link. Please request a new one.';
      formError.classList.add('show');
    }
    if (form) form.style.display = 'none';
  }

  /* ── Strength meter ─────────────────────────────────────────── */
  var STRENGTH_COLORS = ['', '#ef4444', '#f59e0b', '#84cc16', '#22c55e'];

  function scorePassword(pwd) {
    var s = 0;
    if (pwd.length >= 8)    s++;
    if (/[A-Z]/.test(pwd)) s++;
    if (/[0-9]/.test(pwd)) s++;
    if (/[\W_]/.test(pwd)) s++;
    return s;
  }

  if (newPwdIn) {
    newPwdIn.addEventListener('input', function () {
      var score = scorePassword(newPwdIn.value);
      strengthSegs.forEach(function (seg, i) {
        if (!seg) return;
        seg.style.background = i < score ? STRENGTH_COLORS[score] : '';
      });
    });
  }

  /* ── Show/hide password ─────────────────────────────────────── */
  if (togglePwd && newPwdIn) {
    togglePwd.addEventListener('click', function () {
      var isText = newPwdIn.type === 'text';
      newPwdIn.type = isText ? 'password' : 'text';
      if (confirmIn) confirmIn.type = isText ? 'password' : 'text';
      var icon = togglePwd.querySelector('i');
      if (icon) icon.className = isText ? 'ti ti-eye' : 'ti ti-eye-off';
    });
  }

  /* ── Submit ─────────────────────────────────────────────────── */
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (newPwdErr)  newPwdErr.textContent  = '';
      if (confirmErr) confirmErr.textContent = '';
      if (formError)  formError.classList.remove('show');

      var newPassword = newPwdIn ? newPwdIn.value : '';
      var confirm     = confirmIn ? confirmIn.value : '';

      if (!newPassword || scorePassword(newPassword) < 3) {
        if (newPwdErr) newPwdErr.textContent = '8+ characters, one uppercase and one number required.';
        return;
      }
      if (newPassword !== confirm) {
        if (confirmErr) confirmErr.textContent = 'Passwords do not match.';
        return;
      }

      if (resetBtn) {
        resetBtn.disabled = true;
        resetBtn.textContent = 'Resetting…';
      }

      fetch('http://localhost:3000/api/auth/reset-password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'x-xsrf-token': getCsrfToken() },
        body: JSON.stringify({ token: resetToken, newPassword: newPassword })
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (!res.ok) {
            if (formError) {
              formError.textContent = res.data.message || 'Reset failed. The link may have expired.';
              formError.classList.add('show');
            }
            if (resetBtn) { resetBtn.disabled = false; resetBtn.textContent = 'Reset password'; }
            return;
          }
          if (form) form.style.display = 'none';
          if (formSuccess) {
            formSuccess.textContent = 'Password reset! Redirecting to sign in…';
            formSuccess.classList.add('show');
          }
          setTimeout(function () { window.location.href = '/login.html'; }, 2200);
        })
        .catch(function () {
          if (formError) {
            formError.textContent = 'Could not reach the server. Please try again.';
            formError.classList.add('show');
          }
          if (resetBtn) { resetBtn.disabled = false; resetBtn.textContent = 'Reset password'; }
        });
    });
  }
})();
