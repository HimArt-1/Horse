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
  const gold=light(0xffc478), white=light(0xffefc8), violet=light(0xeeafff);
  const stone=lit(0xdba872);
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
  // Printed panels share their artwork across the two booth sizes.
  const walnut=lit(0x612f25,{roughness:.42}), rim=lit(0x402024), bronze=lit(0xbc8063,{metalness:.34});
  const alabaster=lit(0xffeddc,{emissive:0x9a6759}), bulb=light(0xfff7d5);
  const warm=radial(0xffae64,.63), purple=radial(0xe489ff,.38);

  function artwork(w,h,draw) {
    return image(paint(T,w,h,c=>{
      c.scale(w,h);
      draw(c);
      // A fine grain keeps the illuminated prints distinct from the solid frame.
      c.fillStyle='#32142b10';
      for(let i=0;i<w*h*.05;i++)c.fillRect(random(),random(),1/w,1/h);
    }));
  }
  function fill(c,colors,sideways=false) {
    const g=c.createLinearGradient(0,0,sideways?1:0,sideways?0:1);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    c.fillStyle=g;c.fillRect(0,0,1,1);
  }
  function glow(c,x,y,w,h,color) {
    c.save();c.translate(x,y);c.scale(w,h);
    const grad=c.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,color);grad.addColorStop(1,'rgba(255,178,106,0)');
    c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore();
  }
  function wave(c,y,a,b,end,color) {
    c.beginPath();c.moveTo(0,y);c.bezierCurveTo(.34,a,.64,b,1,end);
    c.lineTo(1,1);c.lineTo(0,1);c.closePath();c.fillStyle=color;c.fill();
  }
  function triangle(c,x,y,w,h,color,outline=false){
    c.beginPath();c.moveTo(x,y-h*.5);c.lineTo(x+w*.5,y+h*.5);c.lineTo(x-w*.5,y+h*.5);c.closePath();
    if(outline){c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}
  }
  function emblem(c,x,y,w,h) {
    for(let row=0;row<3;row++)for(let j=0;j<=row;j++)
      triangle(c,x+(j-row/2)*w*1.26,y+row*h*1.23,w,h,'#673728');
  }
  const bigFront=artwork(1024,320,c=>{
    fill(c,['#a87159','#eec6a6','#f4d4be','#d9a889']);
    wave(c,.89,.09,.98,.66,'#c4899a');wave(c,1,.5,1,.75,'#945772');
    emblem(c,.84,.2,.036,.123);
  });
  const bigSide=artwork(768,640,c=>{
    fill(c,['#a97260','#e4b698','#e7c5af','#dcb495']);
    wave(c,.53,.45,.79,.77,'#bd849b');wave(c,.72,.56,.89,.91,'#834864');
    emblem(c,.48,.2,.065,.078);
  });
  const smallSide=artwork(640,768,c=>{
    fill(c,['#bc8e90','#f2d8cf','#f5dcdc','#edd5ca']);
    wave(c,.45,.36,.73,.61,'#a36eb1');wave(c,.6,.45,.77,.66,'#fff0dc');
    wave(c,.61,.46,.78,.67,'#52292a');
  });
  const band=artwork(124,1024,c=>{
    fill(c,['#fff2d4','#eac0ac','#fff4e1'],true);
    c.lineWidth=.012;
    for(let i=0;i<9;i++)for(const s of [-1,1]){
      const y=(i+.5)/9;
      triangle(c,.5,y+s*.034,.18,s*.023,'#55241b',true);
      for(const u of [.38,.62]) triangle(c,u,y+s*.012,.18,s*.019,'#55241b',true);
    }
  });
  const fascia=artwork(768,154,c=>{
    fill(c,['#bd9494','#f8e6dc','#fff2ea']);
    wave(c,1,1.35,.05,.56,'#ffedd9');wave(c,1.04,1.38,.1,.6,'#a675bc');
  });
  const smallFront=artwork(768,360,c=>{
    fill(c,['#97604a','#542821','#421d22']);
    wave(c,.76,.93,.33,.44,'#ffd9f6');wave(c,.78,.95,.35,.46,'#ac79bd');
    wave(c,.87,.95,.4,.59,'#fce5da');
    c.lineWidth=.004;
    for(let i=0;i<10;i++){
      const x=.067+i*.096;
      for(const side of [-1,1]){
        triangle(c,x,.36+side*.055,.04,-side*.08,'#fff2d4',true);
        triangle(c,x+.044,.36+side*.055,.036,side*.08,'#ffdec1',true);
      }
    }
  });
  function inside(large,back){
    return artwork(768,512,c=>{
      fill(c,large?['#864933','#d79360','#f0b782','#a46442']:['#321313','#62291b','#48211a','#2e1416']);
      for(const x of large?[.18,.5,.82]:[.26,.74])glow(c,x,.25,.29,.62,large?'#fff0b6db':'#ffb15b73');
      if(large&&back){
        for(let i=0;i<15;i++)triangle(c,.5+(i-7)*.064,.44,.057,.069,'#995439');
        triangle(c,.5,.352,.057,.069,'#995439');
        c.fillStyle='#a76046';c.fillRect(0,.49,1,.015);
      }
      fill(c,['#33101a91','#33101a00','#33101a00','#33101a00','#33101a91'],true);
    });
  }
  const largeWall=inside(true,true),largeLiner=inside(true,false),smallWall=inside(false,true);
  const ceiling=artwork(512,512,c=>{
    fill(c,['#8f5641','#c88968','#9b644a']);
    for(const x of [.2,.5,.8]) for(const y of [.25,.75])glow(c,x,y,.27,.33,'#ffcc82db');
  });
  const roofSkin=artwork(512,512,c=>{
    fill(c,['#4a2a36','#57313b','#402331']);
    c.strokeStyle='#241421';c.lineWidth=.009;c.strokeRect(.027,.027,.946,.946);
    c.strokeStyle='#9a655b';c.lineWidth=.003;c.strokeRect(.032,.032,.936,.936);
  });
  const lanternSkin=artwork(128,256,c=>{
    fill(c,['#eba25c','#fff0a6','#ffbf6c']);
    c.strokeStyle='#763f24';c.lineWidth=.034;
    for(let row=0;row<6;row++)for(let col=0;col<3;col++){
      c.beginPath();c.moveTo(col/3,row/6);c.lineTo((col+.5)/3,(row+1)/6);
      c.lineTo((col+1)/3,row/6);c.stroke();
    }
  });
  const postGeo=new T.CylinderGeometry(1,1,1,16);
  const post=(g,mat,x,y,z,r,h)=>add(g,postGeo,mat,x,y,z,r,h,r);
  function lantern(g,x,z){
    box(g,rim,x,.06,z,.24,.12,.24);
    box(g,lanternSkin,x,.32,z,.19,.42,.19);
    box(g,bronze,x,.55,z,.24,.052,.24);
    for(const a of [-.1,.1])for(const b of [-.1,.1])box(g,rim,x+a,.32,z+b,.018,.46,.018);
    add(g,leaf,bronze,x,.62,z,.105,.09,.105);
    wash(g,pool,x,z,1.85,1.85,.032);
    add(g,flat,warm,x,.35,z+.11,.75,.88,1);
  }
  const blossom=lit(0xe597d8,{emissive:0x76255f});
  function planter(g,x,z){
    wash(g,shade,x,z,1.3,1.36);
    post(g,rim,x,.13,z,.31,.24);
    post(g,bronze,x,.25,z,.317,.03);
    for(let i=0;i<40;i++){
      const a=i*2.4,r=.29*Math.sqrt(i/40),dx=Math.sin(a)*r,dz=Math.cos(a)*r;
      const h=.16+random()*.32;
      add(g,leaf,i%3?green:moss,x+dx,.22+h*.45,z+dz,.071,h*.56,.071).rotation.set(dz*2,0,-dx*2);
      if(i%2) add(g,leaf,blossom,x+dx*1.5,.22+h,z+dz*1.5,.034,.072,.034);
    }
  }
  const panel=(g,m,x,y,z,w,h,angle=0)=>{
    const plane=add(g,flat,m,x,y,z,w,h,1);plane.rotation.y=angle;return plane;
  };
  for(const id of boothIds){
    const {x,z,a,size:w}=locationOf(id), h=w/2, large=w===3;
    const g=group(id,x,z,-a), top=2.45, wallHeight=top-.12;
    wash(g,shade,0,0,w*2.12,w*2.12);
    wash(g,shade,0,0,w*1.58,w*1.67,.022);
    wash(g,warm,0,h+.16,w*1.48,3.2,.026);
    wash(g,purple,0,-h,w*1.7,3.4,.028);
    box(g,rim,0,.065,0,w,.13,w);
    box(g,oak,0,.138,0,w-.16,.022,w-.16);
    box(g,walnut,0,top+.067,0,w+.074,.134,w+.074);
    box(g,bronze,0,top+.139,0,w+.05,.012,w+.05);
    panel(g,roofSkin,0,top+.147,0,w,w).rotation.x=-Math.PI/2;
    panel(g,ceiling,0,top-.004,0,w-.14,w-.14).rotation.x=Math.PI/2;
    // Front faces +Z. Keep the counter and the openwork separate from the prints.
    box(g,rim,0,1.28,-h+.06,w-.15,2.36,.09);
    panel(g,large?largeWall:smallWall,0,1.285,-h+.11,w-.18,wallHeight);
    panel(g,large?bigSide:smallSide,0,1.285,-h+.012,w-.15,wallHeight,Math.PI);
    for(const s of [-1,1]){
      const turn=s*Math.PI/2;
      for(const end of [-1,1]) box(g,walnut,s*(h-.057),1.28,end*(h-.057),.114,2.35,.114);
      box(g,rim,s*(h-.062),1.28,0,.09,2.36,w-.2);
      panel(g,large?bigSide:smallSide,s*(h-.014),1.285,0,w-.21,wallHeight,turn);
      panel(g,large?largeLiner:smallWall,s*(h-.11),1.285,0,w-.18,wallHeight,-turn);
      if(large){
        const cx=s*(h-.269),dy=.36;
        for(const k of [-1,1]) box(g,walnut,cx+k*.143,1.725,h-.065,.046,1.45,.108);
        for(let j=0;j<5;j++)box(g,walnut,cx,1.003+j*dy,h-.065,.28,.04,.1);
        for(let j=0;j<4;j++)for(const k of [-1,1])
          box(g,walnut,cx,1.003+(j+.5)*dy,h-.064,.034,.438,.057).rotation.z=k*.66;
      }else{
        panel(g,band,s*(h-.01),1.288,h-.226,.224,2.31,turn);
        box(g,bulb,s*(h-.01),1.285,h-.337,.012,2.3,.009);
        panel(g,band,s*(h-.111),1.55,h-.225,.216,1.024,-turn);
      }
      lantern(g,s*(h+.27),h-.08);
      if(large)planter(g,s*(h+.35),h-.74);
    }
    box(g,walnut,0,.549,h-.084,w-.18,.853,.124);
    panel(g,large?bigFront:smallFront,0,.54,h-.018,w-.224,.817);
    box(g,large?walnut:alabaster,0,.995,h-.098,w-.204,.088,.38);
    box(g,large?bronze:bulb,0,.948,h+.064,w-.253,.013,.013);
    if(!large){
      box(g,walnut,0,2.256,h-.064,w-.2,.387,.123);
      panel(g,fascia,0,2.299,h,w-.224,.292);
      box(g,rim,0,2.101,h-.047,w-.206,.085,.114);
    }
    if(!large){
      box(g,walnut,0,2.109,h-.409,w-.23,.086,.71);
      panel(g,ceiling,0,2.064,h-.409,w-.231,.708).rotation.x=Math.PI/2;
    }
    const soffit=large?top:2.064;
    for(const lx of large?[-.88,0,.88]:[-.43,.43])for(const lz of large?[-.81,.8]:[.58]){
      post(g,bronze,lx,soffit-.015,lz,.088,.027);
      post(g,bulb,lx,soffit-.032,lz,.07,.012);
      panel(g,warm,lx,soffit-.053,lz,.4,.24);
      wash(g,warm,lx,lz,1.18,1.32,.156);
    }
  }
  const hub=group('C');
  cylinder(hub,rim,0,.067,0,3,.134);
  cylinder(hub,oak,0,.14,0,2.998,.018);
  ring(hub,gold,3.014,.055,.04);
  // Trim a triangulated shell at ground level and cut the arch through its front.
  const shell=new T.IcosahedronGeometry(3,4), src=shell.attributes.position;
  const vertices=[],colors=[];
  function clip(poly,distance){
    const result=[];
    poly.forEach((v,i)=>{
      const next=poly[(i+1)%poly.length],a=distance(v),b=distance(next);
      if(a>=0)result.push(v);
      if((a>=0)!==(b>=0))result.push(v.clone().lerp(next,a/(a-b)));
    });
    return result;
  }
  function facet(points,tone){
    for(let j=1;j<points.length-1;j++)for(const v of [points[0],points[j],points[j+1]]){
      vertices.push(v.x,v.y+.134,v.z);
      const u=v.y/3;
      const color=new T.Color(0xad68c3).lerp(new T.Color(0xfbeaff),u*.88);
      const glow=Math.pow(Math.max(0,Math.cos(Math.atan2(v.x,v.z)*10)),2)*Math.pow(1-u,3);
      color.lerp(new T.Color(0xffccff),glow*.84).multiplyScalar(tone);
      colors.push(color.r,color.g,color.b);
    }
  }
  function notch(a,b,c,tone,depth=0){
    const sdf=v=>Math.hypot(v.x,Math.max(0,v.y-.93))-1.13;
    const ds=[sdf(a),sdf(b),sdf(c)];
    if(ds.every(d=>d<=0))return;
    if(depth<4 && Math.min(...ds)<a.distanceTo(b)*1.2){
      const ab=a.clone().lerp(b,.5),bc=b.clone().lerp(c,.5),ca=c.clone().lerp(a,.5);
      for(const tri of [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]])notch(...tri,tone,depth+1);
    }else facet(clip([a,b,c],sdf),tone);
  }
  for(let i=0;i<src.count;i+=3){
    const face=[0,1,2].map(n=>new T.Vector3().fromBufferAttribute(src,i+n));
    const poly=clip(face,v=>v.y),tone=.71+.32*random();
    if(face.every(v=>v.z>0)&&face.some(v=>Math.abs(v.x)<1.8)){
      for(let j=1;j<poly.length-1;j++)notch(poly[0],poly[j],poly[j+1],tone);
    }else facet(poly,tone);
  }
  shell.dispose();
  const skin=new T.BufferGeometry();
  skin.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  skin.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  skin.computeVertexNormals();
  add(hub,skin,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),0,0,0,1,1,1);
  // The curved reveal follows the sphere and terminates inside the pavilion.
  const curve=[],reveal=[];
  for(let i=0;i<=48;i++){
    const a=Math.PI*T.MathUtils.clamp((i-8)/32,0,1);
    const x=1.13*Math.cos(a),y=.93*Math.min(i/8,1,(48-i)/8)+1.13*Math.sin(a);
    const z=Math.sqrt(9-x*x-y*y);
    curve.push(new T.Vector3(x,y+.134,z-.021));
    reveal.push(x,y+.134,z,x,y+.134,1.58);
  }
  const returnWall=new T.BufferGeometry(), indices=[];
  for(let i=0;i<96;i+=2)indices.push(i,i+1,i+2,i+1,i+3,i+2);
  returnWall.setAttribute('position',new T.Float32BufferAttribute(reveal,3));
  returnWall.setIndex(indices);returnWall.computeVertexNormals();
  add(hub,returnWall,lit(0xffdab5,{side:T.DoubleSide,emissive:0x63382e}),0,0,0,1,1,1);
  for(const [depth,radius,material] of [[0,.085,alabaster],[.066,.021,bulb]]){
    const path=new T.CatmullRomCurve3(curve);
    add(hub,new T.TubeGeometry(path,64,radius,10,false),material,0,0,depth,1,1,1);
  }
  box(hub,rim,0,1.235,-.76,3.22,2.19,.15);
  panel(hub,raceImage?image(raceImage):sign('E-HORSE'),0,1.43,-.68,3.08,1.63);
  box(hub,walnut,0,.55,.58,1.77,.8,.46);
  box(hub,alabaster,0,.964,.58,1.82,.055,.5);
  panel(hub,sign('E-HORSE'),0,.57,.818,1.22,.261);
  for(const s of [-1,1]){
    for(let j=0;j<4;j++)box(hub,bronze,s*(1.32+j*.11),1.15,.32,.08,2.005,.12);
    lantern(hub,s*1.38,2.74);
    planter(hub,s*1.97,2.43);
    box(hub,bulb,s*1.04,.158,1.58,.033,.014,2.45);
  }
  for(let i=0;i<10;i++){
    const a=i*circle/10,x=Math.sin(a),z=Math.cos(a);
    wash(hub,i?purple:pool,3.05*x,3.05*z,3.4,3.4,.036);
  }
  box(hub,walnut,0,.072,3.12,2.33,.14,.73);
  box(hub,bronze,0,.036,3.63,2.47,.072,.32);
  box(hub,bulb,0,.093,3.485,2.27,.012,.012);
  wash(hub,pool,0,2.45,2.6,2.24,.166);
  // One shared mesh of arching palm fronds, with a silhouette of split leaflets.
  const foliage=[];
  for(let n=0;n<21;n++){
    const a=n*2.4, height=-.95+2.89*n/21, length=2.4-n*.069+random()*.35;
    const point=(u,offset)=>[Math.sin(a)*length*u+Math.cos(a)*offset,
      Math.sin(u*2.96)*(.79+.16*height)+height*u-.35*u*u-Math.abs(offset)*1.18,
      Math.cos(a)*length*u-Math.sin(a)*offset];
    for(let k=0;k<17;k++){
      const u=k/17,v=(k+1)/17;
      foliage.push(...point(u,-.024),...point(v,-.024),...point(u,.024),...point(v,-.024),...point(v,.024),...point(u,.024));
      for(const s of [-1,1]){
        const d=.27*s*Math.sin(u*Math.PI);
        foliage.push(...point(u,0),...point(v,0),...point(v+.13,d),...point(v+.13,d),...point(u+.148,d),...point(u,0));
      }
    }
  }
  const fronds=new T.BufferGeometry();
  fronds.setAttribute('position',new T.Float32BufferAttribute(foliage,3));fronds.computeVertexNormals();
  const palm=lit(0x405133,{side:T.DoubleSide});
  for(let i=1;i<25;i++){
    const a=circle*i/25+entrance,r=17.8+random()*1.7;
    if(-r*Math.cos(a)>15)continue;
    const g=group('Palm',Math.sin(a)*r,-Math.cos(a)*r,-a),h=2.9+random()*2.5;
    post(g,oak,0,h/2,0,.114,h);
    for(let j=0;j<19;j++)post(g,walnut,0,h*(j+.5)/19,0,.132,.082);
    add(g,fronds,palm,0,h,0,1,1,1).rotation.y=random()*circle;
    wash(g,uv,0,0,5,5,-.09);
    panel(g,warm,0,.79,.144,.72,2);
    for(let j=0;j<9;j++)box(g,gold,0,.26+j*.28,.134,.036,.042,.018);
  }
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
  const sky=paint(T,16,512,c=>{
    const g=c.createLinearGradient(0,0,0,512);
    for(const [p,color] of [[0,'#161020'],[.26,'#2b173e'],[.43,'#49275f'],[.49,'#b76593'],[.5,'#d79495'],[.54,'#21162c'],[1,'#161321']])g.addColorStop(p,color);
    c.fillStyle=g;c.fillRect(0,0,16,512);
  });
  const horizon=new T.Mesh(new T.SphereGeometry(100,32,32),new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false}));
  scene.add(horizon);
  // Layered distant treeline and points of light around the perimeter.
  const skyline=paint(T,2048,192,c=>{
    let seed=316;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    for(let layer=0;layer<3;layer++){
      c.fillStyle=['#553053','#342039','#221725'][layer];
      for(let x=0;x<2048;x+=3){
        const y=87-15*Math.sin(x/54+layer)-19*Math.sin(x/110+layer)-rand()*24+layer*21;
        c.fillRect(x,y,6,192-y);
        c.beginPath();c.arc(x,y,5,0,circle);c.fill();
      }
      for(let i=0;i<310;i++){
        c.fillStyle=rand()>.23?'#ffc381':'#df99fc';
        c.shadowColor=c.fillStyle;c.shadowBlur=6;
        c.fillRect(rand()*2048,109+layer*24+rand()*12,1.5+rand()*2,2);
        c.shadowBlur=0;
      }
    }
  });
  const distant=new T.Mesh(new T.CylinderGeometry(41,41,14,72,1,true),
    new T.MeshBasicMaterial({map:skyline,side:T.BackSide,alphaTest:.19,fog:false}));
  distant.position.y=5.9;scene.add(distant);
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
    sprite.position.set(x,id==='E1'?4.6:id==='C'?3.94:3.22,z);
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
    // Cut away nearby obstructions when orbiting around the back of a booth.
    const clearance=id==='C'?4.45:id[0]==='A'?2.98:2.28;
    const near=overview || !focus.equals(point) ? .1 : Math.max(.1,distance-clearance);
    if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
    horizon.position.copy(camera.position);
    distant.visible=!overview;
    scene.fog.color.setHex(overview?0x140e1a:0x552451);
    scene.fog.density=overview ? .33/distance : .024;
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
    camera.aspect=w/h;camera.fov=40;
    const span=2*Math.tan(radians(camera.fov/2))*Math.min(1- Math.min(.29,100/h),w/h*.93);
    if(overview){
      // Leave the northern entry tag clear of the toolbar on short screens.
      const inset=Math.max(0,Math.min(1,(520-h)/180));
      point.set(0,0,id==='top'?1.9-3.4*inset:3.3-2.1*inset);
      yaw=0; pitch=radians(id==='top'?89.95:47);distance=(id==='top'?39:34)/span;
    }else if(id==='C'){
      point.set(0,1.43,0); yaw=-.18; pitch=.155; distance=7.12/span;
    }else{
      const {x,z,a,size}=locationOf(id);
      point.set(x,1.28,z);yaw=-a-(size===3 ? .53 : .46);pitch=size===3 ? .04 : 0;distance=(size===3?4.84:4.02)/span;
    }
    // Widen the lens on narrow displays instead of backing into another booth.
    if(!overview){
      const limit=id==='C'?8.7:id[0]==='A'?6.45:5.65;
      if(distance>limit){
        camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(radians(20))*distance/limit));
        distance=limit;
      }
    }
    camera.updateProjectionMatrix();
    destination();
    if(!animate||matchMedia('(prefers-reduced-motion: reduce)').matches){
      focus.copy(point);camera.position.copy(end);render();return;
    }
    const from=camera.position.clone(), start=focus.clone(), now=performance.now();
    const lift=from.distanceTo(end)*.24;
    function move(time){
      const t=Math.min(1,(time-now)/740), u=t*t*(3-2*t);
      focus.lerpVectors(start,point,u);
      if(t===1)focus.copy(point);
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
    pitch=T.MathUtils.clamp(drag.pitch+dy*.006,overview ? .47 : -.045,1.56);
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
    name.textContent='قبّة السباقات';
    details.textContent='قبّة دائرية بقطر ٦ أمتار في وسط المنطقة.';
  }else{
    name.textContent='١٤ بوثًا حول القبّة';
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
