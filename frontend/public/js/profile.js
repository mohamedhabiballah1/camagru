/* profile.js — account details, password change, preferences */
(function () {
  'use strict';

  requireAuth();

  var profileInitials = document.getElementById('profileInitials');
  var profileUsername = document.getElementById('profileUsername');
  var profileEmail    = document.getElementById('profileEmail');

  /* username inline form */
  var usernameVal      = document.getElementById('usernameVal');
  var editUsernameBtn  = document.getElementById('editUsernameBtn');
  var usernameForm     = document.getElementById('usernameForm');
  var newUsernameIn    = document.getElementById('newUsername');
  var usernameFormErr  = document.getElementById('usernameFormErr');
  var saveUsernameBtn  = document.getElementById('saveUsernameBtn');
  var cancelUsernameBtn = document.getElementById('cancelUsernameBtn');

  /* email inline form */
  var emailVal        = document.getElementById('emailVal');
  var editEmailBtn    = document.getElementById('editEmailBtn');
  var emailForm       = document.getElementById('emailForm');
  var newEmailIn      = document.getElementById('newEmail');
  var emailFormErr    = document.getElementById('emailFormErr');
  var saveEmailBtn    = document.getElementById('saveEmailBtn');
  var cancelEmailBtn  = document.getElementById('cancelEmailBtn');

  /* password inline form */
  var editPasswordBtn   = document.getElementById('editPasswordBtn');
  var passwordForm      = document.getElementById('passwordForm');
  var currentPwdIn      = document.getElementById('currentPassword');
  var newPwdIn          = document.getElementById('newPassword');
  var confirmNewPwdIn   = document.getElementById('confirmNewPassword');
  var passwordFormErr   = document.getElementById('passwordFormErr');
  var savePasswordBtn   = document.getElementById('savePasswordBtn');
  var cancelPasswordBtn = document.getElementById('cancelPasswordBtn');

  /* preferences */
  var emailNotifToggle = document.getElementById('emailNotifToggle');

  /* session */
  var signOutBtn = document.getElementById('signOutBtn');

  var currentUser = {};

  /* ── Load profile ───────────────────────────────────────────── */
  function loadProfile() {
    apiFetch('/api/user/profile')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var u = data.user || {};
        currentUser = u;

        var initials = (u.username || '?').charAt(0).toUpperCase();
        if (profileInitials) profileInitials.textContent = initials;
        if (profileUsername) profileUsername.textContent = u.username || '';
        if (profileEmail)    profileEmail.textContent    = u.email    || '';
        if (usernameVal)     usernameVal.textContent     = u.username || '';
        if (emailVal)        emailVal.textContent        = u.email    || '';
        if (newUsernameIn)   newUsernameIn.value         = u.username || '';
        if (newEmailIn)      newEmailIn.value            = u.email    || '';
        if (emailNotifToggle) emailNotifToggle.checked   = u.email_notifications !== false;

        /* update localStorage */
        var stored = getUser() || {};
        stored.username = u.username;
        stored.email    = u.email;
        stored.email_notifications = u.email_notifications;
        localStorage.setItem('user', JSON.stringify(stored));
      })
      .catch(function () { showToast('Failed to load profile.', 'error'); });
  }

  /* ── Toggle inline form ─────────────────────────────────────── */
  function toggleForm(formEl, open) {
    if (!formEl) return;
    if (open) formEl.classList.remove('hidden');
    else      formEl.classList.add('hidden');
  }

  /* ── Username form ──────────────────────────────────────────── */
  if (editUsernameBtn) {
    editUsernameBtn.addEventListener('click', function () {
      toggleForm(usernameForm, true);
      if (newUsernameIn) { newUsernameIn.value = currentUser.username || ''; newUsernameIn.focus(); }
    });
  }
  if (cancelUsernameBtn) {
    cancelUsernameBtn.addEventListener('click', function () { toggleForm(usernameForm, false); });
  }
  if (saveUsernameBtn) {
    saveUsernameBtn.addEventListener('click', function () {
      if (usernameFormErr) usernameFormErr.textContent = '';
      var val = newUsernameIn ? newUsernameIn.value.trim() : '';
      if (!val || val.length < 2) {
        if (usernameFormErr) usernameFormErr.textContent = 'Username must be at least 2 characters.';
        return;
      }
      saveUsernameBtn.disabled = true;
      apiFetch('/api/user/update', {
        method: 'PUT',
        body: JSON.stringify({ username: val, email: currentUser.email })
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (!res.ok) {
            if (usernameFormErr) usernameFormErr.textContent = res.data.message || 'Update failed.';
            saveUsernameBtn.disabled = false;
            return;
          }
          currentUser.username = val;
          if (usernameVal)     usernameVal.textContent     = val;
          if (profileUsername) profileUsername.textContent = val;
          if (profileInitials) profileInitials.textContent = val.charAt(0).toUpperCase();
          var stored = getUser() || {};
          stored.username = val;
          localStorage.setItem('user', JSON.stringify(stored));
          saveUsernameBtn.disabled = false;
          toggleForm(usernameForm, false);
          showToast('Username updated.', 'success');
        })
        .catch(function () { showToast('Server error.', 'error'); saveUsernameBtn.disabled = false; });
    });
  }

  /* ── Email form ─────────────────────────────────────────────── */
  if (editEmailBtn) {
    editEmailBtn.addEventListener('click', function () {
      toggleForm(emailForm, true);
      if (newEmailIn) { newEmailIn.value = currentUser.email || ''; newEmailIn.focus(); }
    });
  }
  if (cancelEmailBtn) {
    cancelEmailBtn.addEventListener('click', function () { toggleForm(emailForm, false); });
  }
  if (saveEmailBtn) {
    saveEmailBtn.addEventListener('click', function () {
      if (emailFormErr) emailFormErr.textContent = '';
      var val = newEmailIn ? newEmailIn.value.trim() : '';
      if (!val || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
        if (emailFormErr) emailFormErr.textContent = 'Enter a valid email address.';
        return;
      }
      saveEmailBtn.disabled = true;
      apiFetch('/api/user/update', {
        method: 'PUT',
        body: JSON.stringify({ username: currentUser.username, email: val })
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (!res.ok) {
            if (emailFormErr) emailFormErr.textContent = res.data.message || 'Update failed.';
            saveEmailBtn.disabled = false;
            return;
          }
          currentUser.email = val;
          if (emailVal)     emailVal.textContent     = val;
          if (profileEmail) profileEmail.textContent = val;
          var stored = getUser() || {};
          stored.email = val;
          localStorage.setItem('user', JSON.stringify(stored));
          saveEmailBtn.disabled = false;
          toggleForm(emailForm, false);
          showToast('Email updated.', 'success');
        })
        .catch(function () { showToast('Server error.', 'error'); saveEmailBtn.disabled = false; });
    });
  }

  /* ── Password form ──────────────────────────────────────────── */
  if (editPasswordBtn) {
    editPasswordBtn.addEventListener('click', function () {
      toggleForm(passwordForm, true);
      if (currentPwdIn) currentPwdIn.focus();
    });
  }
  if (cancelPasswordBtn) {
    cancelPasswordBtn.addEventListener('click', function () {
      toggleForm(passwordForm, false);
      if (currentPwdIn)    currentPwdIn.value    = '';
      if (newPwdIn)        newPwdIn.value        = '';
      if (confirmNewPwdIn) confirmNewPwdIn.value  = '';
    });
  }
  if (savePasswordBtn) {
    savePasswordBtn.addEventListener('click', function () {
      if (passwordFormErr) passwordFormErr.textContent = '';
      var cur     = currentPwdIn    ? currentPwdIn.value    : '';
      var newPwd  = newPwdIn        ? newPwdIn.value        : '';
      var confirm = confirmNewPwdIn ? confirmNewPwdIn.value : '';

      if (!cur) {
        if (passwordFormErr) passwordFormErr.textContent = 'Enter your current password.';
        return;
      }
      if (!newPwd || !/^(?=.{8,})(?=.*[A-Z])(?=.*\d)/.test(newPwd)) {
        if (passwordFormErr) passwordFormErr.textContent = '8+ characters, one uppercase and one number.';
        return;
      }
      if (newPwd !== confirm) {
        if (passwordFormErr) passwordFormErr.textContent = 'Passwords do not match.';
        return;
      }

      savePasswordBtn.disabled = true;
      apiFetch('/api/user/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: cur, newPassword: newPwd })
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (!res.ok) {
            if (passwordFormErr) passwordFormErr.textContent = res.data.message || 'Update failed.';
            savePasswordBtn.disabled = false;
            return;
          }
          if (currentPwdIn)    currentPwdIn.value    = '';
          if (newPwdIn)        newPwdIn.value        = '';
          if (confirmNewPwdIn) confirmNewPwdIn.value  = '';
          savePasswordBtn.disabled = false;
          toggleForm(passwordForm, false);
          showToast('Password updated.', 'success');
        })
        .catch(function () { showToast('Server error.', 'error'); savePasswordBtn.disabled = false; });
    });
  }

  /* ── Preferences toggle ─────────────────────────────────────── */
  if (emailNotifToggle) {
    emailNotifToggle.addEventListener('change', function () {
      var val = emailNotifToggle.checked;
      apiFetch('/api/user/preferences', {
        method: 'PUT',
        body: JSON.stringify({ email_notifications: val })
      })
        .then(function (r) {
          if (!r.ok) {
            emailNotifToggle.checked = !val;
            showToast('Could not save preference.', 'error');
            return;
          }
          showToast('Preference saved.', 'success');
          var stored = getUser() || {};
          stored.email_notifications = val;
          localStorage.setItem('user', JSON.stringify(stored));
        })
        .catch(function () {
          emailNotifToggle.checked = !val;
          showToast('Server error.', 'error');
        });
    });
  }

  /* ── Sign out ───────────────────────────────────────────────── */
  if (signOutBtn) {
    signOutBtn.addEventListener('click', function () {
      localStorage.clear();
      window.location.href = '/login.html';
    });
  }

  loadProfile();
})();
