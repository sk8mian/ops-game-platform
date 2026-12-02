/* 案例页壳：顶部返回、说明、中性容器（非正式官方 UI）。 */
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]); }); }
  function find(id) {
    var list = window.CASE_CATALOG || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function chromeHTML(c) {
    var p = c.platform;
    if (p === 'h5') return { cls: 'plain', top: '', bottom: '' };
    if (p === 'douyin-game' || p === 'douyin-cam' || p === 'douyin-live') {
      var src = p === 'douyin-live' ? '来自直播挂载' : (p === 'douyin-cam' ? '拍同款挑战' : '来自视频挂载');
      return {
        cls: 'dy',
        top: '<div class="cs-chrome cs-dy" aria-hidden="true">' +
          '<span class="src">' + esc(src) + ' · 示意容器，非正式官方界面</span>' +
          '<span class="side">侧边栏</span></div>',
        bottom: p === 'douyin-live' ? '' : '<div class="cs-dy-foot" aria-hidden="true"><span>添加到侧边栏（示意）</span><span>去拍视频</span></div>'
      };
    }
    if (p === 'wechat-mp') {
      var tabs = (c.tabs && c.tabs.length) ? c.tabs : ['首页', '任务', '卡包', '我的'];
      return {
        cls: 'wxmp',
        top: '<div class="cs-chrome cs-wx" aria-hidden="true"><span class="wx-title">' + esc(c.mpTitle || c.title) + '</span>' +
          '<span class="caps" title="胶囊按钮示意"><i></i><b></b></span></div>' +
          '<div class="cs-wx-hint">小程序容器示意 · 非正式官方界面</div>',
        bottom: '<nav class="cs-tabbar" aria-label="小程序底部导航示意">' + tabs.map(function (t, i) {
          return '<button type="button" class="cs-tab' + (i === 0 ? ' on' : '') + '" data-tab="' + i + '"><i></i><span>' + esc(t) + '</span></button>';
        }).join('') + '</nav>'
      };
    }
    if (p === 'wechat-game') {
      return {
        cls: 'wxgame',
        top: '<div class="cs-chrome cs-wx cs-wx-game" aria-hidden="true"><span>小游戏容器示意 · 非正式官方界面</span><span class="caps" title="胶囊按钮示意"><i></i><b></b></span></div>',
        bottom: ''
      };
    }
    return {
      cls: '',
      top: '<div class="cs-chrome" aria-hidden="true"><span class="dot"></span><span>容器示意</span><small>非正式官方界面</small><span class="caps"><i></i><b></b></span></div>',
      bottom: ''
    };
  }
  function mount(id, opts) {
    opts = opts || {};
    var c = find(id); if (!c) return;
    document.title = c.title + ' · 案例库';
    var app = document.getElementById('app');
    if (!app) { app = document.createElement('div'); app.id = 'app'; document.body.appendChild(app); }
    var wrap = document.createElement('div');
    var ch = chromeHTML(c);
    var playCls = (c.playable || '').indexOf('模拟') >= 0 ? 'sim' : 'play';
    wrap.innerHTML =
      '<div class="cs-top"><a class="cs-back" href="../cases.html">‹ 案例库</a><h1>' + esc(c.title) + '</h1>' +
      '<div class="cs-pills"><span class="cs-pill">' + esc(c.goal) + '</span><span class="cs-pill">' + esc(c.type) + '</span>' +
      '<span class="cs-pill">' + esc(c.platformLabel) + '</span>' +
      (c.viral ? '<span class="cs-pill">' + esc(c.viral) + '</span>' : '') +
      '<span class="cs-pill ' + playCls + '">' + esc(c.playable) + '</span></div></div>' +
      '<p class="cs-note">⚠ ' + esc(c.ship) + (window.OPS_CONFIG && OPS_CONFIG.demoBanner ? ' ' + esc(OPS_CONFIG.demoBanner) : '') + '</p>' +
      '<div class="cs-stage"><div class="cs-phone ' + ch.cls + '" id="csPhone">' +
      ch.top + '<div class="cs-app" id="csApp"></div>' + ch.bottom +
      '</div>' +
      '<aside class="cs-meta" id="csMeta"><h2>案例说明</h2><dl>' +
      '<dt>目标</dt><dd>' + esc(c.goal) + '。' + esc(c.why) + '</dd>' +
      '<dt>玩法</dt><dd>' + esc(c.play) + '</dd>' +
      '<dt>KPI</dt><dd>' + esc(c.kpi) + '</dd>' +
      '<dt>需要的数据 / 能力</dt><dd>' + esc(c.need || c.backend) + '</dd>' +
      '<dt>待补充</dt><dd>' + esc(c.todo || '【待填】正式奖品与主体、平台审核与类目、埋点方案。') + '</dd>' +
      '</dl></aside></div>';
    document.body.insertBefore(wrap, app);
    document.getElementById('csApp').appendChild(app);
    if (opts.onMount) opts.onMount(app, c);
    return c;
  }
  window.CaseShell = { mount: mount, find: find, esc: esc };
})();
