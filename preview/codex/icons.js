'use strict';
window.Art = (() => {
  const paths = {
    desk:'<path d="M4 15h16M6 15V5h12v10M9 18h6M12 15v3M3 21v-6m18 6v-6"/><path d="m10 9 2 2 3-3"/>',
    spark:'<path d="m12 2 2.8 6.9L22 12l-7.2 3.1L12 22l-2.8-6.9L2 12l7.2-3.1Z"/>',
    cards:'<rect x="7" y="3" width="13" height="17" rx="3"/><path d="M4 7v13a2 2 0 0 0 2 2M11 8h5m-5 4h5m-5 4h3"/>',
    medal:'<path d="m6 3 2 7m10-7-2 7M8 3h8"/><circle cx="12" cy="15" r="7"/><path d="m12 11 1.2 2.5 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4Z"/>',
    gift:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M3 6h18v4H3zm9 0v15"/><path d="M12 6C4 7 5 0 9 2c2 1 3 4 3 4Zm0 0c8 1 7-6 3-4-2 1-3 4-3 4Z"/>',
    share:'<path d="M8 12 16 6M8 12l8 6"/><circle cx="5" cy="12" r="3"/><circle cx="18" cy="4" r="3"/><circle cx="18" cy="20" r="3"/>',
    settings:'<path d="M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1Z"/><circle cx="12" cy="12" r="3"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
    laptop:'<path d="M5 16V4h14v12M2 17h20l-2 3H4Z"/><path d="m9 10 2 2 4-5"/>',
    offline:'<path d="m12 2 8 3v7c0 5-8 10-8 10S4 17 4 12V5Z"/><path d="m8 12 3 3 5-6"/>',
    feather:'<path d="M4 20 16 8M6 18C1 6 15 0 20 4c4 5-2 19-14 14Zm4-4h7m-3-4h6"/>',
    battery:'<rect x="2" y="6" width="18" height="12" rx="3"/><path d="M23 10v4M6 10v4m4-4v4m4-4v4"/>',
    quiet:'<path d="M10 5 5 9H2v6h3l5 4ZM14 9c2 2 2 4 0 6m4-10c4 4 4 10 0 14"/>',
    team:'<rect x="7" y="8" width="10" height="10" rx="4"/><path d="M12 8V4m-6 8H3m18 0h-3M9 21h6"/><circle cx="12" cy="3" r="1"/><path d="M10 12v2m4-2v2"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v2"/>',
    moon:'<path d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/>',
    coffee:'<path d="M4 8h12v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Zm12 1h2a3 3 0 0 1 0 6h-2M7 2v3m5-3v3M2 22h18"/>',
    save:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6"/>'
  };
  function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.spark)+'</svg>';}
  function portrait(id){
    const c={blue:'#63b8ee',orange:'#f4af66',green:'#78c9a2'}[id];
    if(c)return `<svg viewBox="0 0 80 80" aria-hidden="true"><defs><linearGradient id="p-${id}" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="${c}"/></linearGradient></defs><circle cx="40" cy="40" r="38" fill="${c}" opacity=".14"/><ellipse cx="40" cy="68" rx="19" ry="4" fill="${c}" opacity=".2"/><path d="M40 19v-8" stroke="${c}" stroke-width="3"/><circle cx="40" cy="11" r="4" fill="${c}"/><path d="m20 37-9 5 2 10 8-3m38-12 9 5-2 10-8-3" fill="${c}"/><rect x="18" y="22" width="44" height="37" rx="15" fill="url(#p-${id})" stroke="${c}" stroke-width="2"/><rect x="25" y="31" width="30" height="17" rx="8" fill="#243e49"/><path d="M33 37v4m14-4v4" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="m32 58 8 8 8-8" fill="${c}"/><circle cx="25" cy="26" r="3" fill="white" opacity=".7"/></svg>`;
    const npc=id==='npc';
    return `<svg viewBox="0 0 80 80" aria-hidden="true"><defs><linearGradient id="skin-${id}" x2=".7" y2="1"><stop stop-color="#ffdfc0"/><stop offset="1" stop-color="#e9ab8b"/></linearGradient></defs><circle cx="40" cy="40" r="39" fill="${npc?'#e3e8ec':'#eee4ce'}"/><path d="M14 80c0-22 11-29 26-29s26 7 26 29" fill="${npc?'#718294':'#416c5d'}"/><path d="M32 50h16v15L40 69l-8-4Z" fill="#efb794"/><path d="M22 39c-8-28 33-32 38-8l-1 27H19Z" fill="#433a35"/><ellipse cx="40" cy="35" rx="19" ry="23" fill="url(#skin-${id})"/><path d="M20 33c-1-28 39-29 40 1-12-1-21-13-23-15-3 9-10 12-17 14Z" fill="#433a35"/><path d="M29 35h5m13 0h5" stroke="#433a35" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="32" cy="39" rx="1.6" ry="2.5" fill="#342e30"/><ellipse cx="49" cy="39" rx="1.6" ry="2.5" fill="#342e30"/><ellipse cx="27" cy="44" rx="4" ry="2" fill="#df8e83" opacity=".5"/><ellipse cx="54" cy="44" rx="4" ry="2" fill="#df8e83" opacity=".5"/><path d="M37 48q4 3 8-1" fill="none" stroke="#ad6e60" stroke-width="1.5" stroke-linecap="round"/><path d="m28 58 12 11-9 6-7-14m28-3L40 69l9 6 7-14" fill="${npc?'#c8d1dd':'#efebdf'}"/>${npc?'<path d="M24 36h13v9H24Zm19 0h13v9H43Zm-6 4h6" fill="none" stroke="#64717d" stroke-width="2"/>':'<circle cx="20" cy="44" r="2.4" fill="#edc478"/>'}</svg>`;
  }
  function hydrate(root=document){root.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));}
  return {icon,portrait,hydrate};
})();
