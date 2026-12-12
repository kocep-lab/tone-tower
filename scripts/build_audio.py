import json, sys, wave, io, os, re
import numpy as np, soundfile as sf
from piper import PiperVoice
words=json.loads(open("web/words.js",encoding="utf8").read().split("=",1)[1].rstrip().rstrip(";"))
v=PiperVoice.load("/tmp/voice/zh.onnx")
os.makedirs("web/audio",exist_ok=True)
ok=0
for i,(h,py,m,l) in enumerate(words):
    buf=io.BytesIO()
    with wave.open(buf,"wb") as w: v.synthesize_wav(h,w)
    buf.seek(0); data,sr=sf.read(buf)
    # trim silence
    idx=np.where(np.abs(data)>0.01)[0]
    if len(idx): data=data[max(0,idx[0]-800):idx[-1]+1600]
    sf.write(f"web/audio/{h}.ogg",data,sr,format="OGG",subtype="VORBIS")
    ok+=1
print("done",ok)
