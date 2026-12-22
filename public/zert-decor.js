function zertDecor(world,solids){
const S=17,CX=790,CY=1360;
const P=s=>s.split(' ').map(p=>p.split(',').map(Number));
const floor=P('290,1015 580,825 583,765 870,748 873,803 1155,797 1270,885 1290,1280 1312,1560 1132,1572 1150,1805 902,1822 897,1925 555,1962 550,1810 262,1830 275,1300');
// большие блоки (высота 4 м)
const blocks=[
 '290,1015 580,825 530,850 538,1005',
 '603,893 872,893 877,1055 603,1050',
 '927,801 1155,797 1085,855 928,862',
 '1130,810 1155,797 1270,885 1277,1045 1210,1045 1210,975 1225,940 1215,890 1170,845 1090,850',
 '928,908 1060,912 1110,962 1172,965 1180,1058 1082,1055 1070,970 928,968',
 '872,1040 1012,1042 1010,1075 872,1078',
 '793,1050 878,1050 878,1205 797,1205',
 '625,1105 740,1100 735,1515 630,1520',
 '462,1118 634,1115 632,1188 462,1182',
 '280,1200 352,1200 325,1532 265,1532',
 '422,1445 636,1425 636,1515 425,1530',
 '815,1262 895,1270 893,1364 820,1364',
 '820,1358 1048,1362 1052,1465 815,1455',
 '995,1456 1062,1456 1065,1700 1002,1700',
 '818,1500 942,1502 945,1735 602,1745 605,1612 815,1615'];
// стены (3 м): x1,y1,x2,y2
const walls=P('955,1125,1118,1158 1090,1428,1230,1458 312,1642,552,1688');
// ящики (1,4 м)
const boxes=P('1116,1287,1152,1323 1066,1492,1094,1520 328,1450,372,1498 505,1008,537,1045 340,1062,375,1100 370,1103,410,1135 355,1188,412,1218 425,1307,462,1345 463,1327,500,1365 1018,1100,1060,1125 1072,1155,1112,1192 1158,1180,1205,1228 1240,1248,1285,1308 958,1265,995,1307 736,1372,772,1410 1135,1458,1175,1500 420,1527,460,1582 690,1578,722,1612 412,1688,460,1738 270,1735,343,1822 1230,1508,1290,1565 1100,1762,1140,1808');

const add=o=>{world.add(o);if(o.isMesh&&/Box|Extrude/.test(o.geometry.type))solids.push(o)};
const mat=c=>new THREE.MeshLambertMaterial({color:new THREE.Color(c).convertSRGBToLinear()});
// бетон: серый с крапинками, пятнами и швами опалубки
const CONCRETE=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#8f8d88';g.fillRect(0,0,256,256);
for(let i=0;i<40;i++){g.fillStyle=Math.random()<.5?'rgba(60,58,54,.07)':'rgba(205,203,196,.07)';g.beginPath();g.arc(Math.random()*256,Math.random()*256,8+Math.random()*26,0,7);g.fill()}
for(let i=0;i<5000;i++){g.fillStyle=['#7d7b76','#9c9a94','#86847f','#a8a59e'][Math.random()*4|0];g.fillRect(Math.random()*256,Math.random()*256,1+Math.random(),1+Math.random())}
g.fillStyle='rgba(50,48,45,.35)';g.fillRect(0,0,256,2);g.fillRect(0,0,2,256);
const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(.5,.5);t.anisotropy=4;t.encoding=THREE.sRGBEncoding;return t})();
const X=x=>(x-CX)/S, Z=y=>(y-CY)/S;
function prism(pts,h,c,y=0){
 const sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(X(p[0]),-Z(p[1]))));
 const g=new THREE.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false}); g.rotateX(-Math.PI/2);
 const m=new THREE.Mesh(g,c===null?new THREE.MeshLambertMaterial({map:CONCRETE}):mat(c)); m.position.y=y; m.castShadow=m.receiveShadow=true; add(m);
}
const rect=([a,b,c,d])=>[[a,b],[c,b],[c,d],[a,d]];
prism(floor,1,0x7e858c,-1);
// асфальт: тёмно-серый с крошкой
{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#3b3d40';g.fillRect(0,0,256,256);
for(let i=0;i<9000;i++){g.fillStyle=['#2c2e30','#484a4e','#55575a','#333538'][Math.random()*4|0];g.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*2,1+Math.random()*2)}
const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(.25,.25);t.anisotropy=4;t.encoding=THREE.sRGBEncoding;
world.children.find(o=>o.isMesh).material=new THREE.MeshLambertMaterial({map:t})}
const HC=[0x7fa37a,0xb5523b,0xd9a441,0x4f8f9a,0xe3cfa0,0xd9a441,0x8a7fb0,0x6f8fb5,0xc8794a,0x7fa37a,0xc8794a,0x4f8f9a,0xe3cfa0,0xb5523b,0x6f8fb5];
blocks.forEach((b,i)=>prism(P(b),4,HC[i%HC.length]));
walls.forEach(w=>prism(rect(w),3,null));
boxes.forEach(b=>prism(rect(b),2,0xd4a05a));
// крыша из досок со щелями
P('630,1055,793,1108 738,1108,815,1455 815,1205,880,1262 738,1455,818,1520 818,1462,995,1500 625,1520,818,1610 945,1500,995,1720').forEach(([a,b,c,d],n)=>{
 const wide=c-a>d-b, len=(wide?c-a:d-b)/S, span=(wide?d-b:c-a)/S;
 let t=0, i=n*17;
 const rnd=()=>{const v=Math.sin(++i*12.9898)*43758.5453;return v-Math.floor(v)};
 const tones=[0x5c3a1e,0x8b5a2b,0xb07a3f,0xc99a5b,0x74604a,0x9a4f2c];
 while(t<len-.2){
  const w=Math.min(.35+rnd()*.75,len-t), l=span+.3+rnd()*1.3, th=.1+rnd()*.14;
  const m=new THREE.Mesh(new THREE.BoxGeometry(wide?w:l,th,wide?l:w),mat(tones[Math.floor(rnd()*tones.length)]));
  const shift=(rnd()-.5)*.7, pos=t+w/2;
  m.position.set(wide?X(a)+pos:X((a+c)/2)+shift, 4.02+th/2+n*.004, wide?Z((b+d)/2)+shift:Z(b)+pos);
  m.rotation.y=(rnd()-.5)*.12;
  m.castShadow=m.receiveShadow=true; add(m);
  t+=w+.08+rnd()*.3;
 }
});
// 2 этаж: низкие стенки (1,1 м), ящики и лестница
['620,942,705,954','775,1000,860,1012','640,1320,708,1332','905,1372,917,1448','620,1708,720,1720','800,1650,812,1725'].forEach(w=>prism(rect(w.split(',').map(Number)),3,null,4));
[[728,905,758,935,1.2],[642,1175,672,1205,1.2],[642,1205,672,1235,.7],[700,1440,730,1470,1.8],[1000,1400,1030,1430,1.2],[880,1520,912,1552,1.8],[848,1520,880,1552,.9],[655,1625,690,1660,1.2]].forEach(([a,b,c,d,h])=>prism(rect([a,b,c,d]),h,0xd4a05a,4));
for(let i=0;i<16;i++){prism(rect([890-i*10,1734,900-i*10,1773]),(i+1)*.25,0x9c7248);prism(rect([890-i*10,1770,900-i*10,1773]),1.1,null,(i+1)*.25);}
for(let i=0;i<16;i++){prism(rect([855-i*10,864,865-i*10,894]),(i+1)*.25,0x9c7248);prism(rect([855-i*10,864,865-i*10,867]),1.1,null,(i+1)*.25);}
prism(rect([685,1734,740,1773]),4,0x6f8fb5);
prism(rect([655,864,705,894]),4,0xb5523b);
[[685,1770,740,1773],[685,1743,688,1773],[655,864,705,867],[655,864,658,894]].forEach(r=>prism(rect(r),1.1,null,4));
floor.forEach((a,i)=>{                  // внешний забор
 const b=floor[(i+1)%floor.length], dx=(b[0]-a[0])/S, dz=(b[1]-a[1])/S;
 const m=new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(dx,dz)+.5,4.5,.5),mat(0xa67c55));
 m.position.set((X(a[0])+X(b[0]))/2,2.25,(Z(a[1])+Z(b[1]))/2); m.rotation.y=-Math.atan2(dz,dx);
 m.castShadow=m.receiveShadow=true; add(m);
});
function label(text,x,y,color,h){return;
 const c=document.createElement('canvas'); c.width=512; c.height=128;
 const g=c.getContext('2d'); g.font='bold 80px sans-serif'; g.textAlign='center'; g.textBaseline='middle';
 g.lineWidth=12; g.strokeStyle='#fff'; g.strokeText(text,256,64); g.fillStyle=color; g.fillText(text,256,64);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));
 s.scale.set(14.5,3.6,1); s.position.set(X(x),h,Z(y)); add(s);
}
function zone(x,y,r,c){
 const m=new THREE.Mesh(new THREE.RingGeometry(r/S-.25,r/S,64),new THREE.MeshBasicMaterial({color:0xff0000,fog:false}));
 m.rotation.x=-Math.PI/2; m.position.set(X(x),.003,Z(y)); m.renderOrder=-1; m.material.depthWrite=false; m.material.polygonOffset=true; m.material.polygonOffsetUnits=-2; add(m);
}
zone(468,1342,80,0xff4a3a); label('A',468,1342,'#c0261b',5);
zone(1097,1342,73,0xff4a3a); label('B',1097,1342,'#c0261b',5);
label('Террор',725,825,'#a33',4);
// стрелки на полу к зонам
function arrow(x,y,tx,ty,L){
 const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');
 g.beginPath();g.moveTo(8,30);g.lineTo(150,30);g.lineTo(150,8);g.lineTo(248,64);g.lineTo(150,120);g.lineTo(150,98);g.lineTo(8,98);g.closePath();
 g.fillStyle='#fff';g.fill();g.lineWidth=7;g.strokeStyle='#222';g.stroke();
 g.font='bold 78px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#c0261b';g.fillText(L,80,66);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(5.5,2.75),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));
 m.rotation.set(-Math.PI/2,-Math.atan2(Z(ty)-Z(y),X(tx)-X(x)),0,'YXZ');
 m.position.set(X(x),.06,Z(y)); add(m);
}
// указатели на стенах: красная стрелка и буква
const DIR={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]};
function sign(wx,wy,n,d,L,wd=4.2,h=2.3){
 const nx=n[0],nz=n[1],D=DIR[d],left=(D[0]*nz-D[1]*nx)<0;
 const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');
 const f=x=>left?256-x:x;
 g.beginPath();[[70,50],[170,50],[170,22],[248,64],[170,106],[170,78],[70,78]].forEach((p,i)=>i?g.lineTo(f(p[0]),p[1]):g.moveTo(f(p[0]),p[1]));g.closePath();
 g.lineJoin='round';g.lineWidth=8;g.strokeStyle='#fff';g.stroke();g.fillStyle='#d11f14';g.fill();
 g.font='bold 84px sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=10;g.strokeStyle='#fff';g.strokeText(L,f(34),68);g.fillStyle='#d11f14';g.fillText(L,f(34),68);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(wd,wd/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));
 m.rotation.y=Math.atan2(nx,nz); m.position.set(X(wx)+nx*.07,h,Z(wy)+nz*.07); add(m);
}
sign(739,1170,[1,0],'N','A'); sign(736,1400,[1,0],'S','A');
sign(796,1130,[-1,0],'S','B'); sign(818,1315,[-1,0],'N','B'); sign(818,1415,[-1,0],'S','B');
sign(630,893,[0,-1],'W','A',3.2,2.2); sign(548,1116,[0,-1],'W','A',3.2,2.2);
sign(850,893,[0,-1],'E','B',2.4,2.2); sign(643,1745,[0,1],'W','A',3.2,2.2);
sign(1033,1700,[0,1],'E','B',3.2,2.2); sign(424,1488,[-1,0],'N','A',3.2,2.2); label('Спецназ',725,1880,'#1c4f9c',4);

// совпадающие грани соседних блоков: каждому задеваемому соседу свой слой глубины
world.updateMatrixWorld(true);
const done=[];for(const m of world.children){if(!/Box|Extrude/.test(m.geometry.type))continue;
 const b=new THREE.Box3().setFromObject(m).expandByScalar(.02),used=new Set(done.filter(d=>d.b.intersectsBox(b)).map(d=>d.k));let k=0;while(used.has(k))k++;done.push({b,k});
 if(k){m.material.polygonOffset=true;m.material.polygonOffsetUnits=k*4}}
world.userData.layers=Math.max(...done.map(d=>d.k));
}
