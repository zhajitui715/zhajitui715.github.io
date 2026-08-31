// ============================================================
// 作品集交互：渲染作品列表、时间码动画、全屏播放器
// ============================================================

(function () {
  'use strict';

  var works = window.WORKS || [];

  /* 线上版视频/封面走多个 jsDelivr 镜像 CDN，卡住自动切换；本地/分享版走本地路径 */
  var isOnline = !(location.protocol === 'file:' ||
                   location.hostname === 'localhost' ||
                   location.hostname === '127.0.0.1');
  // 候选线路：多个 jsDelivr 官方镜像 + 国内镜像 + GitHub Pages 原站兜底
  var CDN_BASES = isOnline ? [
    'https://cdn.jsdelivr.net/gh/zhajitui715/zhajitui715.github.io@main',
    'https://fastly.jsdelivr.net/gh/zhajitui715/zhajitui715.github.io@main',
    'https://gcore.jsdelivr.net/gh/zhajitui715/zhajitui715.github.io@main',
    'https://testingcf.jsdelivr.net/gh/zhajitui715/zhajitui715.github.io@main',
    'https://cdn.jsdmirror.com/gh/zhajitui715/zhajitui715.github.io@main',
    ''
  ] : [''];

  // 取主线路地址（封面等场景用）
  function mediaUrl(path) {
    if (!path) return '';
    if (path.indexOf('data:') === 0 || path.indexOf('http') === 0) return path;
    var base = CDN_BASES[0];
    return base ? base + '/' + path : path;
  }

  // 返回全部候选地址（视频播放时自动切换线路用）
  function mediaUrls(path) {
    if (!path) return [];
    if (path.indexOf('data:') === 0 || path.indexOf('http') === 0) return [path];
    return CDN_BASES.map(function (base) {
      return base ? base + '/' + path : path;
    });
  }

  /* ---------- 工具 ---------- */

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
            '<img class="frame-img" src="' + escapeHTML(mediaUrl(w.cover)) + '" alt="' + title + ' 封面" loading="lazy">' +
            '<span class="frame-scrim" aria-hidden="true"></span>' +
            '<span class="frame-play" aria-hidden="true">▶ 播放</span>' +
          '</button>' +
        '</article>'
      );
    }).join('');
  }

  /* ---------- 全屏播放器 ---------- */

  var player = document.getElementById('player');
  var video = document.getElementById('player-video');
  var playerTitle = document.getElementById('player-title');
  var playerMeta = document.getElementById('player-meta');
  var lastFocused = null;

  // ---------- 多线路自动切换：当前线路卡住 10 秒无进展就换下一条 ----------

  var sourceIndex = 0;      // 当前使用的线路序号
  var candidateUrls = [];   // 当前作品的候选地址列表
  var stallTimer = null;    // 卡住检测定时器

  function clearStallTimer() {
    if (stallTimer) {
      clearTimeout(stallTimer);
      stallTimer = null;
    }
  }

  // 切换到下一条线路；全部失败则保持现状（播放器显示原生错误）
  function switchSource() {
    sourceIndex++;
    if (sourceIndex >= candidateUrls.length) {
      clearStallTimer();
      return;
    }
    var pos = video.currentTime || 0;   // 记住播放位置，切换线路后接着播
    video.src = candidateUrls[sourceIndex];
    video.load();
    video.play().catch(function () { /* 静音后由用户手动播放 */ });
    if (pos) {
      try { video.currentTime = pos; } catch (e) { /* 忽略 */ }
    }
    armStallTimer();
  }

  // 开启卡住检测：10 秒内没有可播放数据就判定当前线路不通
  function armStallTimer() {
    clearStallTimer();
    stallTimer = setTimeout(function () {
      // readyState >= 3 表示已经有可播放数据，不算卡住
      if (video.readyState < 3) {
        switchSource();
      }
    }, 10000);
  }

  if (video) {
    // 线路出错 / 卡住时自动切换
    video.addEventListener('error', function () {
      clearStallTimer();
      switchSource();
    });
    video.addEventListener('stalled', armStallTimer);
    video.addEventListener('waiting', armStallTimer);
    video.addEventListener('playing', clearStallTimer);
    video.addEventListener('canplay', clearStallTimer);
  }

  function openPlayer(btn) {
    if (!player) return;
    lastFocused = btn;
    // 生成候选线路列表，先试第一条（主线路）
    candidateUrls = mediaUrls(btn.dataset.video);
    sourceIndex = 0;
    video.poster = mediaUrl(btn.dataset.cover) || '';
    playerTitle.textContent = btn.dataset.title;
    playerMeta.textContent = btn.dataset.meta;
    player.hidden = false;
    document.body.classList.add('no-scroll');
    if (candidateUrls.length) {
      video.src = candidateUrls[0];
      video.load();
      // 用户手势触发的自动播放
      video.play().catch(function () { /* 静音后由用户手动播放 */ });
      armStallTimer();
    }
    var closeBtn = player.querySelector('.player-close');
    if (closeBtn) closeBtn.focus();
  }

  function closePlayer() {
    if (!player) return;
    clearStallTimer();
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
