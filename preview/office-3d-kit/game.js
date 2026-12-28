import { OfficeScene } from "./scene3d.js";

const CFG = window.OFFICE_CONFIG;
const SAVE_KEY = "office-3d-kit-save-v1";

const state = {
  phase: "loading",
  act: 0,
  dialogIndex: 0,
  points: 0,
  combo: 0,
  lastDispatch: 0,
  unlocked: [],
  achievements: [],
  done: {},
  active: [],
  muted: false,
  tickets: 0,
  shareDay: "",
  completedTasks: 0,
  prizesWon: []
};

let scene = null;
let audioCtx = null;

function $(id) { return document.getElementById(id); }

function save() {
  const data = {
    points: state.points,
    unlocked: state.unlocked,
    achievements: state.achievements,
    muted: state.muted,
    shareDay: state.shareDay,
    prizesWon: state.prizesWon
  };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) {}
}

function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    state.points = data.points || 0;
    state.unlocked = data.unlocked || [];
    state.achievements = data.achievements || [];
    state.muted = !!data.muted;
    state.shareDay = data.shareDay || "";
    state.prizesWon = data.prizesWon || [];
  } catch (e) {}
}

function beep(freq, dur = 0.08, type = "triangle", gain = 0.04) {
  if (state.muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.value = gain;
    o.connect(g); g.connect(audioCtx.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.stop(audioCtx.currentTime + dur);
  } catch (e) {}
}

function unlockAchievement(id) {
  if (!state.achievements.includes(id)) state.achievements.push(id);
}

function unlockCard(id) {
  if (id && !state.unlocked.includes(id)) state.unlocked.push(id);
}

function today() {
  const d = new Date();
  return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
}

function refreshHud() {
  $("points").textContent = String(state.points);
  $("cardCount").textContent = String(state.unlocked.length);
  const act = CFG.acts[state.act];
  if (act) $("actPill").textContent = act.time + " " + act.place;
  $("btnMute").textContent = state.muted ? "静音" : "音效";
  $("badge").textContent = CFG.badge;
  $("productName").textContent = CFG.product;
}

function renderTasks() {
  const act = CFG.acts[state.act];
  const list = $("taskList");
  list.innerHTML = "";
  if (!act) return;
  for (const task of act.tasks) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "task";
    b.dataset.task = task.id;
    const done = !!state.done[task.id];
    const busy = state.active.includes(task.id);
    if (done) b.classList.add("done");
    if (busy) b.classList.add("active");
    b.disabled = done || busy || state.phase !== "play";
    b.innerHTML = "<span class='key'>" + task.key + "</span><b>" + task.title + "</b><span>" + (done ? "已完成" : busy ? "分身处理中…" : task.detail) + "</span>";
    b.addEventListener("click", () => dispatchTask(task.id));
    list.appendChild(b);
  }
}

function setPhase(phase) {
  state.phase = phase;
  $("cutscene").classList.toggle("hidden", phase !== "cutscene");
  $("dialog").classList.toggle("hidden", phase !== "dialog");
  $("dock").style.visibility = phase === "title" || phase === "loading" ? "hidden" : "visible";
  renderTasks();
}

function showCutscene() {
  const act = CFG.acts[state.act];
  $("cutLine1").textContent = act.cutscene[0];
  $("cutLine2").textContent = act.cutscene[1];
  setPhase("cutscene");
  scene.startCutscene(3.2);
  clearTimeout(showCutscene.timer);
  showCutscene.timer = setTimeout(() => {
    if (state.phase === "cutscene") beginDialog();
  }, 3400);
}

function beginDialog() {
  clearTimeout(showCutscene.timer);
  scene.skipCutscene();
  state.dialogIndex = 0;
  setPhase("dialog");
  paintDialog();
}

function paintDialog() {
  const line = CFG.acts[state.act].dialog[state.dialogIndex];
  $("dialogWho").textContent = line.who;
  $("dialogText").textContent = line.text;
}

function advanceDialog() {
  if (state.phase !== "dialog") return;
  state.dialogIndex += 1;
  if (state.dialogIndex >= CFG.acts[state.act].dialog.length) {
    setPhase("play");
    $("hint").textContent = "点击场景里的任务站、底部任务卡，或按 1 / 2 / 3 派单";
    beep(520, 0.06);
  } else {
    paintDialog();
  }
}

function floatText(text) {
  const el = document.createElement("div");
  el.className = "floaty";
  el.textContent = text;
  el.style.left = "50%";
  el.style.top = "42%";
  $("floatLayer").appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function dispatchTask(taskId) {
  if (state.phase !== "play") return;
  const act = CFG.acts[state.act];
  const task = act.tasks.find((t) => t.id === taskId);
  if (!task || state.done[task.id] || state.active.includes(task.id)) return;
  const now = performance.now();
  if (state.lastDispatch && now - state.lastDispatch < CFG.comboWindowMs) state.combo += 1;
  else state.combo = 1;
  state.lastDispatch = now;
  if (state.combo >= 2) unlockAchievement("combo");
  state.active.push(task.id);
  if (state.act === 1 && state.active.length >= 2) unlockAchievement("parallel");
  renderTasks();
  beep(660 + state.combo * 40, 0.07);
  scene.dispatch(task.agent, task.station, () => finishTask(task));
}

function dispatchStation(stationId) {
  const act = CFG.acts[state.act];
  const task = act.tasks.find((t) => t.station === stationId);
  if (task) dispatchTask(task.id);
}

function finishTask(task) {
  state.active = state.active.filter((id) => id !== task.id);
  state.done[task.id] = true;
  state.completedTasks += 1;
  const mult = Math.max(1, state.combo);
  const gain = task.points * mult;
  state.points += gain;
  unlockCard(task.unlock);
  if (task.id === "rewrite") unlockAchievement("offline");
  scene.setStationDone(task.station);
  floatText("+" + gain + (mult > 1 ? "  " + mult + " 连击" : ""));
  beep(880, 0.12, "sine", 0.05);
  refreshHud();
  save();
  const act = CFG.acts[state.act];
  const allDone = act.tasks.every((t) => state.done[t.id]);
  if (allDone) {
    setTimeout(() => showActCards(), 450);
  } else {
    renderTasks();
  }
}

function cardHtml(ids) {
  return ids.map((id) => {
    const c = CFG.sellingPoints.find((s) => s.id === id);
    return "<div class='sell'><b>" + c.title + "</b><p>" + c.desc + "</p></div>";
  }).join("");
}

function openModal(html) {
  $("modalBox").innerHTML = html;
  $("modal").classList.remove("hidden");
}

function closeModal() {
  $("modal").classList.add("hidden");
}

function showActCards() {
  const act = CFG.acts[state.act];
  const ids = act.tasks.map((t) => t.unlock).filter(Boolean);
  if (state.act === 1 && !ids.includes("agents")) ids.unshift("agents");
  state.phase = "card";
  renderTasks();
  scene.focusStation(act.tasks[0].station);
  openModal(
    "<p class='eyebrow'>卖点解锁</p><h2>" + act.place + " · 这一幕收工</h2>" +
    "<div class='card-grid'>" + cardHtml(ids) + "</div>" +
    "<div class='row'><button id='btnCardNext' type='button'>" + (state.act < 2 ? "进入下一幕" : "查看通关评级") + "</button></div>"
  );
  $("btnCardNext").onclick = () => {
    closeModal();
    if (state.act < 2) nextAct();
    else showResult();
  };
}

function nextAct() {
  state.act += 1;
  state.combo = 0;
  scene.buildAct(state.act, CFG.agents);
  refreshHud();
  showCutscene();
}

function rankOf() {
  return CFG.ranks.find((r) => state.points >= r.min) || CFG.ranks[CFG.ranks.length - 1];
}

function showResult() {
  state.phase = "result";
  unlockAchievement("night");
  if (state.unlocked.length >= 5) unlockAchievement("cards");
  scene.resetCamera();
  const r = rankOf();
  openModal(
    "<p class='eyebrow'>今日收工</p><h2>" + r.rank + " · " + r.title + "</h2>" +
    "<p>积分 " + state.points + " · 卖点卡 " + state.unlocked.length + "/5</p>" +
    "<div class='card-grid'>" + cardHtml(CFG.sellingPoints.map((s) => s.id)) + "</div>" +
    "<div class='row'><button id='btnAgain' type='button'>再玩一次</button><button id='btnLottery2' type='button'>示例抽奖</button></div>"
  );
  $("btnAgain").onclick = () => location.reload();
  $("btnLottery2").onclick = () => showLottery();
  save();
  refreshHud();
}

function showLottery() {
  const rows = CFG.prizes.map((p) => "<div class='prize'><span>" + p.name + "</span><span>示例权重 " + p.weight + "</span></div>").join("");
  openModal(
    "<h2>积分换抽奖</h2>" +
    "<p>当前积分 <b>" + state.points + "</b> · 每次消耗 " + CFG.lotteryCost + " 积分</p>" +
    "<div class='note'>示例。 " + CFG.lotteryNote + "</div>" +
    "<div class='prize-list' style='margin-top:8px'>" + rows + "</div>" +
    "<p id='drawResult'></p>" +
    "<div class='row'><button id='btnDraw' type='button'>抽一次（示例）</button><button id='btnCloseModal' type='button'>关闭</button></div>"
  );
  $("btnDraw").onclick = () => {
    if (state.points < CFG.lotteryCost) {
      $("drawResult").textContent = "积分不够，先去完成任务。";
      return;
    }
    state.points -= CFG.lotteryCost;
    const total = CFG.prizes.reduce((s, p) => s + p.weight, 0);
    let roll = Math.random() * total;
    let hit = CFG.prizes[0];
    for (const p of CFG.prizes) {
      roll -= p.weight;
      if (roll <= 0) { hit = p; break; }
    }
    state.prizesWon.push(hit.name);
    $("drawResult").textContent = "抽中：" + hit.name + "（示例，不可兑奖）";
    refreshHud();
    save();
    beep(740, 0.1);
  };
  $("btnCloseModal").onclick = closeModal;
}

function showShare() {
  const used = state.shareDay === today();
  openModal(
    "<h2>每日分享加场</h2>" +
    "<p>演示分享：不会真的发到任何平台，也不收集个人信息。</p>" +
    "<p>每天首次演示分享可获得 " + CFG.shareBonus + " 积分。</p>" +
    "<div class='row'><button id='btnShareNow' type='button'" + (used ? " disabled" : "") + ">" + (used ? "今天已分享" : "演示分享") + "</button><button id='btnCloseModal' type='button'>关闭</button></div>"
  );
  $("btnShareNow").onclick = () => {
    if (state.shareDay === today()) return;
    state.shareDay = today();
    state.points += CFG.shareBonus;
    state.tickets += 1;
    unlockAchievement("share");
    $("btnShareNow").disabled = true;
    $("btnShareNow").textContent = "今天已分享";
    refreshHud();
    save();
    beep(600, 0.08);
  };
  $("btnCloseModal").onclick = closeModal;
}

function showAchievements() {
  const rows = CFG.achievements.map((a) => {
    const got = state.achievements.includes(a.id);
    return "<div class='sell" + (got ? "" : " locked") + "'><b>" + (got ? "已解锁 · " : "未解锁 · ") + a.name + "</b><p>" + a.desc + "</p></div>";
  }).join("");
  openModal("<h2>成就</h2><div class='card-grid'>" + rows + "</div><div class='row'><button id='btnCloseModal' type='button'>关闭</button></div>");
  $("btnCloseModal").onclick = closeModal;
}

function showCollection() {
  const rows = CFG.sellingPoints.map((c) => {
    const got = state.unlocked.includes(c.id);
    return "<div class='sell" + (got ? "" : " locked") + "'><b>" + (got ? c.title : "未解锁卖点") + "</b><p>" + (got ? c.desc : "完成对应任务后解锁。") + "</p></div>";
  }).join("");
  openModal("<h2>卖点卡 " + state.unlocked.length + "/5</h2><div class='card-grid'>" + rows + "</div><div class='row'><button id='btnCloseModal' type='button'>关闭</button></div>");
  $("btnCloseModal").onclick = closeModal;
}

function showSettings() {
  openModal(
    "<h2>设置</h2>" +
    "<p>音效：" + (state.muted ? "关" : "开") + "</p>" +
    "<p class='fine'>进度只存在这台设备的浏览器里，不收集姓名、手机号或任何个人信息。</p>" +
    "<div class='row'><button id='btnToggleMute' type='button'>切换音效</button><button id='btnClear' type='button'>清除本机数据</button><button id='btnCloseModal' type='button'>关闭</button></div>"
  );
  $("btnToggleMute").onclick = () => { state.muted = !state.muted; refreshHud(); save(); showSettings(); };
  $("btnClear").onclick = () => { localStorage.removeItem(SAVE_KEY); location.reload(); };
  $("btnCloseModal").onclick = closeModal;
}

function startGame() {
  $("titleScreen").classList.add("hidden");
  unlockAchievement("start");
  state.act = 0;
  scene.buildAct(0, CFG.agents);
  refreshHud();
  showCutscene();
  beep(480, 0.08);
}

async function boot() {
  load();
  refreshHud();
  scene = new OfficeScene($("stage"));
  window.__SCENE__ = scene;
  await scene.init();
  scene.onStation = (id) => dispatchStation(id);
  scene.buildAct(0, CFG.agents);
  $("loading").classList.add("hidden");
  setPhase("title");
  $("dock").style.visibility = "hidden";

  $("btnStart").onclick = startGame;
  $("btnSkipCut").onclick = beginDialog;
  $("btnAdvance").onclick = advanceDialog;
  $("btnMute").onclick = () => { state.muted = !state.muted; refreshHud(); save(); };
  $("btnLottery").onclick = showLottery;
  $("btnShare").onclick = showShare;
  $("btnAchievements").onclick = showAchievements;
  $("btnCollection").onclick = showCollection;
  $("btnSettings").onclick = showSettings;
  $("modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
    if (e.key === " " || e.key === "Enter") {
      if (state.phase === "dialog") { e.preventDefault(); advanceDialog(); }
      if (state.phase === "cutscene") beginDialog();
    }
    if (["1", "2", "3"].includes(e.key) && state.phase === "play") {
      const task = CFG.acts[state.act].tasks.find((t) => t.key === e.key);
      if (task) dispatchTask(task.id);
    }
  });

  window.__GAME__ = {
    getState() {
      return {
        phase: state.phase,
        act: state.act,
        points: state.points,
        unlocked: state.unlocked.slice(),
        achievements: state.achievements.slice(),
        done: { ...state.done },
        active: state.active.slice(),
        loadedModels: scene.loadedModels.slice(),
        failedModels: scene.failedModels.slice(),
        renderer: "three"
      };
    },
    start: startGame,
    skipCut: beginDialog,
    advance: advanceDialog,
    dispatch: dispatchTask
  };
}

boot().catch((err) => {
  console.error(err);
  $("loading").textContent = "场景加载失败：" + (err && err.message ? err.message : err);
});
