/* =====================================================================
   胡闹办公室：准点下班大作战 · 游戏引擎 + 剧情
   纯前端演示：不收集任何个人信息；抽奖 / 分享均为前端模拟。
   ===================================================================== */
(function () {
  'use strict';
  const A = window.ART;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const I = A.icon;

  /* ---------------- 配置：卖点 / 成就 / 奖池 ---------------- */
  const SP = [
    { id: 'multi', no: 1, icon: 'multi', c: '#7c6cff', title: '一人带多 AI 分身干活', short: '多分身',
      desc: '一台本子里同时跑起文案、数据、演示三个本地 AI 分身，按专长派活、并行推进，一个人就是一支小队。',
      scene: '<b>真实场景：</b>周报、竞品表、提案稿同时压过来，三个分身分头开工，你只负责拍板。' },
    { id: 'light', no: 2, icon: 'feather', c: '#ff8a4c', title: '轻薄便携', short: '轻薄',
      desc: '1kg 级轻薄机身（示例），单手就能拎走；咖啡桌、高铁小桌板，往杯子旁一放、翻盖即开讲。',
      scene: '<b>真实场景：</b>客户临时约在咖啡馆，随手一拎就出门，不用再背一包“砖头”。' },
    { id: 'battery', no: 3, icon: 'battery', c: '#22c39a', title: '长续航', short: '续航',
      desc: '从早上通勤用到傍晚开完会，电量依然剩一半多（示例数据），找不到插座也不慌。',
      scene: '<b>真实场景：</b>老会议室插座在维修，投屏、测算、改稿全靠一块电池撑到散会。' },
    { id: 'quiet', no: 4, icon: 'quiet', c: '#3fb6ff', title: '静音不烫', short: '静音',
      desc: '多个分身满负荷并行，机身依旧安静、摸着不烫手；临时开麦，背景干干净净。',
      scene: '<b>真实场景：</b>开放工位突然要接语音会，旁边风扇呼呼响，你这边一片安静。' },
    { id: 'offline', no: 5, icon: 'offline', c: '#1fc28c', title: '离线本地也能跑', short: '离线',
      desc: 'AI 模型就在本机运行：隧道、地库、飞机上没网也能整理纪要、核对数字，资料不出本机。',
      scene: '<b>真实场景：</b>高铁钻进长隧道一格信号都没有，纪要、报价、要点页照样按时交。' }
  ];
  const ACH = [
    { id: 'offline', icon: 'offline', name: '断网不慌', desc: '隧道断网时第一时间唤醒本地 AI 分身' },
    { id: 'light', icon: 'feather', name: '轻装上阵', desc: '随身包控制在 1.8kg 以内出发' },
    { id: 'army', icon: 'multi', name: '一人成军', desc: '午后八件急活全部完成，且至少 6 次派对专长' },
    { id: 'quiet', icon: 'quiet', name: '静音达人', desc: '临时语音会直接开麦，背景安静无风噪' },
    { id: 'battery', icon: 'battery', name: '满电下班', desc: '无电源会议室散会时电量仍不低于 50%' },
    { id: 'legend', icon: 'trophy', name: '准点传奇', desc: '以 S 级评价 18:00 准点下班' }
  ];
  const PRIZES = [
    { t: '准点下班壁纸包', c: '#ffcf5a' }, { t: '续命咖啡券', c: '#ff8a4c' }, { t: '谢谢参与', c: '#c9d2ee' },
    { t: '分身徽章', c: '#7c6cff' }, { t: '能量 +50', c: '#46e0c8' }, { t: '再来一次', c: '#ff6b9a' }
  ];
  const DEMO_NOTE = '「示例」权益 · 演示用，正式活动需后端防刷 · 不收集任何个人信息';

  /* ---------------- 状态 ---------------- */
  const S = { score: 0, battery: 100, sp: new Set(), ach: new Set(), draws: 0, shared: false, energy: 0, sound: true, flags: {}, playing: false, finished: false };
  try { const saved = JSON.parse(localStorage.getItem('hunao-office-ach') || '[]'); if (Array.isArray(saved)) saved.forEach(a => S.ach.add(a)); } catch (e) { /* 忽略 */ }
  const saveAch = () => { try { localStorage.setItem('hunao-office-ach', JSON.stringify([...S.ach])); } catch (e) { /* 忽略 */ } };

  /* ---------------- 音效（WebAudio 合成，用户点击后才启用） ---------------- */
  let AC = null;
  function ac() {
    if (!S.sound) return null;
    try {
      if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); }
      if (AC.state === 'suspended') AC.resume().catch(() => {});
      return AC;
    } catch (e) { return null; }
  }
  function tone(f, d, type = 'sine', v = .05, delay = 0, f2) {
    const c = ac(); if (!c) return;
    try {
      const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .05);
    } catch (e) { /* 忽略 */ }
  }
  const SFX = {
    click: () => tone(720, .07, 'triangle', .05),
    type: () => tone(1500 + Math.random() * 400, .02, 'square', .008),
    ok: () => { tone(660, .1, 'triangle', .05); tone(990, .16, 'triangle', .05, .08); },
    good: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .2, 'triangle', .05, i * .07)),
    bad: () => tone(240, .25, 'sawtooth', .03, 0, 140),
    whoosh: () => tone(260, .35, 'sine', .05, 0, 1300),
    pop: () => tone(520, .12, 'sine', .07, 0, 1200),
    alert: () => { tone(880, .12, 'square', .03); tone(660, .12, 'square', .03, .14); },
    fanfare: () => [523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, .26, 'triangle', .05, i * .11))
  };

  /* ---------------- DOM ---------------- */
  const VP = $('#viewport');
  const LAYERS = [{ el: $('#L0'), p: .55 }, { el: $('#L1'), p: 1 }, { el: $('#L2'), p: 1.35 }];
  const isPortrait = () => document.body.classList.contains('portrait');
  function layoutMode() {
    const p = window.innerWidth / window.innerHeight < .9;
    document.body.classList.toggle('portrait', p);
    setPanel(panelMode, true);
  }

  /* ---------------- 等待 / 跳过系统 ---------------- */
  let skipping = false, inCut = 0;
  const pending = new Set();
  function wait(ms) {
    if (skipping || !ms) return Promise.resolve();
    return new Promise(res => {
      const o = { r: res, t: setTimeout(() => { pending.delete(o); res(); }, ms) };
      pending.add(o);
    });
  }
  function doSkip() {
    if (!inCut) return;
    skipping = true;
    pending.forEach(o => { clearTimeout(o.t); o.r(); });
    pending.clear();
    SFX.click();
  }
  async function cutscene(fn) {
    inCut++; skipping = false; $('#skip').classList.remove('hidden');
    try { await fn(); } finally {
      inCut--; skipping = false; $('#skip').classList.add('hidden');
      hideDialog(); $$('.sbubble').forEach(b => b.remove());
    }
  }

  /* ---------------- 面板模式（竖屏时为舞台让出底部空间） ---------------- */
  let panelMode = 'none';
  const PANEL_H = { none: 0, dialog: 252, game: 430, pack: 434 };
  function setPanel(mode, silent) {
    panelMode = mode;
    const h = isPortrait() ? PANEL_H[mode] || 0 : 0;
    document.documentElement.style.setProperty('--vpb', h + 'px');
    $('#panel').classList.toggle('bare', mode === 'none');
    if (!silent) setTimeout(() => applyCam(0), 600);
  }

  /* ---------------- 场景 / 镜头 ---------------- */
  let cam = { x: 800, y: 500, z: 1 };
  let actors = {};
  const svgWrap = (inner) => `<svg xmlns="${NS}" viewBox="0 0 1600 1000" width="1600" height="1000">${inner}</svg>`;
  function loadScene(name) {
    const sc = A.SCENES[name]();
    VP.style.background = sc.bg;
    LAYERS[0].el.innerHTML = svgWrap(sc.far);
    LAYERS[1].el.innerHTML = svgWrap(sc.back + '<g id="actors"></g>' + sc.front + '<g id="actors2"></g><g id="fx"></g>');
    LAYERS[2].el.innerHTML = svgWrap(sc.fg);
    LAYERS.forEach(L => { L.svg = L.el.firstElementChild; });
    VP.className = ''; VP.dataset.scene = name;
    actors = {};
    applyCam(0);
  }
  function applyCam(ms = 0, ease = 'cubic-bezier(.45,0,.2,1)') {
    const W = VP.clientWidth, H = VP.clientHeight;
    if (!W || !H) return;
    const base = Math.max(W / 1600, H / 1000);
    LAYERS.forEach(L => {
      if (!L.svg) return;
      const z = 1 + (cam.z - 1) * L.p, s = base * z;
      const fx = 800 + (cam.x - 800) * L.p, fy = 500 + (cam.y - 500) * L.p;
      let tx = W / 2 - fx * s, ty = H / 2 - fy * s;
      tx = Math.min(0, Math.max(W - 1600 * s, tx));
      ty = Math.min(0, Math.max(H - 1000 * s, ty));
      L.svg.style.transition = ms ? `transform ${ms}ms ${ease}` : 'none';
      L.svg.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(4)})`;
    });
  }
  function camTo(x, y, z, ms = 1200, ease) {
    cam = { x, y, z };
    applyCam(skipping ? 0 : ms, ease);
    return wait(ms);
  }
  function camFor(desk, port, ms = 1200, ease) {
    const t = isPortrait() ? port : desk;
    return camTo(t[0], t[1], t[2], ms, ease);
  }
  if (window.ResizeObserver) new ResizeObserver(() => applyCam(0)).observe(VP);

  /* ---------------- 角色 ---------------- */
  function addActor(id, kind, x, y, o = {}) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'actor'); g.id = 'a-' + id;
    g.dataset.anim = o.anim || 'idle';
    const inner = A.AGENTS[kind] ? A.agent(kind, 'ag-' + id) : A.person(kind, 'c-' + id);
    g.innerHTML = `<g class="flipper"><g class="sc" style="transform:scale(${o.scale || 1})">${inner}</g></g>`;
    const parent = document.getElementById(o.parent || (o.front ? 'actors2' : 'actors'));
    parent.appendChild(g);
    const a = { id, g, x, y, kind, scale: o.scale || 1 };
    actors[id] = a;
    const eyes = g.querySelector('.eyes, .aeyes'); if (eyes) eyes.style.animationDelay = (-Math.random() * 5).toFixed(2) + 's';
    const fl = g.querySelector('.float'); if (fl) fl.style.animationDelay = (-Math.random() * 2.6).toFixed(2) + 's';
    setPos(a, x, y, 0);
    if (o.pose) pose(id, o.pose);
    if (o.expr) expr(id, o.expr);
    if (o.hidden) g.style.opacity = 0;
    return a;
  }
  function setPos(a, x, y, ms, ease = 'linear') {
    a.x = x; a.y = y;
    a.g.style.transition = ms && !skipping ? `transform ${ms}ms ${ease}, opacity .4s` : 'opacity .4s';
    a.g.style.transform = `translate(${x}px,${y}px)`;
  }
  const act = (id) => actors[id];
  function anim(id, name) { const a = act(id); if (!a) return; a.g.dataset.anim = name; const ag = a.g.querySelector('.agent'); if (ag) ag.dataset.state = name; }
  function expr(id, e) { const a = act(id); if (!a) return; const p = a.g.querySelector('.person'); if (p) p.dataset.expr = e; }
  function pose(id, p) { const a = act(id); if (!a) return; const el = a.g.querySelector('.person'); if (el) el.dataset.pose = p; }
  function scaleActor(id, s) { const a = act(id); if (!a) return; a.scale = s; a.g.querySelector('.sc').style.transform = `scale(${s})`; }
  function jump(id) { const a = act(id); if (!a) return; a.g.classList.remove('jump'); void a.g.getBBox; requestAnimationFrame(() => a.g.classList.add('jump')); setTimeout(() => a.g.classList.remove('jump'), 600); }
  async function walk(id, x, y, ms) {
    const a = act(id); if (!a) return;
    const hold = a.g.dataset.anim === 'hold';
    if (hold) a.g.classList.add('walking'); else anim(id, 'walk');
    setPos(a, x, y, ms);
    await wait(ms);
    if (hold) a.g.classList.remove('walking'); else anim(id, 'idle');
  }
  function setProp(id, slot, svg) { const a = act(id); if (!a) return; const g = a.g.querySelector('.' + slot); if (g) g.innerHTML = svg; }

  /* 分身从笔记本屏幕里“嗖”地跳出来 */
  async function popAgents(list, fromX, fromY) {
    for (const [key, x, y] of list) {
      let a = act(key);
      if (!a) a = addActor(key, key, fromX, fromY, { scale: .15, hidden: true });
      setPos(a, fromX, fromY, 0); scaleActor(key, .15); a.g.style.opacity = 0;
      burst(fromX, fromY - 30, A.AGENTS[key].c);
      SFX.pop();
      await wait(40);
      a.g.style.opacity = 1;
      setPos(a, x, y, 650, 'cubic-bezier(.3,1.5,.5,1)'); scaleActor(key, 1);
      anim(key, 'wave');
      await wait(380);
    }
    await wait(500);
    list.forEach(([k]) => anim(k, 'idle'));
  }
  async function recallAgents(keys, toX, toY) {
    for (const k of keys) {
      const a = act(k); if (!a) continue;
      setPos(a, toX, toY, 600, 'cubic-bezier(.6,-0.4,.7,1)'); scaleActor(k, .1);
      setTimeout(() => { if (a.g) a.g.style.opacity = 0; }, skipping ? 0 : 450);
      SFX.whoosh();
      await wait(220);
    }
    await wait(600);
    burst(toX, toY, '#9fe8ff');
  }

  /* ---------------- 场景内特效 ---------------- */
  function fx(svg) { const g = document.createElementNS(NS, 'g'); g.innerHTML = svg; const host = $('#fx'); if (host) host.appendChild(g); return g; }
  function burst(x, y, c) {
    const g = fx(`<g transform="translate(${x} ${y})"><circle class="burst" r="40" fill="none" stroke="${c}" stroke-width="8"/><circle class="burst" r="24" fill="${c}" opacity=".5" style="animation-delay:.08s"/></g>`);
    setTimeout(() => g.remove(), 1000);
  }
  function bubble(x, y, text, o = {}) {
    const fs = o.fs || 26, w = Math.max(80, [...text].reduce((s, ch) => s + (ch.charCodeAt(0) > 255 ? fs : fs * .58), 0) + 36), h = fs + 26;
    const bg = o.bg || '#fff', col = o.color || '#1e2250';
    const g = fx(`<g class="sbubble" transform="translate(${x} ${y})"><g filter="url(#f-soft)"><rect x="${-w / 2}" y="${-h - 16}" width="${w}" height="${h}" rx="${h / 2}" fill="${bg}" stroke="${o.stroke || '#1e2250'}" stroke-width="3"/>
      <path d="M-10 -18 L0 0 L10 -18Z" fill="${bg}" stroke="${o.stroke || '#1e2250'}" stroke-width="3"/><rect x="-12" y="-21" width="24" height="6" fill="${bg}"/></g>
      <text x="0" y="${-16 - h / 2 + fs * .36}" text-anchor="middle" font-size="${fs}" font-weight="900" fill="${col}">${text}</text></g>`);
    const life = o.ms == null ? 2600 : o.ms;
    if (life > 0) setTimeout(() => { const b = g.firstElementChild; if (b) b.classList.add('out'); setTimeout(() => g.remove(), 320); }, life);
    return g;
  }
  function flyDoc(x0, y0, x1, y1, color, kind = 'doc') {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'flyer');
    g.innerHTML = kind === 'plane' ? A.plane(color) : A.docSprite(color);
    g.style.transform = `translate(${x0}px,${y0}px) scale(.6)`;
    const host = $('#fx'); if (!host) return;
    host.appendChild(g);
    requestAnimationFrame(() => requestAnimationFrame(() => { g.style.transform = `translate(${x1}px,${y1}px) scale(.9) rotate(${kind === 'plane' ? -10 : 12}deg)`; }));
    setTimeout(() => { g.style.opacity = 0; }, 900);
    setTimeout(() => g.remove(), 1300);
  }
  function flash() { const f = $('#flash'); f.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on'))); }
  function shake() { VP.classList.remove('shake'); void VP.offsetWidth; VP.classList.add('shake'); setTimeout(() => VP.classList.remove('shake'), 800); }
  function sceneEl(sel) { return LAYERS[1].svg ? LAYERS[1].svg.querySelector(sel) : null; }

  /* ---------------- HUD ---------------- */
  function hudInit() {
    $('#hudSp').innerHTML = '<span class="sp-label">卖点</span>' + SP.map(s => `<span class="sp-slot" data-sp="${s.id}" style="--c:${s.c}" title="${s.title}">${I(s.icon)}</span>`).join('');
    updateHud();
  }
  function updateHud() {
    $('#hudScore').textContent = S.score;
    $('#hudBat').textContent = Math.round(S.battery) + '%';
    $('#batFill').style.width = Math.max(4, S.battery) + '%';
    $('.chip-bat').classList.toggle('low', S.battery < 20);
    $$('.sp-slot').forEach(el => el.classList.toggle('on', S.sp.has(el.dataset.sp)));
  }
  function setTime(t, actLabel) { $('#hudTime').textContent = t; if (actLabel != null) $('#hudAct').textContent = actLabel; }
  function setBattery(v, glow) { S.battery = Math.max(0, Math.min(100, v)); updateHud(); if (glow) { const c = $('.chip-bat'); c.classList.remove('glow'); void c.offsetWidth; c.classList.add('glow'); } }
  function addScore(n, label, at) {
    if (!n) return;
    S.score += n; updateHud();
    const chip = $('.chip-score'); chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump');
    const p = document.createElement('div'); p.className = 'pop';
    p.innerHTML = `+${n}<small>${label || '积分'}</small>`;
    let x = window.innerWidth / 2, y = window.innerHeight * .32;
    if (at) { const r = at.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top - 10; }
    p.style.left = Math.max(70, Math.min(window.innerWidth - 70, x)) + 'px'; p.style.top = y + 'px';
    $('#app').appendChild(p); setTimeout(() => p.remove(), 1400);
    SFX.ok();
  }
  function popBattery(d) {
    const chip = $('.chip-bat'), r = chip.getBoundingClientRect();
    const p = document.createElement('div'); p.className = 'pop minus'; p.textContent = `-${d}% 电量`;
    p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.bottom + 4) + 'px';
    $('#app').appendChild(p); setTimeout(() => p.remove(), 1400);
  }

  /* ---------------- 横幅 / 提示 ---------------- */
  let bannerT = 0;
  function banner(text, kind = 'alert', ms = 2600, ic) {
    const b = $('#banner');
    b.className = kind;
    b.innerHTML = I(ic || (kind === 'ok' ? 'check' : kind === 'msg' ? 'pen' : 'bolt')) + `<span>${text}</span>`;
    requestAnimationFrame(() => b.classList.add('show'));
    clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('show'), ms);
    if (kind === 'alert') SFX.alert(); else SFX.ok();
  }
  function toast(title, text, ic = 'trophy', ms = 3200) {
    const t = document.createElement('div'); t.className = 'toast';
    t.innerHTML = `<div class="tic">${I(ic)}</div><div><b>${title}</b><span>${text}</span></div>`;
    $('#toasts').appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 380); }, ms);
  }
  function unlockAch(id) {
    const a = ACH.find(x => x.id === id); if (!a) return;
    const isNew = !S.ach.has(id);
    S.ach.add(id); saveAch(); S.flags['ach_' + id] = true;
    toast(isNew ? '成就解锁' : '成就达成', a.name, a.icon);
    SFX.good();
  }

  /* ---------------- 对话框（头像 + 名字 + 打字机） ---------------- */
  const NAMES = { hero: '林小满', zhou: '老周 · 部门总监', song: '宋总 · 客户', zhuang: '大壮 · 隔壁工位', mo: '墨墨 · 文案分身', suan: '算算 · 数据分身', hui: '绘绘 · 演示分身', barista: '店员' };
  const portraitCache = {};
  let dlgState = null;
  const DLG = $('#dialog');
  function hideDialog() { DLG.classList.add('hidden'); $$('.actor.talking').forEach(g => g.classList.remove('talking')); }
  function showLine(who, text, o = {}) {
    DLG.classList.remove('hidden', 'done');
    DLG.classList.toggle('narr', !who);
    if (who) {
      if (!portraitCache[who]) portraitCache[who] = A.portrait(who);
      const pf = $('.pf', DLG);
      if (pf.dataset.who !== who) { pf.innerHTML = portraitCache[who]; pf.dataset.who = who; const p = pf.querySelector('.person'); if (p) p.dataset.expr = 'smile'; }
      const p = pf.querySelector('.person'); if (p) p.dataset.expr = o.face || 'smile';
    }
    $('.dlg-name b', DLG).textContent = who ? NAMES[who] : '旁白';
    $('.dlg-name em', DLG).textContent = o.tag || '';
    $$('.actor.talking').forEach(g => g.classList.remove('talking'));
    const speaker = act(o.actor || who); if (speaker && !o.tag) speaker.g.classList.add('talking');
    const el = $('.dlg-text', DLG);
    const chars = [...text];
    if (dlgState && dlgState.timer) clearInterval(dlgState.timer);
    dlgState = { typing: true, timer: 0, full: text };
    if (skipping) { el.textContent = text; dlgState.typing = false; DLG.classList.add('done'); return; }
    el.textContent = '';
    let i = 0;
    dlgState.timer = setInterval(() => {
      i++; el.textContent = chars.slice(0, i).join('');
      if (i % 2 === 0) SFX.type();
      if (i >= chars.length) { clearInterval(dlgState.timer); dlgState.typing = false; DLG.classList.add('done'); $$('.actor.talking').forEach(g => g.classList.remove('talking')); }
    }, 26);
  }
  function finishTyping() {
    if (dlgState && dlgState.typing) { clearInterval(dlgState.timer); $('.dlg-text', DLG).textContent = dlgState.full; dlgState.typing = false; DLG.classList.add('done'); $$('.actor.talking').forEach(g => g.classList.remove('talking')); return true; }
    return false;
  }
  let dlgAdvance = null;
  function say(who, text, o = {}) {
    if (panelMode !== 'dialog') setPanel('dialog');
    showLine(who, text, o);
    if (skipping) return Promise.resolve();
    return new Promise(res => {
      const p = { r: res, t: 0 };
      pending.add(p);
      dlgAdvance = () => { pending.delete(p); dlgAdvance = null; SFX.click(); res(); };
    });
  }
  DLG.addEventListener('click', () => { if (finishTyping()) return; if (dlgAdvance) dlgAdvance(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') { if (!DLG.classList.contains('hidden') && !$('#choices').children.length) { e.preventDefault(); if (finishTyping()) return; if (dlgAdvance) dlgAdvance(); } }
  });

  /* 选项 */
  function ask(who, text, options, o = {}) {
    setPanel('dialog');
    showLine(who, text, o);
    const box = $('#choices');
    box.innerHTML = '';
    return new Promise(res => {
      options.forEach((op, i) => {
        const b = document.createElement('button');
        b.className = 'choice'; b.style.animationDelay = (i * .08) + 's';
        const cost = op.cost != null ? `<span class="cost ${op.cost ? '' : 'free'}">${op.cost ? '耗电 ' + op.cost + '%' : '不耗电'}</span>` : '';
        b.innerHTML = `<span class="k">${'ABC'[i]}</span><span class="t">${op.t}</span>${cost}`;
        b.addEventListener('click', () => {
          b.classList.add('picked'); SFX.click(); finishTyping();
          setTimeout(() => { box.innerHTML = ''; hideDialog(); res(i); }, 160);
        }, { once: true });
        box.appendChild(b);
      });
    });
  }

  /* ---------------- 章节卡 / 转场 / 弹窗 ---------------- */
  function chapter(no, time, title, sub, spText) {
    const c = $('#chapter');
    c.innerHTML = `<div class="bar top"></div><div class="bar bot"></div><div class="ch-inner"><div class="ch-no">${no}</div><div class="ch-time">${time}</div><h2 class="ch-title">${title}</h2><p class="ch-sub">${sub}</p>${spText ? `<div class="ch-sp">${I('star')}本幕卖点：${spText}</div>` : ''}</div><div class="ch-tap">点击任意处继续</div>`;
    c.classList.remove('hidden');
    SFX.whoosh();
    return new Promise(res => {
      let done = false;
      const end = () => { if (done) return; done = true; c.classList.add('hidden'); c.removeEventListener('click', end); res(); };
      c.addEventListener('click', end);
      setTimeout(end, 3600);
    });
  }
  async function wipe(mid) {
    const w = $('#wipe');
    w.className = 'busy'; void w.offsetWidth; w.classList.add('in'); SFX.whoosh();
    await new Promise(r => setTimeout(r, 520));
    await mid();
    await new Promise(r => setTimeout(r, 120));
    w.classList.remove('in'); w.classList.add('out');
    await new Promise(r => setTimeout(r, 560));
    w.className = '';
  }
  function modal(html, o = {}) {
    const m = $('#modal');
    m.innerHTML = `<div class="mcard ${o.wide ? 'wide' : ''} ${o.cls || ''}">${o.noClose ? '' : `<button class="m-x" data-close aria-label="关闭">${I('close')}</button>`}${html}</div>`;
    m.classList.remove('hidden');
    return new Promise(res => {
      const close = (v) => { m.classList.add('hidden'); m.innerHTML = ''; m.onclick = null; res(v); };
      m.onclick = (e) => {
        const c = e.target.closest('[data-close]'); if (c) { SFX.click(); close(c.dataset.close || null); }
      };
      if (o.onOpen) o.onOpen(m, close);
    });
  }

  /* 卖点解锁卡 */
  async function unlockSP(id) {
    const s = SP.find(x => x.id === id);
    SFX.fanfare();
    await modal(`<div class="spcard" style="--c:${s.c}"><span class="m-kicker">卖点 ${s.no}/5 · 示例文案</span>
      <div class="sp-hero" id="spHero">${I(s.icon)}</div><h3>${s.title}</h3><p class="m-desc">${s.desc}</p><div class="sp-scene">${s.scene}</div>
      <div class="m-actions"><button class="btn" data-close="ok">${I('star')} 收下卖点卡</button></div></div>`, { noClose: true });
    // 飞入 HUD 卖点槽
    const slot = $(`.sp-slot[data-sp="${id}"]`);
    if (slot) {
      const r = slot.getBoundingClientRect();
      const f = document.createElement('div'); f.className = 'flyicon'; f.style.setProperty('--c', s.c); f.innerHTML = I(s.icon);
      f.style.left = (window.innerWidth / 2 - 22) + 'px'; f.style.top = (window.innerHeight / 2 - 22) + 'px';
      document.body.appendChild(f);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        f.style.transform = `translate(${r.left + r.width / 2 - window.innerWidth / 2}px, ${r.top + r.height / 2 - window.innerHeight / 2}px) scale(.6)`;
        f.style.opacity = 0;
      }));
      await new Promise(r2 => setTimeout(r2, 820));
      f.remove();
      S.sp.add(id); updateHud();
      slot.classList.remove('sp-pop'); void slot.offsetWidth; slot.classList.add('sp-pop');
      SFX.pop();
    } else { S.sp.add(id); updateHud(); }
  }

  /* =====================================================================
     小游戏 1：派单（拖拽或点选）
     ===================================================================== */
  const AGENT_KEYS = ['mo', 'suan', 'hui'];
  const KIND_ICON = { mo: 'pen', suan: 'grid', hui: 'slides' };
  function dispatch(tasks, opt) {
    return new Promise(resolve => {
      setPanel('game');
      hideDialog();
      const G = $('#game');
      G.classList.remove('hidden');
      const Q = tasks.map((t, i) => Object.assign({ i, state: 'wait' }, t));
      const AS = {}; AGENT_KEYS.forEach(k => { AS[k] = { busy: null, prog: 0, dur: 1 }; });
      let selected = null, timeLeft = opt.timeLimit || 0, paused = false, ended = false, done = 0, correct = 0, wrong = 0, last = performance.now(), eventFired = false;
      const ptsOk = opt.ptsOk || 15, ptsBad = opt.ptsBad || 6;
      G.innerHTML = `<div class="g-head"><div class="g-title">${opt.title}<small>${opt.sub || '先点任务卡，再点对口分身；也可以直接把卡片拖到分身上'}</small></div><div class="g-count" id="gCount">0/${Q.length}</div></div>
        ${opt.timeLimit ? '<div class="g-timer" id="gTimer"><i></i></div>' : ''}
        <div class="g-queue" id="gQueue"></div>
        <div class="g-docks">${AGENT_KEYS.map(k => { const a = A.AGENTS[k]; return `<button class="dock" data-k="${k}" style="--c:${a.c}"><div class="dp">${A.portrait(k)}</div><div class="dm"><div class="dn">${I(a.icon)}${a.name}</div><div class="dr" id="dr-${k}">${a.role} · 待命</div><div class="dbar"><i id="db-${k}"></i></div></div></button>`; }).join('')}</div>
        <div class="g-tip" id="gTip">${opt.tip || '派对专长：速度翻倍、积分更高；派错也能完成，只是慢一些'}</div>`;
      const qEl = $('#gQueue');
      const maxShow = () => isPortrait() ? 4 : 4;
      function renderQueue() {
        const waiting = Q.filter(t => t.state === 'wait');
        const show = waiting.slice(0, maxShow());
        qEl.innerHTML = '';
        if (!show.length) { qEl.innerHTML = `<div class="g-empty">${done >= Q.length ? '全部完成！' : '分身们正在加速处理中…'}</div>`; return; }
        show.forEach((t, idx) => {
          const c = document.createElement('div');
          c.className = 'tcard' + (selected === t ? ' sel' : '') + (opt.tutorial && done === 0 && idx === 0 && !selected ? ' hint' : '');
          c.style.setProperty('--c', A.AGENTS[t.k].c);
          c.dataset.k = t.k; c.dataset.i = t.i;
          c.innerHTML = `<div class="ti">${I(KIND_ICON[t.k])}</div><div class="tt">${t.t}<small>${t.s || ''}</small></div>`;
          bindCard(c, t);
          qEl.appendChild(c);
        });
        if (waiting.length > show.length) { const m = document.createElement('div'); m.className = 'g-more'; }
      }
      function highlightDocks(on) { $$('.dock', G).forEach(d => d.classList.toggle('target', on && !AS[d.dataset.k].busy)); }
      function select(t) { selected = selected === t ? null : t; SFX.click(); renderQueue(); highlightDocks(!!selected); }
      function bindCard(c, t) {
        c.addEventListener('pointerdown', (e) => {
          if (ended || paused) return;
          e.preventDefault();
          const sx = e.clientX, sy = e.clientY; let dragging = false, ghost = null;
          try { c.setPointerCapture(e.pointerId); } catch (er) { /* 忽略 */ }
          const move = (ev) => {
            if (!dragging && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 10) {
              dragging = true; ghost = c.cloneNode(true); ghost.classList.add('ghost'); ghost.classList.remove('hint', 'sel'); document.body.appendChild(ghost); highlightDocks(true);
            }
            if (dragging) {
              ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px';
              const el = document.elementFromPoint(ev.clientX, ev.clientY); const d = el && el.closest('.dock');
              $$('.dock', G).forEach(x => x.classList.toggle('target', x === d || (!d && !AS[x.dataset.k].busy)));
            }
          };
          const up = (ev) => {
            c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up);
            if (dragging) {
              ghost.remove(); highlightDocks(false);
              const el = document.elementFromPoint(ev.clientX, ev.clientY); const d = el && el.closest('.dock');
              if (d && ev.type === 'pointerup') assign(t, d.dataset.k);
            } else if (ev.type === 'pointerup') select(t);
          };
          c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
        });
      }
      $$('.dock', G).forEach(d => d.addEventListener('click', () => {
        if (ended || paused) return;
        if (!selected) { const first = Q.find(t => t.state === 'wait'); if (first) { select(first); } return; }
        assign(selected, d.dataset.k);
      }));
      function assign(t, k) {
        if (t.state !== 'wait') return;
        const dock = $(`.dock[data-k="${k}"]`, G);
        if (AS[k].busy) { dock.classList.remove('shakeit'); void dock.offsetWidth; dock.classList.add('shakeit'); $('#gTip').textContent = `${A.AGENTS[k].name}正忙，先派给别的分身吧`; SFX.bad(); return; }
        const ok = t.k === k;
        t.state = 'work'; selected = null;
        AS[k] = { busy: t, prog: 0, dur: ok ? (opt.okMs || 2300) : (opt.badMs || 4600), ok };
        anim(k, 'work');
        const a = act(k);
        if (a) bubble(a.x, a.y - 190, ok ? '专长对口 ×2！' : '不太擅长…加油', { fs: 22, bg: ok ? '#e6fff5' : '#fff3e0', stroke: ok ? '#12a070' : '#d9822b', color: ok ? '#0d6a4a' : '#9a4a0a', ms: 1300 });
        if (!ok && a) anim(k, 'work');
        $('#gTip').textContent = ok ? `派给${A.AGENTS[k].name}：专长对口，速度翻倍！` : `${A.AGENTS[k].name}不太擅长「${t.t}」，会慢一些`;
        ok ? SFX.ok() : SFX.bad();
        highlightDocks(false); renderQueue();
      }
      function complete(k) {
        const st = AS[k], t = st.busy;
        t.state = 'done'; done++;
        if (st.ok) correct++; else wrong++;
        AS[k] = { busy: null, prog: 0, dur: 1 };
        anim(k, 'idle');
        $('#db-' + k).style.width = '0%';
        $('#dr-' + k).textContent = A.AGENTS[k].role + ' · 待命';
        addScore(st.ok ? ptsOk : ptsBad, st.ok ? '专长对口' : '完成', $(`.dock[data-k="${k}"]`, G));
        const a = act(k);
        if (a && opt.outbox) flyDoc(a.x, a.y - 80, opt.outbox[0], opt.outbox[1], A.AGENTS[k].c);
        if (opt.onDone) opt.onDone(done);
        $('#gCount').textContent = `${done}/${Q.length}`;
        renderQueue(); highlightDocks(!!selected);
        if (opt.onEvent && !eventFired && done >= opt.eventAfter) {
          eventFired = true; paused = true; G.classList.add('hidden');
          Promise.resolve(opt.onEvent()).then(() => { G.classList.remove('hidden'); setPanel('game'); paused = false; last = performance.now(); });
        }
        if (done >= Q.length) finish();
      }
      function finish() {
        if (ended) return; ended = true;
        setTimeout(() => {
          G.classList.add('hidden'); G.innerHTML = '';
          AGENT_KEYS.forEach(k => anim(k, 'idle'));
          resolve({ done, correct, wrong, total: Q.length, timeLeft: Math.max(0, timeLeft) });
        }, 500);
      }
      function tick(now) {
        if (ended) return;
        const dt = Math.min(100, now - last); last = now;
        if (!paused) {
          if (opt.timeLimit) {
            timeLeft -= dt / 1000;
            const tb = $('#gTimer'); if (tb) { tb.firstElementChild.style.transform = `scaleX(${Math.max(0, timeLeft / opt.timeLimit)})`; tb.classList.toggle('warn', timeLeft < 10); }
            $('#gCount').textContent = `${done}/${Q.length} · ${Math.max(0, Math.ceil(timeLeft))}s`;
            if (timeLeft <= 0) { $('#gTip').textContent = '时间到！分身们帮你收尾…'; finish(); return; }
          }
          AGENT_KEYS.forEach(k => {
            const st = AS[k]; if (!st.busy) return;
            st.prog += dt;
            const pct = Math.min(100, st.prog / st.dur * 100);
            $('#db-' + k).style.width = pct + '%';
            $('#dr-' + k).textContent = `处理中 · ${st.busy.t}`;
            if (st.prog >= st.dur) complete(k);
          });
        }
        requestAnimationFrame(tick);
      }
      renderQueue();
      requestAnimationFrame(tick);
    });
  }

  /* =====================================================================
     小游戏 2：咖啡馆出发前打包
     ===================================================================== */
  function packing() {
    return new Promise(resolve => {
      setPanel('pack');
      hideDialog();
      const G = $('#game');
      G.classList.remove('hidden');
      const items = [
        { id: 'nova', n: 'NOVA-X 轻薄本', w: 1.0, ic: 'laptop', h: '已放入 · 必带', locked: true },
        { id: 'umbrella', n: '折叠伞', w: .3, ic: 'umbrella', h: '天气预报：午前小雨' },
        { id: 'charger', n: '电源适配器', w: .35, ic: 'plug', h: '续航够一天，可不带' },
        { id: 'folder', n: '纸质资料夹', w: 1.2, ic: 'folder', h: '资料都在本子里' },
        { id: 'cup', n: '保温杯', w: .45, ic: 'cup', h: '路上喝口热水' },
        { id: 'brick', n: '工位备用厚本', w: 2.4, ic: 'brick', h: '以防万一？' }
      ];
      const on = new Set(['nova']);
      const MAX = 4, LIMIT = 1.8;
      G.innerHTML = `<div class="g-head"><div class="g-title">出发前收拾随身包<small>点选要带的东西 · 越轻越从容（示例重量）</small></div><div class="g-count">${I('bag')} 随身包</div></div>
        <div class="pk-grid">${items.map(it => `<button class="pk ${it.locked ? 'locked on' : ''}" data-id="${it.id}"><div class="pi">${I(it.ic)}</div><div class="pn">${it.n}</div><div class="pw">${it.w.toFixed(2).replace(/0$/, '')} kg</div><div class="ph">${it.h}</div></button>`).join('')}</div>
        <div class="pk-gauge"><div class="pk-bar" id="pkBar"><i style="width:0"></i><div class="line" style="left:${LIMIT / MAX * 100}%"><span>轻装线 1.8kg</span></div></div><div class="pk-w" id="pkW">1.0 kg</div></div>
        <div style="text-align:center"><button class="btn teal" id="pkGo">${I('bag')} 拎包出发</button></div>`;
      const upd = () => {
        const w = items.filter(i => on.has(i.id)).reduce((s, i) => s + i.w, 0);
        $('#pkW').textContent = w.toFixed(2).replace(/0$/, '') + ' kg';
        const bar = $('#pkBar'); bar.firstElementChild.style.width = Math.min(100, w / MAX * 100) + '%'; bar.classList.toggle('heavy', w > LIMIT);
        return w;
      };
      $$('.pk', G).forEach(b => b.addEventListener('click', () => {
        const id = b.dataset.id; if (id === 'nova') { SFX.bad(); return; }
        on.has(id) ? on.delete(id) : on.add(id);
        b.classList.toggle('on', on.has(id)); SFX.click(); upd();
      }));
      upd();
      $('#pkGo').addEventListener('click', () => {
        SFX.ok();
        const w = upd();
        G.classList.add('hidden'); G.innerHTML = '';
        resolve({ w, set: on });
      }, { once: true });
    });
  }

  /* =====================================================================
     剧情
     ===================================================================== */
  function resetRun() {
    S.score = 0; S.battery = 100; S.sp = new Set(); S.draws = 0; S.shared = false; S.energy = 0; S.flags = {}; S.finished = false;
    updateHud();
  }

  async function showTitle() {
    S.playing = false;
    setPanel('none');
    $('#hud').classList.add('hidden');
    $('#bigtitle').classList.add('hidden');
    loadScene('title');
    addActor('hero', 'hero', 1110, 870, { anim: 'hold' });
    setProp('hero', 'propL', `<g transform="translate(-60 -110) rotate(-80)">${A.novaClosed(70)}</g>`);
    addActor('mo', 'mo', 930, 640); addActor('suan', 'suan', 1110, 470); addActor('hui', 'hui', 1290, 640);
    anim('mo', 'wave');
    cam = isPortrait() ? { x: 1110, y: 560, z: 1 } : { x: 800, y: 500, z: 1 };
    applyCam(0);
    $('#title').classList.remove('hidden');
  }

  async function prologue() {
    $('#title').classList.add('hidden');
    $('#hud').classList.remove('hidden');
    setTime('07:20', '序章'); setBattery(100);
    setPanel('dialog');
    await cutscene(async () => {
      await camTo(1110, 600, 1.3, 1300);
      expr('hero', 'happy');
      await say('hero', '早上 7:20，周五。今天的目标只有一个——18:00 准点下班！');
      anim('mo', 'cheer'); anim('suan', 'cheer'); anim('hui', 'cheer');
      await say('mo', '早安小满！文案分身「墨墨」就位，写稿、纪要交给我~');
      await say('suan', '数据分身「算算」，报表和数字我来盯！');
      await say('hui', '演示分身「绘绘」！图表和演示稿包在我身上！');
      ['mo', 'suan', 'hui'].forEach(k => anim(k, 'idle'));
      expr('hero', 'smile');
      await say('hero', '你们都住在这台星湖 NOVA-X（示例）里，本地就能跑。走，赶 7:40 的高铁！');
      await recallAgents(['mo', 'suan', 'hui'], 1080, 760);
      await walk('hero', 1700, 870, 1400);
    });
  }

  /* ---------- 第一幕：清晨高铁 · 断网救急 ---------- */
  async function act1() {
    await wipe(async () => {
      setPanel('dialog');
      loadScene('train');
      addActor('hero', 'hero', 820, 800, { pose: 'sit', anim: 'type' });
      addActor('zhuang', 'zhuang', 1330, 800, { pose: 'sit', anim: 'type' });
      cam = { x: 400, y: 330, z: 1.35 }; applyCam(0);
      setTime('07:40', '第一幕'); setBattery(100);
    });
    await chapter('第一幕', '07:40', '清晨高铁 · 断网救急', '老周一条消息：9 点前交客户会纪要。可列车马上要钻进 12 公里长的隧道……', '离线本地也能跑');
    await cutscene(async () => {
      await camTo(820, 560, 1.3, 2200);
      await say('hero', '难得抢到靠窗的座，趁路上先把今天的活理一理。');
      banner('老周 · 新消息', 'msg', 2200, 'pen');
      anim('hero', 'phone'); expr('hero', 'worry');
      setProp('hero', 'propR', '<rect x="38" y="-104" width="20" height="34" rx="4" fill="#2a2f45" stroke="#cfd6ea" stroke-width="2"/><rect x="41" y="-100" width="14" height="24" rx="2" fill="#7fd0ff"/>');
      await say('zhou', '小满，昨晚客户会的纪要、报价核对、汇报要点，9 点前发我！宋总一早就要看。', { tag: '消息' });
      await say('hero', '9 点前？！还好分身们都在本子里待命。');
      setProp('hero', 'propR', ''); anim('hero', 'type');
      await camTo(1330, 560, 1.3, 900);
      await say('zhuang', '我也得赶材料……这云端助手怎么又在转圈圈？');
      SFX.whoosh(); VP.classList.add('tunnel'); flash();
      await camTo(1060, 560, 1.15, 600);
      banner('突发：列车驶入长隧道 · 信号归零', 'alert', 2800, 'signal');
      expr('hero', 'shock'); expr('zhuang', 'shock'); anim('zhuang', 'panic'); jump('hero');
      bubble(1330, 470, '网络连接失败 ×', { bg: '#ffe9e9', stroke: '#d64545', color: '#b02a2a' });
      await wait(900);
      await say('zhuang', '完了完了，一格信号都没有！今天要挨骂了……');
      anim('zhuang', 'idle'); expr('zhuang', 'sad');
      await camTo(820, 560, 1.35, 700);
    });
    const c = await ask('hero', '隧道要开十几分钟，9 点的死线可不等人。怎么办？', [
      { t: '唤醒本地 AI 分身，离线直接开工' }, { t: '开手机热点碰碰运气' }, { t: '先眯一会儿，出了隧道再说' }]);
    if (c === 0) { addScore(30, '临危不乱'); unlockAch('offline'); }
    else if (c === 1) { addScore(5, '尝试'); await cutscene(async () => { expr('hero', 'sad'); bubble(820, 470, '热点：0 格', { bg: '#ffe9e9', stroke: '#d64545', color: '#b02a2a' }); await say('hero', '热点……也是零格。好吧，还是靠本子里的自己人！'); }); }
    else { await cutscene(async () => { expr('hero', 'sad'); await say(null, '（梦里，老周正盯着空空的收件箱敲桌子……）'); jump('hero'); expr('hero', 'shock'); await say('hero', '不行不行！马上干！'); }); }
    await cutscene(async () => {
      expr('hero', 'smile'); anim('hero', 'type');
      VP.classList.add('offline');
      banner('本地 AI 已就绪 · 离线模式', 'ok', 2400, 'offline');
      await camFor([820, 620, 1.18], [820, 540, 1.25], 800);
      await popAgents([['mo', 610, 690], ['hui', 820, 470], ['suan', 1030, 690]], 820, 650);
      await say('mo', '断网？不影响！我们的模型就装在本机里，资料也不用上传。');
      await say('suan', '三件事，按专长分给我们就行~');
    });
    const r = await dispatch([
      { t: '整理客户会纪要', s: '文字整理', k: 'mo' }, { t: '核对报价单数字', s: '数字核验', k: 'suan' }, { t: '做汇报要点页', s: '图表排版', k: 'hui' }
    ], { title: '离线派单 · 把任务交给对口的分身', tutorial: true, ptsOk: 20, ptsBad: 5, okMs: 1600, badMs: 3200, outbox: [820, 640] });
    S.flags.a1 = r;
    await cutscene(async () => {
      anim('hero', 'idle'); expr('hero', 'happy');
      await say('hero', '纪要、报价、要点页全部搞定，先放进发件箱。');
      VP.classList.remove('tunnel'); flash();
      banner('驶出隧道 · 信号恢复，邮件自动发出', 'ok', 2600, 'check');
      flyDoc(820, 620, 1500, 120, '#4c8dff', 'plane');
      SFX.good(); setBattery(94);
      await wait(600);
      await say('zhou', '收到！比我预想的还快，漂亮！', { tag: '消息' });
      await camTo(1180, 560, 1.25, 700);
      expr('zhuang', 'shock');
      await say('zhuang', '啊？你在隧道里就弄完了？！');
      ['mo', 'suan', 'hui'].forEach(k => anim(k, 'cheer'));
      await wait(700);
    });
    await unlockSP('offline');
  }

  /* ---------- 第二幕：街角咖啡馆 · 客户突袭 ---------- */
  async function act2() {
    await wipe(async () => {
      setPanel('dialog');
      loadScene('cafe');
      addActor('barista', 'barista', 330, 812, { parent: 'barista-slot', scale: .9, anim: 'type' });
      addActor('song', 'song', 760, 900, { pose: 'sit' });
      cam = { x: 1040, y: 330, z: 1.35 }; applyCam(0);
      setTime('10:30', '第二幕'); setBattery(92);
    });
    await chapter('第二幕', '10:30', '街角咖啡馆 · 客户突袭', '宋总临时改约：“我在你们楼下咖啡馆，十分钟后就得走。”', '轻薄便携');
    await cutscene(async () => {
      await say('song', '小满啊，我在楼下拾光咖啡，十分钟后得走，上次的方案带上聊聊？', { tag: '来电' });
      await say('hero', '马上到！我收拾一下包。');
    });
    const pk = await packing();
    let packPts = 0;
    if (pk.w <= 1.8) { packPts += 30; }
    if (pk.set.has('umbrella')) packPts += 10;
    if (packPts) addScore(packPts, pk.w <= 1.8 ? '轻装出发' : '有备无患');
    if (pk.w <= 1.8) unlockAch('light');
    await cutscene(async () => {
      setPanel('dialog');
      addActor('hero', 'hero', 1720, 900, { anim: 'idle' });
      if (pk.set.has('umbrella')) setProp('hero', 'propR', '<g transform="translate(48 -88)"><path d="M0 0 V-70" stroke="#3a3348" stroke-width="3"/><path d="M-44 -64 Q0 -110 44 -64 Q22 -72 0 -64 Q-22 -72 -44 -64Z" fill="#ff6b6b"/><path d="M0 0 q0 8 -8 8" stroke="#3a3348" stroke-width="3" fill="none"/></g>');
      banner('窗外下起了小雨', 'msg', 2000, 'rain');
      await camTo(1150, 560, 1.15, 900);
      await walk('hero', 1220, 900, 1500);
      if (pk.set.has('umbrella')) { expr('hero', 'happy'); bubble(1220, 560, '幸好带了伞！', { fs: 24 }); setProp('hero', 'propR', ''); }
      else { expr('hero', 'worry'); bubble(1220, 560, '淋了点雨…', { fs: 24 }); }
      if (pk.w > 2.6) { await wait(400); bubble(1220, 640, '包好沉…', { fs: 22, bg: '#fff3e0', stroke: '#d9822b', color: '#9a4a0a' }); }
      await wait(900);
      anim('song', 'wave'); expr('song', 'happy');
      await camTo(930, 600, 1.25, 900);
      await say('song', '来来，坐。这桌子小，咱们将就一下。');
      anim('song', 'idle'); expr('song', 'smile');
      await walk('hero', 1080, 900, 700);
      pose('hero', 'sit'); expr('hero', 'smile');
      await wait(300);
    });
    const c = await ask('song', '上次那版方案，现在能给我看看吗？', [
      { t: '单手掏出 NOVA-X，往咖啡杯旁一放，翻盖就讲' }, { t: '“要不我们换张大点的桌子？”' }, { t: '用手机翻截图给您看' }]);
    if (c === 0) addScore(30, '翻盖即讲');
    else if (c === 1) { addScore(10, '稳妥'); await cutscene(async () => { await say('song', '没空换啦，就这儿吧——你那本子能放下吗？'); await say('hero', '放得下，它就杯垫那么点地方。'); }); }
    else { addScore(5, '尝试'); await cutscene(async () => { expr('song', 'worry'); await say('song', '字太小了，我这老花眼……'); await say('hero', '那我直接用本子给您讲！'); }); }
    await cutscene(async () => {
      const lap = sceneEl('#cafe-laptop'); if (lap) lap.style.opacity = 1;
      SFX.pop();
      await camTo(930, 640, 1.6, 1000);
      await popAgents([['hui', 930, 690]], 930, 720);
      anim('hui', 'work');
      fx(A.holoChart(930, 530, 1.1, 'cafe-holo'));
      SFX.good();
      await say('hui', '宋总请看，三种增长方案的投入产出对比~');
      expr('song', 'happy');
      await say('song', '哟，这本子比我的记事本还薄，往桌上一放就开讲，真方便。');
      await say('song', '行，下午五点到你们公司，给我们老板做正式提案。就在你们那间老会议室。');
      expr('hero', 'worry'); anim('hui', 'idle');
      await say('hero', '好的！（老会议室……就是那间插座坏了的？）');
    });
    await unlockSP('light');
  }

  /* ---------- 第三幕：午后工位 · 多线突围 ---------- */
  async function act3() {
    await wipe(async () => {
      setPanel('dialog');
      loadScene('office');
      addActor('w1', 'w1', 470, 700, { parent: 'bgworkers', pose: 'sit', scale: .62, anim: 'type' });
      addActor('w2', 'w2', 1265, 700, { parent: 'bgworkers', pose: 'sit', scale: .62, anim: 'type' });
      addActor('hero', 'hero', 820, 780, { pose: 'sit', anim: 'type' });
      addActor('zhuang', 'zhuang', 1340, 790, { pose: 'sit', anim: 'type' });
      cam = { x: 1250, y: 300, z: 1.3 }; applyCam(0);
      setTime('14:00', '第三幕'); setBattery(85);
    });
    await chapter('第三幕', '14:00', '午后工位 · 多线突围', '周报、竞品表、提案稿一起压过来——一个人，三个分身，八件急活。', '一人带多 AI 分身 · 静音不烫');
    await cutscene(async () => {
      await camTo(820, 560, 1.15, 2200);
      addActor('zhou', 'zhou', -120, 900, {});
      await walk('zhou', 400, 900, 1600);
      await say('zhou', '下午五点宋总的提案是重中之重。周报、竞品表、报价单……今天也都得交，辛苦了！');
      expr('hero', 'worry');
      await say('hero', '八件事……一个下午？');
      await walk('zhou', -160, 900, 1400);
      const br = sceneEl('.brick'); if (br) br.classList.add('hot');
      await camTo(1300, 560, 1.3, 800);
      bubble(1420, 560, '呼——呼——', { bg: '#e8f6ff', stroke: '#3b8fd6', color: '#1d5f99' }); shake();
      expr('zhuang', 'sad');
      await say('zhuang', '我这台老砖头，开三个窗口风扇就起飞，键盘烫得能煎蛋……');
      await camTo(820, 540, 1.2, 800);
      expr('hero', 'smile');
      await say('hero', '我这边也得全开了。分身们，集合！');
      await popAgents([['mo', 610, 660], ['hui', 820, 460], ['suan', 1030, 660]], 820, 650);
      await say('mo', '规则不变：文案找我，数据找算算，演示稿找绘绘！拖拽或点选派单都行~');
    });
    const quietEvent = async () => {
      await cutscene(async () => {
        setPanel('dialog');
        banner('突发：宋总拉了个临时语音会！', 'alert', 2600, 'sound');
        const br = sceneEl('.brick'); if (br) br.classList.add('hot');
        bubble(1420, 560, '呼呼呼——', { bg: '#e8f6ff', stroke: '#3b8fd6', color: '#1d5f99' }); shake();
        await wait(700);
      });
      const q = await ask('hero', '宋总要语音确认需求，旁边风扇呼呼响，三个分身还在全速跑……', [
        { t: '直接开麦——本子安静不烫，背景干干净净' }, { t: '抱着本子躲去楼梯间接' }]);
      await cutscene(async () => {
        if (q === 0) {
          addScore(20, '静音开麦'); unlockAch('quiet');
          await say('song', '你那边好安静啊，一点杂音都没有。需求就按刚才说的定！', { tag: '语音' });
          await say('hero', '三个分身都在跑，本子摸着还是凉凉的。');
        } else {
          addScore(5, '躲开噪音');
          await say('song', '喂？你在哪儿，怎么有回声……算了，按刚才说的办。', { tag: '语音' });
          await say('hero', '（其实这本子本来就很安静，下次直接开麦！）');
        }
      });
      setPanel('game');
    };
    const r = await dispatch([
      { t: '写本周周报', s: '文案', k: 'mo' }, { t: '竞品参数对比表', s: '数据', k: 'suan' }, { t: '提案演示稿 12 页', s: '演示', k: 'hui' },
      { t: '回复客户邮件', s: '文案', k: 'mo' }, { t: '报价单测算', s: '数据', k: 'suan' }, { t: '提案配图与图表', s: '演示', k: 'hui' },
      { t: '季度预算汇总', s: '数据', k: 'suan' }, { t: '语音会纪要', s: '文案', k: 'mo' }
    ], { title: '多线派单 · 三个分身并行开工', sub: '限时 60 秒 · 拖拽或点选，把卡片派给对口分身', timeLimit: 60, ptsOk: 15, ptsBad: 6, okMs: 2600, badMs: 5000, outbox: [680, 690], eventAfter: 3, onEvent: quietEvent });
    S.flags.a3 = r;
    const timeBonus = Math.min(30, Math.round(r.timeLeft));
    if (timeBonus > 0) addScore(timeBonus, '提前完成');
    if (r.done === r.total && r.correct >= 6) unlockAch('army');
    await cutscene(async () => {
      setPanel('dialog');
      if (r.done < r.total) await say('mo', `还差 ${r.total - r.done} 件，我们几个加速帮你收个尾~`);
      ['mo', 'suan', 'hui'].forEach(k => anim(k, 'cheer'));
      addActor('zhou', 'zhou', -120, 900, {});
      await walk('zhou', 400, 900, 1200);
      for (let i = 0; i < 3; i++) { flyDoc(680 - i * 10, 680, 400, 640, ['#4c8dff', '#1fc39a', '#ff8a4c'][i], 'plane'); await wait(180); }
      expr('zhou', 'shock');
      await say('zhou', '八件全收到了？一个下午？小满，你请外援了吧！');
      expr('hero', 'happy');
      await say('hero', '外援就在本子里——而且一点都不吵。');
      const br = sceneEl('.brick'); if (br) br.classList.remove('hot');
      await camTo(1180, 560, 1.25, 700);
      expr('zhuang', 'shock');
      await say('zhuang', '同时跑这么多活，你那本子风扇居然没声？摸着还不烫？！');
      ['mo', 'suan', 'hui'].forEach(k => anim(k, 'idle'));
      setBattery(72);
    });
    await unlockSP('multi');
    await unlockSP('quiet');
  }

  /* ---------- 第四幕：无电源会议室 · 终极提案 ---------- */
  async function act4() {
    await wipe(async () => {
      setPanel('dialog');
      loadScene('meeting');
      VP.classList.add('offline');
      addActor('song', 'song', 790, 760, { pose: 'sit' });
      addActor('zhou', 'zhou', 995, 760, { pose: 'sit' });
      addActor('hero', 'hero', 440, 920, { front: true });
      cam = isPortrait() ? { x: 690, y: 520, z: 1 } : { x: 800, y: 500, z: 1 }; applyCam(0);
      setTime('17:00', '第四幕'); setBattery(68);
    });
    await chapter('第四幕', '17:00', '无电源会议室 · 终极提案', '老会议室插座在维修。投屏、测算、改稿，全靠一块电池。', '长续航');
    await cutscene(async () => {
      await camFor([690, 560, 1.32], [690, 560, 1.2], 1600);
      bubble(690, 515, '插座维修中', { bg: '#fff4d0', stroke: '#d9a400', color: '#a05a00' });
      await wait(900);
      addActor('zhuang', 'zhuang', 1680, 930, { front: true, expr: 'worry' });
      await camFor([820, 510, 1], [1040, 560, 1], 900);
      await walk('zhuang', 1240, 930, 1200);
      const mb = sceneEl('#meet-brick'); if (mb) mb.style.opacity = 1;
      anim('zhuang', 'panic'); expr('zhuang', 'shock');
      bubble(1140, 690, '电量 3% · 黑屏', { bg: '#2a1418', stroke: '#ff5a5a', color: '#ff9a9a', fs: 22 });
      await say('zhuang', '救命！我的本子只剩 3%，插座又在维修……投屏全靠你了小满！');
      anim('zhuang', 'idle'); expr('zhuang', 'sad');
      await camFor([800, 510, 1], [595, 550, 1], 900);
      setBattery(68, true);
      expr('hero', 'smile');
      await say('hero', '交给我。从早上用到现在，电量还有一大半呢。');
      await camFor([800, 510, 1], [690, 550, 1], 800);
      await say('song', '那开始吧。我只关心三件事。');
    });
    let pts = 0;
    const spend = (d) => { if (!d) return; setBattery(S.battery - d); popBattery(d); };
    // Q1
    anim('hero', 'present');
    let c = await ask('song', '第一，预算能压到多少？我要现场看到测算。', [
      { t: '让算算离线跑三套预算模型，当场出结果', cost: 4 }, { t: '会后算好再发您', cost: 0 }, { t: '凭经验先报个数', cost: 0 }]);
    await cutscene(async () => {
      if (c === 0) {
        spend(4); addScore(30, '现场测算'); pts++;
        await camFor([800, 510, 1], [605, 540, 1], 600);
        await popAgents([['suan', 610, 700]], 570, 730);
        anim('suan', 'work');
        const sl = sceneEl('#slide'); if (sl) sl.innerHTML = slideBudget();
        SFX.good(); await wait(600);
        expr('song', 'happy');
        await say('suan', '三套预算模型跑完啦：最省方案比原计划低 18%（示例）！');
        anim('suan', 'idle');
      } else if (c === 1) { addScore(5, '稳妥'); expr('song', 'worry'); await say('song', '会后？我今天就想拍板啊。'); }
      else { expr('zhou', 'worry'); await say('zhou', '（咳咳……）小满，数字要准。'); }
      await camFor([800, 510, 1], [690, 550, 1], 500);
    });
    // Q2
    c = await ask('song', '第二，如果明年用户量翻倍，方案能当场改吗？', [
      { t: '墨墨改文案、绘绘改图表，双分身并行，三分钟出新版', cost: 5 }, { t: '口头讲讲调整思路', cost: 0 }, { t: '“这个……得回去开会讨论”', cost: 0 }]);
    await cutscene(async () => {
      if (c === 0) {
        spend(5); addScore(30, '并行改稿'); pts++;
        await camFor([800, 510, 1], [605, 540, 1], 600);
        await popAgents([['mo', 345, 650], ['hui', 505, 600]], 570, 730);
        anim('mo', 'work'); anim('hui', 'work');
        await wait(900);
        const sl = sceneEl('#slide'); if (sl) sl.innerHTML = slideGrowth();
        const h = $('#meet-holo'); if (h) h.innerHTML = A.holoChart(700, 620, .78, 'mh');
        SFX.good();
        await say('hui', '新版好啦！用户翻倍的三种情景，图表已经同步到投影~');
        anim('mo', 'idle'); anim('hui', 'idle'); expr('song', 'happy');
      } else if (c === 1) { addScore(10, '思路清晰'); await say('song', '嗯，思路可以，回头给我看正式版。'); }
      else { expr('song', 'sad'); await say('song', '又要开会……'); }
      await camFor([800, 510, 1], [690, 550, 1], 500);
    });
    // Q3
    c = await ask('zhou', '（小声）宋总还想加开一小时，电撑得住吗？', [
      { t: '“放心，电量还剩一半多，分身全开也够”', cost: 3 }, { t: '调低屏幕亮度，省着点用', cost: 1 }, { t: '找大壮借充电器（可插座在维修……）', cost: 0 }], { face: 'worry' });
    await cutscene(async () => {
      if (c === 0) { spend(3); addScore(30, '底气十足'); pts++; await say('zhou', '那就放心讲！'); }
      else if (c === 1) { spend(1); addScore(15, '精打细算'); await say('zhou', '稳。其实这电量，亮度拉满也够。'); }
      else { addScore(5, '求助'); expr('zhuang', 'sad'); await say('zhuang', '充电器我有……可插哪儿呢？'); }
      setTime('17:56');
      spend(6);
      expr('song', 'happy'); expr('zhou', 'happy');
      await camFor([800, 510, 1], [690, 550, 1], 800);
      await say('song', '漂亮！没插座的会议室里，现场测算、现场改稿——就这么定了！');
      await say('zhou', '小满，干得好。今天能准点下班了。');
      expr('hero', 'happy'); anim('hero', 'cheer');
      ['suan', 'mo', 'hui'].forEach(k => anim(k, 'cheer'));
      await wait(800);
    });
    if (S.battery >= 50) unlockAch('battery');
    await unlockSP('battery');
  }
  function slideBudget() {
    return `<text x="230" y="48" text-anchor="middle" font-size="22" font-weight="900" fill="#2a3a66">三套预算模型 · 离线测算</text>
      ${[[55, 134, '#9fb3d9', '原计划'], [185, 108, '#1fc39a', '均衡'], [315, 86, '#22a07f', '最省 -18%']].map(b => `<g><rect class="bar" x="${b[0]}" y="${262 - b[1]}" width="86" height="${b[1]}" rx="8" fill="${b[2]}"/><text x="${b[0] + 43}" y="${252 - b[1]}" text-anchor="middle" font-size="15" font-weight="800" fill="#2a3a66">${b[3]}</text></g>`).join('')}
      <text x="230" y="282" text-anchor="middle" font-size="12.5" fill="#7a86a6">示例数据 · 本地 AI 现场生成</text>`;
  }
  function slideGrowth() {
    return `<text x="230" y="48" text-anchor="middle" font-size="22" font-weight="900" fill="#2a3a66">用户量翻倍 · 新版方案</text>
      <path d="M46 248 L46 76 M46 248 L420 248" stroke="#9fb3d9" stroke-width="3"/>
      <path class="line" d="M56 232 L140 206 L224 168 L310 124 L408 82" stroke="#ff8a4c" stroke-width="6" fill="none" stroke-linecap="round" style="stroke-dasharray:500;animation:dash 1.4s ease-out both"/>
      <path d="M56 236 L140 222 L224 204 L310 186 L408 160" stroke="#4c8dff" stroke-width="4" fill="none" stroke-dasharray="8 8"/>
      <text x="410" y="72" text-anchor="end" font-size="15" font-weight="800" fill="#d9561b">新版 ×2</text><text x="410" y="150" text-anchor="end" font-size="13" font-weight="700" fill="#2457cf">原版</text>
      <text x="230" y="278" text-anchor="middle" font-size="12.5" fill="#7a86a6">示例数据 · 双分身并行改稿</text>`;
  }

  /* ---------- 结局：18:00 准点下班 ---------- */
  async function ending() {
    await wipe(async () => {
      setPanel('dialog');
      loadScene('ending');
      addActor('hero', 'hero', 300, 880, { anim: 'hold', expr: 'happy' });
      setProp('hero', 'propL', `<g transform="translate(-60 -110) rotate(-80)">${A.novaClosed(70)}</g>`);
      addActor('mo', 'mo', 180, 690); addActor('suan', 'suan', 300, 560); addActor('hui', 'hui', 420, 690);
      cam = { x: 360, y: 620, z: 1.3 }; applyCam(0);
      setTime('18:00', '结局');
    });
    await cutscene(async () => {
      const bt = $('#bigtitle');
      bt.innerHTML = '<div class="bt">18:00 准点下班！</div><div class="bs">芯锐 · 星湖 NOVA-X（示例）陪你轻装收工</div>';
      bt.classList.remove('hidden');
      SFX.fanfare();
      await wait(1400);
      const step = [['hero', 800], ['mo', 680], ['suan', 800], ['hui', 920]];
      camTo(780, 600, 1.25, 2600);
      step.forEach(([k, x]) => { const a = act(k); if (k === 'hero') walk('hero', x, 880, 2600); else setPos(a, x, a.y, 2600); });
      await wait(2700);
      bt.classList.add('hidden');
      await say('hero', '断网、客户突袭、八件急活、没插座的提案……今天全搞定！');
      ['mo', 'suan', 'hui'].forEach(k => anim(k, 'wave'));
      await say('mo', '明天见，小满！我们回本子里休息啦~');
      await recallAgents(['mo', 'suan', 'hui'], 760, 780);
      addActor('zhuang', 'zhuang', -150, 900, { anim: 'walk', expr: 'worry' });
      walk('zhuang', 380, 900, 1800);
      await wait(900);
      bubble(380, 570, '等等我——我还在找插座！', { fs: 22 });
      await wait(1100);
      expr('zhuang', 'sad');
      await camTo(800, 500, 1, 1800);
    });
    showResults();
  }

  /* ---------------- 结算 / 抽奖 / 分享 / 成就 ---------------- */
  function rankOf(sc) { return sc >= 330 ? 'S' : sc >= 230 ? 'A' : 'B'; }
  const RANK_NAME = { S: '准点传奇', A: '效率达人', B: '稳稳下班' };
  function showResults() {
    S.finished = true;
    setPanel('none');
    const rk = rankOf(S.score);
    if (rk === 'S') unlockAch('legend');
    if (!S.flags.drawsGiven) { S.draws += Math.max(1, Math.floor(S.score / 100)); S.flags.drawsGiven = true; }
    const achN = ACH.filter(a => S.ach.has(a.id)).length;
    modal(`<div class="res-top"><div class="rank ${rk}">${rk}</div><div><span class="m-kicker">通关结算 · 18:00 准点打卡</span><h3>${RANK_NAME[rk]}</h3><p class="m-desc">一人三分身，闯过职场一天 4 道关卡。</p></div></div>
      <div class="res-stats"><div class="stat"><b>${S.score}</b><span>总积分</span></div><div class="stat"><b>${Math.round(S.battery)}%</b><span>下班剩余电量</span></div><div class="stat"><b>${achN}/6</b><span>成就</span></div></div>
      <div class="res-sp">${SP.map(s => `<span style="--c:${s.c}">${I(s.icon)}${s.title}</span>`).join('')}</div>
      <div class="m-demo">积分可兑换「示例」抽奖次数（每 100 积分 1 次）· ${DEMO_NOTE}</div>
      <div class="m-actions"><button class="btn" data-close="draw">${I('gift')} 积分抽奖 <span class="badge">${S.draws}</span></button><button class="btn teal" data-close="share">${I('share')} 分享加场</button>
      <button class="btn ghost" data-close="ach">${I('trophy')} 成就</button><button class="btn ghost" data-close="again">再玩一次</button></div>`, { wide: true, noClose: true })
      .then(v => {
        if (v === 'draw') openLottery().then(showResults);
        else if (v === 'share') openShare().then(showResults);
        else if (v === 'ach') openAch().then(showResults);
        else if (v === 'again') { resetRun(); showTitle(); }
      });
  }
  function wheelSVG() {
    const n = PRIZES.length, R = 150;
    let s = '';
    PRIZES.forEach((p, i) => {
      const a0 = (i / n) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
      const x0 = 160 + R * Math.cos(a0), y0 = 160 + R * Math.sin(a0), x1 = 160 + R * Math.cos(a1), y1 = 160 + R * Math.sin(a1);
      const am = (a0 + a1) / 2, deg = am * 180 / Math.PI + 90;
      s += `<path d="M160 160 L${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}Z" fill="${p.c}" stroke="#fff" stroke-width="3"/>
        <text transform="translate(${(160 + 98 * Math.cos(am)).toFixed(1)} ${(160 + 98 * Math.sin(am)).toFixed(1)}) rotate(${deg.toFixed(1)})" text-anchor="middle" font-size="14" font-weight="900" fill="#1e2250">${p.t}</text>
        <text transform="translate(${(160 + 78 * Math.cos(am)).toFixed(1)} ${(160 + 78 * Math.sin(am)).toFixed(1)}) rotate(${deg.toFixed(1)})" text-anchor="middle" font-size="10" font-weight="800" fill="#1e2250" opacity=".7">${p.t === '谢谢参与' || p.t === '再来一次' ? '' : '（示例）'}</text>`;
    });
    let dots = '';
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; dots += `<circle cx="${(160 + 157 * Math.cos(a)).toFixed(1)}" cy="${(160 + 157 * Math.sin(a)).toFixed(1)}" r="4" fill="${i % 2 ? '#fff6c2' : '#ff6b6b'}"/>`; }
    return `<svg class="wheel" id="wheel" viewBox="0 0 320 320"><circle cx="160" cy="160" r="160" fill="#2a2f6a"/>${s}${dots}</svg>`;
  }
  let wheelRot = 0;
  function openLottery() {
    return modal(`<span class="m-kicker">积分抽奖 · 示例</span><h3>准点下班转盘</h3>
      <div class="lot-info" id="lotInfo">剩余抽奖次数：<b>${S.draws}</b>${S.energy ? ` · 能量 ${S.energy}` : ''}</div>
      <div class="wheel-wrap"><svg class="wheel-ptr" viewBox="0 0 34 44"><path d="M17 44 L2 12 A15 15 0 1 1 32 12Z" fill="#ff6b6b" stroke="#fff" stroke-width="3"/><circle cx="17" cy="15" r="5" fill="#fff"/></svg>${wheelSVG()}<div class="wheel-hub">准点<br>下班</div></div>
      <div class="lot-res" id="lotRes"></div>
      <div class="m-demo">${DEMO_NOTE}。奖品均为「示例」展示，不发放、不兑现。</div>
      <div class="m-actions"><button class="btn" id="btnSpin">${I('gift')} 抽一次</button><button class="btn teal" id="btnLotShare">${I('share')} 分享加场</button></div>`, {
      onOpen: (m) => {
        const wheel = $('#wheel', m); wheel.style.transition = 'none'; wheel.style.transform = `rotate(${wheelRot % 360}deg)`;
        const spin = $('#btnSpin', m), info = $('#lotInfo', m), res = $('#lotRes', m);
        const refresh = () => { info.innerHTML = `剩余抽奖次数：<b>${S.draws}</b>${S.energy ? ` · 能量 ${S.energy}` : ''}`; spin.disabled = S.draws <= 0; $('#btnLotShare', m).disabled = S.shared; if (S.draws <= 0 && !res.textContent) res.textContent = S.finished ? '次数用完啦，分享加场可再得 1 次' : '通关后按积分获得抽奖次数'; };
        refresh();
        spin.addEventListener('click', () => {
          if (S.draws <= 0) return;
          S.draws--; spin.disabled = true; res.textContent = '转盘转动中…'; SFX.whoosh();
          const idx = Math.floor(Math.random() * PRIZES.length);
          const seg = 360 / PRIZES.length;
          const target = 360 - (idx * seg + seg / 2);
          wheelRot = wheelRot - (wheelRot % 360) + 360 * 5 + target;
          wheel.style.transition = ''; void wheel.offsetWidth;
          wheel.style.transform = `rotate(${wheelRot}deg)`;
          setTimeout(() => {
            const p = PRIZES[idx];
            if (p.t === '再来一次') S.draws++;
            if (p.t === '能量 +50') S.energy += 50;
            res.textContent = p.t === '谢谢参与' ? '谢谢参与，下次好运！' : `抽中：${p.t}${p.t === '再来一次' ? '' : '（示例）'}`;
            SFX.good(); refresh();
          }, 3700);
        });
        $('#btnLotShare', m).addEventListener('click', () => { doShare(); refresh(); res.textContent = '已模拟分享：+1 抽奖次数 · +20 能量'; });
      }
    });
  }
  function doShare() {
    if (S.shared) { toast('分享加场', '本局已加过场啦', 'share'); return false; }
    S.shared = true; S.draws += 1; S.energy += 20;
    toast('模拟分享成功', '+1 抽奖次数 · +20 能量', 'share');
    SFX.good();
    return true;
  }
  function openShare() {
    const rk = rankOf(S.score);
    return modal(`<span class="m-kicker">分享加场 · 前端模拟</span><h3>晒出你的准点下班战报</h3>
      <div class="share-card"><div class="sc-rank">${rk}</div><h4>胡闹办公室 · ${RANK_NAME[rk]}</h4><p>一人三分身闯过职场一天<br>积分 ${S.score} · 下班剩余电量 ${Math.round(S.battery)}%<br>芯锐 · 星湖 NOVA-X（示例）</p></div>
      <div class="m-demo">本按钮仅在页面内模拟分享，不会调用任何外部分享接口，也不收集任何个人信息。分享后 +1 抽奖次数、+20 能量（每局 1 次）。演示用，正式活动需后端防刷。</div>
      <div class="m-actions"><button class="btn teal" id="btnDoShare" ${S.shared ? 'disabled' : ''}>${I('share')} ${S.shared ? '本局已加场' : '模拟分享到群聊'}</button></div>`, {
      onOpen: (m, close) => {
        $('#btnDoShare', m).addEventListener('click', () => { doShare(); setTimeout(() => close('ok'), 500); });
      }
    });
  }
  function openAch() {
    return modal(`<span class="m-kicker">任务成就</span><h3>成就面板 · ${ACH.filter(a => S.ach.has(a.id)).length}/6</h3>
      <div class="ach-grid">${ACH.map(a => `<div class="ach ${S.ach.has(a.id) ? '' : 'locked'}"><div class="ai">${I(S.ach.has(a.id) ? a.icon : 'lock')}</div><div class="an">${a.name}</div><div class="ad">${a.desc}</div></div>`).join('')}</div>
      <div class="m-demo">成就仅保存在本机浏览器，不上传、不收集任何个人信息。</div>`, { wide: true });
  }

  /* ---------------- 主流程 ---------------- */
  async function run() {
    if (S.playing) return;
    S.playing = true;
    resetRun();
    try {
      await prologue();
      await act1();
      await act2();
      await act3();
      await act4();
      await ending();
    } catch (e) {
      // 兜底：任何异常都不让流程卡死
      if (window.console) console.warn('flow recovered', e);
      showResults();
    }
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    $('#svgdefs').innerHTML = `<defs>${A.globalDefs()}</defs>`;
    $('#hudTimeIco').innerHTML = I('clock');
    $('#hudScoreIco').innerHTML = I('star');
    $('#btnAch').innerHTML = I('trophy');
    $('#btnSound').innerHTML = I('sound');
    $('#btnStart').insertAdjacentHTML('afterbegin', I('bolt'));
    $('#btnTitleAch').insertAdjacentHTML('afterbegin', I('trophy'));
    $('#btnTitleDraw').insertAdjacentHTML('afterbegin', I('gift'));
    hudInit();
    layoutMode();
    window.addEventListener('resize', layoutMode);
    $('#btnStart').addEventListener('click', () => { ac(); SFX.ok(); run(); });
    $('#btnTitleAch').addEventListener('click', () => { SFX.click(); openAch(); });
    $('#btnTitleDraw').addEventListener('click', () => { SFX.click(); openLottery(); });
    $('#btnAch').addEventListener('click', () => { SFX.click(); openAch(); });
    $('#btnSound').addEventListener('click', () => { S.sound = !S.sound; $('#btnSound').innerHTML = I(S.sound ? 'sound' : 'mute'); if (S.sound) SFX.click(); });
    $('#skip').addEventListener('click', doSkip);
    showTitle();
    window.__HUNAO__ = { S, get panel() { return panelMode; } };
  }
  init();
})();
