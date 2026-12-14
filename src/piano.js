const white=[0,2,4,5,7,9,11],black=n=>!white.includes(n%12)
function keyX(n){return Math.floor((n-60)/12)*7+[0,.5,1,1.5,2,3,3.5,4,4.5,5,5.5,6][n%12]}
// Key groups are built from actual attacks. Keep held notes across attack groups.
const attacks=[],chordList=[],plans=[]
for(const e of piano.part){
 if(!attacks.length||e.t-attacks.at(-1)>.063){
  attacks.push(e.t)
  chordList.push((chordList.at(-1)||[]).filter(x=>x.t+x.d>e.t+.06))
 }
 chordList.at(-1).push(e)
}
function plan(i,left){
 const slot=2*i+Number(left)
 if(plans[slot])return plans[slot]
 const notes=chordList[i].filter(e=>left?e.pitch<55:e.pitch>=55).sort((a,b)=>a.pitch-b.pitch).slice(0,5)
 const targets=Array(5).fill(null)
 let x=left?-8:4
 if(notes.length){
  const lo=keyX(notes[0].pitch),hi=keyX(notes.at(-1).pitch)
  x=(lo+hi)*.5
  notes.forEach((ev,q)=>{
   const j=notes.length===1?2:Math.round(q*4/(notes.length-1))
   targets[left?4-j:j]=ev
  })
 }else if(i>0)x=plan(i-1,left).x
 return plans[slot]={x,targets}
}
function pose(i,left,j){
 const hand=plan(i,left),ev=hand.targets[j],side=left?-1:1
 let x=hand.x+side*[-1.55,-.68,0,.73,1.46][j]
 if(ev)x=keyX(ev.pitch)
 else if(hand.targets[4])x=hand.x+side*(j-2)*.98
 const dark=ev&&black(ev.pitch)
 return [x,ev?(dark?.56:.06):1.1,dark?.05:[2.2,1.25,1,1.15,1.6][j]]
}
function rig(){
 const T=THREE,V=T.Vector3,el=$('three')
 const renderer=new T.WebGLRenderer({canvas:el,antialias:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,160)
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 scene.background=new T.Color(0x100f12);scene.fog=new T.FogExp2(0x0c0b0e,.013)
 const material=(c,r=.5,m=.2)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m})
 const brass=material(0xd79951,.31,.48),iron=material(0x27262c,.32,.5),graphite=material(0x363940,.39,.5),red=material(0x94222b),onyx=material(0x111014,.24),pearl=material(0xe4c796,.42,.24)
 const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,16,12),cy=new T.CylinderGeometry(1,1,1,12)
 function mesh(geo,mat,x,y,z,sx,sy,sz,cast=false){
  const a=new T.Mesh(geo,mat);a.position.set(x,y,z);a.scale.set(sx,sy,sz);scene.add(a);a.receiveShadow=true;a.castShadow=cast;return a
 }
 function box(mat,...a){return mesh(cube,mat,...a)}
 const light=new T.DirectionalLight(0xffebd4,2.4);light.position.set(-7,20,-7);scene.add(light);light.castShadow=true
 Object.assign(light.shadow.camera,{left:-19,right:19,top:15,bottom:-15,near:1,far:55});light.shadow.mapSize.set(1536,1536);light.shadow.normalBias=.025
 const edge=new T.DirectionalLight(0xffc486,1.4);edge.position.set(6,4,-12);scene.add(edge,new T.HemisphereLight(0xfffaff,0x6c5b63,1.45))
 box(onyx,0,-1.24,0,60,1,10);box(iron,0,-.94,3.65,60,.48,.75)
 box(brass,0,-.76,3.98,60,.052,.06);box(red,0,.08,-3.15,60,.23,.21)
 box(onyx,0,.55,-4.25,60,1.7,1.92);box(brass,0,1.41,-3.52,60,.05,.07)
 box(iron,0,.1,-12,60,1,14)
 for(let i=-6;i<=6;i++)box(brass,i*5,.72,-12,.34,.28,13)
 box(graphite,0,1.24,-4.5,60,.31,.62)
 box(brass,0,2.3,-5,60,.24,.24)
 box(brass,0,2.3,-13,60,.25,.4)
 const levers=new Map()
 for(let n=21;n<=108;n++){
  const x=(n-60)*7/12,mechanism=new T.Group()
  mechanism.position.set(x,1.18,-4.5);scene.add(mechanism)
  function part(mat,z,w,h,d,y=0){
   const obj=box(mat,0,y,z,w,h,d,true)
   mechanism.add(obj)
  }
  part(pearl,-1.57,.131,.12,3.23)
  part(brass,-3.09,.29,.48,.38,.08)
  part(red,-3.12,.345,.22,.43,.35)
  part(pearl,-3.12,.35,.14,.42,.49)
  const stringMat=material(n<55?0xdba26a:0xd1c8af,.27,.65)
  const line=box(stringMat,x,2.45,-9,.041,.039,8)
  levers.set(n,[mechanism,line])
 }
 const keyMap=new Map()
 for(let n=21;n<=108;n++){
  const x=keyX(n),dark=black(n)
  const mat=material(dark?0x17171b:0xe9e4d6,dark?.29:.38,.08)
  const key=box(mat,x,dark?.231:-.394,dark?-1.05:0,dark?.578:.958,dark?.55:.765,dark?4.02:6.3,dark)
  keyMap.set(n,key)
 }
 const joints=[]
 function bar(mat){const b=mesh(cy,mat,0,0,0,1,1,1,true);return (p,q,r)=>{
  b.position.copy(p).lerp(q,.5);b.scale.set(r,p.distanceTo(q),r);b.quaternion.setFromUnitVectors(new V(0,1,0),q.clone().sub(p).normalize())
 }}
 function joint(mat,r){
  const o=mesh(sphere,mat,0,0,0,r,r,r,true)
  return p=>o.position.copy(p)
 }
 function hand(left){
  const metal=left?material(0x7896a7,.3,.45):pearl
  const palm=mesh(sphere,graphite,0,0,0,1.7,.54,1.43,true)
  const cuff=bar(brass),wrist=bar(iron),cap=mesh(sphere,metal,0,0,0,1.43,.35,1.22,true)
  const fingers=Array.from({length:5},(_,j)=>{
   const links=[bar(metal),bar(metal),bar(metal)],balls=[joint(brass,.29),joint(iron,.254),joint(iron,.22),joint(onyx,.19)]
   return (p,q)=>{
    const dir=q.clone().sub(p),dist=dir.length()
    const normal=new V(0,1,0).addScaledVector(dir,-dir.y/dist**2).normalize()
    const lift=Math.sqrt(Math.max(.08,(j===0?3.35:4.05)**2-dist**2))*.33
    const v=[p,p.clone().lerp(q,.45).addScaledVector(normal,lift),p.clone().lerp(q,.78).addScaledVector(normal,lift*.61),q]
    balls.forEach((fn,k)=>fn(v[k]));links.forEach((fn,k)=>fn(v[k],v[k+1],.228-k*.026))
   }
  })
  return (t,i,next,a,down)=>{
   const h=plan(i,left),h2=plan(next,left),x=h.x+(h2.x-h.x)*a
   const y=2.18-.31*down+.29*Math.sin(a*Math.PI),side=left?-1:1
   palm.position.set(x,y,4.9);cap.position.set(x,y+.32,4.95)
   const base=new V(x,y,5.5),end=new V(x+side*1.35,y+.32,11)
   wrist(base,end,.72);cuff(base,base.clone().lerp(end,.2),.83)
   fingers.forEach((f,j)=>{
    const p=new V(x+side*[-1.1,-.72,0,.7,1.29][j],y,j===0?4.97:4.04+Math.abs(2-j)*.17)
    const q=new V(...pose(i,left,j)).lerp(new V(...pose(next,left,j)),a)
    const ev=h.targets[j],reach=ev?keyDrop(ev,t):0
    q.y+=.18+(ev?.7*(1-reach):0)+Math.sin(a*Math.PI)*.67-reach*(ev&&black(ev.pitch)?.19:.33)
    f(p,q)
   })
  }
 }
 const hands=[hand(true),hand(false)],renderOther=ateliers(renderer,el)
 let az=0,elv=0,zoom=1,old,wire=false,preset=0
 $('home').onclick=()=>{az=player===piano?-.12:0;elv=player===piano?.92:0;zoom=1;preset=0;$('angle').textContent=player===piano?'Pianista':'Geral';dirty=true}
 $('angle').onclick=()=>{if(player!==piano){preset=(preset+1)%4;az=elv=0;zoom=1;dirty=true;return}preset=(preset+1)%5;[az,elv,zoom,$('angle').textContent]=[[-.12,.92,1,'Pianista'],[0,1.53,1,'Superior'],[.45,.62,1.65,'Direita'],[-.37,.65,1.65,'Esquerda'],[.23,.47,2.08,'Mecanismo']][preset];dirty=true}
 $('frameView').onclick=()=>{wire=!wire;scene.traverse(o=>{if(o.material)o.material.wireframe=wire});$('frameView').classList.toggle('on',wire);dirty=true}
 $('zoomIn').onclick=()=>{zoom=Math.min(3,zoom*1.23);dirty=true}
 $('zoomOut').onclick=()=>{zoom=Math.max(.52,zoom/1.23);dirty=true}
 el.onpointerdown=e=>{old=e;el.setPointerCapture(e.pointerId)}
 el.onpointermove=e=>{if(!el.hasPointerCapture(e.pointerId))return;az+=(e.clientX-old.clientX)*.008;elv=Math.min(1.55,Math.max(player===piano?.15:-1.51,elv+(e.clientY-old.clientY)*.006));old=e;dirty=true}
 el.onwheel=e=>{e.preventDefault();zoom=Math.min(3,Math.max(.52,zoom*Math.exp(-e.deltaY*.001)));dirty=true}
 function keyDrop(e,t){return smooth((t-e.t+.063)/.063)*smooth((e.t+Math.min(2.96,e.d)*(.52+.0096*piano.touch)-t)/.2)}
 return (t,i)=>{
  const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return
  if(el.width!==Math.floor(w*renderer.getPixelRatio())||el.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false)
  if(player!==piano)return renderOther(t,player,activePart(player,t),w,h,az,elv,zoom,preset,wire)
  i=Math.max(0,upper(attacks,t)-1)
  const next=Math.min(attacks.length-1,i+1),a=next===i?0:smooth((t-attacks[next]+.092)/.092)
  const down=keyDrop(chordList[i][0],t)
  for(const [n,key] of keyMap){
   const ev=chordList[i].findLast(e=>e.pitch===n&&e.t+e.d>t),k=ev?keyDrop(ev,t):0
   const [mechanism,string]=levers.get(n),age=ev?t-ev.t:-1
   const strike=smooth((age+.061)/.061)*(1-.55*smooth(age/.09))
   mechanism.rotation.x=strike*.232
   const energy=age>=0&&ev?Math.exp(-age*.98)*ev.v/74:0
   string.position.x=(n-60)*7/12+.086*energy*Math.sin(2*Math.PI*7*age)
   string.material.emissive.setHex(0xff910b);string.material.emissiveIntensity=energy*2
   string.scale.x=.041+energy*.09
   key.rotation.x=k*(black(n)?.065:.072);key.position.y=(black(n)?.231:-.394)-(black(n)?.13:.215)*k
   key.material.emissive.setHex(n<55?0x2699bf:0xe07b14);key.material.emissiveIntensity=k*.63
  }
  hands.forEach(fn=>fn(t,i,next,a,down))
  const x=preset===4?2:preset>1?plan(i,preset===3).x*(1-a)+plan(next,preset===3).x*a:-1.8
  const dist=Math.max(22,45*h/w)/zoom
  const target=preset===4?-7:1.05;camera.aspect=w/h;camera.position.set(x+Math.sin(az)*Math.cos(elv)*dist,Math.sin(elv)*dist+(preset===4?2:1),Math.cos(az)*Math.cos(elv)*dist+target)
  camera.lookAt(x,preset===4?1.8:.68,target);camera.updateProjectionMatrix();renderer.render(scene,camera)
 }
}
