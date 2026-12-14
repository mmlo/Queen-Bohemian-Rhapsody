let auto=true,map=false,notice,previous=-1,renderScene,lastShot=-1
// Directed cuts within a section keep long passages focused on an active part.
const shots=[[0,0],[16.59,1],[25.29,0],[34.97,1],[40.3,0],[50.57,3],[57.36,1],[65.96,0],[73.31,1],[81.1,4],[88.02,0],[96.2,3],[104.23,1],[116.73,4],[123.1,0],[131.85,1],[140.4,2],[146.6,0],[154.9,1],[158.5,2],[163.8,2,1],[171.2,2,2],[175.2,2],[184.98,1],[189.5,0],[194.23,4],[197.22,0],[209.6,1],[216.27,0],[221.55,4],[226.4,0],[240.2,0,1],[244.1,2],[249.14,2],[253.5,4],[258.9,0],[266.1,3],[271.8,0],[279.8,2],[287.3,2,1],[292.6,1],[296.79,1],[301.2,0],[304.37,2],[313.7,0],[323,1],[332.5,1,4],[337.2,2],[343.5,1],[349.28,4]]
const sceneAt=t=>Math.max(0,score.sections.findLastIndex(([at])=>at<=t))
function message(text){
 clearTimeout(notice);$('toast').textContent=text;$('toast').hidden=false
 notice=setTimeout(()=>$('toast').hidden=true,3500)
}
function noLoop(){loopA=loopB=null;$('repeat').textContent='A–B';$('repeat').classList.remove('on');dirty=true}
function setLoop(a,b){
 loopA=clamp(a,0,duration-.3);loopB=b==null?null:clamp(b,loopA+.25,duration)
 $('repeat').textContent=loopB?'A–B ×':'B?';$('repeat').classList.add('on');dirty=true
}
function mapView(on){
 map=on||!renderScene
 $('three').hidden=map;$('overview').hidden=!map
 $('map').classList.toggle('on',map);document.querySelector('.tools').hidden=map
 $('cam').hidden=map;$('hint').textContent=map?'Toque em uma pista para abrir':'Arraste para girar'
 $('focus').textContent=map?'Mapa das pistas':player.title;dirty=true
}
function follow(b){
 auto=b;$('auto').classList.toggle('on',auto)
 if(b){lastShot=-1;previous=-1;drumChoice=0;mapView(false)}
 dirty=true
}
function choose(m,manual=true){
 if(manual){follow(false);mapView(false)}
 player=m;drumChoice=0
 if(renderScene)$('home').click()
 $('focus').textContent=map?'Mapa das pistas':m.title
 document.documentElement.style.setProperty('--active',m.color)
 for(const q of tracks)q.div.classList.toggle('selected',q===m)
 $('sub').replaceChildren()
 if(m.kind==='voices'&&mode==='synth'){
  const v=document.createElement('select');v.setAttribute('aria-label','Registro vocal na recriação')
  ;['Todas as linhas','Grave','Média −','Média +','Aguda'].forEach((label,i)=>v.append(new Option(label,i-1)))
  v.value=vocalLine
  v.onchange=()=>{vocalLine=+v.value;follow(false);seek(pos())}
  $('sub').append(v)
 }else if(m.kind==='drum'){
  const select=document.createElement('select');select.setAttribute('aria-label','Peça da bateria')
  select.append(new Option('Kit completo','0'))
  for(const [p,name] of Object.entries(drumNames))select.append(new Option(name,p))
  select.onchange=()=>{drumChoice=+select.value;follow(false);$('home').click();dirty=true}
  $('sub').append(select)
 }else{
  $('sub').textContent=m.part.length.toLocaleString('pt-BR')+' eventos estimados · '+(m.kind==='voices'?'4 registros':m.kind==='lead'?'6 cordas':m.kind==='ebass'?'4 cordas':m.kind==='piano'?'88 teclas':'resíduos')
 }
 dirty=true
}
function refreshMixer(){
 if(player.kind==='voices')choose(player,false)
 for(const b of $('modes').children)b.classList.toggle('on',b.dataset.mode===mode)
 for(const m of tracks){
  m.s.classList.toggle('on',m.solo);m.u.classList.toggle('on',m.mute)
  m.s.setAttribute('aria-pressed',m.solo);m.u.setAttribute('aria-pressed',m.mute)
  m.slider.value=m.vol;m.output.textContent=Math.round(m.vol*100)+'%'
 }
 $('modeText').textContent={
  original:'S isola e M silencia. Ajustar o mixer ativa as pistas separadas.',
  stems:'Seis pistas estéreo extraídas do MP3. Pode haver som de outros instrumentos.',
  synth:'Síntese das notas detectadas. As vozes soam sem palavras.'
 }[mode]
 mix();dirty=true
}
function adjust(){
 if(mode==='original')setMode('stems')
 refreshMixer()
}
for(const m of tracks){
 const el=m.div=document.createElement('div')
 el.className='track';el.style.setProperty('--col',m.color)
 el.innerHTML='<div class="trackTop"><button class="choose">'+m.title+'</button><div class="meters"><i></i><i></i></div><button class="solo" title="Isolar '+m.title+'" aria-label="Isolar '+m.title+'">S</button><button class="mute" title="Silenciar '+m.title+'" aria-label="Silenciar '+m.title+'">M</button></div><div class="row"><input type="range" min="0" max="1.5" step="0.01" aria-label="Volume de '+m.title+'"><output></output></div>'
 $('tracks').append(el)
 m.s=el.querySelector('.solo');m.u=el.querySelector('.mute');m.bars=el.querySelectorAll('i')
 m.slider=el.querySelector('input');m.output=el.querySelector('output')
 el.querySelector('.choose').onclick=()=>choose(m)
 m.s.onclick=()=>{m.solo=!m.solo;if(m.solo){m.mute=false;choose(m)}adjust()}
 m.u.onclick=()=>{m.mute=!m.mute;if(m.mute)m.solo=false;adjust()}
 m.slider.oninput=()=>{m.vol=+m.slider.value;adjust()}
}
$('clear').onclick=()=>{vocalLine=-1;for(const m of tracks){m.vol=1;m.solo=m.mute=false}refreshMixer()}
for(const b of $('modes').children)b.onclick=()=>setMode(b.dataset.mode)
for(const [at,title,key] of score.sections){
 const b=document.createElement('button');b.textContent=title;b.title=time(at)+' · '+title
 b.onclick=()=>{noLoop();follow(true);seek(at||2.08)}
 $('sections').append(b)
}
$('auto').onclick=()=>follow(!auto)
$('map').onclick=()=>mapView(!map)
$('cam').onclick=e=>{if(e.target!==$('angle'))$('angle').click()}
$('jump').onclick=()=>{
 const t=pos(),a=player.part.find(e=>e.t>t+.105&&(!drumChoice||drumChoice===e.pitch))
 if(a){noLoop();follow(false);seek(a.t+.018)}
 else message('Não há mais entradas nesta parte.')
}
$('play').onclick=()=>playing?pause():go()
$('again').onclick=()=>{noLoop();seek(0)}
$('prev').onclick=()=>{noLoop();seek(pos()-10)}
$('next').onclick=()=>{noLoop();seek(pos()+10)}
$('repeat').onclick=()=>{
 if(loopB!==null){noLoop();return}
 if(loopA===null){setLoop(pos(),null);message('Ponto A marcado. Selecione B no fim do trecho.')}
 else if(pos()>loopA+.24){setLoop(loopA,pos());seek(loopA)}
 else{noLoop();message('Escolha o ponto B depois de A.')}
}
$('loopNote').onclick=()=>{const a=clamp(pos()-1,0,duration-6);setLoop(a,a+6);seek(a);if(!playing)go()}
$('rate').onchange=()=>{const resume=playing;pause();rate=+$('rate').value;if(resume)go();dirty=true}
$('volume').oninput=()=>{if(ctx)master.gain.setTargetAtTime(+$('volume').value,ctx.currentTime,.02);$('quiet').style.opacity=+$('volume').value?1:.45}
let saved=.88
$('quiet').onclick=()=>{const v=+$('volume').value;if(v)saved=v;$('volume').value=v?0:saved;$('volume').oninput()}
$('overview').onclick=e=>{
 const a=$('overview'),left=a.clientWidth>500?103:68
 const row=clamp(Math.floor((e.offsetY-67)*6/(a.clientHeight-119)),0,5)
 if(e.offsetX>left)seek(duration*(e.offsetX-left)/(a.clientWidth-left-18))
 choose(tracks[row])
}
$('roll').onclick=e=>{const w=$('roll').clientWidth;seek(pos()+(e.offsetX/w-.34)*visibleSpan(w))}
let resumeWave=false
function scrub(e){
 const r=$('wave').getBoundingClientRect()
 offset=duration*clamp((e.clientX-r.left)/r.width)
 if(loopB!==null&&(offset<loopA||offset>loopB))noLoop()
 dirty=true
}
$('wave').onpointerdown=e=>{resumeWave=playing;pause();$('wave').setPointerCapture(e.pointerId);scrub(e)}
$('wave').onpointermove=e=>{if($('wave').hasPointerCapture(e.pointerId))scrub(e)}
$('wave').onlostpointercapture=()=>{if(resumeWave)go()}
$('info').onclick=()=>$('help').showModal()
$('close').onclick=()=>$('help').close()
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
$('count').textContent=voices.length.toLocaleString('pt-BR')+' eventos estimados'
$('midi').href=sources.midi
$('json').href=URL.createObjectURL(new Blob([JSON.stringify(score)],{type:'application/json'}))
$('offline').hidden=sources.mix.startsWith('data:')
window.addEventListener('resize',()=>dirty=true)
document.addEventListener('keydown',e=>{
 if($('help').open||/INPUT|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.code==='Space'){e.preventDefault();$('play').click()}
 if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();seek(pos()+(e.code==='ArrowRight'?5:-5))}
 if(e.key.toLowerCase()==='c'&&!map)$('angle').click()
})
try{renderScene=rig()}catch(error){console.warn(error);message('WebGL indisponível. Use o mapa e as notas sincronizadas.')}
mapView(false)
refreshMixer()
function frame(){
 requestAnimationFrame(frame)
 if(!dirty&&!playing)return
 dirty=false
 const t=pos(),index=sceneAt(t)
 const shot=shots.findLastIndex(q=>t>=q[0])
 if(auto&&shot!==lastShot){
  lastShot=shot
  const [,id,preset=0]=shots[shot];choose(tracks[id],false)
  if(renderScene)for(let k=0;k<preset;k++)$('angle').click()
 }
 if(index!==previous){
  previous=index
  const [at,title,key]=score.sections[index]

  $('chapter').textContent=String(index+1).padStart(2,'0')+'  /  '+title
  const target=$('sections').children[index]
  for(const b of $('sections').children)b.classList.toggle('on',b===target)
  if(target.offsetLeft<$('sections').scrollLeft||target.offsetLeft+target.clientWidth>$('sections').scrollLeft+$('sections').clientWidth)$('sections').scrollLeft=target.offsetLeft-50
 }
 $('clock').textContent=waiting?'…':time(t)
 $('play').classList.toggle('loading',waiting)
 $('playUse').setAttribute('href',playing?'#pauseIcon':'#playIcon')
 $('play').setAttribute('aria-label',playing?'Pausar':'Reproduzir')
 for(const m of tracks)m.bars.forEach((b,i)=>{
  const amount=mode==='original'?1:audible(m)?m.vol:0
  b.style.setProperty('--meter',100*clamp(power(m,t,i)*amount)+'%')
 })
 if(map)overview(t)
 else renderScene(t,0)
 passage(player,t);drawWave(t)
}
frame()
