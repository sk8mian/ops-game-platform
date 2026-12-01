/* 案例页壳：顶部返回、说明、可选中性容器（非正式官方 UI）。 */
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]); }); }
  var CHROME = {
    h5: null,
    'douyin-cam': { title: '相机特效容器（示意）', hint: '非正式官方界面' },
    'douyin-game': { title: '小游戏容器（示意）', hint: '非正式官方界面' },
    'douyin-live': { title: '直播互动容器（示意）', hint: '非正式官方界面' },
    'wechat-mp': { title: '小程序容器（示意）', hint: '非正式官方界面' }
  };
  function find(id) {
    var list = window.CASE_CATALOG || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function mount(id, opts) {
    opts = opts || {};
    var c = find(id); if (!c) return;
    document.title = c.title + ' · 案例库';
    var app = document.getElementById('app');
    if (!app) { app = document.createElement('div'); app.id = 'app'; document.body.appendChild(app); }
    var wrap = document.createElement('div');
    var chrome = CHROME[c.platform];
    var playCls = c.playable.indexOf('模拟') >= 0 ? 'sim' : 'play';
    wrap.innerHTML =
      '<div class="cs-top"><a class="cs-back" href="../cases.html">‹ 案例库</a><h1>' + esc(c.title) + '</h1>' +
      '<div class="cs-pills"><span class="cs-pill">' + esc(c.goal) + '</span><span class="cs-pill">' + esc(c.type) + '</span>' +
      '<span class="cs-pill">' + esc(c.platformLabel) + '</span><span class="cs-pill ' + playCls + '">' + esc(c.playable) + '</span></div></div>' +
      '<p class="cs-note">⚠ ' + esc(c.ship) + (window.OPS_CONFIG && OPS_CONFIG.demoBanner ? ' ' + esc(OPS_CONFIG.demoBanner) + '。' : '') + '</p>' +
      '<div class="cs-stage"><div class="cs-phone' + (chrome ? '' : ' plain') + '" id="csPhone">' +
      (chrome ? '<div class="cs-chrome" aria-hidden="true"><span class="dot"></span><span>' + esc(chrome.title) + '</span><small>' + esc(chrome.hint) + '</small><span class="caps"><i></i><b></b></span></div>' : '') +
      '<div class="cs-app" id="csApp"></div></div>' +
      '<aside class="cs-meta"><h2>案例说明</h2><dl>' +
      '<dt>为什么适合</dt><dd>' + esc(c.why) + '</dd>' +
      '<dt>玩法</dt><dd>' + esc(c.play) + '</dd>' +
      '<dt>运营机制</dt><dd>' + esc(c.ops) + '</dd>' +
      '<dt>关注指标</dt><dd>' + esc(c.kpi) + '</dd>' +
      '<dt>制作量</dt><dd>' + esc(c.effort) + '</dd>' +
      '<dt>后端依赖</dt><dd>' + esc(c.backend) + '</dd>' +
      '</dl></aside></div>';
    document.body.insertBefore(wrap, app);
    document.getElementById('csApp').appendChild(app);
    if (opts.onMount) opts.onMount(app, c);
    return c;
  }
  window.CaseShell = { mount: mount, find: find, esc: esc };
})();
