/* 단일 게임판에서 가져온 코드 */
/* 무대 */
const solids=[],walls=[],map=new T.Group();scene.add(map);let sites={},snow=null;
const STAGES=[
{name:'사막 유적',sub:'돌기둥 사이의 고대 신전',sky:0x8fcdf5,ground:'#d9b877',wall:'#c99a5b',top:0xf0d9a0,
 sites:{A:[-22,-17],B:[22,-17],C:[0,-7]},
 walls:[[-14,-23,-11,-6],[11,-23,14,-6],[-14,0,-11,18],[11,0,14,18],[-30,4,-20,6],[20,4,30,6],[-6,12,6,14],[-6,0,-4,2],[4,0,6,2],[-6,-15,-4,-13],[4,-15,6,-13],[-5,19,5,20]],
 cover:[[-24,-20],[-19,-13],[19,-21],[24,-13],[1,-5],[-21,10],[20,12],[-2,6]]},
{name:'설원 기지',sub:'눈 내리는 산속 연구소',sky:0xbfe0f2,ground:'#eef5fa',wall:'#7d95ab',top:0xffffff,
 sites:{A:[-23,-16],B:[21,-20],C:[0,1]},
 walls:[[-16,-23,-6,-12],[6,-13,16,-5],[-22,-5,-10,3],[10,6,22,14],[-16,11,-5,17],[-2,-19,4,-10],[-30,16,-23,18],[22,-8,30,-6],[-4,19,8,20]],
 cover:[[-25,-19],[-20,-13],[18,-23],[23,-17],[-4,2],[3,-3],[-24,9],[0,11]]},
{name:'항구 부두',sub:'컨테이너가 쌓인 부둣가',sky:0x9fd4ff,ground:'#8d9299',wall:'#c2473d',top:0x333333,
 sites:{A:[-23,-7],B:[23,-12],C:[0,-18]},
 walls:[[-16,-15,-13,-2],[-16,4,-13,16],[-8,-11,8,-8],[-8,0,-5,14],[5,-3,8,11],[13,-22,16,-7],[13,0,16,18],[-27,7,-19,10],[19,6,27,9],[-5,19,5,20]],
 cover:[[-25,-10],[-21,-4],[21,-15],[24,-9],[-3,-20],[2,-17],[-1,3],[-23,18]]}];
function tex(st,i){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),col=st===2?['#c2473d','#2f6fb0','#e0a125','#3f8f5a'][i%4]:STAGES[st].wall;
 g.fillStyle=col;g.fillRect(0,0,128,128);g.fillStyle=g.strokeStyle='#0004';g.lineWidth=3;
 if(st===0){for(let y=0;y<128;y+=32){g.fillRect(0,y,128,3);for(let x=(y/32%2)*32;x<128;x+=64)g.fillRect(x,y,3,32)}g.font='26px serif';g.fillText('𓂀 𓆣',14+i%3*20,58)}
 else if(st===1){g.strokeRect(4,4,120,120);g.fillStyle='#ffe9a0';g.fillRect(24,34,32,24);g.fillRect(72,34,32,24);g.fillStyle='#fff';g.fillRect(0,0,128,14);for(let x=0;x<128;x+=16){g.beginPath();g.arc(x+8,14,7,0,7);g.fill()}g.fillStyle='#e8702a';g.fillRect(0,88,128,12)}
 else{for(let x=6;x<128;x+=16)g.fillRect(x,0,7,128);g.fillStyle='#fff';g.font='bold 20px sans-serif';g.fillText('CARGO '+(i+1),12,70)}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t}
const mesh=(geo,c,x,y,z,p=map)=>{const m=new T.Mesh(geo,lam(c));m.position.set(x,y,z);p.add(m);return m};
const cyl=(a,b,h,c,x,y,z,n=10)=>mesh(new T.CylinderGeometry(a,b,h,n),c,x,y,z);
const cone=(r,h,c,x,y,z,n=8)=>mesh(new T.ConeGeometry(r,h,n),c,x,y,z);
const ball=(r,c,x,y,z)=>mesh(new T.SphereGeometry(r,10,8),c,x,y,z);
function solid(x1,z1,x2,z2,h,c,mat){const geo=new T.BoxGeometry(x2-x1,h,z2-z1),m=new T.Mesh(geo,mat||lam(c));m.position.set((x1+x2)/2,h/2,(z1+z2)/2);map.add(m);walls.push(m);solids.push({x1,z1,x2,z2,h,c});return m}
/* 엄폐물: 충돌은 2x2x1 상자, 보이는 것은 실제 물건 모양 */
const at=(o,x,y,z,rx=0,ry=0,rz=0)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);return o};
const lathe=(pts,c,x,y,z)=>{const m=mesh(new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),16),c,x,y,z);m.material.side=T.DoubleSide;return m};
const ring=(r,t,c,x,y,z)=>at(mesh(new T.TorusGeometry(r,t,6,20),c,0,0,0),x,y,z,Math.PI/2);
const rock=(r,c,x,y,z,sy=1)=>{const m=mesh(new T.DodecahedronGeometry(r,0),c,x,y,z);m.scale.y=sy;m.rotation.set(x%2,z%3,0);return m};
function crate(x,y,z,s,c,trim,ry=0){const g=new T.Group();map.add(g);at(g,x,y+s/2,z,0,ry);box(g,s*.92,s*.92,s*.92,c,0,0,0);const e=s*.1,h=(s-e)/2;
 for(const a of[-h,h])for(const b of[-h,h]){box(g,e,s,e,trim,a,0,b);box(g,s,e,e,trim,0,a,b);box(g,e,e,s,trim,a,b,0)}
 for(const k of[-1,1]){box(g,e*.7,s*1.2,e*.5,trim,0,0,k*s*.47).rotation.z=.78;box(g,e*.5,s*1.2,e*.7,trim,k*s*.47,0,0).rotation.x=.78}}
function barrel(x,z,c){lathe([[0,0],[.36,0],[.44,.3],[.45,.55],[.44,.8],[.36,1.1],[0,1.1]],c,x,0,z);for(const[r,y]of[[.39,.1],[.455,.36],[.455,.74],[.39,1.0]])ring(r,.022,0x33363d,x,y,z)}
const pot=(x,z,s,c)=>{lathe([[0,0],[.2,0],[.42,.3],[.46,.55],[.3,.85],[.18,.95],[.24,1.08],[.2,1.09],[.14,.96]],c,x,0,z).scale.setScalar(s);ring(.43*s,.025*s,0x5a2d16,x,.52*s,z)};
function prop(st,i,x,z){const v=i%3;
 if(st===0){if(v===0){for(let k=0;k<7;k++){const up=k>3,m=box(map,.95,.5,.95,k%2?0xd3ad72:0xbf9358,x+(up?[.6,1.4,1][k-4]:k%2+.5),up?.75:.25,z+(up?[.6,.8,1.4][k-4]:(k>1?1.5:.5)));m.rotation.y=(k%3-1)*.09}rock(.18,0xa8804c,x+1.8,.1,z+2.2)}
   else if(v===1){box(map,2,.16,2,0xbf9358,x+1,.08,z+1);pot(x+.55,z+.6,1.15,0xb4532a);pot(x+1.45,z+.7,.95,0xc87941);pot(x+.9,z+1.45,1.05,0x9c4a26);pot(x+1.6,z+1.55,.7,0xc87941)}
   else{const col=(px,pz,h)=>{cyl(.42,.46,h,0xd8b98a,px,h/2,pz,14);cyl(.55,.55,.14,0xbf9358,px,.07,pz,14);for(let k=0;k<8;k++)cyl(.04,.04,h-.2,0xc4a070,px+Math.cos(k*.785)*.42,h/2,pz+Math.sin(k*.785)*.42,5)};col(x+.6,z+.6,1.3);col(x+1.45,z+1.4,.8);at(cyl(.38,.38,1.1,0xd8b98a,0,0,0,14),x+1.45,.38,z+.5,0,0,1.57);rock(.3,0xc4a070,x+.5,.2,z+1.6)}}
 else if(st===1){if(v===0){crate(x+.55,0,z+.55,1,0x8a6a48,0x5a4028);crate(x+1.45,0,z+1.45,1,0x5d7a66,0x33483a,.12);crate(x+1.45,0,z+.5,.85,0x8a6a48,0x5a4028,-.1);crate(x+.55,0,z+1.45,.8,0x9a4a3a,0x5f2a20,.2);for(const[px,pz,y]of[[.55,.55,1],[1.45,1.45,1]]){const s=ball(.45,0xffffff,x+px,y,z+pz);s.scale.y=.22}}
   else if(v===1){rock(.85,0x7f8b96,x+.8,.45,z+.8,.9);rock(.65,0x6f7b86,x+1.5,.35,z+1.4,.9);rock(.5,0x8d99a4,x+.45,.3,z+1.55);for(const[px,pz,r,y]of[[.8,.8,.6,1.1],[1.5,1.4,.45,.82],[.45,1.55,.3,.62]]){const s=ball(r,0xffffff,x+px,y,z+pz);s.scale.y=.3}}
   else{for(let k=0;k<9;k++){const row=k>4,b=box(map,row?.48:.44,.45,.42,k%2?0xdff4ff:0xbfe6fa,x+(row?.55+(k-5)*.32:.25+k*.38),row?.68:.23,z+(row?1:.8+(k%2)*.4));b.rotation.y=(k%3-1)*.15}
    ball(.5,0xffffff,x+1,1.2,z+1.5);ball(.34,0xffffff,x+1,1.85,z+1.5);at(cone(.07,.35,0xff7a1a,0,0,0),x+1,1.88,z+1.9,1.57);for(const d of[-.12,.12])ball(.045,0x222222,x+1+d,1.96,z+1.81);cyl(.22,.22,.28,0x222222,x+1,2.26,z+1.5);cyl(.33,.33,.04,0x222222,x+1,2.12,z+1.5)}}
 else{for(const k of[.35,1,1.65])box(map,2,.05,.3,0x9a7648,x+1,.03,z+k);
   if(v===0){barrel(x+.5,z+.5,0x2f6fb0);barrel(x+1.45,z+.55,0xc2473d);barrel(x+.55,z+1.48,0xe0a125);barrel(x+1.48,z+1.46,0x3f8f5a)}
   else if(v===1){crate(x+.55,.05,z+.55,1,0xb98a50,0x7a5428);crate(x+1.48,.05,z+.62,.9,0xb98a50,0x7a5428,.15);crate(x+.7,.05,z+1.48,.95,0xa87840,0x6a4620,-.12);crate(x+1.5,.05,z+1.5,.8,0xb98a50,0x7a5428,.3);crate(x+.8,1.05,z+.7,.6,0xc99a60,0x7a5428,.4)}
   else{barrel(x+.5,z+.55,0x3f8f5a);for(let k=0;k<4;k++)ring(.5-k*.03,.085,0xc8ac6a,x+1.4,.14+k*.15,z+.65);crate(x+.8,.05,z+1.45,1,0xb98a50,0x7a5428,.08);cyl(.16,.2,.7,0x2b2e33,x+1.7,.35,z+1.6);ball(.22,0x2b2e33,x+1.7,.74,z+1.6)}}}
function tree(st,x,z){if(st===0){let px=x;for(let i=0;i<7;i++){px=x+i*i*.022;cyl(.22-i*.012,.27-i*.012,.75,i%2?0x8a5a2b:0x744a22,px,.36+i*.7,z,8).rotation.z=-i*.04}
  for(let i=0;i<8;i++){const g=new T.Group();map.add(g);at(g,px,5.05,z,0,i*.785);for(let k=0;k<5;k++){const l=box(g,.5,.05,.75-k*.12,k%2?0x2f8a3a:0x46a04a,.3+k*.46,.18-k*k*.075,0);l.rotation.z=.25-k*.22}}for(let i=0;i<3;i++)ball(.17,0x6b4a22,px+Math.cos(i*2)*.25,4.8,z+Math.sin(i*2)*.25)}
 else if(st===1){cyl(.2,.3,1.4,0x6b4a2f,x,.7,z);for(let i=0;i<5;i++){cone(1.8-i*.3,1.3,i%2?0x2f6b4f:0x275d44,x,1.7+i*.7,z,11);cone((1.8-i*.3)*.55,.5,0xf4fbff,x,2.15+i*.7,z,11)}}
 else{cyl(.2,.24,.3,0x2b2e33,x,.15,z);cyl(.08,.13,5,0x444b55,x,2.5,z);box(map,.9,.08,.08,0x444b55,x,4.9,z);for(const d of[-.45,.45]){cyl(.2,.12,.3,0x2b2e33,x+d,4.75,z);ball(.14,0xfff2a8,x+d,4.6,z)}}}
function load(st){const S=STAGES[st];release(map);map.clear();solids.length=walls.length=0;snow=null;sites=S.sites;scene.background=new T.Color(S.sky);
 const mats=[0,1,2,3].map(i=>{const t=tex(st,i);t.repeat.set(2,1);return new T.MeshLambertMaterial({map:t})});
 [[-31,-31,31,-30],[-31,30,31,31],[-31,-30,-30,30],[30,-30,31,30]].forEach(a=>{const t=tex(st,1);t.repeat.set(14,1);solid(...a,st===2?1.2:4,parseInt(S.wall.slice(1),16),new T.MeshLambertMaterial({map:t}))});
 S.walls.forEach((a,i)=>{const h=st===2?3.4:4.5;solid(...a,h,parseInt(S.wall.slice(1),16),mats[i%4]);box(map,a[2]-a[0]+.2,.2,a[3]-a[1]+.2,S.top,(a[0]+a[2])/2,h,(a[1]+a[3])/2);
  if(st===0&&a[2]-a[0]===2){cyl(.7,.9,6,0xd8b378,a[0]+1,3,a[1]+1);box(map,2.2,.5,2.2,0xf0d9a0,a[0]+1,6.2,a[1]+1)}
  if(st===2&&i%2===0)box(map,(a[2]-a[0])*.8,2.4,(a[3]-a[1])*.6,[0x2f6fb0,0xe0a125,0x3f8f5a][i%3],(a[0]+a[2])/2,4.6,(a[1]+a[3])/2)});
 S.cover.forEach(([x,z],i)=>{solid(x,z,x+2,z+2,1,[0xb98a4e,0x9fd8f0,0x9a6a3a][st]).visible=false;prop(st,i,x,z)});
 const fl=document.createElement('canvas');fl.width=fl.height=128;const g=fl.getContext('2d');g.fillStyle=S.ground;g.fillRect(0,0,128,128);for(let i=0;i<350;i++){g.fillStyle=R()<.5?'#0001':'#fff3';g.fillRect(R()*128,R()*128,3,3)}if(st===2){g.fillStyle='#0003';g.fillRect(0,0,128,2);g.fillRect(0,0,2,128)}
 const ft=new T.CanvasTexture(fl);ft.wrapS=ft.wrapT=T.RepeatWrapping;ft.repeat.set(16,16);const floor=new T.Mesh(new T.PlaneGeometry(62,62),new T.MeshLambertMaterial({map:ft}));floor.rotation.x=-Math.PI/2;map.add(floor);walls.push(floor);
 const outer=mesh(new T.PlaneGeometry(300,300),st===2?0x2a7fb8:st?0xe4eef5:0xcfa965,0,-.1,0);outer.rotation.x=-Math.PI/2;
 for(const x of[-34,34])for(let z=-28;z<=28;z+=11)tree(st,x,z);for(const x of[-18,0,18])tree(st,x,-35);
 if(st===0){for(const[x,z,r]of[[-50,-75,28],[25,-90,36],[75,-40,20]])cone(r,r,0xd9a85a,x,r/2,z,4).rotation.y=.78;ball(6,0xfff2a0,60,50,-90)}
 else if(st===1){for(let i=0;i<9;i++){const x=-100+i*25,h=28+(i%3)*10;cone(22,h,0x7891a8,x,h/2,-85);cone(8.2,h*.37,0xffffff,x,h*.82,-84.8)}
  const pt=[];for(let i=0;i<900;i++)pt.push(R()*60-30,R()*15,R()*60-30);const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(pt,3));snow=new T.Points(sg,new T.PointsMaterial({color:0xffffff,size:.09}));map.add(snow)}
 else{for(const x of[-42,42]){box(map,1.5,20,1.5,0xe8a317,x,10,-25);box(map,18,1.2,1.2,0xe8a317,x*.82,20,-25);box(map,.15,8,.15,0x222222,x*.68,16,-25)}
  {const sh=new T.Shape([[-19,5],[-16,0],[15,0],[23,5]].map(p=>new T.Vector2(p[0],p[1])));mesh(new T.ExtrudeGeometry(sh,{depth:10,bevelEnabled:false}),0x23395d,0,0,-60);box(map,37,.5,10.4,0xb8322a,1,4.8,-55);for(let i=-14;i<=14;i+=3)at(mesh(new T.CircleGeometry(.6,12),0xcdeeff,0,0,0),i,3,-49.9)}box(map,12,6,8,0xf1f1f1,8,8,-55);cyl(1.5,1.5,5,0xd33a2c,10,13.5,-55)}
 for(const n in sites){const c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d');q.strokeStyle=q.fillStyle='#d9480f';q.lineWidth=7;q.strokeRect(4,4,120,120);q.font='bold 80px sans-serif';q.textAlign='center';q.fillText(n,64,92);
  const m=new T.Mesh(new T.PlaneGeometry(10,10),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true}));m.rotation.x=-Math.PI/2;m.position.set(sites[n][0],.02,sites[n][1]);map.add(m)}}
function art(st){const c=document.createElement('canvas');c.width=400;c.height=600;const g=c.getContext('2d'),S=STAGES[st];
 const sky=g.createLinearGradient(0,0,0,400);sky.addColorStop(0,['#3f9fe0','#5b84ad','#3d8fd6'][st]);sky.addColorStop(1,['#ffe0a0','#e8f4fa','#cdeeff'][st]);g.fillStyle=sky;g.fillRect(0,0,400,600);
 const poly=(col,...a)=>{g.fillStyle=col;g.beginPath();g.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.fill()},r=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h)},dot=(col,x,y,d)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,d,0,7);g.fill()};
 if(st===0){dot('#fff3b0',300,110,48);poly('#d89c50',20,400,170,190,320,400);poly('#b97f3a',170,190,320,400,215,400);poly('#e7b56a',220,400,320,260,420,400);r('#dfb775',0,390,400,210);
  for(const x of[40,310]){r('#c99a5b',x,280,46,220);r('#f0d9a0',x-10,265,66,18);r('#f0d9a0',x-10,495,66,18)}for(let i=0;i<6;i++){g.strokeStyle='#2f7d32';g.lineWidth=10;g.beginPath();g.moveTo(125,330);g.quadraticCurveTo(125+Math.cos(i)*50,290+Math.sin(i)*30,125+Math.cos(i)*75,330+Math.sin(i)*45);g.stroke()}r('#7a4a22',120,330,11,130);dot('#b4532a',250,500,30)}
 else if(st===1){poly('#6d8aa5',-20,400,110,150,240,400);poly('#fff',75,217,110,150,148,223,110,240);poly('#8aa3bb',160,400,300,180,440,400);poly('#fff',260,243,300,180,340,243,300,262);r('#eef5fa',0,390,400,210);
  r('#7d95ab',110,330,180,110);poly('#fff',95,335,200,280,305,335);r('#ffe9a0',135,355,45,35);r('#ffe9a0',220,355,45,35);for(const x of[50,350])for(let i=0;i<3;i++)poly('#2f6b4f',x-55+i*10,470-i*50,x,380-i*50,x+55-i*10,470-i*50);
  dot('#fff',200,515,38);dot('#fff',200,462,25);poly('#ff7a1a',200,462,232,470,200,472);dot('#222',190,455,4);dot('#222',210,455,4);for(let i=0;i<80;i++)dot('#fff',R()*400,R()*600,R()*3+1)}
 else{r('#2a7fb8',0,330,400,120);r('#23395d',120,300,200,50);r('#eee',220,260,60,40);r('#d33a2c',235,230,22,30);r('#e8a317',30,90,18,320);r('#e8a317',30,90,230,14);r('#222',220,104,3,90);r('#e0a125',195,194,55,30);r('#8d9299',0,420,400,180);
  [['#c2473d',10,440],['#2f6fb0',150,440],['#3f8f5a',80,375],['#e0a125',270,470]].forEach(([col,x,y])=>{r(col,x,y,128,62);for(let i=8;i<128;i+=16)r('#0003',x+i,y,6,62)});for(const x of[120,165]){r('#2f6fb0',x,520,36,55);r('#222',x,538,36,6)}}
 return c}
