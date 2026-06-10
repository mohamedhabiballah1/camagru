/* password.js — forgot password (always show same message for security) */
(function () {
  'use strict';

  var form       = document.getElementById('forgotForm');
  var sendBtn    = document.getElementById('sendBtn');
  var emailIn    = document.getElementById('email');
  var emailErr   = document.getElementById('emailErr');
  var formSuccess = document.getElementById('formSuccess');

  var SAFE_MSG = 'If this email is registered, a reset link has been sent. Check your inbox.';

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (emailErr) emailErr.textContent = '';

      var email = emailIn ? emailIn.value.trim() : '';
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (emailErr) emailErr.textContent = 'Enter a valid email address.';
        return;
      }

      if (sendBtn) {
        sendBtn.disabled = true;
        sendBtn.textContent = 'Sending…';
      }

      fetch('http://localhost:3000/api/auth/forgot-password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'x-xsrf-token': getCsrfToken() },
        body: JSON.stringify({ email: email })
      })
        .then(function () {
          /* Always show the same message regardless of outcome — security */
          if (formSuccess) {
            formSuccess.textContent = SAFE_MSG;
            formSuccess.classList.add('show');
          }
          if (form) form.style.display = 'none';
        })
        .catch(function () {
          /* Still show the safe message — don't leak info on network error */
          if (formSuccess) {
            formSuccess.textContent = SAFE_MSG;
            formSuccess.classList.add('show');
          }
          if (form) form.style.display = 'none';
        });
    });
  }

  if (emailIn) {
    emailIn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); if (form) form.dispatchEvent(new Event('submit')); }
    });
  }
})();
