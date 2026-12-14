from pathlib import Path
from fractions import Fraction
import hashlib
import subprocess
import torch
import numpy as np
from demucs.htdemucs import HTDemucs
from demucs.states import load_model
from demucs.apply import apply_model
import sys

base = Path(__file__).resolve().parents[1]
weights = Path(sys.argv[1])
assert hashlib.sha256(weights.read_bytes()).hexdigest() == "34c22ccb381c6f9fdbf324f04e1e2fe21aaaf293f5ded163a162697ff9a02ddd"
torch.set_num_threads(2)
with torch.serialization.safe_globals([HTDemucs, Fraction]):
    package = torch.load(weights, map_location='cpu', weights_only=True)
model = load_model(package).eval()
print(model.sources, model.segment, flush=True)
raw = subprocess.check_output(['ffmpeg','-v','error','-i',str(base/'Bohemian-Rhapsody.mp3'),'-ar','44100','-ac','2','-f','f32le','-'])
signal = torch.from_numpy(np.frombuffer(raw,'f').copy().reshape(-1,2).T)
ref = signal.mean(0)
with torch.inference_mode():
    stems = apply_model(model, ((signal-ref.mean())/ref.std())[None], shifts=0, overlap=.25, progress=True, num_workers=0)[0]
    stems *= ref.std()
# Short piano staccato at the start of the opera was routed to the guitar.
# Move this passage back with a 20 ms crossfade, preserving the stereo sum.
g,p=[model.sources.index(k) for k in ['guitar','piano']]
i,j=round(184.96*44100),round(194.34*44100)
fade=torch.ones(j-i)
fade[:882]=torch.linspace(0,1,882)
fade[-882:]=fade[:882].flip(0)
stems=stems.clone()
move=stems[g,:,i:j]*fade
stems[p,:,i:j]+=move
stems[g,:,i:j]-=move
(base/'audio').mkdir(exist_ok=True)
for name, stem in zip(model.sources,stems):
    speed='112k' if name in ('vocals','guitar','drums','piano') else '96k'
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar','44100','-ac','2','-i','-','-b:a',speed,str(base/'audio'/f'{name}.mp3')], input=stem.T.contiguous().numpy().tobytes(), check=True)
