/* landing.js — demo account cards + scroll-reveal animation */
(function () {
  'use strict';

  var DEMO_PASSWORD = 'Demo1234';
  var DEMO_ACCOUNTS = [
    { username: 'demo_maya', color: '#6c47ff' },
    { username: 'demo_liam', color: '#ff6b6b' },
    { username: 'demo_aria', color: '#12b886' },
    { username: 'demo_noah', color: '#f59f00' },
    { username: 'demo_zoe',  color: '#3b82f6' }
  ];

  function buildDemoCard(acc) {
    var card = document.createElement('div');
    card.className = 'demo-card reveal-item';

    var avatar = document.createElement('div');
    avatar.className = 'demo-avatar';
    avatar.style.background = acc.color;
    avatar.textContent = acc.username.charAt(5).toUpperCase();

    var name = document.createElement('div');
    name.className = 'demo-username';
    name.textContent = acc.username;

    var tag = document.createElement('div');
    tag.className = 'demo-tag';
    tag.textContent = 'test account';

    var btn = document.createElement('a');
    btn.className = 'btn btn-primary btn-sm';
    btn.href = '/login.html?u=' + encodeURIComponent(acc.username) +
               '&p=' + encodeURIComponent(DEMO_PASSWORD) + '&auto=1';
    btn.textContent = 'Sign in';

    card.appendChild(avatar);
    card.appendChild(name);
    card.appendChild(tag);
    card.appendChild(btn);
    return card;
  }

  function renderDemoAccounts() {
    var grid = document.getElementById('demoAccountGrid');
    if (!grid) return;
    for (var i = 0; i < DEMO_ACCOUNTS.length; i++) {
      grid.appendChild(buildDemoCard(DEMO_ACCOUNTS[i]));
    }
  }

  /* ── Scroll reveal via IntersectionObserver ─────────────────── */
  function initReveal() {
    var targets = document.querySelectorAll('.reveal, .reveal-stagger');
    if (!('IntersectionObserver' in window)) {
      for (var i = 0; i < targets.length; i++) targets[i].classList.add('in-view');
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      for (var j = 0; j < entries.length; j++) {
        if (entries[j].isIntersecting) {
          entries[j].target.classList.add('in-view');
          observer.unobserve(entries[j].target);
        }
      }
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

    for (var k = 0; k < targets.length; k++) observer.observe(targets[k]);
  }

  renderDemoAccounts();
  initReveal();
})();
