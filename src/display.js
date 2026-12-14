function drawContext(id){
 const el=$(id),w=el.clientWidth,h=el.clientHeight,dpr=Math.min(2,devicePixelRatio)
 if(el.width!==Math.round(w*dpr)||el.height!==Math.round(h*dpr)){
  el.width=Math.round(w*dpr);el.height=Math.round(h*dpr)
 }
 const c=el.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
 return {w,h,c}
}
function drawWave(t){
 const {w,h,c}=drawContext('wave'),x=w*t/duration
 for(let k=0;k<w;k+=3){
  const a=Math.max(2,score.wave[Math.floor(k/w*score.wave.length)]/255*(h-5)*1.28)
  c.fillStyle=k<x?'#f7d49f':'#696b8f'
  c.fillRect(k,(h-a)*.5,2,a)
 }
 for(const [when] of score.sections){
  c.fillStyle='#d8d6f06b';c.fillRect(w*when/duration,1,1,h-2)
 }
 if(loopA!==null){
  const left=w*loopA/duration,right=w*(loopB??t)/duration
  c.fillStyle='#a899ff38';c.fillRect(left,0,right-left,h)
  c.fillStyle='#b3a1ff';c.fillRect(left,0,2,h);c.fillRect(right,0,2,h)
 }
 c.fillStyle='#ffebc4';c.fillRect(x-1,0,2,h);c.beginPath();c.arc(x,4,4,0,2*pi);c.fill()
 $('wave').setAttribute('aria-valuenow',Math.round(t))
}
function visibleSpan(w){return tunings[player.kind]?(w<550?2.5:5):(w<550?5:8)}
function passage(m,t){
 const {w,h,c}=drawContext('roll'),guitar=tunings[m.kind],isDrum=m.kind==='drum'
 const span=visibleSpan(w),now=w*.34,width=w/span
 const labels=guitar?[...guitar].reverse().map(note):isDrum?Object.values(drumNames).reverse():m.kind==='voices'?['Aguda','Média +','Média −','Grave']:null
 c.font='10px Arial';c.textBaseline='middle'
 const lo=m===piano?32:42,hi=m===piano?87:86
 const yFor=pitch=>h-12-(pitch-lo)/(hi-lo)*(h-24)
 const lane=j=>9+(h-18)*(j+.5)/labels.length
 const line=y=>{c.fillStyle='#ffffff1b';c.fillRect(0,Math.round(y),w,.8)}
 for(let i=Math.floor(t)-5;i<t+span;i++){
  c.fillStyle='#ffffff0e';c.fillRect(now+(i-t)*width,0,1,h)
 }
 if(labels)labels.forEach((_,j)=>line(lane(j)))
 else for(let n=lo;n<=hi;n++)if(n%12===0)line(yFor(n))
 const k=upper(m.part,t+span),start=upper(m.part,t-span-12)
 for(let i=start;i<k;i++){
  const e=m.part[i],x=now+(e.t-t)*width,d=Math.max(e.d*width,3)
  if(x>w||x+d<0)continue
  const active=e.t<=t&&e.t+e.d>t
  const row=guitar?guitar.length-1-e.string:isDrum?labels.indexOf(drumNames[e.pitch]):3-e.line
  let y=labels?lane(row):clamp(yFor(e.pitch),5,h-6)
  const col=m.kind==='voices'?voiceColors[e.line]:m.color
  c.globalAlpha=active?1:x<now?.36:.73
  c.fillStyle=active?'#ffe6b9':col
  c.beginPath();c.roundRect(x,y-(labels?2.5:2),d,labels?5:4,2);c.fill()
  if(guitar||isDrum){
   c.fillStyle=active?'#ffe0a8':col;c.beginPath();c.roundRect(x-6,y-6.4,guitar?14:8,13,3);c.fill()
   if(guitar){c.fillStyle='#100c19';c.font='bold 10px Arial';c.textAlign='center';c.fillText(e.fret,x+1,y+.3)}
  }else if(d>33&&labels){
   c.textAlign='left';c.fillStyle=col;c.fillText(note(e.pitch),x+2,y-8)
  }
  if(e.curve.length>1&&m.kind!=='ebass'){
   c.strokeStyle=col;c.lineWidth=1.1;c.beginPath()
   e.curve.forEach((dy,j)=>c.lineTo(x+j*.05*width,y-clamp(dy*7,-9,9)-4))
   c.stroke()
  }
 }
 c.globalAlpha=1;c.textAlign='left';c.font='10px Arial'
 const bw=labels&&!guitar?61:39
 c.fillStyle='#10111df7';c.fillRect(0,0,bw,h)
 if(labels)labels.forEach((name,j)=>{c.fillStyle=m.kind==='voices'?voiceColors[3-j]:'#c8c7dc';c.fillText(name,10,lane(j))})
 else for(let n=lo;n<=hi;n++)if(n%12===0){c.fillStyle='#aeadc2';c.fillText(note(n),10,yFor(n))}
 c.fillStyle='#ffe5b6';c.fillRect(now,1,1,h-2);c.beginPath();c.moveTo(now-5,1);c.lineTo(now+5,1);c.lineTo(now,7);c.fill()
 const focus=isDrum&&drumChoice?{part:m.part.filter(e=>e.pitch===drumChoice)}:m
 const state=activePart(focus,t),a=state.ev,sound=sounding(focus,t)
 let title='Notas',live=state.active?note(a.pitch):'Pausa',detail=state.active?Math.round(a.d*1000)+' ms · MIDI '+a.pitch:''
 if(guitar){
  title='Tablatura'
  if(state.active){
   const move=bendAt(a,state.age)
   detail=(guitar.length-a.string)+'ª corda · casa '+a.fret+(a.finger?' · dedo '+a.finger:' · solta')+(Math.abs(move)>.12?' · '+(move>0?'+':'')+Math.round(move*100)+' cents':'')
  }
 }else if(isDrum){
  title='Percussão';live=sound.length?[...new Set(sound.map(e=>drumNames[e.pitch]))].join(' + '):'Pausa'
  detail=state.active?'Intensidade '+a.v+'/127':''
 }else {
  title=m.kind==='voices'?'Harmonias':m===piano?'Teclado':'Camadas'
  live=sound.length?[...new Set(sound.map(e=>e.pitch))].sort((a,b)=>a-b).slice(0,w<550?4:7).map(note).join(' · '):'Pausa'
  detail=state.active?(m.kind==='voices'?sound.length+(sound.length===1?' linha':' linhas')+' · registros estimados':m===piano?'88 teclas · '+sound.length+(sound.length===1?' nota':' notas'):'Camada residual'):''
 }
 if(!state.active){const next=focus.part[upper(focus.part,t)];detail=next?'Próxima entrada em '+time(next.t):'Fim desta parte'}
 $('laneTitle').textContent=title;$('live').textContent=live;$('detail').textContent=detail
}
function overview(t){
 const {w,h,c}=drawContext('overview'),left=w>500?103:68,r=(h-119)/6
 c.font='12px Arial';c.textBaseline='middle'
 for(const m of tracks){
  const y=67+r*(m.id+.5)
  c.fillStyle='#ffffff09';c.fillRect(left,y-r*.46,w-left-18,r*.92)
  c.fillStyle=m.color;c.fillText(m.title,w>500?20:8,y)
  const length=w-left-18
  for(let i=0;i<length;i++){
   const amp=power(m,i/length*duration)
   c.globalAlpha=amp?.85:.14;c.fillRect(left+i,y-r*.44*amp,1,Math.max(1,r*.88*amp))
  }
  c.globalAlpha=1
 }
 c.fillStyle='#ffe5c1';c.fillRect(left+(w-left-18)*t/duration,67,2,r*6)
}
