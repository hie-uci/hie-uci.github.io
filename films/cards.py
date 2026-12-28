"""Short films for the research cards on Home.

    venv/bin/python films/cards.py look layout|crystal      a few small frames, films/out/cards/look-<name>.jpg
    venv/bin/python films/cards.py frames layout|crystal    all frames, about 3 min each
    venv/bin/python films/cards.py encode                   public/films/card-<name>.mp4 and .webp, also from the longer films

layout: a two-stage amplifier (amplifier.py) is placed and routed: frames look for their places until they stand mirrored about the axis,
transistors grow finger by finger, windings and wires run along their ways, a signal passes. An example, no chip of ours. crystal: one layer of platinum, sulfur and selenium (PtSSe, as in the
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
import amplifier
import closeup as c

OUT = c.ROOT / "films/out/cards"
FRAMES, FPS, SIZE = 144, 24, (1120, 476)
LAYOUT_FRAMES, LAYOUT_FPS = 480, 60
# The parts of the longer films that suit a card, in seconds: from, to. Frames of the finished films are kept outside the repository.
CUTS = {"radar": ("module", 4.6, 12), "thz": ("sixteen", 1.2, 8.8), "oscillator": ("coil", 3.4, 10)}

ease = lambda t: 1 - (1 - min(1, max(0, t))) ** 3


def camera(scene, whole, x, z, lean, turn, distance, near=False):
    for group, names in ((bpy.data.cameras, ("camera",)), (bpy.data.worlds, ("studio",)), (bpy.data.images, ("studio", "light"))):
        for item in [i for i in group if i.name.split(".")[0] in names]:
            group.remove(item)
    c.aim(scene, whole, {"x": x, "z": z, "lean": lean, "turn": turn, "distance": distance, "fov": 23, "middle": {"x": 0.5, "y": 0.5}, "areas": [{"x": x - 1, "z": z - 0.6, "w": 2, "d": 1.2}] if near else []})


# ---------------------------------------------------------------- an amplifier that is placed and routed
def along(points, share):
    """The first part of a way."""
    if share >= 1:
        return points
    lengths = [math.dist(a, b) for a, b in zip(points, points[1:])]
    left, out = share * sum(lengths), [points[0]]
    for a, b, n in zip(points, points[1:], lengths):
        if left <= n:
            return out + [[a[0] + (b[0] - a[0]) * left / n, a[1] + (b[1] - a[1]) * left / n]]
        out.append(b)
        left -= n
    return out


def ribbon(points, width):
    """The way as a flat strip with mitred corners."""
    sides = ([], [])
    for i, p in enumerate(points):
        a, b = points[max(0, i - 1)], points[min(len(points) - 1, i + 1)]
        u, v = (norm(a, p) if i else norm(p, b)), (norm(p, b) if i + 1 < len(points) else norm(a, p))
        n = (-(u[1] + v[1]), u[0] + v[0])
        size = math.hypot(*n) or 1
        half = width / 2 / max(0.45, (n[0] * -u[1] + n[1] * u[0]) / size)
        sides[0].append([p[0] + n[0] / size * half, p[1] + n[1] / size * half])
        sides[1].append([p[0] - n[0] / size * half, p[1] - n[1] / size * half])
    return sides[1] + sides[0][::-1]


def norm(a, b):
    d = math.dist(a, b) or 1
    return ((b[0] - a[0]) / d, (b[1] - a[1]) / d)


def plan():
    """When every piece comes, in seconds: (piece, start, length)."""
    groups, wires, feed, rails, pads, decaps = amplifier.drawing()
    begin = {"M1u": 1.95, "M1d": 1.95, "T1": 3.1, "L1u": 3.2, "L1d": 3.2, "C1u": 3.5, "C1d": 3.5, "M2u": 3.6, "M2d": 3.6, "T2": 3.9}
    todo = []
    for name, (_, pieces) in groups.items():
        for k, p in enumerate(pieces):
            if p[0] == "line":
                todo.append((p, begin[name] + 0.25 * k, 1.25))
            else:  # fingers from left to right, what joins them afterwards
                todo.append((p, begin[name] + (1.1 if name[0] == "M" else 0.4) * (k / len(pieces)), 0.3))
    lower = [p for p in wires if p[1] == "gold"]
    upper = [p for p in wires if p[1] != "gold"]
    todo += [(p, 4.3 + 0.22 * (k // 2), 0.7) for k, p in enumerate(upper)] + [(p, 5.0 + 0.1 * k, 0.6) for k, p in enumerate(lower)]
    todo += [(p, 4.9, 0.9) for p in rails] + [(p, 5.2 + 0.05 * k, 0.3) for k, p in enumerate(pads)] + [(p, 5.5, 0.5) for p in feed]
    todo += [(p, 4.6 + 0.9 * k / len(decaps), 0.25) for k, p in enumerate(decaps)]
    return groups, begin, todo


VIEWS = [(0, 0.1, 0.1, 47, -15, 14.6), (1.5, -0.7, 0.05, 50, -20, 12.4), (2.5, -2.2, -0.02, 54, -30, 5.3), (3.3, -1.7, 0, 55, -27, 6.4), (5.4, -0.3, 0.05, 51, -15, 12.6), (8, -0.42, 0.1, 49, -10, 13.3)]


def view(t):
    """The camera's way through its views without a stop."""
    k = next((i for i in range(len(VIEWS) - 2) if t < VIEWS[i + 1][0]), len(VIEWS) - 2)
    a, b = VIEWS[k], VIEWS[k + 1]
    span, u = b[0] - a[0], (t - a[0]) / (b[0] - a[0])
    slope = lambda i, c: 0 if i in (0, len(VIEWS) - 1) else (VIEWS[i + 1][c] - VIEWS[i - 1][c]) / (VIEWS[i + 1][0] - VIEWS[i - 1][0])
    h = (2 * u**3 - 3 * u**2 + 1, u**3 - 2 * u**2 + u, 3 * u**2 - 2 * u**3, u**3 - u**2)
    return [h[0] * a[c] + h[1] * span * slope(k, c) + h[2] * b[c] + h[3] * span * slope(k + 1, c) for c in range(1, 6)]


def layout(frames, size, samples, folder):
    scene = c.new_scene(size, samples)
    groups, begin, todo = plan()
    clear = [groups[n][0] for n in ("T1", "T2", "L1u", "L1d")]
    cut = [[[x0, y0], [x0, y1], [x1, y1], [x1, y0]] for x0, y0, x1, y1 in clear]
    whole = {"width": 13.2, "depth": 5.9, "bare": "#6f5f70", "field": "#846977", "plates": [[[[-6.5, -2.85], [6.5, -2.85], [6.5, 2.85], [-6.5, 2.85]], *cut]], "windows": {"colour": "#aac28b", "items": [[r[::-1]] for r in cut]}, "wires": [], "solids": []}
    c.build_metals = lambda *a: None  # the pieces are made below, each in its own time
    c.build(scene, whole)
    mats = {"copper": c.metal("copper", (0.60, 0.215, 0.10), 0.13, speck=(22, 0.27, 0.36, 0.62)), "gold": c.metal("gold", (0.78, 0.47, 0.13), 0.12), "aluminium": c.metal("aluminium", (0.46, 0.445, 0.42), 0.20, 0.35, 70, (48, 0.33, 0.42, 0.5)),
            "dark": c.metal("dark", (0.045, 0.055, 0.095), 0.18, 0.3), "gate": c.metal("gate", (0.42, 0.05, 0.035), 0.26, 0.2), "active": c.metal("active", (0.03, 0.20, 0.17), 0.3, 0.2)}
    made = []
    for (kind, metal, base, thick, data), start, length in todo:
        ob = c.add(scene, bpy.data.curves.new("empty", "CURVE"), "piece", mats[metal])
        ob.location.z = base + thick / 2
        made.append([ob, kind, thick, data, start, length, -1.0, mats[metal]])
    c.make_dimmable(whole)
    glow = bpy.data.materials.new("frame")
    glow.use_nodes = True
    node = glow.node_tree.nodes["Principled BSDF"]
    node.inputs["Base Color"].default_value = (0, 0, 0, 1)
    node.inputs["Emission Color"].default_value = (0.16, 0.55, 1.0, 1)
    node.inputs["Emission Strength"].default_value = 2.6
    marks, dice = [], random.Random(7)
    field = next(m for m in bpy.data.materials if m.name.split(".")[0] == "field")
    covers = []  # the open zones under the coils are uncovered once the places are settled
    for x0, y0, x1, y1 in clear:
        w, h = (x1 - x0) / 2 + 0.01, (y1 - y0) / 2 + 0.01
        ob = c.add(scene, c.outline([[[-w, -h], [w, -h], [w, h], [-w, h]]], 0.003), "cover", field)
        ob.location = ((x0 + x1) / 2, (y0 + y1) / 2, 0.0125)
        covers.append(ob)
    for name, ((x0, y0, x1, y1), _) in groups.items():
        w, h, e = (x1 - x0) / 2, (y1 - y0) / 2, 0.022
        ob = c.add(scene, c.outline([[[-w, -h], [w, -h], [w, h], [-w, h]], [[-w + e, -h + e], [-w + e, h - e], [w - e, h - e], [w - e, -h + e]]], 0.012), "frame", glow)
        home = ((x0 + x1) / 2, (y0 + y1) / 2)
        tries = [(max(-5.2, min(5.2, home[0] + dice.uniform(-2.6, 2.6))), dice.uniform(-1.7, 1.7), dice.choice((0, 90, 180)) + dice.uniform(-25, 25)), (max(-5.2, min(5.2, home[0] + dice.uniform(-1.1, 1.1))), max(-1.9, min(1.9, home[1] + dice.uniform(-0.8, 0.8))), dice.uniform(-14, 14)), (*home, 0)]
        marks.append((ob, tries, dice.uniform(0, 0.12), begin[name] + (1.5 if name[0] in "MLT" else 0.8)))
    xs = np.linspace(-6.6, 6.6, 900)
    for n in frames:
        t = n / LAYOUT_FPS
        for ob, tries, late, gone in marks:
            a, b, u = (tries[0], tries[1], soft((t - 0.15 - late) / 0.55)) if t < 0.78 + late else (tries[1], tries[2], soft((t - 0.78 - late) / 0.6))
            x, y, turn = (p + (q - p) * u for p, q in zip(a, b))
            ob.location, ob.rotation_euler, ob.hide_render = (x, y, 0.03), (0, 0, math.radians(turn)), t > gone
        for k, ob in enumerate(covers):
            u = 1 - soft((t - 1.5 - 0.06 * k) / 0.45)
            ob.scale, ob.hide_render = (max(0.001, u), max(0.001, u), 1), u <= 0
        for item in made:
            ob, kind, thick, data, start, length, shown, mat = item
            u = soft((t - start) / length)
            ob.hide_render = u <= 0
            if u <= 0 or u == shown:
                continue
            if kind == "line":
                points, width = data
                new = c.outline([ribbon(along(points, u), width)], thick / 2, min(0.014, 0.32 * thick))
            elif shown < 0:
                new = c.outline(data, thick / 2, min(0.006, 0.2 * thick))
            else:
                new = None
            if new:
                old, ob.data = ob.data, new
                new.materials.append(mat)
                bpy.data.curves.remove(old)
            if kind == "flat":
                ob.scale.z = max(0.02, u)
            item[6] = u
        front = -7.2 + 15.5 * max(0, (t - 6.1) / 1.4)
        lit = 0.16 + 0.58 * soft((t - 1.35) / 2.4) + 2.1 * np.exp(-(((xs - front) / 0.75) ** 2)) * (t > 6.1) + 0.3 * soft((t - 6.4) / 1.3)
        x, z, lean, turn, distance = view(t)
        for group, names in ((bpy.data.cameras, ("camera",)), (bpy.data.worlds, ("studio",)), (bpy.data.images, ("studio", "light"))):
            for old in [k for k in group if k.name.split(".")[0] in names]:
                group.remove(old)
        c.aim(scene, whole, {"x": x, "z": z, "lean": lean, "turn": turn, "distance": distance, "fov": 23, "middle": {"x": 0.5, "y": 0.5}, "areas": [{"x": x - 1, "z": z - 0.15 * distance, "w": 2, "d": 0.3 * distance}]})
        c.dim(np.repeat(lit[None, :], 60, axis=0))
        c.render(scene, folder(n))


def soft(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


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
    size, picks, path = tuple(v // 2 for v in SIZE), [10, 60, 95, 140, 175, 220, 270, 320, 370, 410, 440, 479] if name == "layout" else [0, 24, 48, 72, 96, 120, 143], lambda n: OUT / f"look/{name}-{n}.png"
    FILMS[name](picks, size, 40, path)
    sheet = Image.new("RGB", (4 * (size[0] + 4), math.ceil(len(picks) / 4) * (size[1] + 4)), (70, 70, 70))
    for k, n in enumerate(picks):
        sheet.paste(Image.open(path(n)).convert("RGB"), ((k % 4) * (size[0] + 4), (k // 4) * (size[1] + 4)))
    sheet.save(OUT / f"look-{name}.jpg", quality=88)


def encode():
    """Every film gets 60 pictures a second; one drawn at 24 repeats some. Two slower films in sight make Chrome slow the whole page to 30."""
    kept = Path.home() / "scratch/hie-lab-films"
    jobs = {"layout": (OUT / "layout", 0, LAYOUT_FRAMES - 1), "crystal": (OUT / "crystal", 0, FRAMES - 1)} | {name: (kept / f"{film}-wide", round(a * FPS), round(b * FPS) - 1) for name, (film, a, b) in CUTS.items()}
    for name, (folder, first, last) in jobs.items():
        if sys.argv[2:] and name not in sys.argv[2:]:
            continue
        target = c.ROOT / f"public/films/card-{name}"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(LAYOUT_FPS if name == "layout" else FPS), "-start_number", str(first), "-i", str(folder / "%04d.png"), "-vf", f"trim=end_frame={last - first + 1},scale={SIZE[0]}:{SIZE[1]}:flags=lanczos,fps={LAYOUT_FPS}", "-c:v", "libx264",
                        "-preset", "veryslow", "-crf", "28" if name == "layout" else "25", "-pix_fmt", "yuv420p", "-level:v", "4.2", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", "-an", f"{target}.mp4"], check=True)
        Image.open(folder / f"{last:04d}.png").convert("RGB").resize(SIZE, Image.LANCZOS).save(f"{target}.webp", quality=80, method=6)
        print(name, last - first + 1, "frames", round(Path(f"{target}.mp4").stat().st_size / 1e3), "kB")


if __name__ == "__main__":
    what, name = sys.argv[1], (sys.argv[2:] or [""])[0]
    if what == "encode":
        encode()
    elif what == "look":
        look(name)
    else:
        count, part = (LAYOUT_FRAMES if name == "layout" else FRAMES), sys.argv[3:] or ["0", "1"]
        left = [n for n in range(count) if n % int(part[1]) == int(part[0]) and not (OUT / f"{name}/{n:04d}.png").exists()]
        FILMS[name](left, SIZE, 64, lambda n: OUT / f"{name}/{n:04d}.png")
