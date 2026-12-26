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
/* 옆모습 윤곽을 두께만큼 밀어내 총 부품을 만듦. f: 앞쪽 거리, y: 높이 */
function side(p,pts,w,c,f=0,y=0){const sh=new T.Shape();pts.forEach((q,i)=>sh[i?'lineTo':'moveTo'](q[0]+f,q[1]+y));
 const geo=new T.ExtrudeGeometry(sh,{depth:Math.max(.004,w-.008),bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:1});const m=new T.Mesh(geo,lam(c));m.rotation.y=Math.PI/2;m.position.x=-(w-.008)/2;p.add(m);return m}
function tube(p,r,len,c,f,y,x=0,r2=r){const m=new T.Mesh(new T.CylinderGeometry(r2,r,len,12),lam(c));m.rotation.x=-Math.PI/2;m.position.set(x,y,-(f+len/2));p.add(m);return m}
const DARK=0x17181c,STEEL=0x3d434c,SILVER=0xaab2bd,WOOD=0x8a5228,TAN=0xb59d6c,GREEN=0x4d5e3c;
function model(i,g){const mag=new T.Group();mag.position.set(0,-.11,0);g.add(mag);let tip=.3,left=[-.06,-.1,.08];
 const P=(pts,w,c)=>side(g,pts,w,c),B=(r,l,c,f,y,x,r2)=>tube(g,r,l,c,f,y,x,r2),M=(pts,w,c)=>side(mag,pts,w,c,0,.11);
 const grip=c=>P([[-.11,-.02],[-.045,-.02],[-.075,-.15],[-.14,-.14]],.042,c);
 const guard=()=>{P([[-.045,-.03],[.02,-.03],[.02,-.075],[-.055,-.075],[-.055,-.065],[.01,-.065],[.01,-.038],[-.045,-.038]],.012,DARK);P([[-.025,-.035],[-.012,-.035],[-.022,-.062]],.008,SILVER)};
 const sights=(a,b,y)=>{P([[a,y],[a+.012,y+.022],[a+.02,y]],.01,DARK);P([[b,y],[b,y+.022],[b+.022,y+.022],[b+.022,y]],.022,DARK)};
 const scope=(f,len,r,y)=>{B(r*.7,len,DARK,f,y);B(r,.05,DARK,f+len-.02,y,0,r*1.2);B(r*1.1,.04,DARK,f-.015,y,0,r*.8);B(r*.9,.004,0x5ad1ff,f+len+.03,y);P([[f+.04,y-r],[f+.06,y-r],[f+.06,y-r-.03],[f+.04,y-r-.03]],.02,STEEL);P([[f+len-.07,y-r],[f+len-.05,y-r],[f+len-.05,y-r-.03],[f+len-.07,y-r-.03]],.02,STEEL);tube(g,.012,.025,STEEL,f+len/2,y+r*.7)};
 const bipod=(f,y)=>{for(const x of[-.05,.05]){const l=box(g,.012,.16,.012,DARK,x,y-.07,-f);l.rotation.z=x>0?.45:-.45}};
 if(i<4&&i!==2){const slide=i===3?0x2b2e33:i===1?STEEL:0x555c66;P([[-.12,0],[-.115,.048],[.13,.048],[.15,.03],[.15,0]],.046,slide);for(let k=0;k<5;k++)box(g,.049,.034,.006,DARK,0,.024,.095-k*.012);
  P([[-.12,0],[.14,0],[.13,-.028],[-.11,-.03]],.04,i===0?TAN:DARK);grip(i===0?TAN:0x22252b);guard();sights(-.11,.12,.048);B(.011,.012,SILVER,.15,.025);tip=.17;
  M([[-.105,-.11],[-.072,-.11],[-.09,i===1?-.27:-.15],[-.128,i===1?-.265:-.145]],.03,STEEL);
  if(i===1){P([[.15,.002],[.15,.05],[.2,.044],[.2,.006]],.044,DARK);for(const f of[.165,.185])box(g,.048,.008,.008,SILVER,0,.042,-f);tip=.21}
  if(i===3){B(.026,.17,DARK,.155,.024);for(let k=0;k<3;k++)B(.028,.008,STEEL,.19+k*.045,.024);tip=.33}}
 else if(i===2){P([[-.1,-.02],[-.09,.05],[.07,.055],[.07,-.02]],.042,SILVER);const cyl=B(.043,.085,0x8b939e,-.035,.012);for(let k=0;k<6;k++){const a=k*1.047;B(.009,.087,DARK,-.036,.012+Math.sin(a)*.036,Math.cos(a)*.036)}
  B(.017,.23,SILVER,.07,.035);P([[.07,.015],[.29,.015],[.27,.0],[.07,-.015]],.022,SILVER);P([[.27,.05],[.285,.078],[.3,.05]],.008,DARK);P([[-.11,.045],[-.145,.075],[-.125,.035]],.014,DARK);
  P([[-.1,-.02],[-.055,-.025],[-.075,-.09],[-.105,-.165],[-.165,-.15],[-.13,-.08]],.046,WOOD);guard();tip=.31}
 else if(i===4){P([[-.14,-.03],[-.14,.05],[.2,.05],[.2,-.03]],.058,STEEL);B(.033,.14,DARK,.19,.008);for(let k=0;k<4;k++)B(.036,.007,STEEL,.21+k*.03,.008);B(.014,.07,DARK,.33,.02);B(.018,.45,DARK,-.14,.062);B(.028,.02,DARK,.31,.055);
  P([[-.14,.04],[-.33,.02],[-.34,-.09],[-.3,-.1],[-.14,-.02]],.042,DARK);grip(DARK);guard();M([[.06,-.03],[.125,-.03],[.16,-.14],[.2,-.22],[.145,-.245],[.1,-.16]],.034,DARK);sights(-.1,.3,.078);tip=.4;left=[-.03,-.05,-.25]}
 else if(i===5){P([[-.15,-.02],[-.15,.075],[.17,.075],[.19,.04],[.19,-.02]],.07,0x2e3138);box(g,.02,.022,.09,SILVER,0,.087,.02);B(.02,.06,DARK,.19,.025);B(.026,.025,STEEL,.24,.025);grip(DARK);guard();
  M([[-.12,-.1],[-.075,-.1],[-.11,-.29],[-.155,-.28]],.034,DARK);for(const y of[.06,0]){const r=box(g,.012,.012,.17,SILVER,.03,y,.23)}box(g,.07,.1,.014,SILVER,0,.03,.32);P([[.1,-.02],[.15,-.02],[.14,-.11],[.11,-.11]],.036,DARK);sights(-.13,.15,.075);tip=.27;left=[-.04,-.09,-.14]}
 else if(i===6){P([[-.14,-.035],[-.14,.042],[.19,.042],[.19,-.035]],.054,0x33363d);P([[-.13,.042],[-.1,.062],[.13,.062],[.15,.042]],.04,STEEL);P([[.19,-.035],[.19,.025],[.37,.022],[.37,-.02]],.058,WOOD);B(.016,.2,DARK,.18,.052);P([[.19,.04],[.36,.04],[.36,.065],[.21,.07]],.034,WOOD);
  B(.012,.25,DARK,.37,.012);P([[.55,.012],[.57,.085],[.59,.012]],.012,DARK);B(.02,.045,STEEL,.6,.012);P([[-.14,.035],[-.4,.005],[-.41,-.12],[-.36,-.125],[-.14,-.035]],.044,WOOD);grip(WOOD);guard();
  M([[.04,-.035],[.11,-.035],[.13,-.11],[.175,-.18],[.235,-.235],[.19,-.285],[.11,-.215],[.065,-.13]],.034,0x9a4b22);sights(-.07,.33,.062);tip=.65;left=[-.03,-.055,-.29]}
 else if(i===7){P([[-.36,-.09],[-.36,.04],[-.24,.065],[.2,.065],[.24,.03],[.24,-.03],[.05,-.04],[-.14,-.03],[-.2,-.09]],.062,0x59623f);P([[-.16,.065],[-.12,.125],[.16,.125],[.2,.065],[.17,.065],[.14,.1],[-.1,.1],[-.13,.065]],.022,DARK);
  B(.013,.17,DARK,.24,.018);B(.02,.05,STEEL,.41,.018,0,.014);grip(DARK);guard();M([[-.26,-.07],[-.19,-.07],[-.17,-.23],[-.24,-.24]],.036,DARK);box(g,.066,.012,.09,TAN,0,.02,-.12);tip=.47;left=[-.03,-.06,-.19]}
 else if(i===8){P([[-.14,-.03],[-.14,.045],[.22,.045],[.22,-.03]],.052,0x39505f);P([[.22,-.028],[.22,.03],[.4,.025],[.4,-.015]],.05,DARK);for(let k=0;k<4;k++)box(g,.054,.012,.025,STEEL,0,0,-(.25+k*.04));B(.012,.33,DARK,.4,.015);B(.02,.07,STEEL,.73,.015);
  P([[-.14,.045],[-.42,.045],[-.43,-.11],[-.36,-.11],[-.27,-.045],[-.18,-.04],[-.14,-.02],[-.19,.005],[-.34,.01],[-.34,-.01],[-.19,-.01]],.046,0x39505f);grip(DARK);guard();M([[.03,-.03],[.105,-.03],[.115,-.15],[.045,-.155]],.036,DARK);scope(-.1,.25,.03,.11);tip=.81;left=[-.03,-.055,-.3]}
 else if(i===9){P([[-.14,-.04],[-.14,.04],[.14,.04],[.14,-.04]],.058,STEEL);B(.019,.46,DARK,.14,.022);B(.017,.38,STEEL,.14,-.022);B(.03,.15,WOOD,.25,-.022);for(let k=0;k<5;k++)B(.032,.008,0x5a3318,.265+k*.028,-.022);B(.008,.012,0xffd23f,.59,.048);
  P([[-.14,.03],[-.19,.005],[-.42,-.02],[-.43,-.14],[-.37,-.14],[-.2,-.07],[-.14,-.04]],.048,WOOD);P([[-.14,-.035],[-.08,-.035],[-.12,-.13],[-.18,-.12]],.042,WOOD);guard();tip=.61;left=[-.03,-.06,-.32]}
 else if(i===10){P([[-.14,-.045],[-.14,.05],[.2,.05],[.2,-.045]],.07,0x4a4d55);P([[.2,-.035],[.2,.045],[.38,.045],[.38,-.035]],.062,DARK);for(let k=0;k<5;k++)box(g,.066,.02,.014,SILVER,0,.012,-(.23+k*.033));B(.024,.13,STEEL,.38,.01);B(.031,.03,DARK,.5,.01);
  P([[-.14,.045],[-.37,.035],[-.38,-.11],[-.31,-.11],[-.14,-.04]],.055,DARK);grip(DARK);guard();M([[.02,-.045],[.14,-.045],[.155,-.2],[.035,-.21]],.06,0x8a6a2a);P([[-.08,.05],[-.07,.09],[.12,.09],[.13,.05],[.11,.05],[.1,.075],[-.055,.075],[-.06,.05]],.018,DARK);tip=.53;left=[-.03,-.06,-.28]}
 else if(i===11||i===12){const big=i===12,c=big?0x263d30:GREEN;P([[-.14,-.035],[-.14,.035],[.18,.035],[.34,.01],[.34,-.02],[.16,-.045]],big?.068:.052,c);P([[-.14,.035],[-.3,.045],[-.45,.03],[-.46,-.13],[-.38,-.13],[-.25,-.06],[-.14,-.035]],big?.058:.046,c);
  B(big?.022:.013,big?.55:.48,DARK,.2,.02,0,big?.017:.01);if(big){for(const f of[.75,.81])box(g,.085,.045,.035,STEEL,0,.02,-(f));bipod(.36,-.02);box(g,.072,.055,.02,DARK,0,-.05,.45)}else B(.019,.11,STEEL,.66,.02);
  B(.018,.11,SILVER,-.12,.042);const bolt=box(g,.07,.012,.012,SILVER,.055,.025,.03);box(g,.026,.026,.026,DARK,.095,.02,.03);grip(c);guard();M([[.02,-.04],[.1,-.04],[.105,big?-.15:-.1],[.025,big?-.155:-.105]],.04,DARK);scope(-.12,big?.34:.27,big?.043:.033,big?.125:.11);tip=big?.84:.79;left=[-.03,-.055,-.27]}
 else if(i===13){P([[-.14,-.045],[-.14,.055],[.24,.055],[.24,-.045]],.066,0x545a3c);P([[-.12,.055],[-.1,.08],[.16,.08],[.18,.055]],.05,DARK);B(.02,.36,DARK,.24,.015);for(let k=0;k<6;k++)B(.028,.012,STEEL,.26+k*.035,.015);B(.026,.05,DARK,.6,.015,0,.018);
  P([[-.14,.045],[-.38,.035],[-.39,-.11],[-.33,-.12],[-.14,-.03]],.05,DARK);grip(DARK);guard();M([[-.005,-.06],[.15,-.06],[.15,-.21],[-.005,-.21]],.11,0x45502f);box(mag,.118,.016,.12,0xc9a227,0,-.01,-.07);for(let k=0;k<5;k++)B(.008,.04,0xd4a017,.02+k*.022,-.05,.05);
  P([[0,.08],[.02,.14],[.1,.14],[.12,.08],[.1,.08],[.085,.12],[.035,.12],[.02,.08]],.016,DARK);bipod(.48,-.02);tip=.66;left=[-.04,-.07,-.24]}
 else{P([[-.17,-.09],[-.17,.08],[.12,.08],[.14,.04],[.14,-.07],[.05,-.09]],.11,0x3a3f46);for(let k=0;k<6;k++){const a=k*1.047;B(.014,.46,STEEL,.14,-.005+Math.sin(a)*.038,Math.cos(a)*.038)}B(.012,.42,DARK,.14,-.005);for(const f of[.2,.4,.57])B(.058,.022,DARK,f,-.005);
  P([[-.1,.08],[-.08,.14],[.08,.14],[.1,.08],[.075,.08],[.065,.12],[-.065,.12],[-.075,.08]],.024,DARK);grip(DARK);M([[-.04,-.09],[.12,-.09],[.12,-.24],[-.04,-.24]],.13,0x6b3a2a);box(mag,.138,.02,.15,0xc9a227,0,-.03,-.04);tip=.62;left=[-.09,-.02,-.12]}
 return{mag,tip,left}}
const weapons=G.map((a,i)=>{const[name,max,rate,rt,dmg,n,spread,auto,zoom,len]=a,g=new T.Group(),{mag,tip,left}=model(i,g);
 arm(g,.01,-.09,.09).name='arm';const L=arm(g,...left);L.name='arm';
 const flash=glow(new T.OctahedronGeometry(.08),0xffc531);flash.position.set(0,.015,-tip-.04);flash.name='arm';g.add(flash);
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
let knifeType='발리송';
const hand=new T.Group();arm(hand,.001,0,0);const orb=glow(new T.SphereGeometry(.05),0x38b6ff,.9);orb.position.set(0,.1,-.05);hand.add(orb);vs.add(hand);
const bombHands=new T.Group();box(bombHands,.2,.09,.14,0x394048,0,0,0);box(bombHands,.07,.02,.05,0xff3030,0,.055,0);arm(bombHands,.13,-.02,.02);arm(bombHands,-.13,-.02,.02);vs.add(bombHands);

/* 소리 */
let ac;function snd(f,d,v=.1,type='square'){try{ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f/4+20,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(ac.destination);o.start();o.stop(t+d)}catch(_){}}

/* 선택 화면 그림: 실제 3D 총을 옆에서 찍음 */
let picR;const pics={};
function pic(i){const c=document.createElement('canvas');c.className='pic';c.width=220;c.height=92;
 try{if(!pics[i]){picR=picR||new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});picR.setSize(220,92,false);
   const sc=new T.Scene(),m=weapons[i].g.clone();m.children.filter(o=>o.name==='arm').forEach(o=>m.remove(o));m.position.set(0,0,0);m.rotation.set(0,0,0);m.visible=true;sc.add(m,new T.HemisphereLight(0xffffff,0x667788,1.2));
   const b=new T.Box3().setFromObject(m),mid=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3()),w=Math.max(size.z*1.08,size.y*2.5,.45),o=new T.OrthographicCamera(-w/2,w/2,w*92/440,-w*92/440,.1,10);o.position.set(2,mid.y,mid.z);o.lookAt(mid);picR.render(sc,o);pics[i]=picR.domElement.toDataURL()}
  const im=new Image();im.onload=()=>c.getContext('2d').drawImage(im,0,0);im.src=pics[i]}catch(_){}
 return c}
function viewmodel(){const w=cur(),moving=(keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD)&&grounded,amp=moving?(crouch>.5?.007:.018):.003;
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

