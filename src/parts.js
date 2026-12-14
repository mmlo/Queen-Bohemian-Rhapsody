function ateliers(renderer,canvas){
 const T=THREE,V=T.Vector3,scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.04,160)
 const tau=2*Math.PI,pt=(...p)=>new V(...p),mat=(c,r=.31,m=.18)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,side:T.DoubleSide})
 const gold=mat(0xeab05d,.24,.8),lightGold=mat(0xffd288,.28,.73),silver=mat(0xc8d4df,.19,.87),iron=mat(0x38333a,.33,.64),black=mat(0x16141a,.38,.22),coal=mat(0x08070a,.7,0),ivory=mat(0xf7e1bb,.44,.15),mahogany=mat(0x63250e,.32,.2),warm=mat(0xcb6a27,.3,.26),red=mat(0x892122),blue=mat(0x7595a4,.34,.56)
 const glow=()=>{const a=mat(0xffab4b,.22,.34);a.emissive.setHex(0xff7a18);return a}
 const env=document.createElement('canvas');env.width=512;env.height=256
 const ctx=env.getContext('2d')
 const gradient=ctx.createLinearGradient(0,0,0,256)
 ;['#d8d5d3','#4b3e38','#151018','#8b8178','#251711'].forEach((c,i)=>gradient.addColorStop(i/4,c))
 ctx.fillStyle=gradient;ctx.fillRect(0,0,512,256)
 for(const [x,y,w,h,c] of [[22,45,87,101,'white'],[148,75,17,140,'#ffdba9'],[310,20,67,107,'#ffffef'],[420,82,12,70,'#cde9ff'],[468,120,30,63,'white'],[10,160,236,8,'#eee1be']]){
  ctx.fillStyle=c;ctx.fillRect(x,y,w,h)
 }
 scene.environment=new T.CanvasTexture(env);scene.environment.mapping=T.EquirectangularReflectionMapping;scene.environment.colorSpace=T.SRGBColorSpace
 const back=document.createElement('canvas');back.width=back.height=512
 const bg=back.getContext('2d'),rad=bg.createRadialGradient(252,266,0,252,266,320)
 rad.addColorStop(0,'#393357');rad.addColorStop(.6,'#19172e');rad.addColorStop(1,'#080913');bg.fillStyle=rad;bg.fillRect(0,0,512,512)
 scene.background=new T.CanvasTexture(back);scene.background.colorSpace=T.SRGBColorSpace
 function sun(c,p,power){const s=new T.DirectionalLight(c,power);s.position.set(...p);scene.add(s);return s}
 const key=sun(0xffedcf,[-6,8,9],2.05)
 key.castShadow=true;Object.assign(key.shadow.camera,{left:-11,right:11,top:10,bottom:-10,near:.2,far:40});key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.018
 sun(0xd4aaff,[8,4,-4],2.15);sun(0x88c5ff,[1,-5,6],.64)
 scene.add(new T.HemisphereLight(0xffeddc,0x806651,.5))
 const unit=new T.SphereGeometry(1,24,14),boxGeo=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,16)
 let root
 function group(parent=root){const a=new T.Group();parent.add(a);return a}
 function mesh(geo,m,pos=[0,0,0],parent=root){
  const o=new T.Mesh(geo,m);o.position.set(...pos);o.castShadow=o.receiveShadow=true;parent.add(o);return o
 }
 function ball(m,p,x,y=x,z=x,parent=root){const a=mesh(unit,m,p,parent);a.scale.set(x,y,z);return a}
 function box(m,p,x,y,z,parent=root){const a=mesh(boxGeo,m,p,parent);a.scale.set(x,y,z);return a}
 function cyl(m,p,r,l,axis='z',parent=root,rTop=r){
  const a=mesh(new T.CylinderGeometry(rTop,r,l,48),m,p,parent)
  if(axis==='x')a.rotation.z=-Math.PI/2;if(axis==='z')a.rotation.x=Math.PI/2;return a
 }
 function ring(m,p,r,w,axis='z',parent=root){
  const a=mesh(new T.TorusGeometry(r,w,9,64),m,p,parent)
  if(axis==='x')a.rotation.y=Math.PI/2;if(axis==='y')a.rotation.x=Math.PI/2;return a
 }
 function tube(m,points,r,parent=root){
  const curve=new T.CatmullRomCurve3(points.map(q=>pt(...q)))
  return mesh(new T.TubeGeometry(curve,Math.max(20,points.length*5),r,10,false),m,[0,0,0],parent)
 }
 function stick(m,start,end,r,parent=root){
  const a=mesh(rod,m,[0,0,0],parent)
  function set(s,e){
   const u=pt(...s),v=pt(...e);a.position.copy(u).lerp(v,.5)
   a.scale.set(r,u.distanceTo(v),r);a.quaternion.setFromUnitVectors(pt(0,1,0),v.sub(u).normalize())
  }
  set(start,end);return set
 }
 function finger(parent,material,size=1){
  const joint=[0,1,2,3].map(i=>ball(i===3?black:iron,[0,0,0],size*(i===3?.11:.14),undefined,undefined,parent))
  const links=[0,1,2].map(()=>stick(material,[0,0,0],[1,1,1],size*.118,parent))
  return (a,b,h)=>{
   const p=pt(...a),q=pt(...b),vec=pt(0,0,h)
   const points=[p,p.clone().lerp(q,.41).add(vec),p.clone().lerp(q,.79).addScaledVector(vec,.65),q]
   joint.forEach((o,i)=>o.position.copy(points[i]));links.forEach((fn,i)=>fn(points[i].toArray(),points[i+1].toArray()))
  }
 }
 function grip(parent,x,y,z){
  ball(iron,[x,y,z],.69,.65,.41,parent)
  cyl(gold,[x,y-.59,z],.42,.15,'y',parent)
  cyl(black,[x,y-1.45,z-.15],.39,1.66,'y',parent,.34).rotation.x=.18
  for(let i=0;i<4;i++){
   const f=finger(parent,ivory,.97),d=(i-1.5)*.285
   f([x-.31,y+d,z+.09],[x+.52,y+d,z-.11],.48)
  }
  finger(parent,ivory,1.14)([x-.4,y-.34,z-.1],[x+.03,y+.4,z-.17],-.23)
 }
 function plank(material,shape,depth,z,bevel=.04,parent=root){
  return mesh(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:20}),material,[0,0,z],parent)
 }
 function guitar(kind){
 const bass=kind==='ebass',lead=kind==='lead',count=bass?4:6
 const finish=mat(0xffffff,.225,.22),coat=mat(lead?0x53090d:bass?0x221924:0x143234,.23,.31)
 const tex=document.createElement('canvas');tex.width=1024;tex.height=840
 const c=tex.getContext('2d'),g=c.createRadialGradient(525,425,65,510,429,497)
 const colors=lead?['#ff463e','#dc1c24','#a80a16','#780714','#3a0a15']:bass?['#883926','#652d20','#401619','#28141a','#140f18']:['#4ab9b6','#2c958f','#176972','#123539','#111823']
 colors.forEach((col,i)=>g.addColorStop(i*.25,col))
 c.fillStyle=g;c.fillRect(0,0,1024,840)
 for(let j=0;j<140;j++){
  c.beginPath();c.moveTo(j*7.9,0);c.bezierCurveTo(j*7.9+15,207,j*7.9-18,350,j*7.9,420);c.bezierCurveTo(j*7.9-18,490,j*7.9+15,635,j*7.9,840)
  c.lineWidth=3+1.3*Math.sin(j*4);c.strokeStyle=j%2?'#ffefb319':'#49170a0e';c.stroke()
 }
 for(let j=0;j<840;j++){c.fillStyle=j%2?'#1708050a':'#ffffff0a';c.fillRect(0,j,1024,1)}
 finish.map=new T.CanvasTexture(tex);finish.map.colorSpace=T.SRGBColorSpace;finish.map.repeat.set(1/7,1/5.55);finish.map.offset.set(-.135,.5)
 const shape=new T.Shape()
 shape.moveTo(1.65,.12)
 if(lead){
  shape.bezierCurveTo(2.95,.65,2.45,1.57,1.04,1.49)
  shape.bezierCurveTo(.38,1.51,1.42,2.54,3.06,1.95)
  shape.bezierCurveTo(4.17,1.49,4.41,2.66,5.9,2.57)
  shape.bezierCurveTo(8.65,2.42,8.65,-2.42,5.9,-2.57)
  shape.bezierCurveTo(4.41,-2.66,4.17,-1.49,3.06,-1.95)
  shape.bezierCurveTo(1.42,-2.54,.38,-1.51,1.04,-1.49)
  shape.bezierCurveTo(2.45,-1.57,2.95,-.65,1.65,-.12)
 }else{
  shape.bezierCurveTo(2.45,1.82,.04,1.19,.34,1.84)
  shape.bezierCurveTo(.56,2.51,2.34,2.04,3.23,1.81)
  shape.bezierCurveTo(4.2,1.56,4.42,2.32,6.23,2.24)
  shape.bezierCurveTo(8.7,2.07,8.89,-2.52,5.62,-2.42)
  shape.bezierCurveTo(4.43,-2.5,4.05,-1.51,3.32,-1.86)
  shape.bezierCurveTo(1.08,-2.97,1.28,-1.35,1.8,-1.56)
  shape.bezierCurveTo(2.95,-1.62,3.12,-.53,1.65,-.28)
 }
 shape.closePath()
 plank(coat,shape,.63,-.56,.107)
 plank(ivory,shape,.062,.144,.074);plank(finish,shape,.071,.247,.034)
 const nut=-6.17,bridge=5.18,fret=i=>nut+(bridge-nut)*(1-2**(-i/12))
 const fretboard=mat(lead?0x151219:0x181319,.43,.08)
 const neck=new T.Shape();neck.moveTo(nut,-.434);neck.lineTo(fret(bass?22:24),-.59);neck.lineTo(fret(bass?22:24),.59);neck.lineTo(nut,.434);neck.closePath()
 plank(mahogany,neck,.35,-.14,.094);plank(lead?ivory:warm,neck,.073,.268,.032);plank(fretboard,neck,.065,.355,.018)
 box(ivory,[nut,0,.458],.074,.885,.136)
 for(let j=1;j<=(bass?22:24);j++){
  const a=fret(j),b=fret(j-1),x=(a+b)*.5,width=.87+(a-nut)*.037
  cyl(silver,[a,0,.449],.021,width,'y')
  if([3,5,7,9,12,15,17,19,21,24].includes(j)){
   if(lead){
    for(const y of j%12===0?[-.29,0,.29]:j===7||j===19?[-.168,.168]:[0])cyl(ivory,[x,y,.44],.058,.012)
   }else for(let y of j===12?[-.195,.195]:[0])cyl(ivory,[x,y,.44],.067,.012)
  }
 }
 const head=new T.Shape()
 head.moveTo(-6.19,.434);head.lineTo(-6.61,.705);head.lineTo(-8.5,.603);head.quadraticCurveTo(-8.19,0,-8.5,-.603);head.lineTo(-6.61,-.705);head.lineTo(-6.19,-.434);head.closePath()
 plank(coat,head,.3,-.08,.061);plank(black,head,.023,.28,.032)
 for(let side of [-1,1])for(let j=0;j<count/2;j++){
  const x=-6.76-j*(bass?.97:.64)
  cyl(silver,[x,.443*side,.38],.111,.194)
  ring(gold,[x,.443*side,.45],.125,.014)
  cyl(silver,[x,.752*side,.081],.048,.355,'y')
  ball(lead?ivory:silver,[x,.975*side,.079],.187,.123,.126)
 }
 for(let s of [1,-1])stick(lightGold,[-7.98,0,.322],[-7.44,s*.157,.322],.026)
 if(lead){
  const plate=new T.Shape()
  plate.moveTo(2.35,.62);plate.bezierCurveTo(4.42,1.33,5.5,.92,6.11,.41)
  plate.bezierCurveTo(7.41,-.85,6.33,-2.49,5.15,-1.95)
  plate.bezierCurveTo(3.54,-1.17,3.39,-1.86,1.68,-1.73)
  plate.quadraticCurveTo(2.82,-1.38,2.35,-.62);plate.closePath()
  plank(black,plate,.043,.354,.014)
  for(const x of [2.78,3.63,4.47]){
   box(silver,[x,0,.433],.419,1.43,.068)
   box(coal,[x,0,.486],.344,1.35,.085)
   for(let j=0;j<6;j++)cyl(silver,[x,(j-2.5)*.206,.531],.047,.036)
   for(let j of [-1,1])cyl(silver,[x,j*.748,.42],.039,.044)
  }
  for(let x of [3.25,3.65,4.05])for(let y of [-1,-1.38]){
   box(silver,[x,y,.416],.19,.32,.017)
   box(iron,[x,y,.434],.15,.29,.031)
   box(red,[x,y+.05,.488],.119,.157,.11)
  }
  tube(silver,[[5.81,-.53,.62],[5.57,-.856,.94],[4.82,-1.3,1.01],[4.04,-1.71,1.1]],.041)
  stick(black,[4.46,-1.49,1.052],[3.86,-1.81,1.135],.094)
 }else for(const x of [2.68,4.56]){
  box(lead?ivory:black,[x,0,.396],.804,1.654,.094)
  box(black,[x,0,.455],.636,1.442,.071)
  for(const d of [1,-1]){
   box(d===1||!lead?black:ivory,[x+.145*d,0,.505],.28,1.355,.054)
   for(let i=0;i<count;i++)cyl(silver,[x+.145*d,(i-(count-1)*.5)*(bass?.296:.208),.541],.048,.033)
   for(let side of [1,-1])cyl(silver,[x+.297*d,side*.762,.449],.028,.017)
  }
 }
 box(silver,[bridge,0,.459],.23,1.49,.213)
 box(silver,[5.838,0,.46],.26,1.58,.217)
 for(const d of [-1,1])for(const x of [bridge,5.838])cyl(silver,[x,d*.731,.576],.092,.049)
 if(!lead){const toggle=lead?[2.91,1.325]:[4.28,-1.48]
 cyl(ivory,[...toggle,.359],.231,.05);cyl(gold,[...toggle,.41],.124,.104)
 stick(silver,[...toggle,.435],[toggle[0]-.11,toggle[1],.704],.038);ball(ivory,[toggle[0]-.11,toggle[1],.718],.071)
 }
 for(const [x,y] of (lead?[[5.23,-1.606],[6.13,-1.09]]:[[5.5,-1.17],[6.31,-1.05],[6.89,-.8]])){
  cyl(black,[x,y,.401],.24,.096);cyl(silver,[x,y,.514],.215,.187,'z',root,.17);ring(lightGold,[x,y,.612],.156,.018)
  box(ivory,[x,y+.08,.62],.024,.128,.019)
 }
 const spread=x=>(bass?.216:.137)+.081*(x-nut)/(bridge-nut),lineY=(j,x)=>((count-1)/2-j)*spread(x)
 const strings=[]
 for(let j=0;j<count;j++){
  const side=j<count/2?1:-1,peg=-6.76-(Math.min(j,count-1-j))*(bass?.97:.64),y=lineY(j,bridge)
  const m=mat(0xe1d7c8,.19,.67),radius=(bass?.026:.015)-j*.00147
  const set=stick(m,[nut,lineY(j,nut),.526],[bridge,y,.647],radius)
  const left=stick(m,[nut,lineY(j,nut),.526],[nut+.01,lineY(j,nut),.526],radius)
  stick(m,[peg,side*.443,.481],[nut,lineY(j,nut),.526],radius)
  stick(m,[bridge,y,.647],[5.84,y,.566],radius)
  box(silver,[bridge,y,.604],.156,.149,.094)
  strings.push({set,left,m})
 }
 const palm=group()
 ball(iron,[0,-1.234,-.162],.996,.576,.401,palm)
 ball(blue,[0,-1.284,.079],.909,.528,.242,palm)
 stick(iron,[-.3,-1.5,-.18],[-2.21,-4,-1.28],.376,palm)
 stick(gold,[-.35,-1.58,-.217],[-.524,-1.78,-.313],.414,palm)
 finger(palm,ivory,1.16)([-.5,-1,0],[-.44,.52,-.113],-.397)
 const fingers=Array.from({length:4},()=>finger(root,ivory,.935))
 const picking=group()
 ball(iron,[.5,1.02,1.04],.714,.684,.444,picking)
 ball(blue,[.54,1.11,1.245],.628,.631,.317,picking)
 stick(iron,[.82,1.33,1],[2.681,3.844,.482],.409,picking)
 stick(gold,[.94,1.511,.965],[1.14,1.788,.913],.43,picking)
 for(let j=0;j<4;j++)finger(picking,ivory,.963)([.138+j*.305,.785,1],[j*.344,.062+j*.117,.903],.315)
 finger(picking,ivory,1.17)([.06,1.08,1.05],[-.056,.127,1.153],.14)
 const pick=new T.Shape()
 pick.moveTo(-.19,.202);pick.quadraticCurveTo(0,.36,.196,.17);pick.lineTo(.026,-.19);pick.closePath()
 if(lead)cyl(silver,[-.02,.089,.727],.225,.043,'z',picking)
 else finger(picking,ivory,1.01)([0,.68,1.24],[0,-.08,.716],.14)
 const info={shots:[['Geral',-.12,-.4,1,-.18,0,0],['Dedilhado',-.18,-.5,2.36,-1,0,.52],['Palheta',.31,.31,2.45,3.59,0,.61],['Cordas',1.12,-.27,1.55,1.08,0,.37]],span:19.36,height:9.85,
 animate(t,{ev,idx,active,age}){
  const j=ev.string,f=ev.fret,prev=ev.m.part[Math.max(0,idx-1)],blend=smooth((age+.048)/.078)
  const xFor=a=>fret(a.fret)-Math.min(.123,(fret(a.fret)-fret(Math.max(0,a.fret-1)))*.41)
  const x=xFor(prev)*(1-blend)+xFor(ev)*blend
  const down=active?smooth((age+.021)/.049)*smooth((ev.d-age)/.062):0
  const pressed=sounding(ev.m,t).filter(a=>a===ev||Math.abs(a.fret-f)<=4)
  const fingered=i=>pressed.find(a=>a.finger===i+1)
  const bend=bendAt(ev,age),dy=(j>=count/2?-.127:.127)*bend*down
  const y=lineY(j,x)+dy,z=.527+.121*(x-nut)/(bridge-nut)
  const center=x+(.5*3-ev.finger+1)*.319+(f?0:.71)
  palm.position.x=center;info.shots[1][4]=center
  fingers.forEach((fn,i)=>{
   const q=i-1.5,k=f&&ev.finger===i+1?down:0
   const other=fingered(i)
   let tip=[center+.319*q,y,z+.097+.507*(1-k)]
   if(other&&other!==ev){
    const px=xFor(other);tip=[px,lineY(other.string,px),.62+.121*(px-nut)/(bridge-nut)]
   }
   fn([center+.361*q,-1.169,.089],tip,.834)
  })
  strings.forEach(({m,set,left},i)=>{
   const p=i===j?x:0,b=i===j?dy:0
   const hit=[p,lineY(i,p)+b,.526+.121*(p-nut)/(bridge-nut)]
   left([nut,lineY(i,nut),.526],hit);set(hit,[bridge,lineY(i,bridge),.647])
   m.emissive.setHex(0xffa23b);m.emissiveIntensity=i===j?down*1.9:pressed.some(e=>e.string===i)?.9:0
  })
  const sweep=age<0?-.24:.195*Math.sin(age*22)*Math.exp(-age*6)
  picking.position.set(3.73+.19*Math.sin(t*2.3),lineY(j,3.76)+sweep,.12*(1-down))
 }}
 return info
}

 function percussion(n,inKit=false){
  const cym=n===49||n===42||n===55,tom=n===47,r=cym?(n===42?2.92:3.82):tom?2.92:3.56,depth=n===38?1.36:tom?2.91:3.85
  const shell=mat(n===38?0xb4a897:0x903417,.29,.37)
  let membrane
  if(cym){
   if(n===42)cyl(gold,[0,0,-.163],r,.099);const profile=[[.08,.49],[.59,.45],[.8,.27],[1,.155],[2,.086],[r,0]].map(p=>new T.Vector2(...p))
   membrane=mesh(new T.LatheGeometry(profile,100),gold);membrane.rotation.x=Math.PI/2
   for(let i=0;i<(n===42?15:23);i++)ring(i%3?lightGold:gold,[0,.155-i*.0069,0],1.02+i*.121,.009,'y',membrane)
   cyl(silver,[0,0,-2.05],.11,5.48);cyl(black,[0,0,.565],.247,.214);cyl(silver,[0,0,.709],.144,.174)
  }else{
   cyl(shell,[0,0,-depth/2],r,depth)
   for(let j=0;j<48;j++){
    const a=j*tau/48
    cyl(mahogany,[r*cos(a),r*sin(a),-depth*.5],.013,depth)
   }
   membrane=cyl(mat(0xd3bea4,.68,.08),[0,0,.03],r,.077)
   for(const z of [-depth,0]){
    ring(silver,[0,0,z],r,.114);ring(black,[0,0,z+.078],r-.17,.033)
    ring(gold,[0,0,z+(z===0?-.26:.26)],r+.025,.039)
   }
   for(let j=0;j<12;j++){
    const a=tau*j/12,x=cos(a)*(r+.119),y=sin(a)*(r+.119)
    cyl(silver,[x,y,-depth/2],.062,depth+.3)
    for(const z of [-.64,-depth+.64]){
     cyl(iron,[x,y,z],.133,.7);cyl(silver,[x,y,z],.14,.33)
    }
    cyl(silver,[x,y,.137],.103,.096)
   }
   for(const d of [-1,1])stick(silver,[d*r*.86,-r*.44,-depth/2],[d*(r+.41),-4.68,-depth-.42],.076)
  }
  if(n===55){
   cyl(iron,[0,0,-.08],r+.05,.12)
   ring(lightGold,[0,0,.025],r,.07)
   for(const d of [-1,1]){
    stick(silver,[d*4.25,-4.24,-.2],[d*4.25,4.75,-.2],.104)
    stick(black,[d*2.3,2.86,.08],[d*2.87,4.75,-.2],.052)
   }
   stick(gold,[-4.45,4.75,-.2],[4.45,4.75,-.2],.13)
  }
  const sticks=inKit?[]:[-1,1].map(d=>{
   const lever=group()
   lever.position.set(d*3.59,-3.11,1.34)
   const head=n===55?.48:cym?.14:tom?.237:.426
   stick(warm,[d*.51,-.51,.26],[-d*2.65,2.67,-1.19+head],.096,lever)
   ball(cym?ivory:tom?warm:ivory,[-d*2.65,2.67,-1.19+head],head,head,head,lever)
   grip(lever,0,0,-.04)
   return lever
  })
  const hit=ball(glow(),[0,0,.13],.3,.3,.029)
  return {shots:[['Geral',.24,-.63,1,0,-.41,-.54],['Ataque',.14,-.46,2,0,-.52,.13],['Perfil',1.34,-.34,1,0,-.35,-1],['Superior',0,0,1.12,0,0,0]],span:13.5,height:13.2,
  animate(t,{ev,age,idx}){
   const q=age>=0?Math.exp(-age*(12-ev.m.touch*.08)):0
   sticks.forEach((a,j)=>a.rotation.x=.55-(idx%2===j?.58:0)*(age<0?smooth(1+age/.22):Math.exp(-age*10)))
   hit.position.x=idx%2?.94:-.94;hit.position.y=-.44;hit.visible=q>.05
   membrane.rotation.x=Math.PI/2+(cym?Math.sin(age*46)*q*.105:0)
   if(!cym)membrane.position.z=.03-.04*q*cos(age*111)
  }}
 }
 // Small specular stars and a theatrical, backlit microphone quartet.
 function choir(){
  const slots=[]
  const points=[]
  for(let i=0;i<600;i++)points.push(20*sin(i*989),9*cos(i*39.41),-8+4*sin(i*11.9))
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  root.add(new T.Points(geo,new T.PointsMaterial({color:0xd2c8ff,size:.035,transparent:true,opacity:.76})))
  const amps=voiceColors.map(c=>{const m=mat(c,.33,.62);m.emissive.set(c);return m})
  const fog=document.createElement('canvas');fog.width=fog.height=256
  const gc=fog.getContext('2d'),grad=gc.createRadialGradient(128,128,5,128,128,128)
  grad.addColorStop(0,'#fff');grad.addColorStop(.55,'#ffffff3e');grad.addColorStop(1,'#ffffff00');gc.fillStyle=grad;gc.fillRect(0,0,256,256)
  const feather=new T.CanvasTexture(fog)
  for(let i=0;i<4;i++){
   const out=group(),stem=group(out),m=amps[i],metal=i%2?lightGold:silver
   const x=[-5.21,-1.91,1.91,5.21][i],side=i<2?-1:1
   out.position.set(x,i===1||i===2?.83:-.74,i===1||i===2?1:-1)
   out.rotation.y=-side*(i===1||i===2?.15:.31)
   stem.rotation.z=side*.11
   const light=new T.Sprite(new T.SpriteMaterial({map:feather,color:voiceColors[i],opacity:.55,depthWrite:false,blending:T.AdditiveBlending}))
   out.add(light);light.position.z=-1.4;light.scale.set(8,8,1)
   const halo=ring(m,[0,0,-.86],1.81,.018,'z',out)
   const halo2=ring(m,[0,0,-.87],1.93,.006,'z',out)
   // Rounded capsule, ribs, mesh, tilt screw, cradle and wired stand.
   const capsule=new T.Shape()
   capsule.moveTo(-1,-.74);capsule.quadraticCurveTo(-1,-1.39,-.38,-1.39)
   capsule.lineTo(.38,-1.39);capsule.quadraticCurveTo(1,-1.39,1,-.74)
   capsule.lineTo(1,.74);capsule.quadraticCurveTo(1,1.39,.38,1.39)
   capsule.lineTo(-.38,1.39);capsule.quadraticCurveTo(-1,1.39,-1,.74);capsule.closePath()
   plank(metal,capsule,.76,-.38,.156,stem)
   const face=plank(coal,capsule,.12,.431,.088,stem);face.scale.set(.883,.898,1)
   for(let d of [-1,1]){
    for(let q=0;q<7;q++)box(iron,[d*(.17+.1*q),0,.64],.019,2.16,.016,stem)
    for(let k=-5;k<=5;k++){
     const y=k*.211,l=.982-.192*(k/5)**4
     box(metal,[d*.52,y,.662],l,.081,.107,stem)
    }
    cyl(metal,[d*1.25,-.72,0],.225,.42,'x',stem)
    cyl(black,[d*1.48,-.72,0],.16,.053,'x',stem)
    box(metal,[d*1.265,-1.15,0],.136,1.063,.24,stem)
   }
   box(metal,[0,0,.711],.188,2.623,.133,stem)
   cyl(black,[0,-.62,.817],.272,.092,'z',stem);ring(metal,[0,-.62,.868],.25,.028,'z',stem)
   cyl(m,[0,-.62,.883],.156,.053,'z',stem)
   tube(metal,[[-1.266,-1.61,0],[-1.1,-1.91,0],[0,-1.963,0],[1.1,-1.91,0],[1.266,-1.61,0]],.098,stem)
   tube(black,[[.61,-1.35,-.23],[.74,-2.13,0],[.45,-2.61,.22],[.26,-3.14,.12],[.65,-5.36,-.32],[.3,-7.52,.62]],.069,stem)
   cyl(iron,[0,-2.21,0],.284,.52,'y',stem)
   cyl(m,[0,-2.35,0],.293,.087,'y',stem)
   cyl(metal,[0,-5.86,0],.128,6.94,'y',stem)
   cyl(black,[0,-5.87,0],.168,4.67,'y',stem)
   slots.push({halo,halo2,light,stem,m,side})
  }
  return {shots:[['Quarteto',0,.055,1,0,0,0],['Cápsulas',.36,-.09,1.6,0,.59,.35],['Lateral',1.12,.03,1.14,0,0,0],['Central',-.09,.22,2.1,-1.85,.52,1]],span:16.65,height:8.6,
  animate(t){
   const list=sounding(tracks[0],t),level=power(tracks[0],t)
   slots.forEach(({halo,halo2,light,stem,m,side},i)=>{
    const ev=list.find(a=>a.line===i),amp=ev?Math.min(1,ev.v/100)*level:0
    halo.scale.setScalar(1+.18*amp)
    halo2.scale.setScalar(1+.27*amp)
    m.emissiveIntensity=.38+amp*2.6;light.material.opacity=.29+.49*amp
    stem.rotation.z=side*(.105+.025*amp)
   })
  }}
 }
 function deck(){
  box(iron,[0,0,0],11.5,6.94,1)
  box(blue,[0,0,.51],11.11,6.63,.08)
  const reels=[]
  for(const d of [-1,1]){
   box(mahogany,[d*5.8,0,0],.24,7.12,1.21)
   const g=group();g.position.set(d*2.81,.7,.66)
   cyl(black,[0,0,0],2.39,.23,'z',g)
   ring(silver,[0,0,.23],2.355,.078,'z',g)
   for(let k=0;k<6;k++){
    const a=k*tau/6
    box(silver,[1.25*cos(a),1.25*sin(a),.21],2.19,.49,.071,g).rotation.z=a
   }
   cyl(silver,[0,0,.23],.75,.125,'z',g);cyl(gold,[0,0,.41],.25,.24,'z',g)
   cyl(iron,[d*3.69,-2.32,.7],.37,.33)
   box(black,[d*1.45,-2.41,.67],2.3,.92,.17)
   reels.push({g,lamps:Array.from({length:12},(_,i)=>{const m=glow();m.color.set(i>9?0xff422a:0x3cffc6);box(m,[d*1.45+i*.17-.94,-2.41,.82],.102,.39,.07);return m})})
  }
  return {shots:[['Gravador',-.21,.18,1,0,0,0],['Níveis',0,-.3,2.3,0,-2,.63],['Bobina',.54,.24,2,2.82,.68,.58],['Frente',0,0,1,0,0,0]],span:15,height:9.4,
   animate(t){reels.forEach(({g,lamps},j)=>{g.rotation.z=t*2.15;lamps.forEach((m,i)=>m.emissiveIntensity=i<12*power(tracks[5],t,j)?1:0)})}}
 }
 function kit(){
  const parent=root
  const pieces=[[36,0,-1.38,0,.69,.07],[38,-3.42,-.65,1.72,.435,1.05],[47,.32,1.54,.83,.469,.52],[42,-5.1,.85,.19,.52,1.29],[49,4.07,1.72,.36,.644,1.13],[55,0,1.52,-3,.78,.01]].map(([p,x,y,z,size,rot])=>{
   root=group(parent)
   root.scale.setScalar(size);root.rotation.x=-rot;root.position.set(x,y,z)
   const obj=percussion(p,true)
   return {p,root,obj,m:{part:tracks[4].part.filter(e=>e.pitch===p)}}
  });root=parent
  const strokes=[[],[]]
  let flip=0
  for(const e of tracks[4].part){
   if(e.pitch===36||e.pitch===55)continue
   let j=e.pitch===42?0:e.pitch===49?1:e.pitch===38?1:flip++%2
   if(e.t-(strokes[j].at(-1)?.t??-1)<.058)j=1-j
   strokes[j].push(e)
  }
  const stickArms=strokes.map((events,j)=>{
   const d=j?1:-1
   const handle=group(),end=ball(ivory,[0,0,0],.124),set=stick(warm,[0,0,0],[0,1,0],.066)
   grip(handle,0,0,0);handle.scale.setScalar(.57)
   const arm=stick(iron,[0,0,0],[0,1,0],.185)
   function aim(e){
    return new V(...({38:[-3.35,-.51,1.81],47:[.33,1.7,.96],42:[-4.96,1.03,.67],49:[3.82,1.81,.985]})[e.pitch])
   }
   return t=>{
    const at=upper(events,t)
    const prev=events[Math.max(0,at-1)],next=events[Math.min(at,events.length-1)]
    const a=clamp((t-prev.t)/Math.max(.015,next.t-prev.t))
    const target=aim(prev).lerp(aim(next),smooth(a))
    const lift=smooth(Math.min(Math.abs(t-prev.t),Math.abs(t-next.t))/.108)
    target.y+=.68*lift;target.z+=.61*lift
    const hand=pt(d*2.6+.49*target.x,target.y*.68-.43,target.z+2.4)
    handle.position.copy(hand);handle.rotation.z=-d*.65
    end.position.copy(target);set(hand.toArray(),target.toArray())
    arm(hand.toArray(),[d*4.7,-3.4,5.8])
   }
  })
  const pedal=group()
  pedal.position.set(0,-3.55,1.16)
  stick(silver,[0,0,0],[0,2.03,-.84],.052,pedal)
  ball(ivory,[0,2.03,-.84],.24,.24,.24,pedal)
  box(iron,[0,-3.71,1.64],.74,.13,1.76)
  for(const [d,y] of [[1,1.72],[-1,.82]]){
   const x=d>0?4.08:-5.1
   stick(silver,[x,y-.23,.17],[x,-3.37,.17],.055)
   for(let i=0;i<3;i++)stick(silver,[x,-2.48,.17],[x+1.13*sin(tau*i/3),-3.82,.17+cos(tau*i/3)],.046)
  }
  return {shots:[['Bateria',.06,.24,1,0,0,0],['Caixa',-.61,.76,1.84,-3.1,0,1],['Pratos',.54,.58,1.71,3.36,1.66,.82],['Superior',0,1.31,1,0,0,0]],span:18.1,height:10.8,
   animate(t){
    for(const hit of stickArms)hit(t)
    const beat=activePart(pieces[0].m,t)
    pedal.rotation.x=.55*(1-Math.exp(-Math.abs(beat.age)*18))
    for(const a of pieces){
    a.root.visible=a.p!==55
    if(a.m.part.length)a.obj.animate(t,activePart(a.m,t))
   }}}
 }
 const cache=new Map()
 return function(t,m,state,w,h,az,elv,zoom,preset,wire){
  const id=m.kind==='drum'?(drumChoice||((t>=349.24)?55:0)):m.kind
  if(!cache.has(id)){
   root=group(scene)
   const obj=tunings[id]?guitar(id):id==='voices'?choir():id==='tape'?deck():!id?kit():percussion(id)
   cache.set(id,{...obj,root})
  }
  for(const [k,item] of cache)item.root.visible=k===id
  const model=cache.get(id)
  if(typeof id==='number'&&id)state=activePart({part:m.part.filter(e=>e.pitch===id)},t)
  model.animate(t,state)
  if(model.wire!==wire||renderer.lastStudio!==id){
   model.root.traverse(o=>{if(o.material?.isMeshStandardMaterial)o.material.wireframe=wire})
   model.wire=wire;renderer.lastStudio=id
  }
  let [name,yaw,elev,z,x,y,a]=model.shots[preset%model.shots.length]
  $('angle').textContent=name
  const dist=Math.max(model.height,model.span*h/w)/(2*Math.tan(Math.PI*33/360)*zoom*z)
  const angle=az+yaw,e=Math.min(1.51,Math.max(-1.51,elv+elev))
  camera.aspect=w/h;camera.position.set(x+sin(angle)*cos(e)*dist,y+sin(e)*dist,a+cos(angle)*cos(e)*dist)
  camera.lookAt(x,y,a);camera.updateProjectionMatrix();renderer.render(scene,camera)
 }
}
