/* =====================================================================
 * 胡闹办公室 · 第 1 幕 HD-2D 2.5D 像素样板引擎
 * 美术：GenerateImage 生成的 HD-2D 像素场景 / 角色 / 分身 / 过场（assets/）
 * 代码：Canvas 2D 负责镜头、体积光、尘埃、景深、精灵动画、粒子与流程
 * 改规则：只改下面的 CONFIG
 * ===================================================================== */
const CONFIG = {
  product: "芯锐 · 星湖 NOVA-X（示例）",
  pointsPerTask: 120,
  dialog: [
    { speaker: "小满", text: "周五 14:00，工位的网突然断了，老板又临时甩来三份急活……" },
    { speaker: "小满", text: "还好手边这台极薄的「芯锐 · 星湖 NOVA-X（示例）」不靠网——本地三只 AI 分身，醒醒，离线并行救急！" },
  ],
  agents: [
    { id: "momo", key: "1", name: "墨墨", role: "文案分身", task: "整理会议纪要", color: "#6fd3ff", rgb: [111, 211, 255], img: "assets/agent-momo.png",
      target: { x: 0.125, y: 0.50 }, label: "会议纪要" },
    { id: "suan", key: "2", name: "算算", role: "数据分身", task: "核对客户报价", color: "#ffbe55", rgb: [255, 190, 85], img: "assets/agent-suan.png",
      target: { x: 0.640, y: 0.455 }, label: "客户报价" },
    { id: "hui", key: "3", name: "绘绘", role: "演示分身", task: "排版提案方案", color: "#5fe0b0", rgb: [95, 224, 176], img: "assets/agent-hui.png",
      target: { x: 0.865, y: 0.20 }, label: "提案方案" },
  ],
  cutsceneLine: "断网的午后，三只分身在本机里把纪要、报价和方案一起收了尾。",
  unlocks: [
    { title: "离线本地 AI 分身并行", desc: "断网也不停工，文案、数据、演示三只分身在本机同时开工。", icon: "assets/agent-momo.png" },
    { title: "轻薄静音", desc: "机身极薄、随身轻装；多任务并行时依旧安静不烫手。", icon: "assets/agent-hui.png" },
  ],
  lottery: {
    cost: 120,
    note: "示例奖品与概率",
    prizes: [
      { name: "示例·星湖贴纸", weight: 30, icon: "✦" },
      { name: "示例·咖啡杯", weight: 22, icon: "☕" },
      { name: "谢谢参与（示例）", weight: 25, icon: "·" },
      { name: "示例·帆布袋", weight: 12, icon: "▣" },
      { name: "示例·桌面摆件", weight: 8, icon: "◆" },
      { name: "示例·笔记本支架", weight: 3, icon: "★" },
    ],
  },
  shareBonusDraws: 1,
  // 场景内坐标（相对背景图 0~1）
  layout: {
    hero: { x: 0.448, y: 0.888, h: 0.245 },
    hover: [ { x: 0.515, y: 0.40 }, { x: 0.625, y: 0.30 }, { x: 0.735, y: 0.395 } ],
    agentH: 0.112,
    laptop: { x: 0.622, y: 0.49 },
  },
  camera: {
    wide:   { fx: 0.50, fy: 0.50, zoom: 1.00 },
    focus:  { fx: 0.56, fy: 0.52, zoom: 1.16 },
    mobileWide:  { fx: 0.52, fy: 0.74, zoom: 1.92 },
    mobileFocus: { fx: 0.53, fy: 0.74, zoom: 2.02 },
  },
};

(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  // ---------------- 资源 ----------------
  const images = {};
  const sources = {
    bg: "assets/scene-office-bg.png",
    hero: "assets/hero.png",
    cut: "assets/cutscene-ultrathin.png",
  };
  CONFIG.agents.forEach((a) => (sources[a.id] = a.img));
  function loadAll() {
    return Promise.all(Object.entries(sources).map(([k, src]) => new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => { images[k] = im; res(); };
      im.onerror = () => rej(new Error("图片加载失败: " + src));
      im.src = src;
    })));
  }

  // ---------------- 状态 ----------------
  const S = {
    phase: "loading", // loading | intro | dialog | dispatch | flying | cutscene | unlock
    points: 0,
    done: {},
    flying: null,
    bonusDraws: 0,
    drawsUsed: 0,
    prizesWon: [],
    sound: true,
    t0: performance.now(),
    dialogIndex: 0,
  };
  CONFIG.agents.forEach((a) => (S.done[a.id] = false));

  // ---------------- 画布 ----------------
  const canvas = $("#scene");
  const ctx = canvas.getContext("2d");
  let VW = 0, VH = 0, DPR = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    VW = window.innerWidth; VH = window.innerHeight;
    canvas.width = Math.round(VW * DPR); canvas.height = Math.round(VH * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildOverlays();
    sizeCine();
  }
  const isPortrait = () => VH > VW * 1.05;

  // 预渲染叠层：移轴景深（上下模糊条）、暗角
  let tiltTop = null, tiltBottom = null, vignette = null;
  function buildOverlays() {
    // 暗角
    vignette = document.createElement("canvas");
    vignette.width = Math.max(2, Math.round(VW / 2)); vignette.height = Math.max(2, Math.round(VH / 2));
    const v = vignette.getContext("2d");
    const g = v.createRadialGradient(vignette.width * 0.52, vignette.height * 0.48, Math.min(vignette.width, vignette.height) * 0.35, vignette.width * 0.52, vignette.height * 0.48, Math.max(vignette.width, vignette.height) * 0.75);
    g.addColorStop(0, "rgba(40,20,6,0)");
    g.addColorStop(0.7, "rgba(40,20,6,0.10)");
    g.addColorStop(1, "rgba(28,12,4,0.42)");
    v.fillStyle = g; v.fillRect(0, 0, vignette.width, vignette.height);
  }

  // ---------------- 镜头 ----------------
  const cam = { fx: 0.5, fy: 0.5, zoom: 1.0 };
  let camFrom = null, camTo = null, camStart = 0, camDur = 1;
  function camPreset(name) {
    const p = isPortrait();
    if (name === "wide") return p ? CONFIG.camera.mobileWide : CONFIG.camera.wide;
    if (name === "focus") return p ? CONFIG.camera.mobileFocus : CONFIG.camera.focus;
    return CONFIG.camera.wide;
  }
  function flyCam(target, dur) {
    camFrom = { ...cam }; camTo = { ...target }; camStart = performance.now(); camDur = Math.max(1, dur);
  }
  function updateCam(now) {
    if (!camTo) return;
    const t = clamp((now - camStart) / camDur, 0, 1);
    const e = easeInOut(t);
    cam.fx = lerp(camFrom.fx, camTo.fx, e);
    cam.fy = lerp(camFrom.fy, camTo.fy, e);
    cam.zoom = lerp(camFrom.zoom, camTo.zoom, e);
    if (t >= 1) camTo = null;
  }
  // 背景图 -> 屏幕 的变换
  const view = { s: 1, ox: 0, oy: 0, bw: 1280, bh: 720 };
  function computeView() {
    const bg = images.bg;
    view.bw = bg.width; view.bh = bg.height;
    if (isPortrait()) {
      view.s = (VW / bg.width) * cam.zoom;
      const dw = bg.width * view.s, dh = bg.height * view.s;
      view.ox = VW / 2 - cam.fx * dw;
      view.ox = clamp(view.ox, VW - dw, 0);
      if (dw <= VW + 0.5) view.ox = (VW - dw) / 2;
      const topSafe = 78, bottomSafe = Math.min(VH * 0.30, 250);
      const avail = VH - topSafe - bottomSafe;
      view.oy = topSafe + avail * cam.fy - dh * 0.5;
      view.portrait = true;
      return;
    }
    view.portrait = false;
    const cover = Math.max(VW / bg.width, VH / bg.height);
    // 竖屏：以高度铺满后再略放大，保证画面有分量
    view.s = cover * cam.zoom;
    const dw = bg.width * view.s, dh = bg.height * view.s;
    let ox = VW / 2 - cam.fx * dw;
    let oy = VH / 2 - cam.fy * dh;
    // 竖屏时把主体放在上半部偏中，给底部操作卡留空间
    if (isPortrait()) oy -= VH * 0.06 * 0;
    ox = clamp(ox, VW - dw, 0);
    oy = clamp(oy, VH - dh, 0);
    if (dw < VW) ox = (VW - dw) / 2;
    if (dh < VH) oy = (VH - dh) / 2;
    view.ox = ox; view.oy = oy;
  }
  const W2S = (x, y) => [view.ox + x * view.bw * view.s, view.oy + y * view.bh * view.s];

  // ---------------- 粒子 ----------------
  const dust = [];
  const trail = [];
  const sparks = [];
  function initDust() {
    dust.length = 0;
    const n = Math.round(clamp((VW * VH) / 14000, 40, 130));
    for (let i = 0; i < n; i++) {
      dust.push({
        x: Math.random(), y: Math.random(),
        r: 0.8 + Math.random() * 2.4,
        vx: (Math.random() - 0.3) * 0.012, vy: -0.004 - Math.random() * 0.01,
        ph: Math.random() * Math.PI * 2, sp: 0.4 + Math.random() * 1.2,
        depth: Math.random(),
      });
    }
  }

  // ---------------- 分身动画状态 ----------------
  const agents = CONFIG.agents.map((a, i) => ({
    ...a, i,
    state: "hover", // hover | fly | work | back | done
    x: 0, y: 0, // world 0~1
    flyT: 0, flyDur: 1.35,
    from: null, to: null,
    alpha: 1,
    workT: 0,
  }));

  function agentHome(i) { return CONFIG.layout.hover[i]; }

  // ---------------- 绘制 ----------------
  let blurBg = null;
  function drawBackground(time) {
    const bg = images.bg;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (view.portrait) {
      if (!blurBg) {
        blurBg = document.createElement("canvas");
        blurBg.width = Math.round(bg.width / 8); blurBg.height = Math.round(bg.height / 8);
        const b = blurBg.getContext("2d");
        b.drawImage(bg, 0, 0, blurBg.width, blurBg.height);
      }
      const cover = Math.max(VW / bg.width, VH / bg.height) * 1.15;
      const fw = bg.width * cover, fh = bg.height * cover;
      ctx.save();
      ctx.filter = "blur(14px) brightness(0.72) saturate(1.1)";
      ctx.drawImage(blurBg, (VW - fw) / 2, (VH - fh) / 2, fw, fh);
      ctx.restore();
      const dw = view.bw * view.s, dh = view.bh * view.s;
      ctx.save();
      ctx.shadowColor = "rgba(20,8,2,0.65)"; ctx.shadowBlur = 28; ctx.shadowOffsetY = 8;
      ctx.fillStyle = "#2a1a0e";
      ctx.fillRect(0, view.oy, VW, dh);
      ctx.restore();
      ctx.save();
      ctx.beginPath(); ctx.rect(0, view.oy, VW, dh); ctx.clip();
      ctx.drawImage(bg, view.ox, view.oy, dw, dh);
      ctx.restore();
      return;
    }
    ctx.drawImage(bg, view.ox, view.oy, view.bw * view.s, view.bh * view.s);
  }

  function drawSunbeams(time) {
    // 从左侧落地窗斜射进来的暖金体积光，缓慢流动
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const beams = [
      { x: 0.02, w: 0.10, a: 0.16, ph: 0.0 },
      { x: 0.12, w: 0.07, a: 0.13, ph: 1.7 },
      { x: 0.20, w: 0.12, a: 0.11, ph: 3.1 },
      { x: 0.31, w: 0.06, a: 0.09, ph: 4.4 },
    ];
    const sway = Math.sin(time * 0.12) * 0.012;
    for (const b of beams) {
      const flick = 0.75 + 0.25 * Math.sin(time * 0.35 + b.ph);
      const [x0, y0] = W2S(b.x + sway, -0.05);
      const [x1, y1] = W2S(b.x + 0.34 + sway, 1.05);
      const wpx = b.w * view.bw * view.s;
      const dx = x1 - x0, dy = y1 - y0;
      const len = Math.hypot(dx, dy);
      const nx = -dy / len, ny = dx / len;
      const grad = ctx.createLinearGradient(x0, y0, x1, y1);
      grad.addColorStop(0, `rgba(255,214,140,${b.a * flick})`);
      grad.addColorStop(0.55, `rgba(255,196,110,${b.a * 0.55 * flick})`);
      grad.addColorStop(1, "rgba(255,180,90,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x0 - nx * wpx * 0.5, y0 - ny * wpx * 0.5);
      ctx.lineTo(x0 + nx * wpx * 0.5, y0 + ny * wpx * 0.5);
      ctx.lineTo(x1 + nx * wpx * 1.25, y1 + ny * wpx * 1.25);
      ctx.lineTo(x1 - nx * wpx * 1.25, y1 - ny * wpx * 1.25);
      ctx.closePath();
      ctx.filter = "blur(10px)";
      ctx.fill();
      ctx.filter = "none";
    }
    // 窗边整体暖光晕
    const [wx, wy] = W2S(0.05, 0.15);
    const rg = ctx.createRadialGradient(wx, wy, 0, wx, wy, view.bw * view.s * 0.45);
    rg.addColorStop(0, "rgba(255,206,130,0.16)");
    rg.addColorStop(1, "rgba(255,206,130,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, VW, VH);
    ctx.restore();
  }

  function drawShadow(sx, sy, w, alpha) {
    ctx.save();
    ctx.fillStyle = `rgba(40,22,8,${alpha})`;
    ctx.beginPath();
    ctx.ellipse(sx + w * 0.08, sy + 1, w * 0.52, w * 0.15, -0.28, 0, Math.PI * 2);
    ctx.filter = "blur(3px)";
    ctx.fill();
    ctx.restore();
  }

  let warmBuf = null;
  function drawWarmed(im, dx, dy, dw, dh) {
    if (!warmBuf) warmBuf = document.createElement('canvas');
    const w = Math.max(2, Math.ceil(dw));
    const h = Math.max(2, Math.ceil(dh));
    if (warmBuf.width !== w || warmBuf.height !== h) { warmBuf.width = w; warmBuf.height = h; }
    const g = warmBuf.getContext('2d');
    g.clearRect(0, 0, w, h);
    g.imageSmoothingEnabled = true;
    g.drawImage(im, 0, 0, w, h);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(255, 186, 96, 0.18)';
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(im, 0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    ctx.drawImage(warmBuf, dx, dy, dw, dh);
  }

  function drawHero(time) {
    const im = images.hero;
    const L = CONFIG.layout.hero;
    const hWorld = L.h * view.bh * view.s;
    const wWorld = hWorld * (im.width / im.height);
    const [fx, fy] = W2S(L.x, L.y);
    const breath = Math.sin(time * 1.6);
    const sy = 1 + breath * 0.008;
    const bob = breath * hWorld * 0.004;
    drawShadow(fx, fy + 2, wWorld * 1.15, 0.42);
    ctx.save();
    ctx.translate(fx, fy - bob);
    ctx.scale(1 / sy, sy);
    // 暖色轮廓光
    ctx.shadowColor = "rgba(255,190,110,0.35)";
    ctx.shadowBlur = 14;
    drawWarmed(im, -wWorld / 2, -hWorld, wWorld, hWorld);
    ctx.restore();
  }

  function drawRing(sx, sy, r, rgb, time, strength) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const pulse = 0.8 + 0.2 * Math.sin(time * 2.4 + r);
    ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.55 * strength * pulse})`;
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 1.15, r * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.22 * strength})`;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 1.45, r * 0.46, 0, Math.PI * 0.15, Math.PI * 1.2);
    ctx.stroke();
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 1.8);
    g.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.28 * strength})`);
    g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, r * 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function agentScreenPos(ag, time) {
    const home = agentHome(ag.i);
    let x = home.x, y = home.y;
    const bob = Math.sin(time * 1.8 + ag.i * 2.1) * 0.012;
    if (ag.state === "hover" || ag.state === "done") {
      y += bob;
      if (ag.state === "done") { x = home.x; }
    } else if (ag.state === "fly" || ag.state === "back") {
      const t = easeInOut(clamp(ag.flyT, 0, 1));
      x = lerp(ag.from.x, ag.to.x, t);
      const arc = Math.sin(Math.PI * t) * 0.10;
      y = lerp(ag.from.y, ag.to.y, t) - arc;
    } else if (ag.state === "work") {
      x = ag.to.x + Math.sin(time * 3 + ag.i) * 0.006;
      y = ag.to.y + Math.sin(time * 4 + ag.i) * 0.008;
    }
    ag.x = x; ag.y = y;
    return W2S(x, y);
  }

  function drawAgents(time, dt) {
    const h = CONFIG.layout.agentH * view.bh * view.s * (isPortrait() ? 1.25 : 1);
    // 任务光点
    for (const ag of agents) {
      if (ag.state === "done") continue;
      const [tx, ty] = W2S(ag.target.x, ag.target.y);
      const active = ag.state === "fly" || ag.state === "work";
      const pulse = 0.6 + 0.4 * Math.sin(time * 3 + ag.i);
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const rr = h * (active ? 0.55 : 0.38);
      const g = ctx.createRadialGradient(tx, ty, 0, tx, ty, rr);
      g.addColorStop(0, `rgba(${ag.rgb[0]},${ag.rgb[1]},${ag.rgb[2]},${0.55 * pulse})`);
      g.addColorStop(1, `rgba(${ag.rgb[0]},${ag.rgb[1]},${ag.rgb[2]},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(tx, ty, rr, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // 像素小菱形标记
      const m = Math.max(4, h * 0.09);
      ctx.save();
      ctx.translate(tx, ty - h * 0.55 + Math.sin(time * 2.5 + ag.i) * 3);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = `rgba(${ag.rgb[0]},${ag.rgb[1]},${ag.rgb[2]},${0.85})`;
      ctx.fillRect(-m / 2, -m / 2, m, m);
      ctx.strokeStyle = "rgba(255,245,220,0.9)"; ctx.lineWidth = 1.5;
      ctx.strokeRect(-m / 2, -m / 2, m, m);
      ctx.restore();
    }

    for (const ag of agents) {
      const im = images[ag.id];
      const [sx, sy] = agentScreenPos(ag, time);
      const hh = h * (ag.state === "work" ? 0.92 : 1);
      const ww = hh * (im.width / im.height);
      if (ag.state === "fly" || ag.state === "back") {
        for (let k = 0; k < 3; k++) trail.push({ x: sx + (Math.random() - 0.5) * ww * 0.45, y: sy + hh * (0.1 + Math.random() * 0.4), life: 1, rgb: ag.rgb, size: Math.max(3, hh * 0.085) * (0.6 + Math.random() * 0.8), vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 24 });
        if (Math.random() < 0.6) trail.push({ x: sx + (Math.random() - 0.5) * ww * 0.5, y: sy + hh * 0.4, life: 1, rgb: [255, 226, 160], size: Math.max(2, hh * 0.04), vx: (Math.random() - 0.5) * 30, vy: 10 + Math.random() * 20 });
      }
      if (ag.state === "work" && Math.random() < 0.5) {
        sparks.push({ x: sx + (Math.random() - 0.5) * ww, y: sy + (Math.random() - 0.5) * hh * 0.6, life: 1, rgb: ag.rgb, size: Math.max(2, hh * 0.05), vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 30 });
      }
      drawRing(sx, sy + hh * 0.52, ww * 0.42, ag.rgb, time + ag.i, ag.state === "done" ? 0.6 : 1);
      ctx.save();
      ctx.globalAlpha = ag.alpha;
      ctx.shadowColor = `rgba(${ag.rgb[0]},${ag.rgb[1]},${ag.rgb[2]},0.65)`;
      ctx.shadowBlur = 16;
      const tilt = ag.state === "fly" ? Math.sin(clamp(ag.flyT, 0, 1) * Math.PI) * 0.18 * (ag.to.x > ag.from.x ? 1 : -1) : Math.sin(time * 1.3 + ag.i) * 0.04;
      ctx.translate(sx, sy);
      ctx.rotate(tilt);
      drawWarmed(im, -ww / 2, -hh / 2, ww, hh);
      ctx.restore();
    }
  }

  function drawParticles(dt) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = trail.length - 1; i >= 0; i--) {
      const p = trail[i];
      p.life -= dt * 1.05;
      if (p.life <= 0) { trail.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const s = p.size * (0.5 + p.life * 0.8);
      ctx.fillStyle = `rgba(${p.rgb[0]},${p.rgb[1]},${p.rgb[2]},${0.85 * p.life})`;
      ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), Math.round(s), Math.round(s));
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life -= dt * 1.2;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const s = p.size;
      ctx.fillStyle = `rgba(${p.rgb[0]},${p.rgb[1]},${p.rgb[2]},${0.9 * p.life})`;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(s), Math.round(s));
    }
    ctx.restore();
  }

  function drawDust(time, dt) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const d of dust) {
      d.x += d.vx * dt + Math.sin(time * d.sp + d.ph) * 0.00025;
      d.y += d.vy * dt;
      if (d.y < -0.02) { d.y = 1.02; d.x = Math.random(); }
      if (d.x < -0.02) d.x = 1.02; if (d.x > 1.02) d.x = -0.02;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * d.sp + d.ph));
      // 靠近窗边的尘埃更亮
      const near = 1 - clamp(d.x / 0.7, 0, 1) * 0.6;
      const r = d.r * (0.7 + d.depth * 0.9) * (VW < 600 ? 0.9 : 1.2);
      ctx.fillStyle = `rgba(255,214,140,${0.55 * tw * near})`;
      ctx.beginPath(); ctx.arc(d.x * VW, d.y * VH, r, 0, Math.PI * 2); ctx.fill();
      if (d.depth > 0.8) {
        ctx.fillStyle = `rgba(255,226,170,${0.12 * tw})`;
        ctx.beginPath(); ctx.arc(d.x * VW, d.y * VH, r * 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawTiltShift() {
    // 移轴景深：上下边缘用模糊后的画面覆盖，并用渐变过渡
    const src = canvas;
    const band = Math.round(VH * (isPortrait() ? 0.10 : 0.16));
    if (band < 4) return;
    ctx.save();
    // 顶部
    ctx.save();
    const gt = ctx.createLinearGradient(0, 0, 0, band);
    gt.addColorStop(0, "rgba(0,0,0,1)");
    gt.addColorStop(1, "rgba(0,0,0,0)");
    ctx.beginPath(); ctx.rect(0, 0, VW, band); ctx.clip();
    ctx.filter = "blur(5px)";
    // 直接模糊自身不可行（同源），改为绘制轻微放大的自身副本会递归；用叠层柔化：降低对比 + 暖雾
    ctx.filter = "none";
    ctx.restore();
    // 暖雾 + 暗部，模拟景深虚化的柔和感
    const top = ctx.createLinearGradient(0, 0, 0, band);
    top.addColorStop(0, "rgba(60,34,14,0.34)");
    top.addColorStop(1, "rgba(60,34,14,0)");
    ctx.fillStyle = top; ctx.fillRect(0, 0, VW, band);
    const bot = ctx.createLinearGradient(0, VH, 0, VH - band * 1.3);
    bot.addColorStop(0, "rgba(40,20,8,0.46)");
    bot.addColorStop(1, "rgba(40,20,8,0)");
    ctx.fillStyle = bot; ctx.fillRect(0, VH - band * 1.3, VW, band * 1.3);
    ctx.restore();
  }

  // 真正的模糊景深：把当前画面缩小再放大绘制到离屏，叠在上下边缘
  let blurBuf = null;
  function drawTiltShiftBlur() {
    const bw = Math.max(2, Math.round(VW / 6)), bh = Math.max(2, Math.round(VH / 6));
    if (!blurBuf || blurBuf.width !== bw || blurBuf.height !== bh) {
      blurBuf = document.createElement("canvas"); blurBuf.width = bw; blurBuf.height = bh;
    }
    const b = blurBuf.getContext("2d");
    b.imageSmoothingEnabled = true;
    b.clearRect(0, 0, bw, bh);
    b.drawImage(canvas, 0, 0, bw, bh);
    const band = VH * (isPortrait() ? 0.09 : 0.15);
    ctx.save();
    ctx.globalAlpha = 0.85;
    // 顶部
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, VW, band); ctx.clip();
    ctx.drawImage(blurBuf, 0, 0, VW, VH);
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.rect(0, VH - band, VW, band); ctx.clip();
    ctx.drawImage(blurBuf, 0, 0, VW, VH);
    ctx.restore();
    ctx.restore();
    // 渐隐过渡：用原图再叠一次中间区域？简化：用透明渐变遮罩做不到部分透明模糊，
    // 这里用多层递减 alpha 的模糊带来柔化边界
    ctx.save();
    for (let k = 1; k <= 3; k++) {
      const y0 = band * (k / 3) * 0.9;
      ctx.globalAlpha = 0.22;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, y0, VW, band * 0.35); ctx.clip();
      ctx.drawImage(blurBuf, 0, 0, VW, VH);
      ctx.restore();
      ctx.save();
      ctx.beginPath(); ctx.rect(0, VH - y0 - band * 0.35, VW, band * 0.35); ctx.clip();
      ctx.drawImage(blurBuf, 0, 0, VW, VH);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawGrade() {
    // 暖色调色
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    ctx.fillStyle = "rgba(255,176,92,0.28)";
    ctx.fillRect(0, 0, VW, VH);
    ctx.restore();
    if (vignette) ctx.drawImage(vignette, 0, 0, VW, VH);
  }

  // ---------------- 主循环 ----------------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const time = (now - S.t0) / 1000;
    updateCam(now);
    updateFlights(dt, now);
    if (images.bg) {
      computeView();
      ctx.clearRect(0, 0, VW, VH);
      drawBackground(time);
      if (view.portrait) { ctx.save(); ctx.beginPath(); ctx.rect(0, view.oy, VW, view.bh * view.s); ctx.clip(); }
      drawSunbeams(time);
      drawHero(time);
      drawAgents(time, dt);
      drawParticles(dt);
      if (view.portrait) {
        ctx.restore();
        const dh = view.bh * view.s;
        const f = Math.min(36, dh * 0.12);
        let g = ctx.createLinearGradient(0, view.oy, 0, view.oy + f);
        g.addColorStop(0, "rgba(30,16,6,0.55)"); g.addColorStop(1, "rgba(30,16,6,0)");
        ctx.fillStyle = g; ctx.fillRect(0, view.oy, VW, f);
        g = ctx.createLinearGradient(0, view.oy + dh, 0, view.oy + dh - f);
        g.addColorStop(0, "rgba(30,16,6,0.6)"); g.addColorStop(1, "rgba(30,16,6,0)");
        ctx.fillStyle = g; ctx.fillRect(0, view.oy + dh - f, VW, f);
        ctx.fillStyle = "rgba(255,206,128,0.35)";
        ctx.fillRect(0, view.oy, VW, 1.5); ctx.fillRect(0, view.oy + dh - 1.5, VW, 1.5);
      }
      drawDust(time, dt);
      drawTiltShiftBlur();
      drawTiltShift();
      drawGrade();
    }
    if (S.phase === "cutscene") drawCine(time);
    requestAnimationFrame(frame);
  }

  // ---------------- 飞行流程 ----------------
  function updateFlights(dt, now) {
    for (const ag of agents) {
      if (ag.state === "fly" || ag.state === "back") {
        ag.flyT += dt / ag.flyDur;
        if (ag.flyT >= 1) {
          if (ag.state === "fly") {
            ag.state = "work"; ag.workT = 0;
            onArrive(ag);
          } else {
            ag.state = "done";
          }
        }
      } else if (ag.state === "work") {
        ag.workT += dt;
        if (ag.workT > 0.9) {
          ag.state = "back"; ag.flyT = 0; ag.flyDur = 1.0;
          ag.from = { ...ag.target }; ag.to = { ...agentHome(ag.i) };
        }
      }
    }
  }

  function onArrive(ag) {
    S.points += CONFIG.pointsPerTask;
    S.done[ag.id] = true;
    updateHud();
    beep(660 + ag.i * 110, 0.12);
    const [tx, ty] = W2S(ag.target.x, ag.target.y - 0.06);
    floatScore("+" + CONFIG.pointsPerTask, tx, ty);
    burst(ag);
    setCardState(ag.id, "done");
    const allDone = CONFIG.agents.every((a) => S.done[a.id]);
    setTimeout(() => {
      if (allDone) startCutscene();
      else {
        S.phase = "dispatch";
        flyCam(camPreset("focus"), 900);
      }
    }, 1100);
  }

  function burst(ag) {
    const [sx, sy] = W2S(ag.target.x, ag.target.y);
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 120;
      sparks.push({ x: sx, y: sy, life: 1, rgb: Math.random() < 0.3 ? [255, 230, 170] : ag.rgb, size: 3 + Math.random() * 3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30 });
    }
  }

  function floatScore(text, x, y) {
    const el = document.createElement("div");
    el.className = "float-score";
    el.textContent = text;
    el.style.left = clamp(x, 40, VW - 40) + "px";
    el.style.top = clamp(y, 80, VH - 160) + "px";
    $("#app").appendChild(el);
    setTimeout(() => el.remove(), 1500);
  }

  // ---------------- HUD / 卡片 ----------------
  function updateHud() {
    $("#points").textContent = String(S.points);
    $("#taskCount").textContent = String(CONFIG.agents.filter((a) => S.done[a.id]).length);
  }
  function buildCards() {
    const box = $("#cards");
    box.innerHTML = "";
    CONFIG.agents.forEach((a) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "card";
      b.id = "card-" + a.id;
      b.style.setProperty("--c", a.color);
      b.innerHTML = `<span class="k">${a.key}</span><img src="${a.img}" alt=""><span class="meta"><span class="name">${a.name} · ${a.role}</span><span class="task">${a.task}</span><span class="state">待派遣</span></span>`;
      b.addEventListener("click", () => dispatch(a.id));
      box.appendChild(b);
    });
  }
  function setCardState(id, st) {
    const el = $("#card-" + id);
    if (!el) return;
    el.classList.remove("busy", "done");
    const s = el.querySelector(".state");
    if (st === "busy") { el.classList.add("busy"); el.disabled = true; s.textContent = "处理中…"; }
    if (st === "done") { el.classList.add("done"); el.disabled = true; s.textContent = "✓ 已完成 +" + CONFIG.pointsPerTask; }
  }

  function dispatch(id) {
    if (S.phase !== "dispatch") return;
    if (S.done[id]) return;
    const ag = agents.find((a) => a.id === id);
    if (!ag || ag.state !== "hover") return;
    S.phase = "flying";
    ag.state = "fly"; ag.flyT = 0; ag.flyDur = 1.35;
    ag.from = { ...agentHome(ag.i) }; ag.to = { ...ag.target };
    setCardState(id, "busy");
    beep(420, 0.08);
    // 镜头推近任务点与主角之间
    const fx = lerp(CONFIG.layout.hero.x, ag.target.x, 0.45);
    const fy = lerp(0.55, ag.target.y, 0.4);
    flyCam({ fx: clamp(fx, 0.3, 0.7), fy: isPortrait() ? 0.74 : clamp(fy, 0.35, 0.6), zoom: isPortrait() ? 1.86 : 1.22 }, 1100);
  }

  // ---------------- 对话 ----------------
  let typeTimer = null, typed = "", typing = false;
  function showDialog(i) {
    S.phase = "dialog";
    S.dialogIndex = i;
    const d = CONFIG.dialog[i];
    $("#dialog").classList.remove("hidden");
    $("#speaker").textContent = d.speaker;
    const el = $("#dialogText");
    typed = ""; typing = true;
    el.textContent = "";
    clearInterval(typeTimer);
    let k = 0;
    typeTimer = setInterval(() => {
      k++;
      typed = d.text.slice(0, k);
      el.textContent = typed;
      if (k >= d.text.length) { clearInterval(typeTimer); typing = false; }
    }, 32);
  }
  function advanceDialog() {
    if (S.phase !== "dialog") return;
    const d = CONFIG.dialog[S.dialogIndex];
    if (typing) { clearInterval(typeTimer); typing = false; $("#dialogText").textContent = d.text; return; }
    if (S.dialogIndex + 1 < CONFIG.dialog.length) showDialog(S.dialogIndex + 1);
    else endDialog();
  }
  function endDialog() {
    clearInterval(typeTimer); typing = false;
    $("#dialog").classList.add("hidden");
    S.phase = "dispatch";
    $("#dispatch").classList.remove("hidden");
    flyCam(camPreset("focus"), 1600);
    // 分身登场闪光
    agents.forEach((ag) => burst({ ...ag, target: agentHome(ag.i) }));
    beep(880, 0.15);
  }

  function drawPortrait() {
    const c = $("#portraitCv");
    const p = c.getContext("2d");
    const im = images.hero;
    p.clearRect(0, 0, c.width, c.height);
    p.imageSmoothingEnabled = true;
    // 取头部区域
    const sw = im.width, sh = im.width;
    const sx = 0, sy = im.height * 0.01;
    p.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
  }

  // ---------------- 过场 ----------------
  const cine = $("#cine");
  const cctx = cine.getContext("2d");
  let cineStart = 0, cineDur = 6500, cineRAF = 0;
  const cineDust = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 3, ph: Math.random() * 6.28, sp: 0.3 + Math.random() }));
  function sizeCine() {
    const d = Math.min(window.devicePixelRatio || 1, 2);
    cine.width = Math.round(VW * d); cine.height = Math.round(VH * d);
    cctx.setTransform(d, 0, 0, d, 0, 0);
  }
  function startCutscene() {
    S.phase = "cutscene";
    $("#dispatch").classList.add("hidden");
    $("#cutscene").classList.remove("hidden");
    $("#cineLine").classList.remove("show");
    $("#cineLine").textContent = CONFIG.cutsceneLine;
    sizeCine();
    cineStart = performance.now();
    beep(523, 0.2); setTimeout(() => beep(784, 0.25), 220);
    setTimeout(() => { if (S.phase === "cutscene") $("#cineLine").classList.add("show"); }, 1400);
    clearTimeout(cineRAF);
    cineRAF = setTimeout(() => { if (S.phase === "cutscene") endCutscene(); }, cineDur);
  }
  function drawCine(time) {
    const im = images.cut;
    const t = clamp((performance.now() - cineStart) / cineDur, 0, 1);
    const e = easeInOut(t);
    const cover = Math.max(VW / im.width, VH / im.height);
    const zoom = lerp(1.02, 1.16, e);
    const s = cover * zoom;
    const dw = im.width * s, dh = im.height * s;
    const px = lerp(0.46, 0.56, e), py = lerp(0.52, 0.48, e);
    let ox = VW / 2 - px * dw, oy = VH / 2 - py * dh;
    ox = clamp(ox, VW - dw, 0); oy = clamp(oy, VH - dh, 0);
    cctx.clearRect(0, 0, VW, VH);
    cctx.drawImage(im, ox, oy, dw, dh);
    // 暖金光斑
    cctx.save();
    cctx.globalCompositeOperation = "screen";
    for (const d of cineDust) {
      const x = ((d.x + Math.sin(time * 0.2 + d.ph) * 0.02) % 1) * VW;
      const y = ((d.y - time * 0.012 * d.sp) % 1 + 1) % 1 * VH;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * d.sp + d.ph));
      const r = d.r * (VW < 600 ? 1 : 1.6);
      const g = cctx.createRadialGradient(x, y, 0, x, y, r * 4);
      g.addColorStop(0, `rgba(255,220,150,${0.55 * tw})`);
      g.addColorStop(1, "rgba(255,200,120,0)");
      cctx.fillStyle = g;
      cctx.beginPath(); cctx.arc(x, y, r * 4, 0, Math.PI * 2); cctx.fill();
    }
    // 斜向光束
    const lg = cctx.createLinearGradient(0, 0, VW * 0.6, VH);
    lg.addColorStop(0, `rgba(255,210,140,${0.18 + 0.06 * Math.sin(time)})`);
    lg.addColorStop(1, "rgba(255,210,140,0)");
    cctx.fillStyle = lg; cctx.fillRect(0, 0, VW, VH);
    cctx.restore();
    // 淡入
    const fin = clamp((performance.now() - cineStart) / 700, 0, 1);
    if (fin < 1) { cctx.fillStyle = `rgba(8,4,2,${1 - fin})`; cctx.fillRect(0, 0, VW, VH); }
  }
  function endCutscene() {
    clearTimeout(cineRAF);
    $("#cutscene").classList.add("hidden");
    S.phase = "unlock";
    $("#finalPoints").textContent = String(S.points);
    $("#unlock").classList.remove("hidden");
    flyCam(camPreset("wide"), 1200);
  }

  function buildUnlocks() {
    const g = $("#unlockGrid");
    g.innerHTML = CONFIG.unlocks.map((u) => `<div class="unlock-card"><div class="ico"><img src="${u.icon}" alt=""></div><h3>${u.title}</h3><p>${u.desc}</p></div>`).join("");
  }

  // ---------------- 抽奖（演示） ----------------
  function chances() {
    const byPoints = Math.floor(S.points / CONFIG.lottery.cost);
    return Math.max(0, byPoints + S.bonusDraws);
  }
  function buildWheel() {
    const w = $("#wheel");
    const p = CONFIG.lottery.prizes;
    // 3x3：8 个奖品格位（循环使用 6 个示例奖品）+ 中心
    const order = [0, 1, 2, 7, -1, 3, 6, 5, 4];
    const ring = [0, 1, 2, 3, 4, 5, 0, 1];
    w.innerHTML = "";
    order.forEach((o) => {
      const d = document.createElement("div");
      if (o === -1) { d.className = "cell center"; d.textContent = "示例"; }
      else {
        const pz = p[ring[o]];
        d.className = "cell"; d.dataset.ring = String(o);
        d.innerHTML = `<span class="pz-ico">${pz.icon}</span><span>${pz.name}</span>`;
      }
      w.appendChild(d);
    });
    $("#prizeList").innerHTML = p.map((x) => `<li>${x.name}</li>`).join("");
    $("#drawCost").textContent = String(CONFIG.lottery.cost);
  }
  function refreshLottery() {
    $("#lotPoints").textContent = String(S.points);
    $("#lotChances").textContent = String(chances());
    $("#lotBonus").textContent = String(S.bonusDraws);
    $("#btnDraw").disabled = chances() <= 0 || drawing;
  }
  let drawing = false;
  function pickPrize() {
    const p = CONFIG.lottery.prizes;
    const total = p.reduce((s, x) => s + x.weight, 0);
    let r = Math.random() * total;
    for (let i = 0; i < p.length; i++) { r -= p[i].weight; if (r <= 0) return i; }
    return p.length - 1;
  }
  function draw() {
    if (drawing || chances() <= 0) return;
    drawing = true;
    if (S.bonusDraws > 0) S.bonusDraws--;
    else S.points -= CONFIG.lottery.cost;
    S.drawsUsed++;
    updateHud(); refreshLottery();
    const prizeIdx = pickPrize();
    const ring = [0, 1, 2, 3, 4, 5, 0, 1];
    const stops = [];
    ring.forEach((pz, i) => { if (pz === prizeIdx) stops.push(i); });
    const target = stops[Math.floor(Math.random() * stops.length)];
    const cells = [...$("#wheel").querySelectorAll(".cell[data-ring]")];
    cells.forEach((c) => c.classList.remove("win"));
    $("#drawResult").textContent = "";
    let step = 0;
    const totalSteps = 24 + target;
    const tick = () => {
      cells.forEach((c) => c.classList.remove("lit"));
      const cur = step % 8;
      cells.find((c) => c.dataset.ring === String(cur))?.classList.add("lit");
      beep(500 + cur * 30, 0.04);
      step++;
      if (step <= totalSteps) setTimeout(tick, 50 + step * 6);
      else {
        cells.forEach((c) => c.classList.remove("lit"));
        cells.find((c) => c.dataset.ring === String(target))?.classList.add("win");
        const pz = CONFIG.lottery.prizes[prizeIdx];
        S.prizesWon.push(pz.name);
        $("#drawResult").textContent = "抽中：" + pz.name + "（示例）";
        drawing = false;
        refreshLottery();
        beep(880, 0.2);
      }
    };
    tick();
  }
  function share() {
    S.bonusDraws += CONFIG.shareBonusDraws;
    refreshLottery();
    toast("演示分享成功：加场 +" + CONFIG.shareBonusDraws + " 次（仅本机演示）");
    beep(740, 0.12);
  }
  let toastTimer = 0;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add("hidden"), 2200);
  }

  // ---------------- 音效（轻量合成，可关闭） ----------------
  let actx = null;
  function beep(freq, dur) {
    if (!S.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = "triangle"; o.frequency.value = freq;
      g.gain.value = 0.0001;
      o.connect(g); g.connect(actx.destination);
      const t = actx.currentTime;
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* 忽略音频不可用 */ }
  }

  function replay() {
    S.points = 0; S.bonusDraws = 0; S.drawsUsed = 0; S.prizesWon = [];
    CONFIG.agents.forEach((a) => (S.done[a.id] = false));
    agents.forEach((ag) => { ag.state = "hover"; ag.flyT = 0; });
    trail.length = 0; sparks.length = 0;
    $("#unlock").classList.add("hidden");
    $("#lottery").classList.add("hidden");
    buildCards(); updateHud();
    Object.assign(cam, camPreset("wide")); camTo = null;
    showDialog(0);
  }

  // ---------------- 事件 ----------------
  function bind() {
    $("#btnNextDialog").addEventListener("click", advanceDialog);
    $("#btnSkipDialog").addEventListener("click", () => { if (S.phase === "dialog") endDialog(); });
    $("#dialog").addEventListener("click", (e) => { if (!e.target.closest("button")) advanceDialog(); });
    $("#btnSkipCut").addEventListener("click", () => { if (S.phase === "cutscene") endCutscene(); });
    $("#btnLottery").addEventListener("click", () => { refreshLottery(); $("#lottery").classList.remove("hidden"); });
    $("#btnCloseLottery").addEventListener("click", () => $("#lottery").classList.add("hidden"));
    $("#btnDraw").addEventListener("click", draw);
    $("#btnShare").addEventListener("click", share);
    $("#btnShare2").addEventListener("click", share);
    $("#btnReplay").addEventListener("click", replay);
    $("#btnSound").addEventListener("click", () => { S.sound = !S.sound; $("#btnSound").classList.toggle("off", !S.sound); });
    window.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") {
        if (S.phase === "dialog") { e.preventDefault(); advanceDialog(); }
        else if (S.phase === "cutscene") { e.preventDefault(); endCutscene(); }
      }
      if (["1", "2", "3"].includes(e.key) && S.phase === "dispatch") {
        const a = CONFIG.agents.find((x) => x.key === e.key);
        if (a) dispatch(a.id);
      }
      if (e.key === "Escape") $("#lottery").classList.add("hidden");
    });
    window.addEventListener("resize", () => { resize(); initDust(); });
  }

  // ---------------- 启动 ----------------
  window.__GAME__ = {
    CONFIG,
    getState: () => ({ phase: S.phase, points: S.points, done: { ...S.done }, chances: chances(), bonusDraws: S.bonusDraws, cam: { ...cam } }),
    dispatch,
    advance: advanceDialog,
  };

  resize();
  initDust();
  bind();
  buildCards();
  buildUnlocks();
  buildWheel();
  loadAll().then(() => {
    Object.assign(cam, camPreset("wide"));
    // 开场：从更广一点缓慢推到广角全景
    flyCam(camPreset("wide"), 10);
    cam.zoom = camPreset("wide").zoom * 1.06;
    flyCam(camPreset("wide"), 3200);
    drawPortrait();
    $("#loader").classList.add("gone");
    setTimeout(() => $("#loader").remove(), 700);
    S.phase = "intro";
    setTimeout(() => showDialog(0), 900);
    requestAnimationFrame(frame);
  }).catch((err) => {
    $("#loader .loader-box").textContent = "资源加载失败：" + err.message;
    console.error(err);
  });
})();
