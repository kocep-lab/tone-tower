#!/usr/bin/env python3
"""Pre-generates studio-grade Mandarin MP3 audio using Microsoft Neural voices (edge-tts).

Generates two voice packs for all words in src/words.js:
  - public/audio/male/<hanzi>.mp3   (zh-CN-YunyangNeural — deep, clear male news voice)
  - public/audio/female/<hanzi>.mp3 (zh-CN-XiaoxiaoNeural — warm, clear female voice)
"""
import asyncio
import json
import os
import sys
import edge_tts

VOICES = {
    "male": "zh-CN-YunyangNeural",
    "female": "zh-CN-XiaoxiaoNeural",
}
RATE = "-12%"  # Slightly slower and clearer for learners
CONCURRENCY = 12


async def synth_one(sem, word, voice_id, out_path):
    async with sem:
        for attempt in range(4):
            try:
                comm = edge_tts.Communicate(word, voice_id, rate=RATE)
                await comm.save(out_path)
                if os.path.exists(out_path) and os.path.getsize(out_path) > 500:
                    return True
            except Exception as e:
                if attempt == 3:
                    print(f"FAILED {voice_id} {word}: {e}", file=sys.stderr)
                    return False
                await asyncio.sleep(0.6 * (attempt + 1))
        return False


async def main():
    force = "--force" in sys.argv
    words = json.loads(
        open("src/words.js", encoding="utf8").read().split("=", 1)[1].rstrip().rstrip(";")
    )
    sem = asyncio.Semaphore(CONCURRENCY)
    tasks = []
    for key, voice_id in VOICES.items():
        out_dir = f"public/audio/{key}"
        os.makedirs(out_dir, exist_ok=True)
        for h, _py, _m, _l in words:
            out_path = f"{out_dir}/{h}.mp3"
            if not force and os.path.exists(out_path) and os.path.getsize(out_path) > 500:
                continue
            tasks.append(synth_one(sem, h, voice_id, out_path))

    if not tasks:
        print("All audio files already present.")
        return

    print(f"Generating {len(tasks)} neural MP3 clips...")
    results = await asyncio.gather(*tasks)
    ok = sum(1 for r in results if r)
    failed = len(results) - ok
    print(f"Done: {ok} succeeded, {failed} failed.")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
