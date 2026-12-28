'use strict';
/* Entire environment is a lit 3D model. Canvas is only used for emissive UI textures and particle sprites. */
window.OfficeWorld = class OfficeWorld {
  constructor(host){
    this.host=host;this.act=-1;this.mode='title';this.clock=0;this.elapsed=0;this.progress=0;this.active=[];this.effects=[];this.people=[];this.steam=[];this.materials=new Map();this.geometries=new Map();this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.scene=new THREE.Scene();this.scene.background=null; // Transparent WebGL over the act's full-page sky.
    this.camera=new THREE.PerspectiveCamera(35,1,.1,90);
    try{this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});}catch(e){document.getElementById('renderFallback').classList.remove('hidden');this.failed=true;return;}
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=.88;host.appendChild(this.renderer.domElement);
    this.camera.position.set(9.5,9.5,12.7);
    // A procedural 3D light studio gives metal and glass soft reflections.
    const studio=new THREE.Scene();studio.background=new THREE.Color('#536d7a');
    for(const [x,y,z,w,h] of [[0,8,0,10,8],[-7,3,0,7,6],[5,3,5,6,5]]){const card=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:'#fff8e4',side:THREE.DoubleSide}));card.position.set(x,y,z);card.lookAt(0,0,0);studio.add(card);}
    const pmrem=new THREE.PMREMGenerator(this.renderer);this.environmentTarget=pmrem.fromScene(studio,.08,.1,40);this.scene.environment=this.environmentTarget.texture;pmrem.dispose();studio.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    this.hemi=new THREE.HemisphereLight('#fff7de','#6d7d69',2.3);this.scene.add(this.hemi);
    this.sun=new THREE.DirectionalLight('#ffe4a5',4.3);this.sun.position.set(-3,9,4);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);Object.assign(this.sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.5,far:30});this.sun.shadow.normalBias=.035;this.sun.shadow.bias=-.0004;this.sun.shadow.radius=3;this.sun.target.position.set(0,0,0);this.scene.add(this.sun,this.sun.target);
    this.fill=new THREE.DirectionalLight('#c7e8ff',1.5);this.fill.position.set(8,5,6);this.scene.add(this.fill);
    const ground=this.mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.24}),this.scene,0,-.96,0);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
    this.glowTexture=this.makeGlow();this.setAct(0);
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(host);this.resize();
  }
  mat(color,roughness=.65,metalness=0,extra={}){const key=JSON.stringify([color,roughness,metalness,extra]);if(!this.materials.has(key))this.materials.set(key,new THREE.MeshStandardMaterial({color,roughness,metalness,envMapIntensity:.32,...extra}));return this.materials.get(key);}
  mesh(geo,mat,parent,x=0,y=0,z=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  box(w,h,d,r,color,parent,x=0,y=0,z=0,metal=0){r=Math.min(r,w*.45,h*.45,d*.45);const key=[w,h,d,r].join(',');let geo=this.geometries.get(key);if(!geo){const a=w/2-r,b=h/2-r;const s=new THREE.Shape();s.moveTo(-a,-b-r);s.lineTo(a,-b-r);s.quadraticCurveTo(a+r,-b-r,a+r,-b);s.lineTo(a+r,b);s.quadraticCurveTo(a+r,b+r,a,b+r);s.lineTo(-a,b+r);s.quadraticCurveTo(-a-r,b+r,-a-r,b);s.lineTo(-a-r,-b);s.quadraticCurveTo(-a-r,-b-r,-a,-b-r);geo=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:r,bevelThickness:r,curveSegments:4});geo.translate(0,0,-d/2+r);geo.computeVertexNormals();this.geometries.set(key,geo);}const m=this.mesh(geo,typeof color==='string'||typeof color==='number'?this.mat(color,.55,metal):color,parent,x,y,z);if(m.material.transparent)m.castShadow=false;return m;}
  ball(rx,ry,rz,color,parent,x,y,z){const geo=this.geometries.get('sphere')||new THREE.SphereGeometry(1,20,14);this.geometries.set('sphere',geo);const m=this.mesh(geo,typeof color==='object'?color:this.mat(color),parent,x,y,z);m.scale.set(rx,ry,rz);return m;}
  cylinder(rt,rb,h,color,parent,x,y,z){const key=['c',rt,rb,h].join(',');if(!this.geometries.has(key))this.geometries.set(key,new THREE.CylinderGeometry(rt,rb,h,24));return this.mesh(this.geometries.get(key),typeof color==='object'?color:this.mat(color),parent,x,y,z);}
  rod(a,b,r,color,parent){const v1=new THREE.Vector3(...a),v2=new THREE.Vector3(...b);const m=this.cylinder(r,r,v1.distanceTo(v2),color,parent,...v1.clone().add(v2).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v2.sub(v1).normalize());return m;}
  torus(rad,tube,color,parent,x,y,z){return this.mesh(new THREE.TorusGeometry(rad,tube,8,32),typeof color==='object'?color:this.mat(color),parent,x,y,z);}
  makeGlow(){const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.2,'rgba(255,255,255,.65)');g.addColorStop(.55,'rgba(255,255,255,.13)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
  glow(color,size,parent,x,y,z,opacity=.6){const m=new THREE.SpriteMaterial({map:this.glowTexture,color,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false});const s=new THREE.Sprite(m);s.position.set(x,y,z);s.scale.set(size,size,size);parent.add(s);return s;}
  uiTexture(type,color='#75b9b8'){
    const c=document.createElement('canvas');c.width=512;c.height=320;const q=c.getContext('2d');q.clearRect(0,0,512,320);
    q.fillStyle=type==='sign'?'#325b4f':'#183b41';q.beginPath();q.roundRect(0,0,512,320,28);q.fill();
    if(type==='sign'){q.strokeStyle='#d2c99c';q.lineWidth=3;q.strokeRect(20,20,472,280);q.fillStyle='#f6e9bc';q.font='24px sans-serif';q.textAlign='center';q.fillText('A LITTLE PAUSE',256,80);q.font='bold 65px serif';q.fillText('MORNING',256,163);q.font='22px sans-serif';q.fillText('COFFEE  &  IDEAS',256,228);return new THREE.CanvasTexture(c);}
    q.fillStyle='#35565a';q.beginPath();q.roundRect(20,18,472,33,10);q.fill();[color,'#eac080','#b6d1a8'].forEach((v,i)=>{q.fillStyle=v;q.beginPath();q.arc(38+i*19,35,5,0,Math.PI*2);q.fill();});
    q.fillStyle='#ecf7eb';q.font='bold 27px sans-serif';q.fillText(type==='screen'?'A little team. Big ideas.':type==='meeting'?'PROJECT / 2027':'LOCAL AI / READY',28,96);
    if(type==='meeting'){for(let i=0;i<7;i++){q.fillStyle=i===5?'#f0c47b':'#7eaaa4';q.beginPath();q.roundRect(33+i*64,238-(i%3*23+45),33,i%3*23+45,6);q.fill();}q.fillStyle='#b0d1c4';q.font='18px sans-serif';q.fillText('PLAN  /  CREATE  /  DELIVER',28,282);}
    else{for(let i=0;i<3;i++){q.fillStyle=['#6aabcf','#d5a16e','#82b6a1'][i];q.beginPath();q.roundRect(28+i*159,121,139,142,13);q.fill();q.fillStyle='#1f4447';q.beginPath();q.roundRect(57+i*159,151,80,43,17);q.fill();q.fillStyle='#e9f6e8';q.fillRect(77+i*159,166,7,13);q.fillRect(110+i*159,166,7,13);q.font='bold 17px sans-serif';q.fillText(['COPY','SLIDES','DATA'][i],56+i*159,234);}q.fillStyle='#8ebfa8';q.font='15px sans-serif';q.fillText('●  ON DEVICE     •     ALL SYSTEMS GO',29,297);}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
  }
  panel(tex,w,h,parent,x,y,z){const m=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,transparent:true});const p=this.mesh(new THREE.PlaneGeometry(w,h),m,parent,x,y,z);p.castShadow=false;return p;}
  setAct(index){if(this.failed)return;if(this.act===index)return;this.act=index;if(this.room){this.scene.remove(this.room);this.disposeRoom(this.room);}this.people=[];this.steam=[];this.effects.forEach(p=>{this.scene.remove(p);p.material.dispose();});this.effects=[];
    this.room=new THREE.Group();this.scene.add(this.room);this.room.rotation.y=-.06;
    this.createBase(index);
    if(index===0)this.cafe();else if(index===1)this.meeting();else this.cabin();
    this.hero=this.person(false);this.hero.position.set(-.15,0,.05);this.room.add(this.hero);
    this.laptop=this.createLaptop();this.laptop.position.set(.28,1.32,1.17);this.laptop.rotation.y=-.09;this.room.add(this.laptop);
    if(index===2){this.hero.position.set(-.28,0,-.02);this.laptop.position.set(.3,1.31,1.12);}
    this.robots=['#168dff','#ff841f','#16cf8b'].map((c,i)=>this.robot(c,i));
    this.holos=[];for(let i=0;i<3;i++){const p=this.panel(this.uiTexture('task'),.95,.59,this.room,1.7+(i-1)*1.2,2.5,-.3);p.material.opacity=.82;p.rotation.y=-.15;p.visible=false;this.holos.push(p);}
    this.sun.color.set(['#ffd078','#fff0cf','#a6bdff'][index]);this.sun.intensity=[2.65,3.1,.38][index];this.sun.position.set(...[[-3,7,-5],[-6,8,-4],[0,7,3]][index]);
    this.hemi.color.set(index===2?'#658bea':'#c9e8ff');this.hemi.groundColor.set(index===2?'#0a122c':'#66513c');this.hemi.intensity=[.82,.95,.48][index];
    this.fill.color.set(index===2?'#548eff':'#b8e3ff');this.fill.intensity=[.65,.8,.48][index];this.renderer.toneMappingExposure=index===2?.88:.86;
    this.atmosphere(index);
    this.mode='title';this.elapsed=0;this.resize();
  }
  disposeRoom(room){const cachedGeo=new Set(this.geometries.values()),cachedMat=new Set(this.materials.values()),released=new Set();room.traverse(o=>{if(o.geometry&&!cachedGeo.has(o.geometry)&&!released.has(o.geometry)){o.geometry.dispose();released.add(o.geometry);}if(o.material&&!cachedMat.has(o.material)&&!released.has(o.material)){if(o.material.map&&o.material.map!==this.glowTexture)o.material.map.dispose();o.material.dispose();released.add(o.material);}if(o.isInstancedMesh)o.dispose();});}
  createBase(index){const g=this.room;
    // Layered, bevelled plinth: a dark sidewall, bright rim and recessed foot.
    this.box(9.6,.65,7,.16,['#805333','#37616b','#10203e'][index],g,0,-.34,0);
    this.box(9.35,.12,6.8,.045,['#e7ab58','#c3d8d8','#406391'][index],g,0,.02,0);
    this.box(9.18,.18,6.6,.08,['#493626','#224753','#080f25'][index],g,0,-.74,0);
    for(let i=0;i<17;i++)this.box(.53,.032,6.5,.012,index===0?['#b97b3d','#cd934c','#c18942'][i%3]:index===1?(i%2?'#9bb4b7':'#aec4c4'):(i%2?'#233754':'#1e304c'),g,-4.48+i*.56,.085,0);
    this.box(2.5,.21,.025,.025,index===2?'#517aaa':'#c1934d',g,2.7,-.3,3.52,.45);
    for(let i=0;i<3;i++)this.ball(.035,.035,.018,this.mat(['#168dff','#ff841f','#16cf8b'][i],.4,0,{emissive:['#168dff','#ff841f','#16cf8b'][i],emissiveIntensity:.8}),g,-3.65+i*.2,-.3,3.52);
    const shadow=new THREE.Mesh(new THREE.PlaneGeometry(14,11),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vUv; void main(){vec2 p=(vUv-.5)*2.; float a=exp(-4.*dot(p,p))*.52;gl_FragColor=vec4(.015,.025,.045,a);}'}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-.945;g.add(shadow);
  }
  atmosphere(index){const g=this.room;
    if(index<2){
      // Distant skyline and stylized clouds, all local geometry.
      for(let i=0;i<10;i++){const h=.6+(i*7%6)*.25;this.box(.85,h,.7,.03,index===0?'#829e91':'#5186a6',g,-5+i*1.1,h/2,-6.4-(i%2)*.4);}
      for(let i=0;i<4;i++){const cloud=new THREE.Group();g.add(cloud);cloud.position.set(-5+i*3.2,4.4+(i%2)*.35,-7.5);for(let j=0;j<3;j++)this.ball(.55,.12+j*.035,.15,new THREE.MeshBasicMaterial({color:index===0?'#ffe8b5':'#d6f3ff',transparent:true,opacity:.64}),cloud,j*.42,Math.sin(j)*.07,0);}
    }else{
      for(let i=0;i<38;i++){const star=this.glow(i%4?'#9fc6ff':'#ffc78b',i%5?.065:.13,g,-7+(i*7.31%14),2.5+(i*1.71%5),-6-(i%4),.8);star.userData.star=true;}
    }
  }
  plant(parent,x,z,scale=1){const g=new THREE.Group();g.position.set(x,.1,z);g.scale.setScalar(scale);parent.add(g);this.cylinder(.32,.23,.52,'#d3a17e',g,0,.26,0);this.torus(.30,.035,'#e4c0a0',g,0,.52,0).rotation.x=Math.PI/2;this.cylinder(.27,.27,.02,'#5a5942',g,0,.52,0);for(let i=0;i<9;i++){const a=i*2.4;const h=.7+(i%3)*.23;this.rod([0,.5,0],[Math.sin(a)*.28,h,Math.cos(a)*.28],.02,'#6c7d45',g);const leaf=this.ball(.13,.34,.065,['#246b42','#448b44','#7aad48'][i%3],g,Math.sin(a)*.37,h+.17,Math.cos(a)*.37);leaf.rotation.set(Math.cos(a)*.7,a,Math.sin(a)*.65);}return g;}
  chair(parent,x,z,color='#76978a',rot=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;parent.add(g);this.box(.85,.17,.85,.14,color,g,0,.7,0);this.box(.87,.83,.17,.17,color,g,0,1.12,-.38);for(const a of [-1,1])for(const b of [-1,1])this.rod([a*.3,.65,b*.3],[a*.37,.12,b*.37],.045,'#8b7152',g);return g;}
  table(parent,x,z,w=3,d=1.5,color='#bc9365',h=1.24){const g=new THREE.Group();parent.add(g);g.position.set(x,0,z);this.box(w,.15,d,.1,color,g,0,h,0);for(const a of [-1,1])for(const b of [-1,1])this.rod([a*(w/2-.22),h-.1,b*(d/2-.22)],[a*(w/2-.15),.13,b*(d/2-.15)],.055,'#776d55',g);return g;}
  cup(parent,x,y,z){this.cylinder(.14,.105,.23,'#f9f0d9',parent,x,y+.12,z);this.cylinder(.115,.115,.01,'#78513a',parent,x,y+.24,z);const handle=this.torus(.075,.022,'#f3e6cd',parent,x+.15,y+.13,z);this.cylinder(.21,.19,.028,'#e9dfc8',parent,x,y+.012,z);for(let i=0;i<4;i++){const s=this.glow('#fff1d9',.17,parent,x,y+.35+i*.12,z,.16);this.steam.push({obj:s,x,y:y+.26,z,offset:i/4});}return handle;}
  cafe(){const g=this.room;
    this.box(.18,3.6,6.7,.06,'#356b5e',g,-4.65,1.88,0);
    this.box(9.4,.6,.18,.04,'#678675',g,0,.39,-3.3);
    this.box(9.4,.22,.3,.06,'#416c57',g,0,3.77,-3.3);
    // Two tall glazed openings with actual mullions casting shadows.
    for(const x of [-3.15,-.15,2.8]){this.box(.15,3.45,.2,.03,'#e5d8b8',g,x,2.0,-3.25);}
    const glass=this.mat('#8ce0dd',.1,.3,{transparent:true,opacity:.12,depthWrite:false});
    for(const x of [-1.65,1.35]){this.box(2.8,2.9,.03,.01,glass,g,x,2.1,-3.3);this.box(2.85,.065,.13,.02,'#e5d8b8',g,x,2.15,-3.19);this.box(.07,2.95,.13,.02,'#e5d8b8',g,x,2.12,-3.19);this.box(2.9,.12,.4,.03,'#efe4ca',g,x,.63,-3.08);}
    for(let i=0;i<11;i++){const height=.8+(i*7%9)*.14;this.box(.6,height,.5,.02,i%2?'#588b7f':'#84a791',g,-4+i*.8,height/2+.3,-4.2-(i%3)*.25);}
    // Cafe counter, machine, stacked cups, pastries and menu.
    this.box(2.1,1.1,.93,.08,'#267b68',g,3.22,.65,-2.05);this.box(2.25,.14,1.05,.07,'#e7ddc5',g,3.22,1.24,-2.05);
    for(let i=0;i<10;i++)this.box(.055,.78,.025,.009,'#68ac89',g,2.3+i*.2,.69,-1.57);
    this.box(.89,.64,.5,.09,'#47675e',g,3.5,1.63,-2.12,.35);this.box(.95,.09,.6,.025,'#c7c6b3',g,3.5,1.34,-2.02,.7);this.box(.65,.2,.1,.03,'#243e39',g,3.5,1.69,-1.85);for(let i=0;i<2;i++){this.cylinder(.045,.045,.17,'#bcbfaf',g,3.32+i*.32,1.48,-1.82);this.cup(g,3.31+i*.33,1.39,-1.73);}
    this.cylinder(.12,.12,.17,'#efddbd',g,2.62,1.42,-2.07);this.cylinder(.12,.12,.17,'#efddbd',g,2.62,1.57,-2.07);this.cylinder(.12,.12,.17,'#efddbd',g,2.62,1.72,-2.07);
    const sign=this.panel(this.uiTexture('sign'),1.4,.87,g,-4.52,2.54,-.8);sign.rotation.y=Math.PI/2;
    this.box(.24,.12,2.25,.04,'#dbc7a3',g,-4.43,1.65,-.8);
    this.table(g,.2,1.15,3.15,1.6);this.chair(g,-.12,.05,'#8b9b70');this.chair(g,-1.1,2.65,'#b88c68',Math.PI);
    this.cup(g,1.25,1.34,1.62);this.box(.51,.035,.65,.025,'#e3d5b3',g,-.94,1.36,1.38).rotation.y=-.15;this.box(.045,.025,.45,.01,'#a67750',g,-.89,1.4,1.36).rotation.y=.3;
    this.plant(g,-3.65,-2.4,1.28);this.plant(g,3.8,2.3,1.15);this.plant(g,-4.05,.7,.66);
    const small=this.table(g,-2.85,1.6,1.1,1,'#c6a377',.86);this.cup(g,-2.85,.97,1.6);this.chair(g,-3.55,2.45,'#b29f77',.5);
    // Messenger bag beside the protagonist.
    this.bag=new THREE.Group();g.add(this.bag);this.bag.position.set(-1.25,.42,.15);this.box(.65,.55,.27,.1,'#a87351',this.bag);this.torus(.21,.028,'#785642',this.bag,0,.32,0);this.box(.12,.11,.035,.015,'#d4b677',this.bag,0,0,.15,.5);
    for(const x of [-1.7,1.6]){this.rod([x,3.9,-.6],[x,3.25,-.6],.018,'#645e48',g);this.cylinder(.13,.38,.25,'#e3ba6b',g,x,3.15,-.6);this.ball(.29,.06,.29,this.mat('#fff0bd',.4,0,{emissive:'#ffd884',emissiveIntensity:1}),g,x,3.02,-.6);const l=new THREE.PointLight('#ffd995',6,4,2);l.position.set(x,2.9,-.6);g.add(l);}
    const npc=this.person(true);npc.scale.setScalar(.78);npc.position.set(2.6,0,-.5);npc.rotation.y=-.45;g.add(npc);
    // Faint warm shafts through the window. Window frames also cast real shadows.
    this.windowLight(g,'#ffce69',.34);this.glow('#ffd06b',3.7,g,-2.7,3.05,-3.6,.42);
  }
  windowLight(g,color,opacity){const m=new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide});for(let i=0;i<3;i++)for(let j=0;j<2;j++){const ray=this.mesh(new THREE.PlaneGeometry(1.05,1.65),m,g,-2.6+i*1.35+j*.45,.116,-1.8+j*1.9);ray.rotation.set(-Math.PI/2,0,-.26);ray.castShadow=false;}}
  meeting(){const g=this.room;
    this.box(.16,3.75,6.6,.05,'#5896a3',g,-4.65,1.94,0);
    const glass=this.mat('#79d6ec',.06,.55,{transparent:true,opacity:.12,depthWrite:false});
    this.box(9.4,3.6,.04,.01,glass,g,0,1.94,-3.3);
    this.windowLight(g,'#fff0ad',.23);
    const glint=new THREE.MeshBasicMaterial({color:'#c4f4ff',transparent:true,opacity:.45,depthWrite:false});
    for(const x of [-3.5,-1.25,1,3.25]){const streak=this.mesh(new THREE.PlaneGeometry(.09,2.8),glint,g,x,2,-3.19);streak.rotation.z=-.2;streak.castShadow=false;const wide=this.mesh(new THREE.PlaneGeometry(.28,2.8),glint,g,x+.28,2,-3.2);wide.rotation.z=-.2;wide.material=glint.clone();wide.material.opacity=.12;wide.castShadow=false;}

    this.box(9.45,.14,.22,.025,'#387b8c',g,0,3.78,-3.3,.4);
    for(let i=0;i<5;i++)this.box(.065,3.7,.12,.02,'#659caa',g,-4.5+i*2.25,1.9,-3.25,.4);
    this.box(9.4,.04,.1,.01,'#b2c7be',g,0,1.15,-3.25);
    for(let i=0;i<15;i++){const h=1.2+(i*11%13)*.16;const x=-5+i*.72;this.box(.52,h,.65,.025,i%2?'#3c7e9d':'#649ab1',g,x,h/2,-4.2-(i%3)*.25);for(let j=0;j<4;j++)this.box(.34,.035,.01,.006,'#dce8dd',g,x,.4+j*.4,-3.86-(i%3)*.25);}
    const screenG=new THREE.Group();g.add(screenG);screenG.position.set(-4.48,2.24,-.6);screenG.rotation.y=Math.PI/2;this.box(2.65,1.62,.1,.08,'#344e4e',screenG);this.panel(this.uiTexture('meeting'),2.48,1.45,screenG,0,0,.06);this.box(1.5,.09,.13,.025,'#738c86',screenG,0,-.92,0);
    this.table(g,.45,.55,5.9,2.5,'#e5d6b8');this.chair(g,-.15,-.3,'#248c8a');
    for(const x of [-1.7,1.9,2.9]){this.chair(g,x,2.35,'#267f82',Math.PI);if(x!==2.9)this.chair(g,x,-1.35,'#267f82');}
    this.cup(g,1.5,1.34,1.3);this.box(.65,.03,.8,.02,'#f9f2db',g,-1.65,1.34,.5).rotation.y=.2;
    for(let i=0;i<3;i++)this.cylinder(.09,.09,.35,this.mat('#a5c9cc',.1,.1,{transparent:true,opacity:.65}),g,2.4-i*1.3,1.5,-.15);
    this.plant(g,3.9,-2.3,1.3);this.plant(g,-3.7,2.3,1);
    const npc=this.person(true);npc.position.set(2.45,0,-.95);npc.rotation.y=-.3;g.add(npc);
    // A deliberately bulky anonymous computer for the colleague.
    const old=new THREE.Group();old.position.set(2.2,1.35,.25);old.rotation.y=-.35;g.add(old);this.box(.95,.17,.65,.04,'#646b70',old);this.box(.96,.67,.14,.04,'#5b6268',old,0,.38,-.25);this.box(.81,.52,.01,.02,'#99b7b3',old,0,.39,-.17);for(let i=0;i<7;i++)this.box(.04,.07,.015,.005,'#343b41',old,-.33+i*.11,.03,.335);
    this.fan=this.torus(.22,.02,this.mat('#c1c6b1',.9,0,{transparent:true,opacity:.5}),g,3.1,1.65,.5);this.fan.rotation.y=.4;
    for(const x of [-2,2]){this.box(2.7,.08,.32,.04,'#66867e',g,x,3.85,.2);this.box(2.5,.025,.24,.01,this.mat('#fff8de',.4,0,{emissive:'#fff4d4',emissiveIntensity:1.2}),g,x,3.8,.2);}
  }
  cabin(){const g=this.room;
    this.box(9.35,3.8,.22,.15,'#172b50',g,0,1.98,-3.28);
    this.box(.16,3.8,6.55,.08,'#203c63',g,-4.65,1.98,0);
    this.box(9.4,.23,.7,.11,'#29436a',g,0,3.78,-3.02);
    for(const x of [-3.05,0,3.05]){
      this.box(1.48,2.04,.23,.35,'#6a85a5',g,x,2.15,-3.09);
      this.box(1.17,1.72,.06,.32,'#142b4b',g,x,2.16,-2.95);
      this.box(1.02,.6,.025,.17,'#223b60',g,x,1.76,-2.906);
      for(let i=0;i<8;i++){const h=.16+(i*7%5)*.085;this.box(.1,h,.012,.005,'#0b1831',g,x-.43+i*.12,1.65+h/2,-2.88);}
      for(let i=0;i<65;i++){const xx=x+Math.sin(i*17.1)*.45,yy=1.53+Math.abs(Math.cos(i*9.2))*.5;const color=i%4?'#ffbd58':'#5ebdff';this.ball(.013,.018,.008,this.mat(color,.4,0,{emissive:color,emissiveIntensity:3.4}),g,xx,yy,-2.86);}
      this.glow('#ffac45',.9,g,x,1.7,-2.8,.23);this.glow('#659bff',1.4,g,x,2.3,-2.8,.12);
      this.ball(.08,.08,.025,this.mat('#e7e4d3',.4,0,{emissive:'#d5dcf5',emissiveIntensity:.7}),g,x+.28,2.61,-2.89);
      this.box(1.12,.09,.12,.035,'#8c9ca9',g,x,1.19,-2.92);
    }
    for(const x of [-.3,2.7]){
      this.box(1.45,.33,1.45,.2,'#1f3a64',g,x,.67,-.15);
      this.box(1.48,1.62,.38,.24,'#284e7a',g,x,1.4,-.89);
      this.box(1.14,.6,.19,.15,'#4974a1',g,x,2.09,-.64);
      this.box(.92,.37,.03,.06,'#e5dac1',g,x,2.18,-.53);
      for(const s of [-1,1]){this.box(.19,.2,1.37,.08,'#a3acb0',g,x+s*.79,1.03,-.05);this.box(.13,.67,.3,.05,'#687b89',g,x+s*.75,.57,-.32);}
      this.box(.85,.37,.7,.07,'#485b6d',g,x,.29,-.21);
    }
    this.box(2.85,.12,1.5,.12,'#d7c5a5',g,.4,1.23,1.15);
    this.rod([1.75,.7,.3],[1.75,1.2,.9],.05,'#9b9fa1',g);
    this.cup(g,1.4,1.32,1.48);this.box(.53,.045,.74,.025,'#bd9569',g,-.72,1.33,1.37).rotation.y=-.17;
    this.bag=new THREE.Group();g.add(this.bag);this.bag.position.set(-2.5,.48,1.1);this.box(.87,.73,.48,.14,'#ac866b',this.bag);this.torus(.22,.035,'#766758',this.bag,0,.47,0);
    // Warm adjustable reading lamp against deep blue ambient light.
    this.rod([-2.1,1.1,-1.3],[-2.1,2.7,-1.3],.035,'#b8b3a4',g);this.rod([-2.1,2.7,-1.3],[-1.35,2.7,-.9],.035,'#b8b3a4',g);
    this.cylinder(.17,.31,.3,'#e2c589',g,-1.35,2.6,-.9);this.ball(.24,.04,.24,this.mat('#fff1c9',.3,0,{emissive:'#ffce85',emissiveIntensity:2}),g,-1.35,2.43,-.9);
    const lamp=new THREE.PointLight('#ffb85d',12,5,2);lamp.position.set(-1.35,2.35,-.9);g.add(lamp);
    const reading=new THREE.SpotLight('#ffc375',18,7,.65,.65,1.7);reading.position.set(-1.35,2.4,-.9);reading.target.position.set(.1,1.2,1.1);g.add(reading,reading.target);
    const pool=this.mesh(new THREE.CircleGeometry(1.1,48),new THREE.MeshBasicMaterial({color:'#ffbf65',transparent:true,opacity:.15,depthWrite:false}),g,.1,1.296,1.15);pool.rotation.x=-Math.PI/2;pool.scale.y=.62;pool.castShadow=false;
    this.glow('#ffbc62',1.3,g,-1.35,2.38,-.9,.55);
    const stripMat=this.mat('#eac68d',.5,0,{emissive:'#ffcb7d',emissiveIntensity:1});this.box(9.1,.035,.04,.009,stripMat,g,0,3.52,-3.1);
    const npc=this.person(true);npc.position.set(2.7,0,-.1);npc.rotation.y=-.25;g.add(npc);
  }
  person(npc){const g=new THREE.Group();const skin=npc?'#e1b594':'#f1c7a3',hair=npc?'#554b43':'#4a3b35',cloth=npc?'#8a9caa':'#76947a';
    const body=new THREE.Group();g.add(body);body.position.y=.8;
    this.ball(.34,.48,.25,cloth,body,0,.37,0);
    this.box(.48,.2,.38,.09,npc?'#58616b':'#555c4c',g,0,.63,0);
    const legs=[];for(const s of [-1,1]){const leg=new THREE.Group();g.add(leg);leg.position.set(s*.16,.6,0);this.mesh(new THREE.CapsuleGeometry(.105,.27,4,10),this.mat(npc?'#56606c':'#626454'),leg,0,-.19,.08);this.box(.24,.15,.37,.07,'#e2d7bf',leg,0,-.43,.17);legs.push(leg);}
    this.cylinder(.09,.12,.15,skin,body,0,.87,0);
    const head=new THREE.Group();head.position.set(0,1.22,0);body.add(head);
    this.ball(.39,.4,.35,hair,head,0,.05,-.045);
    if(!npc)this.ball(.23,.3,.22,hair,head,.23,-.13,-.28);
    this.ball(.35,.35,.31,skin,head,0,0,.06);
    const fringe=this.ball(.35,.15,.3,hair,head,-.025,.25,.11);fringe.rotation.z=-.2;
    this.ball(.1,.24,.13,hair,head,-.28,.08,.09);this.ball(.11,.19,.12,hair,head,.29,.13,.065);
    const eyes=[];for(const s of [-1,1]){const eye=this.ball(.027,.041,.018,'#33372f',head,s*.12,.015,.353);eyes.push(eye);this.ball(.055,.027,.012,'#df9d87',head,s*.215,-.075,.327);this.ball(.073,.085,.055,skin,head,s*.35,-.03,.03);if(!npc)this.ball(.025,.025,.02,'#dfc58e',head,s*.357,-.09,.075);}
    this.ball(.035,.04,.035,'#edb995',head,0,-.055,.369);
    const mouth=this.torus(.045,.008,'#b77f6a',head,0,-.13,.347);mouth.scale.y=.45;
    if(npc){for(const s of [-1,1]){const ring=this.torus(.09,.012,'#526174',head,s*.13,.01,.37);ring.scale.y=.78;}this.rod([-.04,.01,.37],[.04,.01,.37],.012,'#526174',head);}
    // Shirt lapels, lanyard, arms and visible hands.
    this.box(.12,.28,.025,.02,'#eee6cf',body,-.10,.62,.22).rotation.z=-.3;this.box(.12,.28,.025,.02,'#eee6cf',body,.1,.62,.22).rotation.z=.3;
    this.rod([-.08,.75,.25],[0,.33,.27],.011,'#c0b786',body);this.rod([.08,.75,.25],[0,.33,.27],.011,'#c0b786',body);this.box(.11,.15,.025,.02,'#e9dfbc',body,0,.3,.28);
    const arms=[];for(const s of [-1,1]){const arm=new THREE.Group();body.add(arm);arm.position.set(s*.32,.65,0);arm.rotation.z=s*.2;this.mesh(new THREE.CapsuleGeometry(.105,.27,4,10),this.mat(cloth),arm,0,-.15,0);this.ball(.105,.12,.1,skin,arm,0,-.38,.03);arms.push(arm);}
    this.people.push({g,body,head,eyes,arms,legs,npc});return g;
  }
  createLaptop(){const g=new THREE.Group();const silver=this.mat('#d4dedc',.24,.8);
    this.box(1.35,.052,.92,.035,silver,g,0,.01,0);this.box(1.29,.014,.85,.025,'#b4c4c4',g,0,.045,0,.6);
    const keyGeo=new THREE.BoxGeometry(.072,.008,.061),keyMat=this.mat('#6f8385',.5,.3);const keys=new THREE.InstancedMesh(keyGeo,keyMat,50);const dummy=new THREE.Object3D();for(let i=0;i<50;i++){dummy.position.set(-.51+(i%10)*.113,.06,-.27+Math.floor(i/10)*.085);dummy.updateMatrix();keys.setMatrixAt(i,dummy.matrix);}g.add(keys);
    this.box(.38,.008,.17,.012,'#a3b4b4',g,0,.059,.29,.5);this.box(.15,.008,.012,.004,'#83aaa3',g,0,.052,.45,.4);
    const lid=new THREE.Group();lid.position.set(0,.04,-.43);lid.rotation.x=-.17;g.add(lid);
    this.box(1.35,.86,.045,.035,silver,lid,0,.43,0);this.box(1.26,.76,.008,.018,'#425a5b',lid,0,.43,.027);const screen=this.panel(this.uiTexture('screen'),1.20,.69,lid,0,.43,.033);
    this.ball(.012,.012,.007,'#516764',lid,0,.824,.029);this.cylinder(.035,.035,1.1,silver,g,0,.055,-.42).rotation.z=Math.PI/2;
    const screenLight=new THREE.PointLight('#a4e8dc',1.1,2.5,2);screenLight.position.set(0,.6,.25);g.add(screenLight);
    this.glow('#b4efdf',1.45,g,0,.5,-.3,.15);g.userData.lid=lid;g.userData.screen=screen;return g;
  }
  robot(color,i){const g=new THREE.Group();this.room.add(g);
    const shell=this.mat(color,.26,.3),dark=this.mat('#091f37',.22,.35),em=this.mat(color,.3,.1,{emissive:color,emissiveIntensity:1.7});
    this.ball(.36,.36,.28,shell,g,0,.12,0);this.ball(.27,.23,.21,shell,g,0,-.22,0);
    this.box(.57,.28,.085,.105,dark,g,0,.14,.246);
    const eyes=this.mat('#c6faff',.2,0,{emissive:'#65eaff',emissiveIntensity:2.4});
    for(const x of [-.13,.13])this.box(.068,.105,.022,.025,eyes,g,x,.16,.3);
    this.box(.11,.025,.018,.009,eyes,g,0,.045,.3);
    this.rod([0,.42,0],[i===1?.14:0,.64,0],.025,dark,g);this.ball(.065,.065,.065,em,g,i===1?.14:0,.66,0);
    const arms=[];for(const side of [-1,1]){const arm=new THREE.Group();g.add(arm);arm.position.set(side*.38,-.07,0);this.ball(.085,.18,.09,shell,arm,side*.025,-.04,0);this.ball(.075,.075,.075,em,arm,side*.035,-.17,.025);arms.push(arm);}
    this.cylinder(.115,.035,.19,em,g,0,-.46,0);
    const aura=this.glow(color,1.8,g,0,.05,0,.6);const ring=this.torus(.43,.018,em,g,0,-.51,0);ring.rotation.x=Math.PI/2;
    // Each specialist carries a different small 3D badge.
    if(i===0){this.rod([.41,-.22,.1],[.59,.05,.1],.026,eyes,g);}else if(i===1){this.box(.24,.17,.025,.02,em,g,.52,-.1,.1);}else for(let k=0;k<3;k++)this.box(.045,.08+k*.04,.03,.009,eyes,g,.43+k*.07,-.1,.1);
    const home=new THREE.Vector3(-1.8+i*1.8,2.95+(i===1?.35:0),.95+(i===1?-.45:0));g.position.copy(home);
    const trail=[];for(let n=0;n<24;n++)trail.push(this.glow(color,.22,this.room,...home.toArray(),0));
    const beamGeo=new THREE.BufferGeometry();beamGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(25*3),3));
    const beam=new THREE.Line(beamGeo,new THREE.LineBasicMaterial({color,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));beam.visible=false;this.room.add(beam);
    const particles=Array.from({length:10},()=>this.glow(color,.09,this.room,...home.toArray(),0));
    return {g,home,trail,color,ring,aura,arms,beam,particles,history:Array.from({length:24},()=>home.clone()),index:i};
  }
  setMode(mode,active=[]){if(this.failed)return;this.mode=mode;this.elapsed=0;this.active=active;this.holos.forEach((p,i)=>p.visible=mode==='working'&&(active.includes(i)||active.length===3));if(mode==='working'||mode==='cutscene'){const source=new THREE.Vector3(.3,1.9,.8);this.robots.forEach((r,i)=>{if(mode==='cutscene'||active.includes(i)){r.g.position.copy(source);r.history.forEach(v=>v.copy(source));}});}if(mode==='card'||mode==='result')this.burst();}
  burst(){for(let i=0;i<35;i++){const p=this.glow(['#f7d99a','#a6d5bb','#b7e1ff'][i%3],.12,this.scene,.3,2.1,1.2,.8);p.userData.velocity=new THREE.Vector3((Math.random()-.5)*3,Math.random()*2,(Math.random()-.5)*3);p.userData.life=1.7+Math.random();this.effects.push(p);}}
  resize(){if(this.failed)return;const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.portrait=innerWidth<=700;}
  update(dt,progress=0){if(this.failed)return;this.clock+=dt;this.elapsed+=dt;this.progress=progress;const t=this.clock,e=this.elapsed;
    let angle=.57,distance=14.2,elevation=6.2,lookY=.3;
    if(this.mode==='title'){angle=.64;lookY=1.2;distance=15.8;elevation=9.5;if(this.portrait){angle=.49;distance=17.7;elevation=12;}}
    else if(this.portrait){angle=.34;distance=15.8;elevation=10.5;lookY=1.1;}
    if(this.mode==='title'&&!this.reduced){angle+=Math.sin(t*.15)*.035;distance+=Math.sin(t*.21)*.25;}
    if(this.mode==='cutscene'&&!this.reduced){const p=Math.min(e/5.5,1),ease=1-Math.pow(1-p,3);angle+=.65*(1-ease)-Math.sin(p*Math.PI)*.16;distance+=3.5*(1-ease)-Math.sin(p*Math.PI)*1.8;elevation+=5*(1-ease)-Math.sin(p*Math.PI)*1.2;}
    if(this.mode==='working'&&!this.reduced){angle+=Math.sin(e*.55)*.025;}
    // Fit to the available viewport. On mobile the entire plinth stays inside the UI safe area.
    const fit=this.portrait&&this.mode!=='title'?Math.max(1,1.08/this.camera.aspect):1;distance*=fit;elevation*=fit;
    const target=new THREE.Vector3(Math.sin(angle)*distance,elevation,Math.cos(angle)*distance);
    this.camera.position.lerp(target,Math.min(1,dt*3));this.camera.lookAt(this.portrait&&this.mode!=='title'?-.25:0,lookY,0);
    this.people.forEach((p,i)=>{p.body.position.y=.8+Math.sin(t*2+i)*.018;p.head.rotation.z=Math.sin(t*.75+i)*.025;const blink=Math.sin(t*.58+i*1.6)>.994;for(const eye of p.eyes)eye.scale.y=blink?.006:.041;for(let j=0;j<2;j++){p.arms[j].rotation.x=Math.sin(t*1.7+j)*.07;const walk=this.mode==='cutscene'&&e<1.2&&!p.npc&&!this.reduced;p.legs[j].rotation.x=walk?Math.sin(e*11+j*Math.PI)*.3:0;}if(!p.npc){p.g.position.x=-.15+(this.mode==='cutscene'&&e<1.3?-(1-e/1.3)*.5:0);}});
    // Single-handed pull-out: the silver computer rises from the messenger bag during the first entrance.
    if(this.mode==='cutscene'&&this.act===0){const p=Math.min(e/1.5,1);this.laptop.position.set(-1.25+1.53*p,.53+.79*p,.2+.97*p);this.laptop.rotation.z=(1-p)*-.42;this.laptop.userData.lid.rotation.x=-.17+(1-p)*1.65;const hero=this.people.find(p=>!p.npc);if(hero)hero.arms[0].rotation.x=-1.2*(1-p);}
    else{this.laptop.position.set(.28,1.32,1.17);this.laptop.rotation.z=0;this.laptop.userData.lid.rotation.x=-.17;}
    this.robots.forEach((r,i)=>{let target=r.home.clone();const selected=this.mode==='working'&&this.active.includes(i),fly=(this.mode==='cutscene'||selected)&&!this.reduced;
      if(selected){const a=t*1.5+i*2.1;target.set(.5+Math.cos(a)*1.65,2.8+Math.sin(a*1.3)*.3,.65+Math.sin(a)*.8);}
      else{target.y+=Math.sin(t*1.8+i*2)*.13;target.x+=Math.sin(t*.8+i)*.08;}
      if(this.mode==='cutscene'){const p=Math.min(e/2.7,1),a=i*2.1+e*.95;target.set(Math.cos(a)*(1.5+p*.5),2.8+Math.sin(a)*.32,Math.sin(a)*1.1+.6);}
      r.g.position.lerp(target,Math.min(1,dt*(fly?2.1:3.5)));r.g.rotation.z=Math.sin(t*2+i)*.08;r.g.rotation.y=.3+Math.sin(t+i)*.12;r.ring.rotation.z=t*.7;
      r.arms.forEach((arm,k)=>arm.rotation.z=Math.sin(t*4+i+k*2)*.35);r.aura.material.opacity=.48+Math.sin(t*3+i)*.1;
      r.history.unshift(r.g.position.clone());r.history.pop();r.trail.forEach((p,j)=>{p.position.copy(r.history[j]);p.material.opacity=(fly?.8:.08)*(1-j/24);p.scale.setScalar(.24*(1-j/32));});
      const launching=fly&&e<2.5;r.beam.visible=launching;
      if(launching){const pos=r.beam.geometry.attributes.position;for(let j=0;j<25;j++){const u=j/24;const point=new THREE.Vector3(.28,1.9,.85).lerp(r.g.position,u);point.y+=Math.sin(u*Math.PI)*.65;pos.setXYZ(j,point.x,point.y,point.z);if(j<24){r.trail[j].position.copy(point);r.trail[j].material.opacity=.65*(1-e/3.2);r.trail[j].scale.setScalar(.2+Math.sin(u*Math.PI)*.15);}}pos.needsUpdate=true;r.beam.geometry.computeBoundingSphere();r.beam.material.opacity=.95*(1-e/3);}
      r.particles.forEach((p,j)=>{const a=t*2.4+j*.628+i;p.position.set(r.g.position.x+Math.cos(a)*.57,r.g.position.y+Math.sin(a*1.7)*.4,r.g.position.z+Math.sin(a)*.5);p.material.opacity=selected?.75:0;});
    });
    this.holos.forEach((p,i)=>{p.position.y=2.1+Math.sin(t*1.5+i)*.045;p.material.opacity=.5+Math.sin(t*2+i)*.07;});
    this.steam.forEach(s=>{const p=(t*.3+s.offset)%1;s.obj.position.set(s.x+Math.sin(p*5+t)*.035,s.y+p*.55,s.z);s.obj.scale.setScalar(.13+p*.14);s.obj.material.opacity=(1-p)*.2;});
    if(this.fan&&this.act===1){this.fan.rotation.z+=dt*3;this.fan.scale.setScalar(.8+Math.sin(t*8)*.12);}
    for(let i=this.effects.length-1;i>=0;i--){const p=this.effects[i];p.userData.life-=dt;p.position.addScaledVector(p.userData.velocity,dt);p.userData.velocity.y-=dt*.8;p.material.opacity=Math.max(0,p.userData.life*.4);if(p.userData.life<=0){this.scene.remove(p);p.material.dispose();this.effects.splice(i,1);}}
    this.renderer.render(this.scene,this.camera);
  }
};
