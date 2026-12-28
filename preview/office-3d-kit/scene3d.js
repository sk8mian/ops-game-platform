import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";

const MODEL = {
  desk: "./models/furniture/desk.glb",
  chairDesk: "./models/furniture/chairDesk.glb",
  laptop: "./models/furniture/laptop.glb",
  computerScreen: "./models/furniture/computerScreen.glb",
  computerKeyboard: "./models/furniture/computerKeyboard.glb",
  computerMouse: "./models/furniture/computerMouse.glb",
  table: "./models/furniture/table.glb",
  tableRound: "./models/furniture/tableRound.glb",
  tableCoffee: "./models/furniture/tableCoffee.glb",
  sideTable: "./models/furniture/sideTable.glb",
  loungeChair: "./models/furniture/loungeChair.glb",
  loungeSofa: "./models/furniture/loungeSofa.glb",
  kitchenCoffeeMachine: "./models/furniture/kitchenCoffeeMachine.glb",
  kitchenBar: "./models/furniture/kitchenBar.glb",
  bookcaseOpen: "./models/furniture/bookcaseOpen.glb",
  books: "./models/furniture/books.glb",
  lampRoundTable: "./models/furniture/lampRoundTable.glb",
  lampRoundFloor: "./models/furniture/lampRoundFloor.glb",
  pottedPlant: "./models/furniture/pottedPlant.glb",
  plantSmall2: "./models/furniture/plantSmall2.glb",
  rugRounded: "./models/furniture/rugRounded.glb",
  rugRectangle: "./models/furniture/rugRectangle.glb",
  wall: "./models/furniture/wall.glb",
  wallWindow: "./models/furniture/wallWindow.glb",
  floorFull: "./models/furniture/floorFull.glb",
  coatRackStanding: "./models/furniture/coatRackStanding.glb",
  cardboardBoxClosed: "./models/furniture/cardboardBoxClosed.glb",
  speakerSmall: "./models/furniture/speakerSmall.glb",
  hero: "./models/characters/character-female-a.glb",
  robot: "./models/characters/character-robot.glb",
  coworker: "./models/characters/character-male-c.glb",
  luggage: "./models/characters/item-luggage-upright.glb",
  cup: "./models/food/cup-coffee.glb",
  croissant: "./models/food/croissant.glb"
};

function roundedRect(w, d, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r);
  s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d);
  s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export class OfficeScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.loader = new GLTFLoader();
    this.cache = new Map();
    this.clock = new THREE.Clock();
    this.mixers = [];
    this.actors = [];
    this.stations = {};
    this.stationMeshes = [];
    this.labels = [];
    this.particles = [];
    this.movers = [];
    this.actIndex = 0;
    this.cut = null;
    this.loadedModels = [];
    this.failedModels = [];
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.onStation = null;
    this.ready = false;
  }

  async init() {
    const renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#f3d2aa");
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
    this.camGoal = { pos: new THREE.Vector3(6.4, 6.2, 7.2), look: new THREE.Vector3(0, 0.4, 0) };
    this.camera.position.copy(this.camGoal.pos);
    this.look = this.camGoal.look.clone();
    this.camera.lookAt(this.look);

    this.hemi = new THREE.HemisphereLight("#ffe2bf", "#c9845a", 1.15);
    this.sun = new THREE.DirectionalLight("#fff1d6", 2.35);
    this.sun.position.set(4.5, 8.5, 3.2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 28;
    this.sun.shadow.camera.left = -8;
    this.sun.shadow.camera.right = 8;
    this.sun.shadow.camera.top = 8;
    this.sun.shadow.camera.bottom = -8;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.radius = 3;
    this.rim = new THREE.DirectionalLight("#bcd7ff", 0.55);
    this.rim.position.set(-5, 3.5, -4);
    this.lampLight = new THREE.PointLight("#ffc27a", 0, 6, 1.6);
    this.scene.add(this.hemi, this.sun, this.rim, this.lampLight);

    this.root = new THREE.Group();
    this.scene.add(this.root);

    await this.preload();
    this.buildPlinth();
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.canvas.addEventListener("pointerdown", (e) => this.pick(e));
    this.ready = true;
    this.loop();
  }

  async preload() {
    const entries = Object.entries(MODEL);
    await Promise.all(entries.map(async ([key, url]) => {
      try {
        const gltf = await this.loader.loadAsync(url);
        this.cache.set(key, gltf);
        this.loadedModels.push(url);
      } catch (err) {
        this.failedModels.push(url + " " + (err && err.message ? err.message : err));
        throw err;
      }
    }));
  }

  buildPlinth() {
    const shape = roundedRect(7.4, 6.3, 0.42);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.38, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 });
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: "#e7c39a", roughness: 0.72, metalness: 0.02 });
    const plinth = new THREE.Mesh(geo, mat);
    plinth.position.y = -0.46;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    this.scene.add(plinth);
    this.plinth = plinth;

    const side = new THREE.Mesh(
      new THREE.ExtrudeGeometry(roundedRect(7.55, 6.45, 0.48), { depth: 0.16, bevelEnabled: false }),
      new THREE.MeshStandardMaterial({ color: "#c98458", roughness: 0.8 })
    );
    side.geometry.rotateX(-Math.PI / 2);
    side.position.y = -0.62;
    side.receiveShadow = true;
    this.scene.add(side);
  }

  source(key) {
    const gltf = this.cache.get(key);
    const skinned = key === "hero" || key === "robot" || key === "coworker";
    const obj = skinned ? cloneSkinned(gltf.scene) : gltf.scene.clone(true);
    obj.userData.key = key;
    obj.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        if (o.material) {
          o.material = o.material.clone();
          if (o.material.map) {
            o.material.map.colorSpace = THREE.SRGBColorSpace;
          }
          const mn = (o.material.name || "").toLowerCase();
          let modelKey = "";
          let walk = o;
          while (walk) { if (walk.userData && walk.userData.key) { modelKey = walk.userData.key; break; } walk = walk.parent; }
          if (modelKey === "floorFull") o.material.color.set("#e7c49a");
          else if (mn === "wood" || mn === "wooddark") o.material.color.set(mn === "wooddark" ? "#a86a3e" : "#c9844a");
        }
      }
    });
    return { obj, gltf, skinned };
  }

  wrap(key, opt = {}) {
    const { obj, gltf, skinned } = this.source(key);
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const center = box.getCenter(new THREE.Vector3());
    obj.position.x -= center.x;
    obj.position.z -= center.z;
    obj.position.y -= box.min.y;
    const holder = new THREE.Group();
    holder.add(obj);
    const scale = opt.scale ?? 1;
    holder.scale.setScalar(scale);
    holder.rotation.y = opt.rotY ?? 0;
    holder.position.set(opt.x ?? 0, opt.y ?? 0, opt.z ?? 0);
    holder.userData.key = key;
    if (skinned) {
      const mixer = new THREE.AnimationMixer(obj);
      const clips = gltf.animations || [];
      const actions = {};
      for (const clip of clips) actions[clip.name] = mixer.clipAction(clip);
      holder.userData.mixer = mixer;
      holder.userData.actions = actions;
      this.mixers.push(mixer);
      this.playAnim(holder, opt.anim || "idle");
    }
    return holder;
  }

  playAnim(holder, name) {
    const actions = holder.userData.actions;
    if (!actions) return;
    const next = actions[name] || actions.idle || actions.static;
    if (!next) return;
    if (holder.userData.current === next) return;
    if (holder.userData.current) holder.userData.current.fadeOut(0.15);
    next.reset().fadeIn(0.15).play();
    holder.userData.current = next;
  }

  add(parent, key, opt) {
    const node = this.wrap(key, opt);
    parent.add(node);
    return node;
  }

  clearAct() {
    for (const m of this.mixers) m.stopAllAction();
    this.mixers = [];
    this.actors = [];
    this.movers = [];
    this.stations = {};
    this.stationMeshes = [];
    this.labels = [];
    while (this.root.children.length) {
      const c = this.root.children.pop();
      c.traverse?.(() => {});
    }
    const layer = document.getElementById("labels");
    if (layer) layer.innerHTML = "";
  }

  buildShell(theme) {
    const room = new THREE.Group();
    this.root.add(room);
    const cols = 6, rows = 5;
    for (let ix = 0; ix < cols; ix++) {
      for (let iz = 0; iz < rows; iz++) {
        const x = -2.5 + ix;
        const z = -2 + iz;
        this.add(room, "floorFull", { x, z, y: -0.05 });
      }
    }
    const wallTint = theme === "night" ? "#8ea0c8" : theme === "office" ? "#f7f4ee" : "#fff6ea";
    for (let ix = 0; ix < cols; ix++) {
      const x = -2.5 + ix;
      const key = ix % 2 === 0 ? "wallWindow" : "wall";
      const w = this.add(room, key, { x, z: -2.48, rotY: 0 });
      w.traverse((o) => { if (o.isMesh && o.material && o.material.color) o.material.color.multiply(new THREE.Color(wallTint)); });
    }
    for (let iz = 0; iz < rows; iz++) {
      const z = -2 + iz;
      const key = iz % 2 === 1 ? "wallWindow" : "wall";
      this.add(room, key, { x: -2.98, z, rotY: Math.PI / 2 });
    }
    const sky = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 3.2),
      new THREE.MeshBasicMaterial({ color: theme === "night" ? "#1b2c55" : theme === "office" ? "#b9e2f7" : "#ffd7a8" })
    );
    sky.position.set(0, 1.5, -2.7);
    room.add(sky);
    const skyL = sky.clone();
    skyL.rotation.y = Math.PI / 2;
    skyL.position.set(-3.2, 1.5, 0);
    room.add(skyL);
    return room;
  }

  markStation(id, node, label) {
    node.userData.station = id;
    node.traverse((o) => { o.userData.station = id; });
    this.stations[id] = node;
    this.stationMeshes.push(node);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.025, 8, 28),
      new THREE.MeshStandardMaterial({ color: "#ffd27a", emissive: "#ffb347", emissiveIntensity: 0.8, roughness: 0.4 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.03;
    node.add(ring);
    node.userData.ring = ring;
    const el = document.createElement("div");
    el.className = "world-label";
    el.textContent = label;
    document.getElementById("labels").appendChild(el);
    this.labels.push({ el, node, id });
  }

  spawnHero(x, z, rotY = 0.6) {
    const hero = this.wrap("hero", { x, z, rotY, anim: "idle" });
    hero.userData.role = "hero";
    this.root.add(hero);
    this.hero = hero;
    return hero;
  }

  spawnAgent(def, x, z, rotY = 0.2) {
    const bot = this.wrap("robot", { x, z, rotY, anim: "idle", scale: 0.72 });
    this.recolor(bot, def.hue);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.028, 8, 28),
      new THREE.MeshStandardMaterial({ color: def.color, emissive: def.color, emissiveIntensity: 1.1, roughness: 0.35 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.025;
    bot.add(ring);
    const glow = new THREE.PointLight(def.color, 0.55, 1.6, 2);
    glow.position.y = 0.35;
    bot.add(glow);
    bot.userData.agent = def.id;
    bot.userData.home = new THREE.Vector3(x, 0, z);
    bot.userData.busy = false;
    this.root.add(bot);
    this.actors.push(bot);
    return bot;
  }

  recolor(root, hueDeg) {
    root.traverse((o) => {
      if (!o.isMesh || !o.material || !o.material.map || !o.material.map.image) return;
      const img = o.material.map.image;
      const c = document.createElement("canvas");
      c.width = img.width || 256;
      c.height = img.height || 256;
      const ctx = c.getContext("2d");
      ctx.filter = "hue-rotate(" + hueDeg + "deg) saturate(1.35)";
      ctx.drawImage(img, 0, 0);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.flipY = o.material.map.flipY;
      tex.needsUpdate = true;
      o.material.map = tex;
      o.material.needsUpdate = true;
    });
  }

  buildAct(index, agents) {
    this.actIndex = index;
    this.clearAct();
    if (index === 0) this.buildCafe(agents);
    else if (index === 1) this.buildOffice(agents);
    else this.buildNight(agents);
    this.applyMood(index);
    this.frameCamera(false);
  }

  buildCafe(agents) {
    this.buildShell("cafe");
    this.add(this.root, "rugRounded", { x: 0.2, z: 0.3, y: 0.002 });
    const bar1 = this.add(this.root, "kitchenBar", { x: -1.7, z: -1.85, rotY: 0 });
    const bar2 = this.add(this.root, "kitchenBar", { x: -1.25, z: -1.85, rotY: 0 });
    this.add(this.root, "kitchenCoffeeMachine", { x: -1.65, z: -1.82, y: 0.42, rotY: 0.2 });
    this.add(this.root, "cup", { x: -1.2, z: -1.78, y: 0.42, scale: 0.55 });
    this.add(this.root, "croissant", { x: -1.42, z: -1.7, y: 0.42, scale: 0.28 });
    this.add(this.root, "bookcaseOpen", { x: 2.15, z: -1.9, rotY: 0 });
    this.add(this.root, "pottedPlant", { x: -2.45, z: -1.7 });
    this.add(this.root, "pottedPlant", { x: 2.45, z: 1.7 });
    this.add(this.root, "loungeSofa", { x: 1.85, z: 0.15, rotY: -Math.PI / 2 });
    this.add(this.root, "cardboardBoxClosed", { x: -2.35, z: 0.4 });
    this.add(this.root, "books", { x: 2.05, z: -1.7, y: 0.28 });
    this.add(this.root, "plantSmall2", { x: 1.2, z: -2.05, scale: 1.8 });
    this.add(this.root, "lampRoundFloor", { x: 2.35, z: -0.7 });

    const table = this.add(this.root, "tableRound", { x: -0.35, z: 0.15 });
    this.add(this.root, "laptop", { x: -0.35, z: 0.05, y: 0.34, rotY: 0.4, scale: 1.45 });
    this.add(this.root, "cup", { x: -0.05, z: 0.28, y: 0.34, scale: 0.5 });
    this.add(this.root, "loungeChair", { x: -0.95, z: 0.55, rotY: 0.9 });
    this.add(this.root, "loungeChair", { x: 0.25, z: -0.45, rotY: 3.5 });

    const side = this.add(this.root, "table", { x: 0.9, z: 1.35, rotY: 0.1 });
    this.add(this.root, "luggage", { x: 0.85, z: 1.35, y: 0.33, rotY: 0.4 });
    this.add(this.root, "loungeChair", { x: 1.55, z: 1.55, rotY: -0.8 });

    const mate = this.wrap("coworker", { x: -1.55, z: 0.9, rotY: 1.2, anim: "sit" });
    this.root.add(mate);
    this.add(this.root, "loungeChair", { x: -1.55, z: 0.85, rotY: 1.2 });

    this.spawnHero(0.15, 1.15, 0.75);
    this.spawnAgent(agents[0], -0.9, 1.7, 0.7);
    this.spawnAgent(agents[1], -0.2, 1.95, 0.2);
    this.spawnAgent(agents[2], 0.5, 1.75, -0.2);

    this.markStation("cafeLaptop", table, "断网救场");
    this.markStation("cafeBag", side, "轻装赶场");
    this.heroHome = new THREE.Vector3(0.15, 0, 1.15);
  }

  buildOffice(agents) {
    this.buildShell("office");
    this.add(this.root, "rugRectangle", { x: 0, z: 0.2, y: 0.002, rotY: 0 });
    const desks = [
      { id: "deskA", x: -1.55, label: "整理纪要" },
      { id: "deskB", x: 0, label: "核对报价" },
      { id: "deskC", x: 1.55, label: "排版 PPT" }
    ];
    for (const d of desks) {
      const desk = this.add(this.root, "desk", { x: d.x, z: -0.85, rotY: 0 });
      this.add(this.root, "laptop", { x: d.x, z: -0.9, y: 0.385, rotY: 0.15, scale: 1.05 });
      this.add(this.root, "chairDesk", { x: d.x, z: -0.25, rotY: Math.PI });
      this.markStation(d.id, desk, d.label);
    }
    this.add(this.root, "computerScreen", { x: 0, z: -1.05, y: 0.385, rotY: 0 });
    this.add(this.root, "bookcaseOpen", { x: -2.35, z: -1.7 });
    this.add(this.root, "bookcaseOpen", { x: 2.3, z: -1.75 });
    this.add(this.root, "books", { x: 2.25, z: -1.55, y: 0.3 });
    this.add(this.root, "pottedPlant", { x: -2.45, z: 1.5 });
    this.add(this.root, "plantSmall2", { x: 2.4, z: 1.6, scale: 1.6 });
    this.add(this.root, "loungeSofa", { x: 2.05, z: 0.7, rotY: -Math.PI / 2 });
    this.add(this.root, "speakerSmall", { x: -2.3, z: 0.2 });
    this.add(this.root, "coatRackStanding", { x: -2.4, z: -0.6 });

    this.spawnHero(0, 1.55, 0.35);
    this.spawnAgent(agents[0], -1.15, 1.85, 0.6);
    this.spawnAgent(agents[1], 0, 2.05, 0.6);
    this.spawnAgent(agents[2], 1.15, 1.85, 0.6);
  }

  buildNight(agents) {
    this.buildShell("night");
    this.add(this.root, "rugRounded", { x: -0.2, z: 0.1, y: 0.002 });
    const desk = this.add(this.root, "desk", { x: -0.3, z: -0.6 });
    this.add(this.root, "laptop", { x: -0.35, z: -0.65, y: 0.385, rotY: 0.2 });
    this.add(this.root, "lampRoundTable", { x: 0.15, z: -0.75, y: 0.385 });
    this.add(this.root, "chairDesk", { x: -0.3, z: 0.05, rotY: Math.PI });
    this.add(this.root, "loungeSofa", { x: 1.7, z: 0.3, rotY: -Math.PI / 2 });
    this.add(this.root, "luggage", { x: 1.55, z: 1.35, rotY: 0.5 });
    this.add(this.root, "pottedPlant", { x: -2.4, z: -1.6 });
    this.add(this.root, "lampRoundFloor", { x: 2.3, z: -1.5 });
    this.add(this.root, "bookcaseOpen", { x: -2.2, z: -1.85 });
    this.add(this.root, "tableCoffee", { x: 1.5, z: 1.2 });
    this.add(this.root, "cup", { x: 1.45, z: 1.15, y: 0.23, scale: 0.5 });
    this.spawnHero(0.55, 1.2, 0.7);
    this.spawnAgent(agents[0], -0.7, 1.7, 0.3);
    this.spawnAgent(agents[1], 0.15, 1.95, 0.1);
    this.spawnAgent(agents[2], 0.95, 1.7, -0.2);
    this.markStation("nightDesk", desk, "不插电交付");
    this.lampLight.position.set(0.15, 1.15, -0.7);
  }

  applyMood(index) {
    const night = index === 2;
    document.body.classList.toggle("night", night);
    if (index === 0) {
      this.scene.background = new THREE.Color("#f4d2a8");
      this.hemi.color.set("#ffe0b8");
      this.hemi.groundColor.set("#d08958");
      this.hemi.intensity = 1.2;
      this.sun.color.set("#ffd7a4");
      this.sun.intensity = 2.4;
      this.sun.position.set(5, 7.5, 2.4);
      this.rim.color.set("#ffd0b0");
      this.rim.intensity = 0.45;
      this.lampLight.intensity = 0;
      this.renderer.toneMappingExposure = 1.08;
    } else if (index === 1) {
      this.scene.background = new THREE.Color("#d7eef8");
      this.hemi.color.set("#f4fbff");
      this.hemi.groundColor.set("#d7c2a4");
      this.hemi.intensity = 1.35;
      this.sun.color.set("#fff7ea");
      this.sun.intensity = 2.7;
      this.sun.position.set(3.2, 9, 4);
      this.rim.color.set("#cfe6ff");
      this.rim.intensity = 0.7;
      this.lampLight.intensity = 0;
      this.renderer.toneMappingExposure = 1.05;
    } else {
      this.scene.background = new THREE.Color("#0d1730");
      this.hemi.color.set("#6d84c4");
      this.hemi.groundColor.set("#1a2340");
      this.hemi.intensity = 1.15;
      this.sun.color.set("#b7c6f2");
      this.sun.intensity = 1.45;
      this.sun.position.set(-3, 6, 4);
      this.rim.color.set("#8aa4ff");
      this.rim.intensity = 0.75;
      this.lampLight.intensity = 4.6;
      this.renderer.toneMappingExposure = 1.28;
    }
  }

  frameCamera(cutscene) {
    const aspect = this.camera.aspect || 1;
    const dist = aspect < 0.75 ? 16.8 : aspect < 1.1 ? 10.4 : 8.2;
    const yaw = cutscene ? 0.95 : 0.72;
    const height = aspect < 0.75 ? 10.6 : 6.2;
    this.camGoal.pos.set(Math.sin(yaw) * dist, height, Math.cos(yaw) * dist);
    this.camGoal.look.set(0, 0.45, 0.1);
    if (aspect < 0.75) this.camGoal.look.y = 0.15;
  }

  startCutscene(duration = 3.2) {
    this.frameCamera(true);
    const end = this.camGoal.pos.clone();
    const start = end.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.7);
    start.y += 1.3;
    start.multiplyScalar(1.12);
    this.camera.position.copy(start);
    this.cut = { t: 0, duration, start, end, look: this.camGoal.look.clone() };
  }

  skipCutscene() {
    this.cut = null;
    this.frameCamera(false);
    this.camera.position.copy(this.camGoal.pos);
    this.look.copy(this.camGoal.look);
  }

  focusStation(id) {
    const node = this.stations[id];
    if (!node) return;
    const p = new THREE.Vector3();
    node.getWorldPosition(p);
    this.camGoal.look.copy(p).setY(0.5);
    const dir = this.camera.position.clone().sub(this.look).normalize();
    this.camGoal.pos.copy(p).add(dir.multiplyScalar(this.camera.aspect < 0.75 ? 7.2 : 5.6));
    this.camGoal.pos.y = Math.max(this.camGoal.pos.y, 3.4);
  }

  resetCamera() {
    this.frameCamera(false);
  }

  agentById(id) {
    return this.actors.find((a) => a.userData.agent === id);
  }

  dispatch(agentId, stationId, onDone) {
    const agent = this.agentById(agentId) || this.actors.find((a) => !a.userData.busy);
    const station = this.stations[stationId];
    if (!agent || !station) {
      onDone && onDone();
      return;
    }
    agent.userData.busy = true;
    const target = new THREE.Vector3();
    station.getWorldPosition(target);
    target.y = 0;
    target.z += 0.55;
    this.movers.push({
      agent, target, phase: "go", t: 0, onDone, stationId
    });
    this.playAnim(agent, "walk");
    this.focusStation(stationId);
  }

  burst(position, color) {
    const count = 28;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const vel = [];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = position.x;
      pos[i * 3 + 1] = position.y + 0.4;
      pos[i * 3 + 2] = position.z;
      vel.push(new THREE.Vector3((Math.random() - 0.5) * 1.8, 1.2 + Math.random() * 1.6, (Math.random() - 0.5) * 1.8));
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color, size: 0.08, transparent: true, opacity: 1, depthWrite: false });
    const pts = new THREE.Points(geo, mat);
    this.scene.add(pts);
    this.particles.push({ pts, vel, life: 0.9 });
  }

  pick(e) {
    if (!this.onStation) return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.stationMeshes, true);
    if (!hits.length) return;
    let obj = hits[0].object;
    while (obj && !obj.userData.station) obj = obj.parent;
    if (obj && obj.userData.station) this.onStation(obj.userData.station);
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (!this.cut) this.frameCamera(false);
  }

  updateLabels() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    for (const lab of this.labels) {
      const p = new THREE.Vector3();
      lab.node.getWorldPosition(p);
      p.y += 0.72;
      p.project(this.camera);
      const x = (p.x * 0.5 + 0.5) * w;
      const y = (-p.y * 0.5 + 0.5) * h;
      lab.el.style.left = x + "px";
      lab.el.style.top = y + "px";
      lab.el.style.display = p.z > 1 ? "none" : "block";
    }
  }

  setStationDone(id) {
    const lab = this.labels.find((l) => l.id === id);
    if (lab) {
      lab.el.classList.add("done");
      lab.el.textContent = "完成 · " + lab.el.textContent.replace(/^完成 · /, "");
    }
    const node = this.stations[id];
    if (node && node.userData.ring) node.userData.ring.material.color.set("#7ddea8");
  }

  loop() {
    requestAnimationFrame(() => this.loop());
    const dt = Math.min(this.clock.getDelta(), 0.25);
    for (const m of this.mixers) m.update(dt);

    if (this.cut) {
      this.cut.t += dt;
      const k = Math.min(1, this.cut.t / this.cut.duration);
      const e = 1 - Math.pow(1 - k, 3);
      this.camera.position.lerpVectors(this.cut.start, this.cut.end, e);
      this.look.copy(this.cut.look);
      if (k >= 1) this.cut = null;
    } else {
      this.camera.position.lerp(this.camGoal.pos, 1 - Math.pow(0.001, dt));
      this.look.lerp(this.camGoal.look, 1 - Math.pow(0.001, dt));
    }
    this.camera.lookAt(this.look);

    for (let i = this.movers.length - 1; i >= 0; i--) {
      const mv = this.movers[i];
      const a = mv.agent;
      if (mv.phase === "go" || mv.phase === "back") {
        const dest = mv.phase === "go" ? mv.target : a.userData.home;
        const dx = dest.x - a.position.x;
        const dz = dest.z - a.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.06) {
          if (mv.phase === "go") {
            mv.phase = "work";
            mv.t = 0;
            this.playAnim(a, "interact-right");
          } else {
            a.userData.busy = false;
            this.playAnim(a, "idle");
            this.movers.splice(i, 1);
          }
        } else {
          const sp = 1.7 * dt;
          a.position.x += (dx / dist) * Math.min(sp, dist);
          a.position.z += (dz / dist) * Math.min(sp, dist);
          a.rotation.y = Math.atan2(dx, dz);
        }
      } else if (mv.phase === "work") {
        mv.t += dt;
        a.position.y = Math.sin(mv.t * 10) * 0.03;
        if (mv.t > 1.5) {
          a.position.y = 0;
          const p = a.position.clone();
          this.burst(p, "#ffd27a");
          mv.phase = "back";
          this.playAnim(a, "walk");
          const done = mv.onDone;
          mv.onDone = null;
          done && done();
        }
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      const arr = p.pts.geometry.attributes.position.array;
      for (let k = 0; k < p.vel.length; k++) {
        p.vel[k].y -= 2.4 * dt;
        arr[k * 3] += p.vel[k].x * dt;
        arr[k * 3 + 1] += p.vel[k].y * dt;
        arr[k * 3 + 2] += p.vel[k].z * dt;
      }
      p.pts.geometry.attributes.position.needsUpdate = true;
      p.pts.material.opacity = Math.max(0, p.life / 0.9);
      if (p.life <= 0) {
        this.scene.remove(p.pts);
        this.particles.splice(i, 1);
      }
    }

    const t = this.clock.elapsedTime;
    for (const node of this.stationMeshes) {
      if (node.userData.ring) node.userData.ring.rotation.z = t * 0.8;
    }
    this.updateLabels();
    this.renderer.render(this.scene, this.camera);
  }
}

window.OfficeScene = OfficeScene;
