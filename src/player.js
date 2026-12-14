const $=id=>document.getElementById(id),{sin,cos,PI:pi}=Math
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x))
const names=['Dó','Ré♭','Ré','Mi♭','Mi','Fá','Sol♭','Sol','Lá♭','Lá','Si♭','Si']
const note=n=>names[n%12]+(Math.floor(n/12)-1),time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const voiceColors=['#7ecafc','#afa2ff','#ffbc88','#f7a4dc']
const tunings={lead:[40,45,50,55,59,64],ebass:[28,33,38,43]}
const drumNames={36:'Bumbo',38:'Caixa',42:'Chimbal',47:'Tom',49:'Prato',55:'Gongo'}
const tracks=[
 ['vocals','Vozes','voices','#bcabff'],['piano','Piano','piano','#ffcf8f'],
 ['guitar','Guitarra','lead','#ff857e'],['bass','Baixo','ebass','#74dfcd'],
 ['drums','Bateria','drum','#85bfff'],['other','Outros','tape','#f7a4dc']
].map(([key,title,kind,color],id)=>({key,title,kind,color,id,vol:1,mute:false,solo:false,touch:50,part:[],meters:score.meters[key]}))
const piano=tracks[1],duration=score.duration
let player=tracks[0],drumChoice=0,dirty=true
function upper(list,t){
 let a=0,b=list.length
 while(a<b){const mid=(a+b)>>1;if((list[mid].t??list[mid])<=t)a=mid+1;else b=mid}
 return a
}
function sounding(m,t){
 const a=m.part,list=[]
 for(let i=upper(a,t)-1;i>=0&&a[i].t>=t-12;i--)if(a[i].t+a[i].d>t)list.push(a[i])
 return list
}
function activePart(m,t){
 const a=m.part,k=upper(a,t)
 let ev=a[Math.max(0,k-1)],active=sounding(m,t)
 if(active.length)ev=active.sort((x,y)=>(y.pitch-x.pitch)*(m.kind==='lead'?2:.08)+y.v-x.v)[0]
 else if(a[k]&&a[k].t-t<.12)ev=a[k]
 return {ev,idx:a.indexOf(ev),active:!!active.length,age:t-ev.t}
}
function power(m,t,ch){
 const i=Math.floor(t*20)*2
 return (ch===undefined?Math.max(m.meters[i]||0,m.meters[i+1]||0):m.meters[i+ch]||0)/233
}
function bendAt(e,t){
 if(!e.curve?.length)return 0
 const f=clamp(t*20,0,e.curve.length-1),i=Math.floor(f)
 return e.curve[i]+(e.curve[Math.min(i+1,e.curve.length-1)]-e.curve[i])*(f-i)
}
const voices=[]
for(const m of tracks){
 let center=m.kind==='lead'?10:4,last=[]
 for(const [pitch,t,d,v,curve,line] of score.events[m.key]){
  const e={m,pitch,t,d,v,curve,line}
  if(tunings[m.kind]){
   const aim=m.kind==='lead'?(pitch>=65?12:5):4
   last=last.filter(q=>q.t+q.d>t+.02)
   const options=tunings[m.kind].map((p,string)=>{
    const fret=pitch-p
    const cost=Math.abs(fret-aim)*.45+Math.abs(fret-center)*.88+(last.some(q=>q.string===string)?16:0)
    return {string,fret,cost}
   }).filter(q=>q.fret>=0&&q.fret<=(m.kind==='lead'?24:22)).sort((a,b)=>a.cost-b.cost)
   Object.assign(e,options[0])
   if(e.fret>0)center=clamp(center,e.fret-2,e.fret+1)
   e.finger=e.fret?clamp(Math.round(e.fret-center)+2,1,4):0
   last.push(e)
  }
  m.part.push(e);voices.push(e)
 }
}
voices.sort((a,b)=>a.t-b.t)
let vocalLine=-1
let mode='original',rate=1,playing=false,offset=2.08,epoch=0,loopA=null,loopB=null
let ctx,master,original,channel,serial=0,waiting=false,voiceIndex=0
const scheduled=new Set()
function media(url,out){
 const source=new Audio()
 source.preload='auto';source.playsInline=true;source.preservesPitch=true
 // A Blob is seekable even on hosts which ignore HTTP byte-range requests.
 let loading
 source.prime=()=>{
  if(source.src)return Promise.resolve()
  if(url.startsWith('data:')){source.src=url;return Promise.resolve()}
  return loading??=fetch(url).then(res=>{
   if(!res.ok)throw new Error(res.status)
   return res.blob()
  }).then(blob=>{source.src=URL.createObjectURL(blob)}).catch(err=>{loading=null;throw err})
 }
 const node=ctx.createMediaElementSource(source);node.connect(out)
 source.addEventListener('error',()=>{if(playing)pause();message('Falha ao carregar o áudio. Verifique a conexão ou abra a edição offline.')})
 return source
}
function setup(){
 if(ctx)return
 ctx=new AudioContext()
 master=ctx.createGain()
 const guard=ctx.createDynamicsCompressor()
 guard.threshold.value=-3;guard.ratio.value=10;guard.knee.value=3
 master.connect(guard).connect(ctx.destination)
 master.gain.value=+$('volume').value
 channel=ctx.createGain();channel.connect(master)
 original=media(sources.mix,channel)
 for(const m of tracks){
  m.bus=ctx.createGain()
  const pan=ctx.createStereoPanner()
  pan.pan.value=0
  m.bus.connect(pan).connect(master)
  m.pan=pan
 }
}
function audible(m){return !m.mute&&(!tracks.some(n=>n.solo)||m.solo)}
function mix(){
 if(!ctx)return
 channel.gain.setTargetAtTime(mode==='original'&&!waiting?1:0,ctx.currentTime,.015)
 for(const m of tracks)m.bus.gain.setTargetAtTime(!waiting&&mode!=='original'&&audible(m)?m.vol:0,ctx.currentTime,.014)
}
function pos(){
 if(!playing||waiting)return offset
 if(mode!=='synth')return Math.min(duration,original.currentTime)
 return Math.min(duration,offset+(ctx.currentTime-epoch)*rate)
}
function pause(){
 offset=pos();playing=false;waiting=false;serial++
 original?.pause()
 for(const m of tracks)m.audio?.pause()
 for(const source of scheduled)try{source.stop()}catch{}
 scheduled.clear()
 dirty=true
}
function go(){
 if(playing)return
 setup();ctx.resume()
 if(offset>=duration-.03)offset=0
 playing=true;epoch=ctx.currentTime;mix()
 const stamp=++serial
 if(mode==='synth'){
  voiceIndex=upper(voices,offset)
  for(const m of tracks)for(const e of sounding(m,offset))playNote(e,offset)
  schedule()
 }else{
  waiting=true
  for(const node of [channel,...tracks.map(m=>m.bus)]){
   node.gain.cancelScheduledValues(ctx.currentTime)
   node.gain.setValueAtTime(0,ctx.currentTime)
  }
  if(mode==='stems')for(const m of tracks)m.audio??=media(sources[m.key],m.bus)
  const mediaList=mode==='original'?[original]:[original,...tracks.map(m=>m.audio)]
  const at=offset
  Promise.all(mediaList.map(el=>el.prime())).then(()=>{
   if(stamp!==serial)return
   return Promise.all(mediaList.map(el=>{
    el.currentTime=at;el.playbackRate=rate
    return el.play()
   }))
  }).then(()=>{
   if(stamp!==serial)return
   if(mode==='stems'||Math.abs(original.currentTime-at)>.07){
    for(const el of mediaList)el.currentTime=at
   }
   waiting=false;mix();dirty=true
  }).catch(err=>{if(stamp===serial){pause();message('Áudio interrompido. Toque em reproduzir para tentar novamente.')}})
 }
 dirty=true
}
function seek(t){
 const resume=playing;pause();offset=clamp(t,0,duration)
 if(resume&&offset<duration)go()
 dirty=true
}
function setMode(id){
 if(id===mode)return
 const resume=playing;pause();mode=id
 if(resume)go()
 refreshMixer();dirty=true
}
function schedule(){
 if(!playing||mode!=='synth')return
 const t=pos()
 while(voiceIndex<voices.length&&voices[voiceIndex].t<t+.26){
  const e=voices[voiceIndex++]
  if(e.t+e.d>t)playNote(e,t)
 }
}
let noise
function playNote(e,t){
 const m=e.m,kind=m.kind
 if(kind==='voices'&&vocalLine>=0&&e.line!==vocalLine)return
 const begin=ctx.currentTime+Math.max(0,e.t-t)/rate,age=Math.max(0,t-e.t)
 const len=Math.max(.048,(e.d-age)/rate),end=begin+len
 const out=ctx.createGain(),pan=ctx.createStereoPanner()
 pan.pan.value=kind==='voices'?(e.line-1.5)*.33:kind==='piano'?clamp((e.pitch-61)/65,-.7,.7):kind==='lead'?.19:0
 out.connect(pan).connect(m.bus)
 const amp=(e.v/112)**1.45*({voices:.122,piano:.16,lead:.104,ebass:.25,tape:.053,drum:.29})[kind]
 const release=kind==='piano'?.43:kind==='drum'?.095:.084
 out.gain.setValueAtTime(0,begin)
 out.gain.linearRampToValueAtTime(amp,begin+Math.min(len/2,kind==='voices'?.042:kind==='drum'?.002:.009))
 out.gain.exponentialRampToValueAtTime(amp*(kind==='drum'?.012:kind==='piano'?.24:.72),end)
 out.gain.exponentialRampToValueAtTime(.00001,end+release)
 const f=440*2**((e.pitch-69)/12)
 function tone(freq,wave,volume,fall=0,cut=0){
  let src
  if(wave==='noise'){
   if(!noise){
    noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
    const a=noise.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
   }
   src=ctx.createBufferSource();src.buffer=noise;src.loop=true
  }else{
   src=ctx.createOscillator();src.type=wave;src.frequency.setValueAtTime(freq,begin)
   if(fall)src.frequency.exponentialRampToValueAtTime(fall,begin+Math.min(.095,len))
   if(e.curve.length){
    src.detune.setValueAtTime(bendAt(e,age)*100,begin)
    for(let i=Math.floor(age*20)+1;i<e.curve.length;i++)src.detune.linearRampToValueAtTime(e.curve[i]*100,begin+(i*.05-age)/rate)
   }
  }
  let dest=src
  if(cut){
   const filter=ctx.createBiquadFilter();filter.type=cut<0?'highpass':'lowpass';filter.frequency.value=Math.abs(cut)
   dest.connect(filter);dest=filter
  }
  const gain=ctx.createGain();gain.gain.value=volume;dest.connect(gain).connect(out)
  src.start(begin);src.stop(end+release+.02);scheduled.add(src);src.onended=()=>scheduled.delete(src)
 }
 if(kind==='drum'){
  if(e.pitch===36)tone(149,'sine',1.16,45)
  if(e.pitch===38||e.pitch===47){tone(e.pitch===38?242:169,'triangle',.96,e.pitch===38?169:94);tone(0,'noise',e.pitch===38?.72:.16,0,-1300)}
  if(e.pitch===42||e.pitch===49)tone(0,'noise',.56,0,-5800)
  if(e.pitch===55){for(const k of [1,1.48,1.93,2.51,3.15,4.07,5.81,7.35])tone(k*102,'sine',.62/k);tone(0,'noise',.18,0,3200)}
 }else if(kind==='voices'){
  tone(f,'triangle',.83);tone(2*f,'sine',.25);tone(f*1.004,'sawtooth',.27,0,1320)
 }else if(kind==='piano'){
  tone(f,'sine',.94);tone(f*2.001,'sine',.32);tone(f*3.006,'sine',.124);tone(f*.999,'triangle',.18)
 }else if(kind==='lead'){
  tone(f,'sawtooth',.81,0,2600);tone(f*1.005,'square',.36,0,1620);tone(f,'sine',.36)
 }else if(kind==='ebass'){tone(f,'sine',1);tone(2*f,'triangle',.36)}
 else tone(f,'triangle',.86)
}
setInterval(()=>{
 if(!playing||waiting)return
 const t=pos()
 if(loopB!==null&&t>=loopB){seek(loopA);return}
 if(t>=duration-.018||mode!=='synth'&&original.ended){pause();offset=0;return}
 if(mode==='stems')for(const m of tracks){
  const a=m.audio
  if(a.readyState>=2&&Math.abs(a.currentTime-t)>.045&&!a.seeking)a.currentTime=t
 }
 schedule()
},48)
