/* 단일 게임판에서 가져온 코드 */
const T=THREE,$=id=>document.getElementById(id),R=Math.random;
const scene=new T.Scene();scene.background=new T.Color(0x9fd4ff);
const cam=new T.PerspectiveCamera(75,innerWidth/innerHeight,.1,300);
const vs=new T.Scene(),vc=new T.PerspectiveCamera(60,innerWidth/innerHeight,.01,10);
const ren=new T.WebGLRenderer({antialias:true});ren.autoClear=false;ren.setSize(innerWidth,innerHeight);$('view').appendChild(ren.domElement);
for(const s of[scene,vs]){s.add(new T.HemisphereLight(0xeaf6ff,0x9a8260,.85));const d=new T.DirectionalLight(0xfff0c0,.65);d.position.set(30,30,10);s.add(d)}
const lam=c=>new T.MeshLambertMaterial({color:c});
const box=(p,w,h,d,c,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),lam(c));o.position.set(x,y,z);p.add(o);return o};
const glow=(geo,c,o=1)=>new T.Mesh(geo,new T.MeshBasicMaterial({color:c,transparent:o<1,opacity:o,side:T.DoubleSide}));


/* 장면에서 뺄 때 그래픽 메모리도 함께 비움 */
function release(o){o.traverse(m=>{if(m.geometry)m.geometry.dispose();[].concat(m.material||[]).forEach(t=>{if(t.map)t.map.dispose();t.dispose()})})}
function drop(o){scene.remove(o);release(o)}
