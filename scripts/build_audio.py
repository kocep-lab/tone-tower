#!/usr/bin/env python3
"""Pre-generates clean, non-clipping Mandarin OGG audio for all words in web/words.js."""
import json, wave, io, os
import numpy as np, soundfile as sf
from piper import PiperVoice

words = json.loads(open("web/words.js", encoding="utf8").read().split("=", 1)[1].rstrip().rstrip(";"))
v = PiperVoice.load("/tmp/voice/zh.onnx")
os.makedirs("web/audio", exist_ok=True)

for h, py, m, l in words:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        v.synthesize_wav(h, w)
    buf.seek(0)
    data, sr = sf.read(buf, dtype="float64")
    # Remove any DC offset
    data = data - np.mean(data)
    # Trim leading/trailing near-silence while keeping natural breath
    idx = np.where(np.abs(data) > 0.008)[0]
    if len(idx):
        data = data[max(0, idx[0] - int(sr * 0.02)):min(len(data), idx[-1] + int(sr * 0.05))]
    # Smooth 15ms cosine fade-in and fade-out to avoid clicks/pops
    fade = min(int(sr * 0.015), len(data) // 4)
    if fade > 0:
        ramp = 0.5 * (1 - np.cos(np.linspace(0, np.pi, fade)))
        data[:fade] *= ramp
        data[-fade:] *= ramp[::-1]
    # Normalize with headroom (-2.5 dBFS) so Vorbis encoding never clips
    peak = np.abs(data).max()
    if peak > 0:
        data = data * (0.75 / peak)
    # Pad short silence so Android audio buffers don't pop at start/end
    data = np.concatenate([np.zeros(int(sr * 0.03)), data, np.zeros(int(sr * 0.06))])
    sf.write(f"web/audio/{h}.ogg", data.astype(np.float32), sr, format="OGG", subtype="VORBIS")

print("Generated", len(words), "files")
