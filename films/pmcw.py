"""pmcw: one chip, one radar. A 10 second film of the lab's 76 GHz Doppler-assisted PMCW radar chip.

Two shots. First the light is drawn out along the bond pads, one after another. Then the camera glides along the signal
path (receiver, triplers) and, without stopping, climbs until the whole die lies in the frame as in its photograph.

Measured: the layout. Every pad, rail, transformer, folded line and window of `pmcw_data.py` is traced from the
published photograph of the die (1.55 mm x 1 mm, 65 nm CMOS; doi 10.1109/RFIC70222.2026.11602168, Fig. 6a).
One scene unit is 25 um, so the die is 62 units wide; the plan is to scale everywhere.
Computed: how the colours of the surface move. They are thin-film interference of a clear oxide (n = 1.46) on a darker
body, so they change with the angle of view: the clear windows go from violet-blue at a low angle (where the light is
blue too) through teal and green to lime from above. Depth of field, reflections and motion blur come from the path tracer.
Chosen by eye: every height and gap between the metal layers (exaggerated, and the glass between them is left out); the
oxide thicknesses, their slow unevenness and the bodies' index and faint tint, picked so that the view from above has the
photograph's colours, only deeper; the metal fill squares (the photograph shows their slanted lattice but does not resolve
them: here 2.9 um pitch); the dark specks on the wide metal; metal colours, light and camera.
"""
import math

import bpy
import numpy as np
from mathutils import Matrix
from PIL import Image, ImageDraw

import kit
import pmcw_data as chip
from kit import mix, smooth

NAME, SECONDS = "pmcw", 10

W, H = chip.SIZE
UNIT = chip.MICRON / 25  # scene units per photograph pixel
DIE = (W * UNIT, H * UNIT)

# (underside, height) of each layer in scene units: by eye, for the picture, not the process.
# The surface of the die is z = 0 and polished flat; metal stands on it.
LOWER = (0.004, 0.07)
UPPER = (0.09, 0.17)
TOP = (0.28, 0.15)
TAP = (0.20, 0.19)  # aluminium posts from the upper copper to the bars that cross it
PAD_TOP = 0.05
# oxide thickness in nm: by eye, so that the view from above has the photograph's colours. Windows: middle, edge.
NM = {"fill": 91.5, "floor": 190, "window": (376, 362), "tripler window": (392, 374), "seal": 366}
THICK = 7.0


def at(x, y, z=0.0):
    """Photograph pixel to scene position."""
    return ((x - W / 2) * UNIT, (H / 2 - y) * UNIT, z)


def flat(points):
    return [at(*p[:2])[:2] for p in points]


def mirrored(path):
    return [(2 * chip.MIRROR_X - p[0], *p[1:]) for p in path]


def rounded(path, steps=6):
    """Replace each corner that carries a radius (x, y, r) by an arc."""
    out = []
    for i, p in enumerate(path):
        if len(p) < 3:
            out.append(p)
            continue
        c, r = np.array(p[:2], float), p[2]
        a, b = (np.array(path[j][:2], float) - c for j in (i - 1, i + 1))
        a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
        out += [tuple(c + r * (a * (1 - math.sin(u)) + b * (1 - math.cos(u)))) for u in np.linspace(0, math.pi / 2, steps)]
    return out


# ---------------------------------------------------------------- geometry
class Die:
    """Places traced shapes on the film's scene, one method per kind of shape."""

    def __init__(self, film, mats):
        self.f, self.m = film, mats

    def line(self, name, path, width, layer, material, bevel):
        z, h = layer
        return self.f.trace(name, flat(path), width * UNIT, z, h, material, bevel)

    def box(self, name, r, layer, material, bevel):
        x0, y0, x1, y1 = r
        (z, h), c = layer, at((x0 + x1) / 2, (y0 + y1) / 2)
        return self.f.slab(name, (c[0], c[1], z), ((x1 - x0) * UNIT, (y1 - y0) * UNIT, h), material, bevel)

    def outline(self, name, points, layer, material, bevel):
        pts = flat(points)
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1]))
        return self.f.prism(name, pts if area > 0 else pts[::-1], *layer, material, bevel)

    def comb(self, name, spec, layer, material, bevel):
        """Straight rail with teeth on one side."""
        x0, x1, y0, y1, teeth = spec
        down = bool(teeth) and teeth[0][2] > y1
        tooth_side, plain = (y1, y0) if down else (y0, y1)
        pts = [(x0, plain), (x1, plain), (x1, tooth_side)]
        for a, b, y in sorted(teeth, reverse=True):
            pts += [(b, tooth_side), (b, y), (a, y), (a, tooth_side)]
        self.outline(name, _drop_repeats(pts + [(x0, tooth_side)]), layer, material, bevel)


def _drop_repeats(pts):
    return [p for i, p in enumerate(pts) if p != pts[i - 1]]


def boxes(film, name, rects, z0, z1, chamfer, material, flanks=None):
    """Very many chamfered boxes as one mesh. rects: array of x0, y0, x1, y1 in scene units.
    `flanks`: another material for everything but the tops."""
    r = np.asarray(rects, float)
    n, c = len(r), chamfer
    x0, y0, x1, y1 = r.T
    ring = lambda d, z: np.stack([np.stack([x, y, np.full(n, z)], 1) for x, y in ((x0 + d, y0 + d), (x1 - d, y0 + d), (x1 - d, y1 - d), (x0 + d, y1 - d))], 1)
    verts = np.concatenate([ring(0, z0), ring(0, z1 - c), ring(c, z1)], 1).reshape(-1, 3)
    quad = [(8, 9, 10, 11)] + [(a + k, a + (k + 1) % 4, a + 4 + (k + 1) % 4, a + 4 + k) for a in (0, 4) for k in range(4)]
    loops = (np.array(quad)[None] + 12 * np.arange(n)[:, None, None]).reshape(-1)
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(verts))
    me.vertices.foreach_set("co", verts.ravel())
    me.loops.add(len(loops))
    me.loops.foreach_set("vertex_index", loops)
    me.polygons.add(len(loops) // 4)
    me.polygons.foreach_set("loop_start", np.arange(0, len(loops), 4))
    me.polygons.foreach_set("loop_total", np.full(len(loops) // 4, 4))
    me.shade_flat()  # new meshes are smooth by default, which would turn every square into a small dome
    me.update()
    me.materials.append(material)
    if flanks:
        me.materials.append(flanks)
        me.polygons.foreach_set("material_index", np.tile([0] + [1] * 8, n))
    ob = bpy.data.objects.new(name, me)
    film.scene.collection.objects.link(ob)
    return ob


# ---------------------------------------------------------------- metal fill
def keep_out():
    """Picture of the die (2 pixels per photograph pixel) that is white where no fill square may lie."""
    im = Image.new("L", (2 * W, 2 * H), 255)
    d = ImageDraw.Draw(im)
    ring = np.array(chip.SEAL, float)
    inner = [tuple(2 * (p + np.sign(np.array([W / 2, H / 2]) - p) * 9)) for p in ring]
    d.polygon(inner, fill=0)

    def rect(r, gap):
        d.rectangle([2 * (r[0] - gap), 2 * (r[1] - gap), 2 * (r[2] + gap), 2 * (r[3] + gap)], fill=255)

    def path(p, width, gap):
        half = width / 2 + gap
        for a, b in zip(p, p[1:]):
            if a[0] == b[0] or a[1] == b[1]:
                rect((min(a[0], b[0]) - half, min(a[1], b[1]) - half, max(a[0], b[0]) + half, max(a[1], b[1]) + half), 0)
            else:
                d.line([(2 * a[0], 2 * a[1]), (2 * b[0], 2 * b[1])], fill=255, width=round(4 * half))

    for r in chip.PADS:
        rect(r, 9)
    for r in chip.WINDOWS_RX + chip.WINDOWS_TX + chip.WINDOWS_TRIPLER + chip.WINDOWS_BUFFER:
        rect(r, 0)
    for p in chip.RAILS:
        path(p, chip.RAIL_WIDTH, 2.5)
    for x0, x1, y0, y1, teeth in chip.COMBS + [(173, 1403, 169.5, 184, [(173, 187.5, 414), (559, 573.5, 221)])]:
        rect((x0, y0, x1, y1), 2.5)
        for a, b, y in teeth:
            rect((a, min(y, y0), b, max(y, y1)), 2.5)
    for p in chip.WOVEN:
        path(p, chip.WOVEN_WIDTH, 0.5)
    for x, a, b in chip.STUBS:
        rect((x - 5.5, min(a, b), x + 5.5, max(a, b)), 0.5)
    for a, y, b in chip.SIDE_STUBS:
        rect((min(a, b), y - 5.5, max(a, b), y + 5.5), 0.5)
    for p, w in chip.LO_LINES + chip.DOPPLER_LINES:
        path(p, w, 2)
    path([(1067, 1029), (1067, 771)], chip.TRIPLER_WIDTH, 2)
    for r in chip.BUFFER_BLOCKS + chip.BLOCKS + chip.DOPPLER_BLOCKS + doppler_cells():
        rect(r, 2)
    return np.asarray(im) > 127


def doppler_cells():
    return [(x - 21, chip.DOPPLER_CELL_Y - 20, x + 21, chip.DOPPLER_CELL_Y + 20) for x in chip.DOPPLER_CELLS]


def fill_squares(pitch=3.9, side=3.7, slope=0.1):
    """Squares on a slanted lattice, as on the die (its rows step by one about every 62 pixels), clear of everything else."""
    n = int(W / pitch) + 60
    i, j = np.meshgrid(np.arange(-60, n), np.arange(-60, n))
    x, y = (i * pitch - j * pitch * slope).ravel(), (j * pitch + i * pitch * slope).ravel()
    ok = (x > 20) & (x < W - 20) & (y > 20) & (y < H - 20)
    x, y, blocked, s = x[ok], y[ok], keep_out(), side / 2
    free = np.ones(len(x), bool)
    for dx in (-s, 0, s):
        for dy in (-s, 0, s):
            free &= ~blocked[(2 * (y + dy)).astype(int), (2 * (x + dx)).astype(int)]
    x, y = (x[free] - W / 2) * UNIT, (H / 2 - y[free]) * UNIT
    s *= UNIT
    return np.stack([x - s, y - s, x + s, y + s], 1)


# ---------------------------------------------------------------- the chip
def oxide_on(film, name, rough, index, tint=(1, 1, 1)):
    """Clear oxide (n = 1.46) on a dark body of refractive index `index`: the colour is pure
    interference and moves with angle. `tint` is the body's own faint colour."""
    m, b = film._principled(name)
    b.inputs["Base Color"].default_value, b.inputs["Specular Tint"].default_value = (0, 0, 0, 1), (*tint, 1)
    b.inputs["IOR"].default_value, b.inputs["Roughness"].default_value = index, rough
    b.inputs["Thin Film IOR"].default_value = 1.46
    own = m.node_tree.nodes.new("ShaderNodeAttribute")
    own.attribute_name = "nm"  # thickness is written on the mesh, see `coat`
    m.node_tree.links.new(own.outputs["Fac"], b.inputs["Thin Film Thickness"])
    return m


def coat(ob, nm):
    """Write the oxide thickness, one value or one per corner of the mesh, on an object with an `oxide_on` material."""
    values = np.broadcast_to(np.asarray(nm, np.float32), len(ob.data.vertices)).copy()
    ob.data.attributes.new("nm", "FLOAT", "POINT").data.foreach_set("value", values)
    return ob


def uneven(x, y, seed=3):
    """Slow variation between about -1 and 1 over the die, for a polish that is never quite even. A sum of a few long waves."""
    rng, out = np.random.default_rng(seed), 0
    for size in (34, 21, 13, 8, 5):
        turn, phase = rng.uniform(0, 2 * math.pi, 2)
        out = out + math.sqrt(size / 34) * np.sin((x * math.cos(turn) + y * math.sin(turn)) * 2 * math.pi / size + phase)
    return out / 2.2


def specked(film, name, color, rough, grain, speck):
    """Metal with fine grain and dark specks. grain: (amount, scale); speck: (scale, share from, share to, darkness)."""
    m = film.metal(name, color, rough, grain=grain[0], grain_scale=grain[1])
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    coord = next(n for n in nt.nodes if n.type == "TEX_COORD")
    noise, ramp, tone, dent = (nt.nodes.new(k) for k in ("ShaderNodeTexNoise", "ShaderNodeMapRange", "ShaderNodeMix", "ShaderNodeBump"))
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value, noise.inputs["Roughness"].default_value = speck[0], 3, 0.62
    ramp.interpolation_type = "SMOOTHSTEP"
    ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value = speck[1:3]
    tone.data_type = "RGBA"
    tone.inputs[6].default_value, tone.inputs[7].default_value = (*(speck[3] * np.array(color)), 1), (*color, 1)
    dent.inputs["Strength"].default_value, dent.inputs["Distance"].default_value = 0.35, 0.02
    nt.links.new(coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs[0], ramp.inputs["Value"])
    nt.links.new(ramp.outputs[0], tone.inputs[0])
    nt.links.new(tone.outputs[2], b.inputs["Base Color"])
    nt.links.new(ramp.outputs[0], dent.inputs["Height"])
    fine = b.inputs["Normal"].links[0].from_socket
    nt.links.new(fine, dent.inputs["Normal"])
    nt.links.new(dent.outputs["Normal"], b.inputs["Normal"])
    return m


def materials(film):
    m = {}
    m["floor"] = oxide_on(film, "floor", 0.10, index=1.85, tint=(1.0, 0.94, 0.90))
    m["fill"] = oxide_on(film, "fill", 0.08, index=3.4, tint=(1.0, 0.70, 0.98))
    m["window"] = oxide_on(film, "window", 0.04, index=3.4, tint=(1.0, 1.0, 0.84))
    m["seal"] = oxide_on(film, "seal", 0.08, index=3.0)
    copper = dict(grain=(0.30, 14), speck=(3.2, 0.30, 0.38, 0.45))
    m["lower"] = specked(film, "lower", (0.27, 0.11, 0.07), 0.20, **copper)
    m["upper"] = specked(film, "upper", (0.33, 0.125, 0.085), 0.11, **copper)
    m["line"] = film.metal("line", (0.35, 0.130, 0.085), 0.10, grain=0.25, grain_scale=14)
    m["top"] = film.metal("top", (0.27, 0.215, 0.09), 0.17, grain=0.25, grain_scale=14)
    m["pad"] = specked(film, "pad", (0.33, 0.285, 0.20), 0.20, grain=(0.35, 5), speck=(7.5, 0.34, 0.41, 0.25))
    m["trench"] = film.plastic("trench", (0.004, 0.004, 0.005), 0.25, ior=1.6)
    m["silicon"] = film.metal("silicon", (0.10, 0.10, 0.11), 0.35, grain=0.4, grain_scale=2)
    return m


def build_die(film):
    m = materials(film)
    d = Die(film, m)
    film.slab("silicon", (0, 0, -THICK), (DIE[0], DIE[1], THICK - 0.05), m["silicon"], 0.03)
    coat(film.slab("floor", (0, 0, -0.06), (DIE[0] - 0.1, DIE[1] - 0.1, 0.05), m["floor"], 0.0), NM["floor"])
    r = fill_squares()  # flat tiles, flush with the surface
    corners = np.stack([r[:, [0, 1]], r[:, [2, 1]], r[:, [2, 3]], r[:, [0, 3]]], 1).reshape(-1, 2)
    fill = film.mesh("fill", np.column_stack([corners, np.zeros(len(corners))]), np.arange(len(corners)).reshape(-1, 4), m["fill"])
    middle = np.repeat(r[:, :2] + (r[:, 2:] - r[:, :2]) / 2, 4, axis=0)
    coat(fill, NM["fill"] + 2.6 * uneven(*middle.T))
    for r in chip.WINDOWS_RX + chip.WINDOWS_TX + chip.WINDOWS_BUFFER:
        window(d, r, *NM["window"])
    for r in chip.WINDOWS_TRIPLER:
        window(d, r, *NM["tripler window"])
    build_edge(d)
    build_pads(d)
    build_power(d)
    build_transformers(d)
    build_triplers(d)
    build_buffer(d)
    build_doppler(d)


def window(d, r, middle, edge, soft=16):
    """Clear window: a flat sheet whose oxide is a little thinner within `soft` pixels of its edge, as the photograph's colours show."""
    x, y = np.meshgrid(np.linspace(r[0], r[2], 41), np.linspace(r[3], r[1], 41))
    inside = np.minimum(np.minimum(x - r[0], r[2] - x), np.minimum(y - r[1], r[3] - y)) / soft
    u = np.clip(inside, 0, 1)
    xs, ys, _ = at(x, y)
    verts = np.stack([xs, ys, np.full_like(xs, -0.004)], -1).reshape(-1, 3)
    coat(d.f.mesh("window", verts, grid_faces(41, 41), d.m["window"]), (edge + (middle - edge) * u * u * (3 - 2 * u) + 1.5 * uneven(xs, ys)).ravel())


def build_edge(d):
    """Seal ring: a bright gap between the fill and an outer wall of metal, with cut corners."""
    m = d.m
    coat(d.f.trace("gap", flat(chip.SEAL), chip.SEAL_WIDTH * UNIT, -0.02, 0.022, m["seal"], 0, closed=True), NM["seal"])
    ring = np.array(chip.SEAL, float)
    outer = [tuple(p - np.sign(np.array([W / 2, H / 2]) - p) * 10) for p in ring]
    d.f.trace("wall", flat(outer), 5 * UNIT, 0, 0.06, m["lower"], 0.02, closed=True)
    for p in chip.CORNER_PLATES:
        d.outline("corner", p, (0, 0.08), m["upper"], 0.02)
    for p in chip.CORNER_MARKS:
        coat(d.line("mark", p, 8, (0.08, 0.004), m["seal"], 0), NM["seal"])


def build_pads(d):
    """Aluminium plates, each in a dark trench where the passivation is opened."""
    for x0, y0, x1, y1 in chip.PADS:
        d.box("trench", (x0 - 4.5, y0 - 4.5, x1 + 4.5, y1 + 4.5), (-0.02, 0.025), d.m["trench"], 0)
        d.box("pad", (x0, y0, x1, y1), (0, PAD_TOP), d.m["pad"], 0.022)


def build_power(d):
    m = d.m
    for p in chip.RAILS:
        d.line("rail", p, chip.RAIL_WIDTH, UPPER, m["upper"], 0.05)
    for p in chip.RAIL_OUTLINES:
        d.outline("rail", p, UPPER, m["upper"], 0.05)
    for spec in chip.COMBS:
        d.comb("rail", spec, UPPER, m["upper"], 0.05)
    for r in chip.TRIPLER_RAILS:
        d.box("rail", r, UPPER, m["upper"], 0.05)
    for x, a, b in chip.STUBS:
        d.box("stub", (x - 5.5, min(a, b), x + 5.5, max(a, b)), LOWER, m["lower"], 0.02)
    for a, y, b in chip.SIDE_STUBS:
        d.box("stub", (min(a, b), y - 5.5, max(a, b), y + 5.5), LOWER, m["lower"], 0.02)
    for p in chip.WOVEN:
        weave(d, p)


def weave(d, path, pitch=5.0):
    """Woven strap: two thin edges joined by rungs."""
    half, z = chip.WOVEN_WIDTH / 2, LOWER
    for a, b in zip(path, path[1:]):
        a, b = np.array(a), np.array(b)
        length = np.linalg.norm(b - a)
        u = (b - a) / length
        v = np.array([-u[1], u[0]])
        for side in (-1, 1):
            off = v * side * (half - 1.5)
            d.line("strap", [a + off, b + off], 3, z, d.m["lower"], 0.015)
        rungs = [a + u * s for s in np.arange(pitch / 2, length, pitch)]
        rects = [(*np.minimum(p - v * half - u, p + v * half + u), *np.maximum(p - v * half - u, p + v * half + u)) for p in rungs]
        rects = [(*at(r[0], r[3])[:2], *at(r[2], r[1])[:2]) for r in rects]
        boxes(d.f, "rungs", rects, z[0], z[0] + z[1] - 0.01, 0.012, d.m["lower"])


def build_transformers(d):
    m = d.m
    for r in chip.FEEDS:
        d.box("feed", r, (0, 0.03), m["lower"], 0.008)
    for p, w in chip.COPPER_LOWER:
        d.line("coil lower", p, w, LOWER, m["lower"], 0.025)
    for p, w in chip.COPPER_UPPER:
        d.line("coil upper", p, w, UPPER, m["upper"], 0.05)
    for p, w in chip.ALUMINIUM:
        d.line("coil top", p, w, TOP, m["top"], 0.045)
    for r in chip.ALUMINIUM_BARS:
        d.box("bar", r, TOP, m["top"], 0.045)
    for r in chip.ALUMINIUM_TAPS:
        d.box("tap", r, TAP, m["top"], 0.03)
    for r in chip.BLOCKS:
        d.box("block", r, (0, 0.05), m["lower"], 0.015)


def build_triplers(d):
    m = d.m
    for p in chip.TRIPLER_LINES + [mirrored(p) for p in chip.TRIPLER_LINES] + chip.TRIPLER_LINES_ONCE:
        d.line("folded line", rounded(p), chip.TRIPLER_WIDTH, UPPER, m["line"], 0.045)
    d.box("bridge", chip.TRIPLER_BRIDGE, LOWER, m["lower"], 0.02)
    for x0, y0, x1, y1 in chip.TRIPLER_PADS:
        for r in ((x0, y0, x1, y1), (2 * chip.MIRROR_X - x1, y0, 2 * chip.MIRROR_X - x0, y1)):
            d.box("foot", r, (0, 0.09), m["lower"], 0.02)


def build_buffer(d):
    m = d.m
    path, width = chip.BUFFER_COIL
    d.line("buffer coil", path, width, LOWER, m["lower"], 0.025)
    for p, w in chip.LO_LINES:
        d.line("lo line", p, w, UPPER, m["line"], 0.035)
    for r in chip.BUFFER_BLOCKS:
        d.box("block", r, (0, 0.08), m["lower"], 0.02)


def build_doppler(d):
    m, y = d.m, chip.DOPPLER_CELL_Y
    for p, w in chip.DOPPLER_LINES:
        d.line("input line", p, w, UPPER, m["line"], 0.03)
    for x in chip.DOPPLER_CELLS:
        d.box("core", (x - 7, y - 17, x + 7, y + 17), (0, 0.07), m["lower"], 0.02)
        for sx in (-14, 14):
            for sy in (-9, 9):
                d.box("contact", (x + sx - 5, y + sy - 4, x + sx + 5, y + sy + 4), (0, 0.06), m["lower"], 0.02)
    for r in chip.DOPPLER_BLOCKS:
        coat(d.box("block", r, (0, 0.03), m["floor"], 0), NM["floor"])


# ---------------------------------------------------------------- light and camera
def view(target, turn, lift, distance):
    """Eye position from where it looks: `turn` degrees from +y towards +x, `lift` degrees above the surface."""
    a, e = math.radians(turn), math.radians(lift)
    return tuple(np.array(target) - distance * np.array([math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), -math.sin(e)]))


THIRD_PAD = at(468, 1247, PAD_TOP)
CUT = 2.375  # seconds, on a whole frame: the pads end here and the signal path begins

# Two shots, framed twice. Shot 1 creeps along the bond pads while the light is drawn out over them. Shot 2 glides along the
# signal path and, without stopping, climbs until the die lies in the frame as in its photograph.
# pads, path: first and last aim in scene units; turn, lift in degrees (first, last) while low; lens in mm; near: distance to the aim.
# far: distance in the last frame, straight down on the middle of the die; clear: how many degrees above that lift the key light
# starts, so that the surface does not mirror it; shift: lens shift that puts the die off centre.
SHOT = {
    "wide": dict(pads=((3.4, 0.4), (2.2, 1.0)), pads_turn=(62, 60), pads_lift=8, pads_near=50,
                 path=((-10.6, -3.1), (0.6, -3.1)), turn=(52, 38), lift=(12, 15), lens=135, near=50, far=512, shift=(-0.166, 0.0), clear=6),
    "tall": dict(pads=((3.6, 0.9), (2.4, 1.5)), pads_turn=(68, 66), pads_lift=10, pads_near=62,
                 path=((-10.6, -3.1), (0.6, -3.1)), turn=(60, 50), lift=(15, 18), lens=200, near=62, far=432, shift=(0.0, 0.1), clear=10),
}


def along(t, start, slow, stop):
    """Share of the way covered at time t: steady from `start` on, easing out between `slow` and `stop`."""
    clock = np.linspace(start, stop, 1500)
    pace = np.array([1 - smooth(x, slow, stop) for x in clock])
    return float(np.interp(t, clock, np.cumsum(pace) / pace.sum()))


def track(film):
    """The camera: its five functions of time for `Film.camera`, the lens shift, and the compass direction it looks in."""
    shot, first = SHOT[film.cut], np.array(THIRD_PAD[:2])
    low = lambda t: t < CUT - 1e-6
    creep = lambda t: t / CUT
    glide = lambda t: along(t, CUT, 4.6, 7.4)
    rise = lambda t: smooth(t, 4.9, 9.1)
    drift = lambda t: 1 + 0.012 * ((SECONDS - t) / 2) ** 2 if t > SECONDS - 2 else 1.012 + 0.012 * (SECONDS - 2 - t)

    def target(t):
        if low(t):
            return (*(first + mix(np.array(shot["pads"][0]), np.array(shot["pads"][1]), creep(t))), 0.1)
        return mix((*mix(np.array(shot["path"][0]), np.array(shot["path"][1]), glide(t)), 0.15), (0, 0, 0), rise(t))

    def turn(t):
        if low(t):
            return mix(*shot["pads_turn"], creep(t))
        return mix(mix(*shot["turn"], smooth(t, CUT - 1, 6)), 0, rise(t))

    def eye(t):
        if low(t):
            return view(target(t), turn(t), shot["pads_lift"], shot["pads_near"])
        lift = mix(mix(*shot["lift"], smooth(t, CUT - 1, 6)), 89.97, rise(t))
        distance = math.exp(mix(math.log(shot["near"]), math.log(shot["far"] * drift(t)), rise(t)))
        return view(target(t), turn(t), lift, distance)

    focus = lambda t: THIRD_PAD if low(t) else target(t)
    lens = lambda t: shot["lens"] if low(t) else mix(shot["lens"], 180, rise(t))
    blur = lambda t: 1.2
    shift = lambda t: (0, 0) if low(t) else mix((0, 0), shot["shift"], rise(t))
    return (eye, target, lens, focus, blur), shift, turn


def look_steadily(film, eye, target, turn):
    """Key the camera's rotation from its own axes. `Film.aim` goes through an arc cosine in single precision, which near
    straight down is off by up to a pixel and made the picture creep and jump back."""
    for f in range(-1, film.frames + 2):
        t = max(0.0, f / kit.FPS)
        back, a = np.subtract(eye(t), target(t)), math.radians(turn(t))
        back = back / np.linalg.norm(back)
        right = np.array([math.cos(a), -math.sin(a), 0.0])
        rotation = Matrix((right, np.cross(back, right), back)).transposed().to_quaternion()
        if f >= 0 and rotation.dot(film.cam.rotation_quaternion) < 0:
            rotation.negate()
        film.cam.rotation_quaternion = rotation
        film.cam.keyframe_insert("rotation_quaternion", frame=f)


def cut_clean(film):
    """Every key holds or runs straight; at the cut nothing is interpolated, so neither shot's motion blur sees the other."""
    film.scene.render.motion_blur_position = "START"
    last = round(CUT * kit.FPS) - 1
    for action in bpy.data.actions:
        for layer in action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for curve in bag.fcurves:
                        for key in curve.keyframe_points:
                            key.interpolation = "CONSTANT" if round(key.co.x) == last else "LINEAR"


def glow_sheet(film, name, verts, faces, glow, color, level):
    """Sheet of light with its own brightness at every corner (`glow`), dimmed as a whole by `level(t)`. The camera sees it only in reflections."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    own, gain, emit, clear, both, out = (nt.nodes.new(k) for k in (
        "ShaderNodeAttribute", "ShaderNodeMath", "ShaderNodeEmission", "ShaderNodeBsdfTransparent", "ShaderNodeAddShader", "ShaderNodeOutputMaterial"))
    own.attribute_name, gain.operation = "glow", "MULTIPLY"
    emit.inputs["Color"].default_value = (*color, 1)
    for x, y in ((own.outputs["Fac"], gain.inputs[0]), (gain.outputs[0], emit.inputs["Strength"]), (emit.outputs[0], both.inputs[0]),
                 (clear.outputs[0], both.inputs[1]), (both.outputs[0], out.inputs["Surface"])):  # it adds light and blocks none
        nt.links.new(x, y)
    film.bake(gain.inputs[1], "default_value", level)
    sheet = film.mesh(name, verts, faces, m)
    sheet.data.attributes.new("glow", "FLOAT", "POINT").data.foreach_set("value", np.maximum(0, glow).ravel().astype(np.float32))
    sheet.visible_camera = False
    return sheet


def grid_faces(rows, cols):
    i = (np.arange(rows - 1)[:, None] * cols + np.arange(cols - 1)[None]).ravel()
    return np.stack([i, i + 1, i + cols + 1, i + cols], 1)


def sky_card(film, name, pattern, color, level, az, el, radius=110.0, step=1.5):
    """Softbox bent on a sphere round the die. `pattern(azimuth, elevation)` in degrees (azimuth from +y towards +x) is its brightness."""
    a, e = np.meshgrid(np.arange(az[0], az[1] + step, step), np.arange(el[0], el[1] + step, step))
    ra, re = np.radians(a), np.radians(e)
    verts = radius * np.stack([np.sin(ra) * np.cos(re), np.cos(ra) * np.cos(re), np.sin(re)], -1).reshape(-1, 3)
    return glow_sheet(film, name, verts, grid_faces(*a.shape), pattern(a, e), color, level)


def hump(x, a, b, c, d):
    """0 below a, rising to 1 at b, falling from c to 0 at d; smooth."""
    up, down = np.clip((x - a) / (b - a), 0, 1), np.clip((d - x) / (d - c), 0, 1)
    return up * up * (3 - 2 * up) * down * down * (3 - 2 * down)


def pad_sweep(film):
    """Shot 1: a standing sheet of light behind the pads. Its left end stays, its right end is drawn out along the row."""
    shot, y0 = SHOT[film.cut], THIRD_PAD[1]
    turn, lift = math.radians(shot["pads_turn"][0]), math.radians(shot["pads_lift"])
    # It stands 7 units behind the row, just where the camera's line of sight goes after it bounces off a pad.
    left, z = at(chip.PADS_BOTTOM[0][0], 0)[0] - 2 + 7 * math.tan(turn), 7 / math.cos(turn) * math.tan(lift) + 0.4
    u, v = np.meshgrid(np.linspace(0, 1, 41), np.linspace(0, 1, 17))
    verts = np.stack([u, 0 * u, 3.4 * (v - 0.4)], -1).reshape(-1, 3)
    glow = (0.12 + 0.88 * hump(u, 0.1, 0.72, 0.8, 1)) * hump(u, 0, 0.1, 0.8, 1) * hump(v, 0, 0.35, 0.5, 1)  # brightest near the moving end
    sweep = glow_sheet(film, "sweep", verts, grid_faces(*u.shape), glow, (0.90, 0.95, 1.0), lambda t: 2.6 * smooth(t, 0.0, 0.8) * (t < CUT - 1e-6))
    sweep.location = (left, y0 + 7, z)
    film.bake(sweep, "scale", lambda t: (0.5 + 46 * smooth(t, -0.35, 3.8), 1, 1))


def lights(film):
    """All cards but the first stay where they are; the camera moves through their reflections."""
    pad_sweep(film)
    shot = SHOT[film.cut]
    ahead, low, key = shot["turn"][1], shot["lift"][1], shot["lift"][1] + shot["clear"]
    second = lambda t: 0.0 if t < CUT - 1e-6 else mix(0.35, 1, smooth(t, CUT - 0.2, CUT + 1.0))
    # Horizon: low behind the signal path, where the polished surface mirrors it into the far half of the picture. Cool.
    sky_card(film, "horizon", lambda a, e: hump(e, low - 5, low - 0.8, low - 0.5, low + 4) * hump(a, ahead - 40, ahead - 8, ahead + 4, ahead + 36),
             (0.30, 0.54, 1.0), lambda t: 0.7 * second(t), (ahead - 42, ahead + 42), (low - 6, low + 5), radius=112, step=0.8)
    # Key: above what the surface mirrors, so only the rougher copper picks it up. Warm.
    sky_card(film, "key", lambda a, e: hump(e, key, key + 7, key + 12, key + 26) * hump(a, ahead - 60, ahead - 20, ahead, ahead + 40),
             (1.0, 0.84, 0.68), lambda t: 6.5 * second(t) * (1 - smooth(t, 4.3, 5.5)), (ahead - 62, ahead + 42), (key - 1, key + 27), radius=110)
    # Hairline: thin and bright, 44 degrees up, where the rounded front edges of the metal look.
    sky_card(film, "hairline", lambda a, e: hump(e, 41, 43, 45, 47) * hump(a, -35, -5, 85, 115), (1.0, 0.95, 0.9),
             lambda t: 36 * max(0.25 * smooth(t, 0.4, 2.4), second(t)) * (1 - smooth(t, 4.9, 6.0)), (-36, 116), (40, 48), radius=108, step=1.0)
    # Wings: either side of the way the camera climbs, warm and cool. They draw the rounded edges of the metal, not the flat surface.
    wake, settle = (lambda t: smooth(t, 4.4, 6.0)), (lambda t: smooth(t, 6.9, 8.6))
    sky_card(film, "warm wing", lambda a, e: hump(e, 12, 26, 38, 54) * hump(a, -110, -75, -45, -10), (1.0, 0.86, 0.70),
             lambda t: 11 * wake(t) * mix(1, 1.5, settle(t)), (-112, -6), (12, 56), radius=114)
    sky_card(film, "cool wing", lambda a, e: hump(e, 14, 28, 45, 66) * hump(a, 74, 95, 120, 160), (0.62, 0.80, 1.0),
             lambda t: 5 * wake(t) * mix(1, 0.2, settle(t)), (72, 162), (12, 68), radius=114)
    # Sail: bright only near the zenith. The camera climbs into its reflection and the colours of the surface develop.
    sky_card(film, "sail", sail, (0.92, 0.96, 1.0), lambda t: smooth(t, 4.8, 6.4), (-180, 180), (24, 90), radius=106)


def sail(a, e):
    """Brightness of the sail: rising steadily with height, with one slope of light across the zenith."""
    x, y = np.sin(np.radians(a)) * np.cos(np.radians(e)), np.cos(np.radians(a)) * np.cos(np.radians(e))
    across = np.clip((0.80 * x + 0.6 * y + 0.26) / 0.42, 0, 1)
    return (0.5 + 1.45 * across * across * (3 - 2 * across)) * (0.06 * hump(e, 24, 34, 90, 120) + 0.94 * hump(e, 50, 80, 90, 120))


def build(film):
    # The denoiser sees the picture only: given surface colour and direction it draws the metal's grain into blurred parts.
    film.scene.cycles.denoising_input_passes, film.scene.cycles.adaptive_threshold = "RGB", 0.008
    build_die(film)
    lights(film)
    path, shift, turn = track(film)
    camera = film.camera(*path)
    look_steadily(film, path[0], path[1], turn)
    film.bake(camera.data, "shift_x", lambda t: shift(t)[0])
    film.bake(camera.data, "shift_y", lambda t: shift(t)[1])
    cut_clean(film)


def anchors(film):
    """Points for the page's labels, in scene units: block centres, and the two lower die corners for the 1.55 mm scale bar."""
    pixels = {"PMCW RX": (515, 765), "PMCW TX": (1581, 765), "tripler": (1079, 760), "buffer": (1040, 1076),
              "Doppler RX": (803, 315), "corner left": (0, H), "corner right": (W, H)}
    return {name: at(*p, 0.0 if name.startswith("corner") else 0.4) for name, p in pixels.items()}


kit.main(__name__, globals())
