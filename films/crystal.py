"""Film "crystal", for the research card on new devices: electrons cross a sheet of crystal three atoms thick, between the two gates of a
tunnel transistor.

Subject: the double-gated tunnel FET with a channel of one layer of Janus PtSSe, IEEE TNANO 2025 (simulated, never built). The parts and
their order are those of the paper's own drawing: gold gates above and below, a clear dielectric under each, the crystal between them, and
its two ends, source and drain, sticking out. 1 film unit = the distance of two platinum atoms, about 0.36 nm.
To scale: the places of the atoms in the sheet: platinum in the middle, sulfur above, selenium below, 0.336 and 0.363 of that distance away.
By eye: the length and the thickness of the gates and of the dielectric, the size of the balls (atoms have no surface), the colours, and
the light. An electron is shown as light spread over the atoms that its wave covers; it fades where it crosses the barrier at the edge of
the gates, on the side of the source, and goes on behind it.
Camera: one take. It skims the atoms, slides into the slot between the gates, leaves it backwards and rises until the transistor is whole.
"""

import math

import bpy
import kit
import numpy as np
from kit import Graph, fade_card, guide, mix, only, path, smooth
from mathutils import Vector

NAME, SECONDS = "crystal", 8.6
LENGTH, DEPTH = 19.0, 5.7  # half the size of the sheet
SLAB, GATE = 11.0, 8.0  # half the length of the dielectric and of the gates
SLOT = 1.16  # from the middle of the sheet to the dielectric
CLEAR, PLATE = 2.3, 0.95  # thickness of dielectric and gate
UP, DOWN = 0.336, 0.363
SPEED, APART = (6.0, 9.5)  # of the electrons, units a second, and the way between two of them
LANES = (0.4, -2.2, 1.6, -0.9, 2.9, -3.1, 0.9, -1.7)
BLUE = (0.02, 0.20, 1.0)
ELECTRONS = 1 + int((SPEED * SECONDS + 2) / APART)


def electron(k, t):
    """Middle of the k-th electron and how much of its light is seen: the barrier lies at the edge of the gate next to the source."""
    x = -17.0 + SPEED * t - APART * k
    return x, LANES[k % len(LANES)], 1 - 0.9 * math.exp(-(((x + GATE) / 1.3) ** 2))


def glowing(film, material, level):
    """Lets the parts of the sheet shine where an electron is: a soft spot about four atoms wide around each of them."""
    g = Graph(material)
    bsdf = next(n for n in g.tree.nodes if n.type == "BSDF_PRINCIPLED")
    at = g.node("ShaderNodeSeparateXYZ")
    g.link(g.node("ShaderNodeNewGeometry").outputs["Position"], at.inputs[0])
    spots = []
    for k in range(ELECTRONS):
        x, y, bright = (g.node("ShaderNodeValue").outputs[0] for _ in range(3))
        across = g.math("DIVIDE", g.math("SUBTRACT", at.outputs[0], x), 1.35)
        aside = g.math("DIVIDE", g.math("SUBTRACT", at.outputs[1], y), 1.0)
        far = g.math("ADD", g.math("MULTIPLY", across, across), g.math("MULTIPLY", aside, aside))
        spots.append(g.math("MULTIPLY", g.math("EXPONENT", g.math("MULTIPLY", far, -1.0)), bright))
        for value, part in ((x, 0), (y, 1), (bright, 2)):
            film.bake(value.node.outputs[0], "default_value", lambda t, k=k, part=part: electron(k, t)[part])
    bsdf.inputs["Emission Color"].default_value = (*BLUE, 1)
    g.link(g.math("MULTIPLY", g.total(spots), level), bsdf.inputs["Emission Strength"])


def sheet(film):
    """The crystal: three layers of atoms with their bonds, every kind one mesh used many times."""
    kinds = {"platinum": ((0.36, 0.46, 0.62), 0.15, 0.25, 0.0), "sulfur": ((0.98, 0.70, 0.14), 0.14, 0.19, UP), "selenium": ((0.95, 0.36, 0.13), 0.15, 0.21, -DOWN)}
    balls = {}
    for name, (colour, rough, radius, _) in kinds.items():
        m = film.metal(name, colour, rough, grain=0.25, grain_scale=9)
        glowing(film, m, 1.0)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=radius)
        ob = bpy.context.object
        ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
        ob.data.materials.append(m)
        balls[name] = ob.data
        bpy.data.objects.remove(ob)
    bond = film.metal("bond", (0.42, 0.44, 0.50), 0.22)
    glowing(film, bond, 0.8)
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.042, depth=1)
    rod = bpy.context.object.data
    bpy.data.objects.remove(bpy.context.object)
    rod.polygons.foreach_set("use_smooth", [len(p.vertices) == 4 for p in rod.polygons])
    rod.materials.append(bond)

    def put(name, mesh, place):
        ob = bpy.data.objects.new(name, mesh)
        film.scene.collection.objects.link(ob)
        ob.location = place
        return ob

    a1, a2 = np.array([1, 0, 0]), np.array([0.5, math.sqrt(3) / 2, 0])
    s, e = (a1 + a2) / 3 + [0, 0, UP], -(a1 + a2) / 3 - [0, 0, DOWN]
    inside = lambda p: abs(p[0]) <= LENGTH and abs(p[1]) <= DEPTH
    for j in range(-9, 10):
        for i in range(-32, 33):
            p = i * a1 + j * a2
            if not inside(p):
                continue
            put("platinum", balls["platinum"], p)
            for name, home, ways in (("sulfur", s, (s, s - a1, s - a2)), ("selenium", e, (e, e + a1, e + a2))):
                if inside(p + home):
                    put(name, balls[name], p + home)
                for way in ways:
                    if inside(p + way):
                        stick = put("bond", rod, p + way / 2)
                        stick.scale = (1, 1, float(np.linalg.norm(way)))
                        stick.rotation_mode, stick.rotation_quaternion = ("QUATERNION", Vector(way).to_track_quat("Z", "Y"))


def stack(film):
    """Dielectric and gate, above and below."""
    clear = film.glass("dielectric", (0.50, 0.72, 1.0), 0.0, 1.46)
    gold = film.metal("gate", (1.0, 0.56, 0.16), 0.13, grain=0.3, grain_scale=5)
    for side in (1, -1):
        low = SLOT if side > 0 else -SLOT - CLEAR
        film.slab("dielectric", (0, 0, low), (2 * SLAB, 2 * DEPTH + 1.6, CLEAR), clear, 0.10).visible_shadow = False
        film.slab("gate", (0, 0, low + CLEAR + 0.01 if side > 0 else low - PLATE - 0.01), (2 * GATE, 2 * DEPTH + 0.6, PLATE), gold, 0.16)


# time; eye; compass of the gaze in degrees from +x to +y; degrees up; lens
KEYS = [
    (0.0, (-17.0, -3.4, 1.35), 26, -13, 20),
    (1.4, (-12.2, -3.2, 1.00), 34, -8, 20),
    (2.6, (-7.4, -3.1, 0.82), 48, -4.5, 20),
    (3.8, (-3.0, -4.6, 0.82), 68, -3.5, 22),
    (4.8, (-0.2, -8.6, 1.10), 84, -3.5, 26),
    (6.4, (-9.5, -24.0, 5.0), 67, -10, 32),
    (8.6, (-25.0, -33.5, 9.4), 54, -12.6, 40),
]


def camera_path():
    """Functions of time: eye, target, lens, focus, opening."""
    eye = path([(k[0], k[1]) for k in KEYS], start=(3.2, 0.1, -0.25))
    turn, dip, lens = (path([(k[0], k[c]) for k in KEYS], start=v) for c, v in ((2, 4), (3, 3), (4, 0)))
    reach = path([(0, 2.6), (2.6, 3.2), (4.8, 6.0), (6.4, 22.0), (8.6, 40.0)])

    def target(t):
        a, d, r = math.radians(turn(t)), math.radians(dip(t)), reach(t)
        x, y, z = eye(t)
        return (x + r * math.cos(d) * math.cos(a), y + r * math.cos(d) * math.sin(a), z + r * math.sin(d))

    return eye, target, lens, target, path([(0, 0.010), (3.0, 0.010), (4.8, 0.020), (6.4, 0.05), (8.6, 0.09)])


ATOMS = ("platinum", "sulfur", "selenium", "bond")


def lights(film):
    """No lamp of the atoms falls on the dielectric: a clear block would show it as a white field. It has a backdrop of its own."""
    eye, target, *_ = camera_path()

    def out(t):
        return smooth(t, 4.0, 6.6)

    guide(film, eye, target, ("gate",), lambda t: mix(0.6, 1.15, out(t)), (66, 34), 60, (1, 0.74, 0.42), bands=1.3, low=0.0)
    behind = film.card((12, 36, -5), (12, 0, -5), (130, 46), 7.5e3, (0.04, 0.26, 1.0))  # seen through the clear blocks only
    fade_card(behind, (1.15, 0.25), (0.0, 0.5), 1.3)
    only(film, behind, ("dielectric",))
    for place, size, watts, colour in (
        ((0, -60, 9), (120, 10), 9.0e4, (0.70, 0.84, 1)),  # long streaks on every ball, cool from the front
        ((0, 60, 14), (120, 12), 8.0e4, (1, 0.80, 0.58)),  # and warm from behind
        ((-70, 0, 12), (30, 14), 3.6e4, (0.80, 0.90, 1)),  # along the sheet, into the slot
        ((10, -20, 60), (90, 50), 1.6e4, (0.62, 0.74, 1)),  # a dim sky
    ):
        only(film, film.card(place, (0, 0, 0), size, watts, colour), ATOMS)
    only(film, film.card((0, -60, 24), (0, 0, 0), (110, 5), 3.0e4, (1, 0.84, 0.62)), ("gate",))  # the gates' front edges
    low = film.card((-10, -50, -30), (0, 0, -2), (70, 30), 9.0e3, (1, 0.62, 0.30))
    fade_card(low, (0.0, 0.9), (0.0, 0.5), 1.5)
    only(film, low, ("gate",))
    for k in range(ELECTRONS):
        lamp = bpy.data.lights.new("electron", "POINT")
        lamp.color, lamp.shadow_soft_size = BLUE, 0.5
        ob = bpy.data.objects.new("electron", lamp)
        film.scene.collection.objects.link(ob)
        ob.visible_camera = False
        only(film, ob, (*ATOMS, "gate"))
        film.bake(ob, "location", lambda t, k=k: (*electron(k, t)[:2], 0.75))
        film.bake(lamp, "energy", lambda t, k=k: 1500 * electron(k, t)[2])


def build(film):
    (film.scene.cycles.max_bounces, film.scene.cycles.transmission_bounces, film.scene.cycles.transparent_max_bounces) = 14, 12, 16
    sheet(film)
    stack(film)
    lights(film)
    film.camera(*camera_path())


kit.main(__name__, globals())
