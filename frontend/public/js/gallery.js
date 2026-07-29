/* gallery.js — public gallery, pagination, modal, likes, comments */
(function () {
  'use strict';

  var PAGE_SIZE   = 5;
  var currentPage = 1;
  var totalPages  = 1;
  var openImageId = null;

  /* ── Boot ─────────────────────────────────────────────────── */
  function init() {
    if (isLoggedIn()) {
      var cta = document.getElementById('heroCta');
      if (cta) {
        cta.innerHTML = '';
        var a = document.createElement('a');
        a.href = '/editor.html';
        a.className = 'btn btn-primary';
        a.textContent = 'Open editor';
        cta.appendChild(a);
      }
    } else {
      var banner = document.getElementById('guestBanner');
      if (banner) banner.classList.remove('hidden');
    }
    loadGallery(1);
    wireModal();
  }

  /* ── Gallery fetch ─────────────────────────────────────────── */
  function loadGallery(page) {
    var grid = document.getElementById('galleryGrid');
    if (!grid) return;
    grid.innerHTML = '<div class="gallery-loading">Loading photos…</div>';
    var pag = document.getElementById('pagination');
    if (pag) pag.innerHTML = '';

    apiFetch('/api/images?page=' + page)
      .then(function (r) { return r.json(); })
      .then(function (data) {
        currentPage = data.page || page;
        var images  = Array.isArray(data.images) ? data.images : [];
        var total   = data.total || 0;
        totalPages  = total ? Math.ceil(total / PAGE_SIZE) : 1;

        grid.innerHTML = '';

        if (!images.length) {
          var empty = document.createElement('div');
          empty.className = 'gallery-empty';
          var icon = document.createElement('i');
          icon.className = 'ti ti-camera-off';
          var p = document.createElement('p');
          p.textContent = 'No photos yet. Be the first to share!';
          empty.appendChild(icon);
          empty.appendChild(p);
          grid.appendChild(empty);
          return;
        }

        for (var i = 0; i < images.length; i++) {
          grid.appendChild(buildCard(images[i]));
        }
        renderPagination(currentPage, totalPages);
      })
      .catch(function () {
        if (grid) {
          grid.innerHTML = '';
          var err = document.createElement('div');
          err.className = 'gallery-empty';
          err.textContent = 'Could not load photos. Please try again.';
          grid.appendChild(err);
        }
        showToast('Could not load gallery.', 'error');
      });
  }

  /* ── Build card ────────────────────────────────────────────── */
  function buildCard(img) {
    var card = document.createElement('div');
    card.className = 'img-card';

    var photoDiv = document.createElement('div');
    photoDiv.className = 'img-card-photo';

    var image = document.createElement('img');
    image.src = API + img.image_url;
    image.alt = '';
    image.loading = 'lazy';

    var badge = document.createElement('div');
    badge.className = 'img-card-badge';

    var av = document.createElement('div');
    av.className = 'card-avatar';
    av.textContent = img.username ? img.username.charAt(0).toUpperCase() : '?';

    var uname = document.createElement('span');
    uname.textContent = img.username || 'Unknown';

    badge.appendChild(av);
    badge.appendChild(uname);
    photoDiv.appendChild(image);
    photoDiv.appendChild(badge);

    var footer = document.createElement('div');
    footer.className = 'img-card-footer';

    var likeSpan = document.createElement('span');
    likeSpan.className = 'card-stat';
    var likeIcon = document.createElement('i');
    likeIcon.className = 'ti ti-heart';
    var likeCnt = document.createElement('span');
    likeCnt.textContent = String(img.likes_count || 0);
    likeSpan.appendChild(likeIcon);
    likeSpan.appendChild(likeCnt);

    var commSpan = document.createElement('span');
    commSpan.className = 'card-stat';
    var commIcon = document.createElement('i');
    commIcon.className = 'ti ti-message-circle';
    var commCnt = document.createElement('span');
    commCnt.textContent = String(img.comments_count || 0);
    commSpan.appendChild(commIcon);
    commSpan.appendChild(commCnt);

    footer.appendChild(likeSpan);
    footer.appendChild(commSpan);
    card.appendChild(photoDiv);
    card.appendChild(footer);

    card.addEventListener('click', function () { openModal(img); });
    return card;
  }

  /* ── Pagination ────────────────────────────────────────────── */
  function renderPagination(page, total) {
    var el = document.getElementById('pagination');
    if (!el || total <= 1) return;
    el.innerHTML = '';

    function addBtn(label, targetPage, opts) {
      opts = opts || {};
      var btn = document.createElement('button');
      btn.className = 'page-btn' + (opts.active ? ' active' : '');
      btn.textContent = label;
      btn.disabled = !!opts.disabled;
      if (!opts.disabled) {
        btn.addEventListener('click', function () { loadGallery(targetPage); });
      }
      el.appendChild(btn);
    }

    function addEllipsis() {
      var span = document.createElement('span');
      span.className = 'page-ellipsis';
      span.textContent = '…';
      el.appendChild(span);
    }

    addBtn('Prev', page - 1, { disabled: page <= 1 });

    /* windowed page numbers: first, last, and a small range around current */
    var windowSize = 1;
    var pages = [];
    pages.push(1);
    for (var i = page - windowSize; i <= page + windowSize; i++) {
      if (i > 1 && i < total) pages.push(i);
    }
    if (total > 1) pages.push(total);

    var lastShown = 0;
    for (var j = 0; j < pages.length; j++) {
      var p = pages[j];
      if (p <= lastShown) continue;
      if (lastShown && p > lastShown + 1) addEllipsis();
      addBtn(String(p), p, { active: p === page, disabled: p === page });
      lastShown = p;
    }

    addBtn('Next', page + 1, { disabled: page >= total });
  }

  /* ── Modal wiring ──────────────────────────────────────────── */
  function wireModal() {
    var backdrop = document.getElementById('imageModal');
    var closeBtn = document.getElementById('modalClose');
    var form     = document.getElementById('modalCommentForm');
    var likeBtn  = document.getElementById('modalLikeBtn');

    if (closeBtn) {
      closeBtn.addEventListener('click', closeModal);
    }
    if (backdrop) {
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) closeModal();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeModal();
    });
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        submitComment();
      });
    }
    if (likeBtn) {
      likeBtn.addEventListener('click', function () {
        if (!isLoggedIn()) { showToast('Sign in to like photos.', 'info'); return; }
        toggleLike();
      });
    }
  }

  /* ── Open modal ────────────────────────────────────────────── */
  function openModal(img) {
    openImageId = img.id;

    var backdrop = document.getElementById('imageModal');
    var imgEl    = document.getElementById('modalImg');
    var author   = document.getElementById('modalAuthor');
    var dateEl   = document.getElementById('modalDate');
    var avatar   = document.getElementById('modalAvatar');
    var likeCnt  = document.getElementById('modalLikeCount');
    var commCnt  = document.getElementById('modalCommentCount');
    var form     = document.getElementById('modalCommentForm');
    var likeBtn  = document.getElementById('modalLikeBtn');

    if (imgEl)   imgEl.src = API + img.image_url;
    if (author)  author.textContent  = img.username || 'Unknown';
    if (avatar)  avatar.textContent  = img.username ? img.username.charAt(0).toUpperCase() : '?';
    if (dateEl)  dateEl.textContent  = formatDate(img.created_at);
    if (likeCnt) likeCnt.textContent = String(img.likes_count || 0);
    if (commCnt) commCnt.textContent = String(img.comments_count || 0);

    if (likeBtn) {
      likeBtn.disabled = !isLoggedIn();
      likeBtn.classList.remove('liked');
    }
    if (form) {
      if (isLoggedIn()) form.classList.remove('hidden');
      else              form.classList.add('hidden');
    }

    var input = document.getElementById('modalCommentInput');
    if (input) input.value = '';

    if (backdrop) {
      backdrop.classList.add('open');
      document.body.style.overflow = 'hidden';
    }

    loadComments(img.id);

    if (isLoggedIn()) {
      apiFetch('/api/images/' + img.id + '/liked')
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (likeBtn && d.liked) likeBtn.classList.add('liked');
        })
        .catch(function () {});
    }
  }

  function closeModal() {
    var backdrop = document.getElementById('imageModal');
    if (backdrop) {
      backdrop.classList.remove('open');
      document.body.style.overflow = '';
    }
    openImageId = null;
  }

  /* ── Comments ──────────────────────────────────────────────── */
  function loadComments(imageId) {
    var list = document.getElementById('modalCommentsList');
    if (!list) return;
    list.innerHTML = '';

    apiFetch('/api/images/' + imageId + '/comments')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var comments = data.comments || [];
        if (!comments.length) {
          var p = document.createElement('p');
          p.className = 'modal-no-comments';
          p.textContent = 'No comments yet.';
          list.appendChild(p);
          return;
        }
        for (var i = 0; i < comments.length; i++) {
          list.appendChild(buildComment(comments[i]));
        }
        list.scrollTop = list.scrollHeight;
      })
      .catch(function () {});
  }

  function buildComment(c) {
    var item = document.createElement('div');
    item.className = 'comment-item';

    var av = document.createElement('div');
    av.className = 'comment-avatar';
    av.textContent = c.username ? c.username.charAt(0).toUpperCase() : '?';

    var body = document.createElement('div');
    body.className = 'comment-body';

    var uname = document.createElement('div');
    uname.className = 'comment-author';
    uname.textContent = c.username || 'Unknown';

    var text = document.createElement('div');
    text.className = 'comment-text';
    text.textContent = c.content; /* textContent prevents XSS */

    var time = document.createElement('div');
    time.className = 'comment-time';
    time.textContent = formatDate(c.created_at);

    body.appendChild(uname);
    body.appendChild(text);
    body.appendChild(time);
    item.appendChild(av);
    item.appendChild(body);
    return item;
  }

  function submitComment() {
    if (!openImageId) return;
    var input = document.getElementById('modalCommentInput');
    if (!input) return;
    var content = input.value.trim();
    if (!content) return;

    var btn = document.querySelector('#modalCommentForm button[type="submit"]');
    if (btn) btn.disabled = true;

    apiFetch('/api/images/' + openImageId + '/comment', {
      method: 'POST',
      body:   JSON.stringify({ content: content })
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data.comment) {
          showToast(data.message || 'Failed to post comment.', 'error');
          if (btn) btn.disabled = false;
          return;
        }
        input.value = '';
        var list = document.getElementById('modalCommentsList');
        if (list) {
          var empty = list.querySelector('.modal-no-comments');
          if (empty) empty.parentNode.removeChild(empty);
          list.appendChild(buildComment(data.comment));
          list.scrollTop = list.scrollHeight;
        }
        var cnt = document.getElementById('modalCommentCount');
        if (cnt) cnt.textContent = String(parseInt(cnt.textContent || '0', 10) + 1);
        if (btn) btn.disabled = false;
      })
      .catch(function () {
        showToast('Could not post comment.', 'error');
        if (btn) btn.disabled = false;
      });
  }

  /* ── Like ──────────────────────────────────────────────────── */
  function toggleLike() {
    if (!openImageId) return;
    var likeBtn = document.getElementById('modalLikeBtn');
    var likeCnt = document.getElementById('modalLikeCount');
    if (!likeBtn) return;

    likeBtn.disabled = true;

    apiFetch('/api/images/' + openImageId + '/like', { method: 'POST' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.liked) {
          likeBtn.classList.add('liked');
          if (likeCnt) likeCnt.textContent = String(parseInt(likeCnt.textContent || '0', 10) + 1);
        } else {
          likeBtn.classList.remove('liked');
          if (likeCnt) likeCnt.textContent = String(Math.max(0, parseInt(likeCnt.textContent || '0', 10) - 1));
        }
        likeBtn.disabled = false;
      })
      .catch(function () {
        showToast('Could not update like.', 'error');
        if (likeBtn) likeBtn.disabled = false;
      });
  }

  init();
})();
