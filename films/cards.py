"""Short films for the research cards on Home.

    venv/bin/python films/cards.py look layout|crystal      a few small frames, films/out/cards/look-<name>.jpg
    venv/bin/python films/cards.py frames layout|crystal    all frames, about 3 min each
    venv/bin/python films/cards.py encode                   public/films/card-<name>.mp4 and .webp, also from the longer films

layout: a circuit drawing puts itself together: one coil tries three sizes, the other pieces take their places, a signal runs through. An
illustration of what our AI work is about; no chip of ours. crystal: one layer of platinum, sulfur and selenium (PtSSe, as in the
device papers), with the positions of the atoms in the real proportions; the blue light stands for an electron on its way.
"""
import math
import random
import subprocess
import sys
from pathlib import Path

import bpy
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import closeup as c

OUT = c.ROOT / "films/out/cards"
FRAMES, FPS, SIZE = 144, 24, (1120, 476)
# The parts of the longer films that suit a card, in seconds: from, to. Frames of the finished films are kept outside the repository.
CUTS = {"radar": ("module", 4.6, 12), "thz": ("sixteen", 1.2, 8.8), "oscillator": ("coil", 3.4, 10)}

ease = lambda t: 1 - (1 - min(1, max(0, t))) ** 3


def camera(scene, whole, x, z, lean, turn, distance, near=False):
    for group, names in ((bpy.data.cameras, ("camera",)), (bpy.data.worlds, ("studio",)), (bpy.data.images, ("studio", "light"))):
        for item in [i for i in group if i.name.split(".")[0] in names]:
            group.remove(item)
    c.aim(scene, whole, {"x": x, "z": z, "lean": lean, "turn": turn, "distance": distance, "fov": 23, "middle": {"x": 0.5, "y": 0.5}, "areas": [{"x": x - 1, "z": z - 0.6, "w": 2, "d": 1.2}] if near else []})


# ---------------------------------------------------------------- a layout that puts itself together
def octagon(x, y, r):
    return [[x + r * math.cos(math.pi / 8 + k * math.pi / 4), y + r * math.sin(math.pi / 8 + k * math.pi / 4)] for k in range(8)]


def box(x, y, w, h):
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]


def pieces():
    """(metal, rings, base, thickness, moment it lands, grows along x)"""
    out = []
    for i, x in enumerate((-3.5, -0.3, 2.9)):  # three coils of two turns
        for k, r in enumerate((0.98, 0.66)):
            out.append(("copper", [octagon(x, 0, r), octagon(x, 0, r - 0.17)], 0.1, 0.1, 0.10 + 0.16 * i + 0.03 * k, False))
    for i, x in enumerate((-2.12, 1.08)):  # two pairs of transistors
        for side in (-1, 1):
            for k in range(6):
                out.append(("aluminium", [box(x + 0.09 * k, side * 0.42 - 0.2, 0.05, 0.4)], 0.015, 0.1, 0.30 + 0.16 * i + 0.012 * k, False))
            for k in range(9):
                out.append(("dark", [box(x - 0.35 + 0.13 * k, side * 1.32 - 0.24, 0.07, 0.48)], 0.015, 0.1, 0.50 + 0.10 * i + 0.008 * k, False))
    for a, b, t in ((-2.62, -2.14, 0.34), (-1.58, -1.18, 0.40), (0.58, 1.06, 0.50), (1.62, 2.02, 0.56), (-5.2, -4.4, 0.60), (3.8, 4.6, 0.62)):
        for side in (-1, 1):
            out.append(("copper", [box(a, side * 0.42 - 0.05, b - a, 0.1)], 0.1, 0.1, t, True))
    for side in (-1, 1):
        out.append(("gold", [box(-5.6, side * 1.86 - 0.09, 10.6, 0.18)], 0.1, 0.1, 0.62, True))
        out.append(("aluminium", [box(-5.75, side * 0.62 - 0.34, 0.68, 0.68)], 0.1, 0.17, 0.66, False))
        out.append(("aluminium", [box(4.5, side * 0.62 - 0.34, 0.68, 0.68)], 0.1, 0.17, 0.70, False))
    return out


def layout(frames, size, samples, folder):
    scene, whole = c.new_scene(size, samples), {"width": 12.4, "depth": 5.2, "bare": "#54627f", "field": "#54627f", "plates": [], "wires": [], "solids": []}
    mats = {"copper": c.metal("copper", (0.60, 0.215, 0.10), 0.13, speck=(22, 0.27, 0.36, 0.62)), "gold": c.metal("gold", (0.78, 0.47, 0.13), 0.12), "aluminium": c.metal("aluminium", (0.46, 0.445, 0.42), 0.20, 0.35, 70, (48, 0.33, 0.42, 0.5)), "dark": c.metal("dark", (0.045, 0.055, 0.095), 0.18, 0.3)}
    c.build_metals = lambda *a: None  # the pieces are made below, each one free to move
    c.build(scene, whole)
    made = []
    for metal, rings, base, thick, land, grows in pieces():
        left = min(p[0] for p in rings[0])
        middle = 0 if grows else sum(p[0] for p in rings[0]) / len(rings[0])
        at = left if grows else middle
        ob = c.add(scene, c.outline([[[x - at, y] for x, y in r] for r in rings], thick / 2, min(0.014, 0.32 * thick)), "piece", mats[metal])
        ob.location = (at, 0, base + thick / 2)
        made.append((ob, base + thick / 2, land, grows))
    c.make_dimmable(whole)
    trial = [(0.10, 0.62), (0.22, 1.18), (0.34, 0.84), (0.44, 1.0)]  # when the middle coil has which size
    xs = np.linspace(-6.2, 6.2, 900)
    for n in frames:
        u = n / (FRAMES - 1) * 1.28  # after 1 all pieces lie, then the signal runs through
        for i, (ob, z, land, grows) in enumerate(made):
            t = (u - land + 0.12) / 0.14
            ob.hide_render = t <= 0
            if grows:
                ob.scale = (max(0.001, ease(t)), 1, 1)
            else:
                ob.location.z = z + 2.6 * (1 - ease(t))
            if i in (2, 3):  # the middle coil shows itself early and tries sizes
                ob.hide_render = u < 0.04
                ob.location.z = z
                size_now = next((mixed(trial[k], trial[k + 1], u) for k in range(3) if trial[k][0] <= u < trial[k + 1][0]), trial[0][1] if u < trial[0][0] else 1.0)
                ob.scale = (size_now, size_now, 1)
        front = -7 + 15 * max(0, (u - 0.86) / 0.42)
        lit = 0.62 + 0.85 * np.exp(-(((xs - front) / 1.1) ** 2)) * (1 if u > 0.86 else 0) + 0.3 * ease((u - 0.9) / 0.3)
        whole_u = n / (FRAMES - 1)
        camera(scene, whole, -0.5 + 0.5 * whole_u, 0.1, 57 - 8 * whole_u, -26 + 18 * whole_u, 14.6 - 0.8 * whole_u)
        c.dim(np.repeat(lit[None, :], 60, axis=0))
        c.render(scene, folder(n))


def mixed(a, b, u):
    t = min(1, max(0, (u - a[0]) / (b[0] - a[0]) * 1.8))
    return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t)


# ---------------------------------------------------------------- one layer of PtSSe
def crystal(frames, size, samples, folder):
    scene, whole = c.new_scene(size, samples), {"width": 12, "depth": 6}
    ball = {}
    for name, colour, rough, r in (("platinum", (0.30, 0.36, 0.46), 0.22, 0.25), ("sulfur", (0.80, 0.52, 0.10), 0.26, 0.19), ("selenium", (0.62, 0.20, 0.07), 0.24, 0.21)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=20, radius=r)
        ob = bpy.context.object
        ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
        ob.data.materials.append(c.metal(name, colour, rough, 0.1))
        ball[name] = ob.data
        bpy.data.objects.remove(ob)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.038, depth=1)
    stick = bpy.context.object.data
    bpy.data.objects.remove(bpy.context.object)
    stick.materials.append(c.metal("bond", (0.16, 0.18, 0.22), 0.3, 0.1))
    put = lambda mesh, at: scene.collection.objects.link(ob := bpy.data.objects.new("atom", mesh)) or setattr(ob, "location", at) or ob
    a1, a2, up, down = np.array([1, 0, 0]), np.array([0.5, math.sqrt(3) / 2, 0]), 0.336, 0.363  # heights over the distance of two platinum atoms
    s0, e0 = (a1 + a2) / 3 + [0, 0, up], -(a1 + a2) / 3 - [0, 0, down]
    from mathutils import Vector
    for i in range(-14, 15):
        for j in range(-8, 9):
            p = i * a1 + j * a2 - a1 * round(j / 2)
            put(ball["platinum"], p)
            put(ball["sulfur"], p + s0)
            put(ball["selenium"], p + e0)
            for t in (s0, s0 - a1, s0 - a2, e0, e0 + a1, e0 + a2):
                rod = put(stick, p + t / 2)
                rod.scale = (1, 1, float(np.linalg.norm(t)))
                rod.rotation_mode, rod.rotation_quaternion = "QUATERNION", Vector(t).to_track_quat("Z", "Y")
    table, _ = c.material("table", **{"Base Color": (0.0015, 0.002, 0.003, 1), "Roughness": 0.22, "Specular IOR Level": 0.12})
    plane = bpy.data.meshes.new("table")
    plane.from_pydata([(-60, -60, -1.5), (60, -60, -1.5), (60, 60, -1.5), (-60, 60, -1.5)], [], [(0, 1, 2, 3)])
    c.add(scene, plane, "table", table)
    glow = bpy.data.lights.new("electron", "POINT")
    glow.color, glow.shadow_soft_size = (0.06, 0.36, 1.0), 0.16
    spark = bpy.data.objects.new("electron", glow)
    scene.collection.objects.link(spark)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=0.085)
    seen = bpy.context.object
    shine = bpy.data.materials.new("shine")
    shine.use_nodes = True
    shine.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (0.12, 0.45, 1.0, 1)
    shine.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 7
    seen.data.materials.append(shine)
    seen.visible_shadow = False
    for n in frames:
        u = n / (FRAMES - 1)
        way = ease(u * 1.15) * 0.35 + u * 0.65
        spark.location = seen.location = (-5.6 + 6.2 * way, 0.29 + 0.12 * math.sin(7 * u), 0.62)
        glow.energy = 420
        camera(scene, whole, -0.9 + 1.0 * u, 0.0, 66 - 8 * u, -34 + 20 * u, 7.6, near=True)
        next(k for k in scene.world.node_tree.nodes if k.type == "BACKGROUND").inputs[1].default_value = 0.16 + 0.1 * u
        c.render(scene, folder(n))


FILMS = {"layout": layout, "crystal": crystal}


def look(name):
    random.seed(1)
    size, picks, path = tuple(v // 2 for v in SIZE), [0, 24, 48, 72, 96, 120, 143], lambda n: OUT / f"look/{name}-{n}.png"
    FILMS[name](picks, size, 40, path)
    sheet = Image.new("RGB", (4 * (size[0] + 4), 2 * (size[1] + 4)), (70, 70, 70))
    for k, n in enumerate(picks):
        sheet.paste(Image.open(path(n)).convert("RGB"), ((k % 4) * (size[0] + 4), (k // 4) * (size[1] + 4)))
    sheet.save(OUT / f"look-{name}.jpg", quality=88)


def encode():
    kept = Path.home() / "scratch/hie-lab-films"
    jobs = {name: (OUT / name, 0, FRAMES - 1) for name in FILMS} | {name: (kept / f"{film}-wide", round(a * FPS), round(b * FPS) - 1) for name, (film, a, b) in CUTS.items()}
    for name, (folder, first, last) in jobs.items():
        target = c.ROOT / f"public/films/card-{name}"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-start_number", str(first), "-i", str(folder / "%04d.png"), "-frames:v", str(last - first + 1), "-vf", f"scale={SIZE[0]}:{SIZE[1]}:flags=lanczos", "-c:v", "libx264",
                        "-preset", "veryslow", "-crf", "25", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", "-an", f"{target}.mp4"], check=True)
        Image.open(folder / f"{last:04d}.png").convert("RGB").resize(SIZE, Image.LANCZOS).save(f"{target}.webp", quality=80, method=6)
        print(name, last - first + 1, "frames", round(Path(f"{target}.mp4").stat().st_size / 1e3), "kB")


if __name__ == "__main__":
    what, name = sys.argv[1], (sys.argv[2:] or [""])[0]
    if what == "encode":
        encode()
    elif what == "look":
        look(name)
    else:
        left = [n for n in range(FRAMES) if not (OUT / f"{name}/{n:04d}.png").exists()]
        FILMS[name](left, SIZE, 64, lambda n: OUT / f"{name}/{n:04d}.png")
