/* utils.js — shared helpers, loaded before every page script */
var API = 'http://localhost:3000';

function getToken() { return localStorage.getItem('token'); }
function getUser() {
  try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch (e) { return null; }
}
function isLoggedIn() { return !!getToken(); }

function getCsrfToken() {
  var m = document.cookie.match(/(?:^|;\s*)xsrf-token=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}

function sanitize(str) {
  var d = document.createElement('div');
  d.textContent = String(str == null ? '' : str);
  return d.innerHTML;
}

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
    setTimeout(function () { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 300);
  }, 3800);
}

function apiFetch(url, options) {
  options = options || {};
  var headers = options.headers ? Object.assign({}, options.headers) : {};
  var token = getToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;
  var method = (options.method || 'GET').toUpperCase();
  if (method === 'POST' || method === 'PUT' || method === 'DELETE' || method === 'PATCH') {
    headers['x-xsrf-token'] = getCsrfToken();
  }
  if (options.body && typeof options.body === 'string') {
    if (!headers['Content-Type']) headers['Content-Type'] = 'application/json';
  }
  options.headers = headers;
  options.credentials = 'include';
  return fetch(API + url, options).catch(function (err) {
    showToast('Network error — please check your connection.', 'error');
    throw err;
  });
}

function requireAuth() {
  if (!isLoggedIn()) { window.location.href = '/login.html'; }
}

function redirectIfAuth() {
  if (isLoggedIn()) { window.location.href = '/index.html'; }
}

function formatDate(str) {
  if (!str) return '';
  var d = new Date(str);
  if (isNaN(d.getTime())) return str;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
