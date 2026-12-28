"""The film that opens "Our Fabricated Chips" on Home: three flights low over our chips, then six of them side by side at one scale.

    npx tsx films/closeup_export.ts                       the chips as plain shapes, as for the chip pages
    venv/bin/python films/flight.py look  [wide|tall]     a few small frames of every shot, films/out/flight/look-<cut>.jpg
    venv/bin/python films/flight.py wide|tall             all frames, films/out/flight/<cut>-60/, about half an hour each
    venv/bin/python films/flight.py encode                public/films/flight-<cut>.mp4 and .webp
    venv/bin/python films/flight.py rest                  public/films/flight-wide-l.webp, the last picture for sharp screens
    venv/bin/python films/flight.py labels                where the names stand on the last frame, for src/data/films.ts

Same models, metals and lamps as the pictures of the chip pages (closeup.py). True: the plans and, in the last shot, the sizes.
"""
import json
import math
import subprocess
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import closeup as c

OUT = c.ROOT / "films/out/flight"
FPS, FADE = 60, 24  # 60 pictures a second suit every screen: one each at 60 Hz, two each at 120 Hz
SIZE = {"wide": (1920, 816), "tall": (1080, 1350)}
FOV = {"wide": 23, "tall": 34}

# A flight goes from one place to the other at even speed. Place: x to the right, z towards the viewer, in units of a tenth of the die's
# width from its middle; lean from straight above and turn in degrees. Light: parts of the tour, one after the other.
FLIGHTS = [
    {"chip": "dual-band-mimo-radar", "frames": 210, "light": [2, 3], "from": (-1.5, 1.3, 63, 36, 8.0), "to": (1.9, -0.1, 57, 14, 9.4)},
    {"chip": "110-142-ghz-power-amplifier", "frames": 195, "light": [1, 3, 5, 6], "from": (-2.6, 0.1, 64, -38, 8.2), "to": (1.9, 0.0, 58, -16, 9.2)},
    {"chip": "76-82-ghz-vco", "frames": 195, "light": [2, 4, 7], "from": (-1.7, -1.8, 30, 30, 9.6), "to": (-0.4, -0.2, 55, -10, 13.2)},
]
FAMILY = {"frames": 240, "mm": {}, "wide": [("49-63-ghz-fmcw-radar", -1.55, -0.98), ("dual-band-mimo-radar", 1.62, -0.98), ("320-ghz-transmitter", -2.63, 0.88), ("doppler-pmcw-radar", -0.72, 0.76), ("110-142-ghz-power-amplifier", 1.05, 0.8), ("76-82-ghz-vco", 2.5, 0.76)],
          "tall": [("49-63-ghz-fmcw-radar", 0, -2.0), ("dual-band-mimo-radar", -0.62, -0.1), ("76-82-ghz-vco", 1.28, -0.38), ("320-ghz-transmitter", -0.92, 1.78), ("doppler-pmcw-radar", 1.02, 1.3), ("110-142-ghz-power-amplifier", 1.02, 2.5)]}
UNIT = 1.6  # scene units for a millimetre on the last shot's table


def chip_of(slug):
    return json.loads((c.SCENES / f"{slug}.json").read_text())


def millimetres(slug):
    return json.loads((c.PUBLIC / f"{slug}.json").read_text())["mm"]


def forget():
    """Drops what the frame before left behind: its camera, its lamps and its light."""
    for group, names in ((bpy.data.cameras, ("camera",)), (bpy.data.worlds, ("studio",)), (bpy.data.images, ("studio", "light"))):
        for item in [i for i in group if i.name.split(".")[0] in names]:
            group.remove(item)


def stand(a, b, u, cut):
    x, z, lean, turn, distance = (p + (q - p) * u for p, q in zip(a, b))
    return {"x": x, "z": z, "lean": lean, "turn": turn, "distance": distance, "fov": FOV[cut], "middle": {"x": 0.5, "y": 0.52}, "areas": [{"x": x - 1, "z": z - 0.8, "w": 2, "d": 1.6}]}


def flight(shot, cut, frames, size, samples, folder):
    scene, chip = c.new_scene(size, samples), chip_of(shot["chip"])
    c.build(scene, chip)
    c.make_dimmable(chip)
    parts = [c.light_on(chip, chip["stops"]["wide"][i]["areas"]) for i in shot["light"]]
    for n in frames:
        u = n / (shot["frames"] - 1)
        at = min(u * len(parts), len(parts) - 1e-6)
        k, rest = int(at), at - int(at)
        w = max(0.0, (rest - 0.6) / 0.4) if k + 1 < len(parts) else 0.0  # the light moves on during the last part of its stay
        w = w * w * (3 - 2 * w)
        forget()
        c.dim(parts[k] * (1 - w) + parts[min(k + 1, len(parts) - 1)] * w)
        c.aim(scene, chip, stand(shot["from"], shot["to"], u, cut))
        c.render(scene, folder(n))


def family(cut, frames, size, samples, folder):
    """Six dies on one table, each as large as it is beside the others."""
    scene = c.new_scene(size, samples)
    flat = millimetres("dual-band-mimo-radar")[0] / 10 * UNIT  # one thickness for all
    for i, (slug, x, z) in enumerate(FAMILY[cut]):
        before, chip = set(scene.collection.objects), chip_of(slug)
        c.build(scene, chip)
        k = millimetres(slug)[0] / 10 * UNIT
        for ob in set(scene.collection.objects) - before:
            if ob.name.split(".")[0] == "table":
                if i:
                    bpy.data.objects.remove(ob)
                else:
                    ob.location.z = (c.SLAB + 0.01) * (1 - flat)
                continue
            ob.scale = [s * f for s, f in zip(ob.scale, (k, k, flat))]
            ob.location = (ob.location.x * k + x * UNIT, ob.location.y * k - z * UNIT, ob.location.z * flat)
    whole = {"width": 7 * UNIT, "depth": (3.8 if cut == "wide" else 6.4) * UNIT}
    for n in frames:
        u = n / (FAMILY["frames"] - 1)
        u = 1 - (1 - u) ** 2.2  # comes to rest
        forget()
        near, far = ((1.9, -1.0, 64, 34, 9.5), (-0.1, 0.1, 50, 14, 14.8)) if cut == "wide" else ((-0.6, -0.4, 60, 30, 9), (0, 0.5, 42, 9, 17.4))
        s = stand(near, far, u, cut)
        c.aim(scene, whole, {**s, "areas": []})
        c.render(scene, folder(n))
    return scene


def shots():
    return [(s["frames"], lambda *a, s=s: flight(s, *a)) for s in FLIGHTS] + [(FAMILY["frames"], family)]


def look(cut):
    size, tiles = tuple(v // 3 for v in SIZE[cut]), []
    for i, (count, draw) in enumerate(shots()):
        picks = [0, count // 2, count - 1]
        path = lambda n, i=i: OUT / f"look/{cut}-{i}-{n}.png"
        draw(cut, picks, size, 40, path)
        tiles.append([Image.open(path(n)).convert("RGB") for n in picks])
    sheet = Image.new("RGB", (3 * (size[0] + 4), len(tiles) * (size[1] + 4)), (70, 70, 70))
    for r, row in enumerate(tiles):
        for k, t in enumerate(row):
            sheet.paste(t, (k * (size[0] + 4), r * (size[1] + 4)))
    sheet.save(OUT / f"look-{cut}.jpg", quality=88)


def frames(cut):
    for i, (count, draw) in enumerate(shots()):
        path = lambda n, i=i: OUT / f"{cut}-{FPS}/{i}-{n:03d}.png"
        left = [n for n in range(count) if not path(n).exists()]
        if left:
            draw(cut, left, SIZE[cut], 48, path)


def encode():
    """Joins the shots with short cross-fades and writes the film and the picture it rests on."""
    for cut, size in SIZE.items():
        joined, n = OUT / f"{cut}-{FPS}-joined", 0
        joined.mkdir(parents=True, exist_ok=True)
        runs = [[OUT / f"{cut}-{FPS}/{i}-{k:03d}.png" for k in range(count)] for i, (count, _) in enumerate(shots())]
        for i, run in enumerate(runs):
            for k, path in enumerate(run[: len(run) - (FADE if i + 1 < len(runs) else 0)]):
                if i and k < FADE:
                    a, b = Image.open(runs[i - 1][len(runs[i - 1]) - FADE + k]).convert("RGB"), Image.open(path).convert("RGB")
                    Image.blend(a, b, (k + 1) / (FADE + 1)).save(joined / f"{n:04d}.png")
                else:
                    Image.open(path).convert("RGB").save(joined / f"{n:04d}.png")
                n += 1
        target = c.ROOT / f"public/films/flight-{cut}"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", str(joined / "%04d.png"), "-c:v", "libx264", "-preset", "veryslow", "-crf", "30", "-pix_fmt", "yuv420p", "-level:v", "4.2", "-colorspace", "bt709",
                        "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", "-an", f"{target}.mp4"], check=True)
        Image.open(runs[-1][-1]).convert("RGB").resize(size, Image.LANCZOS).save(f"{target}.webp", quality=82, method=6)
        print(cut, n, "frames", round(Path(f"{target}.mp4").stat().st_size / 1e6, 2), "MB")


def rest():
    """The picture the wide film rests on, for sharp screens: twice as many points as it is wide on the page."""
    path = OUT / "rest.png"
    family("wide", [FAMILY["frames"] - 1], (2880, 1224), 160, lambda n: path)
    Image.open(path).convert("RGB").save(c.ROOT / "public/films/flight-wide-l.webp", quality=80, method=6)


def labels():
    from bpy_extras.object_utils import world_to_camera_view
    for cut in SIZE:
        scene = family(cut, [FAMILY["frames"] - 1], tuple(v // 6 for v in SIZE[cut]), 4, lambda n: OUT / "labels.png")
        for slug, x, z in FAMILY[cut]:
            front = Vector((x * UNIT, -(z + millimetres(slug)[1] / 2 + 0.17) * UNIT, 0))
            p = world_to_camera_view(scene, scene.camera, front)
            print(cut, slug, round(100 * p.x, 1), round(100 * (1 - p.y), 1))
        for x in {"wide": (-3.3, -2.3), "tall": (-1.7, -0.7)}[cut]:  # a bar of one millimetre in front of the dies
            p = world_to_camera_view(scene, scene.camera, Vector((x * UNIT, -{"wide": 2.4, "tall": 3.25}[cut] * UNIT, 0)))
            print(cut, "bar", round(100 * p.x, 1), round(100 * (1 - p.y), 1))


if __name__ == "__main__":
    what = sys.argv[1]
    look(sys.argv[2] if len(sys.argv) > 2 else "wide") if what == "look" else encode() if what == "encode" else rest() if what == "rest" else labels() if what == "labels" else frames(what)
