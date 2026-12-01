/* 全站：单行原型演示条（文档流占位，不 fixed 盖住内容） */
(function () {
  'use strict';
  var BAR_H = 28;
  function depthAsset(name) {
    var p = (location && location.pathname) || '';
    if (/\/(games|cases)\//.test(p)) return '../' + name;
    return name;
  }
  function isGamePage() { return /\/games\//.test((location && location.pathname) || ''); }
  function text() {
    var G = (window.OPS_CONFIG && OPS_CONFIG.legal) || {};
    return G.prototype || '原型演示，非正式投放。正式投放须已备案域名并走官方小程序/小游戏容器，不要用 H5 在微信内传播。';
  }
  function ensureHead() {
    var head = document.head; if (!head) return;
    if (!head.querySelector('meta[name="robots"]')) {
      var m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow'; head.appendChild(m);
    }
    if (!head.querySelector('link[rel="icon"]')) {
      var a = document.createElement('link'); a.rel = 'icon'; a.type = 'image/svg+xml'; a.href = depthAsset('favicon.svg'); head.appendChild(a);
      var b = document.createElement('link'); b.rel = 'icon'; b.href = depthAsset('favicon.ico'); head.appendChild(b);
    }
  }
  function css() {
    if (document.getElementById('cmp-css')) return;
    var st = document.createElement('style'); st.id = 'cmp-css';
    st.textContent = [
      '.k-proto{position:relative;z-index:40;box-sizing:border-box;height:' + BAR_H + 'px;max-height:' + BAR_H + 'px;background:#3a2410;color:#f3e6cf;border-bottom:1px solid #8a6230;padding:0 10px;font-size:12px;line-height:' + BAR_H + 'px;display:flex;align-items:center;gap:8px;overflow:hidden;white-space:nowrap;cursor:pointer}',
      '.k-proto b{flex:none;background:#e8b15a;color:#2a1a08;font-size:12px;letter-spacing:.3px;padding:0 6px;border-radius:3px;line-height:18px;font-weight:700}',
      '.k-proto span{overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1}',
      '.k-proto .k-proto-more{flex:none;border:0;background:transparent;color:#f3e6cf;font:inherit;font-size:12px;text-decoration:underline;cursor:pointer;padding:0 2px;min-height:24px}',
      '.k-proto.is-open{height:auto;max-height:none;white-space:normal;line-height:1.45;align-items:flex-start;padding:6px 10px;cursor:pointer}',
      '.k-proto.is-open span{white-space:normal;overflow:visible;text-overflow:unset}',

      '.k-proto.is-badge{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));top:auto;right:auto;transform:translateX(-50%);z-index:6;height:24px;max-height:24px;width:auto;max-width:40vw;line-height:24px;border:1px solid #8a6230;border-radius:12px;padding:0 10px;box-shadow:0 4px 16px #0006;pointer-events:auto}',
      '.k-proto.is-badge span,.k-proto.is-badge .k-proto-more{display:none}',
      '.k-proto-foot{display:flex;flex-wrap:wrap;gap:8px 14px;padding:10px 16px;font-size:12px}',
      '.k-proto-foot button,.k-proto-foot a{background:none;border:0;color:inherit;text-decoration:underline;cursor:pointer;min-height:44px;padding:0 4px;font:inherit}',
      /* 游戏页：横条在流中占位时，把全屏层下移，避免挡住 HUD/暂停 */
      'html.has-k-proto-bar{--k-proto-h:' + BAR_H + 'px}',
      'html.has-k-proto-bar #gl,html.has-k-proto-bar .hud,html.has-k-proto-bar .screen,html.has-k-proto-bar .nogl{top:var(--k-proto-h,' + BAR_H + 'px) !important;height:auto !important;bottom:0 !important}',
      'html.has-k-proto-bar .back{top:calc(var(--k-proto-h,' + BAR_H + 'px) + max(8px, env(safe-area-inset-top))) !important}',
      '.ou-banner{display:none !important}',
      '@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}'
    ].join('');
    document.head.appendChild(st);
  }
  function hidePageBanners() {
    document.querySelectorAll('.ou-banner').forEach(function (el) { el.style.display = 'none'; });
  }
  function setBarMode(bar, badge) {
    if (badge) {
      bar.classList.add('is-badge');
      bar.classList.remove('is-open');
      document.documentElement.classList.remove('has-k-proto-bar');
      if (bar.querySelector('span')) bar.querySelector('span').textContent = '';
      var btn = bar.querySelector('.k-proto-more');
      if (btn) btn.style.display = 'none';
    } else {
      bar.classList.remove('is-badge');
      bar.style.transform = '';
      document.documentElement.classList.add('has-k-proto-bar');
      bar.querySelector('span').textContent = text();
      var btn = bar.querySelector('.k-proto-more');
      if (btn) { btn.style.display = ''; btn.textContent = bar.classList.contains('is-open') ? '收起' : '说明'; }
    }
    syncProtoHeight(bar);
  }
  function watchGame(bar) {
    if (!isGamePage()) return;
    var hud = document.getElementById('hud');
    function sync() {
      var playing = hud && hud.classList.contains('on');
      setBarMode(bar, !!playing);
    }
    sync();
    if (hud && window.MutationObserver) {
      new MutationObserver(sync).observe(hud, { attributes: true, attributeFilter: ['class'] });
    }
    document.addEventListener('click', function () { setTimeout(sync, 0); }, true);
  }
  function syncProtoHeight(bar) {
    var h = bar.classList.contains('is-badge') ? 0 : Math.round(bar.getBoundingClientRect().height);
    document.documentElement.style.setProperty('--k-proto-h', h + 'px');
    try { window.dispatchEvent(new Event('k-proto-change')); } catch (e) {}
  }
  function setOpen(bar, open) {
    if (bar.classList.contains('is-badge')) return;
    bar.classList.toggle('is-open', !!open);
    var btn = bar.querySelector('.k-proto-more');
    if (btn) btn.textContent = open ? '收起' : '说明';
    bar.setAttribute('aria-expanded', open ? 'true' : 'false');
    syncProtoHeight(bar);
  }
  function mountBar() {
    hidePageBanners();
    if (document.querySelector('.k-proto')) return document.querySelector('.k-proto');
    var bar = document.createElement('div');
    bar.className = 'k-proto';
    bar.setAttribute('role', 'note');
    bar.setAttribute('aria-expanded', 'false');
    bar.title = '点击查看完整说明';
    bar.innerHTML = '<b>原型演示</b><span></span><button type="button" class="k-proto-more">说明</button>';
    bar.querySelector('span').textContent = text();
    document.body.insertBefore(bar, document.body.firstChild);
    document.documentElement.classList.add('has-k-proto-bar');
    bar.addEventListener('click', function (ev) {
      if (bar.classList.contains('is-badge')) return;
      ev.preventDefault();
      setOpen(bar, !bar.classList.contains('is-open'));
    });
    if (isGamePage()) watchGame(bar);
    syncProtoHeight(bar);
    return bar;
  }
  function openPrivacy() { if (window.OpsUI && OpsUI.openPrivacy) OpsUI.openPrivacy(); }
  function openLegal() {
    if (window.OpsUI && OpsUI.openLegal) OpsUI.openLegal();
    else if (window.OpsUI && OpsUI.openRules) OpsUI.openRules();
  }
  function clearData() {
    if (!confirm('确定清除本机全部演示数据？此操作不可恢复。')) return;
    if (window.Ops && Ops.clearLocalData) Ops.clearLocalData();
    else { try { localStorage.clear(); } catch (e) {} }
    location.reload();
  }
  function mountFoot() {
    if (isGamePage() || document.getElementById('cmp-foot')) return;
    var foot = document.createElement('div');
    foot.id = 'cmp-foot';
    foot.className = 'k-proto-foot';
    foot.innerHTML = '<button type="button" data-cmp="privacy">隐私说明</button><button type="button" data-cmp="legal">活动规则</button><button type="button" data-cmp="clear">清除本机数据</button>';
    var host = document.querySelector('.k-footer') || document.body;
    host.appendChild(foot);
    foot.querySelector('[data-cmp="privacy"]').onclick = openPrivacy;
    foot.querySelector('[data-cmp="legal"]').onclick = openLegal;
    foot.querySelector('[data-cmp="clear"]').onclick = clearData;
  }
  function go() { ensureHead(); css(); mountBar(); hidePageBanners(); mountFoot(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
  else go();
})();
