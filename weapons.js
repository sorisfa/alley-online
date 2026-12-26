/* 단일 게임판에서 가져온 코드 */
/* 무기: 이름,탄창,연사간격,장전,피해,탄수,퍼짐,자동,줌시야,길이,색 */
const G=[['기본 권총',12,.25,1.2,28,1,.008,0,55,.22,0x333844],['기관 권총',18,.08,1.4,17,1,.035,1,60,.24,0x556070],['리볼버',6,.55,2,70,1,.006,0,50,.3,0x8a8f99],['소음 권총',15,.2,1.3,30,1,.006,0,52,.3,0x22252b],
['기관단총',30,.075,1.7,22,1,.03,1,55,.36,0x3d4a3d],['소형 기관단총',25,.055,1.5,18,1,.045,1,60,.3,0x4a3d4a],['돌격소총',25,.11,2,36,1,.012,1,45,.52,0x2b2e35],['점사 소총',30,.42,1.9,31,1,.012,0,45,.46,0x6b5a3a],['정밀 소총',12,.3,2,55,1,.002,0,30,.6,0x3a5060],
['산탄총',6,.8,2.5,17,8,.07,0,55,.5,0x6a3f28],['자동 산탄총',8,.35,2.6,12,8,.09,1,55,.46,0x444444],['경저격총',5,.9,2.3,85,1,0,0,22,.66,0x4d6b4d],['대구경 저격총',5,1.4,3,160,1,0,0,14,.75,0x1f3d2f],['경기관총',60,.085,3.5,27,1,.03,1,50,.58,0x555a3a],['중기관총',100,.07,4.5,30,1,.04,1,50,.66,0x30343a]];
const skin=0xe0ac7e;
const FX=[[.018,.004,.02,0xff8a00,1,240],[.012,.012,.015,0xffd000,.8,330],[.07,.01,.09,0xff3b00,1.9,130],[.012,.003,.01,0x9ad8ff,.35,480],
[.01,.009,.016,0xffe600,.9,300],[.007,.016,.012,0x6dff6d,.7,380],[.022,.008,.03,0xff6a00,1.3,200],[.016,.005,.025,0x00e5ff,1,260],[.04,.004,.05,0xff2bd6,1.1,170],
[.085,.012,.11,0xffa500,2.4,100],[.045,.018,.06,0xff5500,1.9,120],[.07,.005,.09,0x3df0ff,1.6,150],[.14,.008,.18,0xb44dff,2.6,75],[.013,.02,.028,0xaaff00,1.4,180],[.02,.024,.045,0xff1f1f,1.7,140]];
function arm(p,x,y,z){const g=new T.Group();g.position.set(x,y,z);box(g,.07,.07,.11,skin,0,0,0);for(let i=0;i<3;i++)box(g,.02,.055,.04,skin,-.023+i*.023,.02,-.065);
 box(g,.09,.09,.34,0x2f4a6d,x<0?-.04:.04,-.06,.2).rotation.set(.3,x<0?-.22:.22,0);p.add(g);return g}
const weapons=G.map((a,i)=>{const[name,max,rate,rt,dmg,n,spread,auto,zoom,len,col]=a,g=new T.Group(),long=i>3;
 box(g,.075,.095,len,col,0,0,-len/2+.12);box(g,.032,.032,len*.55,0x15171c,0,.015,-len-.02);
 const mag=box(g,.05,long?.16:.1,.07,0x8a6238,0,-.11,long?-.1:.05);
 if(long)box(g,.07,.09,.15,col,0,-.02,.2);if(zoom<31)box(g,.05,.05,.2,0x111111,0,.085,-.12);
 arm(g,.01,-.09,.09);const L=arm(g,long?-.04:-.07,long?-.07:-.11,long?-len*.55:.09);
 const flash=glow(new T.OctahedronGeometry(.08),0xffc531);flash.position.set(0,.015,-len*1.3+.06);g.add(flash);
 vs.add(g);return{g,mag,L,flash,ly:L.position.y,name,max,ammo:max,rate,rt,dmg,n,spread,auto,zoom,len}});
const knife={g:new T.Group(),name:'칼',rate:.55};
const curved=new T.Group(),bali=new T.Group(),h2=new T.Group();knife.g.add(curved,bali);
{const g=curved,blade=(pts,d,c,glowing)=>{const sh=new T.Shape();pts.forEach((q,i)=>sh[i?'lineTo':'moveTo'](q[0],q[1]));
 const geo=new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false});const m=glowing?glow(geo,c):new T.Mesh(geo,lam(c));m.rotation.y=Math.PI/2;m.position.x=-d/2;g.add(m)};
 blade([[.06,-.025],[.2,-.045],[.32,-.02],[.42,.07],[.3,.04],[.24,.055],[.22,.03],[.18,.055],[.06,.035]],.012,0xdfe8f2);
 blade([[.06,-.033],[.2,-.053],[.32,-.028],[.42,.07],[.31,-.012],[.2,-.037],[.06,-.019]],.016,0x22d3ff,true);
 box(g,.05,.11,.025,0xd4a017,0,0,-.055);box(g,.035,.045,.13,0x1b1d24,0,0,.02);
 for(let i=0;i<3;i++)box(g,.04,.05,.012,0x8b1e2d,0,0,-.02+i*.04);box(g,.045,.06,.025,0xd4a017,0,0,.095);
 arm(knife.g,0,-.02,.03);vs.add(knife.g);
 bali.position.z=-.06;box(bali,.012,.05,.24,0xcfe0f5,0,0,-.12);box(bali,.016,.012,.22,0xb44dff,0,-.02,-.11);box(bali,.02,.02,.02,0xffd23f,0,0,0);
 for(const [p,y] of[[bali,-.024],[h2,.024]]){box(p,.024,.022,.19,0x3a3f4b,0,y,.095);for(let i=0;i<4;i++)box(p,.028,.012,.016,0xb44dff,0,y,.035+i*.042)}
 bali.add(h2)}
let knifeType='발리송',trick=0;
const hand=new T.Group();arm(hand,.001,0,0);const orb=glow(new T.SphereGeometry(.05),0x38b6ff,.9);orb.position.set(0,.1,-.05);hand.add(orb);vs.add(hand);
const bombHands=new T.Group();box(bombHands,.2,.09,.14,0x394048,0,0,0);box(bombHands,.07,.02,.05,0xff3030,0,.055,0);arm(bombHands,.13,-.02,.02);arm(bombHands,-.13,-.02,.02);vs.add(bombHands);

/* 소리 */
let ac;function snd(f,d,v=.1,type='square'){try{ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f/4+20,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(ac.destination);o.start();o.stop(t+d)}catch(_){}}

function pic(i){const c=document.createElement('canvas');c.className='pic';c.width=220;c.height=92;const g=c.getContext('2d'),a=G[i],long=i>3,L=a[9]*230+30,x=(220-L)/2;
 const r=(X,Y,w,h,col)=>{g.fillStyle=col||'#'+a[10].toString(16).padStart(6,'0');g.fillRect(X,Y,w,h)};
 r(x+L*.2,32,L*.5,18);r(x+L*.7,35,L*.3,8,'#111');r(x+L*.28,48,13,24,'#222');
 if(long){r(x,34,L*.22,13);r(x,45,13,13)}else r(x+L*.2,44,15,26);
 if(i===2){g.fillStyle='#777';g.beginPath();g.arc(x+L*.48,45,12,0,7);g.fill()}
 else if(i===13||i===14){g.fillStyle='#4a4a2a';g.beginPath();g.arc(x+L*.5,62,i===14?19:15,0,7);g.fill()}
 else if(i!==9)r(x+L*.45,48,12,long?(i===4||i===5?36:28):14,'#8a6238');
 if(i===9||i===10)r(x+L*.6,45,L*.25,9,'#6a3f28');if(a[8]<31){r(x+L*.3,18,L*.34,11,'#111');r(x+L*.4,28,8,5,'#111')}
 if(i===3)r(x+L*.88,32,L*.2,14,'#222');return c}
const eye=new T.Raycaster();
function sees(a,b){const d=b.clone().sub(a),l=d.length();eye.set(a,d.normalize());eye.far=l;return l<40&&!eye.intersectObjects(walls).length}

const keys={},pos=new T.Vector3(),tmp=new T.Vector3(),ray=new T.Raycaster();
let state='menu',prim=6,side=0,slot=0,yaw,pitch,vy,grounded,hp,cd,draw,reloading,kick,swing,stab,combo,casting,castQ,gauge,boost,qcd,slowT,blindT,hurtT,plant,bomb,clock,timer,bob,crouch,zoom,msgT,beep;
const fx=[],discs=[];
function viewmodel(){const w=cur(),moving=(keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD)&&grounded,amp=moving&&boost&&crouch<.5?.05:.002;
 weapons.forEach(x=>x.g.visible=false);knife.g.visible=false;
 const cp=casting?Math.sin(Math.PI*Math.min(1,(1-casting/(castQ?.7:.6)))):0,rp=reloading>0?Math.sin(Math.PI*(1-reloading/w.rt)):0;
 bombHands.visible=plant>0;bombHands.position.set(0,-.14-Math.min(1,plant)*.08+Math.sin(plant*14)*.012,-.45);bombHands.rotation.x=.4;
 hand.visible=casting>0;hand.position.set(.22-cp*.12,-.4+cp*.3,-.42-(castQ?Math.max(0,.4-casting)*.7:0));hand.rotation.set(castQ?.9-(1-casting/.7)*1.8:cp*.4,0,castQ?0:-cp*.5);orb.material.color.set(castQ?0x9b5cff:0x38b6ff);orb.scale.setScalar(.4+cp*1.3);
 if(plant||casting||(zoom&&w.zoom<31))return;
 const g=w.g;g.visible=true;
 let x=zoom&&w.max?0:.16,y=(zoom&&w.max?-.11:-.16)+Math.sin(bob)*amp-draw-rp*.08,z=-.38+kick*(.03+(w.max?FX[weapons.indexOf(w)][2]:0)),rx=kick*(.05+(w.max?FX[weapons.indexOf(w)][0]*4:0))-draw*1.5-rp*.4,ry=0,rz=rp*.7;
 x+=Math.cos(bob/2)*amp;if(slide){rz+=.5;y-=.04}
 if(!w.max){x=.18;z=-.4;rx=.25;ry=.25;const isB=knifeType==='발리송';curved.visible=!isB;bali.visible=isB;h2.rotation.x=0;bali.rotation.set(0,0,0);
  const t=trick?1-trick/1.2:0;
  if(trick&&!swing){const e=Math.sin(Math.PI*t);y+=e*.05;x-=e*.06;
   if(isB){h2.rotation.x=Math.sin(t*Math.PI*3)*Math.PI;bali.rotation.x=-Math.PI*4*t*t*(3-2*t);bali.rotation.z=Math.sin(t*Math.PI*2)*.7}else rz=Math.PI*2*t}
  if(swing){const q=1-swing/.45,sn=Math.sin(Math.PI*q),d=combo?1:-1;
   if(stab){z+=q<.4?q*.45:-sn*.45;x-=sn*.16;rx=q<.4?.6:0;ry=0;rz=-1.5*sn}
   else if(d>0){x+=.18-q*.55;y+=.16-q*.3;rz=1.5-q*2;ry=-.8+q*2;z-=sn*.2}
   else{x+=-.25+q*.4;y+=-.14+q*.3;rz=-1.8+q*1.5;ry=1-q*1.6;rx=-q*.8;z-=sn*.2}}}
 else{w.mag.position.y=-.11-Math.max(0,rp-.3)*.4;w.L.position.y=w.ly-rp*.14;w.flash.visible=kick>.5;w.flash.rotation.z=R()*3}
 g.position.set(x,y,z);g.rotation.set(rx,ry,rz)}

