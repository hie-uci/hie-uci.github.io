"""Film "flight": the one that opens "Our Fabricated Chips" on Home. One take, low over two of our chips, up to six of them side by side.

Subject: six chips of the lab, each as on its page (public/chips3d/<chip>.json by way of closeup_export.ts). 1 film unit = 0.1 mm.

True: the plans, traced from the photographs or drawn from the layouts' top metal, and the size of every die beside the others.
By eye: all heights, the metals' colours, grains and wear, the lattice of filling metal, the arch of the bond wires and where they
land, the gold fingers on the table, one thickness for all dies, the light. The chips lie far apart from each other in life.
Camera: it waits in front of the bond wires of the first chip, passes between two of them, rushes low over the chip, slips over the
wires on the far side, slows down above the coils of the second chip, then climbs and backs away, turning, until all six are in the
picture. The phone cut keeps looking the same way, so that the rows stand upright in its narrow picture.

    npx tsx films/closeup_export.ts        the chips as plain shapes, after a change to a model
    python flight.py sheet                 and the other commands of kit.py
"""
import json
import math

import bpy
import closeup
import kit
import numpy as np
from kit import SKY, Graph, fade_card, grains, guide, mirrored, mix, only, path, smooth

NAME, SECONDS = "flight", 14.4
MM = 10                      # film units in a millimetre
THICK = 2.2                  # of every die
TABLE = -THICK - 0.03
DIES = {"wide": {"49-63-ghz-fmcw-radar": (-15.5, 9.8), "dual-band-mimo-radar": (16.2, 9.8), "320-ghz-transmitter": (-26.3, -10.8),
                 "doppler-pmcw-radar": (-7.2, -10.2), "110-142-ghz-power-amplifier": (10.5, -10.8), "76-82-ghz-vco": (25.6, -10.4)},
        "tall": {"49-63-ghz-fmcw-radar": (-17.5, 10.0), "dual-band-mimo-radar": (17.5, 10.0), "320-ghz-transmitter": (-27.5, -11.0),
                 "doppler-pmcw-radar": (-6.6, -10.6), "110-142-ghz-power-amplifier": (13.2, -11.0), "76-82-ghz-vco": (30.2, -10.6)}}


# ---------------------------------------------------------------- the chips
def size_of(slug):
    return [MM * v for v in json.loads((closeup.PUBLIC / f"{slug}.json").read_text())["mm"]]


def round_at(solid, x, y):
    """Diameter of a traced bond ball standing at (x, y), or 0 for any other shape."""
    ring = np.array(solid["outer"])
    near = np.hypot(*(ring.mean(0) - (x, y))) < 0.05
    return float(np.ptp(ring, axis=0).mean()) if near and len(ring) > 8 and np.ptp(ring, axis=0).max() < 0.5 else 0.0


def strand(start, end, top):
    """Middle line of a bond wire: straight up out of the ball, over an arch, down to a flat foot on its finger."""
    a, b = np.array(start, float), np.array(end, float)
    out = b - a
    keys = [(0, a[2]), (0, a[2] + 0.35 * (top - a[2])), (0.10, a[2] + 0.88 * (top - a[2])), (0.27, top), (0.50, mix(top, b[2], 0.16)), (0.74, mix(top, b[2], 0.50)), (0.93, mix(top, b[2], 0.90)), (1.0, b[2]), (1.05, b[2])]
    return [(a[0] + out[0] * s, a[1] + out[1] * s, z) for s, z in keys]


def bonds(film, chip, k, at, gold, finger):
    """Balls, wires and landing fingers of one die. Where a ball stands and how wide it is comes from the photograph."""
    lift, rest = THICK / closeup.SLAB, []
    for x0, y0, wire in ((w[0][0], w[0][1], w) for w in chip["wires"]):
        across = max(round_at(o, x0, y0) for o in chip["solids"]) * k
        x, y, z, r = at[0] + x0 * k, at[1] + y0 * k, 0.15 * lift, across / 2
        body = [(0, 0), (0.80 * r, 0), (0.97 * r, 0.10 * r), (r, 0.30 * r), (0.93 * r, 0.55 * r), (0.70 * r, 0.74 * r), (0.52 * r, 0.84 * r), (0.45 * r, 1.05 * r), (0.42 * r, 1.4 * r)]
        ball = film.lathe("ball", body, gold, turns=40)
        ball.location = (x, y, z)
        end = at[0] + wire[-1][0] * k, at[1] + wire[-1][1] * k, TABLE + 0.12
        rest.append((x, y, *end))
        way = math.atan2(end[1] - y, end[0] - x)
        height = 1.36 + 0.10 * math.sin(7 * x0 + 3 * y0)                       # no two loops are quite alike
        film.wire("wire", strand((x, y, z + 1.2 * r), end, height), 0.42 * r, gold, resolution=9).data.resolution_u = 32
        pad = film.slab("finger", (0, 0, 0), (1.5, 0.36, 0.07), finger, 0.02)
        pad.location, pad.rotation_euler = (end[0] + 0.25 * math.cos(way), end[1] + 0.25 * math.sin(way), TABLE), (0, 0, way)
    chip["solids"] = [o for o in chip["solids"] if not any(round_at(o, w[0][0], w[0][1]) for w in chip["wires"])]
    chip["wires"] = []
    return rest


def die(film, slug, at):
    """One chip on the table, with the shapes of closeup.py at its true size and the finish of a very near view."""
    chip = json.loads((closeup.SCENES / f"{slug}.json").read_text())
    k = size_of(slug)[0] / chip["width"]
    old = set(bpy.data.materials)
    gold, finger = film.metal("wire gold", (0.98, 0.66, 0.27), 0.13), film.metal("finger", (0.80, 0.55, 0.26), 0.26, grain=0.4, grain_scale=9)
    grains(gold, 0.05, 0.03)
    bonds(film, chip, k, at, gold, finger)
    before = set(film.scene.collection.objects)
    closeup.build(film.scene, chip)
    for ob in set(film.scene.collection.objects) - before:
        kind = ob.name.split(".")[0]
        if kind == "table":
            bpy.data.objects.remove(ob)
            continue
        ob.name = f"{kind} {slug}"
        ob.scale = [s * f for s, f in zip(ob.scale, (k, k, THICK / closeup.SLAB))]
        ob.location = (ob.location.x * k + at[0], ob.location.y * k + at[1], ob.location.z * THICK / closeup.SLAB)
    for m in set(bpy.data.materials) - old:
        finish(m, k)


COLOURS = {"copper": (0.88, 0.40, 0.21), "gold": (0.95, 0.62, 0.25), "aluminium": (0.62, 0.61, 0.60)}


def finish(material, k):
    """closeup's materials as the lens sees them from a tenth of a millimetre: crystal grains, saw marks, raised filling metal."""
    kind = material.name.split(".")[0]
    bsdf = next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    if kind in COLOURS:
        for link in list(bsdf.inputs["Base Color"].links):
            material.node_tree.links.remove(link)
        bsdf.inputs["Base Color"].default_value = (*COLOURS[kind], 1)
        grains(material, 0.07 / k, 0.022, 0.03)
    elif kind == "silicon":
        grains(material, 0.12 / k, 0.03, 0.10)
    elif kind in ("bare", "field"):
        g = Graph(material)
        tiles = next(n for n in g.tree.nodes if n.type == "TEX_BRICK")
        bump = g.node("ShaderNodeBump", invert=True)
        bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.5, 0.03
        g.link(tiles.outputs["Fac"], bump.inputs["Height"])
        g.link(bump.outputs[0], bsdf.inputs["Normal"])


# ---------------------------------------------------------------- camera
# The skim, from the middle of the first die and then of the second: t, (x, y, z). The gaze is in camera_path
FIRST = [(0, (-21.1, -0.5, 1.05)), (1.7, (-18.1, -0.5, 1.25)), (3.0, (-12.0, -0.2, 1.75)), (4.5, (4.5, 0.2, 2.1))]
SECOND = [(5.8, (-15.4, -0.2, 2.5)), (7.2, (-8.0, -0.6, 2.3)), (8.6, (-3.8, -0.6, 3.2))]
# The orbit about a centre: t, azimuth (90 = it looks along +x, 0 = along +y), degrees above the table, width of the picture, lens, centre
WIDE = [(7.0, 88, 9, 10, 25, (18, 10)), (8.6, 72, 20, 22, 29, (18, 9)), (10.2, 36, 34, 48, 40, (9, 4)), (12.4, -3, 46, 77, 58, (-1.6, -0.9)), (14.4, -7, 47, 78, 60, (-1.9, -1.0))]
TALL = [(7.0, 90, 9, 9, 25, (19, 10)), (8.6, 90, 20, 18, 29, (16, 7)), (10.2, 88, 36, 32, 42, (4, 3)), (12.4, 86, 53, 52, 60, (-4.6, 0.2)), (14.4, 85, 55, 52.5, 62, (-4.8, 0.2))]


def camera_path(cut):
    """Functions of time: eye, target, lens, focus, opening."""
    keys = WIDE if cut == "wide" else TALL
    first, second = (np.array((*DIES[cut][slug], 0)) for slug in ("49-63-ghz-fmcw-radar", "dual-band-mimo-radar"))
    skim = path([(t, tuple(first + p)) for t, p in FIRST] + [(t, tuple(second + p)) for t, p in SECOND], start=(1.4, 0, 0.05), end=(2.5, 0, 0.9))
    azimuth, height = (path([(k[0], k[c]) for k in keys], start=v) for c, v in ((1, -2), (2, 5)))
    log_width, lens = path([(k[0], math.log(k[3])) for k in keys], start=0.4), path([(0, 27), (3.0, 24)] + [(k[0], k[4]) for k in keys])
    centre = path([(k[0], (*k[5], 0)) for k in keys])

    def orbit(t):
        e, a, r, (x, y, z) = math.radians(height(t)), math.radians(azimuth(t)), math.exp(log_width(t)) * lens(t) / 36 * (1 if cut == "wide" else 1.25), centre(t)
        return np.array((x - r * math.cos(e) * math.sin(a), y - r * math.cos(e) * math.cos(a), z + r * math.sin(e)))

    def eye(t):
        return tuple(mix(np.array(skim(t)), orbit(max(t, keys[0][0])), smooth(t, 7.0, 10.0)))

    def target(t):
        """Gaze by its two angles: ahead and a little down, then at the middle of the table."""
        e = np.array(eye(t))
        to = np.array(centre(t)) - e
        share = smooth(t, 6.6, 10.4)
        yaw = mix(ahead(t), math.degrees(math.atan2(to[1], to[0])), share)
        dip = mix(down(t), math.degrees(math.atan2(to[2], math.hypot(to[0], to[1]))), share)
        yaw, dip, far = math.radians(yaw), math.radians(dip), mix(8.0, float(np.linalg.norm(to)), share)
        return tuple(e + far * np.array((math.cos(dip) * math.cos(yaw), math.cos(dip) * math.sin(yaw), math.sin(dip))))

    down = path([(0, -5), (2.0, -9), (3.6, -13), (5.0, -12), (6.4, -13.5), (8.6, -16)]) if cut == "wide" else path([(0, -13), (2.0, -18), (3.6, -24), (5.0, -21), (6.4, -24), (8.6, -26)])
    ahead = path([(0, 0), (3.0, 1.5), (5.2, -2.0), (7.0, 0), (8.6, 3)])
    reach = path([(0, 4.2), (1.7, 4.5), (3.0, 6.0), (5.0, 8.0), (6.4, 6.5), (8.6, 9.0)])

    def focus(t):
        e, to = np.array(eye(t)), np.array(target(t))
        return tuple(mix(e + (to - e) / np.linalg.norm(to - e) * reach(t), np.array(centre(t)), smooth(t, 7.4, 10.4)))

    return eye, target, lens, focus, path([(0, 0.022), (3.0, 0.016), (6.4, 0.022), (10.2, 0.12), (14.4, 0.12)])


# ---------------------------------------------------------------- light
TOPS = ("bare", "plate", "window", "top")
METALS = ("wire", "ball", "finger", "copper", "gold", "aluminium", "dark", "body")


def lights(film):
    eye, target, *_ = camera_path(film.cut)

    size, start, end = (340, 140) if film.cut == "wide" else (300, 330), lambda t: smooth(t, -1.5, 1.2), lambda t: smooth(t, 8.0, 11.0)
    guide(film, eye, target, METALS, lambda t: start(t) * mix(6.6, 12.0, end(t)), size, 170, (1, 0.86, 0.70), bands=3.0, low=0.15)
    guide(film, eye, target, TOPS, lambda t: 5.0 * start(t) * (1 - end(t)), size, 170, bands=1.6, low=0.22, sky=SKY)
    guide(film, eye, target, TOPS, lambda t: 11.0 * end(t), size, 170, (0.80, 0.88, 1), bands=1.6, low=0.30)       # at the end each die has the colours of its photograph
    side = film.card((20, -150, 60), (0, 0, 0), (200, 14), 1.6e5, (0.80, 0.89, 1))         # a cool line along every wire and edge
    only(film, side, METALS)
    back = film.card((-40, 130, 40), (0, 5, 0), (200, 10), 1.2e5, (1, 0.90, 0.78))
    only(film, back, METALS)
    floor(film, eye, target)

    def behind(t):
        """Over the camera's left shoulder."""
        e, to = np.array(eye(t)), np.array(target(t))
        view = (to - e) / np.linalg.norm(to - e)
        return tuple(e - 40 * view + 30 * np.array((-view[1], view[0], 0)) + (0, 0, 24))

    front = film.card(behind(0), target(0), (110, 60), 1, (1, 0.90, 0.78))                  # what turns to us is not left black
    fade_card(front, (0, 1), (0, 0.4), 1.6)
    only(film, front, METALS)
    film.bake_aim(front, behind, target)
    for name, back_by, up_by, size, watts in (("core", 60, 25, (150, 110), 14000), ("roof", 8, 70, (240, 170), 62000)):       # dark gold in the middle of the wires, which mirror the ceiling
        tent = film.card(behind(0), target(0), size, 1, (1, 0.80, 0.56))
        tent.name = name
        fade_card(tent, (-0.4, 0.9), (-0.2, 0.5), 1.4, stripes=5 if name == "roof" else 0, low=0.10)
        only(film, tent, ("wire", "ball", "body"))

        def place(t, back_by=back_by, up_by=up_by):
            e, to = np.array(eye(t)), np.array(target(t))
            return tuple(e - back_by * (to - e) / np.linalg.norm(to - e) + (0, 0, up_by))

        film.bake_aim(tent, place, eye)
        film.bake(tent.data, "energy", lambda t, watts=watts: watts * smooth(t, -1.5, 0.8))
    film.bake(front.data, "energy", lambda t: 46000 * smooth(t, -1.5, 0.8) * (1 - 0.6 * smooth(t, 7.5, 10)))
    sweep(film, eye)


TABLE_LIGHT, WALL_LIGHT = 0.06, 2.6


def floor(film, eye, target):
    """Light for what would stay black: the table, which mirrors a dim blue dusk, and the sawn sides of the dies."""
    away, high, rise = 170, 300, (0.0, 0.5)                 # an upright screen; it begins at the horizon with nothing, so the table has no visible end

    def dip(t):
        """Sine of the angle at which the middle of the picture looks down on the table."""
        return max(0.05, (eye(t)[2] - target(t)[2]) / math.dist(eye(t), target(t)))

    def screen(t):
        e, to = eye(t), target(t)
        far = math.hypot(to[0] - e[0], to[1] - e[1])
        return e[0] + away * (to[0] - e[0]) / far, e[1] + away * (to[1] - e[1]) / far, TABLE + high / 2

    def level(t):
        """The same brightness in the middle of the picture at every angle: a table mirrors much at a low one and little from above."""
        up = dip(t) / math.sqrt(1 - dip(t) ** 2) * away / high
        return TABLE_LIGHT / (0.01 + (1 - dip(t)) ** 5) / max(0.02, smooth(up, *rise))

    dusk = film.card(screen(0), target(0), (560, high), 1, (0.30, 0.50, 1.0))
    fade_card(dusk, (0, 0.35), rise, 1.0)
    data = dusk.data
    only(film, dusk, "table")
    film.bake_aim(dusk, screen, lambda t: (*eye(t)[:2], TABLE + high / 2))
    film.bake(data, "energy", lambda t: 560 * high * level(t))
    under = mirrored(eye, target, 60, wall=True)
    wall = film.card(under(0), target(0), (170, 120), 1, (0.55, 0.70, 1.0))
    fade_card(wall, (-0.1, 0.9), (0, 0.35), 1.2)
    only(film, wall, "body")
    film.bake_aim(wall, lambda t: tuple(np.array(under(t)) - (0, 0, 24)), target)
    film.bake(wall.data, "energy", lambda t: 170 * 120 * WALL_LIGHT)


def sweep(film, eye, height=130.0):
    """A long narrow lamp under the ceiling runs over the table while the camera comes to rest. A point p of the table mirrors the
    ceiling at p + (p - eye) * height / eye.z, so the lamp is moved to where its reflection crosses the dies one after the other."""
    way = path([(10.3, -58), (14.2, 60)], start=22, end=14)

    def place(t):
        e = eye(t)
        x, y = way(t), 0.0
        return x + (x - e[0]) * height / e[2], y + (y - e[1]) * height / e[2], height

    lamp = film.card(place(12), (0, 0, 0), (26, 420), 1, (1, 0.93, 0.84))
    only(film, lamp, METALS + TOPS)
    film.bake_aim(lamp, place, lambda t: (*place(t)[:2], 0), up=lambda t: (0, 1, 0))
    film.bake(lamp.data, "energy", lambda t: SWEEP * smooth(t, 10.3, 11.2) * (1 - smooth(t, 13.4, 14.2)))


SWEEP = 2.5e5


def build(film):
    film.scene.cycles.use_light_tree = True
    table = film.metal("table", (0.010, 0.011, 0.014), 0.22, grain=0.5, grain_scale=0.35)
    top = film.mesh("table", [(-600, -600, TABLE), (600, -600, TABLE), (600, 600, TABLE), (-600, 600, TABLE)], [(0, 1, 2, 3)], table)
    top.visible_glossy = top.visible_shadow = False         # the sides of the dies mirror a card that stands below the table, see `floor`
    for slug, at in DIES[film.cut].items():
        die(film, slug, at)
    lights(film)
    eye, target, lens, focus, opening = camera_path(film.cut)
    film.camera(eye, target, lens, focus, opening)


def anchors(film):
    """Where the names stand, in front of each die, and a bar of one millimetre."""
    points = {}
    for slug, (x, y) in DIES[film.cut].items():
        w, d = size_of(slug)
        points[slug] = (x, y - d / 2 - 1.7, TABLE) if film.cut == "wide" else (x - w / 2 - 1.7, y, TABLE)
    a, b = ((-33, -21, TABLE), (-23, -21, TABLE)) if film.cut == "wide" else ((-34, 14, TABLE), (-34, 4, TABLE))
    return points | {"bar from": a, "bar to": b}


kit.main(__name__, globals())
