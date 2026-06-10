/* register.js — account creation with username check + password strength */
(function () {
  'use strict';

  redirectIfAuth();

  var form          = document.getElementById('registerForm');
  var submitBtn     = document.getElementById('submitBtn');
  var togglePwd     = document.getElementById('togglePwd');
  var usernameIn    = document.getElementById('username');
  var emailIn       = document.getElementById('email');
  var passwordIn    = document.getElementById('password');
  var confirmIn     = document.getElementById('confirmPassword');
  var usernameErr   = document.getElementById('usernameErr');
  var emailErr      = document.getElementById('emailErr');
  var passwordErr   = document.getElementById('passwordErr');
  var confirmErr    = document.getElementById('confirmErr');
  var formError     = document.getElementById('formError');
  var formSuccess   = document.getElementById('formSuccess');
  var usernameStatus = document.getElementById('usernameStatus');
  var strengthSegs  = [
    document.getElementById('seg0'),
    document.getElementById('seg1'),
    document.getElementById('seg2'),
    document.getElementById('seg3')
  ];

  var usernameAvailable = false;
  var usernameChecked   = false;
  var usernameTimer     = null;

  /* ── Helpers ────────────────────────────────────────────────── */
  function setStatus(icon, cls) {
    if (!usernameStatus) return;
    usernameStatus.className = 'input-status' + (cls ? ' ' + cls : '');
    usernameStatus.innerHTML = '';
    if (icon) {
      var i = document.createElement('i');
      i.className = icon;
      usernameStatus.appendChild(i);
    }
  }

  function setErr(el, msg) { if (el) el.textContent = msg; }
  function clearErr(el) { if (el) el.textContent = ''; }

  function passwordScore(pwd) {
    var s = 0;
    if (pwd.length >= 8)     s++;
    if (/[A-Z]/.test(pwd))  s++;
    if (/[0-9]/.test(pwd))  s++;
    if (/[\W_]/.test(pwd))  s++;
    return s;
  }

  var STRENGTH_COLORS = ['', '#ef4444', '#f59e0b', '#84cc16', '#22c55e'];

  function updateStrength(pwd) {
    var score = passwordScore(pwd);
    strengthSegs.forEach(function (seg, idx) {
      if (!seg) return;
      seg.style.background = idx < score ? STRENGTH_COLORS[score] : '';
    });
  }

  /* ── Password toggle ────────────────────────────────────────── */
  if (togglePwd && passwordIn) {
    togglePwd.addEventListener('click', function () {
      var isText = passwordIn.type === 'text';
      passwordIn.type = isText ? 'password' : 'text';
      var icon = togglePwd.querySelector('i');
      if (icon) icon.className = isText ? 'ti ti-eye' : 'ti ti-eye-off';
    });
  }

  /* ── Username availability check (debounced 500ms) ──────────── */
  if (usernameIn) {
    usernameIn.addEventListener('input', function () {
      clearErr(usernameErr);
      setStatus('', '');
      usernameAvailable = false;
      usernameChecked = false;

      clearTimeout(usernameTimer);
      var value = usernameIn.value.trim();
      if (value.length < 2) return;

      usernameTimer = setTimeout(function () {
        fetch('http://localhost:3000/api/auth/check-username', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: value })
        })
          .then(function (r) {
            usernameChecked = true;
            if (r.status === 200) {
              /* 200 = username EXISTS (taken) */
              usernameAvailable = false;
              setStatus('ti ti-x', 'err');
              setErr(usernameErr, 'Username already taken.');
            } else if (r.status === 404) {
              /* 404 = username FREE */
              usernameAvailable = true;
              setStatus('ti ti-check', 'ok');
              clearErr(usernameErr);
            }
          })
          .catch(function () { usernameChecked = true; });
      }, 500);
    });
  }

  /* ── Password strength ──────────────────────────────────────── */
  if (passwordIn) {
    passwordIn.addEventListener('input', function () {
      updateStrength(passwordIn.value);
    });
  }

  /* ── Submit ─────────────────────────────────────────────────── */
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      clearErr(usernameErr);
      clearErr(emailErr);
      clearErr(passwordErr);
      clearErr(confirmErr);
      if (formError) formError.classList.remove('show');

      var username = usernameIn  ? usernameIn.value.trim()  : '';
      var email    = emailIn     ? emailIn.value.trim()     : '';
      var password = passwordIn  ? passwordIn.value         : '';
      var confirm  = confirmIn   ? confirmIn.value          : '';

      var valid = true;

      if (!username || username.length < 2) {
        setErr(usernameErr, 'Username must be at least 2 characters.');
        valid = false;
      } else if (usernameChecked && !usernameAvailable) {
        setErr(usernameErr, 'That username is already taken.');
        valid = false;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setErr(emailErr, 'Enter a valid email address.');
        valid = false;
      }
      if (!password || passwordScore(password) < 3) {
        setErr(passwordErr, '8+ characters, one uppercase and one number required.');
        valid = false;
      }
      if (password !== confirm) {
        setErr(confirmErr, 'Passwords do not match.');
        valid = false;
      }
      if (!valid) return;

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Creating account…';
      }

      fetch('http://localhost:3000/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username, email: email, password: password })
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (!res.ok) {
            if (formError) {
              formError.textContent = res.data.message || 'Registration failed.';
              formError.classList.add('show');
            }
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Create account'; }
            return;
          }
          if (form) form.style.display = 'none';
          if (formSuccess) {
            formSuccess.textContent = 'Account created! Check your email to verify your address before signing in.';
            formSuccess.classList.add('show');
          }
        })
        .catch(function () {
          if (formError) {
            formError.textContent = 'Could not reach the server. Please try again.';
            formError.classList.add('show');
          }
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Create account'; }
        });
    });
  }
})();
