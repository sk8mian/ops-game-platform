/* 标准组件预览：任务、签到、分享、邀请、排行、权益、规则、成就、组队 */
(function(){
  const $ = (id)=>document.getElementById(id);
  const esc = (s)=>String(s==null?'':s).replace(/[&<>"]/g,c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
  const ITEMS = [
    { id:'missions', name:'任务中心', desc:'每日 / 每周 / 成就任务，奖励挂完成动作，不挂分享。' },
    { id:'checkin', name:'签到', desc:'连续签到领积分（示例档位读配置）。' },
    { id:'share', name:'分享', desc:'只完成分享/复制/海报本身，不给任何奖励。' },
    { id:'invite', name:'邀请', desc:'生成邀请链接。邀请不发积分或场次。' },
    { id:'rank', name:'排行榜', desc:'展示本机示例榜，正式须服务端。' },
    { id:'wallet', name:'权益 / 卡包', desc:'积分、等级、示例券。抽奖为演示，须后端防刷。' },
    { id:'rules', name:'规则 / 公示', desc:'活动规则与抽奖公示抽屉，含参与条件 / 方式。' },
    { id:'achieve', name:'成就', desc:'成就徽章展示，组队成就是否发积分受开关控制。' },
    { id:'team', name:'组队', desc:'创建/加入队伍。rewardEnabled 默认关闭，改配置后须复测过审。' }
  ];

  function need(id){
    const common = {
      missions:'用户身份、任务进度、领奖流水、防刷。【待补充】服务端校验。',
      checkin:'用户身份、自然日、连续天数、补签规则【待补充】。',
      share:'分享渠道 SDK、回流参数。不回传奖励。正式域名与卡片样式【待补充】。',
      invite:'邀请码、被邀请人首局回写（本站不因此发奖）。隐私与防刷【待补充】。',
      rank:'服务端排行、周期重置、反作弊。【待补充】公示规则。',
      wallet:'积分账本、券库存、核销。【待补充】开奖必须服务端。',
      rules:'法务审定的规则与公示文案。【待补充】主办方、奖品、时间等 10 项。',
      achieve:'成就定义、发放记录。【待补充】是否展示在个人页。',
      team:'队伍服务、成员与完局校验。合规口径【待补充】。开关只能改配置。'
    };
    return common[id];
  }

  function paintNav(cur){
    $('cmpNav').innerHTML = ITEMS.map(it => `<a href="#${it.id}" class="${it.id===cur?'on':''}">${esc(it.name)}</a>`).join('');
    const main=['missions','checkin','share','wallet','team'];
    $('btab').innerHTML = main.map(id => {
      const it=ITEMS.find(x=>x.id===id);
      return `<a href="#${id}" class="${id===cur?'on':''}">${esc(it.name)}</a>`;
    }).join('');
  }

  function missionsHTML(){
    const list = (window.Ops && Ops.missions) ? Ops.missions() : [];
    if(!list.length) return '<p>任务配置未加载。</p>';
    return list.slice(0,8).map(m => `<div class="ms"><div><b>${esc(m.desc||m.name)}</b><div class="muted">${esc(m.period||'')} · ${m.metric==='teamGames' && !(Ops.teamRewardsOn&&Ops.teamRewardsOn()) ? '成就徽章（不发积分）' : ('+'+m.points+' 积分')}</div></div>
      <button type="button" data-claim="${esc(m.id)}" ${m.done&&!m.claimed?'':'disabled'}>${m.claimed?'已领':m.done?'领取':'未完成'}</button></div>`).join('');
  }

  function renderPreview(id){
    const C = window.OPS_CONFIG || {};
    const body = $('phoneBody');
    const title = ITEMS.find(x=>x.id===id).name;
    $('phoneTitle').textContent = title + ' · 预览';
    if(id==='missions'){ body.innerHTML = '<p class="muted" style="margin:0 0 8px;font-size:12px">奖励挂任务完成，不挂分享。</p>' + missionsHTML();
      body.querySelectorAll('[data-claim]').forEach(b => b.onclick = ()=>{ const r=Ops.claimMission(b.dataset.claim); OpsUI && OpsUI.toast(r.ok?'已领取':r.msg); renderPreview('missions'); });
    }
    if(id==='checkin'){
      const r = Ops.state && Ops.state.checkin;
      body.innerHTML = `<p>今日${r && r.today ? '已签到' : '未签到'}。连续天数以本机沙箱为准。</p>
        <div class="row"><button type="button" id="doCheck">签到</button></div>
        <p class="muted" style="font-size:12px">奖励档位来自 ops-config.js 的 checkin.rewards（示例）。</p>`;
      body.querySelector('#doCheck').onclick=()=>{ const x=Ops.checkin(); OpsUI.toast(x.ok?('签到成功 +'+x.points):x.msg); renderPreview('checkin'); };
    }
    if(id==='share'){
      body.innerHTML = `<p>分享组件只负责把链接或海报交给用户，<b>不发放积分或场次</b>。</p>
        <div class="row"><button type="button" id="doCopy">复制链接</button><button type="button" id="doPoster">打开海报</button></div>
        <p class="muted" style="font-size:12px" id="shMsg">复制后可自行保存或发送。正式渠道 SDK【待补充】。</p>`;
      body.querySelector('#doCopy').onclick=()=>{
        const url = Ops.shareLink ? Ops.shareLink() : location.href;
        (OpsUI.copyText(url)).then(ok=>{ $('shMsg') && (document.getElementById('shMsg').textContent = (ok?'已复制：':'复制失败 ') + url + '（无奖励）'); });
      };
      body.querySelector('#doPoster').onclick=()=>OpsUI.openShare({ title:'芯锐活动（示例）', subtitle:'保存或复制海报', cta:'扫码来玩', note:'分享不发奖励', aiGenerated:false });
    }
    if(id==='invite'){
      body.innerHTML = `<p>邀请链接仅用于回流识别，<b>不给邀请人或被邀请人发奖</b>。</p>
        <div class="row"><button type="button" id="invCopy">复制邀请链接</button></div>
        <p class="muted" style="font-size:12px" id="invMsg"></p>`;
      body.querySelector('#invCopy').onclick=()=>{
        const url=Ops.shareLink ? Ops.shareLink() : location.href;
        OpsUI.copyText(url).then(ok=>{ document.getElementById('invMsg').textContent=(ok?'已复制 ':'失败 ') + '（邀请无奖励）'; });
      };
    }
    if(id==='rank'){
      const board = (Ops.leaderboard && Ops.leaderboard()) || [];
      body.innerHTML = '<p class="muted" style="font-size:12px">示例榜，非正式成绩。</p>' + (board.slice(0,8).map((r,i)=>`<div class="ms"><span>${i+1}. ${esc(r.nick||r.name||('玩家'+(i+1)))}</span><b>${esc(r.score||r.points||0)}</b></div>`).join('')||'<p>暂无榜数据。</p>');
    }
    if(id==='wallet'){
      const st=Ops.state||{};
      body.innerHTML = `<div class="ms"><span>可用积分</span><b>${st.points||0}</b></div>
        <div class="ms"><span>今日场次</span><b>${(st.plays && st.plays.left) || '—'}</b></div>
        <div class="row"><button type="button" id="openWal">打开完整权益</button><button type="button" id="openLot">演示抽奖</button></div>
        <p class="muted" style="font-size:12px">演示抽奖须后端防刷。奖品概率为示例。</p>`;
      body.querySelector('#openWal').onclick=()=>OpsUI.openWallet({ share:{ title:'示例活动', note:'分享不发奖励' } });
      body.querySelector('#openLot').onclick=()=>OpsUI.openLottery && OpsUI.openLottery();
    }
    if(id==='rules'){
      body.innerHTML = `<p>规则与抽奖公示为标准抽屉，栏目包含参与条件、参与方式等，多数值为【待填】或示例。</p>
        <div class="row"><button type="button" id="openR">打开规则</button><button type="button" id="openL">打开公示</button></div>`;
      body.querySelector('#openR').onclick=()=>OpsUI.openRules();
      body.querySelector('#openL').onclick=()=>OpsUI.openLegal();
    }
    if(id==='achieve'){
      const ms=(Ops.missions&&Ops.missions()||[]).filter(m=>m.period==='achievements'||m.kind==='achieve');
      body.innerHTML = '<p class="muted" style="font-size:12px">成就展示。组队相关默认只发徽章。</p>' + (ms.map(m=>`<div class="ms"><span>${esc(m.desc||m.name)}</span><span>${m.claimed||m.done?'已获得':'未达成'}</span></div>`).join('')||'<p>暂无成就配置。</p>');
    }
    if(id==='team'){
      const on = Ops.teamRewardsOn ? Ops.teamRewardsOn() : false;
      body.innerHTML = `<p>组队积分开关当前为 <b>${on?'开启':'关闭'}</b>。默认关闭，微信下强制关。只能改 ops-config.js，改后须重新测试和过审。</p>
        <div class="row"><button type="button" id="openT">打开组队面板</button></div>
        <p class="muted" style="font-size:12px">模拟队友只展示、不计奖励。</p>`;
      body.querySelector('#openT').onclick=()=> (window.OpsTeam?OpsTeam.open():OpsUI.openTeam());
    }
  }

  function renderSide(id){
    const it=ITEMS.find(x=>x.id===id);
    const C=window.OPS_CONFIG||{};
    $('cmpSide').innerHTML = `<h3>${esc(it.name)}</h3><p class="lead">${esc(it.desc)}</p>
      <table class="kv"><tbody>
        <tr><th>可作为</th><td>小程序或小游戏的一个页面 / 自定义 tab / 独立分包。【待补充】具体页面路径。</td></tr>
        <tr><th>需要的数据 / 接口</th><td>${esc(need(id))}</td></tr>
        <tr><th>配置项</th><td>主要在 <code>ops-config.js</code>：任务 missions、签到 checkin、抽奖 lottery、组队 team.rewardEnabled、公示 legal。</td></tr>
        <tr><th>合规</th><td>分享与邀请不发奖。抽奖演示须后端防刷。不收集身份证或手机号。组队开关不能只在运行时改。</td></tr>
      </tbody></table>
      <div class="cmp-cfg">
        <label>预览说明</label>
        <p class="lead">左侧或底部切换组件。手机框内是真实可点的预览，会改本机演示数据。深链：components.html#${esc(id)}</p>
      </div>`;
  }

  function fitPhone(){
    const phone=document.getElementById('phone');
    if(!phone) return;
    if(!window.matchMedia('(max-width:520px)').matches){ phone.style.maxHeight=''; return; }
    const btab=document.getElementById('btab');
    const rail=document.getElementById('kRail');
    const top=phone.getBoundingClientRect().top;
    let limit=window.innerHeight;
    if(btab && getComputedStyle(btab).display!=='none'){
      const t=btab.getBoundingClientRect().top; if(t>0) limit=Math.min(limit,t);
    }
    if(rail){
      const r=rail.getBoundingClientRect();
      if(r.width>r.height || r.top>window.innerHeight*0.5) limit=Math.min(limit,r.top);
    }
    phone.style.maxHeight=Math.max(200, Math.floor(limit-top-8))+'px';
  }

  function show(id){
    if(!ITEMS.some(x=>x.id===id)) id='missions';
    paintNav(id);
    renderPreview(id);
    renderSide(id);
    document.querySelectorAll('.k-rail-btn').forEach(b=>b.classList.toggle('active', b.getAttribute('aria-label')==='标准组件'));
    requestAnimationFrame(function(){ requestAnimationFrame(fitPhone); }); setTimeout(fitPhone, 60);
  }

  function boot(){
    const id=(location.hash||'#missions').slice(1);
    show(id);
    window.addEventListener('hashchange',()=>show((location.hash||'#missions').slice(1)));
    window.addEventListener('resize', fitPhone);
  }
  window.CmpPreview = { boot, items: ITEMS };
})();
