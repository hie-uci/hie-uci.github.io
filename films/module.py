"""Film "module": a 49-63 GHz radar module, from its bond wires to the wave that leaves it. One unit is one millimetre.

Measured or printed (JSSC 2025, doi 10.1109/JSSC.2025.3556649; ESSCIRC 2023, doi 10.1109/ESSCIRC59616.2023.10268798):
    die 3 mm x 1.5 mm x 150 um between two antenna boards of Rogers RO4003C, 203 um thick, all glued on an FR-4 board;
    two transmit lines (right) and two receive lines (left) of four series-fed patches each; bond wires to the antennas
    of about half a millimetre. Pads, order and lean of the wires, wire and ball diameter (about 25 and 60 um) and the
    visible metal on the die are read off the chip photograph; the antenna outline, the ground strip and its plated holes
    off the paper's drawing (module_data.py).
Computed:
    antenna scale: the drawing has no scale bar, so the length of its patches is set to the resonant length of a patch on
    203 um RO4003C (design permittivity 3.55) at the middle of its band, 52.5 and 59.5 GHz (transmission-line model,
    Balanis, Antenna Theory, ch. 14). The two bands give scales that agree within 2 %.
    wave: crests are surfaces of equal phase of four equal sources in step, one per patch of the upper transmit line, at
    56 GHz (free-space wavelength 5.35 mm). They are drawn cut open along the antenna line: a fine line in that plane and,
    behind it, a faint veil. Brightness follows the field (array factor of the four patches times the pattern of one patch,
    two-slot model, falling with distance). So close to the antenna the crests lie 5.6 mm apart above the patches and
    5.3 mm apart along the board; far away both become the free-space wavelength.
    colour of the die: interference in a clear layer (index 1.5, 285 nm) on its filler metal; it moves only with the angle.
Chosen by eye:
    thickness of the crest line and strength of the veil, copper thickness, metal height on the die (exaggerated), wire loop
    height, glue gaps, 0.14 mm between die and boards, landing pads and traces on the FR-4 board, board outline away from
    the chip, the filler pattern's exact dashes (blended into one tone when the camera is far away), all finishes and light.
    The wires to the FR-4 board lean less than on the photograph, so that they land between the antenna boards. Two passive
    dummy lines on each antenna board are left out.
    The paper's photograph of the whole board (Fig. 21a) shows a wider gap between the antenna boards than its text (3 mm)
    and chip photograph allow; the film follows the text.
    At its fastest the wave is shown about 6 x 10^10 times slower than it is; time comes to a stop at the end.
"""
import math

import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

import kit
import module_data as D
from kit import smooth

NAME, SECONDS = "module", 12

C_MM_GHZ = 299.792458
WAVE_GHZ = 56.0
LAMBDA = C_MM_GHZ / WAVE_GHZ
RO4003C_ER, BOARD_H = 3.55, 0.203
DIE_W, DIE_D, DIE_H = 3.0, 1.5, 0.150
GLUE = 0.015                                   # by eye
DIE_TOP = GLUE + DIE_H
BOARD_TOP = GLUE + BOARD_H
COPPER = 0.030                                 # by eye: foil plus plating
BOARD_GAP = 0.14                               # by eye: clearance between die and antenna board
BOARD_EDGE = DIE_W / 2 + BOARD_GAP
WIRE_R = 0.0125
VIA_R = 0.085


# ---------------------------------------------------------------- numbers behind the picture
def patch_length(er, h, f_ghz):
    """Resonant length, effective length (both mm) of a rectangular patch: Balanis 14-1, 14-2, 14-6, 14-7."""
    lam = C_MM_GHZ / f_ghz
    w = lam / 2 * math.sqrt(2 / (er + 1))
    eff = (er + 1) / 2 + (er - 1) / 2 / math.sqrt(1 + 12 * h / w)
    fringe = 0.412 * h * (eff + 0.3) * (w / h + 0.264) / ((eff - 0.258) * (w / h + 0.8))
    length = lam / 2 / math.sqrt(eff) - 2 * fringe
    return length, length + 2 * fringe


PATCH_L, PATCH_LEFF = patch_length(RO4003C_ER, BOARD_H, 52.5)
ANT_SCALE = PATCH_L / D.ANT_PATCH_PX[0]        # mm per pixel of the antenna drawing
CHANNEL_Y = tuple((D.DIE_CENTER_PX[1] - D.GSG_RIGHT[i][1]) * D.DIE_MM_PER_PX for i in (1, 4))
NEAR_SCALE = (CHANNEL_Y[0] - CHANNEL_Y[1]) / (D.ANT_CHANNEL_Y[1] - D.ANT_CHANNEL_Y[0])
MID_Y, MID_PX = sum(CHANNEL_Y) / 2, sum(D.ANT_CHANNEL_Y) / 2


def die_xy(px, py):
    return (px - D.DIE_CENTER_PX[0]) * D.DIE_MM_PER_PX, (D.DIE_CENTER_PX[1] - py) * D.DIE_MM_PER_PX


def ant_x(px):
    return BOARD_EDGE + (px - D.ANT_EDGE_X) * ANT_SCALE


def ant_y(py):
    """Far from the chip the drawing's own scale; beside it the pitch of the pads on the die."""
    near = D.GROUND_LONG[0] - 10 <= py <= D.GROUND_LONG[1] + 10
    return MID_Y + (MID_PX - py) * (NEAR_SCALE if near else ANT_SCALE)


PATCH_X = [ant_x((a + c) / 2) for a, _, c, _ in D.BAND1["patches"]]
PATCH_WIDTH = (306 - 102) * ANT_SCALE
ARRAY = (sum(PATCH_X) / 4, ant_y(D.BAND1["line_y"]), BOARD_TOP + COPPER)
WAVE_K = 2 * math.pi / LAMBDA


# ---------------------------------------------------------------- geometry helpers
class Batch:
    """Many small flat parts gathered into one mesh, so that a die with thousands of parts stays one object."""

    def __init__(self):
        self.v, self.f = [], []

    def _ccw(self, outline):
        p = np.asarray(outline, float)
        area = np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1])
        return p if area > 0 else p[::-1]

    def prism(self, outline, z, h):
        p, n, k = self._ccw(outline), len(outline), len(self.v)
        self.v += [(x, y, z) for x, y in p] + [(x, y, z + h) for x, y in p]
        self.f += [tuple(range(k + n, k + 2 * n))]
        self.f += [(k + i, k + (i + 1) % n, k + n + (i + 1) % n, k + n + i) for i in range(n)]

    def box(self, x0, y0, x1, y1, z, h):
        self.prism([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z, h)

    def ring(self, outer, inner, z, h):
        """Closed band between two outlines with the same number of points."""
        a, b, n, k = self._ccw(outer), self._ccw(inner), len(outer), len(self.v)
        for loop in (a, b):
            self.v += [(x, y, z) for x, y in loop] + [(x, y, z + h) for x, y in loop]
        for i in range(n):
            j = (i + 1) % n
            self.f += [(k + i, k + j, k + n + j, k + n + i), (k + 2 * n + j, k + 2 * n + i, k + 3 * n + i, k + 3 * n + j),
                       (k + n + i, k + n + j, k + 3 * n + j, k + 3 * n + i)]

    def ribbon(self, points, z, h):
        """Line through (x, y, width) points with mitred corners; the width may change along the way."""
        p = np.array([q[:2] for q in points], float)
        w = [q[2] for q in points]
        left, right = [], []
        for i in range(len(p)):
            a = p[i] - p[i - 1] if i else p[1] - p[0]
            b = p[i + 1] - p[i] if i < len(p) - 1 else a
            a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
            na, nb = np.array([-a[1], a[0]]), np.array([-b[1], b[0]])
            m = (na + nb) / np.linalg.norm(na + nb)
            m *= w[i] / 2 / max(0.5, float(m @ na))
            left.append(p[i] + m)
            right.append(p[i] - m)
        self.prism(right + left[::-1], z, h)

    def plate(self, outline, holes, radius, z, h):
        """Flat plate with round openings, each with its wall."""
        circle = [(math.cos(a), math.sin(a)) for a in np.linspace(0, 2 * math.pi, 32, endpoint=False)]
        loops = [list(map(tuple, self._ccw(outline)))] + [[(x + radius * c, y + radius * s) for c, s in circle[::-1]] for x, y in holes]
        points, edges = [], []
        for loop in loops:
            k, n = len(points), len(loop)
            points += [Vector(p) for p in loop]
            edges += [(k + i, k + (i + 1) % n) for i in range(n)]
        flat, _, faces, *_ = delaunay_2d_cdt(points, edges, [], 1, 1e-7)   # 1: triangles inside the outline
        centres = [sum((flat[i] for i in f), Vector((0, 0))) / 3 for f in faces]
        faces = [f for f, c in zip(faces, centres) if all((c.x - x) ** 2 + (c.y - y) ** 2 > radius**2 for x, y in holes)]
        k = len(self.v)
        self.v += [(*p, z + h) for p in flat] + [(*p, z) for p in points]
        self.f += [tuple(k + i for i in f) for f in faces]
        top, low = k, k + len(flat)
        self.f += [(low + a, low + b, top + b, top + a) for a, b in edges]

    def build(self, film, name, material, bevel=0.0):
        return film.mesh(name, self.v, self.f, material, bevel)


def octagon(cx, cy, r):
    return [(cx + r / math.cos(math.pi / 8) * math.cos(math.pi / 8 + k * math.pi / 4),
             cy + r / math.cos(math.pi / 8) * math.sin(math.pi / 8 + k * math.pi / 4)) for k in range(8)]


def chamfered(x0, y0, x1, y1, c):
    return [(x0 + c, y0), (x1 - c, y0), (x1, y0 + c), (x1, y1 - c), (x1 - c, y1), (x0 + c, y1), (x0, y1 - c), (x0, y0 + c)]


def spline(times, values):
    """Smooth curve through keyed values: C2 cubic, at rest at both ends. Returns a function of time."""
    t, y = np.asarray(times, float), np.asarray(values, float)
    y = y.reshape(len(t), -1)
    n, h = len(t), np.diff(t)
    a, r = np.zeros((n, n)), np.zeros_like(y)
    a[0, 0] = a[-1, -1] = 1  # slope zero at the ends
    for i in range(1, n - 1):
        a[i, i - 1], a[i, i], a[i, i + 1] = 1 / h[i - 1], 2 / h[i - 1] + 2 / h[i], 1 / h[i]
        r[i] = 3 * ((y[i] - y[i - 1]) / h[i - 1] ** 2 + (y[i + 1] - y[i]) / h[i] ** 2)
    slope = np.linalg.solve(a, r)

    def value(s):
        s = min(max(s, t[0]), t[-1])
        i = min(n - 2, int(np.searchsorted(t, s, side="right")) - 1)
        x = (s - t[i]) / h[i]
        out = ((2 * x**3 - 3 * x**2 + 1) * y[i] + (x**3 - 2 * x**2 + x) * h[i] * slope[i]
               + (3 * x**2 - 2 * x**3) * y[i + 1] + (x**3 - x**2) * h[i] * slope[i + 1])
        return tuple(out) if y.shape[1] > 1 else float(out[0])

    return value


# ---------------------------------------------------------------- matter
def worn(film, name, color, rough, scale, bump, stretch=(1, 1, 1), spread=0.35, film_nm=0, film_ior=1.6, metallic=1.0, specular=0.5, ior=1.5, tarnish=0.0):
    """Surface whose roughness and height wander a little. `scale` is in features per millimetre, `bump` in millimetres."""
    m, b = film._principled(name)
    nt = m.node_tree
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value, b.inputs["Specular IOR Level"].default_value = metallic, specular
    b.inputs["IOR"].default_value = ior
    if film_nm:
        b.inputs["Thin Film Thickness"].default_value, b.inputs["Thin Film IOR"].default_value = film_nm, film_ior
    coord, mapping = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeMapping")
    noise, ramp, height = nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeMapRange"), nt.nodes.new("ShaderNodeBump")
    mapping.inputs["Scale"].default_value = stretch
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = scale, 5
    ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value = 0.3, 0.7
    ramp.inputs["To Min"].default_value, ramp.inputs["To Max"].default_value = rough * (1 - spread), rough * (1 + spread)
    height.inputs["Strength"].default_value, height.inputs["Distance"].default_value = 1.0, bump
    nt.links.new(coord.outputs["Object"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs[0], noise.inputs["Vector"])
    nt.links.new(noise.outputs[0], ramp.inputs["Value"])
    nt.links.new(ramp.outputs[0], b.inputs["Roughness"])
    nt.links.new(noise.outputs[0], height.inputs["Height"])
    nt.links.new(height.outputs["Normal"], b.inputs["Normal"])
    if tarnish:                                # slow drift of the colour, about a millimetre across
        patchy, tint = nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeMix")
        patchy.inputs["Scale"].default_value, patchy.inputs["Detail"].default_value = 0.7, 1.5
        tint.data_type = "RGBA"
        by_type = {(i.name, i.type): i for i in tint.inputs}
        by_type["A", "RGBA"].default_value = (*color, 1)
        by_type["B", "RGBA"].default_value = (*(c * (1 - tarnish) for c in color), 1)
        nt.links.new(coord.outputs["Object"], patchy.inputs["Vector"])
        nt.links.new(patchy.outputs[0], by_type["Factor", "VALUE"])
        nt.links.new(next(o for o in tint.outputs if o.type == "RGBA"), b.inputs["Base Color"])
    return m


DIE_BASE, DIE_FILL, DIE_FAR = (0.255, 0.225, 0.19), (0.48, 0.43, 0.36), (0.33, 0.29, 0.245)   # filler metal: gaps, dashes, both blended


def materials(film):
    return {
        "gold": worn(film, "gold", (1.0, 0.74, 0.34), 0.12, 60, 0.00004, spread=0.2),
        "plated": worn(film, "plated", (0.98, 0.73, 0.42), 0.30, 5, 0.000002, spread=0.05, tarnish=0.08),
        "copper": worn(film, "copper", (0.95, 0.46, 0.26), 0.25, 3, 0.000004, stretch=(1, 14, 1), spread=0.10, tarnish=0.18),
        "laminate": worn(film, "laminate", (0.46, 0.45, 0.425), 0.55, 18, 0.0008, metallic=0.0, specular=0.25, spread=0.15),
        "mask": worn(film, "mask", (0.003, 0.014, 0.010), 0.34, 9, 0.0004, spread=0.08, metallic=0.0, specular=0.20),
        # the die is covered with filler metal under a clear layer: a muted grey-beige as on the photograph, and the
        # interference in the layer tints it only as the angle changes
        "die": worn(film, "die", DIE_BASE, 0.27, 14, 0.0001, film_nm=285, film_ior=1.5),
        "die_fill": worn(film, "die_fill", DIE_FILL, 0.33, 60, 0.0001, film_nm=285, film_ior=1.5),
        "die_metal": worn(film, "die_metal", (0.92, 0.66, 0.50), 0.24, 60, 0.0001),
        "die_core": worn(film, "die_core", (0.70, 0.40, 0.35), 0.30, 60, 0.0001),
        "silicon": worn(film, "silicon", (0.055, 0.055, 0.065), 0.35, 40, 0.0005, metallic=0.6),
        "hole": film.plastic("hole", (0.004, 0.003, 0.003), rough=0.6),
        "glue": film.plastic("glue", (0.012, 0.011, 0.010), rough=0.35),
    }


# ---------------------------------------------------------------- the die
def die_outline_parts():
    """Everything visible on the die, in millimetres: rings, solid blocks and lines."""
    s, metal = D.DIE_MM_PER_PX, Batch()
    z, h = DIE_TOP, 0.003                      # height by eye, exaggerated
    for x0, y0, x1, y1, w in D.SQUARE_COILS:
        (a, b), (c, d) = die_xy(x0, y1), die_xy(x1, y0)
        w *= s
        metal.ring([(a, b), (c, b), (c, d), (a, d)], [(a + w, b + w), (c - w, b + w), (c - w, d - w), (a + w, d - w)], z, h)
    for cx, cy, r, w in D.ROUND_COILS:
        x, y = die_xy(cx, cy)
        metal.ring(octagon(x, y, r * s), octagon(x, y, (r - w) * s), z, h)
    for x0, y0, x1, y1 in D.BLOCKS:
        metal.box(*die_xy(x0, y1), *die_xy(x1, y0), z, h)
    for w, path in D.LINES:
        metal.ribbon([(*die_xy(*p), w * s) for p in path], z, h * 0.8)
    for x0, y0, x1, y1, c, w in D.VCO_RINGS:
        metal.ring([die_xy(*p) for p in chamfered(x0, y0, x1, y1, c)], [die_xy(*p) for p in chamfered(x0 + w, y0 + w, x1 - w, y1 - w, c - 1)], z, h)
    return metal


def coil_cores():
    """The darker rose area inside each coil and oscillator core, as on the photograph."""
    cores, z, h = Batch(), DIE_TOP, 0.0012
    for x0, y0, x1, y1, w in D.SQUARE_COILS:
        cores.box(*die_xy(x0 + w - 1, y1 - w + 1), *die_xy(x1 - w + 1, y0 + w - 1), z, h)
    for cx, cy, r, w in D.ROUND_COILS:
        cores.prism(octagon(*die_xy(cx, cy), (r - w + 1) * D.DIE_MM_PER_PX), z, h)
    return cores


def fill_pattern():
    """The fine diagonal pattern of filler metal that covers the die between circuits (about 25 um from dash to dash)."""
    keep_out = [(x0 - 3, y0 - 3, x1 + 3, y1 + 3) for x0, y0, x1, y1, *_ in D.SQUARE_COILS + D.BLOCKS + D.VCO_RINGS]
    keep_out += [(x - r - 3, y - r - 3, x + r + 3, y + r + 3) for x, y, r, _ in D.ROUND_COILS]
    keep_out += [(x - 12, 10, x + 12, 34) for x, _ in D.DC_PADS] + [(x - 12, y - 12, x + 12, y + 12) for x, y, _ in D.GSG_LEFT + D.GSG_RIGHT]
    for w, path in D.LINES:
        keep_out += [(min(a[0], b[0]) - w, min(a[1], b[1]) - w, max(a[0], b[0]) + w, max(a[1], b[1]) + w) for a, b in zip(path, path[1:])]
    box = np.array(keep_out, float)
    fill, step = Batch(), 6.6
    for j in range(int(384 / step * 2)):
        for i in range(int(776 / step)):
            px, py = 16 + (i + 0.5 * (j % 2)) * step, 15 + j * step / 2
            if np.any((px > box[:, 0]) & (px < box[:, 2]) & (py > box[:, 1]) & (py < box[:, 3])):
                continue
            x, y = die_xy(px, py)
            dx, dy = 0.0074, 0.0044            # a short dash along one diagonal
            fill.prism([(x - dx - dy, y - dx + dy), (x - dx + dy, y - dx - dy), (x + dx + dy, y + dx - dy), (x + dx - dy, y + dx + dy)], DIE_TOP, 0.0015)
    return fill


def build_die(film, mat):
    film.slab("silicon", (0, 0, GLUE), (DIE_W, DIE_D, DIE_H - 0.012), mat["silicon"], 0.004)
    film.slab("stack", (0, 0, DIE_TOP - 0.012), (DIE_W - 0.012, DIE_D - 0.012, 0.012), mat["die"], 0.003)
    film.slab("glue", (0, 0, 0), (DIE_W + 0.10, DIE_D + 0.10, GLUE + 0.022), mat["glue"], 0.018)
    die_outline_parts().build(film, "die metal", mat["die_metal"], 0.0012)
    coil_cores().build(film, "die cores", mat["die_core"])
    fill_pattern().build(film, "die fill", mat["die_fill"])
    seal, w, d = Batch(), DIE_W / 2 - 0.028, DIE_D / 2 - 0.028
    for inset, width in ((0, 0.006), (0.013, 0.004)):
        a, b, i = w - inset, d - inset, width
        seal.ring([(-a, -b), (a, -b), (a, b), (-a, b)], [(-a + i, -b + i), (a - i, -b + i), (a - i, b - i), (-a + i, b - i)], DIE_TOP, 0.003)
    seal.build(film, "seal ring", mat["die_metal"], 0.0008)
    pads, half = Batch(), D.PAD_PX / 2
    for px, py in [(x, D.DC_PAD_Y) for x, _ in D.DC_PADS] + [(x, y) for x, y, _ in D.GSG_LEFT + D.GSG_RIGHT]:
        pads.box(*die_xy(px - half, py + half), *die_xy(px + half, py - half), DIE_TOP, 0.004)
    pads.build(film, "pads", mat["plated"], 0.0015)


# ---------------------------------------------------------------- bond wires
def bond_wire(film, mat, start, end, loop, rng):
    """Gold wire: ball on the die, neck, loop, flattened stitch where it lands."""
    (x0, y0, z0), (x1, y1, z1) = start, end
    loop *= 1 + 0.05 * rng.standard_normal()
    lean = 0.012 * rng.standard_normal()

    def at(u, z, side=0.0):
        n = math.hypot(x1 - x0, y1 - y0)
        return x0 + (x1 - x0) * u - (y1 - y0) / n * side, y0 + (y1 - y0) * u + (x1 - x0) / n * side, z

    top = z0 + loop
    path = [at(0, z0 + 0.012), at(0, z0 + 0.45 * loop), at(0.015, z0 + 0.9 * loop), at(0.10, top + 0.16 * loop, lean), at(0.34, top + 0.06 * loop, lean),
            at(0.66, z1 + 0.62 * (top - z1), lean * 0.6), at(0.88, z1 + 0.20 * (top - z1)), at(0.965, z1 + 0.030), at(1.0, z1 + 0.007), at(1.03, z1 + 0.004)]
    return film.wire("bond wire", path, WIRE_R, mat["gold"])


def wire_ends():
    """(start on the die, landing point, loop height) of every wire: 25 along the top edge, 12 to the antenna boards."""
    wires = []
    for i, (px, lean) in enumerate(D.DC_PADS):
        x, y = die_xy(px, D.DC_PAD_Y)
        reach = 0.80 + 0.10 * (i % 2)          # landing pads in two staggered rows, by eye
        # the wires lean as in the photograph, but less, so that they come down between the two antenna boards
        wires.append(((x, y, DIE_TOP + 0.004), (x + 0.30 * lean * reach, y + reach, 0.012), 0.235))
    for side, pads in ((-1, D.GSG_LEFT), (1, D.GSG_RIGHT)):
        for px, py, py_edge in pads:
            x, y = die_xy(px, py)
            slope = (py - py_edge) * D.DIE_MM_PER_PX / (DIE_W / 2 - abs(x))
            land = BOARD_EDGE + 0.08
            wires.append(((x, y, DIE_TOP + 0.004), (side * land, y + slope * (land - abs(x)), BOARD_TOP + COPPER), 0.205))
    return wires


def build_wires(film, mat):
    """All bond wires with their balls and stitches; returns the objects, so that a light can be kept to them."""
    rng = np.random.default_rng(7)
    wires = wire_ends()
    parts = [bond_wire(film, mat, start, end, loop, rng) for start, end, loop in wires]
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1)
    ball = bpy.context.object
    ball.data.materials.append(mat["gold"])
    ball.data.shade_smooth()
    stitch = ball.copy()
    film.scene.collection.objects.link(stitch)
    ball.scale, stitch.scale = (0.029, 0.029, 0.014), (0.034, 0.021, 0.006)
    parts += film.copies(ball, [(x, y, z + 0.009) for (x, y, z), _, _ in wires])
    parts += film.copies(stitch, [(*e[:2], e[2] + 0.002, math.atan2(e[1] - s[1], e[0] - s[0])) for s, e, _ in wires])
    return parts


# ---------------------------------------------------------------- the boards
def patch_outline(box, notch):
    """Patch with the slot in its far side where the line to the next patch starts."""
    x0, y0, x1, y1 = box
    if notch is None:
        return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    depth, width = notch
    mid = (y0 + y1) / 2
    return [(x0, y0), (x1, y0), (x1, mid - width / 2), (x1 - depth, mid - width / 2), (x1 - depth, mid + width / 2), (x1, mid + width / 2), (x1, y1), (x0, y1)]


def antenna_copper(side):
    """Copper of one antenna board; side +1 is the transmit board, -1 the receive board, its mirror image."""
    copper, z = Batch(), BOARD_TOP

    def at(px, py):
        return side * ant_x(px), ant_y(py)

    for band in (D.BAND1, D.BAND2):
        s, y, w = ANT_SCALE, band["line_y"], band["line_w"]
        for i, box in enumerate(band["patches"]):
            last = i == 3
            copper.prism([at(*p) for p in patch_outline(box, None if last else band["notch"])], z, COPPER)
            start = band["line_from"] - 4 if i == 0 else band["patches"][i - 1][2] - band["notch"][0] - 4
            copper.ribbon([(*at(start, y), w * s), (*at(box[0] + 4, y), w * s)], z, COPPER - 0.0006)
        copper.ribbon([(*at(px, py), pw * s) for px, py, pw in band["feed"]], z, COPPER - 0.0003)
        sx, sw, sl = band["stub"]
        copper.ribbon([(*at(sx, band["feed"][-1][1] - sl / 2), sw * s), (*at(sx, band["feed"][-1][1] + sl / 2), sw * s)], z, COPPER - 0.0009)
    return copper


def ground_copper(side, half_depth):
    """Plated ground strip at the board edge, and the holes that tie it to the copper underneath."""
    ground, holes = Batch(), []
    x0, x1, c = ant_x(D.ANT_EDGE_X), ant_x(D.ANT_EDGE_X + D.GROUND_DEPTH), 0.12
    long_up, long_down = ant_y(D.GROUND_LONG[0]), ant_y(D.GROUND_LONG[1])
    pieces = [(ant_y(b), ant_y(a), [ant_y((a + b) / 2)]) for a, b in D.GROUND_PIECES]
    pieces += [(long_up, half_depth, [long_up + 0.24, long_up + 0.60]), (-half_depth, long_down, [long_down - 0.24, long_down - 0.60])]
    for y0, y1, rows in pieces:
        here = [(side * ant_x(px), y) for y in rows for px in D.VIA_X]
        outline = [(side * x, y) for x, y in ((x0, y0), (x1 - c, y0), (x1, y0 + c * 0.6), (x1, y1 - c * 0.6), (x1 - c, y1), (x0, y1))]
        ground.plate(outline, here, VIA_R, BOARD_TOP, COPPER)
        holes += here
    return ground, holes


def build_boards(film, mat):
    half_w, half_d = 13.0, 6.2                 # half length and half depth of a board, by eye
    for side in (1, -1):
        centre = (side * (BOARD_EDGE + half_w), 0)
        film.slab("ground plane", (*centre, GLUE), (2 * half_w, 2 * half_d, 0.022), mat["copper"], 0.004)
        film.slab("laminate", (*centre, GLUE + 0.022), (2 * half_w, 2 * half_d, BOARD_H - 0.022), mat["laminate"], 0.006)
        film.slab("board glue", (*centre, 0), (2 * half_w + 0.06, 2 * half_d + 0.06, GLUE + 0.01), mat["glue"], 0.008)
        antenna_copper(side).build(film, "antenna", mat["copper"], 0.011)
        ground, holes = ground_copper(side, half_d)
        ground.build(film, "ground strip", mat["plated"], 0.007)
        dark = Batch()
        for x, y in holes:
            dark.prism([(x + 1.1 * VIA_R * math.cos(a), y + 1.1 * VIA_R * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 24, endpoint=False)], BOARD_TOP, 0.001)
        dark.build(film, "via holes", mat["hole"])


def build_carrier(film, mat):
    """The FR-4 board: green solder mask, plated landing pads, and their traces under the mask, straight then fanning out."""
    film.slab("carrier", (0, 0, -1.6), (160, 150, 1.6), mat["mask"], 0.02)
    pads, traces = Batch(), Batch()
    ends = [e for (_, e, _) in wire_ends()[:len(D.DC_PADS)]]
    for i, (x, y, _) in enumerate(ends):
        reach = 0.32 if i % 2 else 0.42
        pads.ribbon([(x, y - 0.07, 0.084), (x, y + reach, 0.084)], 0, 0.012)
        near, turn = 1.05 * x, 6.9 + 0.16 * (12 - abs(i - 12))   # straight between the antenna boards, then fanning out, as on the photograph
        out = near + math.copysign(9.0, i - 12) if i != 12 else near
        traces.ribbon([(x, y + reach - 0.02, 0.07), (x, 2.1, 0.07), (near, 2.8, 0.075), (near, turn, 0.075), (out, turn + 9.0, 0.075)], 0, 0.010)
    pads.build(film, "landing pads", mat["plated"], 0.004)
    traces.build(film, "carrier traces", mat["mask"], 0.004)


# ---------------------------------------------------------------- the wave
CREST_STAGES = np.arange(0.30, 3.01, 0.10)     # crest ages, in periods since the crest left the patches
CRESTS = 3
CREST_START = 0.62                             # age of the first crest when it fades in
WAVE_STARTS, WAVE_STOPS = 7.2, 11.9            # seconds
CREST_END = 2.575                              # at this age the oldest crest comes down on the board at the left end of the chip
VEIL_TURN = 1.45                               # the veil behind each crest line reaches this far round (radians)
RIM_R = 0.013                                  # radius of the crest line, by eye
RIM_POWER, VEIL_POWER = 3.0, 0.20              # brightness of the line and of the veil, by eye
FOOT = 1.0                                     # the lowest part of a crest dissolves over this height, by eye


def crest_age(t):
    """Periods since the first crest left the patches. The wave is already running when the antenna comes into view; time
    then slows, without a jump, to a stop for the last frame."""
    left = min(1.0, max(0.0, (WAVE_STOPS - t) / (WAVE_STOPS - WAVE_STARTS)))
    return CREST_END - (CREST_END - CREST_START) * left**2.2


def sum_of_patches(s, rho):
    """Complex field of the four patches, equal and in step, at distance s along the line and rho from it.

    Each patch radiates with its two-slot pattern along the line; the pattern across the line only scales the field."""
    along = np.asarray(s)[..., None] - (np.array(PATCH_X) - ARRAY[0])
    r = np.sqrt(along**2 + np.asarray(rho)[..., None] ** 2)
    return np.sum(np.cos(WAVE_K * PATCH_LEFF / 2 * along / r) * np.exp(-1j * WAVE_K * r) / r, axis=-1)


def crest_profile(age, half_points=90):
    """Surface of equal phase of the summed field: rho(s), followed outwards from the middle of the array.

    The field of a line of point sources is symmetric about the line, so the crest is this profile turned about it."""
    rho = np.linspace(0.02, 5.0 * LAMBDA, 24000)
    on_axis = -np.unwrap(np.angle(sum_of_patches(np.zeros_like(rho), rho))) / (2 * np.pi)
    on_axis -= round(float(on_axis[0]))
    here = float(np.interp(age, on_axis, rho))
    s_values, r_values, ds = [0.0], [here], 0.02
    while len(s_values) < 1200:
        s = s_values[-1] + ds
        for _ in range(8):  # Newton steps on the phase error, wrapped to half a turn
            miss = np.angle(sum_of_patches(s, here) * np.exp(2j * np.pi * age))
            slope = (np.angle(sum_of_patches(s, here + 1e-4) * np.exp(2j * np.pi * age)) - miss) / 1e-4
            here -= float(np.clip(miss / slope, -0.05, 0.05)) if abs(slope) > 0.05 else 0.0
        if here < 0.12 or here < 0.18 * (s - PATCH_X[3] + ARRAY[0]) or abs(here - r_values[-1]) > 0.2:
            break
        s_values.append(s)
        r_values.append(here)
    # close the end with the circle that continues the profile down to the line, then space the points evenly along the curve
    lean = (r_values[-1] - r_values[-6]) / (s_values[-1] - s_values[-6])
    centre = s_values[-1] + r_values[-1] * lean
    radius = math.hypot(s_values[-1] - centre, r_values[-1])
    for a in np.linspace(math.atan2(r_values[-1], s_values[-1] - centre), 0, 40)[1:]:
        s_values.append(centre + radius * math.cos(a))
        r_values.append(radius * math.sin(a))
    along = np.concatenate([[0], np.cumsum(np.hypot(np.diff(s_values), np.diff(r_values)))])
    even = np.linspace(0, along[-1], half_points)
    s_new, r_new = np.interp(even, along, s_values), np.interp(even, along, r_values)
    return np.concatenate([-s_new[:0:-1], s_new]), np.concatenate([r_new[:0:-1], r_new])


def veil_points(age, turns=40):
    """The half of the crest that lies behind the antenna line: the profile turned about the line, cut open towards the lens."""
    s, rho = crest_profile(age)
    phi = np.linspace(0, VEIL_TURN, turns)
    x = ARRAY[0] + np.repeat(s[:, None], turns, 1)
    return np.stack([x, ARRAY[1] + rho[:, None] * np.sin(phi), ARRAY[2] + rho[:, None] * np.cos(phi)], -1).reshape(-1, 3)


def rim_points(age, turns=8):
    """The cut edge itself: a fine round line along the profile, in the upright plane through the antenna line."""
    s, rho = crest_profile(age)
    ds, dr = np.gradient(s), np.gradient(rho)
    length = np.hypot(ds, dr)
    a = np.linspace(0, 2 * math.pi, turns, endpoint=False)
    out = RIM_R * np.cos(a)
    x = ARRAY[0] + s[:, None] - out * (dr / length)[:, None]
    z = ARRAY[2] + rho[:, None] + out * (ds / length)[:, None]
    return np.stack([x, np.broadcast_to(ARRAY[1] + RIM_R * np.sin(a), x.shape), z], -1).reshape(-1, 3)


class Sums:
    """Small arithmetic builder for shader nodes: s(op, a, b) returns the output socket."""

    def __init__(self, tree):
        self.tree = tree

    def __call__(self, op, a, b=None, c=None):
        node = self.tree.nodes.new("ShaderNodeMath")
        node.operation = op
        for i, value in enumerate((a, b, c)):
            if value is None:
                continue
            if isinstance(value, (int, float)):
                node.inputs[i].default_value = value
            else:
                self.tree.links.new(value, node.inputs[i])
        return node.outputs[0]


def field_strength(nt):
    """|sum of g(direction) exp(-jkr) / r| over the four patches, worked out in the shader at every point; 1 at one wavelength
    above one patch. Returns the strength and the offsets dy, dz from the antenna line."""
    s = Sums(nt)
    place, xyz = nt.nodes.new("ShaderNodeNewGeometry"), nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(place.outputs["Position"], xyz.inputs[0])
    dy, dz = s("SUBTRACT", xyz.outputs[1], ARRAY[1]), s("SUBTRACT", xyz.outputs[2], ARRAY[2])
    yz2 = s("ADD", s("MULTIPLY", dy, dy), s("MULTIPLY", dz, dz))
    real = imag = 0.0
    for x_patch in PATCH_X:
        dx = s("SUBTRACT", xyz.outputs[0], x_patch)
        r = s("SQRT", s("ADD", s("MULTIPLY", dx, dx), yz2))
        across, along = s("DIVIDE", dy, r), s("DIVIDE", dx, r)
        aperture = s("MAXIMUM", s("ABSOLUTE", s("MULTIPLY", across, WAVE_K * PATCH_WIDTH / 2)), 1e-3)
        g = s("MULTIPLY", s("DIVIDE", s("SINE", aperture), aperture), s("COSINE", s("MULTIPLY", along, WAVE_K * PATCH_LEFF / 2)))
        g = s("MULTIPLY", g, s("SQRT", s("MAXIMUM", s("SUBTRACT", 1.0, s("MULTIPLY", across, across)), 0.0)))
        g, phase = s("DIVIDE", s("MULTIPLY", g, LAMBDA), r), s("MULTIPLY", r, WAVE_K)
        real = s("ADD", real, s("MULTIPLY", g, s("COSINE", phase)))
        imag = s("ADD", imag, s("MULTIPLY", g, s("SINE", phase)))
    return s("SQRT", s("ADD", s("MULTIPLY", real, real), s("MULTIPLY", imag, imag))), dy, dz


def light_film(film, name, color, power, veil):
    """Light that adds to what is behind it, as strong as the field at each point. The veil is a thin layer (brighter where the
    eye looks along it) that dies away behind the crest line; the line itself is even."""
    m, b = film._principled(name)
    nt = m.node_tree
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    nt.nodes.remove(b)
    s = Sums(nt)
    strength, dy, dz = field_strength(nt)
    if veil:
        facing, place = nt.nodes.new("ShaderNodeVectorMath"), nt.nodes.new("ShaderNodeNewGeometry")
        facing.operation = "DOT_PRODUCT"
        nt.links.new(place.outputs["Normal"], facing.inputs[0])
        nt.links.new(place.outputs["Incoming"], facing.inputs[1])
        path = s("DIVIDE", 0.16, s("MAXIMUM", s("ABSOLUTE", facing.outputs["Value"]), 0.16))
        behind = s("SUBTRACT", 1.0, s("DIVIDE", s("ARCTAN2", dy, dz), VEIL_TURN))
        strength = s("MULTIPLY", s("MULTIPLY", strength, path), s("POWER", s("MAXIMUM", behind, 0.0), 2.4))
    foot = s("MINIMUM", s("DIVIDE", s("MAXIMUM", dz, 0.0), FOOT), 1.0)  # the feet dissolve above the board
    strength = s("MULTIPLY", strength, s("MULTIPLY", s("MULTIPLY", foot, foot), s("SUBTRACT", 3.0, s("MULTIPLY", foot, 2.0))))
    level = nt.nodes.new("ShaderNodeValue")
    level.name = "level"
    glow, clear, add = nt.nodes.new("ShaderNodeEmission"), nt.nodes.new("ShaderNodeBsdfTransparent"), nt.nodes.new("ShaderNodeAddShader")
    glow.inputs["Color"].default_value = (*color, 1)
    nt.links.new(s("MULTIPLY", s("MULTIPLY", strength, level.outputs[0]), power), glow.inputs["Strength"])
    nt.links.new(glow.outputs[0], add.inputs[0])
    nt.links.new(clear.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs["Surface"])
    return m, level


def growing(film, name, stages, turns, closed, material, age):
    """A surface whose shape at each frame is that of the crest at age(t): one shape key per stage, neighbours blended."""
    rows, step = len(stages[0]) // turns, CREST_STAGES[1] - CREST_STAGES[0]
    faces = [(i * turns + j, (i + 1) * turns + j, (i + 1) * turns + (j + 1) % turns, i * turns + (j + 1) % turns)
             for i in range(rows - 1) for j in range(turns if closed else turns - 1)]
    ob = film.mesh(name, stages[0], faces, material, smooth_angle=1)
    ob.visible_shadow = False
    ob.shape_key_add(name="base")
    ages = [min(max(age(max(0.0, f / kit.FPS)), CREST_STAGES[0]), CREST_STAGES[-1]) for f in range(-1, film.frames + 2)]
    for stage, points in zip(CREST_STAGES, stages):
        key = ob.shape_key_add(name=f"age {stage:.1f}")
        key.data.foreach_set("co", points.ravel())
        values = [max(0.0, 1 - abs(a - stage) / step) for a in ages]
        for f, value in enumerate(values):     # a key wherever the value or one of its neighbours is not zero
            if f in (0, len(values) - 1) or any(values[f - 1:f + 2]):
                key.value = value
                key.keyframe_insert("value", frame=f - 1)
    for layer in ob.data.shape_keys.animation_data.action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for curve in bag.fcurves:      # straight lines between keys: the default curve swings past them, and the
                    for key in curve.keyframe_points:  # crest line would then be blurred by a different amount in every frame
                        key.interpolation = "LINEAR"
    film.bake(ob, "hide_render", lambda t: age(t) <= 0.301 or t < WAVE_STARTS)
    return ob


def build_wave(film):
    """Three crests one period apart, each a fine line in the plane of the antenna with a faint veil behind it."""
    lines, veils = [rim_points(a) for a in CREST_STAGES], [veil_points(a) for a in CREST_STAGES]
    for n in range(CRESTS):
        for name, stages, turns, veil, color, power in (("crest", lines, 8, False, (0.03, 0.36, 1.0), RIM_POWER), ("veil", veils, 40, True, (0.0, 0.27, 0.95), VEIL_POWER)):
            material, level = light_film(film, f"{name} {n}", color, power, veil)
            growing(film, f"{name} {n}", stages, turns, not veil, material, lambda t, n=n: crest_age(t) - n)
            film.bake(level.outputs[0], "default_value", lambda t, n=n: smooth(crest_age(t) - n, 0.30, 0.60) * smooth(t, WAVE_STARTS, WAVE_STARTS + 1.1))


# ---------------------------------------------------------------- light and camera
def soften(card, edge_u=0.5, edge_v=0.5):
    """Let the card fade towards its edges, so that its reflection has no outline."""
    data = card.data
    data.use_nodes = True
    nt = data.node_tree
    glow = next(n for n in nt.nodes if n.type == "EMISSION")
    s, where, uv = Sums(nt), nt.nodes.new("ShaderNodeNewGeometry"), nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(where.outputs["Parametric"], uv.inputs[0])
    level = 1.0
    for axis, edge in ((0, edge_u), (1, edge_v)):
        inward = s("SUBTRACT", 0.5, s("ABSOLUTE", s("SUBTRACT", uv.outputs[axis], 0.5)))
        x = s("MINIMUM", s("DIVIDE", inward, edge), 1.0)
        level = s("MULTIPLY", level, s("MULTIPLY", s("MULTIPLY", x, x), s("SUBTRACT", 3.0, s("MULTIPLY", x, 2.0))))
    nt.links.new(level, glow.inputs["Strength"])
    return card


def mirrored(point, eye, reach, normal=(0, 0, 1)):
    """Where a card must stand, `reach` away, so that the eye sees it reflected at `point` in a surface with this normal."""
    p, n = np.array(point, float), np.array(normal, float)
    view = (np.array(eye, float) - p) / np.linalg.norm(np.array(eye, float) - p)
    return tuple(p + reach * (2 * float(view @ n) * n - view))


def keep_to(film, light, name, objects):
    """The black flags on the set: this light reaches only these objects."""
    group = light.light_linking.receiver_collection = bpy.data.collections.new(name)
    for ob in objects:
        group.objects.link(ob)


def named(film, *names):
    return [ob for ob in film.scene.objects if ob.name.split(".")[0] in names]


def build_light(film, eye, wires):
    """Opening: a warm strip travels over the crowns of the bond wires while a low card behind them draws their flanks.
    Then one soft card behind the module for the metal, one for the die, and a pool of light round the chip that dies away
    along the board. Every card is fixed in the world but the strip, which makes one sweep."""
    warm, plain = (1.0, 0.80, 0.56), (1.0, 0.95, 0.90)
    sweep = spline([0, 3.6, 12], [-2.4, 0.9, 1.6])
    strip = film.card((0, 1.5, 2.5), (0, 1.0, 0.2), (2.4, 0.12), 0, warm)
    film.bake(strip, "location", lambda t: (sweep(t), 1.5, 2.5))
    film.bake(strip.data, "energy", lambda t: 7.0 * smooth(t, -0.8, 0.8) * (1 - 0.7 * smooth(t, 4.2, 7.0)))
    row = wires[:len(D.DC_PADS)] + [w for w in wires if w.location.y > 0.5]   # not the antenna wires in the foreground
    keep_to(film, strip, "crowns", row + named(film, "pads"))
    flank = soften(film.card((3.6, 7.0, 1.55), (0, 1.0, 0.25), (9.0, 3.0), 0, warm), edge_v=0.35)
    film.bake(flank.data, "energy", lambda t: 230 * smooth(t, -0.3, 2.0) * (1 - 0.6 * smooth(t, 5.0, 8.0)))
    keep_to(film, flank, "flanks", row + named(film, "silicon", "pads"))

    end = eye(SECONDS)
    die, middle = (0.0, 0.0, DIE_TOP), (13.0, 0.0, BOARD_TOP)
    parts = named(film, "stack", "die metal", "die fill", "die cores", "pads", "seal ring", "silicon")
    for at, size, power in ((6.0, (9, 5), lambda t: 340 * smooth(t, 2.6, 5.4) * (1 - smooth(t, 6.6, 9.4))), (SECONDS, (9, 7), lambda t: 380 * smooth(t, 6.6, 9.4))):
        sheen = soften(film.card(mirrored(die, eye(at), 30), die, size, 0, plain))
        film.bake(sheen.data, "energy", power)
        keep_to(film, sheen, "die", parts + wires)
    horizon = soften(film.card(mirrored(middle, end, 40), middle, (22, 7), 0, plain))
    strips = soften(film.card(mirrored((2.1, 0.0, BOARD_TOP), end, 30), (2.1, 0.0, BOARD_TOP), (8, 5), 0, warm))
    film.bake(strips.data, "energy", lambda t: 90 * smooth(t, 4.8, 8.8))
    keep_to(film, strips, "strips", named(film, "ground strip", "landing pads"))
    film.bake(horizon.data, "energy", lambda t: 620 * smooth(t, 4.6, 9.0))
    keep_to(film, horizon, "metal", named(film, "antenna", "ground strip", "ground plane", "landing pads"))
    front = (12.0, -1.0, BOARD_TOP)            # high in front: only the rounded front edges of foil and boards send it to the lens
    edges = film.card(mirrored(front, end, 30, normal=(0, -0.7071, 0.7071)), front, (30, 4), 0, plain)
    film.bake(edges.data, "energy", lambda t: 420 * smooth(t, 5.4, 9.2))
    keep_to(film, edges, "edges", named(film, "antenna", "ground plane", "silicon"))
    pool = film.card((-1.6, 1.8, 5.0), (0.5, -0.2, 0.2), (1.6, 1.6), 0, plain)
    pool.data.spread = math.radians(80)        # a pool of light round the chip, dark beyond it
    film.bake(pool.data, "energy", lambda t: 62 * smooth(t, 5.8, 9.8))


# One camera move. For the first seconds it only drifts along the row of wires; then everything follows a single eased
# parameter, `away`, from 0 (at the wires) to 1 (the whole module), so nothing can overshoot or turn back.
WIDE = {"distance": (3.3, 40.0), "lens": (135, 44.8), "heading": (72, 60), "elevation": (2.6, 13), "aim": (8.35, 0.56, 2.86)}
TALL = {"distance": (3.3, 36.0), "lens": (135, 54), "heading": (70, 34), "elevation": (2.6, 21), "aim": (9.0, 0.74, 3.05)}


def camera_path(cut):
    """Functions of time for one cut: eye, target, lens, focus point, width of the lens opening."""
    keys = WIDE if cut == "wide" else TALL

    def away(t):
        return smooth(t, 2.2, 11.2)

    def distance(t):
        near, far = keys["distance"]
        return near * (far / near) ** away(t)

    def lens(t):
        near, far = keys["lens"]
        return near * (far / near) ** away(t)

    def target(t):
        along = kit.mix(-0.60, 0.05, smooth(t, -0.8, 5.0))      # drift along the row
        start = np.array((along, 1.05, 0.25)) * (1 - smooth(away(t), 0.0, 0.62))
        return tuple(start + np.array(keys["aim"]) * (distance(t) / keys["distance"][1]) ** 1.7)

    def eye(t):
        d = distance(t)
        h = math.radians(kit.mix(*keys["heading"], smooth(t, 0.0, 10.6)))
        e = math.radians(kit.mix(*keys["elevation"], smooth(away(t), 0.0, 0.50)))
        x, y, z = target(t)
        return x - d * math.cos(e) * math.cos(h), y - d * math.cos(e) * math.sin(h), z + d * math.sin(e)

    def focus(t):
        row = np.array(kit.mix((-0.9, 0.75, 0.3), (0.3, 0.75, 0.3), smooth(t, 0.0, 4.0)))   # pulls from wire to wire
        on_die = np.array(kit.mix(row, (0.4, 0.2, 0.2), smooth(away(t), 0.05, 0.30)))
        return kit.mix(on_die, (8.0, 0.0, 0.5), smooth(away(t), 0.45, 0.95))

    return eye, target, lens, focus, lambda t: 0.07 * (1 - smooth(away(t), 0.45, 0.97))


MATTE = {"wide": (0.68, 4.5), "tall": (0.70, 4.5)}  # where the fade begins (1 = edge of the picture), and how square it is


def build_matte(film):
    """Fade the picture to black at its edges, like a graduated filter in front of the lens, so it needs no border on the page."""
    scene, tree = film.scene, bpy.data.node_groups.new("matte", "CompositorNodeTree")
    share = scene.render.resolution_percentage / 100
    w, h = int(scene.render.resolution_x * share), int(scene.render.resolution_y * share)
    begin, square = MATTE[film.cut]
    x, y = (np.abs(2 * (np.arange(n) + 0.5) / n - 1) for n in (w, h))
    out = np.clip(((x[None, :] ** square + y[:, None] ** square) ** (1 / square) - begin) / (1 - begin), 0, 1)
    pass_ = 1 - out**3 * (out * (6 * out - 15) + 10)
    clear = np.ones((h, w, 4), np.float32)
    clear[..., :3] = pass_[..., None]
    mask = bpy.data.images.new("matte", w, h, float_buffer=True, is_data=True)
    mask.pixels.foreach_set(clear.ravel())
    tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    picture, filter_, out = tree.nodes.new("CompositorNodeRLayers"), tree.nodes.new("CompositorNodeImage"), tree.nodes.new("NodeGroupOutput")
    multiply = tree.nodes.new("ShaderNodeMix")
    multiply.data_type, multiply.blend_type = "RGBA", "MULTIPLY"
    colours = {(i.name, i.type): i for i in multiply.inputs}
    colours["Factor", "VALUE"].default_value = 1.0
    filter_.image = mask
    tree.links.new(picture.outputs["Image"], colours["A", "RGBA"])
    tree.links.new(filter_.outputs["Image"], colours["B", "RGBA"])
    tree.links.new(next(o for o in multiply.outputs if o.type == "RGBA"), out.inputs[0])
    scene.compositing_node_group = tree


def build(film):
    film.scene.view_settings.exposure = 0.35
    film.scene.render.motion_blur_shutter = 0.35   # a little shorter than usual: the crests stay lines while they travel
    mat = materials(film)
    build_carrier(film, mat)
    build_boards(film, mat)
    build_die(film, mat)
    wires = build_wires(film, mat)
    build_wave(film)
    path = camera_path(film.cut)
    # far away the filler pattern is finer than two pixels: let it melt into one tone, so that it cannot shimmer
    for name, start in (("die_fill", DIE_FILL), ("die", DIE_BASE)):
        film.bake_input(mat[name], "Base Color", lambda t, start=start: (*kit.mix(start, DIE_FAR, smooth(t, 6.6, 8.2)), 1.0))
    build_light(film, path[0], wires)
    film.camera(*path)
    build_matte(film)


def crest_point(n, height):
    """Where the crest that left n periods after the first meets a level line above the board, on the side of the chip."""
    s, rho = crest_profile(crest_age(SECONDS - 1 / kit.FPS) - n)
    side = s < s[np.argmax(rho)]
    return (ARRAY[0] + float(np.interp(height, rho[side], s[side])), ARRAY[1], ARRAY[2] + height)


def anchors(film):
    front, last = -DIE_D / 2, crest_age(SECONDS - 1 / kit.FPS)
    above = [(ARRAY[0], ARRAY[1], ARRAY[2] + float(np.interp(0.0, *crest_profile(last - n)))) for n in (1, 2)]
    start, _, loop = wire_ends()[-5]
    return {"die left corner": (-DIE_W / 2, front, DIE_TOP), "die right corner": (DIE_W / 2, front, DIE_TOP),
            "crest at the chip": crest_point(0, 1.0), "next crest": crest_point(1, 1.0), "upper crest": above[0], "lower crest": above[1],
            "patch": (PATCH_X[1], ant_y(D.BAND2["line_y"]), BOARD_TOP + COPPER), "bond wire": (BOARD_EDGE - 0.06, start[1], start[2] + loop)}


kit.main(__name__, globals())
