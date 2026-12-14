"""Build a timestamped performance from note hypotheses and the separated audio."""
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from scipy.signal import find_peaks
import subprocess, json, sys, struct
base=Path(__file__).resolve().parents[1]
cache=Path(sys.argv[1])
step=256/22050
tracks=['vocals','piano','guitar','bass','drums','other']
events={n:[] for n in tracks}
meters={}
def audio(n):
    path=base/('Bohemian-Rhapsody.mp3' if n=='mix' else 'audio/'+n+'.mp3')
    return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-ar','12000','-ac','2','-f','f32le','-']),'f').reshape(-1,2)
def levels(x):
    return np.sqrt((x[:len(x)//600*600].reshape(-1,600,2)**2).mean(1)+1.e-12)
def db(x):return 20*np.log10(x+1e-10)
def drums(x):
    w=np.lib.stride_tricks.sliding_window_view(np.pad(x,384),768)[::120]
    s=np.abs(np.fft.rfft(w*np.hanning(768),axis=1))*4/768
    b=np.array([np.linalg.norm(s[:,i:j],axis=1) for i,j in [(2,6),(6,11),(11,26),(37,170),(210,384)]]).T
    flux=np.maximum(0,np.diff(np.log10(.004+b),axis=0)).sum(1)
    last={}
    for i in find_peaks(flux,height=.32,distance=7)[0]:
        if i<8100 or i>32150: continue
        lo,mid,hi,sn,cym=db(b[i:i+8].max(axis=0))
        delta=db(b[i:i+6].max(0))-db(b[i-5:i-1].mean(0))
        def add(p,d,energy):
            if i-last.get(p,0)<9:return
            last[p]=i
            events['drums'].append([p,round(i/100+.012,3),d,int(np.clip(132+energy*2.2,28,125)),[],0])
        if lo>-22 and lo>mid-1 and delta[0]>5:add(36,.20,lo)
        if hi>-23 and hi>lo-2 and sn>-36 and delta[2]>4:
            if mid>hi+2 and mid>-15:add(47,.29,mid)
            else:add(38,.18,hi)
        elif mid>-19 and mid>lo+2 and delta[1]>6:add(47,.34,mid)
        if cym>-37 and delta[-1]>3:
            # A long, bright wash distinguishes crashes from short hat strokes.
            if cym>-26 and db(b[i+8:i+21,-1].mean())>-32 and i-last.get(49,0)>42:add(49,.89,cym+6)
            elif cym>sn-1 or hi<-22:add(42,.11,cym+3)
    events['drums'].append([55,349.56,5.45,82,[],0])

def melody(name,x,l):
    a=np.load(cache/(name+'.npz'))
    notes,onsets,contour=a['1'],a['2'],a['0']
    if name=='vocals':
        for k in ['left','right','side']:
            more=np.load(cache/(k+'.npz'))
            notes=np.maximum(notes,more['1']*(.81 if k=='side' else .91))
            onsets=np.maximum(onsets,more['2']*.81)
    # Filter residuals and reject activity inferred during silence.
    low,high,gate,cut,minimum,maxparts={
        'vocals':(43,89,-53,.314,7,4),'guitar':(40,88,-49,.307,5,6),
        'piano':(26,97,-52,.254,6,10),'bass':(28,60,-51,.33,6,1),
        'other':(43,90,-47,.382,8,4)}[name]
    level=np.interp(np.arange(len(notes))*step,np.arange(len(l))*.05+.025,db(l.max(1)))
    loud=maximum_filter1d(level,9)
    t=np.arange(len(level))*step
    mx=notes[:,low-21:high-20].max(axis=1)
    candidates=[]
    for n in range(low,high+1):
        p=n-21
        confidence=gaussian_filter1d(notes[:,p],1)
        threshold=np.full(len(confidence),cut)
        if name=='bass':threshold=np.maximum(threshold,mx*.89)
        if name=='guitar' and n>=60:threshold[(t>=158)&(t<185)]=.253
        if name=='vocals':
            threshold[(t<51)|((t>=187)&(t<249))]=.258
            threshold[(t>=51)&(t<138)]=.41
        mask=(confidence>threshold*.83)&(loud>gate)
        peaks=find_peaks(onsets[:,p],height=.44 if name!='piano' else .345,distance=12,prominence=.115)[0]
        edges=np.flatnonzero(np.diff(np.r_[0,mask,0])).reshape(-1,2)
        for i,j in edges:
            if j-i<minimum:continue
            loc=[i]+[int(k) for k in peaks[(peaks>=i+10)&(peaks<j-minimum)] if confidence[k]>threshold[k]*.8]+[j]
            for a,b in zip(loc,loc[1:]):
                peak=confidence[a:b].max()
                if peak<threshold[a] or b-a<minimum or level[a:b].max()<gate:continue
                if n>78 and peak<.39 and name!='guitar':continue
                score=float(peak+min(.13,(b-a)*.004))
                if name=='guitar' and n>=60 and 158<t[a]<185:score+=.18
                if name=='bass':score-=max(0,n-41)*.012
                candidates.append((score,a,b,n,peak))
    counts=np.zeros(len(notes),int)
    for score,a,b,n,peak in sorted(candidates,reverse=True):
        if np.any(counts[a:b]>=maxparts):continue
        counts[a:b]+=1
        start=float(t[a])
        velocity=int(np.clip(45+peak*59+(level[a:b].max()+29)*1.23,23,119))
        curve=[]
        if name in ['vocals','guitar','bass']:
            center=(n-21)*3
            for k in np.arange(a,b,.05/step):
                k=int(k)
                c=contour[k:k+3,center-4:center+5].mean(axis=0)
                weights=np.maximum(c-.175,0)**2*np.exp(-np.arange(-4,5)**2/15)
                d=float((weights@np.arange(-4,5))/(3*weights.sum()+.00001))
                if name=='guitar' and n>=55:
                    # Refine bends on the fundamental and its first two overtones.
                    f0=440*2**((n-69)/12)
                    ii=int(k*step*12000)
                    clip=x[max(0,ii-490):ii+490]
                    f=np.abs(np.fft.rfft(clip*np.hanning(len(clip)),8192))
                    cents=np.linspace(-1.5,1.5,61)
                    hz=f0*2**(cents/12)
                    power=sum(np.interp(hz*h*8192/12000,np.arange(len(f)),f)/h for h in (1,2,3))
                    d=.75*cents[np.argmax(power*np.exp(-.32*(cents-d)**2))]+.25*d
                curve.append(round(float(d),2))
        events[name].append([n,round(start,3),round(float((b-a)*step),3),velocity,curve,0])
    events[name].sort(key=lambda e:e[1])
    # Continuous register assignment with no overlapping notes on a single line.
    if name in ['vocals','guitar','other']:
        prev=[[-5,p] for p in ([47,59,66,75] if name!='guitar' else [43,49,55,60,66,74])]
        for e in events[name]:
            n,start,d=e[:3]
            def cost(k):
                end,p=prev[k]
                return abs(n-(.7*p+.3*(47+k*9)))+max(0,end-start-.001)*1.e6
            slot=min(range(len(prev)),key=cost)
            prev[slot]=[start+d,n]
            e[5]=slot
def write_midi():
    def vlq(n):
        v=[n&127]
        while n>=128:
            n>>=7
            v.insert(0,128+(n&127))
        return bytes(v)
    def pack(kind,data):return kind+struct.pack('>I',len(data))+data
    def meta(ty,s):
        text=s.encode('utf-8')
        return bytes([255,ty])+vlq(len(text))+text
    def track(title,items):
        raw=b'\x00'+meta(3,title)
        last=0
        for at,priority,data in sorted(items):
            tick=round(at*960)
            raw+=vlq(tick-last)+data
            last=tick
        return pack(b'MTrk',raw+b'\x00\xff\x2f\x00')
    chunks=[track('Astra | Bohemian Rhapsody',[(0,0,b'\xff\x51\x03\x07\xa1\x20')]+[(t,1,meta(6,name)) for t,name,*_ in sections])]
    for name,channels,program in [('vocals',[0,1,2,3],52),('piano',[4],0),('guitar',[5,6,7,8,10,11],29),('bass',[12],33),('drums',[9],0),('other',[13],48)]:
        for i,c in enumerate(channels):
            seq=[(0,-1,bytes([192+c,program]))]
            for n,t,d,v,curve,k in events[name]:
                if len(channels)>1 and i!=k:continue
                seq.extend([(t,3,bytes([144+c,n,v])),(t+d,0,bytes([128+c,n,0]))])
                for j,dy in enumerate(curve):
                    if j*.05>=d:break
                    pb=round(8192+dy*4096)
                    seq.append((t+j*.05,2,bytes([224+c,pb&127,pb>>7])))
                if curve:seq.append((t+d,1,bytes([224+c,0,64])))
            chunks.append(track(name+' '+str(i+1),seq))
    (base/'Bohemian-Rhapsody.mid').write_bytes(pack(b'MThd',struct.pack('>HHH',1,len(chunks),480))+b''.join(chunks))
sections=[[0,'A cappella','vocals'],[16.59,'Piano','piano'],[50.57,'Balada','bass'],[81.10,'Bateria','drums'],[140.4,'Guitarra','guitar'],[158.5,'Solo','guitar'],[184.98,'Ópera','piano'],[197.22,'Coro','vocals'],[249.14,'Rock','guitar'],[296.79,'Coda','piano'],[349.28,'Gongo','drums']]
mix=audio('mix')
duration=round(len(mix)/12000,3)
wave=(255*np.power(levels(mix).max(1).reshape(-1)[:int(duration//.2)*4].reshape(-1,4).max(1),.52)).clip(0,255).astype(int).tolist()
for name in tracks:
    x=audio(name)
    l=levels(x)
    meters[name]=np.clip((db(l)+58)*4.5,0,255).round().astype(int).flatten().tolist()
    if name=='drums':drums(x.mean(1))
    else:melody(name,x.mean(1),l)
    print(name,len(events[name]),events[name][0][:4],events[name][-1][:4],flush=True)
write_midi()
data=dict(title='Bohemian Rhapsody',artist='Queen',duration=duration,sections=sections,events=events,columns=['midi','time_s','duration_s','velocity','pitch_semitones_50ms','line'],meters=meters,wave=wave)
(base/'Bohemian-Rhapsody.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
