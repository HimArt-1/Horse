import { boothIds, entrance, locationOf } from './booth-layout.js';
const radians = degrees => degrees * Math.PI / 180;
const circle = Math.PI*2;

function paint(T,w,h,draw) {
  const c = document.createElement('canvas');
  c.width=w; c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);
  t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=4;
  return t;
}

export function createSite(T, raceImage) {
  const site=new T.Group();
  site.name='E-HORSE';
  const cube=new T.BoxGeometry(), disc=new T.CylinderGeometry(1,1,1,96);
  const leaf=new T.IcosahedronGeometry(1,0), flat=new T.PlaneGeometry();
  const lit=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.68,...extra});
  const light=color=>new T.MeshBasicMaterial({color});
  const image=map=>new T.MeshBasicMaterial({map});
  const black=lit(0x17151e), copper=lit(0xb78550,{metalness:.42}), roof=lit(0x342c3b);
  const oak=lit(0x865032), green=lit(0x192e21), moss=lit(0x465423);
  const glass=lit(0xbae7ff,{roughness:.15,transparent:true,opacity:.09,depthWrite:false});
  const gold=light(0xffc478), white=light(0xffefc8), violet=light(0xeeafff);
  const stone=lit(0xdba872), plum=lit(0x5a344e);
  let seed=71;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  function add(parent,geometry,mat,x,y,z,w,h,d) {
    const obj=new T.Mesh(geometry,mat);
    obj.position.set(x,y,z); obj.scale.set(w,h,d); parent.add(obj);
    return obj;
  }
  const box=(g,m,...coords)=>add(g,cube,m,...coords);
  const cylinder=(g,m,x,y,z,r,h)=>add(g,disc,m,x,y,z,r,h,r);
  function group(name,x=0,z=0,angle=0) {
    const g=new T.Group(); g.name=name; g.position.set(x,0,z); g.rotation.y=angle; site.add(g); return g;
  }
  function ring(g,m,r,y,width) {
    const obj=new T.Mesh(new T.RingGeometry(r-width/2,r+width/2,192),m);
    obj.rotation.x=-Math.PI/2; obj.position.y=y; g.add(obj);
  }
  function radial(color,opacity,shadow=false) {
    const map=paint(T,128,128,c=>{
      const grad=c.createRadialGradient(64,64,0,64,64,64);
      for(const [p,a] of [[0,1],[.23,.62],[.55,.18],[1,0]]) grad.addColorStop(p,'rgba(255,255,255,'+a+')');
      c.fillStyle=grad;c.fillRect(0,0,128,128);
    });
    return new T.MeshBasicMaterial({map,color,transparent:true,opacity,depthWrite:false,
      blending: shadow ? T.NormalBlending : T.AdditiveBlending});
  }
  const pool=radial(0xffa13c,.88), shade=radial(0x000000,.94,true), uv=radial(0xca40ff,.56);
  function wash(g,mat,x,z,w,d,y=.018) {
    add(g,flat,mat,x,y,z,w,d,1).rotation.x=-Math.PI/2;
  }
  function surface(base,tiles,repeat) {
    const t=paint(T,512,512,c=>{
      c.fillStyle=base;c.fillRect(0,0,512,512);
      if(tiles) for(let i=0;i<8;i++) for(let j=0;j<16;j++){
        c.fillStyle='rgba(221,189,169,'+(.05+random()*.09)+')';
        c.fillRect(i*64,j*32,63,31);
      }
      for(let i=0;i<40000;i++){
        c.fillStyle=random()>.5?'#00000028':'#ffe7bb0c';
        c.fillRect(random()*512,random()*512,tiles?2:4,1.4);
      }
    });
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...repeat);
    return lit(0xffffff,{map:t});
  }
  function sign(str,ink='#ffe1a5') {
    return image(paint(T,512,112,c=>{
      c.fillStyle='#16111b';c.fillRect(0,0,512,112);
      c.textAlign='center'; c.textBaseline='middle'; c.fillStyle=ink;
      c.font='600 60px Arial'; c.shadowColor=ink; c.shadowBlur=6; c.fillText(str,256,59);
    }));
  }
  const floor=group('Plaza');
  box(floor,surface('#16211b',false,[13,13]),0,-.21,0,105,.2,105);
  cylinder(floor,surface('#292332',true,[6,6]),0,-.06,0,15,.12);
  ring(floor,violet,14.92,.012,.045);ring(floor,copper,10.5,.012,.09);
  ring(floor,copper,4.2,.012,.06);ring(floor,violet,3.22,.012,.046);
  box(floor,surface('#71402f',false,[8,1]),0,-.07,18.8,84,.1,4.3);
  for(const z of [16.49,21.1]) {
    for(let i=-40;i<=40;i+=2) box(floor,stone,i,.34,z,.05,.87,.05);
    for(const y of [.32,.78]) box(floor,stone,0,y,z,82,.046,.05);
    box(floor,gold,0,.04,z,82,.02,.03);
  }
  for(let i=0;i<20;i++) for(let j=0;j<2;j++)
    box(floor,(i+j)%2?white:black,11+j*.21,0,16.8+i*.21,.21,.015,.21);
  // Inlaid path lights, framing the visitor route.
  const halo=image(paint(T,16,128,c=>{
    const g=c.createLinearGradient(0,0,0,128);
    for(const [p,a] of [[0,0],[.35,.1],[.49,.6],[.5,.9],[.51,.6],[.65,.1],[1,0]])
      g.addColorStop(p,'rgba(194,76,255,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,16,128);
  }));
  halo.transparent=true;halo.depthWrite=false;halo.blending=T.AdditiveBlending;
  function neon(radius,width){
    const mesh=new T.Mesh(new T.RingGeometry(radius-width/2,radius+width/2,192),halo);
    const uv=mesh.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,.5,i<193?0:1);
    mesh.position.y=.029;mesh.rotation.x=-Math.PI/2;floor.add(mesh);
    ring(floor,violet,radius,.031,.048);
  }
  neon(14.63,1.8);neon(3.58,1.2);
  for(const a of boothIds.map(id=>locationOf(id).a)){
    for(const s of [-1,1]){
      const x=7.38*Math.sin(a)+s*.67*Math.cos(a), z=-7.38*Math.cos(a)+s*.67*Math.sin(a);
      box(floor,copper,x,.009,z,.038,.012,6.2).rotation.y=-a;
      for(let i=0;i<6;i++){
        box(floor,gold,x+Math.sin(a)*(i-2.5),.017,z-Math.cos(a)*(i-2.5),.048,.01,.25).rotation.y=-a;
      }
    }
  }
  for(let i=-35;i<=35;i+=5)wash(floor,pool,i,16.68,3.5,7);
  const gate=group('E1',14.5*Math.sin(entrance),-14.5*Math.cos(entrance),-entrance);
  for(const s of [-1,1]){
    box(gate,copper,s*1.25,.012,5, .05,.014,10);
    for(let i=0;i<10;i++) box(gate,gold,s*1.25,.024,i+.45,.065,.018,.3);
  }
  for(const s of [-1,1]){
    box(gate,black,s*1.75,1.58,0,.36,3.18,.48);
    box(gate,violet,s*1.66,1.58,.25,.045,3.15,.02);
    wash(gate,uv,s*1.7,1,3,5);
  }
  box(gate,black,0,3.22,0,3.86,.78,.48);
  add(gate,flat,sign('E1   /   ENTRY'),0,3.22,.25,3.45,.75,1);
  box(gate,roof,0,-.05,-7,3.45,.1,14);
  for(let i=0;i<80;i++) {
    const a=i*circle/80+entrance;
    const g=group('Garden',15.5*Math.sin(a),-15.5*Math.cos(a),-a);
    if(i<2 || i>78) continue;
    for(let j=0;j<7;j++) {
      const r=.2+random()*.34;
      const b=add(g,leaf,j%3?green:moss,random()*1.22-.61,.09,random()*.45,r,r*1.25,r);
      b.rotation.y=random()*6;
    }
    if(i%2===0){
      cylinder(g,black,0,.39,.65,.066,.78);
      cylinder(g,white,0,.76,.65,.069,.23);
      cylinder(g,black,0,.89,.65,.083,.04);
      wash(g,pool,0,.91,2.9,3.5);
    }
    if(i%4===0) wash(g,uv,0,1.33,6,5);
  }
  // A separate line of small trees and uplights outside the commercial footprint.
  for(let i=2;i<47;i++){
    const a=circle*i/48+entrance, r=17+random()*3;
    if(-r*Math.cos(a)>15.3)continue;
    const t=group('Tree',Math.sin(a)*r,-Math.cos(a)*r);
    const height=1.55+random()*1.7;
    box(t,oak,0,height*.48,0,.105,height,.105);
    for(let j=0;j<12;j++){
      const b=j*2.4, col=j%3===0?moss:green;
      add(t,leaf,col,Math.cos(b)*.72,height+random()*.8,Math.sin(b)*.72,.84,.5+random()*.4,.74);
      box(t,copper,Math.cos(b)*.27,height-.4,Math.sin(b)*.27,.05,.92,.05).rotation.set(Math.sin(b)*.72,0,-Math.cos(b)*.72);
      box(t,white,Math.cos(b)*.9,height-.32,Math.sin(b)*.9,.058,.058,.058);
    }
    wash(t,i%3===0?uv:pool,0,0,4,4,-.09);
  }
  const glowWall=image(paint(T,256,256,c=>{
    const grad=c.createLinearGradient(0,0,0,256);
    ['#ffdda4','#b57038','#724020','#c4814a','#442437'].forEach((v,i)=>grad.addColorStop(i/4,v));
    c.fillStyle=grad;c.fillRect(0,0,256,256);
    c.fillStyle='#32152433'; for(let x=0;x<256;x+=12)c.fillRect(x,0,1,256);
  }));
  const screen=raceImage?image(raceImage):sign('E-HORSE');
  for(const id of boothIds){
    const {x,z,a,size:w}=locationOf(id), h=w/2;
    const g=group(id,x,z,-a);
    const edge=w===3?gold:violet;
    wash(g,shade,0,0,w*2,w*2);
    wash(g,pool,0,h+.5,w*1.7,3.9,.025);
    box(g,black,0,.08,0,w,.16,w);
    box(g,oak,0,.165,0,w-.07,.025,w-.07);
    box(g,gold,0,.09,h,.82*w,.024,.02);
    box(g,black,0,2.32,0,w,.16,w);
    box(g,roof,0,2.405,0,w-.1,.018,w-.1);
    box(g,black,0,1.18,-h+.04,w,2.27,.08);
    for(let j=0;j<w*7;j++){
      box(g,oak,-h+.074+j/7,1.2,-h,.082,2.07,.038);
    }
    box(g,edge,0,.14,-h-.026,w-.14,.035,.016);
    box(g,gold,0,2.19,-h-.026,w-.14,.035,.016);
    add(g,flat,sign('E-HORSE   /   '+id),0,1.42,-h-.032,1.47,.33,1).rotation.y=Math.PI;
    wash(g,uv,0,-h,w*1.45,2.8,.024);
    add(g,flat,glowWall,0,1.19,-h+.085,w-.1,2.12,1);
    for(const s of [-1,1]){
      box(g,edge,0,2.39,s*h,w,.024,.018);
      box(g,edge,s*h,2.39,0,.018,.024,w);
      box(g,oak,s*(h-.075),1.17,-.1,.08,2.14,w-.3);
      box(g,white,s*(h-.121),2.16,-.1,.016,.024,w-.3);
      box(g,gold,s*(h-.121),1.14,-h+.11,.022,1.95,.022);
      for(let j=0;j<w*7;j++){
        const z0=-h+.085+j/7;
        box(g,j%4===0?copper:black,s*(h-.025),1.21,z0,.062,2.16,.064);
      }
      box(g,black,s*(h-.046),1.2,h-.04,.095,2.22,.1);
      box(g,copper,s*(h-.12),1.2,h-.048,.018,2.1,.026);
      box(g,glass,s*(h-.27),1.21,h-.045,.37,2.02,.01);
      for(let j=0;j<3;j++)box(g,black,s*(h-.15-j*.125),1.21,h,.041,2.13,.045);
    }
    box(g,black,0,2.16,h-.03,w,.28,.1);
    add(g,flat,sign('E-HORSE   /   '+id),0,2.16,h+.03,1.24,.26,1);
    box(g,white,0,2.009,h-.052,w-.18,.021,.023);
    for(const x0 of [-w*.26,w*.26]){
      wash(g,pool,x0,.2,w*.8,w*.9,.185);
      cylinder(g,white,x0,2.217,0,.09,.042);
    }
    for(const y of [.75,1.32]){
      box(g,oak,0,y,-h+.29,w-.31,.055,.37);
      box(g,white,0,y+.018,-h+.48,w-.32,.016,.012);
      for(let j=0;j<w*3-1;j++){
        const x=-h+.35+j*.333,t=.12+random()*.23;
        box(g,j%2===0?plum:stone,x,y+.03+t/2,-h+.32,.17,t,.14);
        box(g,gold,x,y+.02+t*.52,-h+.393,.075,.04,.01);
      }
    }
    box(g,stone,0,.56,h-.58,w*.52,.78,.49);
    box(g,black,0,.972,h-.58,w*.55,.057,.52);
    box(g,gold,0,.91,h-.33,w*.51,.027,.02);
    for(let j=-1;j<=1;j++){
      cylinder(g,j===0?stone:plum,j*.25,1.12,h-.56,.068,.24);
      cylinder(g,gold,j*.25,1.26,h-.56,.05,.058);
    }
    add(g,flat,sign(id),0,.595,h-.325,.58,.145,1);
    box(g,glass,0,1.19,h-.58,w*.51,.38,.48);
    box(g,copper,0,1.39,h-.34,w*.52,.018,.018);
  }
  const hub=group('C');
  cylinder(hub,black,0,.11,0,3,.22);
  cylinder(hub,oak,0,.23,0,2.94,.03);
  cylinder(hub,black,0,2.56,0,3,.28);
  cylinder(hub,roof,0,2.71,0,2.94,.02);
  cylinder(hub,violet,0,2.67,0,3.012,.033);
  cylinder(hub,gold,0,2.412,0,2.96,.023);
  ring(hub,violet,1.56,2.729,.025);
  cylinder(hub,black,0,1.31,0,1.12,2.24);
  for(let i=0;i<64;i++){
    const a=i*circle/64, x=Math.sin(a), z=Math.cos(a);
    if(i>3&&i<61) {
      cylinder(hub,i%4===0?copper:black,x*2.91,1.33,z*2.91,.039,2.17);
      if(i%4===0) cylinder(hub,violet,x*2.87,1.33,z*2.87,.017,2.15);
      box(hub,glass,x*2.86,1.33,z*2.86,.285,2.15,.009).rotation.y=a;
    }
    if(i%8===0) {
      wash(hub,pool,x*2.3,z*2.3,1.8,1.8,.267);
      cylinder(hub,white,x*2.3,2.39,z*2.3,.075,.035);
      wash(hub,uv,3.2*x,3.2*z,4.4,4.4);
      add(hub,flat,screen,1.135*x,1.57,1.135*z,.91,.56,1).rotation.y=a;
      cylinder(hub,copper,1.99*x,.58,1.99*z,.12,.67);
      box(hub,oak,1.99*x,.93,1.99*z,.34,.21,.6).rotation.y=a;
    }
  }
  add(hub,flat,sign('E-HORSE'),0,2.54,3.015,1.54,.32,1);
  return site;
}

// Batch repeated architectural details for mobile GPUs. Keep the source groups editable.
function batch(T,site) {
  const batches=new Map();
  site.updateMatrixWorld(true);
  site.traverse(m=>{
    if(!m.isMesh) return;
    const key=m.geometry.uuid+m.material.uuid;
    if(!batches.has(key)) batches.set(key,[]);
    batches.get(key).push(m);
  });
  const model=new T.Group();
  for(const parts of batches.values()) {
    const {geometry,material}=parts[0];
    const mesh=new T.InstancedMesh(geometry,material,parts.length);
    parts.forEach((part,i)=>mesh.setMatrixAt(i,part.matrixWorld));
    model.add(mesh);
  }
  return model;
}

function makeViewer(T,canvas,onPick) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(40,1,.1,160);
  scene.background=new T.Color(0x0e0b13);
  scene.fog=new T.FogExp2(0x0e0b13,.012);
  const sun=new T.DirectionalLight(0xffdeb4,1.46);
  sun.position.set(-9,15,7);
  scene.add(sun,new T.HemisphereLight(0xffe3ff,0xc18264,1.34));
  const spot=new T.PointLight(0xffcc8c,0,4,1.5);
  const accent=new T.PointLight(0xcd52ff,0,5,1.5);
  scene.add(spot,accent);
  const texture=new T.TextureLoader().load('images/champion-racing.jpg',()=>render());
  texture.colorSpace=T.SRGBColorSpace;
  scene.add(batch(T,createSite(T,texture)));
  const labels=[], picks=[],ray=new T.Raycaster();
  const hidden=new T.MeshBasicMaterial({visible:false});
  for(const id of [...boothIds,'C','E1']){
    const {x,z,a,size}=id==='C'?{x:0,z:0,a:0,size:6}:id==='E1'?{x:16.7*Math.sin(entrance),z:-16.7*Math.cos(entrance)}:locationOf(id);
    const tag=paint(T,192,100,c=>{
      const tint=id.startsWith('B')?'#dec0ff':'#ffdc99';
      c.fillStyle='#130f18'; c.fillRect(6,5,180,90);
      c.strokeStyle=tint;c.lineWidth=4;c.strokeRect(6,5,180,90);
      c.fillStyle=tint;c.textAlign='center';c.font='bold 73px Arial';c.fillText(id,96,76);
    });
    const sprite=new T.Sprite(new T.SpriteMaterial({map:tag,depthTest:false,depthWrite:false,fog:false}));
    sprite.userData.normal=tag;
    if(boothIds.includes(id)) sprite.userData.booked=paint(T,192,158,c=>{
      c.fillStyle='#391a1b'; c.fillRect(4,4,184,150);
      c.strokeStyle='#ffb6a3'; c.lineWidth=5; c.strokeRect(4,4,184,150);
      c.textAlign='center'; c.fillStyle='#fff1df'; c.font='bold 72px Arial'; c.fillText(id,96,73);
      c.fillStyle='#ffb6a3'; c.font='bold 46px Arial'; c.fillText('محجوز',96,129);
    });
    sprite.position.set(x,id==='E1'?4.6:3,z);
    sprite.renderOrder=10; sprite.name=id; labels.push(sprite);
    if(id!=='E1'){
      const hit=new T.Mesh(new T.BoxGeometry(size,2.7,size),hidden);
      hit.position.set(x,1.35,z);hit.rotation.y=-a;hit.name=id;
      picks.push(hit,sprite);scene.add(hit);
    }
    scene.add(sprite);
  }
  let id='site', overview=true, distance=1, yaw=0, pitch=0, frame=0;
  const focus=new T.Vector3(), point=new T.Vector3(), end=new T.Vector3();
  function render() {
    if(!canvas.clientHeight) return;
    camera.lookAt(focus);
    scene.fog.density=overview ? .39/distance : .054;
    spot.intensity=overview?0:5;
    accent.intensity=overview?0:3.6;
    if(!overview){
      const a=id==='C'?0:locationOf(id).a;
      const r=id==='C'?2.5:.6;
      spot.position.copy(point).add(new T.Vector3(-r*Math.sin(a),.81,r*Math.cos(a)));
      accent.position.copy(point).add(new T.Vector3(1.94*Math.cos(a),-.99,1.94*Math.sin(a)));
    }
    const pixels=Math.min(canvas.clientWidth,canvas.clientHeight);
    for(const tag of labels){
      tag.visible=overview;
      const booked=reserved.has(tag.name);
      const width=tag.name==='E1' ? Math.min(38,pixels*.076)
        : Math.min(booked?62:54,pixels*(booked ? .10 : .088));
      const scale=width*2*Math.tan(radians(camera.fov/2))*tag.position.distanceTo(camera.position)/canvas.clientHeight;
      tag.material.map=booked?tag.userData.booked:tag.userData.normal;
      tag.scale.set(scale,scale*(booked ? .82 : .52),1);
    }
    renderer.render(scene,camera);
  }
  function destination() {
    end.setFromSphericalCoords(distance,Math.PI/2-pitch,yaw).add(point);
  }
  function view(next,animate=true) {
    cancelAnimationFrame(frame);
    id=next; overview=id==='site'||id==='top';
    const h=canvas.clientHeight, w=canvas.clientWidth;
    if(!w||!h) return;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();
    const span=2*Math.tan(radians(camera.fov/2))*Math.min(1- Math.min(.29,100/h),w/h*.93);
    if(overview){
      // Leave the northern entry tag clear of the toolbar on short screens.
      const inset=Math.max(0,Math.min(1,(520-h)/180));
      point.set(0,0,id==='top'?1.9-3.4*inset:3.3-2.1*inset);
      yaw=0; pitch=radians(id==='top'?89.95:47);distance=(id==='top'?39:34)/span;
    }else if(id==='C'){
      point.set(0,1.28,0); yaw=.18; pitch=.31; distance=8.2/span;
    }else{
      const {x,z,a,size}=locationOf(id);
      point.set(x,1.2,z);yaw=-a+.44;pitch=.235;distance=(size+2.25)/span;
    }
    destination();
    if(!animate||matchMedia('(prefers-reduced-motion: reduce)').matches){
      focus.copy(point);camera.position.copy(end);render();return;
    }
    const from=camera.position.clone(), start=focus.clone(), now=performance.now();
    const lift=from.distanceTo(end)*.24;
    function move(time){
      const t=Math.min(1,(time-now)/740), u=t*t*(3-2*t);
      focus.lerpVectors(start,point,u);
      camera.position.lerpVectors(from,end,u);
      camera.position.y+=4*u*(1-u)*lift;
      render();
      if(t<1)frame=requestAnimationFrame(move);
    }
    frame=requestAnimationFrame(move);
  }
  let drag;
  canvas.onpointerdown=e=>{
    if(!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false};
  };
  canvas.onpointermove=e=>{
    if(!drag||!e.isPrimary) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)<5&&!drag.moved)return;
    drag.moved=true;cancelAnimationFrame(frame);
    yaw=drag.yaw-dx*.009;
    pitch=T.MathUtils.clamp(drag.pitch+dy*.006,overview ? .47 : .1,1.56);
    destination();focus.copy(point);camera.position.copy(end);render();
  };
  canvas.onpointercancel=()=>{drag=null};
  canvas.onpointerup=e=>{
    if(!e.isPrimary)return;
    const tap=drag&&!drag.moved;drag=null;
    if(!tap||!overview)return;
    const b=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera);
    const hit=ray.intersectObjects(picks,false)[0];
    if(hit)onPick(hit.object.name);
  };
  new ResizeObserver(()=>{if(canvas.clientWidth)view(id,false)}).observe(canvas);
  view.refresh=render;
  return view;
}

const tour=document.getElementById('boothTour');
const canvas=document.getElementById('tourCanvas');
const hint=document.getElementById('tourHint');
let current='site',viewer,loading;
function select(id,animate=true){
  current=id;
  const name=document.getElementById('tourName'),details=document.getElementById('tourDetails');
  const price=document.getElementById('tourPrice');
  price.replaceChildren();
  for(const b of tour.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed',String(b.dataset.view===id));
  if(boothIds.includes(id)){
    const large=id[0]==='A';
    name.textContent='بوث '+id;
    details.textContent=large?'الفئة الكبيرة · ٣ × ٣ م':'الفئة الصغيرة · ٢ × ٢ م';
    price.textContent=priceOf(id);
  }else if(id==='C'){
    name.textContent='جناح السباقات';
    details.textContent='جناح دائري بقطر ٦ أمتار في وسط المنطقة.';
  }else{
    name.textContent='١٤ بوثًا حول الجناح';
    details.textContent='٧ بوثات كبيرة و٧ صغيرة. المدخل بين B1 وA5، والمضمار أمام المنطقة.';
  }
  showAvailability();
  if(viewer){
    viewer(id,animate);
    hint.textContent=id==='site'||id==='top'?'اسحب للتدوير أو اضغط على بوث':'اسحب لتدوير المجسّم';
  }
}
for(const id of boothIds){
  const button=document.createElement('button');
  button.type='button';button.dataset.view=id;button.textContent=id;
  button.setAttribute('aria-label','بوث '+id);
  document.getElementById('tier'+id[0]).append(button);
}
tour.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>select(b.dataset.view));
document.getElementById('tourClose').onclick=()=>tour.close();
function fallback(){
  viewer=null;canvas.hidden=true;document.getElementById('tourPoster').hidden=false;
  tour.querySelector('.tour-tools').hidden=true;
  hint.textContent='اختر رقم البوث لعرض السعر';
}
canvas.addEventListener('webglcontextlost',fallback);
for(const open of document.querySelectorAll('[data-tour]')){
  open.onclick=async()=>{
    tour.showModal();
    availability='loading';
    refreshStatus();
    select(open.dataset.tour,false);
    if(loading)return;
    loading=true;
    try{
      const T=await import('./vendor/three/build/three.module.js');
      viewer=makeViewer(T,canvas,select);
      canvas.hidden=false;document.getElementById('tourPoster').hidden=true;
      select(current,false);
    }catch(err){console.warn('3D preview unavailable',err);fallback();}
  };
}

const el=id=>document.getElementById(id);
const booking=el('booking'), form=el('bookingForm'), submit=form.querySelector('[type=submit]');
const fields=[form.elements.namedItem('name'),form.elements.namedItem('phone')];
const priceOf=id=>document.querySelector('#rentals [data-tier="'+id[0]+'"] td').textContent;
const offline=location.protocol==='file:';
let reserved=new Set(), availability='loading', requestVersion=0;
let selection, reviewing=false, sending=false, requestId;

function showAvailability(){
  const ready=availability==='ready', chosen=boothIds.includes(current), booked=reserved.has(current);
  const status=el('tourStatus'), note=el('availabilityNote');
  status.hidden=!chosen||!ready;
  status.textContent=booked?'محجوز':'متاح';
  status.classList.toggle('booked',booked);
  el('reserveBooth').hidden=!ready||!chosen||booked;
  el('retryStatus').hidden=availability!=='error'||offline;
  note.textContent=offline?'الحجز متاح عبر الموقع المتصل بالإنترنت.':
    availability==='error'?'تعذّر التحقق من التوافر.':
    !ready?'جارٍ التحقق من التوافر…':
    !chosen?'اختر رقم البوث · المتاح '+(boothIds.length-reserved.size).toLocaleString('ar-EG')+' من '+boothIds.length.toLocaleString('ar-EG'):
    booked?'هذا البوث محجوز. اختر بوثًا آخر.':'';
  for(const button of tour.querySelectorAll('.tour-picker button')){
    const id=button.dataset.view, taken=reserved.has(id);
    button.classList.toggle('booked',taken);
    button.setAttribute('aria-label','بوث '+id+(taken?' محجوز':ready?' متاح':''));
    button.title=taken?'محجوز':ready?'متاح':'';
  }
}

async function refreshStatus(){
  const version=++requestVersion;
  try{
    if(offline) throw new Error();
    const response=await fetch('/api/bookings',{cache:'no-store',signal:AbortSignal.timeout(9000)});
    const data=await response.json();
    if(!response.ok||!Array.isArray(data.reserved)) throw new Error();
    if(version!==requestVersion) return;
    const changed=reserved.size!==data.reserved.length||data.reserved.some(id=>!reserved.has(id));
    reserved=new Set(data.reserved.filter(id=>boothIds.includes(id)));
    availability='ready';
    if(changed) viewer?.refresh();
  }catch{
    if(version!==requestVersion) return;
    availability='error';
  }
  showAvailability();
}
el('retryStatus').onclick=()=>{availability='loading';showAvailability();refreshStatus();};
function poll(){if(tour.open&&!document.hidden&&!offline&&!sending) refreshStatus();}
setInterval(poll,15000);
document.addEventListener('visibilitychange',poll);
window.addEventListener('online',poll);

function stage(review){
  reviewing=review;
  for(const input of fields) input.readOnly=review;
  el('bookingTitle').textContent=review?'مراجعة الحجز':'بيانات الحجز';
  el('bookingError').textContent='';
  el('bookingEdit').hidden=!review;
  submit.textContent=review?'تأكيد الحجز وإرسال الطلب':'مراجعة الحجز';
  submit.disabled=false;
}
el('reserveBooth').onclick=()=>{
  if(!boothIds.includes(current)||reserved.has(current)||availability!=='ready'||sending) return;
  selection=current;
  requestId=crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g,
    c=>(Number(c) ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> (c/4)).toString(16));
  el('bookingBooth').textContent=selection;
  el('bookingPrice').textContent=priceOf(selection);
  form.reset();form.hidden=false;el('bookingSuccess').hidden=true;
  stage(false);
  booking.showModal();fields[0].focus();
};
el('bookingEdit').onclick=()=>{stage(false); fields[0].focus();};
el('bookingClose').onclick=()=>booking.close();
el('bookingDone').onclick=()=>{booking.close();select('site');};
booking.oncancel=e=>{if(sending)e.preventDefault();};
booking.onclose=()=>{form.reset();poll();};
form.onsubmit=async event=>{
  event.preventDefault();
  if(sending) return;
  const name=fields[0].value.trim(), phone=fields[1].value.trim();
  const error=el('bookingError');
  if(!reviewing){
    if(!/^[\p{L}\p{M} .’'-]+$/u.test(name)||(name.match(/\p{L}/gu)||[]).length<2){
      error.textContent='أدخل اسمًا صحيحًا من حرفين على الأقل.';fields[0].focus();return;
    }
    const digits=phone.replace(/[٠-٩۰-۹]/g,d=>d.charCodeAt(0)&15).replace(/[\s()-]/g,'').replace(/^00/,'+');
    if(!/^(?:(?:0?|\+?966)5\d{8}|\+(?!966)[1-9]\d{7,14})$/.test(digits)){
      error.textContent='أدخل جوالًا سعوديًا أو رقمًا دوليًا يبدأ برمز الدولة مع +.';fields[1].focus();return;
    }
    stage(true);el('bookingTitle').focus();return;
  }
  sending=true;
  ++requestVersion;
  el('bookingClose').disabled=el('bookingEdit').disabled=submit.disabled=true;
  submit.textContent='جارٍ الإرسال…'; error.textContent='';
  try{
    const response=await fetch('/api/bookings',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({booth:selection,id:requestId,name,phone}),signal:AbortSignal.timeout(15000)});
    const data=await response.json();
    if(response.status===409||(response.ok&&data.reserved&&data.booth===selection)){
      reserved.add(selection);showAvailability();viewer?.refresh();
      if(response.status===409){
        error.textContent='سبق حجز هذا البوث. عُد إلى المخطط لاختيار موقع آخر.';
        el('bookingEdit').hidden=true; submit.disabled=true;submit.textContent='محجوز';return;
      }
      form.hidden=true;form.reset();
      el('bookingTitle').textContent='تم الحجز المبدئي';
      const link=document.querySelector('.closing-contact a[href*="wa.me"]').href;
      el('bookingWhatsapp').href=link+'?text='+encodeURIComponent('السلام عليكم، أرغب في متابعة حجزي للبوث '+selection+' في سمر الميدان.');
      el('bookingSuccess').hidden=false;
      el('bookingTitle').focus();
    }else{
      stage(true);
      error.textContent=response.status===429?'محاولات كثيرة. حاول مجددًا بعد ١٥ دقيقة.':
        response.status===400?'تحقّق من الاسم ورقم التواصل.':'تعذّر إرسال الطلب. حاول مجددًا.';
    }
  }catch{
    stage(true);
    error.textContent='لم يصل تأكيد الحجز. تحقّق من الاتصال وأعد الإرسال.';
  }finally{
    sending=false;el('bookingClose').disabled=el('bookingEdit').disabled=false;
  }
};
