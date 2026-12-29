"""Film "layout", for the research card on design with machine learning: a circuit places and routes itself in front of the lens, and then
it is used: a weak signal comes in on the left and is stronger after every stage.

Subject: the two-stage differential amplifier of amplifier.py, a made-up example (no chip of ours, no process), drawn the way such circuits
are. Frames of light look for the place of each part. Then the parts grow there: windings and wires along their ways, transistors finger by
finger, always both halves at once. 1 film unit = a thirteenth of the chip.
True: the order of the parts, the symmetry, that the two halves of the signal swing against each other, and where it grows: in the transistors.
By eye: every size, the colours, the light, how much stronger the signal gets, and its wavelength, which is far longer than such a chip.
Camera: one take. It starts low beside the first winding, follows the signal's way while the circuit grows ahead of it, then climbs
backwards until the whole amplifier lies in the picture.
"""

import math
import random

import amplifier
import bpy
import kit
import numpy as np
from amplifier import DEVICE, LOW, TOP, S
from kit import FPS, SKY, Graph, grains, guide, mix, only, path, plate, quads, smooth
from scipy.spatial import cKDTree

NAME, SECONDS = "layout", 8.4
WIDTH, DEPTH, THICK = 13.2, 5.9, 0.8
UP = 1.35  # all heights of the drawing times this
BLUE = (0.03, 0.30, 1.0)
T1, T2, R1, R2, R3, R4 = -4.12, 2.86, 0.86, 0.66, 0.98, 0.76  # as in amplifier.drawing
M1, M2 = (-2.72, -1.866), (0.22, 1.402)  # the two pairs of transistors, from x to x
GATE1, GATE2 = 0.8525, 0.9725  # and the height of their gate bars


# ---------------------------------------------------------------- when every part comes
BEGIN = {"T1": -0.9, "M1u": 1.0, "M1d": 1.0, "L1u": 1.7, "L1d": 1.7, "C1u": 2.2, "C1d": 2.2, "M2u": 2.45, "M2d": 2.45, "T2": 3.2}
SETTLED = {"M1u": 0.75, "M1d": 0.75, "L1u": 1.25, "L1d": 1.25, "C1u": 1.45, "C1d": 1.45, "M2u": 1.75, "M2d": 1.75, "T2": 2.3}


def plan():
    """Every piece with its start and the time it takes, in seconds."""
    groups, wires, feed, rails, pads, decaps = amplifier.drawing()
    todo = []
    for name, (_, pieces) in groups.items():
        for k, piece in enumerate(pieces):
            if piece[0] == "line":
                todo.append((piece, BEGIN[name] + 0.45 * k, 1.5))
            else:  # fingers from left to right, what joins them afterwards
                todo.append((piece, BEGIN[name] + (1.0 if name[0] == "M" else 0.35) * k / len(pieces), 0.35))
    for piece in wires:
        x = min(p[0] for p in piece[4][0])
        under = piece[1] == "gold"
        todo.append((piece, float(np.interp(x, (-4.1, -2.0, 0, 1.4), (1.0, 2.1, 2.7, 3.2))) + 0.9 * under, 0.8))
    todo += [(piece, 3.3, 1.3) for piece in rails]
    todo += [(("flat", "pad", *piece[2:]), 4.1 + 0.05 * k, 0.4) for k, piece in enumerate(pads)] + [(piece, 4.2, 0.6) for piece in feed]
    todo += [(piece, 3.3 + 1.1 * k / len(decaps), 0.35) for k, piece in enumerate(decaps)]
    todo += [(piece, float(np.interp(piece[4][0][0][0], (-4.1, -2.0, 0, 1.4), (1.1, 2.1, 2.8, 3.2))), 0.3) for piece in posts()]
    return groups, todo


def posts():
    """Where a wire changes its level: a block of metal between the two."""
    out = []
    for low, places in ((LOW, [(T1 + 1.02, S), (T2 + R3 * 0.92, 0)]), (DEVICE, [(M1[0] + 0.03, GATE1), (M2[0] + 0.03, GATE2)]), ((0.066, 0.045), [(M1[1] - 0.04, S), (M2[1] - 0.04, S)])):
        for x, y in places:
            for side in (1, -1) if y else (1,):
                ring = amplifier.rect(x - 0.035, side * y - 0.035, x + 0.035, side * y + 0.035)
                out.append(("flat", "copper", low[0] + low[1], TOP[0] - low[0] - low[1], [ring]))
    return out


# ---------------------------------------------------------------- the pieces
def materials(film):
    out = {}
    for name, colour, rough in (
        ("copper", (0.90, 0.40, 0.20), 0.15),
        ("gold", (0.96, 0.62, 0.24), 0.14),
        ("aluminium", (0.66, 0.65, 0.64), 0.17), ("pad", (0.62, 0.56, 0.47), 0.19),
        ("gate", (0.62, 0.06, 0.05), 0.20),
        ("active", (0.04, 0.26, 0.24), 0.22),
        ("dark", (0.12, 0.15, 0.26), 0.20),
        ("fill", (0.17, 0.20, 0.32), 0.24),
        ("floor", (0.07, 0.08, 0.22), 0.09),
        ("silicon", (0.10, 0.11, 0.15), 0.30),
    ):
        out[name] = film.metal(name, colour, rough)
        grains(out[name], 0.035, 0.022, 0.02)
    return out


def along(points, share):
    """The first part of a way."""
    points = np.asarray(points, float)
    far = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(points, axis=0).T))])
    end = share * far[-1]
    k = int(np.searchsorted(far, end))
    if share >= 1 or k >= len(points):
        return points
    return np.vstack([points[:k], [np.interp(end, far, points[:, 0]), np.interp(end, far, points[:, 1])]])


def ribbon(points, width):
    """The way as a flat strip with mitred corners."""
    keep = np.concatenate([[True], np.hypot(*np.diff(points, axis=0).T) > 1e-5])
    p = points[keep]
    step = np.diff(p, axis=0) / np.hypot(*np.diff(p, axis=0).T)[:, None]
    normal = np.column_stack([-step[:, 1], step[:, 0]])
    before, after = np.vstack([normal[:1], normal]), np.vstack([normal, normal[-1:]])
    middle = before + after
    middle /= np.linalg.norm(middle, axis=1)[:, None]
    out = middle * (width / 2 / np.maximum(0.45, (middle * before).sum(1)))[:, None]
    return np.vstack([p - out, (p + out)[::-1]])


def lay(curve, ring):
    curve.splines.clear()
    line = curve.splines.new("POLY")
    line.points.add(len(ring) - 1)
    line.points.foreach_set("co", np.column_stack([ring, np.zeros(len(ring)), np.ones(len(ring))]).ravel())
    line.use_cyclic_u = True


def grow(film, todo, mats):
    """Flat pieces rise out of the chip. A wire gets a new shape for every frame while it runs, with a point of light at its end."""
    head = film.glow("head", (0.03, 0.34, 1.0), 5)
    running = []
    for (kind, metal, base, thick, data), start, length in todo:
        base, thick = base * UP, thick * UP
        if kind == "flat":
            ob = plate(film, metal, data, base, thick, mats[metal], min(0.008, 0.2 * thick))
            for t, size in ((start, 0.02), (start + length, 1.0)):
                ob.scale.z, ob.location.z = size, base + thick / 2 * size
                for what in ("scale", "location"):
                    ob.keyframe_insert(what, index=2, frame=t * FPS)
            for t, away in ((-1, start > 0), (max(0, start) * FPS, False)):
                ob.hide_render = away
                ob.keyframe_insert("hide_render", frame=t)
            continue
        points, width = data
        ob = plate(film, metal, [ribbon(np.asarray(points, float), width)], base, thick, mats[metal], min(0.014, 0.3 * thick))
        spark = film.slab("head", (0, 0, 0), (0.02, width, 0.8 * thick), head, 0.004)
        running.append((ob, spark, np.asarray(points, float), width, base, thick, start, length, [-1.0]))

    def update(scene, *_):
        if scene.frame_subframe:
            return  # the times in between, for motion blur, keep the shape
        for ob, spark, points, width, base, thick, start, length, shown in running:
            u = smooth(scene.frame_current / FPS, start, start + length)
            if u == shown[0]:
                continue
            shown[0], ob.hide_render, spark.hide_render = (u, u <= 0.004, not 0.004 < u < 1)
            if u <= 0.004:
                continue
            way = along(points, u)
            lay(ob.data, ribbon(way, width))
            heading = way[-1] - way[-2]
            spark.location, spark.rotation_euler = ((*way[-1], base + 0.1 * thick), (0, 0, math.atan2(heading[1], heading[0])))

    bpy.app.handlers.frame_change_pre.append(update)
    update(film.scene)


def ground(film, mats, groups, todo):
    """The die: a woven ground plane with an opening under every part that must not see it."""
    film.slab("silicon", (0, 0, -THICK), (WIDTH, DEPTH, THICK - 0.045), mats["silicon"], 0.03)
    film.mesh("floor", [(x * (WIDTH / 2 - 0.05), y * (DEPTH / 2 - 0.05), -0.04) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], mats["floor"])
    pitch, inner = 0.1, 0.031
    nx, ny = int((WIDTH - 0.3) / pitch), int((DEPTH - 0.3) / pitch)
    x, y = (g.ravel() for g in np.meshgrid((np.arange(nx) - (nx - 1) / 2) * pitch, (np.arange(ny) - (ny - 1) / 2) * pitch))
    ix, iy = (g.ravel() for g in np.meshgrid(np.arange(nx) % 4, np.arange(ny) % 4))
    bar = np.where((ix == 0) | (iy == 0), 0.6, 1.0)  # every fourth bar is wide
    keep = np.ones(len(x), bool)
    for name, ((x0, y0, x1, y1), _) in groups.items():
        grow_by = 0.0 if name[0] in "TL" else 0.05
        keep &= ~((x > x0 - grow_by) & (x < x1 + grow_by) & (y > y0 - grow_by) & (y < y1 + grow_by))
    x, y, bar = x[keep], y[keep], bar[keep]
    sx, sy = np.array([-1, 1, 1, -1]), np.array([-1, -1, 1, 1])
    rings = [(np.full_like(bar, pitch / 2), 0.0), (inner * bar + 0.002, 0.0), (inner * bar, -0.002), (inner * bar, -0.036)]
    verts = np.stack([np.stack([x[:, None] + sx * r[:, None], y[:, None] + sy * r[:, None], np.full((len(x), 4), z)], -1) for r, z in rings], 1)
    face = np.array([(4 * k + a, 4 * k + (a + 1) % 4, 4 * k + 4 + (a + 1) % 4, 4 * k + 4 + a) for k in range(3) for a in range(4)])
    quads(film, "fill", verts.reshape(-1, 3), (face[None] + 16 * np.arange(len(x))[:, None, None]).reshape(-1, 4), mats["fill"])


def frames(film, groups):
    """A frame of light for every part: it tries two places, then slides home, and sinks into the chip when its part is there."""
    dice, glow = random.Random(11), film.glow("frame", (0.03, 0.34, 1.0), 2.6)
    for name, ((x0, y0, x1, y1), _) in groups.items():
        if name not in SETTLED:
            continue
        w, h, e = (x1 - x0) / 2, (y1 - y0) / 2, 0.011
        ob = plate(film, "frame", [[[-w, -h], [w, -h], [w, h], [-w, h]], [[-w + e, -h + e], [-w + e, h - e], [w - e, h - e], [w - e, -h + e]]], 0, 0.02, glow, 0.004)
        home, end = np.array([(x0 + x1) / 2, (y0 + y1) / 2]), SETTLED[name]
        far, near = (home + [dice.uniform(-a, a), dice.uniform(-b, b)] for a, b in ((1.9, 1.1), (0.7, 0.5)))
        turns = dice.uniform(-60, 60), dice.uniform(-16, 16)
        leave = BEGIN[name] + (1.4 if name[0] in "MLT" else 0.7)

        def place(t, far=far, near=near, home=home, end=end, leave=leave):
            p = mix(mix(far, near, smooth(t, end - 1.3, end - 0.65)), home, smooth(t, end - 0.5, end))
            return (*p, 0.025 - 0.10 * smooth(t, leave, leave + 0.3))

        def turn(t, turns=turns, end=end):
            return (0, 0, math.radians(turns[0] * (1 - smooth(t, end - 1.3, end - 0.65)) + turns[1] * smooth(t, end - 1.3, end - 0.65) * (1 - smooth(t, end - 0.5, end))))

        film.bake(ob, "location", place)
        film.bake(ob, "rotation_euler", turn)


# ---------------------------------------------------------------- the signal
def signal_ways():
    """The ways of the signal on the upper side: points, where on the whole way they begin, how strong it is there, 1 if the lower side mirrors it."""
    corner = lambda cx, r, k: (cx + r * math.cos(math.pi / 8 + k * math.pi / 4), r * math.sin(math.pi / 8 + k * math.pi / 4))
    flat = math.cos(math.pi / 8)
    ring = lambda cx, r, order: [corner(cx, r, k) for k in order]
    spiral = [tuple(p) for p in amplifier.spiral(-1.28, 1.36, 0.56, 1, 2.2)[0]]
    return [
        ([(-5.5, 0), (-5.27, 0), (-5.27, S), (T1 - R1 * flat, S), *ring(T1, R1, (3, 2, 1, 0, -1, -2, -3, -4)), (T1 - R1 * flat, -S), (-5.27, -S), (-5.27, -0.86), (-5.5, -0.86)], 0.0, 0.10, 0),
        ([(T1 - R2 * flat, 0), *ring(T1, R2, (3, 2, 1, 0)), (T1 + R2 * flat, S), (-3.0, S), (-3.0, GATE1), (M1[1] - 0.06, GATE1)], 2.4, 0.12, 1),
        ([(M1[0], S), (-0.08, S), (-0.08, GATE2), (M2[1] - 0.06, GATE2)], 6.6, 0.42, 1),
        (spiral, 8.1, 0.36, 1),
        ([(M2[0], S), (T2 - R3 * flat, S), *ring(T2, R3, (3, 2, 1, 0)), (T2 + R3 * flat, 0)], 9.8, 1.7, 1),
        ([(5.2, -0.86), (4.7, -0.86), (4.7, -S), (T2 + R4 * flat, -S), *ring(T2, R4, (7, 6, 5, 4, 3, 2, 1, 0)), (T2 + R4 * flat, S), (4.7, S), (4.7, 0), (5.2, 0)], 10.6, 1.7, 0),
    ]


SPILL, CREST = (0.40, 1.15)  # how far the light reaches beside a line, and from crest to crest


def signal(film):
    """Light on the chip beside the wires, in moving crests. It has the strength of its stage."""
    spots, far, level = [], [], []
    for points, begin, strength, twice in signal_ways():
        for side in (1, -1) if twice else (1,):
            p = np.array(points, float) * (1, side)
            s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
            at = np.arange(0, s[-1], 0.01)
            spots.append(np.column_stack([np.interp(at, s, p[:, k]) for k in (0, 1)]))
            far.append(begin + at + (CREST / 2 if side < 0 else 0))
            level.append(np.full(len(at), strength))
    spots, far, level = (np.concatenate(spots), np.concatenate(far), np.concatenate(level))
    step = 0.016
    x, y = np.arange(-6.2, 5.9, step), np.arange(-2.4, 2.4 + step, step)
    grid = np.stack(np.meshgrid(x, y), -1).reshape(-1, 2)
    away, nearest = cKDTree(spots).query(grid)
    k = (np.arange(len(y) - 1)[:, None] * len(x) + np.arange(len(x) - 1)[None]).ravel()
    faces = np.column_stack([k, k + 1, k + 1 + len(x), k + len(x)])
    faces = faces[away[faces].min(1) < SPILL]

    m = bpy.data.materials.new("signal")
    m.use_nodes = True
    g = Graph(m)
    g.tree.nodes.clear()
    read = g.node("ShaderNodeSeparateXYZ")
    g.link(g.node("ShaderNodeAttribute", attribute_name="way").outputs["Vector"], read.inputs[0])
    front = g.node("ShaderNodeValue").outputs[0]
    behind = g.math("SUBTRACT", front, read.outputs[0])
    crest = g.math("POWER", g.math("ADD", 0.5, g.math("MULTIPLY", g.math("COSINE", g.math("MULTIPLY", behind, 2 * math.pi / CREST)), 0.5)), 1.6)
    fall = g.math("MULTIPLY", g.math("EXPONENT", g.math("MULTIPLY", read.outputs[1], -4.2)), g.ramp(read.outputs[1], 1.0, 0.5))
    lit = g.math("MULTIPLY", g.ramp(behind, 0.0, 0.5), g.math("ADD", 0.08, g.math("MULTIPLY", crest, 0.92)))
    glow, clear, add, out = (g.node(k) for k in ("ShaderNodeEmission", "ShaderNodeBsdfTransparent", "ShaderNodeAddShader", "ShaderNodeOutputMaterial"))
    glow.inputs["Color"].default_value = (*BLUE, 1)
    g.link(g.math("MULTIPLY", g.math("MULTIPLY", fall, lit), g.math("MULTIPLY", read.outputs[2], 9.0)), glow.inputs["Strength"])
    g.link(glow.outputs[0], add.inputs[0])
    g.link(clear.outputs[0], add.inputs[1])
    g.link(add.outputs[0], out.inputs["Surface"])
    film.bake(front.node.outputs[0], "default_value", lambda t: 8.6 * (clock(t) - 4.7))
    sheet = quads(film, "signal", np.column_stack([grid, np.full(len(grid), 0.006)]), faces, m)
    sheet.data.attributes.new("way", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", np.column_stack([far[nearest], away / SPILL, level[nearest]]).astype("f").ravel())
    sheet.visible_shadow = False


def clock(t):
    """Film time as the signal sees it: it comes to a stop with the last picture."""
    calm = SECONDS - 1.6
    return t if t < calm else calm + 1.6 / math.pi * math.sin(math.pi / 2 * (t - calm) / 1.6) * 2


# ---------------------------------------------------------------- camera and light
# time; the point looked at (x, y); compass of the gaze, degrees from +y to +x; degrees above the chip; width of the picture there; lens
KEYS = [
    (0.0, -4.45, -0.15, 44, 24, 2.5, 24),
    (1.2, -3.35, 0.0, 62, 24, 2.4, 24),
    (2.2, -1.95, 0.1, 66, 21, 2.5, 25),
    (3.2, -0.3, 0.1, 62, 21, 3.2, 27),
    (4.2, 1.2, 0.0, 46, 29, 6.0, 32),
    (5.4, 0.5, 0.0, 22, 40, 11.6, 44),
    (6.8, -0.25, -0.1, 11, 45, 14.3, 52),
    (8.4, -0.3, -0.1, 9, 46, 14.3, 52),
]


def camera_path():
    """Functions of time: eye, target, lens, focus, opening."""
    x, y, turn, lift, lens = (path([(k[0], k[c]) for k in KEYS], start=v) for c, v in ((1, 0.6), (2, 0.1), (3, 8), (4, -3), (6, 0)))
    width = path([(k[0], math.log(k[5])) for k in KEYS])

    def target(t):
        return (x(t), y(t), 0.12)

    def eye(t):
        a, e, far = (math.radians(turn(t)), math.radians(lift(t)), math.exp(width(t)) * lens(t) / 36)
        return tuple(np.array(target(t)) - far * np.array([math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), -math.sin(e)]))

    return (eye, target, lens, target, path([(0, 0.0035), (3.0, 0.004), (4.4, 0.008), (6.0, 0.02), (8.4, 0.03)]))


METALS, PLAIN, FACES = (("copper", "gold"), ("aluminium", "gate", "active"), ("fill", "floor", "dark"))


def lights(film):
    eye, target, *_ = camera_path()

    def away(t):
        return smooth(t, 4.0, 6.4)

    guide(film, eye, target, METALS, lambda t: mix(2.6, 3.0, away(t)), (28, 14), 16, (1, 0.88, 0.76), bands=2.6, low=0.05)
    guide(film, eye, target, ("pad",), lambda t: mix(0.35, 1.3, smooth(t, 4.6, 6.2)), (28, 14), 16, (1, 0.93, 0.84), bands=2.6, low=0.05)
    guide(film, eye, target, PLAIN, lambda t: mix(1.2, 1.0, away(t)), (28, 14), 16, (1, 0.95, 0.90), bands=2.6, low=0.05)
    guide(film, eye, target, FACES, lambda t: mix(2.2, 3.4, away(t)), (28, 14), 16, bands=1.5, low=0.10, sky=SKY)
    for place, size, watts, colour in (
        ((-9, 14, 5), (22, 1.2), 900, (0.72, 0.85, 1)),  # a cool line along every far edge
        ((14, 2, 4.5), (18, 1.2), 620, (1, 0.86, 0.68)),  # a warm one from the right
        ((-10, -9, 9), (9, 6), 650, (1, 0.93, 0.84)),
    ):  # and what turns to us is not left black
        only(film, film.card(place, (0, 0, 0), size, watts, colour), METALS + PLAIN)
    only(film, film.card((-3, -14, 3), (0, 0, -0.4), (18, 5), 420, (0.55, 0.70, 1)), ("silicon",))


def build(film):
    groups, todo = plan()
    mats = materials(film)
    ground(film, mats, groups, todo)
    grow(film, todo, mats)
    frames(film, groups)
    signal(film)
    lights(film)
    film.camera(*camera_path())


kit.main(__name__, globals())
