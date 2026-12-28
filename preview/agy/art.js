/* =====================================================================
   胡闹办公室 · 美术库（纯 SVG 矢量插画，无位图、无外部资源）
   - 场景：分层（远景 far / 中景 back+front / 前景 fg）用于视差镜头
   - 角色：矢量骨骼式精灵（头/躯干/手臂/前臂/腿），CSS 驱动走路/打字/挥手/表情
   ===================================================================== */
(function () {
  'use strict';
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const R = (a, b) => a + (b - a) * rnd();
  const r1 = (n) => Math.round(n * 10) / 10;
  const stops = (arr) => arr.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}"${s[2] != null ? ` stop-opacity="${s[2]}"` : ''}/>`).join('');
  const lg = (id, x1, y1, x2, y2, s) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`;
  const rg = (id, cx, cy, r, s, fx, fy) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${fx != null ? ` fx="${fx}" fy="${fy}"` : ''}>${stops(s)}</radialGradient>`;

  /* ---------------- 全局 defs（滤镜 / 通用渐变 / 图案） ---------------- */
  function globalDefs() {
    const blur = (id, s) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${s}"/></filter>`;
    return `
    ${blur('f-b1', 1)}${blur('f-b2', 2)}${blur('f-b3', 3)}${blur('f-b5', 5)}${blur('f-b8', 8)}${blur('f-b14', 14)}${blur('f-b26', 26)}${blur('f-b40', 40)}
    <filter id="f-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="f-glow2" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="10" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="f-shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#1b1430" flood-opacity=".28"/></filter>
    <filter id="f-soft" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#1b1430" flood-opacity=".22"/></filter>
    ${lg('g-silver', 0, 0, 1, 1, [[0, '#fbfcfe'], [.45, '#e1e6ee'], [1, '#aab3c2']])}
    ${lg('g-silver-edge', 0, 0, 0, 1, [[0, '#eef2f7'], [1, '#9aa3b3']])}
    ${lg('g-brick', 0, 0, 1, 1, [[0, '#5a5e6a'], [1, '#26282f']])}
    ${lg('g-beam', 0, 0, 0, 1, [[0, '#fff3cf', .62], [.6, '#fff3cf', .18], [1, '#fff3cf', 0]])}
    ${lg('g-beam-warm', 0, 0, 0, 1, [[0, '#ffc98a', .55], [1, '#ff9d5c', 0]])}
    ${lg('g-beam-cool', 0, 0, 0, 1, [[0, '#d8f3ff', .55], [1, '#d8f3ff', 0]])}
    ${lg('g-proj', 1, 0, 0, 0, [[0, '#fff6dc', .5], [1, '#fff6dc', .04]])}
    ${lg('g-lampcone', 0, 0, 0, 1, [[0, '#ffd99a', .5], [1, '#ffd99a', 0]])}
    ${rg('g-dot', .5, .5, .5, [[0, '#ffffff', 1], [1, '#ffffff', 0]])}
    ${rg('g-warmdot', .5, .5, .5, [[0, '#ffe2a8', 1], [.4, '#ffc670', .7], [1, '#ff9a3c', 0]])}
    ${rg('g-cooldot', .5, .5, .5, [[0, '#e6fbff', 1], [.4, '#9fe8ff', .6], [1, '#5ccfff', 0]])}
    ${rg('g-vign', .5, .5, .75, [[.55, '#000', 0], [1, '#000', .55]])}
    ${lg('g-leaf', 0, 0, 1, 1, [[0, '#7fd36a'], [.5, '#3f9e4f'], [1, '#1f6a3a']])}
    ${lg('g-leaf2', 0, 0, 1, 1, [[0, '#9be07d'], [1, '#2e7d43']])}
    ${lg('g-pot', 0, 0, 1, 0, [[0, '#f4ede4'], [.6, '#d9cbb9'], [1, '#b49f87']])}
    ${lg('g-pot2', 0, 0, 1, 0, [[0, '#3a4a5a'], [1, '#1d2834']])}
    ${lg('g-wood', 0, 0, 0, 1, [[0, '#d9a877'], [1, '#a7703f']])}
    ${lg('g-woodtop', 0, 0, 1, 1, [[0, '#f0c897'], [.6, '#d8a26f'], [1, '#b98250']])}
    ${lg('g-holo', 0, 0, 0, 1, [[0, '#7ff3ff', .55], [1, '#3aa8ff', .12]])}
    <pattern id="p-win-day" width="16" height="20" patternUnits="userSpaceOnUse"><rect x="3" y="3" width="9" height="12" rx="1.5" fill="#eaf6ff" opacity=".45"/></pattern>
    <pattern id="p-win-dusk" width="16" height="20" patternUnits="userSpaceOnUse"><rect x="3" y="3" width="9" height="12" rx="1.5" fill="#ffd27a" opacity=".85"/></pattern>
    <pattern id="p-win-dusk2" width="23" height="27" patternUnits="userSpaceOnUse"><rect x="5" y="4" width="9" height="12" rx="1.5" fill="#2a2140" opacity=".75"/></pattern>
    <pattern id="p-herring" width="60" height="30" patternUnits="userSpaceOnUse"><path d="M0 30 L30 0 M30 30 L60 0" stroke="#000" stroke-opacity=".07" stroke-width="2"/></pattern>
    <pattern id="p-scan" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="2" fill="#fff" opacity=".18"/></pattern>
    `;
  }

  /* ---------------- 通用小部件 ---------------- */
  function motes(n, x0, y0, x1, y1, opt = {}) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = R(x0, x1), y = R(y0, y1), r = R(opt.rmin || 1.4, opt.rmax || 3.6);
      const dur = R(6, 13), del = -R(0, 13);
      s += `<circle class="mote" cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="url(#${opt.grad || 'g-dot'})" style="--dx:${r1(R(-40, 40))}px;--dy:${r1(R(-70, -20))}px;animation-duration:${r1(dur)}s;animation-delay:${r1(del)}s"/>`;
    }
    return `<g class="motes" opacity="${opt.op || .8}">${s}</g>`;
  }
  function bokeh(n, x0, y0, x1, y1, colors, op = .5) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const c = colors[i % colors.length];
      s += `<circle class="bokeh" cx="${r1(R(x0, x1))}" cy="${r1(R(y0, y1))}" r="${r1(R(14, 46))}" fill="${c}" style="animation-delay:${r1(-R(0, 8))}s;animation-duration:${r1(R(5, 9))}s"/>`;
    }
    return `<g opacity="${op}" filter="url(#f-b8)">${s}</g>`;
  }
  function steam(x, y, s = 1) {
    let o = '';
    for (let i = 0; i < 3; i++) {
      o += `<path class="steam" d="M${x} ${y} q${-8 * s} ${-14 * s} 0 ${-28 * s} q${8 * s} ${-14 * s} 0 ${-28 * s}" stroke="#fff" stroke-width="${5 * s}" stroke-linecap="round" fill="none" style="animation-delay:${-i * 1.1}s"/>`;
    }
    return `<g opacity=".7" filter="url(#f-b3)">${o}</g>`;
  }
  function cloud(x, y, s, op = .9, fill = '#fff') {
    return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${op}" fill="${fill}" filter="url(#f-b3)">
      <ellipse cx="0" cy="0" rx="90" ry="26"/><ellipse cx="-38" cy="-14" rx="40" ry="28"/><ellipse cx="18" cy="-26" rx="50" ry="36"/><ellipse cx="62" cy="-8" rx="34" ry="22"/></g>`;
  }
  function tree(x, y, s, c1, c2, c3, lights) {
    let l = '';
    if (lights) {
      for (let i = 0; i < 16; i++) {
        const a = R(0, Math.PI * 2), rr = R(20, 80);
        l += `<circle class="twinkle" cx="${r1(Math.cos(a) * rr)}" cy="${r1(-150 + Math.sin(a) * rr * .7)}" r="3.2" fill="#ffe6a0" filter="url(#f-glow)" style="animation-delay:${r1(-R(0, 3))}s"/>`;
      }
    }
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <ellipse cx="0" cy="0" rx="70" ry="12" fill="#000" opacity=".18" filter="url(#f-b5)"/>
      <path d="M-8 0 Q-6 -60 -14 -110 L-4 -112 Q2 -70 4 -112 L12 -110 Q6 -60 8 0 Z" fill="#5a3b2a"/>
      <circle cx="-46" cy="-140" r="52" fill="${c3}"/><circle cx="44" cy="-136" r="54" fill="${c3}"/>
      <circle cx="0" cy="-180" r="66" fill="${c2}"/><circle cx="-40" cy="-150" r="46" fill="${c2}"/><circle cx="40" cy="-148" r="44" fill="${c2}"/>
      <circle cx="-18" cy="-196" r="40" fill="${c1}" opacity=".9"/><circle cx="-44" cy="-160" r="22" fill="${c1}" opacity=".7"/>
      ${l}</g>`;
  }
  function monstera(x, y, s, flip) {
    const leaf = (a, l, c) => `<g transform="rotate(${a})"><path d="M0 0 Q${-l * .45} ${-l * .35} ${-l * .08} ${-l} Q${l * .42} ${-l * .62} 0 0 Z" fill="${c}"/><path d="M0 0 Q${-l * .06} ${-l * .5} ${-l * .08} ${-l * .96}" stroke="#1a5230" stroke-opacity=".5" stroke-width="2" fill="none"/>
      <path d="M${-l * .2} ${-l * .45} l${-l * .1} ${l * .04} M${l * .12} ${-l * .5} l${l * .1} ${l * .02}" stroke="#fff" stroke-opacity=".25" stroke-width="3"/></g>`;
    return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">
      <ellipse cx="0" cy="4" rx="64" ry="12" fill="#000" opacity=".2" filter="url(#f-b5)"/>
      <g transform="translate(0 -96)">
        ${leaf(-62, 150, 'url(#g-leaf)')}${leaf(-28, 190, 'url(#g-leaf2)')}${leaf(8, 200, 'url(#g-leaf)')}${leaf(40, 170, 'url(#g-leaf2)')}${leaf(72, 130, 'url(#g-leaf)')}${leaf(-8, 120, '#2f8a48')}
      </g>
      <path d="M-46 -100 L46 -100 L36 0 L-36 0 Z" fill="url(#g-pot)"/>
      <path d="M-50 -104 h100 v12 h-100z" fill="#efe6da"/><path d="M-36 -86 L-30 -6" stroke="#fff" stroke-opacity=".5" stroke-width="6" stroke-linecap="round"/>
    </g>`;
  }
  function succulent(x, y, s) {
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <path d="M-16 -22 Q0 -46 16 -22" fill="#7fc98d"/><path d="M-20 -18 Q-26 -38 -6 -30 Z" fill="#5fae73"/><path d="M20 -18 Q26 -38 6 -30 Z" fill="#5fae73"/>
      <path d="M-14 -20 h28 l-3 20 h-22z" fill="url(#g-pot)"/></g>`;
  }
  function mug(x, y, s, c, withSteam) {
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <ellipse cx="0" cy="0" rx="22" ry="5" fill="#000" opacity=".18" filter="url(#f-b2)"/>
      <path d="M-16 -36 h32 v30 q0 8 -8 8 h-16 q-8 0 -8 -8z" fill="${c}"/>
      <path d="M16 -28 q12 0 12 10 q0 10 -12 10" stroke="${c}" stroke-width="5" fill="none"/>
      <ellipse cx="0" cy="-36" rx="16" ry="4" fill="#6b4630"/><path d="M-10 -30 v20" stroke="#fff" stroke-opacity=".4" stroke-width="4" stroke-linecap="round"/>
      ${withSteam ? steam(0, -42, .8) : ''}</g>`;
  }
  function docSprite(color) {
    return `<g class="doc"><path d="M-20 -26 h28 l12 12 v40 h-40z" fill="#fff" filter="url(#f-soft)"/><path d="M8 -26 v12 h12z" fill="#dfe6f1"/>
      <rect x="-14" y="-18" width="18" height="6" rx="2" fill="${color}"/><path d="M-14 -4 h28 M-14 4 h28 M-14 12 h20" stroke="#b9c3d3" stroke-width="3" stroke-linecap="round"/></g>`;
  }
  function plane(color) {
    return `<g class="plane"><path d="M-26 6 L28 -16 L-2 22 L-6 8 Z" fill="#fff" filter="url(#f-soft)"/><path d="M-6 8 L28 -16 L-2 22Z" fill="#dfe7f4"/><path d="M-6 8 L-2 22 L4 13Z" fill="${color}"/></g>`;
  }

  /* ---------------- 星湖 NOVA-X（示例）笔记本 ---------------- */
  function novaLogo(sc) {
    return `<g transform="scale(${sc})"><circle r="13" fill="none" stroke="#8592a8" stroke-width="1.8"/>
      <path d="M0 -9.5 L2.1 -2.1 L9.5 0 L2.1 2.1 L0 9.5 L-2.1 2.1 L-9.5 0 L-2.1 -2.1Z" fill="#7584a0"/>
      <path d="M-10 6.5 Q-5 3.5 0 6.5 T10 6.5" stroke="#3fc6d8" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
  }
  function novaLid(x, y, w, h, opt = {}) {
    return `<g class="nova" transform="translate(${x} ${y})">
      <ellipse class="screen-aura" cx="${w / 2}" cy="${-h * .1}" rx="${w * .9}" ry="${h * 1.1}" fill="url(#g-cooldot)" opacity="${opt.aura == null ? .35 : opt.aura}"/>
      <path d="M${-w * .07} ${h} L${w * 1.07} ${h} Q${w * 1.09} ${h + h * .09} ${w * 1.04} ${h + h * .1} L${-w * .04} ${h + h * .1} Q${-w * .09} ${h + h * .09} ${-w * .07} ${h}Z" fill="url(#g-silver-edge)"/>
      <rect x="0" y="0" width="${w}" height="${h}" rx="${h * .07}" fill="url(#g-silver)"/>
      <rect x="1.2" y="1.2" width="${w - 2.4}" height="${h - 2.4}" rx="${h * .065}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.4"/>
      <path d="M${w * .08} 2 L${w * .36} 2 L${w * .16} ${h - 2} L${w * .02} ${h - 2}Z" fill="#fff" opacity=".35"/>
      <g transform="translate(${w / 2} ${h * .44})">${novaLogo(h / 80)}</g>
      <text x="${w / 2}" y="${h * .86}" text-anchor="middle" font-size="${h * .1}" font-weight="700" letter-spacing="${h * .03}" fill="#8592a8">NOVA-X</text>
      ${opt.offline ? `<g class="offline-badge" transform="translate(${w - 14} 14)"><circle r="11" fill="#1fc28c" filter="url(#f-glow)"/><path d="M-5 0 l3.5 3.5 l6.5 -7" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>` : ''}
    </g>`;
  }
  function novaClosed(w) {
    return `<g class="nova-closed"><rect x="${-w / 2}" y="-5" width="${w}" height="10" rx="4" fill="url(#g-silver)"/><rect x="${-w / 2}" y="2" width="${w}" height="3" rx="1.5" fill="#9aa3b3"/>
      <g transform="translate(0 -0.5)">${novaLogo(.2)}</g></g>`;
  }
  function brickLid(x, y, w, h, opt = {}) {
    let vents = '';
    for (let i = 0; i < 7; i++) vents += `<rect x="${w * .18 + i * w * .095}" y="${h + 8}" width="${w * .06}" height="7" rx="2" fill="#15161a"/>`;
    return `<g class="brick" transform="translate(${x} ${y})">
      <ellipse class="heat" cx="${w / 2}" cy="${h + 10}" rx="${w * .8}" ry="${h * .5}" fill="#ff4d2e" opacity=".0" filter="url(#f-b14)"/>
      <path d="M${-w * .08} ${h} L${w * 1.08} ${h} L${w * 1.05} ${h + 24} L${-w * .05} ${h + 24}Z" fill="#33353d"/>${vents}
      <rect x="0" y="0" width="${w}" height="${h}" rx="6" fill="url(#g-brick)"/>
      <rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="5" fill="none" stroke="#777b87" stroke-opacity=".5"/>
      <rect x="${w * .62}" y="${h * .2}" width="${w * .22}" height="${h * .22}" rx="4" fill="#f2c94c" transform="rotate(8 ${w * .7} ${h * .3})"/>
      <circle cx="${w * .26}" cy="${h * .55}" r="${h * .12}" fill="#e66b5b" opacity=".85"/>
      <g class="fan" opacity="0">
        <path d="M${w + 12} ${h * .3} q14 10 0 22 M${w + 26} ${h * .2} q20 16 0 34 M${w + 40} ${h * .1} q26 22 0 46" stroke="#8fd3ff" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M-12 ${h * .3} q-14 10 0 22 M-26 ${h * .2} q-20 16 0 34" stroke="#8fd3ff" stroke-width="4" fill="none" stroke-linecap="round"/>
      </g>
      <g class="haze" opacity="0"><path d="M${w * .2} -8 q8 -14 0 -28 q-8 -14 0 -28 M${w * .5} -4 q8 -14 0 -28 q-8 -14 0 -28 M${w * .8} -8 q8 -14 0 -28 q-8 -14 0 -28" stroke="#ff8a5c" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/></g>
      ${opt.dead ? `<g class="dead"><rect x="${w * .3}" y="${-34}" width="${w * .4}" height="22" rx="5" fill="#2a1418" stroke="#ff5a5a" stroke-width="2"/><rect x="${w * .33}" y="${-30}" width="${w * .04}" height="14" rx="2" fill="#ff5a5a"/><text x="${w * .56}" y="${-18}" font-size="12" font-weight="800" fill="#ff8c8c" text-anchor="middle">3%</text></g>` : ''}
    </g>`;
  }
  function holoChart(x, y, s, id) {
    return `<g class="holo" id="${id || ''}" transform="translate(${x} ${y}) scale(${s})">
      <path d="M-70 40 L70 40 L40 120 L-40 120Z" fill="url(#g-holo)" opacity=".35"/>
      <rect x="-90" y="-80" width="180" height="120" rx="12" fill="#3ad9ff" fill-opacity=".14" stroke="#8ff5ff" stroke-width="2" filter="url(#f-glow)"/>
      <rect x="-90" y="-80" width="180" height="120" rx="12" fill="url(#p-scan)" opacity=".5"/>
      <g class="bars"><rect class="bar" x="-70" y="-10" width="22" height="40" rx="3" fill="#8ff5ff"/><rect class="bar" x="-40" y="-30" width="22" height="60" rx="3" fill="#7fe0ff" style="animation-delay:.15s"/><rect class="bar" x="-10" y="-46" width="22" height="76" rx="3" fill="#a6fff0" style="animation-delay:.3s"/></g>
      <path class="line" d="M24 18 L44 -6 L60 4 L78 -40" stroke="#ffe27a" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="78" cy="-40" r="5" fill="#ffe27a" filter="url(#f-glow)"/>
      <text x="0" y="-58" text-anchor="middle" font-size="14" font-weight="800" fill="#d9fbff">增长测算 · 离线生成</text>
    </g>`;
  }

  /* ---------------- 角色：矢量骨骼精灵 ---------------- */
  const CHAR = {
    hero: { name: '林小满', hair: '#3b2a31', hairLight: '#7a5560', hairDark: '#1c1218', style: 'bob', top: '#2ea596', topLight: '#64d6c4', topDark: '#1a6e64', shirt: '#fff8ee', pants: '#2c3350', pantsLight: '#46507a', shoe: '#f4f1ec', lash: true, clip: true },
    zhou: { name: '老周', hair: '#4e4c55', hairLight: '#9a98a3', hairDark: '#2a2830', style: 'short', top: '#2f4372', topLight: '#5a72a8', topDark: '#1b2a4d', shirt: '#eef3fb', tie: '#b2384a', pants: '#232a3d', pantsLight: '#38415c', shoe: '#2a1f1c', glasses: true, skin: '#f1c8a8', skinShade: '#d89f7e' },
    song: { name: '宋总', hair: '#8d8a92', hairLight: '#d4d1d8', hairDark: '#5e5b63', style: 'slick', top: '#b5824f', topLight: '#dcae7b', topDark: '#7d5530', shirt: '#2b2a33', coat: true, pants: '#3a3340', pantsLight: '#544b5c', shoe: '#3b2418', skin: '#efc3a2', skinShade: '#cf9a78', beard: true },
    zhuang: { name: '大壮', hair: '#17151c', hairLight: '#3d3846', hairDark: '#08070a', style: 'messy', top: '#f08a3c', topLight: '#ffb877', topDark: '#c0601c', shirt: '#f08a3c', hoodie: true, pants: '#3d5a8a', pantsLight: '#5a7cb5', shoe: '#e9e9ef', skin: '#e9b892', skinShade: '#c98d68', stubble: true },
    barista: { name: '店员', hair: '#6b3d2c', hairLight: '#a4674c', hairDark: '#3a1f15', style: 'bun', top: '#f3efe7', topLight: '#ffffff', topDark: '#cfc7b9', shirt: '#f3efe7', apron: '#2f5d4f', pants: '#2a2a33', pantsLight: '#3d3d4a', shoe: '#222', lash: true },
    w1: { hair: '#2a2a35', hairLight: '#555566', hairDark: '#111', style: 'short', top: '#7a6fd6', topLight: '#a69cf2', topDark: '#4c43a1', shirt: '#fff', pants: '#333', shoe: '#222' },
    w2: { hair: '#8a4b2c', hairLight: '#c27a52', hairDark: '#4a2614', style: 'bob', top: '#e86a8a', topLight: '#ff9cb5', topDark: '#b04060', shirt: '#fff', pants: '#333', shoe: '#222', lash: true },
    w3: { hair: '#222', hairLight: '#4a4a4a', hairDark: '#000', style: 'messy', top: '#4aa0d8', topLight: '#86c8f2', topDark: '#2a6f9f', shirt: '#4aa0d8', hoodie: true, pants: '#333', shoe: '#222' }
  };

  function hairBack(o, id) {
    if (o.style === 'bob') return `<path d="M-47 -248 Q-53 -308 0 -312 Q53 -308 47 -248 L49 -205 Q40 -196 28 -205 L-28 -205 Q-40 -196 -49 -205 Z" fill="url(#${id}-h)"/>`;
    if (o.style === 'bun') return `<circle cx="0" cy="-312" r="17" fill="url(#${id}-h)"/><path d="M-40 -250 Q-44 -300 0 -304 Q44 -300 40 -250 L40 -226 L-40 -226Z" fill="url(#${id}-h)"/>`;
    return '';
  }
  function hairFront(o, id) {
    const H = `url(#${id}-h)`;
    const sheen = `<path d="M-24 -293 Q-4 -303 20 -294" stroke="#fff" stroke-opacity=".32" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    switch (o.style) {
      case 'bob': return `<path d="M-41 -250 Q-45 -306 0 -308 Q45 -306 41 -250 Q38 -272 25 -282 Q16 -266 1 -269 Q-7 -285 -15 -270 Q-31 -268 -41 -250 Z" fill="${H}"/>
        <path d="M-41 -260 Q-49 -226 -45 -203 Q-35 -208 -33 -230 Q-33 -248 -31 -263 Z" fill="${H}"/><path d="M41 -260 Q49 -226 45 -203 Q35 -208 33 -230 Q33 -248 31 -263 Z" fill="${H}"/>${sheen}
        ${o.clip ? `<path transform="translate(27 -275) rotate(18)" d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2Z" fill="#ffd24a" stroke="#c98d12" stroke-width=".8"/>` : ''}`;
      case 'short': return `<path d="M-38 -252 Q-43 -307 0 -309 Q43 -307 38 -252 Q36 -276 24 -285 Q4 -276 -16 -287 Q-31 -278 -38 -252 Z" fill="${H}"/><path d="M-38 -254 v18 q3 -4 5 -16z M38 -254 v18 q-3 -4 -5 -16z" fill="${H}"/>${sheen}`;
      case 'slick': return `<path d="M-38 -254 Q-41 -307 4 -309 Q43 -305 38 -254 Q32 -287 -1 -289 Q-25 -287 -38 -254 Z" fill="${H}"/><path d="M-12 -306 Q-16 -296 -14 -288" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none"/>${sheen}`;
      case 'messy': return `<path d="M-41 -250 L-46 -282 L-32 -279 L-30 -306 L-15 -293 L-4 -314 L8 -296 L22 -310 L27 -289 L44 -296 L39 -268 L45 -256 Q35 -277 20 -281 Q0 -272 -20 -283 Q-34 -275 -41 -250 Z" fill="${H}"/>${sheen}`;
      case 'bun': return `<path d="M-40 -252 Q-44 -306 0 -307 Q44 -306 40 -252 Q34 -282 4 -286 Q-28 -284 -40 -252Z" fill="${H}"/>${sheen}`;
    }
    return '';
  }

  function person(key, uid) {
    const o = CHAR[key];
    const id = uid || ('c-' + key);
    const sk = o.skin || '#f8d6bf', skL = o.skinLight || '#fff0e4', skS = o.skinShade || '#e2a988';
    const tp = o.top, tpL = o.topLight || o.top, tpD = o.topDark || o.top;
    const sh = o.shirt || '#fff', pt = o.pants || '#333', ptL = o.pantsLight || pt, so = o.shoe || '#222';
    const ink = '#2a2034';
    const leg = (sx) => `<g class="leg ${sx < 0 ? 'legL' : 'legR'}" style="transform-origin:${sx * 15}px -106px"><path d="M${sx * 29} -112 L${sx * 3} -112 L${sx * 5} -16 L${sx * 25} -16 Z" fill="url(#${id}-p)"/>
      <path d="M${sx * 30} -18 Q${sx * 30} -27 ${sx * 21} -27 L${sx * 7} -27 Q${sx * 2} -27 ${sx * 2} -18 L${sx * 2} -6 Q${sx * 2} -1 ${sx * 7} -1 L${sx * 34} -1 Q${sx * 38} -2 ${sx * 36} -8 Z" fill="${so}"/><path d="M${sx * 2} -5 L${sx * 36} -5" stroke="#000" stroke-opacity=".25" stroke-width="3"/></g>`;
    const legSit = (sx) => `<g><path d="M${sx * 27} -58 L${sx * 5} -58 L${sx * 6} -16 L${sx * 25} -16 Z" fill="${pt}"/>
      <path d="M${sx * 32} -76 Q${sx * 34} -62 ${sx * 29} -54 L${sx * 3} -54 Q${sx * 1} -64 ${sx * 3} -76 Z" fill="url(#${id}-p)"/>
      <path d="M${sx * 30} -18 Q${sx * 30} -27 ${sx * 21} -27 L${sx * 7} -27 Q${sx * 2} -27 ${sx * 2} -18 L${sx * 2} -6 Q${sx * 2} -1 ${sx * 7} -1 L${sx * 34} -1 Q${sx * 38} -2 ${sx * 36} -8 Z" fill="${so}"/></g>`;
    const arm = (sx) => `<g class="arm ${sx < 0 ? 'armL' : 'armR'}" style="transform-origin:${sx * 40}px -181px">
      <path d="M${sx * 47} -186 Q${sx * 57} -158 ${sx * 56} -132 L${sx * 39} -130 Q${sx * 38} -156 ${sx * 32} -182 Z" fill="url(#${id}-t)"/>
      <g class="fore" style="transform-origin:${sx * 47.5}px -134px">
        <path d="M${sx * 56} -138 Q${sx * 58} -116 ${sx * 54} -100 L${sx * 41} -100 Q${sx * 38} -116 ${sx * 39} -138 Z" fill="url(#${id}-t)"/>
        <path d="M${sx * 55} -105 L${sx * 41} -105 L${sx * 41} -98 L${sx * 55} -98Z" fill="${o.hoodie ? tpD : sh}"/>
        <circle cx="${sx * 48}" cy="-90" r="8.5" fill="${sk}"/><path d="M${sx * 44} -84 q${sx * 4} 3 ${sx * 8} 0" stroke="${skS}" stroke-width="1.6" fill="none"/>
        <g class="${sx < 0 ? 'propL' : 'propR'}"></g>
      </g></g>`;
    let torso = `<path d="M-43 -187 Q-51 -150 -43 -101 Q0 -93 43 -101 Q51 -150 43 -187 Q22 -201 0 -199 Q-22 -201 -43 -187 Z" fill="url(#${id}-t)"/>`;
    if (o.hoodie) {
      torso += `<path d="M-26 -199 Q0 -184 26 -199 Q22 -186 0 -180 Q-22 -186 -26 -199Z" fill="${tpD}"/><path d="M-8 -184 v24 M8 -184 v24" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M-26 -132 Q0 -126 26 -132 L24 -110 Q0 -104 -24 -110Z" fill="${tpD}" opacity=".55"/>`;
    } else if (o.apron) {
      torso += `<path d="M-14 -197 L0 -168 L14 -197Z" fill="#e8e2d6"/><path d="M-26 -176 Q0 -170 26 -176 L32 -101 Q0 -95 -32 -101Z" fill="${o.apron}"/><path d="M-26 -176 L-18 -199 M26 -176 L18 -199" stroke="${o.apron}" stroke-width="4"/>
        <rect x="-10" y="-150" width="20" height="14" rx="3" fill="#fff" opacity=".15"/>`;
    } else {
      torso += `<path d="M-15 -198 L0 -157 L15 -198 Q0 -193 -15 -198 Z" fill="${sh}"/>`;
      if (o.tie) torso += `<path d="M-4 -192 h8 l3 28 l-7 9 l-7 -9z" fill="${o.tie}"/><path d="M-4 -192 h8 l-1 6 h-6z" fill="#000" opacity=".2"/>`;
      if (o.coat) torso += `<path d="M-15 -198 L-4 -158 L-4 -101 L-14 -101 L-26 -175Z M15 -198 L4 -158 L4 -101 L14 -101 L26 -175Z" fill="${tpD}" opacity=".5"/>`;
      else torso += `<path d="M-16 -198 L-2 -156 L-10 -149 L-25 -180 Z" fill="${tpD}" opacity=".55"/><path d="M16 -198 L2 -156 L10 -149 L25 -180 Z" fill="${tpD}" opacity=".55"/>
        <circle cx="0" cy="-138" r="2.3" fill="${tpD}"/><circle cx="0" cy="-122" r="2.3" fill="${tpD}"/>`;
      if (key === 'hero') torso += `<path d="M18 -168 L28 -168 L27 -150 L19 -150Z" fill="#ffd24a"/><path d="M18 -172 Q23 -186 28 -172" stroke="#ffd24a" stroke-width="1.6" fill="none"/>`;
    }
    torso += `<path d="M-43 -187 Q-51 -150 -43 -101 L-31 -102 Q-39 -150 -33 -185Z" fill="#000" opacity=".1"/><path d="M27 -186 Q38 -160 36 -118" stroke="#fff" stroke-opacity=".2" stroke-width="5" fill="none" stroke-linecap="round"/>`;

    const face = `
      ${hairBack(o, id)}
      <ellipse cx="-37" cy="-244" rx="6.5" ry="9.5" fill="${sk}"/><ellipse cx="37" cy="-244" rx="6.5" ry="9.5" fill="${sk}"/>
      <path d="M-36 -252 Q-37 -214 -12 -206 Q0 -202 12 -206 Q37 -214 36 -252 Q35 -295 0 -296 Q-35 -295 -36 -252 Z" fill="url(#${id}-f)"/>
      ${o.stubble ? `<path d="M-30 -230 Q-28 -210 -10 -206 Q0 -203 10 -206 Q28 -210 30 -230 Q20 -214 0 -214 Q-20 -214 -30 -230Z" fill="#3a2f2a" opacity=".22"/>` : ''}
      ${o.beard ? `<path d="M-14 -214 Q0 -200 14 -214 Q8 -206 0 -205 Q-8 -206 -14 -214Z" fill="${o.hair}"/>` : ''}
      <ellipse cx="-23" cy="-231" rx="7" ry="4" fill="#ff7b86" opacity=".32"/><ellipse cx="23" cy="-231" rx="7" ry="4" fill="#ff7b86" opacity=".32"/>
      <g class="eyes">
        <g class="ev ev-open"><ellipse cx="-14" cy="-244" rx="5.3" ry="7.2" fill="${ink}"/><ellipse cx="14" cy="-244" rx="5.3" ry="7.2" fill="${ink}"/>
          <circle cx="-12.3" cy="-246.8" r="2.1" fill="#fff"/><circle cx="15.7" cy="-246.8" r="2.1" fill="#fff"/><circle cx="-15.5" cy="-241.5" r="1" fill="#fff" opacity=".8"/><circle cx="12.5" cy="-241.5" r="1" fill="#fff" opacity=".8"/>
          ${o.lash ? `<path d="M-21 -249 Q-15 -254 -8 -250 M8 -250 Q15 -254 21 -249" stroke="${ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>` : ''}</g>
        <g class="ev ev-happy"><path d="M-20 -243 Q-14 -251 -8 -243 M8 -243 Q14 -251 20 -243" stroke="${ink}" stroke-width="2.8" fill="none" stroke-linecap="round"/></g>
        <g class="ev ev-shock"><circle cx="-14" cy="-244" r="6.5" fill="#fff" stroke="${ink}" stroke-width="2"/><circle cx="14" cy="-244" r="6.5" fill="#fff" stroke="${ink}" stroke-width="2"/><circle cx="-14" cy="-244" r="2.4" fill="${ink}"/><circle cx="14" cy="-244" r="2.4" fill="${ink}"/></g>
      </g>
      <g class="brows"><path class="browL" d="M-21 -257 Q-15 -261 -8 -258" stroke="${o.hairDark || ink}" stroke-width="2.8" fill="none" stroke-linecap="round"/><path class="browR" d="M8 -258 Q15 -261 21 -257" stroke="${o.hairDark || ink}" stroke-width="2.8" fill="none" stroke-linecap="round"/></g>
      <path d="M0 -237 q2.6 3 -1 5" stroke="${skS}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <g class="mouths">
        <path class="m m-smile" d="M-7 -224 Q0 -217 7 -224" stroke="#8c3443" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <g class="m m-grin"><path d="M-10 -227 Q0 -210 10 -227 Z" fill="#7a2735"/><path d="M-8 -226.5 h16 l-1 3 h-14z" fill="#fff"/><path d="M-5 -217 Q0 -214 5 -217" stroke="#e46f7d" stroke-width="3" stroke-linecap="round"/></g>
        <ellipse class="m m-o" cx="0" cy="-222" rx="4" ry="5.2" fill="#7a2735"/>
        <path class="m m-sad" d="M-7 -219 Q0 -226 7 -219" stroke="#8c3443" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <path class="m m-talk" d="M-7 -225 Q0 -213 7 -225 Z" fill="#7a2735"/>
      </g>
      ${hairFront(o, id)}
      ${o.glasses ? `<g fill="none" stroke="#2f2a3a" stroke-width="2.4"><rect x="-26" y="-253" width="21" height="16" rx="5" fill="#bfe6ff" fill-opacity=".18"/><rect x="5" y="-253" width="21" height="16" rx="5" fill="#bfe6ff" fill-opacity=".18"/><path d="M-5 -247 Q0 -250 5 -247"/></g><path d="M-22 -250 l5 -2 M9 -250 l5 -2" stroke="#fff" stroke-width="1.6" opacity=".8"/>` : ''}
      <g class="sweat"><path d="M33 -270 q5 8 0 12 q-5 -4 0 -12z" fill="#8fdcff" stroke="#3b9fd6" stroke-width="1"/></g>
      <ellipse class="sglow" cx="0" cy="-232" rx="46" ry="40" fill="#7fe6ff" opacity="0"/>`;

    return `<g class="person" data-expr="smile" data-pose="stand">
      <defs>
        ${lg(id + '-t', 0, 0, 1, 1, [[0, tpL], [.5, tp], [1, tpD]])}
        ${rg(id + '-f', .4, .36, .78, [[0, skL], [.62, sk], [1, skS]])}
        ${lg(id + '-h', 0, 0, .4, 1, [[0, o.hairLight || o.hair], [.45, o.hair], [1, o.hairDark || o.hair]])}
        ${lg(id + '-p', 0, 0, 1, 0, [[0, ptL], [1, pt]])}
      </defs>
      <ellipse class="shadow" cx="0" cy="0" rx="60" ry="11" fill="#1a1426" opacity=".25" filter="url(#f-b3)"/>
      <g class="bodywrap">
        <g class="legs-stand">${leg(-1)}${leg(1)}</g>
        <g class="legs-sit">${legSit(-1)}${legSit(1)}</g>
        <g class="sitshift"><g class="upper">
          ${torso}
          <path d="M-9 -211 L9 -211 L10 -192 Q0 -186 -10 -192 Z" fill="${skS}"/>
          <g class="head" style="transform-origin:0px -205px">${face}</g>
          ${arm(-1)}${arm(1)}
        </g></g>
      </g>
    </g>`;
  }

  /* ---------------- AI 分身（全息小精灵） ---------------- */
  const AGENTS = {
    mo: { name: '墨墨', role: '文案分身', c: '#4c8dff', cl: '#b3d0ff', cd: '#2457cf', icon: 'pen' },
    suan: { name: '算算', role: '数据分身', c: '#1fc39a', cl: '#a3f3dc', cd: '#0d8a6b', icon: 'grid' },
    hui: { name: '绘绘', role: '演示分身', c: '#ff8a4c', cl: '#ffd1b3', cd: '#d9561b', icon: 'slides' }
  };
  const ICON_PATHS = {
    pen: '<path d="M-6 6 L-7 8 L-5 7 L5 -3 L3 -5 Z" fill="CC"/><path d="M3 -5 L5 -7 L7 -5 L5 -3Z" fill="CC"/><path d="M-8 9 H2" stroke="CC" stroke-width="1.6"/>',
    grid: '<rect x="-7" y="-7" width="14" height="14" rx="2" fill="none" stroke="CC" stroke-width="1.8"/><path d="M-7 -2 H7 M-7 3 H7 M-2 -7 V7" stroke="CC" stroke-width="1.5"/>',
    slides: '<rect x="-8" y="-7" width="16" height="11" rx="2" fill="none" stroke="CC" stroke-width="1.8"/><path d="M-4 1 V-2 M0 1 V-4 M4 1 V-1" stroke="CC" stroke-width="1.8"/><path d="M0 4 V8 M-3 8 H3" stroke="CC" stroke-width="1.6"/>'
  };
  function agent(key, uid) {
    const a = AGENTS[key];
    const id = uid || ('ag-' + key);
    const sx = (s, d) => d.replace(/X(-?\d+(\.\d+)?)/g, (m, n) => String(-n * s));
    return `<g class="agent" data-state="idle">
      <defs>
        ${rg(id + '-aura', .5, .5, .5, [[0, a.c, .55], [1, a.c, 0]])}
        ${lg(id + '-body', 0, 0, 0, 1, [[0, a.cl], [.55, a.c], [1, a.c, .15]])}
        ${rg(id + '-face', .42, .36, .75, [[0, '#ffffff'], [.6, '#fff1e6'], [1, '#f6cdb5']])}
        ${lg(id + '-hair', 0, 0, .3, 1, [[0, a.cl], [.5, a.c], [1, a.cd]])}
      </defs>
      <g class="pad"><ellipse cx="0" cy="0" rx="44" ry="10" fill="none" stroke="${a.cl}" stroke-width="3" filter="url(#f-b2)"/><ellipse cx="0" cy="0" rx="30" ry="6" fill="${a.c}" opacity=".55" filter="url(#f-b5)"/></g>
      <g class="float">
        <circle cx="0" cy="-92" r="84" fill="url(#${id}-aura)"/>
        <path d="M-30 -24 Q-35 -60 -22 -74 Q0 -82 22 -74 Q35 -60 30 -24 Q15 -14 0 -20 Q-15 -14 -30 -24 Z" fill="url(#${id}-body)"/>
        <path d="M-18 -74 Q0 -62 18 -74" stroke="${a.cd}" stroke-width="3" fill="none" opacity=".6"/>
        <g class="aarm aL" style="transform-origin:-24px -64px"><path d="M-25 -66 Q-40 -58 -42 -42" stroke="${a.c}" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="-42" cy="-40" r="7.5" fill="#fff1e6"/></g>
        <g class="aarm aR" style="transform-origin:24px -64px"><path d="M25 -66 Q40 -58 42 -42" stroke="${a.c}" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="42" cy="-40" r="7.5" fill="#fff1e6"/></g>
        <circle cx="0" cy="-48" r="11.5" fill="#fff" opacity=".95"/><g transform="translate(0 -48)">${ICON_PATHS[a.icon].replace(/CC/g, a.cd)}</g>
        <path d="M-42 -112 Q-46 -160 0 -162 Q46 -160 42 -112 L44 -86 Q36 -80 30 -88 L-30 -88 Q-36 -80 -44 -86 Z" fill="url(#${id}-hair)"/>
        <circle cx="0" cy="-112" r="35" fill="url(#${id}-face)"/>
        <path d="M-37 -116 Q-40 -156 0 -158 Q40 -156 37 -116 Q32 -134 20 -140 Q10 -128 -2 -132 Q-12 -142 -20 -132 Q-30 -132 -37 -116Z" fill="url(#${id}-hair)"/>
        <path d="M-20 -150 Q-2 -158 18 -150" stroke="#fff" stroke-opacity=".55" stroke-width="4" fill="none" stroke-linecap="round"/>
        <g class="aeyes"><ellipse cx="-13" cy="-108" rx="6.8" ry="8.8" fill="#1f1a3a"/><ellipse cx="13" cy="-108" rx="6.8" ry="8.8" fill="#1f1a3a"/>
          <ellipse cx="-13" cy="-105" rx="4.6" ry="5.4" fill="${a.c}"/><ellipse cx="13" cy="-105" rx="4.6" ry="5.4" fill="${a.c}"/>
          <circle cx="-10.5" cy="-111.5" r="2.7" fill="#fff"/><circle cx="15.5" cy="-111.5" r="2.7" fill="#fff"/><circle cx="-15" cy="-103" r="1.3" fill="#fff"/><circle cx="11" cy="-103" r="1.3" fill="#fff"/></g>
        <path d="M-5 -93 Q-2.5 -89.5 0 -93 Q2.5 -89.5 5 -93" stroke="#7a2735" stroke-width="2" fill="none" stroke-linecap="round"/>
        <ellipse cx="-22" cy="-96" rx="6" ry="3.4" fill="#ff7b9a" opacity=".45"/><ellipse cx="22" cy="-96" rx="6" ry="3.4" fill="#ff7b9a" opacity=".45"/>
        <path d="M-38 -114 Q-40 -156 0 -158 Q40 -156 38 -114" stroke="${a.cd}" stroke-width="4" fill="none"/>
        <circle cx="-38" cy="-110" r="8.5" fill="${a.cl}" stroke="${a.cd}" stroke-width="2.5"/><circle cx="38" cy="-110" r="8.5" fill="${a.cl}" stroke="${a.cd}" stroke-width="2.5"/>
        <path d="M30 -106 Q28 -92 14 -90" stroke="${a.cd}" stroke-width="2.5" fill="none"/><circle cx="13" cy="-90" r="2.6" fill="${a.cd}"/>
        <path d="M14 -150 L22 -172" stroke="${a.cd}" stroke-width="3" stroke-linecap="round"/>
        <path class="astar" transform="translate(23 -176)" d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2Z" fill="#fff6c2" filter="url(#f-glow)"/>
        <g class="spark" opacity="0">
          <path transform="translate(-52 -130)" d="M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8Z" fill="${a.cl}" filter="url(#f-glow)"/>
          <path transform="translate(54 -70) scale(.7)" d="M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8Z" fill="#fff" filter="url(#f-glow)"/>
          <g transform="translate(-58 -64) scale(.6)">${docSprite(a.c)}</g>
        </g>
        <rect x="-44" y="-164" width="88" height="150" fill="url(#p-scan)" opacity=".25" style="mix-blend-mode:overlay"/>
      </g>
    </g>`;
  }

  /* ---------------- 天际线 ---------------- */
  function skyline(y, n, hmin, hmax, wmin, wmax, fill, winPat, winOp, x0 = -40, x1 = 1660) {
    let s = '', x = x0;
    while (x < x1) {
      const w = R(wmin, wmax), h = R(hmin, hmax);
      const t = rnd();
      let cap = '';
      if (t < .2) cap = `<path d="M${r1(x + w * .2)} ${r1(y - h)} L${r1(x + w * .5)} ${r1(y - h - w * .35)} L${r1(x + w * .8)} ${r1(y - h)}Z" fill="${fill}"/>`;
      else if (t < .4) cap = `<rect x="${r1(x + w * .45)}" y="${r1(y - h - 34)}" width="3" height="34" fill="${fill}"/><circle cx="${r1(x + w * .45 + 1.5)}" cy="${r1(y - h - 35)}" r="3" fill="#ff6b6b" class="twinkle"/>`;
      else if (t < .55) cap = `<rect x="${r1(x + w * .15)}" y="${r1(y - h - 18)}" width="${r1(w * .7)}" height="20" rx="3" fill="${fill}"/>`;
      s += `${cap}<rect x="${r1(x)}" y="${r1(y - h)}" width="${r1(w)}" height="${r1(h + 400)}" rx="2" fill="${fill}"/>`;
      if (winPat) s += `<rect x="${r1(x + 6)}" y="${r1(y - h + 10)}" width="${r1(w - 12)}" height="${r1(h + 400)}" fill="url(#${winPat})" opacity="${winOp}"/>`;
      x += w + R(2, 16);
    }
    return s;
  }

  /* =====================================================================
     场景
     ===================================================================== */
  const SCENES = {};

  /* ---------- 广场（开场：清晨车站广场 / 结局：黄昏星湖大厦） ---------- */
  function plaza(mode) {
    seed = mode === 'dusk' ? 77 : 41;
    const dusk = mode === 'dusk';
    const sky = dusk ? [[0, '#1d2252'], [.38, '#5b3a7a'], [.62, '#d8607a'], [.8, '#ff9a5c'], [1, '#ffd08a']]
      : [[0, '#6fa8e8'], [.45, '#b9dbff'], [.75, '#ffe1c2'], [1, '#ffd2a1']];
    let stars = '';
    if (dusk) for (let i = 0; i < 40; i++) stars += `<circle class="twinkle" cx="${r1(R(0, 1600))}" cy="${r1(R(0, 300))}" r="${r1(R(.8, 2.2))}" fill="#fff" style="animation-delay:${r1(-R(0, 4))}s"/>`;
    const far = `<defs>${lg('pz-sky', 0, 0, 0, 1, sky)}${lg('pz-far', 0, 0, 0, 1, dusk ? [[0, '#6a4a86'], [1, '#c76d86']] : [[0, '#a9c6e8'], [1, '#d6e4f2']])}${lg('pz-mid', 0, 0, 0, 1, dusk ? [[0, '#38285a'], [1, '#5a3a68']] : [[0, '#7f9dc4'], [1, '#a9bfdc']])}</defs>
      <rect width="1600" height="1000" fill="url(#pz-sky)"/>${stars}
      <circle cx="${dusk ? 1180 : 420}" cy="${dusk ? 560 : 430}" r="${dusk ? 260 : 300}" fill="url(#g-warmdot)" opacity="${dusk ? .75 : .65}"/>
      <circle cx="${dusk ? 1180 : 420}" cy="${dusk ? 560 : 430}" r="54" fill="${dusk ? '#ffd9a0' : '#fff6e0'}" filter="url(#f-glow2)"/>
      ${dusk ? '' : cloud(1100, 180, 1.4, .85) + cloud(300, 120, 1, .7) + cloud(1450, 300, .8, .6)}
      ${cloud(dusk ? 400 : 760, dusk ? 220 : 250, 1.2, dusk ? .25 : .5, dusk ? '#ffb3a0' : '#fff')}
      <g class="birds" fill="none" stroke="${dusk ? '#2a1f3a' : '#3a4a66'}" stroke-width="3" stroke-linecap="round"><path class="bird" d="M900 200 q10 -8 20 0 q10 -8 20 0"/><path class="bird" d="M960 170 q7 -6 14 0 q7 -6 14 0" style="animation-delay:-.4s"/><path class="bird" d="M860 160 q6 -5 12 0 q6 -5 12 0" style="animation-delay:-.8s"/></g>
      <g opacity=".85">${skyline(640, 0, 160, 320, 60, 120, 'url(#pz-far)', dusk ? 'p-win-dusk' : null, .35)}</g>
      <g>${skyline(700, 0, 120, 260, 80, 150, 'url(#pz-mid)', dusk ? 'p-win-dusk' : 'p-win-day', dusk ? .9 : .5)}</g>`;
    const glass = dusk ? [[0, '#3c3a78'], [.5, '#a5577e'], [1, '#ffb27a']] : [[0, '#9ccaf5'], [.6, '#d9ecff'], [1, '#ffe3c4']];
    let mull = '';
    for (let i = 0; i <= 6; i++) mull += `<rect x="${60 + i * 76}" y="120" width="6" height="610" fill="#3c4256" opacity=".55"/>`;
    for (let j = 0; j <= 8; j++) mull += `<rect x="60" y="${120 + j * 70}" width="460" height="4" fill="#3c4256" opacity=".45"/>`;
    const lampOn = dusk;
    const lamp = (x) => `<g transform="translate(${x} 0)"><rect x="-5" y="560" width="10" height="290" rx="4" fill="#2f3443"/><path d="M-30 556 Q0 530 30 556 Z" fill="#3a4052"/><ellipse cx="0" cy="560" rx="16" ry="7" fill="${lampOn ? '#ffe6a8' : '#d8dde6'}"/>
      ${lampOn ? `<circle cx="0" cy="566" r="80" fill="url(#g-warmdot)" opacity=".75" class="lampglow"/><path d="M-16 566 L-110 850 L110 850 L16 566Z" fill="url(#g-lampcone)" opacity=".5"/>` : ''}</g>`;
    let cars = '';
    if (dusk) for (let i = 0; i < 4; i++) cars += `<rect class="carlight ${i % 2 ? 'rev' : ''}" x="0" y="${712 + i * 9}" width="${R(60, 140)}" height="4" rx="2" fill="${i % 2 ? '#ff5a5a' : '#fff1c2'}" filter="url(#f-glow)" style="animation-delay:${r1(-R(0, 6))}s"/>`;
    const back = `<defs>${lg('pz-glass', 0, 0, 0, 1, glass)}${lg('pz-ground', 0, 0, 0, 1, dusk ? [[0, '#5d4a6a'], [1, '#2c2236']] : [[0, '#d9d2c8'], [1, '#b3a596']])}${lg('pz-road', 0, 0, 0, 1, dusk ? [[0, '#2c2638'], [1, '#3b3248']] : [[0, '#8f8f99'], [1, '#a5a3a8']])}</defs>
      <rect x="0" y="700" width="1600" height="40" fill="url(#pz-road)"/>${cars}
      <rect x="0" y="738" width="1600" height="262" fill="url(#pz-ground)"/>
      <g opacity=".22" stroke="${dusk ? '#fff' : '#6d5f52'}" stroke-width="2">${Array.from({ length: 14 }, (_, i) => `<path d="M${800 + (i - 7) * 70} 740 L${800 + (i - 7) * 260} 1000"/>`).join('')}<path d="M0 790 H1600 M0 860 H1600 M0 950 H1600"/></g>
      <g filter="url(#f-shadow)"><rect x="40" y="90" width="500" height="660" rx="6" fill="#2b3042"/><rect x="58" y="118" width="466" height="616" fill="url(#pz-glass)"/>${mull}
      <path d="M90 120 L230 120 L120 730 L60 730 Z" fill="#fff" opacity=".12"/><path d="M300 120 L340 120 L240 730 L220 730Z" fill="#fff" opacity=".1"/>
      <rect x="30" y="60" width="520" height="44" rx="8" fill="#3a4156"/><text x="290" y="91" text-anchor="middle" font-size="24" font-weight="800" fill="${dusk ? '#ffe2a8' : '#eaf2ff'}" letter-spacing="6">${dusk ? '星湖大厦' : '城际高铁站'}</text>
      <rect x="170" y="590" width="240" height="160" rx="4" fill="${dusk ? '#ffd58a' : '#cfe6ff'}" opacity="${dusk ? .95 : .7}"/><rect x="286" y="590" width="6" height="160" fill="#3c4256"/>
      ${dusk ? '<rect x="170" y="590" width="240" height="160" fill="url(#g-warmdot)" opacity=".6"/>' : ''}<path d="M140 578 h300 l-20 14 h-260z" fill="#3a4156"/></g>
      ${dusk ? '<ellipse cx="290" cy="760" rx="200" ry="26" fill="#ffcf7a" opacity=".35" filter="url(#f-b14)"/>' : ''}
      ${tree(680, 760, 1, dusk ? '#4f7a5a' : '#8fd27a', dusk ? '#2f5a44' : '#5fb35f', dusk ? '#1f3d32' : '#3f8a4a', dusk)}
      ${tree(1500, 770, 1.15, dusk ? '#4f7a5a' : '#8fd27a', dusk ? '#2f5a44' : '#5fb35f', dusk ? '#1f3d32' : '#3f8a4a', dusk)}
      ${lamp(1000)}${lamp(1320)}
      <g transform="translate(1160 840)"><rect x="-80" y="-30" width="160" height="10" rx="4" fill="#7a5a42"/><rect x="-80" y="-56" width="160" height="10" rx="4" fill="#8a684d"/><rect x="-70" y="-20" width="8" height="24" fill="#2f3443"/><rect x="62" y="-20" width="8" height="24" fill="#2f3443"/></g>`;
    const front = `${dusk ? '<rect x="0" y="738" width="1600" height="262" fill="url(#g-warmdot)" opacity=".08"/>' : ''}`;
    const fg = `${bokeh(dusk ? 14 : 8, 0, 0, 1600, 1000, dusk ? ['#ffcf7a', '#ff8fa8', '#9fd8ff'] : ['#fff2c4', '#ffffff'], dusk ? .45 : .35)}
      ${motes(26, 0, 300, 1600, 1000, { grad: dusk ? 'g-warmdot' : 'g-dot', op: .7 })}
      <g filter="url(#f-b8)" opacity=".9"><path d="M1600 1000 L1600 760 Q1520 800 1500 880 Q1460 820 1380 860 Q1440 920 1420 1000 Z" fill="${dusk ? '#1d3328' : '#3f8a4a'}"/></g>`;
    return { far, back, front, fg, bg: dusk ? '#2a2140' : '#cfe3f7' };
  }
  SCENES.title = () => plaza('dawn');
  SCENES.ending = () => plaza('dusk');

  /* ---------- 第 1 幕：清晨高铁 ---------- */
  SCENES.train = () => {
    seed = 23;
    let trees = '', poles = '';
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 14; i++) {
        const x = k * 1800 + i * 130 + R(-30, 30), s = R(.5, .85);
        trees += tree(x, 640 + R(-10, 10), s, '#8fd27a', '#5fae5f', '#3f8a4a');
      }
      for (let i = 0; i < 6; i++) {
        const x = k * 1800 + i * 300 + 60;
        poles += `<rect x="${x}" y="300" width="8" height="420" fill="#4a4f5c"/><rect x="${x - 26}" y="310" width="60" height="6" fill="#4a4f5c"/><path d="M${x + 4} 316 Q${x + 154} 350 ${x + 304} 316" stroke="#3a3f4c" stroke-width="2" fill="none"/>`;
      }
    }
    let streaks = '';
    for (let i = 0; i < 6; i++) streaks += `<rect class="streak" x="-200" y="${r1(R(180, 520))}" width="${r1(R(120, 260))}" height="${r1(R(4, 10))}" rx="5" fill="#ffd68a" filter="url(#f-glow)" style="animation-delay:${r1(-R(0, 1.6))}s;animation-duration:${r1(R(.9, 1.6))}s"/>`;
    const far = `<defs>${lg('tr-sky', 0, 0, 0, 1, [[0, '#78b4f0'], [.55, '#cfe7ff'], [.85, '#ffe6c4'], [1, '#ffd9a8']])}${lg('tr-mtn', 0, 0, 0, 1, [[0, '#9db7d8'], [1, '#c9d9ea']])}${lg('tr-hill', 0, 0, 0, 1, [[0, '#8cc48a'], [1, '#5f9a6a']])}${lg('tr-field', 0, 0, 0, 1, [[0, '#c9df8a'], [1, '#9cc06a']])}${lg('tr-tun', 0, 0, 0, 1, [[0, '#0d1022'], [1, '#1c2140']])}</defs>
      <rect width="1600" height="1000" fill="url(#tr-sky)"/>
      <circle cx="1240" cy="330" r="230" fill="url(#g-warmdot)" opacity=".7"/><circle cx="1240" cy="330" r="46" fill="#fff6e0" filter="url(#f-glow2)"/>
      ${cloud(300, 170, 1.2, .8)}${cloud(900, 120, 1, .7)}${cloud(1400, 210, .8, .6)}
      <path d="M-50 520 L120 400 L260 470 L420 360 L600 470 L760 390 L940 480 L1120 380 L1300 460 L1480 400 L1660 480 L1660 700 L-50 700Z" fill="url(#tr-mtn)" opacity=".9"/>
      <g class="scroll-slow"><path d="M0 560 Q200 500 400 545 T800 540 T1200 545 T1600 540 T2000 545 T2400 540 T2800 545 T3200 540 L3200 760 L0 760Z" fill="url(#tr-hill)"/></g>
      <rect x="0" y="610" width="1600" height="400" fill="url(#tr-field)"/>
      <g class="scroll-mid"><g opacity=".5" stroke="#7aa055" stroke-width="3">${Array.from({ length: 24 }, (_, i) => `<path d="M${i * 150} 640 L${i * 150 - 80} 760"/>`).join('')}</g>${trees}</g>
      <g class="scroll-fast">${poles}</g>
      <g class="tunnel"><rect width="1600" height="1000" fill="url(#tr-tun)"/>${streaks}</g>`;
    // 车厢墙：三扇窗（evenodd 镂空）
    const win = [[110, 150, 400, 300], [620, 150, 400, 300], [1130, 150, 400, 300]];
    const holes = win.map(w => `M${w[0] + 40} ${w[1]} H${w[0] + w[2] - 40} Q${w[0] + w[2]} ${w[1]} ${w[0] + w[2]} ${w[1] + 40} V${w[1] + w[3] - 40} Q${w[0] + w[2]} ${w[1] + w[3]} ${w[0] + w[2] - 40} ${w[1] + w[3]} H${w[0] + 40} Q${w[0]} ${w[1] + w[3]} ${w[0]} ${w[1] + w[3] - 40} V${w[1] + 40} Q${w[0]} ${w[1]} ${w[0] + 40} ${w[1]}Z`).join(' ');
    const frames = win.map(w => `<rect x="${w[0] - 6}" y="${w[1] - 6}" width="${w[2] + 12}" height="${w[3] + 12}" rx="46" fill="none" stroke="#cbbfae" stroke-width="12"/><rect x="${w[0]}" y="${w[1]}" width="${w[2]}" height="${w[3]}" rx="40" fill="none" stroke="#8d8273" stroke-width="2"/>
      <path d="M${w[0] + 60} ${w[1] + 4} L${w[0] + 150} ${w[1] + 4} L${w[0] + 60} ${w[1] + w[3] - 4} L${w[0] + 10} ${w[1] + w[3] - 4}Z" fill="#fff" opacity=".1" class="glare"/>
      <path d="M${w[0] - 28} ${w[1] - 10} Q${w[0] - 6} ${w[1] + 150} ${w[0] - 26} ${w[1] + w[3] + 10} L${w[0] - 50} ${w[1] + w[3] + 10} Q${w[0] - 36} ${w[1] + 150} ${w[0] - 52} ${w[1] - 10}Z" fill="#c9a77a"/><path d="M${w[0] - 40} ${w[1]} Q${w[0] - 28} ${w[1] + 150} ${w[0] - 40} ${w[1] + w[3]}" stroke="#a9845a" stroke-width="3" fill="none"/>`).join('');
    const seat = (x, coat) => `<g transform="translate(${x} 0)" filter="url(#f-soft)">
      <path d="M-92 500 Q-96 446 -58 442 L58 442 Q96 446 92 500 L96 720 L-96 720 Z" fill="url(#tr-seat)"/>
      <path d="M-66 446 L66 446 Q82 448 82 474 L82 506 L-82 506 L-82 474 Q-82 448 -66 446Z" fill="#f4f1ea"/><path d="M-82 506 L82 506 L82 512 L-82 512Z" fill="#d8d2c6"/>
      <path d="M-58 572 Q0 582 58 572 M-58 640 Q0 650 58 640" stroke="#1f3f72" stroke-width="3" fill="none" opacity=".5"/><path d="M70 460 Q84 560 80 700" stroke="#fff" stroke-opacity=".14" stroke-width="6" fill="none"/>
      <rect x="-88" y="756" width="176" height="34" rx="6" fill="#3a3f4c"/>
      <path d="M-118 712 Q-122 688 -98 684 L98 684 Q122 688 118 712 L116 762 L-116 762Z" fill="url(#tr-seat)"/><path d="M-116 712 h232" stroke="#fff" stroke-opacity=".2" stroke-width="3"/>
      <rect x="-134" y="640" width="22" height="112" rx="10" fill="#4a5161"/><rect x="112" y="640" width="22" height="112" rx="10" fill="#4a5161"/>
      ${coat ? `<path d="M-60 530 Q-40 512 20 522 Q60 530 64 580 L58 700 L-50 708 Q-70 630 -60 530Z" fill="#9a5b6a"/><path d="M-20 522 L0 640" stroke="#6e3a48" stroke-width="3"/><path d="M-40 600 h40" stroke="#6e3a48" stroke-width="3"/>` : ''}</g>`;
    const back = `<defs>${lg('tr-wall', 0, 0, 0, 1, [[0, '#f6f1e9'], [1, '#e2d8c9']])}${lg('tr-seat', 0, 0, 1, 1, [[0, '#4f86cc'], [.6, '#2f5d9f'], [1, '#22477e']])}${lg('tr-floor', 0, 0, 0, 1, [[0, '#b6ab9c'], [1, '#867b6e']])}${lg('tr-ceil', 0, 0, 0, 1, [[0, '#ece7df'], [1, '#d9d2c7']])}</defs>
      <path d="M0 0 H1600 V1000 H0Z ${holes}" fill="url(#tr-wall)" fill-rule="evenodd"/>
      <g class="tunnel-dim-light"><polygon class="beam" points="620,150 1020,150 760,1000 180,1000" fill="url(#g-beam)" opacity=".55"/><polygon class="beam" points="1130,150 1530,150 1300,1000 700,1000" fill="url(#g-beam)" opacity=".45" style="animation-delay:-2s"/><polygon class="beam" points="110,150 510,150 260,1000 -300,1000" fill="url(#g-beam)" opacity=".4" style="animation-delay:-4s"/></g>
      ${frames}
      <rect x="0" y="0" width="1600" height="64" fill="url(#tr-ceil)"/><rect x="200" y="20" width="1200" height="16" rx="8" fill="#fffdf4" filter="url(#f-glow)" opacity=".9"/>
      <g class="tunnel-warm">
        <defs>${lg('tr-warm-cone', 0, 0, 0, 1, [[0, '#ffe8b0', .48], [.45, '#ffd78a', .22], [1, '#ffc970', 0]])}${rg('tr-warm-halo', .5, .15, .65, [[0, '#fff0c2', .42], [.55, '#ffd384', .16], [1, '#ffb85c', 0]])}</defs>
        <rect x="0" y="0" width="1600" height="1000" fill="url(#tr-warm-halo)"/>
        <rect x="180" y="16" width="1240" height="24" rx="12" fill="#fff2c2" filter="url(#f-glow2)" opacity=".95"/>
        <polygon points="220,40 420,40 520,760 120,760" fill="url(#tr-warm-cone)"/>
        <polygon points="680,40 960,40 1120,820 520,820" fill="url(#tr-warm-cone)"/>
        <polygon points="1200,40 1440,40 1560,760 1080,760" fill="url(#tr-warm-cone)"/>
        <circle cx="310" cy="48" r="24" fill="#ffe6a0" filter="url(#f-glow)"/><circle cx="820" cy="48" r="28" fill="#ffe6a0" filter="url(#f-glow)"/><circle cx="1330" cy="48" r="24" fill="#ffe6a0" filter="url(#f-glow)"/>
      </g>
      <g><rect x="40" y="76" width="1520" height="10" rx="5" fill="#a9b0bc"/><rect x="40" y="104" width="1520" height="8" rx="4" fill="#8c94a2"/><path d="M60 86 V112 M400 86 V112 M800 86 V112 M1200 86 V112 M1540 86 V112" stroke="#8c94a2" stroke-width="4"/>
        <rect x="1210" y="40" width="160" height="62" rx="10" fill="#e46a5a"/><rect x="1225" y="32" width="40" height="12" rx="5" fill="#b8473a"/><rect x="1300" y="52" width="60" height="6" rx="3" fill="#fff" opacity=".4"/>
        <rect x="330" y="56" width="110" height="46" rx="8" fill="#5c6b84"/></g>
      <rect x="0" y="470" width="1600" height="90" fill="#d9cfbf"/><rect x="0" y="470" width="1600" height="4" fill="#fff" opacity=".6"/>
      <rect x="0" y="690" width="1600" height="310" fill="url(#tr-floor)"/><rect x="0" y="760" width="1600" height="90" fill="#6d5f74" opacity=".45"/><path d="M0 760 H1600 M0 850 H1600" stroke="#e9d3a6" stroke-width="3" opacity=".5"/>
      ${seat(310, true)}${seat(820)}${seat(1330)}
      <g class="lcd"><rect x="700" y="76" width="200" height="40" rx="8" fill="#1a1f2e"/><text x="800" y="102" text-anchor="middle" font-size="17" font-weight="700" fill="#ffb84a" class="lcd-text">本次列车 07:40 发车</text></g>`;
    const tray = (x) => `<g transform="translate(${x} 0)" filter="url(#f-soft)"><path d="M-120 722 L120 722 L134 742 L-134 742Z" fill="#d4d7de"/><path d="M-134 742 L134 742 L134 750 L-134 750Z" fill="#8e939e"/><rect x="-6" y="750" width="12" height="60" fill="#6f7480"/></g>`;
    const front = `${tray(820)}${novaLid(752, 650, 136, 72, { offline: true })}${mug(930, 728, .9, '#f2efe8', true)}
      ${tray(1330)}${brickLid(1262, 660, 136, 62)}
      <rect x="0" y="0" width="1600" height="1000" fill="#181c3a" class="tunnel-dim" opacity="0" pointer-events="none"/>
      <g class="tunnel-warm" pointer-events="none"><ellipse cx="820" cy="630" rx="340" ry="240" fill="url(#g-warmdot)" opacity=".18"/></g>`;
    const fg = `${motes(30, 200, 150, 1500, 900)}
      <g filter="url(#f-b14)" opacity=".95"><path d="M-40 1000 L-40 700 Q60 680 120 720 L160 1000Z" fill="#284a80"/><path d="M1640 1000 L1640 640 Q1540 640 1500 700 L1480 1000Z" fill="#284a80"/></g>`;
    return { far, back, front, fg, bg: '#e9e2d6' };
  };

  /* ---------- 第 2 幕：转角咖啡馆 ---------- */
  SCENES.cafe = () => {
    seed = 57;
    let rain = '';
    for (let i = 0; i < 70; i++) rain += `<path class="rain" d="M${r1(R(500, 1520))} ${r1(R(80, 560))} l-6 22" stroke="#e6f0ff" stroke-width="2" stroke-linecap="round" style="animation-delay:${r1(-R(0, 1))}s"/>`;
    const far = `<defs>${lg('cf-sky', 0, 0, 0, 1, [[0, '#9fb3c8'], [1, '#dfe7ee']])}${lg('cf-bld', 0, 0, 0, 1, [[0, '#c9b8a6'], [1, '#a8957f']])}${lg('cf-bld2', 0, 0, 0, 1, [[0, '#9aaab8'], [1, '#7d8d9c']])}</defs>
      <rect width="1600" height="1000" fill="url(#cf-sky)"/>
      <g filter="url(#f-b3)">
        <rect x="480" y="120" width="300" height="600" fill="url(#cf-bld)"/><rect x="500" y="150" width="260" height="400" fill="url(#p-win-day)" opacity=".7"/>
        <rect x="800" y="60" width="260" height="660" fill="url(#cf-bld2)"/><rect x="815" y="90" width="230" height="460" fill="url(#p-win-day)" opacity=".8"/>
        <rect x="1080" y="180" width="380" height="540" fill="url(#cf-bld)"/><rect x="1100" y="210" width="340" height="300" fill="url(#p-win-day)" opacity=".6"/>
        <path d="M1080 520 h380 v30 h-380z" fill="#7a4a3a"/><path d="M1090 550 q20 20 40 0 q20 20 40 0 q20 20 40 0 q20 20 40 0 q20 20 40 0 q20 20 40 0 q20 20 40 0 q20 20 40 0 q20 20 40 0" fill="#e66b5b"/>
        ${tree(700, 640, .9, '#9ed28a', '#6fb36f', '#4a8a55')}${tree(1350, 650, 1, '#9ed28a', '#6fb36f', '#4a8a55')}
        <rect x="400" y="600" width="1200" height="400" fill="#8f949c"/><rect x="400" y="600" width="1200" height="8" fill="#c7ccd3"/>
      </g>
      ${bokeh(10, 500, 450, 1520, 620, ['#ffd27a', '#ff8f8f', '#fff'], .5)}
      <g class="rainfall" opacity=".55">${rain}</g>`;
    const shelfItems = () => {
      let s = '';
      for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
        const x = 50 + i * 60, y = 200 + r * 110;
        if ((i + r) % 3 === 0) s += `<path d="M${x} ${y} h34 v-46 q0 -8 -8 -8 h-18 q-8 0 -8 8z" fill="#c9a77a" opacity=".9"/><rect x="${x + 4}" y="${y - 34}" width="26" height="16" rx="3" fill="#f4ead9"/>`;
        else if ((i + r) % 3 === 1) s += `<path d="M${x + 2} ${y} h30 l-4 -34 h-22z" fill="#e8e1d6"/><ellipse cx="${x + 17}" cy="${y - 34}" rx="11" ry="3" fill="#cfc6b8"/>`;
        else s += `<rect x="${x}" y="${y - 50}" width="30" height="50" rx="6" fill="#7a9a7a" opacity=".85"/><rect x="${x + 6}" y="${y - 58}" width="18" height="10" rx="3" fill="#5a6a5a"/>`;
      }
      return s;
    };
    const lamp = (x, len) => `<g transform="translate(${x} 0)"><path d="M0 0 V${len}" stroke="#2a2a2a" stroke-width="3"/>
      <path class="lampcone" d="M-26 ${len + 30} L-200 900 L200 900 L26 ${len + 30} Z" fill="url(#g-lampcone)" opacity=".55"/>
      <circle cx="0" cy="${len + 30}" r="90" fill="url(#g-warmdot)" opacity=".7" class="lampglow"/>
      <path d="M-44 ${len + 32} Q-40 ${len} 0 ${len} Q40 ${len} 44 ${len + 32} Z" fill="#2f5d4f"/><path d="M-30 ${len + 10} Q0 ${len + 2} 30 ${len + 10}" stroke="#fff" stroke-opacity=".25" stroke-width="3" fill="none"/>
      <ellipse cx="0" cy="${len + 33}" rx="16" ry="7" fill="#fff4cf" filter="url(#f-glow)"/></g>`;
    const chair = (x) => `<g transform="translate(${x} 0)" filter="url(#f-soft)"><path d="M-50 830 L-62 950 M50 830 L62 950" stroke="#5a3a26" stroke-width="10" stroke-linecap="round"/>
      <path d="M-62 640 Q-66 584 0 580 Q66 584 62 640 L58 810 L-58 810Z" fill="url(#cf-chair)"/><path d="M-46 612 Q0 602 46 612" stroke="#3a2416" stroke-width="5" fill="none" opacity=".5"/>
      <path d="M-72 810 L72 810 L66 834 L-66 834Z" fill="#6a4228"/></g>`;
    const back = `<defs>${lg('cf-wall', 0, 0, 0, 1, [[0, '#f2e1cb'], [1, '#e2c7a6']])}${lg('cf-floor', 0, 0, 0, 1, [[0, '#a8754c'], [1, '#6e4528']])}${lg('cf-wain', 0, 0, 0, 1, [[0, '#7a4f33'], [1, '#5c3a24']])}${lg('cf-chair', 0, 0, 1, 1, [[0, '#9a6a45'], [1, '#5f3c24']])}${lg('cf-counter', 0, 0, 0, 1, [[0, '#4a6a5e'], [1, '#2a4038']])}${lg('cf-chrome', 0, 0, 1, 0, [[0, '#9aa2ad'], [.4, '#f4f6f9'], [1, '#7c8490']])}</defs>
      <path d="M0 0 H1600 V1000 H0Z M560 110 H1520 V560 H560Z" fill="url(#cf-wall)" fill-rule="evenodd"/>
      <rect x="548" y="98" width="984" height="474" rx="6" fill="none" stroke="#263330" stroke-width="22"/><rect x="872" y="110" width="12" height="450" fill="#263330"/><rect x="1196" y="110" width="12" height="450" fill="#263330"/>
      <path d="M600 112 L720 112 L640 558 L572 558Z" fill="#fff" opacity=".12"/><path d="M1000 112 L1040 112 L960 558 L940 558Z" fill="#fff" opacity=".1"/>
      <text x="1040" y="200" text-anchor="middle" font-size="40" font-weight="800" fill="#fff" opacity=".55" letter-spacing="10">拾光咖啡</text>
      <rect x="540" y="560" width="1000" height="18" rx="4" fill="#4a3324"/>
      ${succulent(640, 560, 1.4)}${succulent(1440, 560, 1.2)}
      <g><rect x="30" y="80" width="420" height="16" fill="#6a4630"/><rect x="30" y="196" width="420" height="10" rx="3" fill="#6a4630"/><rect x="30" y="306" width="420" height="10" rx="3" fill="#6a4630"/>${shelfItems()}</g>
      <g transform="translate(70 330)"><rect width="190" height="130" rx="10" fill="#2b2f2c" stroke="#8a6a4a" stroke-width="8"/><text x="95" y="38" text-anchor="middle" font-size="20" font-weight="800" fill="#f4efe2">今日推荐</text>
        <text x="20" y="70" font-size="15" fill="#f4efe2" opacity=".85">燕麦拿铁 …… 28</text><text x="20" y="96" font-size="15" fill="#f4efe2" opacity=".85">现烤可颂 …… 16</text><path d="M150 112 q10 -14 22 0" stroke="#ffd27a" stroke-width="3" fill="none"/></g>
      <rect x="0" y="600" width="1600" height="400" fill="url(#cf-wain)"/>${Array.from({ length: 16 }, (_, i) => `<rect x="${i * 100 + 12}" y="620" width="76" height="140" rx="6" fill="#000" opacity=".1"/>`).join('')}
      <rect x="0" y="780" width="1600" height="220" fill="url(#cf-floor)"/><rect x="0" y="780" width="1600" height="220" fill="url(#p-herring)"/>
      <rect x="0" y="776" width="1600" height="8" fill="#3a2416" opacity=".6"/>
      <g id="barista-slot"></g>
      <g transform="translate(0 0)"><path d="M0 560 H470 V860 H0Z" fill="url(#cf-counter)"/><rect x="0" y="548" width="480" height="20" rx="4" fill="#d9cfc2"/><rect x="0" y="566" width="480" height="6" fill="#000" opacity=".2"/>
        <path d="M20 600 h420 M20 700 h420" stroke="#fff" stroke-opacity=".08" stroke-width="4"/>
        <g transform="translate(250 548)"><rect x="-70" y="-120" width="140" height="120" rx="12" fill="url(#cf-chrome)"/><rect x="-60" y="-110" width="120" height="30" rx="6" fill="#2a2a2a"/><circle cx="-30" cy="-95" r="5" fill="#ff6b5b" filter="url(#f-glow)"/><circle cx="-10" cy="-95" r="5" fill="#7fe07f" filter="url(#f-glow)"/>
          <rect x="-40" y="-70" width="16" height="30" rx="4" fill="#3a3a3a"/><rect x="20" y="-70" width="16" height="30" rx="4" fill="#3a3a3a"/><path d="M-36 -20 h14 v20 h-14z" fill="#f4efe6"/>${steam(30, -124, 1.1)}</g>
        ${mug(90, 548, .9, '#e9e3d8', false)}${mug(130, 548, .9, '#c9a77a', false)}</g>
      ${lamp(760, 240)}${lamp(1080, 200)}${lamp(1400, 260)}
      ${chair(760)}${chair(1060)}`;
    const front = `<defs>${rg('cf-marble', .4, .3, .8, [[0, '#ffffff'], [.7, '#f1eeea'], [1, '#d9d3cc']])}</defs>
      <g filter="url(#f-shadow)"><path d="M880 916 L846 956 L1014 956 L980 916Z" fill="#3a2a22"/><rect x="904" y="780" width="52" height="140" fill="#4a3a30"/>
      <ellipse cx="930" cy="772" rx="210" ry="38" fill="#cfc8c0"/><ellipse cx="930" cy="764" rx="210" ry="38" fill="url(#cf-marble)"/><path d="M770 764 Q850 752 900 772 Q960 790 1050 762" stroke="#c9c2bb" stroke-width="2" fill="none" opacity=".7"/></g>
      ${mug(810, 770, .85, '#f6f2ea', true)}<g transform="translate(1050 768)"><ellipse rx="40" ry="10" fill="#fff"/><path d="M-26 -4 Q-20 -22 0 -24 Q20 -22 26 -4 Q0 2 -26 -4Z" fill="#d99a4a"/><path d="M-16 -12 q6 -6 12 0 M2 -16 q6 -6 12 0" stroke="#b9772f" stroke-width="2" fill="none"/></g>
      <g id="cafe-laptop" class="fadeable" opacity="0">${novaLid(876, 700, 108, 62, { aura: .5 })}</g>`;
    const fg = `${motes(26, 500, 200, 1500, 900, { grad: 'g-warmdot' })}
      <g filter="url(#f-b14)" opacity=".95">${monstera(1560, 1080, 1.6, true)}</g>
      <g filter="url(#f-b8)" opacity=".9"><path d="M-30 1000 Q40 900 140 930 Q120 980 160 1000Z" fill="#3a2416"/></g>`;
    return { far, back, front, fg, bg: '#e2c7a6' };
  };

  /* ---------- 第 3 幕：午后开放工位 ---------- */
  SCENES.office = () => {
    seed = 91;
    const far = `<defs>${lg('of-sky', 0, 0, 0, 1, [[0, '#5ea2ea'], [.5, '#a9d2ff'], [.85, '#ffe6c8'], [1, '#ffd6a8']])}${lg('of-b1', 0, 0, 0, 1, [[0, '#b9cde6'], [1, '#d8e3f0']])}${lg('of-b2', 0, 0, 0, 1, [[0, '#7c9bc8'], [1, '#a2b9d9']])}${lg('of-b3', 0, 0, 0, 1, [[0, '#5a78a8'], [1, '#7f97bf']])}</defs>
      <rect width="1600" height="1000" fill="url(#of-sky)"/>
      <circle cx="1380" cy="160" r="260" fill="url(#g-warmdot)" opacity=".6"/><circle cx="1380" cy="160" r="50" fill="#fffbe8" filter="url(#f-glow2)"/>
      ${cloud(280, 170, 1.3, .9)}${cloud(820, 130, 1.1, .8)}${cloud(1150, 260, .9, .7)}
      <g opacity=".85">${skyline(600, 0, 180, 360, 50, 110, 'url(#of-b1)', null, 0)}</g>
      ${skyline(640, 0, 120, 300, 70, 140, 'url(#of-b2)', 'p-win-day', .55)}
      ${skyline(700, 0, 60, 180, 90, 160, 'url(#of-b3)', 'p-win-day', .45)}`;
    let mull = '';
    for (let i = 0; i <= 8; i++) mull += `<rect x="${36 + i * 191}" y="76" width="12" height="490" fill="#3d4858"/>`;
    const bgDesk = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-130" y="-8" width="260" height="14" rx="4" fill="#e9e4dc"/><rect x="-120" y="6" width="240" height="70" fill="#d6d0c6"/>
      <rect x="-60" y="-100" width="120" height="78" rx="6" fill="#2b3142"/><rect x="-54" y="-94" width="108" height="66" rx="3" fill="url(#of-screen)"/><rect x="-8" y="-22" width="16" height="16" fill="#8a909c"/></g>`;
    const back = `<defs>${lg('of-wall', 0, 0, 0, 1, [[0, '#eef2f7'], [1, '#d6dde8']])}${lg('of-floor', 0, 0, 0, 1, [[0, '#cdbda8'], [1, '#9c8770']])}${lg('of-screen', 0, 0, 1, 1, [[0, '#7fc8ff'], [1, '#3a6fd8']])}${lg('of-desk', 0, 0, 0, 1, [[0, '#f6f1ea'], [1, '#e2dacd']])}${lg('of-deskf', 0, 0, 0, 1, [[0, '#d9cfc0'], [1, '#b9ad9c']])}${lg('of-chair', 0, 0, 1, 1, [[0, '#4a5163'], [1, '#262b38']])}</defs>
      <path d="M0 0 H1600 V1000 H0Z M40 80 H1560 V566 H40Z" fill="url(#of-wall)" fill-rule="evenodd"/>
      ${mull}<rect x="36" y="140" width="1528" height="8" fill="#3d4858"/><rect x="30" y="562" width="1540" height="14" fill="#3d4858"/>
      <path d="M140 82 L300 82 L180 562 L60 562Z" fill="#fff" opacity=".1"/><path d="M820 82 L880 82 L760 562 L730 562Z" fill="#fff" opacity=".08"/>
      <rect x="0" y="0" width="1600" height="62" fill="#e5e9ef"/>${[200, 600, 1000, 1400].map(x => `<rect x="${x - 110}" y="22" width="220" height="14" rx="7" fill="#fffef6" filter="url(#f-glow)"/>`).join('')}
      <rect x="0" y="576" width="1600" height="424" fill="url(#of-floor)"/>
      <g opacity=".35">${[[1360, 82, 1560, 82, 1300, 1000, 760, 1000], [1100, 82, 1260, 82, 900, 1000, 480, 1000]].map(p => `<polygon points="${p[0]},${p[1]} ${p[2]},${p[3]} ${p[4]},${p[5]} ${p[6]},${p[7]}" fill="#fff6dd" filter="url(#f-b14)"/>`).join('')}</g>
      <polygon class="beam" points="1150,80 1420,80 1000,1000 520,1000" fill="url(#g-beam)" opacity=".6"/><polygon class="beam" points="1440,80 1600,80 1500,1000 1050,1000" fill="url(#g-beam)" opacity=".5" style="animation-delay:-3s"/>
      <rect x="40" y="578" width="1520" height="44" fill="#c9c1b4"/><rect x="40" y="578" width="1520" height="6" fill="#fff" opacity=".5"/>
      <g id="bgworkers"></g>
      ${bgDesk(400, 640, .7)}${bgDesk(1200, 640, .7)}
      <g transform="translate(70 340)" filter="url(#f-soft)"><rect width="250" height="190" rx="10" fill="#fbfbfd" stroke="#c4cad4" stroke-width="6"/><text x="125" y="34" text-anchor="middle" font-size="20" font-weight="800" fill="#3a4256">本周冲刺</text>
        ${[[20, 50, '#ffe27a', -4], [92, 54, '#9ff0c9', 3], [164, 48, '#ffb3c1', -2], [24, 116, '#a9d6ff', 2], [96, 120, '#ffe27a', -3], [168, 114, '#d9c2ff', 4]].map(n => `<g transform="rotate(${n[3]} ${n[0] + 28} ${n[1] + 28})"><rect x="${n[0]}" y="${n[1]}" width="58" height="56" rx="3" fill="${n[2]}"/><path d="M${n[0] + 10} ${n[1] + 20} h36 M${n[0] + 10} ${n[1] + 32} h26" stroke="#000" stroke-opacity=".25" stroke-width="3"/></g>`).join('')}
        <rect x="120" y="190" width="10" height="250" fill="#9aa3b3"/></g>
      ${monstera(140, 820, 1.25)}
      <g transform="translate(820 0)"><path d="M-74 520 Q-80 470 0 466 Q80 470 74 520 L70 700 L-70 700Z" fill="url(#of-chair)"/><path d="M-50 490 Q0 480 50 490" stroke="#fff" stroke-opacity=".12" stroke-width="5" fill="none"/></g>
      <g transform="translate(1340 0)"><path d="M-70 530 Q-76 480 0 476 Q76 480 70 530 L66 700 L-66 700Z" fill="url(#of-chair)"/></g>`;
    const desk = (x0, x1, y) => `<g filter="url(#f-shadow)"><path d="M${x0} ${y} L${x1} ${y} L${x1 + 30} ${y + 34} L${x0 - 30} ${y + 34}Z" fill="url(#of-desk)"/><path d="M${x0 - 30} ${y + 34} L${x1 + 30} ${y + 34} L${x1 + 30} ${y + 46} L${x0 - 30} ${y + 46}Z" fill="#cfc6b8"/>
      <path d="M${x0 - 10} ${y + 46} L${x1 + 10} ${y + 46} L${x1 + 10} ${y + 220} L${x0 - 10} ${y + 220}Z" fill="url(#of-deskf)"/><path d="M${x0 + 10} ${y + 60} H${x1 - 10}" stroke="#fff" stroke-opacity=".35" stroke-width="3"/></g>`;
    const front = `${desk(560, 1080, 690)}${desk(1140, 1580, 700)}
      ${novaLid(744, 628, 152, 68, { offline: false, aura: .4 })}
      ${mug(620, 718, 1, '#ffffff', true)}${succulent(1030, 718, 1.4)}
      <g transform="translate(980 708)"><rect x="-26" y="-6" width="50" height="10" rx="2" fill="#ffe27a" transform="rotate(-6)"/><rect x="-18" y="-14" width="50" height="10" rx="2" fill="#9ff0c9" transform="rotate(4)"/></g>
      <g id="outbox" transform="translate(680 712)"><path d="M-40 0 L40 0 L34 -22 L-34 -22Z" fill="#7f8ba0"/><path d="M-34 -22 L34 -22 L30 -26 L-30 -26Z" fill="#a9b3c4"/><g class="outpile"></g></g>
      ${brickLid(1272, 640, 146, 62)}
      <g transform="translate(1470 720)"><rect x="-14" y="-40" width="28" height="40" rx="5" fill="#2fbf71"/><rect x="-14" y="-30" width="28" height="12" fill="#fff" opacity=".6"/></g>
      <g transform="translate(1210 726)"><rect x="-34" y="-14" width="68" height="20" rx="5" fill="#2a2c33"/><path d="M34 -4 Q80 10 70 280" stroke="#2a2c33" stroke-width="5" fill="none"/></g>`;
    const fg = `${motes(36, 700, 100, 1500, 950)}
      <g filter="url(#f-b14)" opacity=".95"><g transform="translate(-60 1040) scale(1.7)">${monstera(0, 0, 1)}</g></g>
      <g filter="url(#f-b8)" opacity=".85"><path d="M1600 1000 L1600 880 Q1500 870 1420 920 L1400 1000Z" fill="#3a4258"/></g>`;
    return { far, back, front, fg, bg: '#d6dde8' };
  };

  /* ---------- 第 4 幕：无电源会议室（夕阳） ---------- */
  SCENES.meeting = () => {
    seed = 33;
    const far = `<defs>${lg('mt-sky', 0, 0, 0, 1, [[0, '#3a2d6b'], [.35, '#9a4a7a'], [.62, '#ff8a5a'], [.85, '#ffc77a'], [1, '#ffe2a0']])}${lg('mt-b', 0, 0, 0, 1, [[0, '#3a2550'], [1, '#5a3360']])}${lg('mt-b2', 0, 0, 0, 1, [[0, '#24183a'], [1, '#3a2448']])}</defs>
      <rect width="1600" height="1000" fill="url(#mt-sky)"/>
      <circle cx="1180" cy="470" r="300" fill="url(#g-warmdot)" opacity=".85"/><circle cx="1180" cy="470" r="62" fill="#ffe3a8" filter="url(#f-glow2)"/>
      ${cloud(900, 260, 1.2, .35, '#ffb3a0')}${cloud(1400, 200, 1, .3, '#ffc3a0')}
      ${skyline(620, 0, 140, 300, 50, 110, 'url(#mt-b)', 'p-win-dusk', .5)}${skyline(680, 0, 80, 200, 70, 140, 'url(#mt-b2)', 'p-win-dusk', .8)}`;
    let slats = '';
    for (let y = 104; y < 540; y += 22) slats += `<rect x="760" y="${y}" width="800" height="9" fill="url(#mt-slat)"/>`;
    let stripes = '';
    for (let i = 0; i < 9; i++) stripes += `<polygon points="${-200 + i * 0},${300 + i * 60} 760,${100 + i * 48} 760,${116 + i * 48} ${-200},${330 + i * 60}" fill="#ffb26b"/>`;
    const back = `<defs>${lg('mt-wall', 0, 0, 0, 1, [[0, '#5e4252'], [1, '#3b2834']])}${lg('mt-slat', 0, 0, 0, 1, [[0, '#f5e6d6'], [1, '#c9b2a0']])}${lg('mt-floor', 0, 0, 0, 1, [[0, '#4a3240'], [1, '#2a1c26']])}${lg('mt-table', 0, 0, 0, 1, [[0, '#7a4a3a'], [.5, '#5a3428'], [1, '#3a2018']])}${lg('mt-screen', 0, 0, 0, 1, [[0, '#f4f6fb'], [1, '#dfe4ee']])}${lg('mt-chair', 0, 0, 1, 1, [[0, '#3a3348'], [1, '#1e1a28']])}</defs>
      <path d="M0 0 H1600 V1000 H0Z M760 100 H1560 V540 H760Z" fill="url(#mt-wall)" fill-rule="evenodd"/>
      ${slats}<rect x="748" y="88" width="824" height="16" rx="4" fill="#2a1e28"/><rect x="752" y="536" width="816" height="12" fill="#2a1e28"/>
      <g opacity=".16" filter="url(#f-b3)">${stripes}</g>
      <rect x="0" y="0" width="1600" height="50" fill="#2e2230"/>
      <g transform="translate(210 148)" filter="url(#f-shadow)"><rect x="-10" y="-14" width="480" height="16" rx="6" fill="#2a2a33"/><rect width="460" height="292" rx="4" fill="url(#mt-screen)"/>
        <g id="slide"><text x="230" y="74" text-anchor="middle" font-size="28" font-weight="900" fill="#2a3a66">2027 联合增长提案</text><text x="230" y="112" text-anchor="middle" font-size="17" fill="#5a6a8a">星湖 NOVA-X（示例）· 现场离线演示</text>
          <g transform="translate(230 194)">${novaLogo(2.2)}</g></g></g>
      <path class="projbeam" d="M900 52 L210 148 L210 440 Z" fill="url(#g-proj)" opacity=".5"/>
      <g transform="translate(900 40)"><rect x="-50" y="0" width="100" height="26" rx="8" fill="#3a3a44"/><circle cx="-36" cy="13" r="9" fill="#fff8e0" filter="url(#f-glow)"/></g>
      ${motes(18, 220, 140, 880, 420, { grad: 'g-warmdot', op: .9 })}
      <rect x="0" y="640" width="1600" height="360" fill="url(#mt-floor)"/><rect x="0" y="636" width="1600" height="8" fill="#000" opacity=".3"/>
      <g transform="translate(690 595)"><rect x="-26" y="-20" width="52" height="40" rx="6" fill="#efe6dc"/><circle cx="-8" cy="0" r="3" fill="#555"/><circle cx="8" cy="0" r="3" fill="#555"/>
        <path d="M-34 -24 L34 24 M-34 24 L34 -24" stroke="#ffcc33" stroke-width="10" stroke-linecap="round"/><path d="M-34 -24 L34 24 M-34 24 L34 -24" stroke="#222" stroke-width="10" stroke-dasharray="6 6" stroke-linecap="round"/>
        <g transform="translate(0 -54)"><rect x="-58" y="-16" width="116" height="30" rx="6" fill="#fff4d0" stroke="#d9a400" stroke-width="2"/><text x="0" y="5" text-anchor="middle" font-size="15" font-weight="800" fill="#a05a00">插座维修中</text></g></g>
      ${[570, 790, 995].map(x => `<g transform="translate(${x} 0)"><path d="M-62 520 Q-66 474 0 470 Q66 474 62 520 L58 690 L-58 690Z" fill="url(#mt-chair)"/><path d="M-44 496 Q0 486 44 496" stroke="#fff" stroke-opacity=".1" stroke-width="4" fill="none"/></g>`).join('')}`;
    const front = `<g filter="url(#f-shadow)"><path d="M300 690 L1300 690 L1440 850 L160 850Z" fill="url(#mt-table)"/><path d="M160 850 L1440 850 L1440 870 L160 870Z" fill="#2a160f"/>
      <path d="M420 700 L760 700 L700 840 L330 840Z" fill="#ffb26b" opacity=".12"/><path d="M900 700 L1180 700 L1250 840 L960 840Z" fill="#ffb26b" opacity=".1"/></g>
      ${novaLid(505, 712, 130, 70, { offline: true, aura: .45 })}
      <g transform="translate(940 780)"><rect x="-40" y="-8" width="80" height="12" rx="3" fill="#f4efe8"/><path d="M-30 -8 h60 v-4 h-60z" fill="#ddd"/></g>${mug(735, 790, .8, '#fff', true)}
      <g id="meet-holo"></g><g id="meet-brick" opacity="0" class="fadeable">${brickLid(1085, 728, 110, 50, { dead: true })}</g>`;
    const fg = `<g filter="url(#f-b14)" opacity=".95">${[260, 1340].map(x => `<path transform="translate(${x} 0)" d="M-120 1000 Q-130 880 0 870 Q130 880 120 1000Z" fill="#1e1a28"/>`).join('')}</g>
      <rect width="1600" height="1000" fill="url(#g-warmdot)" opacity=".06"/>`;
    return { far, back, front, fg, bg: '#3b2834' };
  };

  /* ---------------- UI 图标（内联 SVG，24×24） ---------------- */
  const ICONS = {
    multi: '<circle cx="12" cy="8" r="3.6"/><circle cx="5" cy="10.5" r="2.6" opacity=".8"/><circle cx="19" cy="10.5" r="2.6" opacity=".8"/><path d="M5.5 20c0-4 3-6.5 6.5-6.5s6.5 2.5 6.5 6.5z"/><path d="M0.6 19c.3-2.6 2-4.2 4.4-4.4M23.4 19c-.3-2.6-2-4.2-4.4-4.4" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
    feather: '<path d="M20 3C13 3 7 8 6 15l-2 6 2 .5 1.6-4.6C14 16 19 11 20 3z"/><path d="M7.6 16.9L14 9" stroke="#0003" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
    battery: '<rect x="2" y="7" width="18" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="21" y="10" width="2" height="4" rx="1"/><rect x="4.5" y="9.5" width="13" height="5" rx="1.2"/>',
    quiet: '<path d="M12 2c4 3.2 6.5 6.8 6.5 10.2A6.5 6.5 0 0 1 12 18.7a6.5 6.5 0 0 1-6.5-6.5C5.5 8.8 8 5.2 12 2z" opacity=".95"/><path d="M12 21.8V9.5M12 13.5l3-2.5M12 16.5l-3-2.5" stroke="#0004" stroke-width="1.5" fill="none" stroke-linecap="round"/>',
    offline: '<path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z"/><path d="M8 12l3 3 5-6" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    clock: '<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 6.5V12l3.5 2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    star: '<path d="M12 2.5l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8 6.2 20l1.4-6.4L2.7 9.2l6.5-.7z"/>',
    trophy: '<path d="M7 3h10v5a5 5 0 0 1-10 0z"/><path d="M7 5H3.5c0 3 1.5 4.6 4 4.8M17 5h3.5c0 3-1.5 4.6-4 4.8" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M10.5 13h3v4h-3z"/><path d="M7.5 21c0-2 2-3.5 4.5-3.5s4.5 1.5 4.5 3.5z"/>',
    gift: '<rect x="3" y="9" width="18" height="12" rx="2"/><rect x="2" y="6.5" width="20" height="4" rx="1.5" opacity=".85"/><path d="M12 6.5V21" stroke="#0004" stroke-width="2"/><path d="M12 6.5C10 2.5 6.5 3 7 5.2 7.4 6.8 12 6.5 12 6.5zM12 6.5c2-4 5.5-3.5 5-1.3-.4 1.6-5 1.3-5 1.3z" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.6l6.8-4M8.6 13.4l6.8 4" stroke="currentColor" stroke-width="2"/>',
    sound: '<path d="M3 9.5h4l5-4v13l-5-4H3z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.2 6a8.6 8.6 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    mute: '<path d="M3 9.5h4l5-4v13l-5-4H3z"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    pen: '<path d="M4 20l1.2-4.6L15.5 5.1l3.4 3.4L8.6 18.8z"/><path d="M16.8 3.8l1.6-1.6 3.4 3.4-1.6 1.6z"/>',
    grid: '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M3 9h18M3 15h18M9.5 3v18" stroke="currentColor" stroke-width="2"/>',
    slides: '<rect x="2.5" y="3.5" width="19" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M7.5 13V10M12 13V7.5M16.5 13v-4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12 16.5V21M8.5 21h7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    bag: '<path d="M5 8h14l-1 12.5H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2" stroke="currentColor" stroke-width="2" fill="none"/>',
    umbrella: '<path d="M2 12a10 10 0 0 1 20 0z"/><path d="M12 12v7a2 2 0 0 1-4 0" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    cup: '<path d="M5 6h12v9a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z"/><path d="M17 9h1.5a2.5 2.5 0 0 1 0 5H17" stroke="currentColor" stroke-width="2" fill="none"/>',
    plug: '<path d="M8 2v5M16 2v5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M5 7h14v4a7 7 0 0 1-14 0z"/><path d="M12 18v4" stroke="currentColor" stroke-width="2.4"/>',
    folder: '<path d="M2.5 6.5A2 2 0 0 1 4.5 4.5H9l2 2.5h8.5a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z"/>',
    laptop: '<rect x="4" y="4" width="16" height="11" rx="1.6"/><path d="M1.5 17.5h21l-1.5 2.5h-18z"/>',
    brick: '<rect x="3" y="3.5" width="18" height="11" rx="1.6"/><path d="M1 15h22v5H1z"/><path d="M5 17.5h2M9 17.5h2M13 17.5h2" stroke="#0005" stroke-width="1.6"/>',
    check: '<path d="M4.5 12.5l5 5 10-11" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" stroke-width="2.2" fill="none"/>',
    bolt: '<path d="M13.5 2L4 13.5h6.5L9.5 22 20 9.5h-6.5z"/>',
    signal: '<path d="M2 20h3v-4H2zM7.5 20h3v-8h-3zM13 20h3V8h-3zM18.5 20h3V4h-3z"/>',
    rain: '<path d="M6 14a4.5 4.5 0 0 1 .7-8.9A6 6 0 0 1 18 6.5 4 4 0 0 1 18 14z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
  };
  const icon = (name, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONS[name] || ''}</svg>`;

  function portrait(key) {
    if (AGENTS[key]) return `<svg viewBox="-62 -176 124 124" class="portrait-svg">${agent(key, 'pt-' + key)}</svg>`;
    return `<svg viewBox="-60 -322 120 124" class="portrait-svg">${person(key, 'pt-' + key)}</svg>`;
  }

  window.ART = { globalDefs, SCENES, person, agent, CHAR, AGENTS, icon, ICONS, portrait, docSprite, plane, holoChart, novaClosed, novaLid, steam };
})();
