"""Store neural note, onset and contour evidence for each separated instrument."""
from pathlib import Path
import subprocess, sys, hashlib
import numpy as np
import onnxruntime as rt
base = Path(__file__).resolve().parents[1]
cache=Path(sys.argv[2]);cache.mkdir(exist_ok=True,parents=True)
model=Path(sys.argv[1])
assert hashlib.sha256(model.read_bytes()).hexdigest() == '2c3c1d144bfa61ad236e92e169c13535c880469a12a047d4e73451f2c059a0ec'
opts=rt.SessionOptions()
opts.intra_op_num_threads=2
opts.inter_op_num_threads=1
net=rt.InferenceSession(str(model),opts, providers=['CPUExecutionProvider'])
print([i.name for i in net.get_outputs()],flush=True)
def audio(name):
    return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(base/'audio'/(name+'.mp3')),'-ar','22050','-ac','2','-f','f32le','-']),'f').reshape(-1,2)
for inst in (sys.argv[3:] or ['vocals','guitar','bass','piano','other','left','right','side']):
    lr=audio('vocals' if inst in ('left','right','side') else inst)
    a={'left':lr[:,0],'right':lr[:,1],'side':(lr[:,0]-lr[:,1])*.5}.get(inst,lr.mean(1))
    frames=np.lib.stride_tricks.sliding_window_view(np.pad(a,(3840,43844)),43844)[::142*256]
    preds=[net.run(None, {net.get_inputs()[0].name:np.ascontiguousarray(frames[i:i+6,:,None])}) for i in range(0,len(frames),6)]
    arrays=[np.concatenate(z)[:,15:-15].reshape(-1,z[0].shape[-1])[:len(a)//256] for z in zip(*preds)]
    print(inst,[(x.shape,round(float(x.mean()),4),np.percentile(x.max(axis=1),[50,75,95,99])) for x in arrays],flush=True)
    np.savez(cache/(inst+'.npz'),**{out.name.split(':')[-1]:v for out,v in zip(net.get_outputs(),arrays)})
