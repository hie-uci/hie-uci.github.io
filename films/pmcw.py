"""pmcw: one chip, one radar. A 10 second film of the lab's 76 GHz Doppler-assisted PMCW radar chip.

One take that follows the signal. The camera starts low between the two lower pads, where the local-oscillator light comes in, goes with
it up between the folded lines to the triplers, where it splits, then along the coils of the transmitter to the right. It climbs
backwards until the whole die lies in the picture, and the echo comes in on the left. The colours of the light are those of the chip
tours on the page: gold is sent, blue is received, pale is the reference.

Measured: the layout. Every pad, rail, transformer, folded line and window of `pmcw_data.py` is traced from the
published photograph of the die (1.55 mm x 1 mm, 65 nm CMOS; doi 10.1109/RFIC70222.2026.11602168, Fig. 6a).
One scene unit is 25 um, so the die is 62 units wide; the plan is to scale everywhere.
Computed: how the colours of the surface move. They are thin-film interference of a clear oxide (n = 1.46) on a darker
body, so they change with the angle of view: the clear windows go from violet-blue at a low angle (where the light is
blue too) through teal and green to lime from above. Where the light runs: beside each line, falling off with the distance to it.
The code on the light is a maximum-length sequence of 127 bits, the kind such radars send.
Chosen by eye: every height and gap between the metal layers (exaggerated, and the glass between them is left out); the
oxide thicknesses, their slow unevenness and the bodies' index and faint tint, picked so that the last picture has the
photograph's colours, only deeper; the metal fill squares (the photograph shows their slanted lattice but does not resolve
them: here 2.9 um pitch); the dark specks on the wide metal; metal colours, light and camera. The light is slowed down, and its
bits are shortened: at up to 3 Gb/s one bit is several centimetres long, far longer than the chip.
"""
import math
from itertools import pairwise

import bpy
import kit
import numpy as np
import pmcw_data as chip
from kit import Graph, grains, guide, mirrored, mix, only, path, picture_of, smooth
from PIL import Image, ImageDraw
from scipy.spatial import cKDTree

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
# oxide thickness in nm: by eye, so that the last picture has the photograph's colours. These suit a view from straight above; light that
# goes through a clear layer aslant shows the colour of a thinner one, so `oxide` makes them thicker for the slope of the last picture.
NM = {"fill": 91.5, "floor": 190, "window": (376, 362), "tripler window": (392, 374), "seal": 366}
LAST_LIFT = {"wide": 37.5, "tall": 49}  # degrees above the die at the end
THICK = 7.0


def at(x, y, z=0.0):
    """Photograph pixel to scene position."""
    return ((x - W / 2) * UNIT, (H / 2 - y) * UNIT, z)


def flat(points):
    return [at(*p[:2])[:2] for p in points]


def other_side(way):
    return [(2 * chip.MIRROR_X - p[0], *p[1:]) for p in way]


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
        self.f, self.m, self.nm = film, mats, oxide(film.cut)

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
        for a, b in pairwise(p):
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
def oxide(cut):
    """The thicknesses of NM, grown by the cosine of the ray's slope inside the oxide (n = 1.46) in the last picture."""
    slope = math.sqrt(1 - (math.cos(math.radians(LAST_LIFT[cut])) / 1.46) ** 2)
    return {name: tuple(v / slope for v in nm) if isinstance(nm, tuple) else nm / slope for name, nm in NM.items()}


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
    copper = {"grain": (0.30, 14), "speck": (3.2, 0.30, 0.38, 0.62)}
    m["lower"] = specked(film, "lower", (0.72, 0.33, 0.19), 0.18, **copper)
    m["upper"] = specked(film, "upper", (0.90, 0.45, 0.26), 0.12, **copper)
    m["line"] = film.metal("line", (0.92, 0.47, 0.27), 0.10, grain=0.25, grain_scale=14)
    m["top"] = film.metal("top", (0.88, 0.70, 0.40), 0.13, grain=0.25, grain_scale=14)
    m["pad"] = specked(film, "pad", (0.86, 0.80, 0.70), 0.20, grain=(0.35, 5), speck=(7.5, 0.34, 0.41, 0.55))
    for name in ("lower", "upper", "line", "top", "pad"):
        film.bake(grains(m[name], 0.09 if name != "pad" else 0.16, 0.022, 0.05), "default_value", lambda t: 1 - smooth(t, 4.6, 7.0))
    m["trench"] = film.plastic("trench", (0.004, 0.004, 0.005), 0.25, ior=1.6)
    m["silicon"] = film.metal("silicon", (0.10, 0.10, 0.11), 0.35, grain=0.4, grain_scale=2)
    return m


def build_die(film):
    m = materials(film)
    d = Die(film, m)
    film.slab("silicon", (0, 0, -THICK), (DIE[0], DIE[1], THICK - 0.05), m["silicon"], 0.03)
    coat(film.slab("floor", (0, 0, -0.06), (DIE[0] - 0.1, DIE[1] - 0.1, 0.05), m["floor"], 0.0), d.nm["floor"])
    r = fill_squares()  # flat tiles, flush with the surface
    corners = np.stack([r[:, [0, 1]], r[:, [2, 1]], r[:, [2, 3]], r[:, [0, 3]]], 1).reshape(-1, 2)
    fill = film.mesh("fill", np.column_stack([corners, np.zeros(len(corners))]), np.arange(len(corners)).reshape(-1, 4), m["fill"])
    middle = np.repeat(r[:, :2] + (r[:, 2:] - r[:, :2]) / 2, 4, axis=0)
    coat(fill, d.nm["fill"] + 2.6 * uneven(*middle.T))
    for r in chip.WINDOWS_RX + chip.WINDOWS_TX + chip.WINDOWS_BUFFER:
        window(d, r, *d.nm["window"])
    for r in chip.WINDOWS_TRIPLER:
        window(d, r, *d.nm["tripler window"])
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
    coat(d.f.trace("gap", flat(chip.SEAL), chip.SEAL_WIDTH * UNIT, -0.02, 0.022, m["seal"], 0, closed=True), d.nm["seal"])
    ring = np.array(chip.SEAL, float)
    outer = [tuple(p - np.sign(np.array([W / 2, H / 2]) - p) * 10) for p in ring]
    d.f.trace("wall", flat(outer), 5 * UNIT, 0, 0.06, m["lower"], 0.02, closed=True)
    for p in chip.CORNER_PLATES:
        d.outline("corner", p, (0, 0.08), m["upper"], 0.02)
    for p in chip.CORNER_MARKS:
        coat(d.line("mark", p, 8, (0.08, 0.004), m["seal"], 0), d.nm["seal"])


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
    for a, b in pairwise(path):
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
    for p in chip.TRIPLER_LINES + [other_side(p) for p in chip.TRIPLER_LINES] + chip.TRIPLER_LINES_ONCE:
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
        coat(d.box("block", r, (0, 0.03), m["floor"], 0), d.nm["floor"])


def grid_faces(rows, cols):
    i = (np.arange(rows - 1)[:, None] * cols + np.arange(cols - 1)[None]).ravel()
    return np.stack([i, i + 1, i + cols + 1, i + cols], 1)


# ---------------------------------------------------------------- the way of the signal
def turned_over(points, middle):
    """The other half of a pair of lines: the same way mirrored about the horizontal y = `middle`."""
    return [(x, 2 * middle - y) for x, y in points]


# In photograph pixels, along the traced metal. The wave comes in at the two lower pads, as a pair of lines ...
LO_IN = [[(1030, 1238), (1055, 1201), (1055, 1184), (1069.5, 1168), (1069.5, 1149), (1071.5, 1133), (1071.5, 1099), (1067, 1080), (1067, 771)],
         [(1127, 1238), (1105, 1201), (1105, 1184), (1090, 1168), (1090, 1149), (1088.5, 1133), (1088.5, 1099), (1088.5, 1080), (1088.5, 752.5)]]
# ... parts in the middle of the triplers, to the receiver's mixer ...
REFERENCE = [[(1078, 752.5), (808, 752.5)], [(1067, 771), (808, 771)]]
# ... and through the transmitter: around both halves of every coil, to the pad on the right.
_SEND = [(1078, 752.5), (1189, 752.5), (1301, 749.7), (1335, 749.7), (1350, 733.5), (1384, 733.5), (1393, 747.7), (1456, 747.7), (1456, 723.5), (1468, 711.8), (1537, 711.8), (1548.7, 723.5), (1548.7, 748),
         (1604, 750), (1604, 734), (1613, 725.4), (1652, 725.4), (1670, 730.5), (1679, 750.7), (1744, 754), (1744, 740), (1753, 729), (1793, 718), (1808, 733), (1808, 746), (1840, 754), (1876, 762)]
SEND = [_SEND, turned_over(_SEND, 762.5)]
# The echo comes in at the pad on the left and goes through the receiver's coils to its mixer.
_ECHO = [(193, 764), (234, 749), (257, 749), (272, 729.5), (306, 729.5), (316, 751.7), (351.8, 751.7), (351.8, 716.7), (383.4, 716.7), (383.4, 751.7), (449.7, 749.3), (449.7, 724), (475.5, 698.7), (559, 700),
         (584, 725), (584, 748), (673, 753.6), (673, 741), (695, 718.7), (743, 718.7), (767, 742), (767, 750), (800, 752)]
ECHO = [_ECHO, turned_over(_ECHO, 764.5)]
GOLD, BLUE, PALE = (1.0, 0.42, 0.05), (0.02, 0.30, 1.0), (1.0, 0.56, 0.20)
SPILL = 1.2        # how far the light reaches beside the middle of a line, scene units; it falls off faster while the camera is near
BIT = 0.95         # length of one bit of the code in the picture, scene units


def clock(t):
    """Film time as the light sees it: it comes to a stop with the last picture."""
    late = np.linspace(7.8, SECONDS, 200)
    return t if t <= late[0] else float(late[0] + np.interp(t, late, np.concatenate([[0], np.cumsum(np.diff(late) * [1 - smooth(x, 7.8, 10.2) for x in late[1:]])])))


def bits():
    """127 bits that look random but are known: a maximum-length sequence (x^7 + x^6 + 1), the kind of code such radars send."""
    state, out = [1] * 7, []
    for _ in range(127):
        out.append(state[-1])
        state = [state[6] ^ state[5], *state[:-1]]
    return np.array(out, float)


def light_way(film, name, lines, colour, front, level, code=None):
    """Light on the die beside the metal, along `lines`, behind a front that has come `front(t)` units far. Without a `code` it is an even
    wave; with one, the bits of the code follow each other."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    g = Graph(m)
    g.tree.nodes.clear()
    read = g.node("ShaderNodeSeparateXYZ")
    g.link(g.node("ShaderNodeAttribute", attribute_name="way").outputs["Vector"], read.inputs[0])
    far, side = read.outputs[0], read.outputs[1]
    head, gain = g.node("ShaderNodeValue").outputs[0], g.node("ShaderNodeValue").outputs[0]
    behind = g.math("SUBTRACT", head, far)
    if code is None:
        mark = g.math("POWER", g.math("ADD", 0.5, g.math("MULTIPLY", g.math("COSINE", g.math("MULTIPLY", behind, 2 * math.pi / 1.9)), 0.5)), 1.6)
    else:
        mark = g.picture(code, g.math("FRACT", g.math("DIVIDE", behind, BIT * 127)), 0.5)[0]
    mark = g.math("ADD", 0.45, g.math("MULTIPLY", g.math("SUBTRACT", mark, 0.45), read.outputs[2]))
    narrow = g.node("ShaderNodeValue").outputs[0]
    fall = g.math("MULTIPLY", g.math("EXPONENT", g.math("MULTIPLY", side, narrow)), g.ramp(side, 1.0, 0.5))
    lit = g.math("MULTIPLY", g.ramp(behind, 0.0, 0.7), g.math("ADD", 0.05, g.math("MULTIPLY", mark, 0.95)))
    glow, clear, add, out = (g.node(k) for k in ("ShaderNodeEmission", "ShaderNodeBsdfTransparent", "ShaderNodeAddShader", "ShaderNodeOutputMaterial"))
    glow.inputs["Color"].default_value = (*colour, 1)
    g.link(g.math("MULTIPLY", g.math("MULTIPLY", fall, lit), gain), glow.inputs["Strength"])
    g.link(glow.outputs[0], add.inputs[0])
    g.link(clear.outputs[0], add.inputs[1])
    g.link(add.outputs[0], out.inputs["Surface"])
    film.bake(head.node.outputs[0], "default_value", front)
    film.bake(gain.node.outputs[0], "default_value", level)
    film.bake(narrow.node.outputs[0], "default_value", lambda t: mix(-6.5, -3.0, smooth(t, 5.0, 8.0)))
    verts, faces, way, step = [], [], [], 0.04
    for n, line in enumerate(lines):
        p = np.array(flat(line))
        s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
        at_s = np.arange(0, s[-1], 0.01)
        soft = np.exp(-(np.arange(-40, 41) / 15.0) ** 2)
        q = np.stack([np.convolve(np.pad(np.interp(at_s, s, p[:, k]), 40, mode="edge"), soft / soft.sum(), "valid") for k in (0, 1)], 1)  # rounds the corners
        x, y = (np.arange(q[:, k].min() - SPILL, q[:, k].max() + SPILL, step) for k in (0, 1))
        spots = np.stack(np.meshgrid(x, y), -1).reshape(-1, 2)
        away, nearest = cKDTree(q).query(spots)                      # every spot of the die belongs to the nearest place on the line
        near = np.flatnonzero(away < SPILL + step)
        rough, sure = slice(None, None, 6), np.zeros(len(spots))
        for part in np.array_split(near, 1 + len(near) // 8000):
            far = np.hypot(*(spots[part][:, None] - q[rough][None]).transpose(2, 0, 1))
            far[np.abs(at_s[rough][None] - at_s[nearest[part]][:, None]) < 0.6] = 9
            sure[part] = np.clip((far.min(1) - away[part]) / 0.35, 0, 1)  # 0 halfway between two parts of the line, whose bits differ
        f = grid_faces(len(y), len(x))
        f = f[away[f].min(1) < SPILL]
        faces.append(f + sum(len(v) for v in verts))
        verts.append(np.column_stack([spots, np.full(len(spots), 0.006 + 0.002 * n)]))
        way.append(np.column_stack([at_s[nearest], away / SPILL, sure * sure * (3 - 2 * sure)]))
    sheet = film.mesh(name, np.concatenate(verts), np.concatenate(faces), m)
    sheet.data.attributes.new("way", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", np.concatenate(way).astype("f").ravel())
    sheet.visible_shadow = False


def signals(film):
    """In at the lower pads, three times faster in the middle, out to the right with the code, and back from the left."""
    order = np.repeat(bits(), 24)
    soft = np.exp(-(np.arange(-12, 13) / 5.0) ** 2)
    order = np.convolve(np.pad(order, 12, mode="wrap"), soft / soft.sum(), "valid")
    code = picture_of("code", *[np.tile(order, (4, 1))] * 3)
    shine = lambda t: 1 - 0.25 * smooth(t, 5.5, 8.5)
    light_way(film, "way in", LO_IN, PALE, lambda t: 0.4 + 7.2 * clock(t), lambda t: 3.4 * shine(t))
    light_way(film, "way to the mixer", REFERENCE, PALE, lambda t: 7.2 * (clock(t) - SPLIT), lambda t: 3.4 * shine(t))
    light_way(film, "way out", SEND, GOLD, lambda t: 9.5 * (clock(t) - SPLIT), lambda t: 7.0 * shine(t), code)
    light_way(film, "way back", ECHO, BLUE, lambda t: 10.0 * (clock(t) - 6.2), lambda t: 15.0 * shine(t), code)


SPLIT = 2.05       # the light reaches the middle of the triplers


# ---------------------------------------------------------------- one take
def view(target, turn, lift, distance):
    """Eye position from where it looks: `turn` degrees from +y towards +x, `lift` degrees above the surface."""
    a, e = math.radians(turn), math.radians(lift)
    return tuple(np.array(target) - distance * np.array([math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), -math.sin(e)]))


AXIS = at(chip.MIRROR_X, 0)[0]
# time; the point looked at (x, y); compass of the gaze, degrees from +y to +x; degrees above the die; width of the picture there; lens
WIDE = [(0.0, AXIS, -15.6, 0, 12, 5.6, 24), (1.1, AXIS, -12.0, 0, 13, 5.0, 24), (2.2, AXIS + 0.1, -7.4, 5, 16, 5.6, 25), (3.1, 4.2, -4.2, 32, 18, 7.2, 27), (4.0, 9.6, -3.2, 58, 18, 9.0, 30),
        (5.0, 15.4, -3.0, 66, 20, 13, 34), (6.1, 14.0, -2.4, 56, 28, 30, 44), (7.35, 4.0, -1.2, 30, 34, 66, 60), (8.6, 0.8, -2.6, 18.5, 37, 92, 70), (10.0, 0.6, -2.6, 17, LAST_LIFT["wide"], 92, 70)]
TALL = [(0.0, AXIS, -15.4, 0, 22, 4.4, 24), (1.1, AXIS, -11.9, 0, 23, 4.2, 24), (2.2, AXIS + 0.1, -7.2, 6, 26, 4.8, 25), (3.1, 4.2, -4.1, 36, 27, 6.0, 27), (4.0, 9.6, -3.2, 64, 27, 7.4, 30),
        (5.0, 15.0, -3.0, 72, 29, 10.5, 34), (6.1, 14.0, -2.4, 74, 34, 22, 44), (7.35, 4.0, -1.0, 77, 43, 47, 60), (8.6, -4.8, -0.6, 78, 48, 57, 70), (10.0, -5.2, -0.6, 78, LAST_LIFT["tall"], 57, 70)]


def camera_path(cut):
    """Functions of time: eye, target, lens, focus, opening. In between the two lower pads, up between the folded lines, to the right along
    the coils of the transmitter, and backwards up until the whole die lies in the picture."""
    keys = WIDE if cut == "wide" else TALL
    x, y, turn, lift, lens = (path([(k[0], k[c]) for k in keys], start=v) for c, v in ((1, 0), (2, 2.6), (3, 0), (4, 0), (6, 0)))
    width = path([(k[0], math.log(k[5])) for k in keys])
    target = lambda t: (x(t), y(t), 0.12)
    distance = lambda t: math.exp(width(t)) * lens(t) / 36 * (1 if cut == "wide" else 1800 / 1440)
    eye = lambda t: view(target(t), turn(t), lift(t), distance(t))
    return eye, target, lens, target, path([(0, 0.012), (3.0, 0.016), (5.0, 0.035), (7.4, 0.16), (10.0, 0.2)])


# ---------------------------------------------------------------- light
METALS = ("rail", "stub", "strap", "rungs", "feed", "coil", "bar", "tap", "block", "folded line", "bridge", "foot", "buffer coil", "lo line", "input line", "core", "contact", "wall", "corner")
PADS = ("pad",)
FACES = ("fill", "floor", "window", "gap", "mark", "trench")


def lights(film):
    eye, target, *_ = camera_path(film.cut)
    size, start, away = (190, 95) if film.cut == "wide" else (180, 190), lambda t: smooth(t, -1.5, 0.8), lambda t: smooth(t, 5.0, 8.0)
    guide(film, eye, target, METALS, lambda t: start(t) * mix(2.5, 3.3, away(t)), size, 110, (1, 0.88, 0.76), bands=3.0, low=0.06)
    guide(film, eye, target, PADS, lambda t: start(t) * mix(1.1, 2.2, away(t)), size, 110, (1, 0.95, 0.88), bands=3.6, low=0.05)
    guide(film, eye, target, FACES, lambda t: start(t) * mix(4.2, 9.5, away(t)), size, 110, (0.92, 0.96, 1), bands=1.6, low=0.16)
    for place, to, card, watts, colour in (((-60, 95, 34), (0, 0, 0), (150, 8), 4.5e4, (0.72, 0.85, 1)),       # a cool line along every far edge
                                           ((95, 10, 30), (0, 0, 0), (120, 8), 3.0e4, (1, 0.86, 0.68)),        # a warm one from the right
                                           ((-70, -60, 60), (0, 0, 0), (60, 40), 3.2e4, (1, 0.93, 0.84))):     # and what turns to us is not left black
        only(film, film.card(place, to, card, watts, colour), METALS + PADS)
    side = film.card(mirrored(eye, target, 80, wall=True)(SECONDS), (0, -20, -3), (120, 50), 1, (0.55, 0.70, 1))
    film.bake(side.data, "energy", lambda t: 120 * 50 * 2.4 * smooth(t, 5.0, 7.5))                               # the sawn sides of the die
    only(film, side, ("silicon",))


def build(film):
    build_die(film)
    signals(film)
    lights(film)
    film.camera(*camera_path(film.cut))


def anchors(film):
    """Points for the page's labels, in scene units: block centres, and the two lower die corners for the 1.55 mm scale bar."""
    pixels = {"PMCW RX": (515, 765), "PMCW TX": (1581, 765), "tripler": (1079, 760), "buffer": (1040, 1076),
              "Doppler RX": (803, 315), "corner left": (0, H), "corner right": (W, H)}
    return {name: at(*p, 0.0 if name.startswith("corner") else 0.4) for name, p in pixels.items()}


kit.main(__name__, globals())
