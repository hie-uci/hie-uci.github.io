"""Film "coil": what an oscillator does. The energy swings between the coil and the capacitor.

Subject: the 3.1-4.7 GHz class-D VCO in 65 nm CMOS, TCAS-II 2024, doi 10.1109/TCSII.2024.3407842.

Measured: every outline in the plane (coil_data.py) is traced from the chip photograph; the scale is the RF
choke, 603 um x 360 um (Fig. 6a). 1 film unit = 10 um.
Computed: the field lines (coil_field.py), Biot-Savart over the traced turns with uniform current. A drawn line
encloses a fixed amount of flux, so it swells out of the copper as the current grows and shrinks back into it;
twelve are drawn, brighter where the field is stronger. Current = sin, varactor voltage = cos: the field's light
follows sin^2, the varactors' light cos^2, the two halves of one constant energy (the first quarter cycle is the
start: the varactors stay dark until the field has peaked once). The last frame lies near an eighth of a cycle
after a peak: about half of the energy in each place.
By eye: all heights (exaggerated), colours and wear of the metal, the small varactor cells inside their traced
windows, the brightness of field and varactors, how a line thins out before it reaches the copper, that a line
fades from view where it dips into the coil (its light on the walls stays), the way light runs into a line when the
current turns (from the end where the field comes from), and the time scale: one cycle takes 3.7 s here, about
0.26 ns on the chip. The insulator around the metal is not drawn, nor is the field inside the silicon.
Light: like in a studio, cards are flagged off some objects (light linking), so the ground stays dark.
"""
import hashlib
import math
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

import coil_data as d
import coil_field as field
import kit
from kit import FPS, mix, smooth

NAME, SECONDS = "coil", 10
Z0, Z1 = field.Z_LOW, field.Z_TOP      # thick metal
SIDES = 8                              # faces around a field line
SILICON = -0.45                        # silicon surface, seen through the windows in the metal stack
T_START = 3.0                          # first moment of zero current
PERIOD = (SECONDS - T_START) / 1.875                     # ends at an eighth of a cycle: half the energy in each place
BLUE, GOLD = (0.03, 0.36, 1.0), (1.0, 0.45, 0.05)


# ---------------------------------------------------------------- the oscillation
def level(t):
    """Display level of the oscillation: silent, then full."""
    return smooth(t, T_START - 0.1, T_START + 0.8)


def current(t):
    return math.sin(2 * math.pi * (t - T_START) / PERIOD) if t > T_START else 0.0


def electric(t):
    return math.cos(2 * math.pi * (t - T_START) / PERIOD) ** 2


# ---------------------------------------------------------------- geometry helpers the kit does not have
def plate(film, name, outer, holes, z, height, material, bevel):
    """Flat plate with openings: outer outline and holes as counter-clockwise film coordinates."""
    loops = [outer] + holes
    flat = [p for loop in loops for p in loop]
    tris = tessellate_polygon([[Vector((x, y, 0)) for x, y in loop] for loop in loops])
    n = len(flat)
    verts = [(x, y, z) for x, y in flat] + [(x, y, z + height) for x, y in flat]
    faces = []
    for a, b, c in tris:
        (xa, ya), (xb, yb), (xc, yc) = flat[a], flat[b], flat[c]
        if (xb - xa) * (yc - ya) - (yb - ya) * (xc - xa) < 0:
            b, c = c, b
        faces += [(n + a, n + b, n + c), (c, b, a)]
    start = 0
    for index, loop in enumerate(loops):
        k = len(loop)
        for i in range(k):
            a, b = start + i, start + (i + 1) % k
            faces.append((a, b, n + b, n + a) if index == 0 else (b, a, n + a, n + b))
        start += k
    return film.mesh(name, verts, faces, material, bevel)


def strokes(film, name, segments, width, z, height, material, bevel=0.0):
    """Many short straight bars in one mesh. segments: ((x0, y0), (x1, y1)) in film units."""
    verts, faces = [], []
    for p, q in segments:
        p, q = np.array(p, float), np.array(q, float)
        side = np.array([-(q - p)[1], (q - p)[0]])
        side *= width / 2 / np.linalg.norm(side)
        k = len(verts)
        verts += [(*c, h) for h in (z, z + height) for c in (p + side, p - side, q - side, q + side)]
        faces += [tuple(k + i for i in f) for f in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]
    return film.mesh(name, verts, faces, material, bevel)


# ---------------------------------------------------------------- materials
def materials(film):
    """Every surface of the film. Colours by eye, after the photograph."""
    violet = {"film_nm": 42, "film_ior": 1.6}      # thin oxide: violet that turns blue at a flat angle
    m = {
        "copper": worn(film.metal("copper", (0.88, 0.46, 0.28), 0.17), 0.14, 0.21),
        "lower": worn(film.metal("lower copper", (0.66, 0.38, 0.28), 0.28), 0.22, 0.34),
        "silicon": film.metal("silicon", (0.085, 0.105, 0.115), 0.30, film_nm=322, film_ior=1.46),
        "stack": matt(film.metal("stack", (0.115, 0.078, 0.185), 0.30, grain=0.12, grain_scale=9, **violet)),
        "mesh": matt(film.metal("ground mesh", (0.23, 0.145, 0.29), 0.36, **violet)),
        "guard": film.metal("guard", (0.17, 0.18, 0.17), 0.34, grain=0.3, grain_scale=12),
        "pad": probed(film.metal("pad", (0.86, 0.74, 0.55), 0.30)),
        "cell": film.metal("varactor", (0.80, 0.60, 0.34), 0.33, grain=0.3, grain_scale=12),
        "field": film.glow("field", BLUE, 0.0),
    }
    glow = next(n for n in m["cell"].node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    glow.inputs["Emission Color"].default_value = (*GOLD, 1)
    weave(m["mesh"])
    return m


def matt(material, share=0.7):
    """Half metal, half dull: a surface that also shows the shadows of the lines standing on it."""
    next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Metallic"].default_value = share
    return material


def worn(material, low, high):
    """Polished metal after handling. Close up: crystal grain and long faint scratches, in roughness, hardly in height. Both
    are finer than a pixel once the camera is far away, so the node "close" fades them out; broad uneven patches stay."""
    nt = material.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    coord = nt.nodes.new("ShaderNodeTexCoord")

    def noise(scale, detail, vector):
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = scale, detail
        nt.links.new(vector, n.inputs["Vector"])
        return n.outputs[0]

    def mixed(factor, a, b):
        n = nt.nodes.new("ShaderNodeMix")
        for value, socket in ((factor, "Factor"), (a, "A"), (b, "B")):
            if isinstance(value, float):
                n.inputs[socket].default_value = value
            else:
                nt.links.new(value, n.inputs[socket])
        return n.outputs["Result"]

    stretch = nt.nodes.new("ShaderNodeMapping")
    stretch.inputs["Rotation"].default_value = (0, 0, 0.6)
    stretch.inputs["Scale"].default_value = (90, 1.6, 20)
    nt.links.new(coord.outputs["Object"], stretch.inputs["Vector"])
    fine = mixed(0.3, noise(1, 3, stretch.outputs[0]), noise(55, 4, coord.outputs["Object"]))
    close = nt.nodes.new("ShaderNodeValue")
    close.name = "close"
    wear = mixed(close.outputs[0], mixed(0.45, 0.5, noise(0.9, 5, coord.outputs["Object"])), fine)
    rough = nt.nodes.new("ShaderNodeMapRange")
    for socket, value in (("From Min", 0.35), ("From Max", 0.65), ("To Min", low), ("To Max", high)):
        rough.inputs[socket].default_value = value
    nt.links.new(wear, rough.inputs["Value"])
    nt.links.new(rough.outputs[0], bsdf.inputs["Roughness"])
    return material


def probed(material):
    """Bond pad after the measurement: rough metal whose small facets each catch the light differently."""
    nt = material.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    coord, noise, bump = (nt.nodes.new(k) for k in ("ShaderNodeTexCoord", "ShaderNodeTexNoise", "ShaderNodeBump"))
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = 3.4, 2
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.8, 0.06
    nt.links.new(coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs[0], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return material


def weave(material, pitch=0.30):
    """Ground mesh: square holes at a fixed pitch, drawn in colour and roughness only."""
    nt = material.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    coord, brick, rough = (nt.nodes.new(k) for k in ("ShaderNodeTexCoord", "ShaderNodeTexBrick", "ShaderNodeMapRange"))
    solid = bsdf.inputs["Base Color"].default_value[:3]
    brick.offset = 0
    for socket, tint in (("Color1", 0.80), ("Color2", 0.80), ("Mortar", 1.0)):
        brick.inputs[socket].default_value = (*(c * tint for c in solid), 1)
    brick.inputs["Scale"].default_value, brick.inputs["Brick Width"].default_value = 1, pitch
    brick.inputs["Row Height"].default_value, brick.inputs["Mortar Size"].default_value = pitch, pitch * 0.22
    brick.inputs["Mortar Smooth"].default_value = 0.3
    rough.inputs["To Min"].default_value, rough.inputs["To Max"].default_value = 0.42, 0.36
    nt.links.new(coord.outputs["Object"], brick.inputs["Vector"])
    nt.links.new(brick.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(brick.outputs["Fac"], rough.inputs["Value"])
    nt.links.new(rough.outputs[0], bsdf.inputs["Roughness"])


# ---------------------------------------------------------------- the chip
def build_ground(film, m):
    """Silicon, the metal stack with its windows, the dense ground fields, the scribed slots along the choke."""
    film.prism("silicon", d.outline(d.DIE), SILICON - 1.6, 1.6, m["silicon"], 0.05)
    windows = [d.outline(w) for w in [d.OPENING, d.SMALL_WINDOW] + d.VARACTORS]
    plate(film, "stack", d.outline(d.SEAL), windows, SILICON + 0.001, -SILICON, m["stack"], 0.035)
    for i, poly in enumerate(d.GROUND):
        film.prism(f"ground {i}", d.outline(poly), 0, 0.10, m["mesh"], 0.03)
    for (x0, y0, x1, y1), way in d.DECAPS:
        n = 12
        bars = [((x0, y0 + (y1 - y0) * i / n), (x1, y0 + (y1 - y0) * i / n)) if way == "x" else
                ((x0 + (x1 - x0) * i / n, y0), (x0 + (x1 - x0) * i / n, y1)) for i in range(n + 1)]
        strokes(film, "decap", [(d.at(*p), d.at(*q)) for p, q in bars], 0.22, 0, 0.09, m["mesh"], 0.02)


def build_slots(film, m):
    """Row of short ribs on both sides of the choke, 47 um pitch as in the photograph."""
    ribs = []
    for (xa, ya), (xb, yb) in zip(d.CHOKE[:-2], d.CHOKE[1:-1]):
        a, b = np.array((xa, ya)), np.array((xb, yb))
        length = np.linalg.norm(b - a)
        along = (b - a) / length
        side = np.array([-along[1], along[0]])
        for offset in (-1.02, 1.02):
            for s in np.arange(1.2, length - 3.0, 4.7):
                p = a + along * s + side * offset
                ribs.append((p, p + along * 2.7))
    strokes(film, "ribs", ribs, 0.13, 0, 0.11, m["guard"], 0.02)


def build_metal(film, m):
    """The thick metal: coil, feed, choke, buffer outputs, with their vias and lower-metal crossings."""
    h = Z1 - Z0
    for name, path in d.TOP_RUNS.items():
        film.trace(name, path, d.TURN_W, Z0, h, m["copper"], 0.055)
    for sy in (1, -1):
        film.trace("feed", [(d.FEED_X - 0.35, sy * d.FEED_Y), (d.FEED_X, sy * d.FEED_Y), (d.FEED_WIDE_X, sy * d.FEED_WIDE_Y),
                            (d.FEED_END_X, sy * d.FEED_WIDE_Y)], d.FEED_WIDE_W, Z0, h, m["copper"], 0.055)
    film.trace("choke", d.CHOKE, d.CHOKE_W, Z0, h, m["copper"], 0.055)
    vias = []
    for upper, lower in d.OUTPUTS:
        film.trace("output", upper, d.OUTPUT_W, Z0, h, m["copper"], 0.055)
        film.trace("output", lower, d.OUTPUT_W, Z0, h, m["copper"], 0.055)
        film.trace("output under", [upper[-1], lower[0]], d.OUTPUT_W, 0.05, 0.16, m["lower"], 0.03)
        vias += [(x + dx, y + dy) for x, y in (upper[-1], lower[0]) for dx in (-0.18, 0.18) for dy in (-0.15, 0.15)]
    for path in (d.LEFT_UNDER, d.RIGHT_UNDER):
        film.trace("crossing", path, 0.95, 0.05, 0.16, m["lower"], 0.03)
        vias += [(x + dx, y + dy) for x, y in path for dx in (-0.2, 0.2) for dy in (-0.2, 0.2)]
    film.trace("supply", d.SUPPLY_TAP, 0.9, 0.05, 0.16, m["lower"], 0.03)
    vias += [(d.SUPPLY_TAP[0][0] + dx, dy) for dx in (-0.15, 0.15) for dy in (-0.25, 0, 0.25)]
    film.copies(film.slab("via", (0, 0, 0), (0.17, 0.17, 0.2), m["lower"], 0.02), [(x, y, 0.18) for x, y in vias])


def build_details(film, m):
    """Guard ring with its ticks, varactor cells, transistor core, pads, seal ring."""
    for i, run in enumerate(d.GUARD):
        film.trace(f"guard {i}", [d.at(*p) for p in run], 0.22, 0, 0.16, m["guard"], 0.03)
    strokes(film, "ticks", [(d.at(*p), d.at(*q)) for p, q in d.GUARD_TICKS], 0.26, 0, 0.16, m["guard"], 0.03)
    cells = []
    for window in d.VARACTORS:
        (x0, y0), (x1, y1) = d.at(*window[3]), d.at(*window[1])
        n = round((x1 - x0) / 0.42)
        cells += [((x0 + (x1 - x0) * (i + 0.5) / n, y0 + 0.13), (x0 + (x1 - x0) * (i + 0.5) / n, y1 - 0.13)) for i in range(n)]
    strokes(film, "varactors", cells, 0.24, SILICON, 0.30, m["cell"], 0.03)
    for part in d.CORE:
        film.prism("core", d.outline(part), 0, 0.22, m["guard"], 0.04)
    for (x0, y0), _, (x1, y1), _ in d.PADS:                  # sunk in their openings in the passivation
        film.prism("pad", d.outline(d.rect(x0, y0, x1, y1)), 0, 0.12, m["pad"], 0.04)
        plate(film, "opening", d.outline(d.rect(x0 - 4, y0 - 4, x1 + 4, y1 + 4)), [d.outline(d.rect(x0, y0, x1, y1))], 0, 0.42, m["stack"], 0.05)
    film.trace("seal", [d.at(*p) for p in d.SEAL], 0.35, 0, 0.18, m["guard"], 0.04)


# ---------------------------------------------------------------- the field
def front(t):
    """How far the light has run along the lines in this half cycle (0 to 1), and which way: with the current's sign."""
    half = (t - T_START) / (PERIOD / 2)
    return smooth(half % 1.0, 0.0, 0.64) if half > 0 else 0.0


def field_lines():
    """Traced lines of coil_field.lines(), kept on disk until the geometry or the tracing changes."""
    source = b"".join((Path(__file__).parent / name).read_bytes() for name in ("coil_data.py", "coil_field.py"))
    cache = kit.OUT / NAME / f"lines-{hashlib.sha256(source).hexdigest()[:12]}.npy"
    if not cache.exists():
        cache.parent.mkdir(parents=True, exist_ok=True)
        np.save(cache, field.lines())
    return np.load(cache)


def lines_at(shape, k, t):
    """The eight lines of set k at time t, and their psi: a line sits where current * psi = CONTOURS[k]."""
    i = max(1e-6, abs(current(t)) * smooth(t, T_START - 0.1, T_START + 0.3))
    psi = min(field.LEVELS[-1], max(field.LEVELS[0], field.CONTOURS[k] / i))
    x = (psi - field.LEVELS[0]) / (field.LEVELS[1] - field.LEVELS[0])
    j = min(len(field.LEVELS) - 2, int(x))
    return shape[:, k, j] * (1 - x + j) + shape[:, k, j + 1] * (x - j), psi


def tubes_at(shape, t, radius):
    """Vertices of thin tubes around all field lines at time t."""
    tubes = []
    for k in range(field.ORDERS):
        line, psi = lines_at(shape, k, t)
        thick = np.full(field.AZIMUTHS, radius * (1 - smooth(psi, field.CONTOURS[k] / 0.85, 0.90)))   # thins out on its way to the copper
        if k == 1:
            thick[::2] = 0           # of the inner set only the four over the corners: the others hide feed and crossings
        tangent = np.gradient(line, axis=1)
        tangent /= np.linalg.norm(tangent, axis=2, keepdims=True)
        flat = line[:, -1:, :] - line[:, :1, :]
        normal = np.cross(tangent, flat / np.linalg.norm(flat, axis=2, keepdims=True) + 1e-6)
        normal /= np.linalg.norm(normal, axis=2, keepdims=True)
        other = np.cross(tangent, normal)
        angles = 2 * math.pi * np.arange(SIDES) / SIDES
        ring = [line + thick[:, None, None] * (math.cos(a) * normal + math.sin(a) * other) for a in angles]
        tubes.append(np.stack(ring, 2))
    return np.concatenate(tubes).reshape(-1, 3)


def build_field(film, m, radius):
    """One mesh for all lines, with one absolute shape key per frame, so motion blur sees the motion."""
    shape = field_lines()
    count, points, sides = field.AZIMUTHS * field.ORDERS, field.POINTS, SIDES
    faces = [(b + p * sides + s, b + p * sides + (s + 1) % sides, b + (p + 1) * sides + (s + 1) % sides, b + (p + 1) * sides + s)
             for b in range(0, count * points * sides, points * sides) for p in range(points - 1) for s in range(sides)]
    ob = film.mesh("field lines", tubes_at(shape, 0, radius(0)), faces, m["field"], smooth_angle=3)
    along = ob.data.attributes.new("along", "FLOAT", "POINT")   # 0 on the floor inside the coil, 1 outside
    along.data.foreach_set("value", np.tile(np.repeat(np.linspace(0, 1, points), sides), count).astype(np.float32))
    ob.shape_key_add(name="base")
    keys = ob.data.shape_keys
    keys.use_relative = False
    frames = range(0, film.frames + 1)
    for f in frames:
        block = ob.shape_key_add(name=f"{f}", from_mix=False)
        block.data.foreach_set("co", tubes_at(shape, f / FPS, radius(f / FPS)).astype(np.float32).ravel())
    first, step = keys.key_blocks[1].frame, keys.key_blocks[2].frame - keys.key_blocks[1].frame
    film.bake(keys, "eval_time", lambda t: first + step * min(film.frames, t * FPS))
    fade_with_distance(m["field"])
    nodes = m["field"].node_tree.nodes
    film.bake(nodes["level"].outputs[0], "default_value", lambda t: level(t) * current(t) ** 2)
    film.bake(nodes["front"].outputs[0], "default_value", front)
    film.bake(nodes["sign"].outputs[0], "default_value", lambda t: 1.0 if current(t) >= 0 else 0.0)
    return ob


def fade_with_distance(material):
    """Emission = level (energy in the field) x B^0.7 x front; |B| of this coil falls close to (13 / r)^3 in the arches (capped inside).
    The front lights each line from the end where the field comes from, so the two half cycles look different.
    The lines only add light: no shadow, nothing left when the current is zero."""
    nt = material.node_tree

    def node(kind, operation=None, name=None, **inputs):
        n = nt.nodes.new(kind)
        if operation:
            n.operation = operation
        if name:
            n.name = name
        for key, value in inputs.items():
            n.inputs[int(key[1:])].default_value = value
        return n

    def link(a, b, socket=0):
        nt.links.new(a.outputs[0] if hasattr(a, "outputs") else a, b.inputs[socket])
        return b

    size = node("ShaderNodeVectorMath", "LENGTH")
    nt.links.new(node("ShaderNodeNewGeometry").outputs["Position"], size.inputs[0])
    fall = link(size.outputs["Value"], node("ShaderNodeMath", "DIVIDE", _0=13.0), 1)
    power = link(link(fall, node("ShaderNodeMath", "POWER", _1=2.2)), node("ShaderNodeMath", "MINIMUM", _1=3.0))
    level_, front_, sign = (node("ShaderNodeValue", name=n) for n in ("level", "front", "sign"))
    along = node("ShaderNodeAttribute")
    along.attribute_name = "along"
    back = link(along.outputs["Fac"], node("ShaderNodeMath", "SUBTRACT", _0=1.0), 1)
    way = node("ShaderNodeMix")                                     # distance from the end the field comes from
    for source, socket in ((sign.outputs[0], "Factor"), (back.outputs[0], "A"), (along.outputs["Fac"], "B")):
        nt.links.new(source, way.inputs[socket])
    head = link(front_, node("ShaderNodeMath", "MULTIPLY", _1=1.6))
    gap = link(way.outputs["Result"], link(head, node("ShaderNodeMath", "SUBTRACT")), 1)
    lit = node("ShaderNodeMapRange")
    lit.interpolation_type = "SMOOTHSTEP"
    lit.inputs["From Min"].default_value, lit.inputs["From Max"].default_value = 0.0, 0.6
    link(gap, lit)
    ray, seen = nt.nodes.new("ShaderNodeLightPath"), node("ShaderNodeMapRange")
    seen.inputs["To Min"].default_value, seen.inputs["To Max"].default_value = FIELD_GAIN * FIELD_LIGHT, FIELD_GAIN
    nt.links.new(ray.outputs["Is Camera Ray"], seen.inputs["Value"])
    height = node("ShaderNodeSeparateXYZ")
    nt.links.new(nt.nodes["Geometry"].outputs["Position"], height.inputs[0])
    sink = node("ShaderNodeMapRange")                                    # the lens loses a line where it dips into the coil
    sink.interpolation_type = "SMOOTHSTEP"
    for socket, value in (("From Min", 0.0), ("From Max", 2.2), ("To Min", 0.12), ("To Max", 1.0)):
        sink.inputs[socket].default_value = value
    nt.links.new(height.outputs["Z"], sink.inputs["Value"])
    result = power
    for factor in (level_, lit, seen, sink):
        result = link(factor, link(result, node("ShaderNodeMath", "MULTIPLY")), 1)
    light, clear, both = (nt.nodes.new(k) for k in ("ShaderNodeEmission", "ShaderNodeBsdfTransparent", "ShaderNodeAddShader"))
    light.inputs["Color"].default_value = (*BLUE, 1)
    nt.links.new(result.outputs[0], light.inputs["Strength"])
    nt.links.new(light.outputs[0], both.inputs[0])
    nt.links.new(clear.outputs[0], both.inputs[1])
    nt.links.new(both.outputs[0], next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL").inputs["Surface"])


FIELD_GAIN = 1.0           # as the lens sees the lines
FIELD_LIGHT = 6.0          # how much more they light the metal than the lens is shown


# ---------------------------------------------------------------- camera
def spline(times, values):
    """Smooth curve through (time, value): already moving at the first key, at rest at the last, no stop between."""
    x, y = np.array(times, float), np.array(values, float)
    h, n = np.diff(x), len(x)
    m = np.zeros((n, n))
    r = np.zeros(n)
    m[0, 0], m[0, 1], r[0] = 2, 1, 3 * (y[1] - y[0]) / h[0]
    m[-1, -1] = 1
    for i in range(1, n - 1):
        m[i, i - 1], m[i, i], m[i, i + 1] = h[i], 2 * (h[i - 1] + h[i]), h[i - 1]
        r[i] = 3 * (h[i] * (y[i] - y[i - 1]) / h[i - 1] + h[i - 1] * (y[i + 1] - y[i]) / h[i])
    v = np.linalg.solve(m, r)

    def at(t):
        t = min(x[-1], max(x[0], t))
        i = min(n - 2, int(np.searchsorted(x, t, "right")) - 1)
        u = (t - x[i]) / h[i]
        return float((1 + 2 * u) * (1 - u) ** 2 * y[i] + u * (1 - u) ** 2 * h[i] * v[i]
                     + u * u * (3 - 2 * u) * y[i + 1] + u * u * (u - 1) * h[i] * v[i + 1])
    return at


#            t    target x, y, z       distance  height angle  azimuth  opening
WIDE = [(0.0, (-7.0, 2.0, 1.45), 12.4, 7.4, 11.8, 0.12),
        (2.0, (-6.6, 1.6, 1.5), 18.0, 8.5, 11.0, 0.16),
        (4.0, (0.5, 0.5, 3.8), 130.0, 19.0, 5.0, 0.6),
        (5.8, (4.0, 0.5, 4.0), 180.0, 30.0, -1.0, 0.7),
        (8.55, (-2.5, 0.0, 0.0), 256.0, 50.0, -9.0, 0.7)]
TALL = [(0.0, (1.5, 7.6, 1.0), 12.9, 10.7, 100.0, 0.12),
        (2.0, (0.5, 7.2, 1.2), 19.0, 12.0, 98.0, 0.16),
        (4.0, (5.0, 1.2, 4.6), 122.0, 21.0, 90.0, 0.6),
        (5.8, (7.5, 1.0, 5.0), 166.0, 31.0, 85.0, 0.7),
        (8.55, (7.5, 4.4, 0.0), 214.0, 54.0, 79.0, 0.7)]
LENS = 100


def camera_path(cut):
    """Functions of time: eye, target, focus, distance, opening. Azimuth 0 looks along +y, 90 along +x."""
    keys = WIDE if cut == "wide" else TALL
    times = [k[0] for k in keys]
    aim = [spline(times, [k[1][c] for k in keys]) for c in range(3)]
    far = spline(times, [math.log(k[2]) for k in keys])
    height, turn, opening = (spline(times, [k[c] for k in keys]) for c in (3, 4, 5))
    near = (-7.6, -0.8, Z1) if cut == "wide" else (-3.4, 8.4, Z1)

    def target(t):
        return tuple(a(t) for a in aim)

    def distance(t):
        return math.exp(far(t)) * (1 + 0.012 * smooth(t, 7.0, 13.0))     # the crane never quite stops

    def eye(t):
        e, a, r = math.radians(height(t)), math.radians(turn(t)), distance(t)
        x, y, z = target(t)
        return x - r * math.cos(e) * math.sin(a), y - r * math.cos(e) * math.cos(a), z + r * math.sin(e)

    def focus(t):
        return mix(near, (3.0, 0.0, Z1), smooth(t, 2.0, 4.2))

    return eye, target, focus, distance, lambda t: max(0.0, opening(t))


# ---------------------------------------------------------------- light
def lights(film):
    """Three cards and two weak helpers. A tall narrow strip behind the coil draws its edges; a long one above keeps them drawn while the
    camera backs away; a large soft one, placed where the last picture mirrors it, comes up with the crane."""
    wide = film.cut == "wide"
    home = (-7.0, 0.0, 1.0) if wide else (0.0, 8.0, 1.0)

    def around(azimuth, distance, z):
        a = math.radians(azimuth + (0 if wide else 90))
        return home[0] + distance * math.sin(a), home[1] + distance * math.cos(a), z

    upright = film.card((0, 1, 0), (0, 0, 0), (1.6, 60), 1, (1, 0.80, 0.60))
    film.bake_aim(upright, lambda t: around(mix(46 if wide else 38, 5, smooth(t, -1.3, 3.0)), 80, 30), lambda t: home)
    film.bake(upright.data, "energy", lambda t: 3000 * smooth(t, -1.0, 0.6) * (1 - 0.5 * smooth(t, 0.9, 2.4)) * (1 - smooth(t, 2.5, 3.6)))
    flag(film, upright, GROUND)
    long = film.card(around(8, 30, 74), (0, 0, 0), (44, 1.6), 1, (1, 0.93, 0.85))
    long.data.spread = math.radians(75)
    flag(film, long, ("pad", "silicon", "varactors") + GROUND)
    fade = (6.2, 8.6) if wide else (5.3, 7.3)                         # gone before the nearest copper mirrors it
    film.bake(long.data, "energy", lambda t: 7000 * smooth(t, 1.8, 3.8) * (1 - 0.94 * smooth(t, *fade)))
    low = film.card(around(8, 30, 74), (0, 0, 0), (44, 12), 1, (1, 0.93, 0.85))              # just enough to see what the metal stands on
    flag(film, low, GROUND, "INCLUDE")
    film.bake(low.data, "energy", lambda t: mix(14000, 8500, smooth(t, 6.4, 8.8)) * smooth(t, 1.8, 3.8))
    rim = film.card(around(-70, 75, 14), (0, 0, 0), (2, 50), 1, (0.55, 0.75, 1))
    flag(film, rim, ("pad",))
    film.bake(rim.data, "energy", lambda t: mix(300, 3600, smooth(t, 1.8, 4.0)) * (1 - 0.85 * smooth(t, 6.5, 8.7)))
    overhead(film, (22.0, 10.0) if wide else (20.0, 7.0))


def flag(film, light, names, state="EXCLUDE"):
    """Keep a light off the objects with these names, as a black flag on a stand would; state INCLUDE: light only them."""
    chosen = bpy.data.collections.new("flagged")
    film.scene.collection.children.link(chosen)
    for ob in film.scene.collection.objects:
        if ob.name.startswith(names):
            chosen.objects.link(ob)
    light.light_linking.receiver_collection = chosen
    for item in chosen.collection_objects:
        item.light_linking.link_state = state


GROUND = ("stack", "ground", "decap")      # object names of everything flat


def overhead(film, bright, height=300.0):
    """The large card. A point p of the chip mirrors the ceiling at p + (p - eye) * height / eye.z, so the card is hung where
    the last picture shows its reflection at `bright`; sizes are given on the chip."""
    eye = camera_path(film.cut)[0](SECONDS)
    zoom = height / eye[2]
    centre = tuple(b + (b - e) * zoom for b, e in zip(bright, eye))
    softbox(film, lambda t: OVERHEAD * smooth(t, 5.8, 8.9), centre, 72 if film.cut == "wide" else -10, 1 + zoom, height)


def softbox(film, brightness, centre, angle, scale, height):
    """Large overhead card without an edge: a wide faint glow and one long soft band across it, both fading to nothing."""
    glow = film.glow("softbox", (1.0, 0.86, 0.72), 0)
    nt = glow.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    coord = nt.nodes.new("ShaderNodeTexCoord")

    def math_node(operation, a, b=None):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = operation
        for socket, value in zip(n.inputs, (a, b)):
            if value is None:
                continue
            if isinstance(value, (int, float)):
                socket.default_value = value
            else:
                nt.links.new(value, socket)
        return n.outputs[0]

    def bell(centre, angle, half_length, half_width, peak):
        place = nt.nodes.new("ShaderNodeMapping")
        place.vector_type = "TEXTURE"
        place.inputs["Location"].default_value = (*centre, 0)
        place.inputs["Rotation"].default_value = (0, 0, math.radians(angle))
        place.inputs["Scale"].default_value = (half_length, half_width, 1)
        size = nt.nodes.new("ShaderNodeVectorMath")
        size.operation = "LENGTH"
        nt.links.new(coord.outputs["Object"], place.inputs["Vector"])
        nt.links.new(place.outputs[0], size.inputs[0])
        r2 = math_node("MULTIPLY", size.outputs["Value"], size.outputs["Value"])
        return math_node("MULTIPLY", math_node("EXPONENT", math_node("MULTIPLY", r2, -0.7)), peak)

    total = math_node("ADD", bell(centre, 0, 27 * scale, 20 * scale, 0.16), bell(centre, angle, 20 * scale, 7 * scale, 1.0))
    result = math_node("MULTIPLY", total, 0.0)
    nt.links.new(result, bsdf.inputs["Emission Strength"])
    x, y, r = *centre, 75 * scale
    ob = film.mesh("softbox", [(x - r, y - r, 0), (x - r, y + r, 0), (x + r, y + r, 0), (x + r, y - r, 0)], [(0, 1, 2, 3)], glow)
    ob.location = (0, 0, height)
    ob.visible_camera = False
    film.bake(result.node.inputs[1], "default_value", brightness)


OVERHEAD = 1.5             # radiance of the overhead band


def build(film):
    film.scene.render.motion_blur_shutter = 0.3                       # the lines swell fast; keep them thin
    film.scene.cycles.transparent_max_bounces = 48                    # the field lines are transparent tubes
    m = materials(film)
    build_ground(film, m)
    build_slots(film, m)
    build_metal(film, m)
    build_details(film, m)
    eye, target, focus, distance, opening = camera_path(film.cut)
    build_field(film, m, lambda t: 0.00023 * distance(t) ** 1.0 + 0.0008)
    film.bake_input(m["cell"], "Emission Strength", lambda t: 1.7 * (t > T_START + PERIOD / 4) * electric(t))
    lights(film)
    for metal in (m["copper"], m["lower"]):
        film.bake(metal.node_tree.nodes["close"].outputs[0], "default_value", lambda t: 1 - smooth(t, 2.4, 3.8))
    film.camera(eye, target, lambda t: LENS, focus, opening)


def anchors(film):
    arch = lines_at(field_lines(), 0, SECONDS - 1 / FPS)[0][3 if film.cut == "wide" else 1]
    return {"coil": (0, 0, Z1), "varactor bank": (*d.at(510.5, 158.5), 0), "choke": (*d.at(655.5, 152), Z1),
            "choke left edge": (d.CHOKE[0][0] - d.CHOKE_W / 2, *d.at(0, 290)[1:], Z1), "choke right edge": (d.CHOKE[2][0] + d.CHOKE_W / 2, *d.at(0, 290)[1:], Z1),
            "field line": tuple(map(float, arch[arch[:, 2].argmax()]))}


kit.main(__name__, globals())
