from PIL import Image

sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
src = Image.open("public/icon-512.png")
for d, n in sizes.items():
    im = src.resize((n, n), Image.Resampling.LANCZOS)
    for f in ("ic_launcher.png", "ic_launcher_round.png", "ic_launcher_foreground.png"):
        im.save(f"android/app/src/main/res/mipmap-{d}/{f}")
