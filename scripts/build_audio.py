#!/usr/bin/env python3
"""Pre-generates clean, non-clipping Mandarin OGG audio for all words in src/words.js."""
import json, wave, io, os, sys
import numpy as np, soundfile as sf
from piper import PiperVoice

words = json.loads(open("src/words.js", encoding="utf8").read().split("=", 1)[1].rstrip().rstrip(";"))
v = PiperVoice.load("/tmp/voice/zh.onnx")
os.makedirs("public/audio", exist_ok=True)
force = "--force" in sys.argv
created = 0

for h, py, m, l in words:
    out_path = f"public/audio/{h}.ogg"
    if not force and os.path.exists(out_path):
        continue
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        v.synthesize_wav(h, w)
    buf.seek(0)
    data, sr = sf.read(buf, dtype="float64")
    data = data - np.mean(data)
    idx = np.where(np.abs(data) > 0.008)[0]
    if len(idx):
        data = data[max(0, idx[0] - int(sr * 0.02)):min(len(data), idx[-1] + int(sr * 0.05))]
    fade = min(int(sr * 0.015), len(data) // 4)
    if fade > 0:
        ramp = 0.5 * (1 - np.cos(np.linspace(0, np.pi, fade)))
        data[:fade] *= ramp
        data[-fade:] *= ramp[::-1]
    peak = np.abs(data).max()
    if peak > 0:
        data = data * (0.75 / peak)
    data = np.concatenate([np.zeros(int(sr * 0.03)), data, np.zeros(int(sr * 0.06))])
    sf.write(out_path, data.astype(np.float32), sr, format="OGG", subtype="VORBIS")
    created += 1

print(f"Created {created} new audio files; total in public/audio: {len(os.listdir('public/audio'))}")
