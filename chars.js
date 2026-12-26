/* 단일 게임판에서 가져온 코드 */
function makeChar(n,shirt,sleeveC){const g=new T.Group(),rig=new T.Group(),hips=new T.Group(),torso=new T.Group(),head=new T.Group(),parts=[];g.add(rig);rig.add(hips);hips.add(torso);hips.position.y=.9;
 const pants=[0x33384a,0x4a4233,0x2f3b2f][n%3],face=[0xe0ac7e,0xc68642,0xf1c7a0][n%3];
 const part=(p,w,h,d,c,x,y,z,type)=>{const m=box(p,w,h,d,c,x,y,z);m.userData={part:type,bot:g};parts.push(m);return m};
 const joint=(p,x,y)=>{const j=new T.Group();j.position.set(x,y,0);p.add(j);return j};
 const legs=[-.14,.14].map(x=>{const h=joint(hips,x,0);part(h,.19,.46,.22,pants,0,-.22,0,'leg');const k=joint(h,0,-.45);part(k,.16,.42,.18,pants,0,-.2,0,'leg');part(k,.18,.1,.3,0x1d1d22,0,-.41,.05,'leg');return{h,k}});
 part(hips,.42,.14,.26,0x222630,0,.04,0,'body');const body=part(torso,.5,.55,.28,shirt,0,.4,0,'body');part(torso,.42,.3,.33,0x3b4048,0,.42,0,'body');
 head.position.y=.72;torso.add(head);part(head,.12,.1,.12,face,0,0,0,'head');part(head,.27,.29,.27,face,0,.17,0,'head');part(head,.32,.13,.32,0x3d4a35,0,.33,0,'head');
 for(const x of[-.065,.065])part(head,.045,.035,.01,0x111111,x,.19,.14,'head');
 const arms=[-.33,.33].map(x=>{const a=joint(torso,x,.6);part(a,.13,.32,.16,sleeveC,0,-.14,0,'arm');const e=joint(a,0,-.3);part(e,.11,.28,.13,sleeveC,0,-.12,0,'arm');part(e,.1,.1,.12,face,0,-.3,0,'arm');return{a,e}});
 const gun=new T.Group();torso.add(gun);box(gun,.09,.11,.55,0x15171c,0,0,0);box(gun,.06,.2,.09,0x6b4a2a,0,-.13,.04);box(gun,.04,.04,.25,0x222222,0,.02,.38);
 const bar=glow(new T.PlaneGeometry(.7,.09),0x33ff55);bar.position.y=2.3;g.add(bar);
 scene.add(g);g.userData={rig,hips,torso,head,legs,arms,gun,parts,body,bar};return g}
const ease=(o,k,v,dt)=>o[k]+=(v-o[k])*Math.min(1,dt*10);
function pose(u,dt,move,aim,sp,low,t){
 u.ph+=move?dt*sp*2.6:0;u.kick=Math.max(0,u.kick-dt*6);u.hurt=Math.max(0,u.hurt-dt*4);
 const sw=move?Math.sin(u.ph):0,amp=sp>3?.95:.55,br=Math.sin(t*2+u.seed)*.02;
 ease(u.hips.position,'y',(low?.62:.9)+(move?Math.abs(Math.cos(u.ph))*.06:br*.5),dt);
 u.legs.forEach((l,i)=>{const s=i?-sw:sw;ease(l.h.rotation,'x',low?(i?-1.3:-.2):-s*amp,dt);ease(l.k.rotation,'x',low?(i?1.4:1.5):move?Math.max(0,s)*1.3+.1:.05,dt)});
 ease(u.torso.rotation,'x',(aim?.08:move&&sp>3?.32:.03)-u.hurt*.45+br,dt);ease(u.torso.rotation,'y',move&&!aim?sw*.18:0,dt);
 ease(u.head.rotation,'y',aim||move?0:Math.sin(t*.9+u.seed)*1.1,dt);
 u.arms.forEach((a,i)=>{const s=i?sw:-sw;ease(a.a.rotation,'x',aim?-1.25-u.kick*.25:-.5+s*(sp>3?.7:.35),dt);ease(a.a.rotation,'z',i?-.3:.45,dt);ease(a.e.rotation,'x',aim?-.35-(i?.3:0):-1,dt)});
 ease(u.gun.position,'x',.08,dt);ease(u.gun.position,'y',aim?.5:.24+(move?Math.abs(sw)*.04:br),dt);ease(u.gun.position,'z',.4-u.kick*.08,dt);ease(u.gun.rotation,'x',aim?0:.45,dt);ease(u.gun.rotation,'y',aim?0:-.5,dt)}
