import * as THREE from 'three';

const PALETTES = [
  {wall:'#f2dfe4', floor:'#b78d8a', accent:'#bd7d96', dark:'#765769', glow:'#f8d5bd', sky:'#d6b7d0'},
  {wall:'#e7e2d7', floor:'#a98570', accent:'#8b9c99', dark:'#566c6b', glow:'#f5d6ad', sky:'#c5d7d2'},
  {wall:'#e4dff0', floor:'#9b86a5', accent:'#a78dbd', dark:'#655878', glow:'#f4d4d7', sky:'#b8b7dc'},
  {wall:'#d9d5e9', floor:'#706a89', accent:'#9c83b9', dark:'#49405f', glow:'#f1d4b5', sky:'#9c96c4'},
  {wall:'#f3dce4', floor:'#b58c9a', accent:'#d28ba3', dark:'#80576d', glow:'#ffe1b4', sky:'#edc5d2'}
];

const mat = (color, roughness=.72, metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
function canvasTexture(kind, base, detail) {
  const c=document.createElement('canvas'); c.width=512; c.height=512; const g=c.getContext('2d');
  g.fillStyle=base; g.fillRect(0,0,512,512);
  if(kind==='wood'){
    for(let y=0;y<512;y+=8){g.strokeStyle=`rgba(65,36,29,${.035+Math.random()*.06})`;g.lineWidth=1+Math.random()*3;g.beginPath();g.moveTo(0,y+Math.random()*5);g.bezierCurveTo(130,y-4,320,y+9,512,y+Math.random()*5);g.stroke();}
    for(let i=0;i<38;i++){g.strokeStyle='rgba(70,40,33,.06)';g.beginPath();let x=Math.random()*512,y=Math.random()*512;g.ellipse(x,y,10+Math.random()*40,2+Math.random()*5,0,0,Math.PI*2);g.stroke();}
  } else if(kind==='wall'){
    for(let i=0;i<170;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.12})`;g.beginPath();g.arc(Math.random()*512,Math.random()*512,1+Math.random()*2,0,Math.PI*2);g.fill();}
    g.strokeStyle='rgba(120,80,95,.07)';g.lineWidth=2;for(let y=0;y<512;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(512,y);g.stroke();}
  } else if(kind==='fabric'){
    g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=2;for(let i=0;i<512;i+=5){g.beginPath();g.moveTo(i,0);g.lineTo(i,512);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(512,i);g.stroke();}
    for(let i=0;i<40;i++){g.fillStyle='rgba(255,255,255,.12)';g.beginPath();g.arc(Math.random()*512,Math.random()*512,3+Math.random()*8,0,Math.PI*2);g.fill();}
  } else if(kind==='paper'){
    for(let i=0;i<1800;i++){g.fillStyle=`rgba(105,75,60,${Math.random()*.07})`;g.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*2,1+Math.random()*2);}
  }
  if(detail){g.fillStyle=detail;g.globalAlpha=.12;for(let i=0;i<15;i++){g.beginPath();g.arc(Math.random()*512,Math.random()*512,12+Math.random()*50,0,Math.PI*2);g.fill();}g.globalAlpha=1;}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
function box(w,h,d,material,x=0,y=0,z=0,group=null){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;if(group)group.add(m);return m;}
function cylinder(r1,r2,h,material,x=0,y=0,z=0,group=null,segments=24){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;if(group)group.add(m);return m;}
function sphere(r,material,x=0,y=0,z=0,group=null){const m=new THREE.Mesh(new THREE.SphereGeometry(r,24,16),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;if(group)group.add(m);return m;}
function roundedPillow(group,x,y,z,color){const m=new THREE.Mesh(new THREE.SphereGeometry(.43,24,16),mat(color));m.scale.set(1,.25,.65);m.position.set(x,y,z);m.castShadow=true;group.add(m);return m;}

export class BirthdayWorld {
  constructor(host,onInteract,onToast) {
    this.host=host;this.onInteract=onInteract;this.onToast=onToast;
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#dbc4ce');
    this.camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.05,90);this.camera.position.set(0,1.58,0);
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));this.renderer.setSize(innerWidth,innerHeight);this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.08;
    host.appendChild(this.renderer.domElement);
    this.raycaster=new THREE.Raycaster();this.center=new THREE.Vector2(0,0);this.yaw=0;this.pitch=0;this.drag=null;this.interactables=[];this.hitMeshes=[];this.props=[];this.roomRoot=null;this.currentScene=0;this.clockOffset=0;this.heldClock=null;this.sun=null;this.ambient=null;this.windowLight=null;this.avatarGroups=[];this.candlesLit=true;this.cutscene=null;
    this.clockHands=null;this.door=null;this.candleLight=null;this.smokeParticles=[];this.lastTarget=null;this.tempVector=new THREE.Vector3();
    this.resize=()=>{this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));this.renderer.setSize(innerWidth,innerHeight)};
    addEventListener('resize',this.resize);
    this.pointerDown=e=>{if(e.button===0){this.drag={x:e.clientX,y:e.clientY,moved:false};this.renderer.domElement.setPointerCapture?.(e.pointerId)}};
    this.pointerMove=e=>{if(!this.drag)return;const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;if(Math.abs(dx)+Math.abs(dy)>2)this.drag.moved=true;this.yaw-=dx*.0045;this.pitch=Math.max(-.62,Math.min(.62,this.pitch-dy*.0035));this.drag.x=e.clientX;this.drag.y=e.clientY;this.updateCamera()};
    this.pointerUp=()=>{this.drag=null};
    this.renderer.domElement.addEventListener('pointerdown',this.pointerDown);this.renderer.domElement.addEventListener('pointermove',this.pointerMove);this.renderer.domElement.addEventListener('pointerup',this.pointerUp);this.renderer.domElement.addEventListener('pointercancel',this.pointerUp);
    this.updateCamera();this.createLights();this.buildRoom(0);
  }
  createLights(){
    this.hemi=new THREE.HemisphereLight(0xffeaf0,0x61505c,1.05);this.scene.add(this.hemi);
    this.sun=new THREE.DirectionalLight(0xffdfbc,2.4);this.sun.position.set(-6,7,-2);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1536,1536);this.sun.shadow.camera.left=-10;this.sun.shadow.camera.right=10;this.sun.shadow.camera.top=10;this.sun.shadow.camera.bottom=-10;this.sun.shadow.bias=-.00025;this.scene.add(this.sun);
    this.windowLight=new THREE.PointLight(0xf6c9c3,1.2,12);this.windowLight.position.set(-5,3,-1);this.scene.add(this.windowLight);
    this.roomGlow=new THREE.PointLight(0xffdce8,.5,11);this.roomGlow.position.set(2,3,2);this.scene.add(this.roomGlow);
  }
  updateCamera(){const cp=Math.cos(this.pitch),dir=new THREE.Vector3(Math.sin(this.yaw)*cp,Math.sin(this.pitch),-Math.cos(this.yaw)*cp);this.camera.position.set(0,1.58,0);this.camera.lookAt(dir);}
  register(id,title,root,handler,opts={}){
    root.userData.interactId=id;root.userData.interactTitle=title;root.userData.pickable=!!opts.pickable;root.userData.type=opts.type||'OBJECT';root.userData.handler=handler;root.userData.hidden=!!opts.hidden;root.userData.originalId=id;root.userData.originalTitle=title;root.userData.radius=opts.radius||root.userData.radius||.18;
    root.traverse(o=>{if(o.isMesh){o.userData.interactId=id;o.userData.interactRoot=root;this.hitMeshes.push(o)}});this.interactables.push(root);return root;
  }
  unregisterAll(){this.interactables.length=0;this.hitMeshes.length=0;this.props.length=0;this.avatarGroups.length=0;}
  getTarget(){this.raycaster.setFromCamera(this.center,this.camera);const hits=this.raycaster.intersectObjects(this.hitMeshes,false);for(const hit of hits){let p=hit.object;while(p&&!p.userData.interactId)p=p.parent;if(p&&p.visible&&!p.userData.hidden&&!p.userData.held)return p.userData.interactRoot||p;}return null;}
  buildRoom(index){
    this.currentScene=index;this.unregisterAll();if(this.candleLight){this.scene.remove(this.candleLight);this.candleLight=null;}this.smokeParticles.forEach(p=>this.scene.remove(p.mesh));this.smokeParticles=[];if(this.roomRoot)this.scene.remove(this.roomRoot);this.roomRoot=new THREE.Group();this.scene.add(this.roomRoot);this.door=null;this.clockHands=null;this.yaw=0;this.pitch=0;this.updateCamera();
    if(index===5){this.buildExterior();return;}
    const pal=PALETTES[index];
    const floorTex=canvasTexture('wood',pal.floor);floorTex.repeat.set(4,4);const wallTex=canvasTexture('wall',pal.wall,pal.accent);wallTex.repeat.set(2,1.2);
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(14,14),new THREE.MeshStandardMaterial({map:floorTex,roughness:.9}));floor.rotation.x=-Math.PI/2;floor.position.y=0;floor.receiveShadow=true;this.roomRoot.add(floor);
    const ceil=new THREE.Mesh(new THREE.PlaneGeometry(14,14),mat(index===3?'#e6e0ed':'#f7eceb'));ceil.rotation.x=Math.PI/2;ceil.position.y=4.3;this.roomRoot.add(ceil);
    const wmat=new THREE.MeshStandardMaterial({map:wallTex,side:THREE.DoubleSide,roughness:.92});
    const wall=(w,h,x,y,z,ry=0)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),wmat);m.position.set(x,y,z);m.rotation.y=ry;m.receiveShadow=true;this.roomRoot.add(m);return m;};
    wall(14,4.3,0,2.15,-7,0);wall(14,4.3,0,2.15,7,Math.PI);wall(14,4.3,-7,2.15,0,Math.PI/2);wall(14,4.3,7,2.15,0,-Math.PI/2);
    // Decorative wall panelling and ceiling trim.
    const trim=mat('#fff5f0');for(let z of [-6.94,6.94]){box(14,.12,.08,trim,0,.22,z,this.roomRoot);box(14,.09,.08,trim,0,4.05,z,this.roomRoot);}for(let x of [-6.94,6.94]){box(.08,.12,14,trim,x,.22,0,this.roomRoot);box(.08,.09,14,trim,x,4.05,0,this.roomRoot);}
    this.addWindow(pal);
    this.addRug(pal);
    if(index===0){
      this.addBed(pal);this.addWardrobe(pal);this.addDesk(pal);this.addShelf(pal,index);
      this.addPlant(-5.05,0,4.0,pal.accent);this.addClock(-2.6,3.0,-6.91,pal);
    } else if(index===1){
      this.addSofa(-.9,0,-3.1,pal);this.addShelf(pal,index);this.addMemoryWall(pal);
      this.addPlant(4.9,0,3.8,pal.accent);this.addClock(-2.6,3.0,-6.91,pal);
    } else if(index===2){
      this.addSofa(-2.2,0,-2.9,pal);this.addCoffeeTable(1.2,0,1.6,pal);this.addDesk(pal);
      this.addShelf(pal,index);this.addPlant(-5.05,0,4.0,pal.accent);this.addClock(-2.6,3.0,-6.91,pal);
    } else if(index===3){
      this.addDesk(pal);this.addShelf(pal,index);this.addStudyTable(-1.2,0,-2.6,pal);this.addPuzzleBox(pal);
      this.addPlant(4.9,0,3.8,pal.accent);this.addClock(-2.6,3.0,-6.91,pal);
    } else if(index===4){
      this.addBirthdaySetup(pal);this.addPlant(-5.05,0,4.0,pal.accent);this.addPlant(5.0,0,4.0,pal.accent);
    }
    this.addDoor(pal);
    this.addSceneDecor(index,pal);
    this.updateLightingPalette(pal,index);
  }
  updateLightingPalette(pal,index){this.scene.background.set(pal.sky);this.hemi.color.set(index===3?'#d6d0f4':'#fff0f2');this.hemi.groundColor.set('#75606d');this.sun.color.set(index===3?'#c9c2f2':'#ffe0c6');this.windowLight.color.set(pal.glow);this.roomGlow.color.set(pal.accent);}
  addWindow(pal){
    const frame=mat('#f7e6de'),dark=mat('#69566c'),glass=new THREE.MeshPhysicalMaterial({color:'#bcd8e0',transparent:true,opacity:.34,roughness:.12,metalness:.1});
    const g=new THREE.Group();g.position.set(-6.93,2.55,-1.5);g.rotation.y=Math.PI/2;this.roomRoot.add(g);
    box(2.8,2.05,.12,frame,0,0,0,g);box(2.46,1.72,.04,glass,0,0,.08,g);box(.08,1.8,.08,frame,0,0,.12,g);box(2.5,.08,.08,frame,0,0,.12,g);box(2.8,.11,.2,frame,0,-1.08,.07,g);
    const curtainMat=mat(pal.accent);for(let s of [-1,1]){const c=new THREE.Mesh(new THREE.ConeGeometry(.62,2.05,6,1,true),new THREE.MeshStandardMaterial({color:pal.accent,side:THREE.DoubleSide,roughness:1}));c.position.set(s*1.38,-.02,.2);c.rotation.z=s*.04;g.add(c);}
    const ray=new THREE.Mesh(new THREE.PlaneGeometry(4.5,5.2),new THREE.MeshBasicMaterial({color:'#ffe6c9',transparent:true,opacity:.055,side:THREE.DoubleSide,depthWrite:false}));ray.position.set(-4.1,1.15,-.2);ray.rotation.y=.25;this.roomRoot.add(ray);
  }
  addRug(pal){const rug=new THREE.Mesh(new THREE.CircleGeometry(2.6,64),new THREE.MeshStandardMaterial({color:pal.accent,roughness:1}));rug.rotation.x=-Math.PI/2;rug.position.set(.3,.012,1.1);rug.receiveShadow=true;this.roomRoot.add(rug);const inner=new THREE.Mesh(new THREE.RingGeometry(2.16,2.22,64),mat('#f6e6e7'));inner.rotation.x=-Math.PI/2;inner.position.set(.3,.02,1.1);this.roomRoot.add(inner);}
  addBed(pal){
    const g=new THREE.Group();g.position.set(3.5,0,-4.35);this.roomRoot.add(g);const wood=mat('#8a6267'),fabric=new THREE.MeshStandardMaterial({map:canvasTexture('fabric','#f0dfe0'),roughness:1}),blanket=mat(pal.accent),white=mat('#fff7f2');
    box(3.15,.34,4.25,wood,0,.48,0,g);box(3.0,.36,4.05,fabric,0,.76,0,g);box(3.08,.12,2.0,blanket,0,.98,.92,g);box(3.08,.08,.2,mat('#f8d4df'),0,1.045,1.85,g);
    box(3.3,1.45,.25,wood,0,1.15,-2.02,g);for(let x of [-1.0,1.0])roundedPillow(g,x,1.08,-1.55,'#fff6f2');
    for(let x of [-1.35,1.35])for(let z of [-1.9,1.9])cylinder(.12,.14,.55,wood,x,.25,z,g,16);
    const throwP=new THREE.Mesh(new THREE.SphereGeometry(.32,18,12),mat('#f2cbd5'));throwP.scale.set(1.4,.35,.75);throwP.position.set(-.8,1.12,.8);g.add(throwP);this.register('bed','Giường ngủ',g,()=>this.onToast('Chiếc giường mềm mại, phủ một tấm chăn màu dịu.'));
  }
  addWardrobe(pal){
    const g=new THREE.Group();g.position.set(-4.5,0,-3.65);this.roomRoot.add(g);const wood=new THREE.MeshStandardMaterial({map:canvasTexture('wood','#9c7276'),roughness:.65}),inside=mat('#654b5c'),gold=mat('#d8b687');
    box(2.0,2.85,1.0,wood,0,1.43,0,g);box(1.78,2.56,.035,inside,0,1.45,.53,g);box(1.72,.1,.75,wood,0,2.3,0,g);cylinder(.035,.035,1.7,gold,0,2.1,.12,g,16);
    const hangerMat=mat('#d9c8b2');for(let i=0;i<3;i++){const hg=new THREE.Group();hg.position.set(-.5+i*.5,1.65,.1);g.add(hg);const hanger=new THREE.Mesh(new THREE.TorusGeometry(.2,.018,6,20,Math.PI),hangerMat);hanger.rotation.z=Math.PI;hg.add(hanger);cylinder(.018,.018,.18,hangerMat,0,.15,0,hg,8);}
    const pivots=[];for(let s of [-1,1]){const pivot=new THREE.Group();pivot.position.set(s*.96,1.44,.53);g.add(pivot);const door=box(.94,2.65,.1,wood,s*.47,0,0,pivot);const panel=box(.76,2.25,.035,mat('#b98c8e'),s*.47,0,.07,pivot);box(.045,.045,.12,gold,s*.78,0,.15,pivot);sphere(.065,gold,s*.8,0,.18,pivot);pivots.push({pivot,side:s,open:false});}
    // A soft scarf is hidden until the doors are opened.
    const scarf=new THREE.Mesh(new THREE.TorusKnotGeometry(.19,.06,48,8,2,3),mat('#d98fa8'));scarf.position.set(0,.92,.2);scarf.rotation.x=.7;g.add(scarf);scarf.visible=false;
    this.wardrobe={pivots,scarf};
    this.register('wardrobe','Tủ quần áo',g,()=>{const open=!pivots[0].open;pivots.forEach(p=>{p.open=open;p.pivot.rotation.y=open?p.side*.98:0});scarf.visible=open;scarf.userData.hidden=!open;this.onInteract('wardrobe-open',open);if(open)this.onToast('Cánh tủ mở ra. Có một chiếc ruy-băng nhỏ ở bên trong.');else this.onToast('Đã đóng tủ.');},{type:'NỘI THẤT'});
    this.register('ribbon','Ruy-băng kỷ niệm',scarf,()=>this.onInteract('ribbon',scarf),{type:'VẬT PHẨM',hidden:true,pickable:true,radius:.12});
    this.wardrobeRoot=g;
  }
  addDesk(pal){
    const g=new THREE.Group();g.position.set(4.35,0,.5);this.roomRoot.add(g);const wood=new THREE.MeshStandardMaterial({map:canvasTexture('wood','#936f70'),roughness:.65}),cream=mat('#f7e8df');
    box(2.5,.16,1.15,wood,0,1.25,0,g);for(let x of [-1.05,1.05]){box(.12,1.2,.95,wood,x,.62,0,g);box(.2,.12,1.1,wood,x,.1,0,g);}
    box(1.15,.52,.78,cream,0,.86,-.05,g);const drawer=new THREE.Group();drawer.position.set(0,.9,.48);g.add(drawer);box(1.08,.42,.08,wood,0,0,0,drawer);box(.08,.08,.08,mat('#d7b68f'),0,0,.06,drawer);this.drawer={group:drawer,open:false,home:new THREE.Vector3(0,.9,.48)};
    // A desk lamp with curved neck and fabric shade.
    cylinder(.28,.28,.06,mat('#d6c0ad'),.7,1.38,-.25,g,28);cylinder(.035,.035,.42,mat('#d6c0ad'),.7,1.58,-.25,g,14);const shade=new THREE.Mesh(new THREE.ConeGeometry(.25,.34,24),mat('#f4dfc9'));shade.position.set(.7,1.92,-.25);g.add(shade);
    this.register('desk','Bàn học',g,()=>this.onToast('Trên bàn có điện thoại, đèn bàn và vài món đồ nhỏ.'),{type:'NỘI THẤT'});
    const phone=new THREE.Group();phone.position.set(-.65,1.38,.08);g.add(phone);box(.32,.018,.57,mat('#322d38'),0,.02,0,phone);box(.27,.014,.47,mat('#bd8197'),0,.032,0,phone);sphere(.025,mat('#e9d9dc'),0,.05,.24,phone);
    this.phoneMesh=phone;this.register('phone','Điện thoại',phone,()=>this.onInteract('phone',phone),{type:'THIẾT BỊ'});
    this.register('drawer','Ngăn kéo bàn',drawer,()=>{this.drawer.open=!this.drawer.open;drawer.position.z=this.drawer.open ? .85 : .48;this.onToast(this.drawer.open?'Ngăn kéo được kéo ra.':'Ngăn kéo đã đóng.');},{type:'NỘI THẤT'});
    this.deskRoot=g;
  }
  addShelf(pal,index){
    const g=new THREE.Group();g.position.set(-4.8,0,2.15);this.roomRoot.add(g);const wood=mat('#8c6d70');box(1.65,2.55,.45,wood,0,1.28,0,g);for(let y of [.5,1.1,1.72,2.34])box(1.55,.08,.55,mat('#d8b7ab'),0,y,.12,g);
    for(let i=0;i<4;i++){const b=box(.18+(.05*i),.4,.28,mat(['#b67e8a','#6c7d85','#d4b47e','#a78fba'][i]),-.45+i*.3,.78,.02,g);b.rotation.z=(i-1.5)*.1;}
    this.register('bookshelf','Kệ sách',g,()=>this.onToast('Những cuốn sách được xếp ngay ngắn trên kệ.'),{type:'NỘI THẤT'});
    const frame=new THREE.Group();frame.position.set(0,2.02,.32);g.add(frame);box(.72,.85,.08,mat('#f6e9e2'),0,0,0,frame);const img=new THREE.Mesh(new THREE.PlaneGeometry(.56,.68),new THREE.MeshBasicMaterial({map:this.makePhotoTexture(index),side:THREE.DoubleSide}));img.position.z=.05;frame.add(img);
    this.photoFrame=frame;this.register('photo','Tấm ảnh cũ',frame,()=>this.onInteract('photo',frame),{type:'KỶ NIỆM'});
    const books=new THREE.Group();books.position.set(.05,.1,.0);g.add(books);for(let i=0;i<4;i++)box(.24,.48,.28,mat(['#8c728e','#be8f9e','#d5b985','#829a95'][i]),.4+i*.25,.78,.02,books);
    this.shelfRoot=g;
  }
  makePhotoTexture(seed=0){const c=document.createElement('canvas');c.width=256;c.height=320;const g=c.getContext('2d');const grd=g.createLinearGradient(0,0,256,320);grd.addColorStop(0,'#f2d3d5');grd.addColorStop(1,'#b7a5bc');g.fillStyle=grd;g.fillRect(0,0,256,320);g.fillStyle='#fff0e7';g.beginPath();g.arc(128,105,48,0,Math.PI*2);g.fill();g.fillStyle='#8f7185';g.beginPath();g.ellipse(128,235,78,90,0,0,Math.PI*2);g.fill();g.fillStyle='#fff';g.font='18px serif';g.fillText(seed===0?'A little memory':'A sweet day',28,292);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
  addPlant(x,y,z,color){const g=new THREE.Group();g.position.set(x,y,z);this.roomRoot.add(g);const vaseMat=mat('#d7b5b8');const vase=new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0,0),new THREE.Vector2(.18,.03),new THREE.Vector2(.24,.25),new THREE.Vector2(.16,.48),new THREE.Vector2(.12,.52)],24),vaseMat);vase.position.y=.02;g.add(vase);for(let i=0;i<5;i++){const stem=cylinder(.012,.018,.65,mat('#71896f'),0,.85,0,g,8);stem.rotation.z=(i-2)*.16;const petal=new THREE.Mesh(new THREE.SphereGeometry(.14,16,12),mat(color));petal.scale.set(.7,1.2,.55);petal.position.set((i-2)*.16,1.2+Math.sin(i)*.15,0);g.add(petal);sphere(.06,mat('#e7cb86'),(i-2)*.16,1.34+Math.sin(i)*.15,0,g);}this.register('flower-pot','Bình hoa',g,()=>this.onToast('Một bình hoa nhỏ làm căn phòng dịu dàng hơn.'),{type:'ĐỒ TRANG TRÍ'});}
  addClock(x,y,z,pal){
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=0;this.roomRoot.add(g);const wood=mat('#8d6873');const face=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.12,48),mat('#f8eee6'));face.rotation.x=Math.PI/2;g.add(face);const rim=new THREE.Mesh(new THREE.TorusGeometry(.49,.055,10,48),wood);rim.position.z=.08;g.add(rim);
    for(let i=0;i<12;i++){const a=i*Math.PI/6;const dot=sphere(.025,mat('#9b7181'),Math.sin(a)*.37,Math.cos(a)*.37,.09,g);dot.scale.set(1,1,.5);}
    const hour=new THREE.Mesh(new THREE.BoxGeometry(.035,.22,.025),mat('#67505c'));hour.position.set(0,.1,.12);g.add(hour);const minute=new THREE.Mesh(new THREE.BoxGeometry(.025,.31,.02),mat('#67505c'));minute.position.set(0,.145,.14);g.add(minute);const pin=sphere(.045,mat('#c99a78'),0,0,.16,g);this.clockHands={hour,minute,group:g};
    this.register('clock','Đồng hồ treo tường',g,()=>this.onInteract('clock',g),{type:'VẬT PHẨM'});
  }
  addDoor(pal){
    const g=new THREE.Group();g.position.set(0,0,6.92);this.roomRoot.add(g);const frame=mat('#f4e4de'),wood=mat('#8b6570');box(1.55,3.1,.18,frame,0,1.55,0,g);const leaf=box(1.3,2.85,.1,wood,0,1.45,-.08,g);box(1.02,1.05,.035,mat('#b98c98'),0,1.95,-.015,g);sphere(.055,mat('#dfbd86'),.48,1.3,-.02,g);this.door={group:g,leaf,open:false};this.register('exit-door','Cánh cửa tiếp theo',g,()=>this.onInteract('exit-door',g),{type:'LỐI ĐI'});
  }
  addSceneDecor(index,pal){
    if(index===0){this.addBedsideTable(1.6,-4.5,pal);this.addGift(-1.2,0,3.25,pal,'Gói quà nhỏ','gift-1');}
    if(index===1){this.addCollectible(-1.8,1.02,1.3,'Polaroid kỷ niệm','photo-memory',pal);this.addDecorFrames(pal);}
    if(index===2){this.addCollectible(2.25,1.3,2.2,'Cuốn sổ ghi chú','notebook',pal);this.addTeaSet(pal);}
    if(index===3){this.addCollectible(-1.65,.95,1.2,'Mảnh giấy có ký hiệu','star-note',pal);}
    if(index===4){/* Birthday room is assembled as its own environment above. */}
  }
  addSofa(x,y,z,pal){
    const g=new THREE.Group();g.position.set(x,y,z);this.roomRoot.add(g);const base=mat('#9b7888'),seat=new THREE.MeshStandardMaterial({map:canvasTexture('fabric','#e8d5dc'),roughness:1}),pillow=mat('#f4e6e1');
    box(3.35,.55,1.15,base,0,.48,0,g);box(3.4,.98,.28,base,0,1.12,-.48,g);box(.32,.85,1.12,base,-1.53,.86,0,g);box(.32,.85,1.12,base,1.53,.86,0,g);
    for(let i=0;i<3;i++){const cushion=new THREE.Mesh(new THREE.SphereGeometry(.52,24,16),seat);cushion.scale.set(.9,.28,.84);cushion.position.set(-1+i, .82,.02);g.add(cushion);}
    roundedPillow(g,-1.05,1.18,-.28,'#f8e6e7');roundedPillow(g,1.02,1.18,-.28,pal.accent);
    for(let a of [-1.25,1.25])for(let zz of [-.35,.35])cylinder(.09,.1,.45,base,a,.22,zz,g,12);
    this.register('sofa','Ghế sofa',g,()=>this.onToast('Chiếc sofa mềm mại là nơi nghỉ chân sau hành trình khám phá.'),{type:'NỘI THẤT'});return g;
  }
  addCoffeeTable(x,y,z,pal){const g=new THREE.Group();g.position.set(x,y,z);this.roomRoot.add(g);const top=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,.14,48),mat('#d9b9ad'));top.position.y=.78;g.add(top);cylinder(.1,.16,.72,mat('#8c6c70'),0,.36,0,g);for(let i=0;i<3;i++){const a=i*Math.PI*2/3;cylinder(.055,.07,.72,mat('#a47e7d'),Math.cos(a)*.7,.36,Math.sin(a)*.7,g,12);}this.register('coffee-table','Bàn trà',g,()=>this.onToast('Trên bàn trà có một tách trà và cuốn sổ nhỏ.'),{type:'NỘI THẤT'});}
  addMemoryWall(pal){for(let i=0;i<4;i++){const g=new THREE.Group();g.position.set(-2.8+i*1.85,2.45,-6.92);this.roomRoot.add(g);box(1.1,1.25,.08,mat('#f6e9df'),0,0,0,g);const pic=new THREE.Mesh(new THREE.PlaneGeometry(.92,1.06),new THREE.MeshBasicMaterial({map:this.makePhotoTexture(i),side:THREE.DoubleSide}));pic.position.z=.05;g.add(pic);if(i===0)this.register('memory-wall','Bức tường kỷ niệm',g,()=>this.onToast('Những tấm ảnh nhỏ được treo thành một bức tường kỷ niệm.'),{type:'KỶ NIỆM'});}}
  addStudyTable(x,y,z,pal){const g=new THREE.Group();g.position.set(x,y,z);this.roomRoot.add(g);const wood=mat('#796b83');box(2.4,.14,1.2,wood,0,1.25,0,g);for(const a of [-1,1])for(const b of [-1,1])cylinder(.06,.08,1.2,wood,a*1.05,.6,b*.48,g,12);const openBook=new THREE.Group();openBook.position.set(0,1.34,0);g.add(openBook);const left=box(.62,.035,.84,mat('#f6ebdc'),-.33,0,0,openBook);left.rotation.y=-.12;const right=box(.62,.035,.84,mat('#f6ebdc'),.33,0,0,openBook);right.rotation.y=.12;for(let i=0;i<5;i++){box(.4,.009,.012,mat('#9b8796'),-.35,.025,-.25+i*.12,openBook);box(.4,.009,.012,mat('#9b8796'),.35,.025,-.25+i*.12,openBook);}this.register('study-table','Bàn nghiên cứu',g,()=>this.onToast('Một cuốn sách đang mở ở trang có dấu sao.'),{type:'NỘI THẤT'});}
  addBedsideTable(x,z,pal){const g=new THREE.Group();g.position.set(x,0,z);this.roomRoot.add(g);box(.85,.75,.75,mat('#916d77'),0,.58,0,g);box(.95,.12,.85,mat('#d2a3a6'),0,1,0,g);cylinder(.04,.04,.08,mat('#dfc59e'),0,.6,.4,g,12);const lampBase=cylinder(.16,.2,.08,mat('#d2b9aa'),0,1.12,0,g,24);const stem=cylinder(.025,.025,.38,mat('#ba9b80'),0,1.34,0,g,12);const shade=new THREE.Mesh(new THREE.ConeGeometry(.22,.28,24),mat('#f6e9dd'));shade.position.set(0,1.62,0);g.add(shade);this.roomRoot.add(g);}
  addGift(x,y,z,pal,name,id){const g=new THREE.Group();g.position.set(x,y,z);this.roomRoot.add(g);const base=box(.58,.45,.52,mat(pal.accent),0,.25,0,g);box(.6,.08,.54,mat('#fff0ea'),0,.5,0,g);box(.08,.08,.58,mat('#f8d5a5'),0,.5,0,g);const bow=sphere(.12,mat('#f6d3ad'),0,.62,0,g);bow.scale.set(1.5,.65,.8);this.register(id,name,g,()=>this.onInteract(id,g),{type:'VẬT PHẨM',pickable:true,radius:.26});this.makePhysicalProp(g,.26);}
  addCollectible(x,y,z,name,id,pal){const g=new THREE.Group();g.position.set(x,y,z);this.roomRoot.add(g);const body=box(.52,.12,.68,mat('#f5e5d9'),0,0,0,g);body.rotation.y=.15;const page=box(.47,.025,.62,mat('#edd9c8'),0,.075,0,g);page.rotation.y=.15;for(let i=0;i<4;i++)box(.32,.009,.012,mat('#a98286'),-.02,.09,-.18+i*.1,g);this.register(id,name,g,()=>this.onInteract(id,g),{type:'VẬT PHẨM',pickable:true,radius:.26});this.makePhysicalProp(g,.28);}
  makePhysicalProp(root,radius=.18){root.userData.physical=true;root.userData.radius=radius;root.userData.rb=null;this.props.push(root);}
  addDecorFrames(pal){for(let i=0;i<3;i++){const g=new THREE.Group();g.position.set(-6.9,2.3+i*.02,-.5+i*1.7);g.rotation.y=Math.PI/2;this.roomRoot.add(g);box(.8,.95,.08,mat('#f5e8df'),0,0,0,g);const p=new THREE.Mesh(new THREE.PlaneGeometry(.66,.8),new THREE.MeshBasicMaterial({map:this.makePhotoTexture(i),side:THREE.DoubleSide}));p.position.z=.05;g.add(p);}}
  addTeaSet(pal){const g=new THREE.Group();g.position.set(2.2,1.4,2.2);this.roomRoot.add(g);const cupMat=mat('#f6e8e0');const cup=new THREE.Mesh(new THREE.CylinderGeometry(.12,.14,.2,24,1,true),cupMat);g.add(cup);const tor=new THREE.Mesh(new THREE.TorusGeometry(.1,.025,8,18,Math.PI*1.5),cupMat);tor.rotation.z=Math.PI/2;tor.position.x=.16;g.add(tor);cylinder(.18,.18,.025,mat('#d5b3a7'),-.4,-.08,0,g);}
  addPuzzleBox(pal){const g=new THREE.Group();g.position.set(4.8,.35,-2.8);this.roomRoot.add(g);box(.8,.55,.65,mat('#8d6d80'),0,0,0,g);const lid=box(.82,.12,.68,mat('#c5a0b0'),0,.34,0,g);sphere(.07,mat('#e5c596'),0,.35,.25,g);this.puzzleBox={group:g,lid,open:false};this.register('puzzle-box','Chiếc hộp ba ngôi sao',g,()=>this.onInteract('puzzle-box',g),{type:'CÂU ĐỐ'});}
  addBirthdaySetup(pal){
    // Party table and a custom tiered cake.
    const table=new THREE.Group();table.position.set(0,0,-2.65);this.roomRoot.add(table);cylinder(1.5,1.5,.16,mat('#f6e5e5'),0,1.0,0,table,48);for(let a=0;a<4;a++){const t=a*Math.PI/2;cylinder(.06,.09,.95,mat('#bd879b'),Math.sin(t)*1.0,.48,Math.cos(t)*1.0,table,12);}
    this.register('party-table','Bàn tiệc',table,()=>this.onToast('Chiếc bánh sinh nhật đang ở ngay giữa bàn.'),{type:'NỘI THẤT'});const cake=new THREE.Group();cake.position.set(0,1.08,0);table.add(cake);cylinder(.72,.72,.42,mat('#fff0ed'),0,.22,0,cake,48);cylinder(.56,.56,.3,mat('#e6a9bb'),0,.58,0,cake,48);cylinder(.36,.36,.24,mat('#fff3eb'),0,.84,0,cake,48);const drip= new THREE.Mesh(new THREE.TorusGeometry(.7,.07,8,48),mat('#f6cbd6'));drip.position.y=.4;cake.add(drip);
    this.candleMeshes=[];for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const holder=cylinder(.055,.055,.32,mat('#ffe2a1'),Math.cos(a)*.28,1.13,Math.sin(a)*.28,cake,12);const flame=new THREE.Mesh(new THREE.SphereGeometry(.065,12,10),new THREE.MeshBasicMaterial({color:'#ffc36a'}));flame.scale.set(.65,1.6,.65);flame.position.set(Math.cos(a)*.28,1.34,Math.sin(a)*.28);cake.add(flame);this.candleMeshes.push(flame);}
    const centerFlame=new THREE.Mesh(new THREE.SphereGeometry(.075,12,10),new THREE.MeshBasicMaterial({color:'#ffcf7c'}));centerFlame.scale.y=1.6;centerFlame.position.y=1.36;cake.add(centerFlame);this.candleMeshes.push(centerFlame);this.cake=cake;this.candleLight=new THREE.PointLight('#ffc982',1.8,5);this.candleLight.position.set(0,2.55,-2.65);this.scene.add(this.candleLight);
    // Balloon clusters.
    for(let i=0;i<10;i++){const a=i/10*Math.PI*2;const ball=sphere(.34,mat(['#e7b8c7','#f2d7c6','#c9b7d7','#fff0e9'][i%4]),Math.cos(a)*3.5,2.1+Math.sin(i*2)*.3,Math.sin(a)*3.5,this.roomRoot);ball.scale.set(.8,1.15,.8);const string=cylinder(.008,.008,.9,mat('#e6d5d5'),ball.position.x,1.55,ball.position.z,this.roomRoot,6);}
    const banner=new THREE.Group();banner.position.set(0,3.15,-6.75);this.roomRoot.add(banner);for(let i=0;i<11;i++){const flag=new THREE.Mesh(new THREE.ConeGeometry(.18,.34,3),mat(i%2?'#d68ca5':'#f3d4c8'));flag.rotation.z=Math.PI;flag.position.set(-2+i*.4,0,0);banner.add(flag);}const title=this.makeTextSprite('HAPPY BIRTHDAY VY');title.position.set(0,3.62,-6.72);this.roomRoot.add(title);
    this.addCollectible(-2.3,.2,2.7,'Tờ giấy kỷ niệm','paper-note',pal);
    this.register('birthday-cake','Bánh sinh nhật',cake,()=>this.onInteract('birthday-cake',cake),{type:'THỔI NẾN'});
    const guestBook=new THREE.Group();guestBook.position.set(-2.5,1.15,-2.65);table.add(guestBook);box(.44,.08,.58,mat('#fff1e8'),0,0,0,guestBook);box(.05,.04,.6,mat('#b9859b'),-.19,.05,0,guestBook);this.register('guest-book','Sổ khách mời',guestBook,()=>this.onInteract('guest-book',guestBook),{type:'NHÂN VẬT ẢO'});
  }
  makeTextSprite(text){const c=document.createElement('canvas');c.width=700;c.height=120;const ctx=c.getContext('2d');ctx.fillStyle='#fff7f3';ctx.font='bold 54px Georgia';ctx.textAlign='center';ctx.fillText(text,350,78);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true}));s.scale.set(3.5,.6,1);return s;}
  addAvatar(name,faceImage,x,z){const g=new THREE.Group();g.position.set(x,0,z);this.roomRoot.add(g);const skin=mat('#e4b7a2'),cloth=mat(['#a88bb3','#9fb5a5','#c88ea1','#809eb5'][this.avatarGroups.length%4]);cylinder(.32,.22,1.15,cloth,0,.72,0,g,24);sphere(.23,mat('#e9c3ad'),0,1.45,0,g);const head=new THREE.Mesh(new THREE.SphereGeometry(.26,32,24),new THREE.MeshStandardMaterial({color:'#e9c3ad',roughness:.9}));head.position.set(0,1.55,0);g.add(head);
    const hair=new THREE.Mesh(new THREE.SphereGeometry(.27,24,16,0,Math.PI*2,0,Math.PI*.62),mat('#4b3745'));hair.position.set(0,1.64,-.02);g.add(hair);
    const faceCanvas=document.createElement('canvas');faceCanvas.width=256;faceCanvas.height=256;const ctx=faceCanvas.getContext('2d');ctx.fillStyle='#eed1c0';ctx.fillRect(0,0,256,256);if(faceImage){ctx.save();ctx.beginPath();ctx.arc(128,128,124,0,Math.PI*2);ctx.clip();ctx.drawImage(faceImage,0,0,256,256);ctx.restore();}else{ctx.fillStyle='#5c4650';ctx.beginPath();ctx.arc(90,115,9,0,Math.PI*2);ctx.arc(165,115,9,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#a56c7e';ctx.lineWidth=5;ctx.beginPath();ctx.arc(128,145,32,.15,Math.PI-.15);ctx.stroke();}
    const tex=new THREE.CanvasTexture(faceCanvas);tex.colorSpace=THREE.SRGBColorSpace;const face=new THREE.Mesh(new THREE.CircleGeometry(.18,32),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide}));face.position.set(0,1.55,.239);g.add(face);
    const label=this.makeTextSprite(name);label.scale.set(1.6,.28,1);label.position.set(0,2.08,0);g.add(label);this.avatarGroups.push(g);return g;
  }
  buildExterior(){
    this.scene.background.set('#b9a8bb');this.hemi.color.set('#f5e5dc');this.hemi.groundColor.set('#54614d');this.hemi.intensity=1.1;this.sun.intensity=1.6;this.sun.position.set(-5,7,4);this.windowLight.intensity=.35;this.roomGlow.intensity=.3;
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(60,60),mat('#718668'));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;this.roomRoot.add(ground);
    const path=new THREE.Mesh(new THREE.PlaneGeometry(6,30),mat('#9a8c8e'));path.rotation.x=-Math.PI/2;path.position.set(0,.015,11);this.roomRoot.add(path);
    const house=new THREE.Group();house.position.set(0,0,-4);this.roomRoot.add(house);box(9,4.2,1.2,mat('#f1d9d7'),0,2.1,0,house);const roof=new THREE.Mesh(new THREE.ConeGeometry(6.5,3.0,4),mat('#806778'));roof.position.set(0,5.4,0);roof.rotation.y=Math.PI/4;roof.scale.set(1,.8,.7);house.add(roof);box(2,2.7,.12,mat('#8c6174'),0,1.35,.66,house);sphere(.07,mat('#e5c99a'),.68,1.3,.75,house);
    for(let x of [-2.7,2.7]){box(1.5,1.35,.14,mat('#faf0e3'),x,2.55,.64,house);box(1.25,1.1,.04,mat('#9bc1c6'),x,2.55,.73,house);box(.05,1.1,.05,mat('#faf0e3'),x,2.55,.77,house);box(1.25,.05,.05,mat('#faf0e3'),x,2.55,.77,house);}
    const bushes=mat('#557c5b');for(let i=0;i<9;i++){const b=sphere(.8,bushes,-5+i*1.25,.55,-2.7,this.roomRoot);b.scale.set(1,.65,.8);}
    for(let i=0;i<8;i++){const t=cylinder(.08,.11,1.4,mat('#6b5447'),-8+i*2,.7,2+i%3,this.roomRoot,10);sphere(.8,mat('#66815b'),-8+i*2,1.8,2+i%3,this.roomRoot).scale.set(1,1.15,1);}
    // A stylised bicycle with spinning wheels for the final ride.
    const bike=new THREE.Group();bike.position.set(5,.15,10);this.roomRoot.add(bike);const metal=mat('#504858',.35,.55);const wheel1=new THREE.Mesh(new THREE.TorusGeometry(.56,.045,10,36),metal);wheel1.position.set(-.75,.62,0);bike.add(wheel1);const wheel2=wheel1.clone();wheel2.position.x=.82;bike.add(wheel2);const hub1=sphere(.08,mat('#c9b8b5'),-.75,.62,0,bike),hub2=sphere(.08,mat('#c9b8b5'),.82,.62,0,bike);const rod=(a,b,r=.035)=>{const d=new THREE.Vector3().subVectors(new THREE.Vector3(...b),new THREE.Vector3(...a));const m=cylinder(r,r,d.length(),metal,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,bike,10);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());};rod([-.75,.62,0],[0,.65,0]);rod([0,.65,0],[.82,.62,0]);rod([-.75,.62,0],[-.25,1.0,0]);rod([-.25,1,0],[.82,.62,0]);rod([-.25,1,0],[0,.65,0]);rod([-.32,1.02,0],[.12,1.02,0]);rod([.74,1.0,0],[.98,1.25,0]);const seat=box(.42,.08,.18,mat('#3f3640'),-.28,1.12,0,bike);seat.rotation.z=-.08;
    const rider=new THREE.Group();rider.position.set(0,1.28,0);bike.add(rider);cylinder(.24,.3,.72,mat('#d08ea2'),0,.25,0,rider,16);sphere(.2,mat('#e2b29e'),0,.78,0,rider);const hair=sphere(.21,mat('#4a3544'),0,.87,-.04,rider);hair.scale.set(1.05,1,.95);this.bike={group:bike,wheels:[wheel1,wheel2],rider};
    this.camera.position.set(0,1.8,5.8);this.camera.lookAt(0,1.8,-3);this.cutscene={phase:0,time:0,started:true,lines:0};this.onToast('');
  }
  addItemToHand(root){if(!root)return false;root.traverse(o=>{if(o.userData.interactId){o.userData.interactId=null}});this.hitMeshes=this.hitMeshes.filter(m=>{let p=m;while(p&&!p.userData.interactId)p=p.parent;return !!p});if(root.parent)root.parent.remove(root);this.camera.add(root);root.position.set(.28,-.22,-.62);root.rotation.set(0,0,0);root.scale.multiplyScalar(.75);root.userData.held=true;return true;}
  dropFromHand(root,slot){if(!root)return;const worldPos=new THREE.Vector3();root.getWorldPosition(worldPos);const worldQ=new THREE.Quaternion();root.getWorldQuaternion(worldQ);this.camera.remove(root);this.roomRoot.add(root);root.position.copy(worldPos);root.quaternion.copy(worldQ);root.scale.multiplyScalar(1/0.75);root.userData.held=false;const id=root.userData.originalId||`dropped-${Date.now()}`;const title=root.userData.originalTitle||'Vật phẩm';this.register(id,title,root,()=>this.onInteract(id,root),{type:'VẬT PHẨM',pickable:true,radius:root.userData.radius||.18});this.makePhysicalProp(root,root.userData.radius||.18);}
  updateClock(realDate){if(!this.clockHands)return;let date=new Date(realDate.getTime()+this.clockOffset*3600000);const minute=date.getMinutes()+date.getSeconds()/60,hour=(date.getHours()%12)+minute/60;this.clockHands.minute.rotation.z=-minute*Math.PI/30;this.clockHands.hour.rotation.z=-hour*Math.PI/6;}
  updateDayNight(elapsed){
    const cycle=elapsed%360,nightFactor=.18,transition=9;let dayFactor;
    const smooth=t=>{t=THREE.MathUtils.clamp(t,0,1);return t*t*(3-2*t);};
    if(cycle<transition){dayFactor=nightFactor+(1-nightFactor)*smooth(cycle/transition);}
    else if(cycle<180){dayFactor=1;}
    else if(cycle<180+transition){dayFactor=1-(1-nightFactor)*smooth((cycle-180)/transition);}
    else if(cycle<360-transition){dayFactor=nightFactor;}
    else{dayFactor=nightFactor+(1-nightFactor)*smooth((cycle-(360-transition))/transition);}
    this.sun.intensity=.2+dayFactor*2.35;this.hemi.intensity=.35+dayFactor*.9;this.roomGlow.intensity=.28+(1-dayFactor)*.9;this.windowLight.intensity=.22+dayFactor*1.12;this.sun.color.set(dayFactor>.48?'#ffe0c5':'#9c9dcf');this.windowLight.color.set(dayFactor>.48?'#f8d4b1':'#a5a9db');const phase=cycle/360;this.sun.position.x=-6+Math.sin(phase*Math.PI*2)*4;this.sun.position.y=3+dayFactor*5;
  }
  updateProps(RAPIER,physicsWorld,dt){if(!physicsWorld)return;for(const prop of this.props){if(prop.userData.held)continue;if(!prop.userData.rb){const p=prop.getWorldPosition(new THREE.Vector3());const rb=physicsWorld.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setLinearDamping(.3).setAngularDamping(.5));physicsWorld.createCollider(RAPIER.ColliderDesc.ball(prop.userData.radius||.18).setRestitution(.24).setFriction(.8),rb);prop.userData.rb=rb;}
      const t=prop.userData.rb.translation();const q=prop.userData.rb.rotation();prop.position.set(t.x,t.y,t.z);prop.quaternion.set(q.x,q.y,q.z,q.w);}
  }
  extinguishCandles(){this.candlesLit=false;this.candleMeshes?.forEach(flame=>flame.visible=false);if(this.candleLight)this.candleLight.intensity=0;this.candleMeshes?.forEach(flame=>{const pos=new THREE.Vector3();flame.getWorldPosition(pos);const puff=new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),new THREE.MeshBasicMaterial({color:'#e8e3e2',transparent:true,opacity:.48,depthWrite:false}));puff.position.copy(pos);this.scene.add(puff);this.smokeParticles.push({mesh:puff,life:1.15});});}
  relightCandles(){this.candlesLit=true;this.candleMeshes?.forEach(flame=>flame.visible=true);if(this.candleLight)this.candleLight.intensity=1.8;}
  update(delta,elapsed,realDate){this.smokeParticles=this.smokeParticles.filter(p=>{p.life-=delta;p.mesh.position.y+=delta*.35;p.mesh.scale.multiplyScalar(1+delta*.42);p.mesh.material.opacity=Math.max(0,p.life*.42);if(p.life<=0){this.scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();return false;}return true;});if(this.currentScene===5&&this.cutscene&&this.cutscene.started){this.updateCutscene(delta);}else{this.updateCamera();}this.updateDayNight(elapsed);this.updateClock(realDate);}
  updateCutscene(delta){const c=this.cutscene;c.time+=delta;if(c.phase===0){this.camera.position.lerp(new THREE.Vector3(0,1.8,6.5),Math.min(1,delta*.35));this.camera.lookAt(0,2,-4);if(c.time>5){c.phase=1;c.time=0;}}
    else if(c.phase===1){this.camera.lookAt(Math.sin(c.time*.18)*1.2,1.55,8);if(c.time>5){c.phase=2;c.time=0;}}
    else if(c.phase===2){if(this.bike){this.bike.group.position.x=5-c.time*.8;this.bike.group.position.z=10-c.time*.4;this.bike.wheels.forEach(w=>w.rotation.z+=delta*4);}if(c.time>7){c.phase=3;c.time=0;this.onInteract('ending-lines');}}
  }
  render(){this.renderer.render(this.scene,this.camera);}
  dispose(){removeEventListener('resize',this.resize);this.renderer.dispose();this.host.innerHTML='';}
}
