// ============================================================
// 作品集交互：渲染作品列表、时间码动画、全屏播放器
// ============================================================

(function () {
  'use strict';

  var works = window.WORKS || [];
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 工具 ---------- */

  // 把秒数格式化成 时:分:秒:帧 (24fps)
  function formatTC(seconds) {
    var s = Math.max(0, seconds);
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var sec = Math.floor(s % 60);
    var f = Math.floor((s - Math.floor(s)) * 24);
    function pad(n, w) {
      n = String(n);
      while (n.length < w) n = '0' + n;
      return n;
    }
    return pad(h, 2) + ':' + pad(m, 2) + ':' + pad(sec, 2) + ':' + pad(f, 2);
  }

  function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- 渲染作品列表 ---------- */

  var listEl = document.getElementById('reel-list');

  function renderWorks() {
    if (!listEl || !works.length) return;

    listEl.innerHTML = works.map(function (w, i) {
      var no = String(i + 1).padStart(2, '0');
      var title = escapeHTML(w.title);
      var titleEn = w.titleEn ? '<p class="reel-en">' + escapeHTML(w.titleEn) + '</p>' : '';
      var desc = w.desc ? '<p class="reel-desc">' + escapeHTML(w.desc) + '</p>' : '';
      var tags = (w.tags || []).map(function (t) {
        return '<li>' + escapeHTML(t) + '</li>';
      }).join('');
      // 只显示填写了内容的字段
      var metaRows = [
        ['时长', w.duration],
        ['画幅', w.ratio],
        ['年份', w.year],
        ['规格', w.format]
      ].filter(function (row) { return row[1]; }).map(function (row) {
        return '<div><dt>' + escapeHTML(row[0]) + '</dt><dd>' + escapeHTML(row[1]) + '</dd></div>';
      }).join('');

      return (
        '<article class="reel" id="work-' + escapeHTML(w.id) + '">' +
          '<div class="reel-rail">' +
            '<span class="reel-no">REEL ' + no + '</span>' +
            '<h3 class="reel-title">' + title + '</h3>' +
            titleEn +
            '<dl class="reel-meta">' + metaRows + '</dl>' +
            desc +
            (tags ? '<ul class="reel-tags">' + tags + '</ul>' : '') +
          '</div>' +
          '<button class="frame" type="button" aria-haspopup="dialog"' +
            ' aria-label="播放：' + title + '"' +
            ' data-video="' + escapeHTML(w.video) + '"' +
            ' data-cover="' + escapeHTML(w.cover) + '"' +
            ' data-title="' + title + '"' +
            ' data-meta="REEL ' + no + ' · ' + escapeHTML(w.duration) + ' · ' + escapeHTML(w.format) + '">' +
            '<span class="frame-holes" aria-hidden="true"></span>' +
            '<img class="frame-img" src="' + escapeHTML(w.cover) + '" alt="' + title + ' 封面" loading="lazy">' +
            '<span class="frame-scrim" aria-hidden="true"></span>' +
            '<span class="frame-play" aria-hidden="true">▶ 播放</span>' +
            '<span class="frame-tc" aria-hidden="true">00:00:00:00</span>' +
          '</button>' +
        '</article>'
      );
    }).join('');

    bindFrames();
  }

  /* ---------- 时间码动画（进入视野开始走，离开暂停） ---------- */

  function bindFrames() {
    var frames = listEl.querySelectorAll('.frame');
    var io = 'IntersectionObserver' in window && !reducedMotion
      ? new IntersectionObserver(onFrameVisible, { rootMargin: '120px' })
      : null;

    frames.forEach(function (frame) {
      var tcEl = frame.querySelector('.frame-tc');
      var state = { raf: null, last: 0, t: 0 };
      if (!io) {
        tcEl.textContent = formatTC(0);
        return;
      }
      io.observe(frame);

      function stop() {
        if (state.raf) { cancelAnimationFrame(state.raf); state.raf = null; }
      }

      function tick(now) {
        if (!state.last) state.last = now;
        state.t += (now - state.last) / 1000;
        state.last = now;
        tcEl.textContent = formatTC(state.t);
        state.raf = requestAnimationFrame(tick);
      }

      frame._tcStop = stop;
      frame._tcStart = function () {
        stop();
        state.last = 0;
        state.raf = requestAnimationFrame(tick);
      };
    });

    function onFrameVisible(entries) {
      entries.forEach(function (entry) {
        var fn = entry.isIntersecting ? entry.target._tcStart : entry.target._tcStop;
        if (fn) fn();
      });
    }
  }

  /* ---------- 全屏播放器 ---------- */

  var player = document.getElementById('player');
  var video = document.getElementById('player-video');
  var playerTitle = document.getElementById('player-title');
  var playerMeta = document.getElementById('player-meta');
  var lastFocused = null;

  function openPlayer(btn) {
    if (!player) return;
    lastFocused = btn;
    video.src = btn.dataset.video;
    video.poster = btn.dataset.cover || '';
    playerTitle.textContent = btn.dataset.title;
    playerMeta.textContent = btn.dataset.meta;
    player.hidden = false;
    document.body.classList.add('no-scroll');
    // 用户手势触发的自动播放
    video.play().catch(function () { /* 静音后由用户手动播放 */ });
    var closeBtn = player.querySelector('.player-close');
    if (closeBtn) closeBtn.focus();
  }

  function closePlayer() {
    if (!player) return;
    video.pause();
    video.removeAttribute('src');
    video.load();
    player.hidden = true;
    document.body.classList.remove('no-scroll');
    if (lastFocused) lastFocused.focus();
  }

  if (player) {
    listEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.frame');
      if (btn) openPlayer(btn);
    });
    player.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) closePlayer();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !player.hidden) closePlayer();
    });
  }

  /* ---------- 网站配置填充 ---------- */

  var site = window.SITE || {};

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el && text) el.textContent = text;
  }

  setText('brand-mark', site.brandMark);
  setText('brand', site.brand);
  setText('footer-brand', site.brand || '作品集');

  var mailEl = document.getElementById('contact-mail');
  if (mailEl && site.email) {
    mailEl.textContent = site.email;
    mailEl.href = 'mailto:' + site.email;
  }

  document.getElementById('year').textContent =
    site.year || new Date().getFullYear();

  /* 页面标题：站名 + 作品集（避免重复） */
  if (site.brand) {
    var pageTitle = (site.brandMark ? site.brandMark + ' · ' : '') + site.brand;
    if (pageTitle.indexOf('作品集') === -1) pageTitle += ' · 作品集';
    document.title = pageTitle;
  }

  renderWorks();
})();
