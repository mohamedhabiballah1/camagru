/* editor.js — webcam, rAF canvas preview, sticker capture, sidebar */
(function () {
  'use strict';

  requireAuth();

  var STICKER_COUNT = 27;
  var STICKER_BASE  = '/assets/overlays/';

  /* ── DOM ───────────────────────────────────────────────────── */
  var video         = document.getElementById('webcamVideo');
  var canvas        = document.getElementById('previewCanvas');
  var captureBtn    = document.getElementById('captureBtn');
  var fileInput     = document.getElementById('fileInput');
  var uploadBtn     = document.getElementById('uploadTriggerBtn');
  var stickerRow    = document.getElementById('stickerRow');
  var myPhotosPanel = document.getElementById('myPhotosPanel');
  var panelEmpty    = document.getElementById('panelEmpty');

  var selectedStickerId = null;
  var stickerImg        = null;
  var rafId             = null;
  var uploadedFile      = null;
  var previewingUpload  = false;
  var uploadImage       = null;

  /* ── Webcam ────────────────────────────────────────────────── */
  function startWebcam() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      .then(function (stream) {
        video.srcObject = stream;
        video.play();
        startRaf();
      })
      .catch(function () {
        /* getUserMedia not available (no HTTPS in dev) — upload-only mode */
        if (canvas) canvas.style.background = '#111';
      });
  }

  /* ── requestAnimationFrame loop ────────────────────────────── */
  function startRaf() {
    if (rafId) cancelAnimationFrame(rafId);
    function draw() {
      if (previewingUpload && uploadImage) {
        drawFrame(uploadImage);
      } else if (video && video.readyState >= 2) {
        drawFrame(video);
      }
      rafId = requestAnimationFrame(draw);
    }
    draw();
  }

  function drawFrame(source) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var sw  = source.videoWidth  || source.naturalWidth  || source.width  || 512;
    var sh  = source.videoHeight || source.naturalHeight || source.height || 512;
    var size = Math.min(sw, sh);
    var sx   = (sw - size) / 2;
    var sy   = (sh - size) / 2;

    canvas.width  = 512;
    canvas.height = 512;

    /* Mirror video (selfie) */
    if (source === video) {
      ctx.save();
      ctx.translate(512, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(source, sx, sy, size, size, 0, 0, 512, 512);
    if (source === video) ctx.restore();

    /* Overlay sticker */
    if (stickerImg && stickerImg.complete && selectedStickerId) {
      ctx.drawImage(stickerImg, 0, 0, 512, 512);
    }
  }

  /* ── Build sticker list ─────────────────────────────────────── */
  function buildStickerRow() {
    if (!stickerRow) return;
    stickerRow.innerHTML = '';
    for (var i = 1; i <= STICKER_COUNT; i++) {
      (function (id) {
        var img = document.createElement('img');
        img.src = STICKER_BASE + id + '.png';
        img.alt = 'Sticker ' + id;
        img.className = 'sticker-item';
        img.setAttribute('data-id', String(id));
        img.addEventListener('click', function () { selectSticker(id, img); });
        stickerRow.appendChild(img);
      })(i);
    }
  }

  function selectSticker(id, el) {
    selectedStickerId = id;

    /* visual selection */
    var items = stickerRow.querySelectorAll('.sticker-item');
    for (var i = 0; i < items.length; i++) {
      items[i].classList.remove('selected');
    }
    el.classList.add('selected');

    /* load sticker image for canvas */
    var img = new Image();
    img.src = STICKER_BASE + id + '.png';
    img.onload = function () { stickerImg = img; };

    /* enable capture */
    if (captureBtn) captureBtn.disabled = false;

    /* update hint */
    var hint = captureBtn ? captureBtn.parentNode.querySelector('div:last-child div:last-child') : null;
    if (hint) hint.textContent = '';
  }

  /* ── Upload from disk ───────────────────────────────────────── */
  if (uploadBtn) {
    uploadBtn.addEventListener('click', function () {
      if (fileInput) fileInput.click();
    });
  }

  if (fileInput) {
    fileInput.addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (!file) return;

      /* Validate type + size */
      var allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      var ext = file.name.split('.').pop().toLowerCase();
      var allowedExt = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
      if (allowed.indexOf(file.type) === -1 || allowedExt.indexOf(ext) === -1) {
        showToast('Only JPEG, PNG, GIF, and WebP images are allowed.', 'error');
        fileInput.value = '';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        showToast('Image must be under 5 MB.', 'error');
        fileInput.value = '';
        return;
      }

      uploadedFile     = file;
      previewingUpload = true;

      var reader = new FileReader();
      reader.onload = function (ev) {
        var img = new Image();
        img.onload = function () {
          uploadImage = img;
          if (!rafId) startRaf();
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ── Capture ────────────────────────────────────────────────── */
  if (captureBtn) {
    captureBtn.addEventListener('click', function () {
      if (!selectedStickerId) return;
      doCapture();
    });
  }

  function doCapture() {
    if (captureBtn) {
      captureBtn.disabled = true;
      captureBtn.classList.add('loading');
    }

    /* draw a clean frame (no sticker) for upload — server adds sticker */
    var cleanCanvas = document.createElement('canvas');
    cleanCanvas.width  = 512;
    cleanCanvas.height = 512;
    var ctx = cleanCanvas.getContext('2d');

    var source = (previewingUpload && uploadImage) ? uploadImage : video;
    var sw   = source.videoWidth  || source.naturalWidth  || 512;
    var sh   = source.videoHeight || source.naturalHeight || 512;
    var size = Math.min(sw, sh);
    var sx   = (sw - size) / 2;
    var sy   = (sh - size) / 2;

    if (source === video) {
      ctx.save();
      ctx.translate(512, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(source, sx, sy, size, size, 0, 0, 512, 512);
    if (source === video) ctx.restore();

    cleanCanvas.toBlob(function (blob) {
      if (!blob) {
        showToast('Could not capture photo.', 'error');
        resetCaptureBtn();
        return;
      }
      uploadPhoto(blob);
    }, 'image/jpeg', 0.92);
  }

  function uploadPhoto(blob) {
    var fd = new FormData();
    fd.append('photo', uploadedFile || blob, 'capture.jpg');
    fd.append('stickerId', String(selectedStickerId));

    var token = getToken();
    var headers = { 'x-xsrf-token': getCsrfToken() };
    if (token) headers['Authorization'] = 'Bearer ' + token;

    fetch('http://localhost:3000/api/images', {
      method: 'POST',
      headers: headers,
      body: fd
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        if (!res.ok) {
          showToast(res.data.message || 'Upload failed.', 'error');
          return;
        }
        showToast('Photo saved!', 'success');
        prependThumb(res.data.image);
        uploadedFile     = null;
        previewingUpload = false;
        uploadImage      = null;
        if (fileInput) fileInput.value = '';
        resetCaptureBtn();
      })
      .catch(function () {
        showToast('Upload failed — network error.', 'error');
        resetCaptureBtn();
      });
  }

  function resetCaptureBtn() {
    if (captureBtn) {
      captureBtn.disabled = !selectedStickerId;
      captureBtn.classList.remove('loading');
    }
  }

  /* ── Side panel thumbnails ──────────────────────────────────── */
  /* Both prependThumb and loadMyPhotos insert .thumb-item into #myPhotosPanel directly */

  function getThumbContainer() {
    var grid = document.getElementById('thumbGrid');
    if (!grid) {
      grid = document.createElement('div');
      grid.id = 'thumbGrid';
      grid.className = 'thumb-grid';
      if (myPhotosPanel) myPhotosPanel.appendChild(grid);
    }
    return grid;
  }

  function prependThumb(img) {
    if (!myPhotosPanel) return;
    if (panelEmpty) panelEmpty.style.display = 'none';
    var grid = getThumbContainer();
    grid.insertBefore(buildThumb(img), grid.firstChild);
  }

  function buildThumb(img) {
    var wrap = document.createElement('div');
    wrap.className = 'thumb-item';

    var photo = document.createElement('img');
    photo.src = 'http://localhost:3000' + img.image_url;
    photo.alt = '';

    var delBtn = document.createElement('button');
    delBtn.className = 'thumb-delete';
    delBtn.title = 'Delete';
    var icon = document.createElement('i');
    icon.className = 'ti ti-trash';
    delBtn.appendChild(icon);
    delBtn.addEventListener('click', function () { deletePhoto(img.id, wrap); });

    wrap.appendChild(photo);
    wrap.appendChild(delBtn);
    return wrap;
  }

  function deletePhoto(id, wrap) {
    if (!window.confirm('Delete this photo? This cannot be undone.')) return;

    apiFetch('/api/images/' + id, { method: 'DELETE' })
      .then(function (r) {
        if (r.ok) {
          wrap.remove();
          showToast('Photo deleted.', 'success');
          var grid = document.getElementById('thumbGrid');
          if (grid && grid.children.length === 0) {
            if (panelEmpty) panelEmpty.style.display = '';
          }
        } else {
          return r.json().then(function (d) { showToast(d.message || 'Delete failed.', 'error'); });
        }
      })
      .catch(function () { showToast('Delete failed.', 'error'); });
  }

  function loadMyPhotos() {
    apiFetch('/api/images/mine')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var images = data.images || [];
        if (!images.length) return;
        if (panelEmpty) panelEmpty.style.display = 'none';
        var grid = getThumbContainer();
        images.forEach(function (img) { grid.appendChild(buildThumb(img)); });
      })
      .catch(function () {});
  }

  /* ── Init ───────────────────────────────────────────────────── */
  buildStickerRow();
  startWebcam();
  loadMyPhotos();

})();
