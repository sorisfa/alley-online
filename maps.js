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
function tree(st,x,z){if(st===0){cyl(.2,.35,5,0x8a5a2b,x,2.5,z);for(let i=0;i<6;i++){const l=box(map,2.6,.08,.6,0x3f8f3a,x+Math.cos(i)*1.1,4.8,z+Math.sin(i)*1.1);l.rotation.set(0,-i,-.35)}}
 else if(st===1){cyl(.2,.3,1.4,0x6b4a2f,x,.7,z);for(let i=0;i<3;i++){cone(1.8-i*.4,1.8,0x2f6b4f,x,2+i*1.1,z);cone(.8-i*.15,.6,0xffffff,x,2.7+i*1.1,z)}}
 else{cyl(.12,.16,5,0x444b55,x,2.5,z);ball(.4,0xfff2a8,x,5.2,z)}}
function load(st){const S=STAGES[st];map.clear();solids.length=walls.length=0;snow=null;sites=S.sites;scene.background=new T.Color(S.sky);
 const mats=[0,1,2,3].map(i=>{const t=tex(st,i);t.repeat.set(2,1);return new T.MeshLambertMaterial({map:t})});
 [[-31,-31,31,-30],[-31,30,31,31],[-31,-30,-30,30],[30,-30,31,30]].forEach(a=>{const t=tex(st,1);t.repeat.set(14,1);solid(...a,st===2?1.2:4,parseInt(S.wall.slice(1),16),new T.MeshLambertMaterial({map:t}))});
 S.walls.forEach((a,i)=>{const h=st===2?3.4:4.5;solid(...a,h,parseInt(S.wall.slice(1),16),mats[i%4]);box(map,a[2]-a[0]+.2,.2,a[3]-a[1]+.2,S.top,(a[0]+a[2])/2,h,(a[1]+a[3])/2);
  if(st===0&&a[2]-a[0]===2){cyl(.7,.9,6,0xd8b378,a[0]+1,3,a[1]+1);box(map,2.2,.5,2.2,0xf0d9a0,a[0]+1,6.2,a[1]+1)}
  if(st===2&&i%2===0)box(map,(a[2]-a[0])*.8,2.4,(a[3]-a[1])*.6,[0x2f6fb0,0xe0a125,0x3f8f5a][i%3],(a[0]+a[2])/2,4.6,(a[1]+a[3])/2)});
 S.cover.forEach(([x,z],i)=>{const m=solid(x,z,x+2,z+2,1,[0xb98a4e,0x9fd8f0,0x9a6a3a][st]);
  if(i%2){m.visible=true;if(st===0){ball(.55,0xb4532a,x+.6,1.5,z+.7);cyl(.2,.3,.4,0xb4532a,x+.6,2.1,z+.7)}
   else if(st===1){ball(.5,0xffffff,x+1,1.45,z+1);ball(.32,0xffffff,x+1,2.15,z+1);cone(.07,.35,0xff7a1a,x+1,2.15,z+1.4).rotation.x=1.57}
   else for(const d of[.55,1.45]){cyl(.42,.42,1,0x2f6fb0,x+d,1.5,z+1);cyl(.45,.45,.08,0x222222,x+d,1.75,z+1)}}});
 const fl=document.createElement('canvas');fl.width=fl.height=128;const g=fl.getContext('2d');g.fillStyle=S.ground;g.fillRect(0,0,128,128);for(let i=0;i<350;i++){g.fillStyle=R()<.5?'#0001':'#fff3';g.fillRect(R()*128,R()*128,3,3)}if(st===2){g.fillStyle='#0003';g.fillRect(0,0,128,2);g.fillRect(0,0,2,128)}
 const ft=new T.CanvasTexture(fl);ft.wrapS=ft.wrapT=T.RepeatWrapping;ft.repeat.set(16,16);const floor=new T.Mesh(new T.PlaneGeometry(62,62),new T.MeshLambertMaterial({map:ft}));floor.rotation.x=-Math.PI/2;map.add(floor);walls.push(floor);
 const outer=mesh(new T.PlaneGeometry(300,300),st===2?0x2a7fb8:st?0xe4eef5:0xcfa965,0,-.1,0);outer.rotation.x=-Math.PI/2;
 for(const x of[-34,34])for(let z=-28;z<=28;z+=11)tree(st,x,z);for(const x of[-18,0,18])tree(st,x,-35);
 if(st===0){for(const[x,z,r]of[[-50,-75,28],[25,-90,36],[75,-40,20]])cone(r,r,0xd9a85a,x,r/2,z,4).rotation.y=.78;ball(6,0xfff2a0,60,50,-90)}
 else if(st===1){for(let i=0;i<9;i++){const x=-100+i*25,h=28+(i%3)*10;cone(22,h,0x7891a8,x,h/2,-85);cone(8.2,h*.37,0xffffff,x,h*.82,-84.8)}
  const pt=[];for(let i=0;i<900;i++)pt.push(R()*60-30,R()*15,R()*60-30);const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(pt,3));snow=new T.Points(sg,new T.PointsMaterial({color:0xffffff,size:.09}));map.add(snow)}
 else{for(const x of[-42,42]){box(map,1.5,20,1.5,0xe8a317,x,10,-25);box(map,18,1.2,1.2,0xe8a317,x*.82,20,-25);box(map,.15,8,.15,0x222222,x*.68,16,-25)}
  box(map,38,5,10,0x23395d,0,2.5,-55);box(map,12,6,8,0xf1f1f1,8,8,-55);cyl(1.5,1.5,5,0xd33a2c,10,13.5,-55)}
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
