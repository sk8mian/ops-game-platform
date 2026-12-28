/* 《苍穹协议：过载核心 / AETHER OVERDRIVE》 3A WebGL Boss Fight Engine
 * 纯本地离线运行，依赖 window.THREE (含 EffectComposer/UnrealBloomPass/OutputPass)、window.aaaAudio、window.AaaJuice
 */
(function (root) {
  'use strict';

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // 程序化生成黑曜石科技六边形地板贴图与发光电路贴图
  function makeArenaTextures() {
    var size = 512;
    var diff = document.createElement('canvas');
    diff.width = diff.height = size;
    var ctx = diff.getContext('2d');
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, size, size);

    // 精密网格与装甲接缝
    ctx.strokeStyle = '#182438';
    ctx.lineWidth = 2;
    var step = 64;
    for (var i = 0; i <= size; i += step) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
    }
    ctx.strokeStyle = '#243652';
    ctx.lineWidth = 1;
    for (var y = 0; y < size; y += step) {
      for (var x = 0; x < size; x += step) {
        ctx.strokeRect(x + 8, y + 8, step - 16, step - 16);
      }
    }

    var emis = document.createElement('canvas');
    emis.width = emis.height = size;
    var ectx = emis.getContext('2d');
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, size, size);
    ectx.strokeStyle = '#ffffff';
    ectx.lineWidth = 2;
    for (var k = 0; k <= size; k += step) {
      ectx.beginPath(); ectx.moveTo(k, 0); ectx.lineTo(k, size); ectx.stroke();
      ectx.beginPath(); ectx.moveTo(0, k); ectx.lineTo(size, k); ectx.stroke();
    }
    ectx.fillStyle = '#ffffff';
    for (var ey = 0; ey < size; ey += step) {
      for (var ex = 0; ex < size; ex += step) {
        ectx.fillRect(ex - 2, ey - 2, 5, 5);
      }
    }

    var mapTex = new THREE.CanvasTexture(diff);
    mapTex.wrapS = mapTex.wrapT = THREE.RepeatWrapping;
    mapTex.repeat.set(6, 6);
    mapTex.colorSpace = THREE.SRGBColorSpace;

    var emisTex = new THREE.CanvasTexture(emis);
    emisTex.wrapS = emisTex.wrapT = THREE.RepeatWrapping;
    emisTex.repeat.set(6, 6);
    return { map: mapTex, emissiveMap: emisTex };
  }

  function AetherBossGame(opts) {
    this.cfg = opts.config;
    this.mountEl = opts.mountEl;
    this.ui = opts.ui;
    this.audio = root.aaaAudio;
    this.juice = new root.AaaJuice();

    this.state = 'title'; // title | playing | finishing | win | lose
    this.difficulty = this.cfg.difficulty || 'standard';
    this.quality = this.cfg.quality || 'high';
    this.time = 0;
    this.finishTimer = 0;
    this.fpsFrames = 0;
    this.fpsAccum = 0;
    this.fps = 60;

    // 阶段主题色
    this.phaseColors = {
      1: new THREE.Color('#00f0ff'), // 赛博青
      2: new THREE.Color('#ffb020'), // 琥珀金
      3: new THREE.Color('#ff2e55')  // 熔岩红
    };
    this.curColor = this.phaseColors[1].clone();
    this.targetColor = this.phaseColors[1].clone();

    // 输入状态
    this.keys = Object.create(null);
    this.mouseDown = false;
    this.touchFire = false;
    this.mouseNdc = new THREE.Vector2(0, 0);
    this.aimWorld = new THREE.Vector3(0, 0.8, 0);
    this.joy = { active: false, id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
    this.autoAim = false;

    this._initThree();
    this._buildArena();
    this._buildBoss();
    this._buildPlayer();
    this._buildParticles();
    this._initEntities();
    this._bindEvents();
    this._resetBattleState();

    this.lastTs = performance.now();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  AetherBossGame.prototype._initThree = function () {
    var w = Math.max(320, this.mountEl.clientWidth || window.innerWidth);
    var h = Math.max(420, this.mountEl.clientHeight || 600);
    var isMobile = w < 720;
    this.isMobile = isMobile;
    this.autoAim = isMobile;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#04070f');
    this.scene.fog = new THREE.Fog('#04070f', 26, 72);

    this.baseFov = isMobile ? 60 : 52;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, w / h, 0.1, 140);
    this.camera.position.set(0, 18, 22);
    this.camera.lookAt(0, 1.5, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    var maxDpr = this.quality === 'high' ? (isMobile ? 1.5 : 2) : 1.15;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;

    this.mountEl.innerHTML = '';
    this.mountEl.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    // 后处理管线：RenderPass -> UnrealBloomPass -> OutputPass
    this.useBloom = !!(THREE.EffectComposer && THREE.RenderPass && THREE.UnrealBloomPass && THREE.OutputPass);
    if (this.useBloom) {
      try {
        this.composer = new THREE.EffectComposer(this.renderer);
        this.composer.addPass(new THREE.RenderPass(this.scene, this.camera));
        var bCfg = this.cfg.bloom || { strength: 0.72, radius: 0.45, threshold: 0.42 };
        this.bloomPass = new THREE.UnrealBloomPass(
          new THREE.Vector2(w, h),
          this.quality === 'high' ? bCfg.strength : bCfg.strength * 0.55,
          bCfg.radius,
          bCfg.threshold
        );
        this.composer.addPass(this.bloomPass);
        this.composer.addPass(new THREE.OutputPass());
      } catch (e) {
        this.useBloom = false;
      }
    }

    // 灯光系统（仅使用 vendor bundle 内导出的灯光类）
    this.hemiLight = new THREE.HemisphereLight('#78c8ff', '#0c1020', 0.9);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight('#d8eeff', 1.65);
    this.dirLight.position.set(14, 26, 16);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = this.quality === 'high' ? 1024 : 512;
    this.dirLight.shadow.mapSize.height = this.quality === 'high' ? 1024 : 512;
    this.dirLight.shadow.camera.near = 4;
    this.dirLight.shadow.camera.far = 64;
    var sc = 22;
    this.dirLight.shadow.camera.left = -sc;
    this.dirLight.shadow.camera.right = sc;
    this.dirLight.shadow.camera.top = sc;
    this.dirLight.shadow.camera.bottom = -sc;
    this.scene.add(this.dirLight);

    this.bossLight = new THREE.PointLight('#00f0ff', 4.8, 32, 1.4);
    this.bossLight.position.set(0, 4.2, 0);
    this.scene.add(this.bossLight);

    this.playerLight = new THREE.PointLight('#2ef2d6', 3.5, 14, 1.5);
    this.playerLight.position.set(0, 2, 12);
    this.scene.add(this.playerLight);

    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.8);
  };

  AetherBossGame.prototype._buildArena = function () {
    this.arenaRadius = 15.6;
    var tex = makeArenaTextures();

    // 主悬浮竞技场圆台
    var floorGeo = new THREE.CylinderGeometry(this.arenaRadius, this.arenaRadius * 1.04, 1.2, 48);
    var floorMat = new THREE.MeshStandardMaterial({
      color: '#101828',
      map: tex.map,
      emissive: '#00f0ff',
      emissiveMap: tex.emissiveMap,
      emissiveIntensity: 0.28,
      metalness: 0.8,
      roughness: 0.28
    });
    this.floorMat = floorMat;
    var floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.6;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // 外圈发光能量护栏环
    var rimGeo = new THREE.TorusGeometry(this.arenaRadius + 0.15, 0.16, 12, 72);
    this.rimMat = new THREE.MeshStandardMaterial({
      color: '#00f0ff',
      emissive: '#00f0ff',
      emissiveIntensity: 1.15,
      metalness: 0.5,
      roughness: 0.2
    });
    var rim = new THREE.Mesh(rimGeo, this.rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.08;
    this.scene.add(rim);

    // 内圈战术刻度环
    var innerRing = new THREE.Mesh(
      new THREE.RingGeometry(6.8, 7.02, 64),
      new THREE.MeshBasicMaterial({ color: '#00f0ff', transparent: true, opacity: 0.26, side: THREE.DoubleSide })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.03;
    this.innerRingMat = innerRing.material;
    this.scene.add(innerRing);

    // 远景悬浮黑曜石巨构塔 + 外围轨道巨环
    this.megastructures = new THREE.Group();
    var towerMat = new THREE.MeshStandardMaterial({
      color: '#0c1322',
      metalness: 0.85,
      roughness: 0.35
    });
    var stripMat = new THREE.MeshBasicMaterial({ color: '#00f0ff' });
    this.stripMat = stripMat;
    for (var i = 0; i < 8; i++) {
      var ang = (Math.PI * 2 * i) / 8 + 0.2;
      var dist = 28 + (i % 2) * 8;
      var th = 14 + (i % 3) * 7;
      var tGrp = new THREE.Group();
      var body = new THREE.Mesh(new THREE.BoxGeometry(3.2, th, 3.2), towerMat);
      var strip = new THREE.Mesh(new THREE.BoxGeometry(0.28, th * 0.82, 3.32), stripMat);
      tGrp.add(body);
      tGrp.add(strip);
      tGrp.position.set(Math.cos(ang) * dist, th * 0.25 - 6, Math.sin(ang) * dist);
      tGrp.lookAt(0, tGrp.position.y, 0);
      this.megastructures.add(tGrp);
    }
    this.orbitalRing = new THREE.Mesh(
      new THREE.TorusGeometry(33, 0.25, 10, 96),
      new THREE.MeshBasicMaterial({ color: '#1b4b66', transparent: true, opacity: 0.5 })
    );
    this.orbitalRing.rotation.x = Math.PI / 2 + 0.22;
    this.orbitalRing.position.y = 4;
    this.megastructures.add(this.orbitalRing);
    this.scene.add(this.megastructures);

    // 深空星尘粒子
    var starCount = 520;
    var starPos = new Float32Array(starCount * 3);
    for (var s = 0; s < starCount; s++) {
      var sa = Math.random() * Math.PI * 2;
      var sr = 22 + Math.random() * 44;
      starPos[s * 3] = Math.cos(sa) * sr;
      starPos[s * 3 + 1] = -8 + Math.random() * 36;
      starPos[s * 3 + 2] = Math.sin(sa) * sr;
    }
    var starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: '#9ee8ff', size: 0.24, transparent: true, opacity: 0.72 })
    );
    this.scene.add(this.stars);
  };

  AetherBossGame.prototype._buildBoss = function () {
    this.bossGroup = new THREE.Group();
    this.bossGroup.position.set(0, 3.2, 0);
    this.scene.add(this.bossGroup);

    // 中央过载核心
    this.bossCoreMat = new THREE.MeshStandardMaterial({
      color: '#00f0ff',
      emissive: '#00f0ff',
      emissiveIntensity: 1.45,
      metalness: 0.3,
      roughness: 0.15
    });
    this.bossCore = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 1), this.bossCoreMat);
    this.bossCore.castShadow = true;
    this.bossGroup.add(this.bossCore);

    // 2 道反向高速陀螺能量环
    this.bossRingMat = new THREE.MeshStandardMaterial({
      color: '#1b283f',
      emissive: '#00f0ff',
      emissiveIntensity: 1.1,
      metalness: 0.85,
      roughness: 0.2
    });
    this.bossRingA = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.16, 12, 48), this.bossRingMat);
    this.bossRingB = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.12, 10, 48), this.bossRingMat);
    this.bossRingB.rotation.x = Math.PI / 2;
    this.bossGroup.add(this.bossRingA);
    this.bossGroup.add(this.bossRingB);

    // 4 片黑曜石机甲装甲翼（带发光线框边缘）
    this.bossArmorMat = new THREE.MeshStandardMaterial({
      color: '#151e30',
      emissive: '#002233',
      emissiveIntensity: 0.45,
      metalness: 0.88,
      roughness: 0.24
    });
    this.bossEdgeMat = new THREE.LineBasicMaterial({ color: '#00f0ff' });
    this.bossWings = [];
    for (var i = 0; i < 4; i++) {
      var wGrp = new THREE.Group();
      var ang = (Math.PI / 2) * i;
      var boxGeo = new THREE.BoxGeometry(1.3, 2.6, 0.55);
      var wing = new THREE.Mesh(boxGeo, this.bossArmorMat);
      wing.castShadow = true;
      var edges = new THREE.LineSegments(new THREE.EdgesGeometry(boxGeo), this.bossEdgeMat);
      wing.add(edges);
      wing.position.set(0, 0, 2.15);
      wGrp.rotation.y = ang;
      wGrp.add(wing);
      this.bossGroup.add(wGrp);
      this.bossWings.push({ grp: wGrp, mesh: wing, baseZ: 2.15 });
    }

    // 地面 BOSS 悬浮光晕
    var halo = new THREE.Mesh(
      new THREE.RingGeometry(2.1, 3.2, 48),
      new THREE.MeshBasicMaterial({ color: '#00f0ff', transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.05;
    this.bossHalo = halo;
    this.scene.add(halo);

    // 激光扫射光束（P2/P3 使用：双束支持 P3 交叉）
    this.lasers = [];
    for (var l = 0; l < 2; l++) {
      var lGrp = new THREE.Group();
      lGrp.visible = false;
      var warnGeo = new THREE.PlaneGeometry(0.24, 34);
      var warnMat = new THREE.MeshBasicMaterial({ color: '#ffb020', transparent: true, opacity: 0.65, side: THREE.DoubleSide });
      var warnMesh = new THREE.Mesh(warnGeo, warnMat);
      warnMesh.rotation.x = -Math.PI / 2;
      warnMesh.position.set(0, 0.14, 17);
      lGrp.add(warnMesh);

      var beamGeo = new THREE.CylinderGeometry(0.46, 0.46, 34, 12);
      var beamMat = new THREE.MeshBasicMaterial({ color: '#ff3b5c', transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending });
      var beamMesh = new THREE.Mesh(beamGeo, beamMat);
      beamMesh.rotation.x = Math.PI / 2;
      beamMesh.position.set(0, 1.0, 17);
      beamMesh.visible = false;
      lGrp.add(beamMesh);

      this.scene.add(lGrp);
      this.lasers.push({ grp: lGrp, warn: warnMesh, beam: beamMesh, angle: 0, rotSpeed: 0, state: 'idle', timer: 0 });
    }
  };

  AetherBossGame.prototype._buildPlayer = function () {
    this.playerGroup = new THREE.Group();
    this.playerGroup.position.set(0, 0.85, 11.5);
    this.scene.add(this.playerGroup);

    var hullMat = new THREE.MeshStandardMaterial({
      color: '#dceaff',
      emissive: '#103850',
      emissiveIntensity: 0.5,
      metalness: 0.82,
      roughness: 0.22
    });
    var glowMat = new THREE.MeshStandardMaterial({
      color: '#2ef2d6',
      emissive: '#2ef2d6',
      emissiveIntensity: 2.2,
      metalness: 0.2,
      roughness: 0.15
    });
    this.playerGlowMat = glowMat;

    // 机甲拦截机机身
    var nose = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.75, 4), hullMat);
    nose.rotation.x = Math.PI / 2;
    nose.rotation.z = Math.PI / 4;
    nose.castShadow = true;
    this.playerGroup.add(nose);

    var wingL = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, 0.68), hullMat);
    wingL.position.set(0, -0.05, -0.25);
    wingL.castShadow = true;
    this.playerGroup.add(wingL);

    var core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), glowMat);
    core.position.set(0, 0.22, -0.15);
    this.playerGroup.add(core);

    // 护盾/悬浮底环
    var pRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.02, 32),
      new THREE.MeshBasicMaterial({ color: '#2ef2d6', transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    pRing.rotation.x = -Math.PI / 2;
    pRing.position.y = -0.78;
    this.playerRing = pRing;
    this.playerGroup.add(pRing);

    // 冲刺残影池
    this.ghosts = [];
    for (var g = 0; g < 6; g++) {
      var gm = new THREE.Mesh(
        new THREE.ConeGeometry(0.52, 1.5, 4),
        new THREE.MeshBasicMaterial({ color: '#2ef2d6', transparent: true, opacity: 0, blending: THREE.AdditiveBlending })
      );
      gm.rotation.x = Math.PI / 2;
      gm.visible = false;
      this.scene.add(gm);
      this.ghosts.push({ mesh: gm, life: 0 });
    }
  };

  AetherBossGame.prototype._buildParticles = function () {
    // InstancedMesh 高性能 3D 爆炸与火花粒子池
    this.maxParticles = this.quality === 'high' ? 280 : 140;
    var pGeo = new THREE.OctahedronGeometry(0.18, 0);
    var pMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending });
    this.pMesh = new THREE.InstancedMesh(pGeo, pMat, this.maxParticles);
    this.pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(this.pMesh);

    this.particles = [];
    this._dummy = new THREE.Object3D();
    for (var i = 0; i < this.maxParticles; i++) {
      this.particles.push({ active: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, maxLife: 1, scale: 1 });
      this._dummy.scale.set(0, 0, 0);
      this._dummy.updateMatrix();
      this.pMesh.setMatrixAt(i, this._dummy.matrix);
      this.pMesh.setColorAt(i, new THREE.Color('#00f0ff'));
    }
    this.pMesh.instanceMatrix.needsUpdate = true;
    if (this.pMesh.instanceColor) this.pMesh.instanceColor.needsUpdate = true;
    this.pCursor = 0;
  };

  AetherBossGame.prototype._spawnBurst = function (x, y, z, colorHex, count, speed) {
    var col = new THREE.Color(colorHex || '#00f0ff');
    var n = Math.min(count || 16, 48);
    var sp = speed || 10;
    for (var i = 0; i < n; i++) {
      var idx = this.pCursor;
      this.pCursor = (this.pCursor + 1) % this.maxParticles;
      var p = this.particles[idx];
      p.active = true;
      p.pos.set(x, y, z);
      var a = Math.random() * Math.PI * 2;
      var el = (Math.random() - 0.2) * Math.PI * 0.65;
      var v = sp * (0.4 + Math.random() * 0.9);
      p.vel.set(Math.cos(a) * Math.cos(el) * v, Math.abs(Math.sin(el)) * v + 1.5, Math.sin(a) * Math.cos(el) * v);
      p.maxLife = 0.28 + Math.random() * 0.34;
      p.life = p.maxLife;
      p.scale = 0.7 + Math.random() * 1.1;
      this.pMesh.setColorAt(idx, col);
    }
    if (this.pMesh.instanceColor) this.pMesh.instanceColor.needsUpdate = true;
  };

  AetherBossGame.prototype._initEntities = function () {
    this.pBullets = [];
    this.eBullets = [];
    this.hazards = [];
    this.shockwaves = [];
    this.pylons = [];
    this.pickups = [];

    // 共享几何体与材质以减少 drawcall 开销
    this.geoPBullet = new THREE.SphereGeometry(0.24, 8, 8);
    this.matPBullet = new THREE.MeshBasicMaterial({ color: '#4affea' });
    this.geoEBullet = new THREE.OctahedronGeometry(0.38, 0);
    this.matEBullet = new THREE.MeshBasicMaterial({ color: '#ff3c66' });
    this.matHoming = new THREE.MeshBasicMaterial({ color: '#ffb020' });
    this.geoPickup = new THREE.OctahedronGeometry(0.42, 0);
    this.matPickup = new THREE.MeshBasicMaterial({ color: '#46ffb8' });
  };

  AetherBossGame.prototype._clearDynamic = function () {
    var self = this;
    function rmList(arr) {
      for (var i = 0; i < arr.length; i++) {
        if (arr[i].mesh) self.scene.remove(arr[i].mesh);
      }
      arr.length = 0;
    }
    rmList(this.pBullets);
    rmList(this.eBullets);
    rmList(this.hazards);
    rmList(this.shockwaves);
    rmList(this.pylons);
    rmList(this.pickups);
    for (var l = 0; l < this.lasers.length; l++) {
      this.lasers[l].grp.visible = false;
      this.lasers[l].state = 'idle';
    }
  };

  AetherBossGame.prototype._spawnPylons = function () {
    // 4 座能源护盾柱，击毁削减 Boss 破防条并掉落过载能量
    var dist = 10.6;
    for (var i = 0; i < 4; i++) {
      var ang = (Math.PI / 2) * i + Math.PI / 4;
      var px = Math.cos(ang) * dist;
      var pz = Math.sin(ang) * dist;
      var grp = new THREE.Group();
      var base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.82, 2.3, 6),
        new THREE.MeshStandardMaterial({ color: '#172236', metalness: 0.8, roughness: 0.25 })
      );
      base.position.y = 1.15;
      base.castShadow = true;
      var crystalMat = new THREE.MeshStandardMaterial({
        color: '#00f0ff', emissive: '#00f0ff', emissiveIntensity: 1.35, metalness: 0.2, roughness: 0.1
      });
      var crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), crystalMat);
      crystal.position.y = 2.85;
      grp.add(base);
      grp.add(crystal);
      grp.position.set(px, 0, pz);
      this.scene.add(grp);
      this.pylons.push({
        mesh: grp, crystal: crystal, crystalMat: crystalMat,
        x: px, z: pz, hp: 180, maxHp: 180, alive: true, flash: 0
      });
    }
  };

  AetherBossGame.prototype._resetBattleState = function () {
    this._clearDynamic();
    var diffMul = this.difficulty === 'hardcore' ? 1.35 : 1.0;
    var b = this.cfg.boss;
    var p = this.cfg.player;

    this.boss = {
      hp: Math.round(b.maxHp * diffMul),
      maxHp: Math.round(b.maxHp * diffMul),
      shield: b.maxShield,
      maxShield: b.maxShield,
      phase: 1,
      breakTimer: 0,
      flash: 0,
      attackCd: 1.1,
      patternIdx: 0,
      x: 0, z: 0
    };

    this.player = {
      hp: p.maxHp,
      maxHp: p.maxHp,
      x: 0, z: 11.2,
      vx: 0, vz: 0,
      dashCd: 0,
      dashTimer: 0,
      dashDirX: 0, dashDirZ: -1,
      invuln: 0,
      fireCd: 0,
      ult: 35, // 开局自带 35% 能量方便体验
      maxUlt: p.ultCost,
      temp: 42,
      maxTemp: 100,
      overheated: false,
      overheatWarnCd: 0,
      cryoBoost: 0
    };

    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.battleTime = 0;
    this.pylonRespawnCd = 0;

    this.targetColor.copy(this.phaseColors[1]);
    this.curColor.copy(this.phaseColors[1]);
    this._applyThemeColor();
    this._spawnPylons();
    this._syncHud();
  };

  AetherBossGame.prototype.start = function () {
    this.audio.unlock();
    this._resetBattleState();
    this.state = 'playing';
    this.audio.startBgm(1);
    this.audio.play('phase');
    this.ui.showBanner('PHASE 01 · 星湖极寒超频启动', '#00f0ff');
    this.ui.setScreen('playing');
  };

  AetherBossGame.prototype.setDifficulty = function (d) {
    this.difficulty = d === 'hardcore' ? 'hardcore' : 'standard';
  };

  AetherBossGame.prototype.setQuality = function (q) {
    this.quality = q === 'medium' ? 'medium' : 'high';
    var maxDpr = this.quality === 'high' ? (this.isMobile ? 1.5 : 2) : 1.15;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    if (this.bloomPass) {
      var bCfg = this.cfg.bloom || { strength: 0.72 };
      this.bloomPass.strength = this.quality === 'high' ? bCfg.strength : bCfg.strength * 0.55;
    }
  };

  AetherBossGame.prototype.triggerDash = function () {
    if (this.state !== 'playing') return;
    if (this.player.dashCd > 0) return;
    var dx = 0, dz = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) dz -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) dz += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) dx -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) dx += 1;
    if (this.joy.active) { dx = this.joy.dx; dz = this.joy.dy; }
    var len = Math.hypot(dx, dz);
    if (len < 0.1) {
      dx = this.aimWorld.x - this.player.x;
      dz = this.aimWorld.z - this.player.z;
      len = Math.hypot(dx, dz) || 1;
    }
    this.player.dashDirX = dx / len;
    this.player.dashDirZ = dz / len;
    this.player.dashTimer = 0.17;
    this.player.dashCd = this.cfg.player.dashCd;
    this.player.invuln = Math.max(this.player.invuln, this.cfg.player.dashInvuln);
    this.audio.play('dash');
    this.juice.addShake(3.5);
    this._spawnBurst(this.player.x, 0.9, this.player.z, '#2ef2d6', 12, 8);
  };

  AetherBossGame.prototype.triggerUlt = function () {
    if (this.state !== 'playing') return;
    if (this.player.ult < this.player.maxUlt) return;
    this.player.ult = 0;
    this.player.invuln = Math.max(this.player.invuln, 1.1);
    this.audio.play('ult');
    this.juice.triggerHitstop(0.055);
    this.juice.addShake(16);
    this.ui.flashScreen('#00f0ff');
    this.player.temp = Math.min(this.player.maxTemp, this.player.temp + 18);
    this.ui.showBanner('NOVA OVERDRIVE · 满血睿频过载！', '#4affea');

    // 清除全场敌方弹幕并化作粒子
    for (var i = 0; i < this.eBullets.length; i++) {
      var eb = this.eBullets[i];
      this._spawnBurst(eb.x, 0.9, eb.z, '#4affea', 5, 7);
      this.scene.remove(eb.mesh);
    }
    this.eBullets.length = 0;

    // 对 Boss 造成爆发伤害与破防
    var mult = this.boss.breakTimer > 0 ? 2.0 : 1.0;
    var dmg = Math.round(this.cfg.player.ultDamage * mult);
    this._damageBoss(dmg, true, 48);
    this._spawnBurst(this.boss.x, 3.2, this.boss.z, '#4affea', 42, 18);
  };

  AetherBossGame.prototype._damageBoss = function (amount, isCrit, shieldDmg) {
    if (this.state !== 'playing') return;
    var comboMul = 1 + Math.min(2.0, Math.floor(this.combo / 10) * 0.25);
    var breakMul = this.boss.breakTimer > 0 ? 2.0 : 1.0;
    var finalDmg = Math.round(amount * comboMul * breakMul);

    this.boss.hp = Math.max(0, this.boss.hp - finalDmg);
    this.boss.flash = 0.14;
    this.combo++;
    this.comboTimer = 3.2;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.score += finalDmg * 2;
    this.player.ult = Math.min(this.player.maxUlt, this.player.ult + (isCrit ? 3.5 : 1.4));

    if (this.boss.breakTimer <= 0 && shieldDmg > 0) {
      this.boss.shield = Math.max(0, this.boss.shield - shieldDmg);
      if (this.boss.shield <= 0) {
        this.boss.breakTimer = this.cfg.boss.breakDuration;
        this.audio.play('break');
        this.juice.triggerHitstop(0.055);
        this.juice.addShake(13);
        this.ui.showBanner('CORE BREAK · 2.0× 暴击窗口！', '#ffd84a');
        this._spawnBurst(this.boss.x, 3.2, this.boss.z, '#ffd84a', 36, 16);
      }
    }

    // 3D -> 屏幕飘字
    this._popWorldText(
      this.boss.x + (Math.random() - 0.5) * 2.4,
      4.4 + Math.random() * 1.1,
      this.boss.z,
      (isCrit || breakMul > 1 ? 'CRIT ' : '') + finalDmg,
      breakMul > 1 ? '#ffd84a' : (isCrit ? '#4affea' : '#ffffff')
    );

    if (isCrit || breakMul > 1) {
      this.audio.play('crit');
      this.juice.triggerHitstop(0.036);
      this.juice.addShake(4.2);
    } else {
      this.audio.play('hit');
    }

    // 阶段检测
    var ratio = this.boss.hp / this.boss.maxHp;
    if (this.boss.phase === 1 && ratio <= this.cfg.boss.phase2Ratio) {
      this._enterPhase(2);
    } else if (this.boss.phase === 2 && ratio <= this.cfg.boss.phase3Ratio) {
      this._enterPhase(3);
    }

    // Boss 击败慢动作终结特写
    if (this.boss.hp <= 0) {
      this.state = 'finishing';
      this.finishTimer = 1.45;
      this.audio.stopBgm();
      this.audio.play('break');
      this.audio.play('win');
      this.juice.addShake(20);
      this.ui.flashScreen('#ffffff');
      this.ui.showBanner('CORE TERMINATED · 过载核心已击破', '#4affea');
      this._spawnBurst(this.boss.x, 3.2, this.boss.z, '#4affea', 48, 20);
      this._clearDynamic();
    }
  };

  AetherBossGame.prototype._enterPhase = function (p) {
    this.boss.phase = p;
    this.targetColor.copy(this.phaseColors[p]);
    this.audio.setPhase(p);
    this.audio.play('phase');
    this.juice.triggerHitstop(0.05);
    this.juice.addShake(11);
    if (p === 2) {
      this.ui.showBanner('PHASE 02 · 琥珀过载（激光扫射 + 冲击波）', '#ffb020');
      this._spawnShockwave(0, 0, '#ffb020', 11.5);
    } else if (p === 3) {
      this.ui.showBanner('PHASE 03 · 熔岩暴走（全功率核心解放）', '#ff2e55');
      this._spawnShockwave(0, 0, '#ff2e55', 13.5);
    }
  };

  AetherBossGame.prototype._damagePlayer = function () {
    if (this.state !== 'playing' || this.player.invuln > 0) return;
    this.player.hp = Math.max(0, this.player.hp - 1);
    this.player.invuln = 1.15;
    this.combo = 0;
    this.audio.play('hurt');
    this.juice.triggerHitstop(0.048);
    this.juice.addShake(12);
    this.ui.flashScreen('#ff2e55');
    this._spawnBurst(this.player.x, 0.9, this.player.z, '#ff2e55', 18, 11);
    if (this.player.hp <= 0) {
      this.state = 'lose';
      this.audio.stopBgm();
      this.audio.play('lose');
      this._syncHud();
      this.ui.showResult(false, this._collectStats());
    }
  };

  AetherBossGame.prototype._collectStats = function () {
    var timeBonus = this.state === 'win' ? Math.max(0, Math.round((150 - this.battleTime) * 40)) : 0;
    var hpBonus = this.player.hp * 600;
    var total = this.score + timeBonus + hpBonus;
    var tier = '铜阶示例权益';
    var rewards = this.cfg.rewards || [];
    for (var i = 0; i < rewards.length; i++) {
      if (total >= rewards[i].minScore) tier = rewards[i].label;
    }
    return {
      score: total,
      maxCombo: this.maxCombo,
      duration: this.battleTime.toFixed(1),
      hpLeft: this.player.hp + '/' + this.player.maxHp,
      tier: tier
    };
  };

  AetherBossGame.prototype._spawnShockwave = function (x, z, color, speed) {
    var mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.45, 48),
      new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.22, z);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh: mesh, x: x, z: z, r: 1.0, speed: speed || 11, hit: false });
  };

  AetherBossGame.prototype._spawnHazard = function (x, z) {
    var mesh = new THREE.Mesh(
      new THREE.CircleGeometry(2.35, 32),
      new THREE.MeshBasicMaterial({ color: '#ff3b5c', transparent: true, opacity: 0.32, side: THREE.DoubleSide })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.09, z);
    this.scene.add(mesh);
    this.hazards.push({ mesh: mesh, x: x, z: z, r: 2.35, timer: 0.92 });
  };

  AetherBossGame.prototype._fireBossPattern = function () {
    var b = this.boss;
    var diffMul = this.difficulty === 'hardcore' ? 1.2 : 1.0;
    var bSpd = this.cfg.boss.bulletSpeed * diffMul * (1 + (b.phase - 1) * 0.14);
    var p = b.patternIdx++ % 4;

    if (p === 0) {
      // 环形脉冲弹幕
      var n = b.phase === 1 ? 10 : (b.phase === 2 ? 14 : 18);
      var offset = Math.random() * Math.PI * 2;
      for (var i = 0; i < n; i++) {
        var a = offset + (Math.PI * 2 * i) / n;
        var m = new THREE.Mesh(this.geoEBullet, this.matEBullet);
        m.position.set(b.x, 1.0, b.z);
        this.scene.add(m);
        this.eBullets.push({ mesh: m, x: b.x, z: b.z, vx: Math.cos(a) * bSpd, vz: Math.sin(a) * bSpd, life: 4.5, homing: false });
      }
      b.attackCd = b.phase === 3 ? 1.15 : 1.55;
    } else if (p === 1) {
      // 地面红圈预警轰炸
      var cnt = b.phase === 1 ? 3 : (b.phase === 2 ? 4 : 5);
      this._spawnHazard(this.player.x, this.player.z);
      for (var h = 1; h < cnt; h++) {
        var ha = Math.random() * Math.PI * 2;
        var hr = 4 + Math.random() * 9.5;
        this._spawnHazard(Math.cos(ha) * hr, Math.sin(ha) * hr);
      }
      b.attackCd = 1.6;
    } else if (p === 2 && b.phase >= 2) {
      // 激光扫射（P2 单束，P3 双向交叉）
      var baseAng = Math.atan2(this.player.x, this.player.z) - 0.55;
      var lCount = b.phase === 3 ? 2 : 1;
      this.audio.play('laserCharge');
      for (var li = 0; li < lCount; li++) {
        var L = this.lasers[li];
        L.angle = baseAng + li * Math.PI;
        L.rotSpeed = (b.phase === 3 ? 0.72 : 0.58) * (li % 2 === 0 ? 1 : -1);
        L.state = 'warn';
        L.timer = 0.85;
        L.grp.visible = true;
        L.warn.visible = true;
        L.beam.visible = false;
        L.grp.rotation.y = L.angle;
      }
      b.attackCd = 2.6;
    } else {
      // 追踪等离子球 + 冲击波环（P2/P3）
      var hCnt = b.phase === 1 ? 2 : (b.phase === 2 ? 3 : 4);
      for (var k = 0; k < hCnt; k++) {
        var ka = (Math.PI * 2 * k) / hCnt + this.time;
        var hm = new THREE.Mesh(this.geoEBullet, this.matHoming);
        hm.scale.setScalar(1.25);
        hm.position.set(b.x + Math.cos(ka) * 2.2, 1.0, b.z + Math.sin(ka) * 2.2);
        this.scene.add(hm);
        this.eBullets.push({ mesh: hm, x: hm.position.x, z: hm.position.z, vx: Math.cos(ka) * 5, vz: Math.sin(ka) * 5, life: 3.6, homing: true });
      }
      if (b.phase >= 2) {
        this._spawnShockwave(b.x, b.z, b.phase === 3 ? '#ff2e55' : '#ffb020', b.phase === 3 ? 13 : 10.5);
      }
      b.attackCd = b.phase === 3 ? 1.35 : 1.75;
    }
  };

  AetherBossGame.prototype._firePlayerBullet = function () {
    var tx = this.aimWorld.x, tz = this.aimWorld.z;
    // 自动索敌模式（手机端默认或按需开启）：优先最近存活能源柱，否则锁定 Boss
    if (this.autoAim) {
      var bestDist = 999;
      tx = this.boss.x; tz = this.boss.z;
      for (var i = 0; i < this.pylons.length; i++) {
        var py = this.pylons[i];
        if (!py.alive) continue;
        var d = Math.hypot(py.x - this.player.x, py.z - this.player.z);
        if (d < 8.5 && d < bestDist) { bestDist = d; tx = py.x; tz = py.z; }
      }
      this.aimWorld.set(tx, 0.85, tz);
    }
    var dx = tx - this.player.x;
    var dz = tz - this.player.z;
    var len = Math.hypot(dx, dz) || 1;
    var nx = dx / len, nz = dz / len;

    var m = new THREE.Mesh(this.geoPBullet, this.matPBullet);
    m.position.set(this.player.x + nx * 1.1, 0.9, this.player.z + nz * 1.1);
    this.scene.add(m);
    this.pBullets.push({
      mesh: m, x: m.position.x, z: m.position.z,
      vx: nx * 36, vz: nz * 36, life: 1.2
    });
    this.audio.play('shoot');
  };

  AetherBossGame.prototype._popWorldText = function (wx, wy, wz, text, color) {
    var v = new THREE.Vector3(wx, wy, wz).project(this.camera);
    if (v.z > 1) return;
    var rect = this.mountEl.getBoundingClientRect();
    var sx = (v.x * 0.5 + 0.5) * rect.width;
    var sy = (-v.y * 0.5 + 0.5) * rect.height;
    this.ui.popFloat(sx, sy, text, color);
  };

  AetherBossGame.prototype._applyThemeColor = function () {
    this.bossLight.color.copy(this.curColor);
    this.bossCoreMat.color.copy(this.curColor);
    this.bossCoreMat.emissive.copy(this.curColor);
    this.bossRingMat.emissive.copy(this.curColor);
    this.bossEdgeMat.color.copy(this.curColor);
    this.bossHalo.material.color.copy(this.curColor);
    this.floorMat.emissive.copy(this.curColor);
    this.rimMat.color.copy(this.curColor);
    this.rimMat.emissive.copy(this.curColor);
    this.innerRingMat.color.copy(this.curColor);
    this.stripMat.color.copy(this.curColor);
  };

  AetherBossGame.prototype._syncHud = function () {
    this.ui.updateHud({
      bossHp: this.boss.hp,
      bossMaxHp: this.boss.maxHp,
      bossShield: this.boss.shield,
      bossMaxShield: this.boss.maxShield,
      bossPhase: this.boss.phase,
      breakTimer: this.boss.breakTimer,
      playerHp: this.player.hp,
      playerMaxHp: this.player.maxHp,
      ultPct: Math.round((this.player.ult / this.player.maxUlt) * 100),
      dashReady: this.player.dashCd <= 0,
      score: this.score,
      combo: this.combo,
      fps: this.fps,
      temp: Math.round(this.player.temp),
      overheated: this.player.overheated,
      cryoBoost: this.player.cryoBoost
    });
  };

  AetherBossGame.prototype._stepBattle = function (dt) {
    this.battleTime += dt;
    var p = this.player;
    var b = this.boss;

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // 玩家移动与冲刺
    if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.x += p.dashDirX * this.cfg.player.dashSpeed * dt;
      p.z += p.dashDirZ * this.cfg.player.dashSpeed * dt;
      // 留下青色残影
      for (var gi = 0; gi < this.ghosts.length; gi++) {
        if (this.ghosts[gi].life <= 0) {
          var g = this.ghosts[gi];
          g.life = 0.22;
          g.mesh.visible = true;
          g.mesh.position.set(p.x, 0.85, p.z);
          g.mesh.rotation.y = this.playerGroup.rotation.y;
          g.mesh.material.opacity = 0.55;
          break;
        }
      }
    } else {
      var mx = 0, mz = 0;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) mz -= 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) mz += 1;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) mx -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) mx += 1;
      if (this.joy.active) { mx = this.joy.dx; mz = this.joy.dy; }
      var ml = Math.hypot(mx, mz);
      if (ml > 1) { mx /= ml; mz /= ml; }
      p.x += mx * this.cfg.player.moveSpeed * dt;
      p.z += mz * this.cfg.player.moveSpeed * dt;
    }

    // 限制在悬浮圆台内，且不穿进 Boss 中心
    var distFromCenter = Math.hypot(p.x, p.z);
    var maxR = this.arenaRadius - 1.1;
    if (distFromCenter > maxR) {
      p.x = (p.x / distFromCenter) * maxR;
      p.z = (p.z / distFromCenter) * maxR;
    }
    if (distFromCenter < 3.4) {
      var push = 3.4 / (distFromCenter || 0.001);
      p.x *= push; p.z *= push;
    }

    this.playerGroup.position.set(p.x, 0.85 + Math.sin(this.time * 6) * 0.08, p.z);
    this.playerLight.position.set(p.x, 2.0, p.z);

    // 桌面鼠标射线瞄准
    if (!this.autoAim) {
      this.raycaster.setFromCamera(this.mouseNdc, this.camera);
      this.raycaster.ray.intersectPlane(this.groundPlane, this.aimWorld);
    }
    var aimAngle = Math.atan2(this.aimWorld.x - p.x, this.aimWorld.z - p.z);
    this.playerGroup.rotation.y = aimAngle;
    this.playerRing.material.opacity = p.invuln > 0 ? (0.3 + Math.abs(Math.sin(this.time * 28)) * 0.7) : 0.5;

    // 核心温度模拟：连射升温，停火或击毁能源柱释放极寒冷却波降温
    if (p.cryoBoost > 0) p.cryoBoost = Math.max(0, p.cryoBoost - dt);
    if (p.overheatWarnCd > 0) p.overheatWarnCd = Math.max(0, p.overheatWarnCd - dt);
    var isFiring = (this.mouseDown || this.touchFire || this.autoAim);
    var coolRate = isFiring ? 1.8 : 6.2;
    p.temp = Math.max(36, p.temp - coolRate * dt);
    if (p.temp >= 85) {
      if (!p.overheated && p.overheatWarnCd <= 0) {
        p.overheatWarnCd = 3.5;
        this.audio.play('overheat');
        this.ui.showBanner('热警告 ≥85°C · 击毁能源柱触发极寒压温！', '#ff5b6e');
      }
      p.overheated = true;
    } else if (p.temp <= 74) {
      p.overheated = false;
    }

    // 自动/手动连射（过热降频，极寒睿频加速）
    if (p.fireCd > 0) p.fireCd -= dt;
    if (isFiring && p.fireCd <= 0) {
      this._firePlayerBullet();
      p.temp = Math.min(p.maxTemp, p.temp + 1.55);
      var rateMul = p.overheated ? 0.72 : (p.cryoBoost > 0 ? 1.22 : 1.0);
      p.fireCd = 1 / (this.cfg.player.fireRate * rateMul);
    }

    // Boss 状态与破防恢复
    if (b.breakTimer > 0) {
      b.breakTimer -= dt;
      if (b.breakTimer <= 0) {
        b.shield = b.maxShield;
      }
    } else {
      b.attackCd -= dt;
      if (b.attackCd <= 0) this._fireBossPattern();
    }

    // 更新玩家子弹
    for (var i = this.pBullets.length - 1; i >= 0; i--) {
      var pb = this.pBullets[i];
      pb.life -= dt;
      pb.x += pb.vx * dt;
      pb.z += pb.vz * dt;
      pb.mesh.position.set(pb.x, 0.9, pb.z);
      var hit = false;

      // 检测命中能源柱
      for (var pi = 0; pi < this.pylons.length; pi++) {
        var py = this.pylons[pi];
        if (!py.alive) continue;
        if (Math.hypot(pb.x - py.x, pb.z - py.z) < 1.15) {
          py.hp -= 24;
          py.flash = 0.1;
          hit = true;
          this._spawnBurst(pb.x, 1.2, pb.z, '#00f0ff', 6, 7);
          this.audio.play('hit');
          if (py.hp <= 0) {
            py.alive = false;
            py.mesh.visible = false;
            this._spawnBurst(py.x, 1.8, py.z, '#66f7ff', 28, 15);
            // 极寒冷却波：瞬间降温 35°C + 激活 4s 满血睿频 + 削减 Boss 破防条
            p.temp = Math.max(36, p.temp - 35);
            p.overheated = false;
            p.cryoBoost = 4.0;
            this.audio.play('cryo');
            this._spawnShockwave(py.x, py.z, '#66f7ff', 9.5);
            this._popWorldText(p.x, 2.5, p.z, 'CRYO -35°C · 极寒压温!', '#66f7ff');
            this.ui.showBanner('CRYO WAVE · 极寒冷却 -35°C · 满血睿频 +22%', '#66f7ff');
            this._damageBoss(95, true, 38);
            // 掉落过载能量核
            var pk = new THREE.Mesh(this.geoPickup, this.matPickup);
            pk.position.set(py.x, 0.9, py.z);
            this.scene.add(pk);
            this.pickups.push({ mesh: pk, x: py.x, z: py.z, life: 12 });
          }
          break;
        }
      }

      // 检测命中 Boss
      if (!hit && Math.hypot(pb.x - b.x, pb.z - b.z) < 2.65) {
        hit = true;
        var isCrit = Math.random() < (p.cryoBoost > 0 ? 0.38 : 0.22);
        this._spawnBurst(pb.x, 1.8 + Math.random(), pb.z, isCrit ? '#ffd84a' : '#4affea', isCrit ? 10 : 5, 9);
        this._damageBoss(isCrit ? 34 : 20, isCrit, 3.2);
      }

      if (hit || pb.life <= 0) {
        this.scene.remove(pb.mesh);
        this.pBullets.splice(i, 1);
      }
    }

    // 能源柱全部击毁后 14 秒再生
    var alivePylons = 0;
    for (var pj = 0; pj < this.pylons.length; pj++) {
      var pyl = this.pylons[pj];
      if (pyl.alive) {
        alivePylons++;
        pyl.crystal.rotation.y += dt * 2.4;
        pyl.crystal.position.y = 2.85 + Math.sin(this.time * 4 + pj) * 0.22;
        if (pyl.flash > 0) {
          pyl.flash -= dt;
          pyl.crystalMat.emissive.set('#ffffff');
        } else {
          pyl.crystalMat.emissive.copy(this.curColor);
        }
      }
    }
    if (alivePylons === 0) {
      this.pylonRespawnCd += dt;
      if (this.pylonRespawnCd > 14) {
        this.pylonRespawnCd = 0;
        for (var pk2 = 0; pk2 < this.pylons.length; pk2++) {
          this.pylons[pk2].alive = true;
          this.pylons[pk2].hp = this.pylons[pk2].maxHp;
          this.pylons[pk2].mesh.visible = true;
        }
      }
    }

    // 更新能量掉落拾取
    for (var u = this.pickups.length - 1; u >= 0; u--) {
      var item = this.pickups[u];
      item.life -= dt;
      item.mesh.rotation.y += dt * 3.5;
      var pd = Math.hypot(item.x - p.x, item.z - p.z);
      if (pd < 4.5) { // 轻磁吸
        item.x = lerp(item.x, p.x, dt * 6);
        item.z = lerp(item.z, p.z, dt * 6);
        item.mesh.position.set(item.x, 0.9, item.z);
      }
      if (pd < 1.35) {
        p.ult = Math.min(p.maxUlt, p.ult + 28);
        this.score += 300;
        this.audio.play('pickup');
        this._popWorldText(p.x, 2.2, p.z, '+28% OVERDRIVE', '#46ffb8');
        this.scene.remove(item.mesh);
        this.pickups.splice(u, 1);
      } else if (item.life <= 0) {
        this.scene.remove(item.mesh);
        this.pickups.splice(u, 1);
      }
    }

    // 更新敌方弹幕
    for (var e = this.eBullets.length - 1; e >= 0; e--) {
      var eb = this.eBullets[e];
      eb.life -= dt;
      if (eb.homing) {
        var hx = p.x - eb.x, hz = p.z - eb.z;
        var hl = Math.hypot(hx, hz) || 1;
        eb.vx = lerp(eb.vx, (hx / hl) * 8.5, dt * 2.2);
        eb.vz = lerp(eb.vz, (hz / hl) * 8.5, dt * 2.2);
      }
      eb.x += eb.vx * dt;
      eb.z += eb.vz * dt;
      eb.mesh.position.set(eb.x, 1.0, eb.z);
      eb.mesh.rotation.y += dt * 5;

      if (Math.hypot(eb.x - p.x, eb.z - p.z) < 0.95) {
        this._damagePlayer();
        this.scene.remove(eb.mesh);
        this.eBullets.splice(e, 1);
        continue;
      }
      if (eb.life <= 0 || Math.hypot(eb.x, eb.z) > this.arenaRadius + 4) {
        this.scene.remove(eb.mesh);
        this.eBullets.splice(e, 1);
      }
    }

    // 更新地面预警红圈
    for (var h = this.hazards.length - 1; h >= 0; h--) {
      var hz2 = this.hazards[h];
      hz2.timer -= dt;
      hz2.mesh.material.opacity = 0.25 + (1 - clamp(hz2.timer / 0.92, 0, 1)) * 0.65;
      if (hz2.timer <= 0) {
        this._spawnBurst(hz2.x, 0.6, hz2.z, '#ff3b5c', 18, 12);
        this.juice.addShake(4);
        if (Math.hypot(hz2.x - p.x, hz2.z - p.z) < hz2.r) {
          this._damagePlayer();
        }
        this.scene.remove(hz2.mesh);
        this.hazards.splice(h, 1);
      }
    }

    // 更新冲击波环
    for (var sw = this.shockwaves.length - 1; sw >= 0; sw--) {
      var w = this.shockwaves[sw];
      w.r += w.speed * dt;
      w.mesh.scale.setScalar(w.r);
      w.mesh.material.opacity = clamp(1 - w.r / (this.arenaRadius + 2), 0, 0.95);
      var dPlayer = Math.hypot(p.x - w.x, p.z - w.z);
      if (!w.hit && Math.abs(dPlayer - w.r * 1.1) < 0.75) {
        w.hit = true;
        this._damagePlayer();
      }
      if (w.r > this.arenaRadius + 2) {
        this.scene.remove(w.mesh);
        this.shockwaves.splice(sw, 1);
      }
    }

    // 更新激光扫射
    for (var li = 0; li < this.lasers.length; li++) {
      var L = this.lasers[li];
      if (L.state === 'idle') continue;
      L.timer -= dt;
      if (L.state === 'warn') {
        L.warn.material.opacity = 0.35 + Math.abs(Math.sin(this.time * 24)) * 0.55;
        if (L.timer <= 0) {
          L.state = 'fire';
          L.timer = 1.65;
          L.warn.visible = false;
          L.beam.visible = true;
          this.audio.play('laserFire');
          this.juice.addShake(7);
        }
      } else if (L.state === 'fire') {
        L.angle += L.rotSpeed * dt;
        L.grp.rotation.y = L.angle;
        // 射线距离检测
        var lx = Math.sin(L.angle), lz = Math.cos(L.angle);
        var proj = p.x * lx + p.z * lz;
        if (proj > 0 && proj < 30) {
          var perp = Math.abs(p.x * lz - p.z * lx);
          if (perp < 1.05) this._damagePlayer();
        }
        if (L.timer <= 0) {
          L.state = 'idle';
          L.grp.visible = false;
        }
      }
    }
  };

  AetherBossGame.prototype._updateVisuals = function (dt) {
    // 主题色平滑插值
    this.curColor.lerp(this.targetColor, clamp(dt * 3.2, 0, 1));
    this._applyThemeColor();

    // Boss 悬浮、旋转、受击白闪与破防展翼
    var rotMul = this.boss.phase === 3 ? 2.1 : (this.boss.phase === 2 ? 1.45 : 1.0);
    this.bossGroup.position.y = 3.2 + Math.sin(this.time * 2.4) * 0.32;
    this.bossCore.rotation.y += dt * 1.4 * rotMul;
    this.bossCore.rotation.x += dt * 0.8 * rotMul;
    this.bossRingA.rotation.x += dt * 1.8 * rotMul;
    this.bossRingA.rotation.y += dt * 1.2 * rotMul;
    this.bossRingB.rotation.z -= dt * 1.5 * rotMul;
    this.bossRingB.rotation.y -= dt * 0.9 * rotMul;

    var wingTargetZ = this.boss.breakTimer > 0 ? 3.25 : 2.15;
    for (var i = 0; i < this.bossWings.length; i++) {
      var w = this.bossWings[i];
      w.mesh.position.z = lerp(w.mesh.position.z, wingTargetZ, clamp(dt * 7, 0, 1));
      w.grp.rotation.y += dt * 0.55 * rotMul;
    }

    if (this.boss.flash > 0) {
      this.boss.flash -= dt;
      this.bossArmorMat.emissive.set('#ffffff');
      this.bossArmorMat.emissiveIntensity = 0.85;
    } else if (this.boss.breakTimer > 0) {
      this.bossArmorMat.emissive.set('#ffd84a');
      this.bossArmorMat.emissiveIntensity = 0.85;
    } else {
      this.bossArmorMat.emissive.copy(this.curColor);
      this.bossArmorMat.emissiveIntensity = 0.25;
    }

    // 远景轨道环与星尘微转
    this.orbitalRing.rotation.z += dt * 0.12;
    this.stars.rotation.y += dt * 0.025;

    // 残影衰减
    for (var gi = 0; gi < this.ghosts.length; gi++) {
      var g = this.ghosts[gi];
      if (g.life > 0) {
        g.life -= dt;
        g.mesh.material.opacity = clamp(g.life / 0.22, 0, 1) * 0.5;
        if (g.life <= 0) g.mesh.visible = false;
      }
    }

    // 更新 InstancedMesh 3D 粒子
    var dirty = false;
    for (var pi = 0; pi < this.maxParticles; pi++) {
      var pt = this.particles[pi];
      if (!pt.active) continue;
      dirty = true;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        this._dummy.scale.set(0, 0, 0);
        this._dummy.updateMatrix();
        this.pMesh.setMatrixAt(pi, this._dummy.matrix);
        continue;
      }
      pt.pos.addScaledVector(pt.vel, dt);
      pt.vel.multiplyScalar(0.95);
      pt.vel.y -= 9.5 * dt;
      if (pt.pos.y < 0.1) { pt.pos.y = 0.1; pt.vel.y *= -0.4; }
      var sc = pt.scale * (pt.life / pt.maxLife);
      this._dummy.position.copy(pt.pos);
      this._dummy.scale.setScalar(sc);
      this._dummy.rotation.set(pt.life * 6, pt.life * 4, 0);
      this._dummy.updateMatrix();
      this.pMesh.setMatrixAt(pi, this._dummy.matrix);
    }
    if (dirty) this.pMesh.instanceMatrix.needsUpdate = true;

    // 相机控制：标题环绕镜头 vs 实战动态跟踪 + FOV 冲刺拉伸 + 方向震屏
    var targetFov = this.baseFov + (this.player.dashTimer > 0 ? 7.5 : 0);
    this.camera.fov = lerp(this.camera.fov, targetFov, clamp(dt * 10, 0, 1));
    this.camera.updateProjectionMatrix();

    if (this.state === 'title') {
      var ca = this.time * 0.28;
      this.camera.position.set(Math.sin(ca) * 21, 10.5 + Math.sin(this.time * 0.5) * 1.4, Math.cos(ca) * 21);
      this.camera.lookAt(0, 2.8, 0);
    } else if (this.state === 'finishing') {
      var fa = this.time * 1.4;
      this.camera.position.set(Math.sin(fa) * 12, 7.5, Math.cos(fa) * 12);
      this.camera.lookAt(0, 3.0, 0);
    } else {
      var camY = this.isMobile ? 21.5 : 17.5;
      var camZ = this.isMobile ? 20.5 : 17.5;
      var tx = this.player.x * 0.36 + this.juice.shakeX * 0.045;
      var tz = this.player.z * 0.32 + camZ + this.juice.shakeY * 0.045;
      this.camera.position.x = lerp(this.camera.position.x, tx, clamp(dt * 6.5, 0, 1));
      this.camera.position.y = lerp(this.camera.position.y, camY + this.juice.shakeY * 0.03, clamp(dt * 6.5, 0, 1));
      this.camera.position.z = lerp(this.camera.position.z, tz, clamp(dt * 6.5, 0, 1));
      this.camera.lookAt(this.player.x * 0.16, 1.5, this.player.z * 0.14);
    }
  };

  AetherBossGame.prototype._loop = function (now) {
    requestAnimationFrame(this._loop);
    var rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;

    this.fpsFrames++;
    this.fpsAccum += rawDt;
    if (this.fpsAccum >= 0.5) {
      this.fps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsFrames = 0;
      this.fpsAccum = 0;
    }

    var inHitstop = this.juice.update(rawDt);
    var timeScale = this.state === 'finishing' ? 0.18 : 1.0;
    var dt = rawDt * timeScale;
    this.time += dt;

    if (this.state === 'playing' && !inHitstop) {
      this._stepBattle(dt);
    } else if (this.state === 'finishing') {
      this.finishTimer -= rawDt;
      if (Math.random() < 0.32) {
        this._spawnBurst(
          (Math.random() - 0.5) * 3.2, 2.2 + Math.random() * 2.4, (Math.random() - 0.5) * 3.2,
          '#4affea', 12, 14
        );
      }
      if (this.finishTimer <= 0) {
        this.state = 'win';
        this.ui.showResult(true, this._collectStats());
      }
    }

    this._updateVisuals(dt);
    if (this.state === 'playing') this._syncHud();

    if (this.useBloom && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  };

  AetherBossGame.prototype._bindEvents = function () {
    var self = this;
    window.addEventListener('resize', function () {
      var w = Math.max(320, self.mountEl.clientWidth || window.innerWidth);
      var h = Math.max(420, self.mountEl.clientHeight || 600);
      self.isMobile = w < 720;
      self.camera.aspect = w / h;
      self.baseFov = self.isMobile ? 60 : 52;
      self.camera.updateProjectionMatrix();
      self.renderer.setSize(w, h);
      if (self.composer) self.composer.setSize(w, h);
    });

    window.addEventListener('keydown', function (e) {
      self.keys[e.code] = true;
      if (e.code === 'Space') { e.preventDefault(); self.triggerDash(); }
      if (e.code === 'KeyQ') { e.preventDefault(); self.triggerUlt(); }
    });
    window.addEventListener('keyup', function (e) {
      self.keys[e.code] = false;
    });

    var dom = this.renderer.domElement;
    dom.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      self.autoAim = false;
      var r = dom.getBoundingClientRect();
      self.mouseNdc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      self.mouseNdc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    });
    dom.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      self.audio.unlock();
      if (e.button === 2) { self.triggerUlt(); return; }
      self.mouseDown = true;
    });
    window.addEventListener('pointerup', function () { self.mouseDown = false; });
    dom.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  };

  root.AetherBossGame = AetherBossGame;
})(window);
