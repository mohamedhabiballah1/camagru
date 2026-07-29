/* utils.js — shared helpers, loaded before every page script */
var API = 'https://camagru-31fy.onrender.com';

function getToken() { return localStorage.getItem('token'); }
function getUser() {
  try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch (e) { return null; }
}
function isLoggedIn() { return !!getToken(); }

/* ── URL query helper (replaces URLSearchParams for FF41/Chrome46) ────── */
function getQueryParam(name) {
  var search = window.location.search;
  if (!search || search.length < 2) return null;
  var pairs = search.slice(1).split('&');
  for (var i = 0; i < pairs.length; i++) {
    var eq = pairs[i].indexOf('=');
    if (eq === -1) continue;
    var k = decodeURIComponent(pairs[i].slice(0, eq).replace(/\+/g, ' '));
    var v = decodeURIComponent(pairs[i].slice(eq + 1).replace(/\+/g, ' '));
    if (k === name) return v;
  }
  return null;
}

/* ── XSS-safe text helper ─────────────────────────────────────────────── */
function sanitize(str) {
  var d = document.createElement('div');
  d.textContent = String(str == null ? '' : str);
  return d.innerHTML;
}

/* ── Toast notifications ──────────────────────────────────────────────── */
function showToast(message, type) {
  var t = type || 'info';
  var container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  var toast = document.createElement('div');
  toast.className = 'toast toast-' + t;

  var icon = document.createElement('i');
  if (t === 'success') icon.className = 'ti ti-circle-check';
  else if (t === 'error') icon.className = 'ti ti-circle-x';
  else icon.className = 'ti ti-info-circle';

  var msg = document.createElement('span');
  msg.textContent = message;

  toast.appendChild(icon);
  toast.appendChild(msg);
  container.appendChild(toast);

  requestAnimationFrame(function () {
    requestAnimationFrame(function () { toast.classList.add('show'); });
  });

  setTimeout(function () {
    toast.classList.remove('show');
    setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300);
  }, 3800);
}

/* ── XHR-based apiFetch (same promise API as fetch, FF41/Chrome46 safe) ─ */
function apiFetch(url, options) {
  return new Promise(function (resolve, reject) {
    options = options || {};
    var xhr    = new XMLHttpRequest();
    var method = (options.method || 'GET').toUpperCase();

    xhr.open(method, API + url, true);
    xhr.withCredentials = true;

    var token = getToken();
    if (token) {
      xhr.setRequestHeader('Authorization', 'Bearer ' + token);
    }

    var body       = options.body || null;
    var isFormData = (typeof FormData !== 'undefined') && (body instanceof FormData);

    if (!isFormData) {
      /* application/json for all non-multipart requests */
      xhr.setRequestHeader('Content-Type', 'application/json');
    }
    /* FormData: browser sets Content-Type with correct boundary automatically */

    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      var responseText = xhr.responseText;
      var status       = xhr.status;
      /* Return a fetch-compatible response object */
      resolve({
        ok:     status >= 200 && status < 300,
        status: status,
        json: function () {
          return new Promise(function (rs, rj) {
            try { rs(JSON.parse(responseText)); }
            catch (e) { rj(e); }
          });
        },
        text: function () {
          return Promise.resolve(responseText);
        }
      });
    };

    xhr.onerror = function () {
      showToast('Network error — please check your connection.', 'error');
      reject(new Error('Network error'));
    };

    if (body) {
      if (isFormData) {
        xhr.send(body);
      } else if (typeof body === 'string') {
        xhr.send(body);
      } else {
        xhr.send(JSON.stringify(body));
      }
    } else {
      xhr.send();
    }
  });
}

/* ── Auth guards ──────────────────────────────────────────────────────── */
function requireAuth() {
  if (!isLoggedIn()) { window.location.href = '/login.html'; }
}

function redirectIfAuth() {
  if (isLoggedIn()) { window.location.href = '/gallery.html'; }
}

/* ── Date formatter ───────────────────────────────────────────────────── */
function formatDate(str) {
  if (!str) return '';
  var d = new Date(str);
  if (isNaN(d.getTime())) return str;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
