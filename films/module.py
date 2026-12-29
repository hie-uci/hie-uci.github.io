"""Film "module": a 49-63 GHz radar module. The camera follows the signal: out through the bond wires of the chip, along the copper
line, over the four patches of the antenna, and backs away as the wave leaves them. One unit is one millimetre.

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
    signal on the line: one bright spot for each crest that is under way to the antenna, 3.20 to 3.35 mm apart, the wavelength
    of a microstrip line of the drawn width (effective permittivity, Balanis 14-1). It reaches the patches as a crest leaves.
    colour of the die: interference in a clear layer (index 1.5, 285 nm) on its filler metal; it moves only with the angle.
Chosen by eye:
    thickness of the crest line and strength of the veil, the light beside the line and round the patches, copper thickness,
    metal height on the die (exaggerated), wire loop height, glue gaps, 0.14 mm between die and boards, landing pads and
    traces on the FR-4 board, board outline away from the chip, the filler pattern's exact dashes (blended into one tone when
    the camera is far away), all finishes and light.
    The wires to the FR-4 board lean less than on the photograph, so that they land between the antenna boards. Two passive
    dummy lines on each antenna board are left out.
    The paper's photograph of the whole board (Fig. 21a) shows a wider gap between the antenna boards than its text (3 mm)
    and chip photograph allow; the film follows the text.
    The wave is shown about 7 x 10^10 times slower than it is; time comes to a stop at the end.
"""
import math
from itertools import pairwise

import bpy
import kit
import module_data as D
import numpy as np
from kit import SKY, Graph, fade_card, grains, guide, mix, only, path, smooth

NAME, SECONDS = "module", 13.0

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

    def build(self, film, name, material, bevel=0.0):
        return film.mesh(name, self.v, self.f, material, bevel)


def octagon(cx, cy, r):
    return [(cx + r / math.cos(math.pi / 8) * math.cos(math.pi / 8 + k * math.pi / 4),
             cy + r / math.cos(math.pi / 8) * math.sin(math.pi / 8 + k * math.pi / 4)) for k in range(8)]


def chamfered(x0, y0, x1, y1, c):
    return [(x0 + c, y0), (x1 - c, y0), (x1, y0 + c), (x1, y1 - c), (x1 - c, y1), (x0 + c, y1), (x0, y1 - c), (x0, y0 + c)]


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


def woven(film, pitch=0.42):
    """The antenna board: RO4003C is ceramic grains and glass cloth in resin. Seen as a faint plain weave of `pitch` millimetres a yarn (a
    common cloth has 60 yarns an inch) under fine grain; no dark gaps between the yarns, or it looks like a tiled floor."""
    m, b = film._principled("laminate")
    b.inputs["Specular IOR Level"].default_value = 0.42
    b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = 0.25, 0.20
    n = 256
    u, v = np.meshgrid((np.arange(n) + 0.5) / n * 2, (np.arange(n) + 0.5) / n * 2)
    a, c, over = u % 1 - 0.5, v % 1 - 0.5, (np.floor(u) + np.floor(v)) % 2 == 0
    across, along = np.where(over, a, c), np.where(over, c, a)
    yarn = np.cos(math.pi * across) ** 0.7 * (0.55 + 0.45 * np.cos(math.pi * along))
    fibres = 0.5 + 0.5 * np.cos(2 * math.pi * 11 * across)
    image = kit.picture_of("weave", yarn, np.where(over, 0.62, 0.38) + 0.38 * yarn - 0.14 * fibres, fibres)
    g = Graph(m)
    place = g.node("ShaderNodeTexCoord").outputs["Object"]
    at = g.node("ShaderNodeSeparateXYZ")
    g.link(place, at.inputs[0])
    height, tone, _ = g.picture(image, *(g.math("FRACT", g.math("DIVIDE", at.outputs[k], 2 * pitch)) for k in (0, 1)))
    grain = g.node("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value, grain.inputs["Detail"].default_value = 55, 4
    g.link(place, grain.inputs["Vector"])
    speck = g.ramp(grain.outputs[0], 0.35, 0.65)
    bump = g.node("ShaderNodeBump")
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.35, 0.006
    g.link(g.math("ADD", height, g.math("MULTIPLY", speck, 0.22)), bump.inputs["Height"])
    g.link(bump.outputs[0], b.inputs["Normal"])
    g.link(g.math("ADD", 0.36, g.math("MULTIPLY", speck, 0.12)), b.inputs["Roughness"])
    colour = g.node("ShaderNodeMix", data_type="RGBA")
    colour.inputs[6].default_value, colour.inputs[7].default_value = (0.120, 0.128, 0.142, 1), (0.215, 0.225, 0.240, 1)
    g.link(g.math("ADD", g.math("MULTIPLY", tone, 0.55), g.math("MULTIPLY", speck, 0.45)), colour.inputs[0])
    g.link(colour.outputs[2], b.inputs["Base Color"])
    return m


DIE_BASE, DIE_FILL, DIE_FAR = (0.255, 0.225, 0.19), (0.48, 0.43, 0.36), (0.33, 0.29, 0.245)   # filler metal: gaps, dashes, both blended


def materials(film):
    return {
        "gold": worn(film, "gold", (1.0, 0.74, 0.34), 0.12, 60, 0.00004, spread=0.2),
        "plated": worn(film, "plated", (0.98, 0.66, 0.31), 0.20, 5, 0.000002, spread=0.05, tarnish=0.08),
        "copper": worn(film, "copper", (0.92, 0.42, 0.22), 0.10, 3, 0.000004, stretch=(1, 14, 1), spread=0.30, tarnish=0.16),
        "laminate": woven(film),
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
    for w, run in D.LINES:
        metal.ribbon([(*die_xy(*p), w * s) for p in run], z, h * 0.8)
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
    for w, run in D.LINES:
        keep_out += [(min(a[0], b[0]) - w, min(a[1], b[1]) - w, max(a[0], b[0]) + w, max(a[1], b[1]) + w) for a, b in pairwise(run)]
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
    drop = top - z1
    way = [at(0, z0 + 0.012), at(0, z0 + 0.45 * loop), at(0.015, z0 + 0.9 * loop), at(0.10, top + 0.16 * loop, lean), at(0.34, top + 0.06 * loop, lean),
           at(0.62, z1 + 0.66 * drop, lean * 0.6), at(0.84, z1 + 0.28 * drop + 0.004), at(0.95, z1 + 0.07 * drop + 0.006), at(1.0, z1 + 0.005), at(1.05, z1 + 0.001)]
    wire = film.wire("bond wire", way, WIRE_R, mat["gold"], resolution=9)
    wire.data.resolution_u = 32
    for point, width in zip(wire.data.splines[0].points[-3:], (0.95, 0.62, 0.25)):
        point.radius = width
    return wire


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
    """All bond wires, their balls (squashed on the pad, a neck where the wire leaves) and the flat stitches where they land."""
    rng = np.random.default_rng(7)
    wires = wire_ends()
    for start, end, loop in wires:
        bond_wire(film, mat, start, end, loop, rng)
    r = 0.029
    ball = film.lathe("ball", [(0, 0), (0.80 * r, 0), (0.97 * r, 0.10 * r), (r, 0.30 * r), (0.93 * r, 0.55 * r), (0.70 * r, 0.74 * r), (0.52 * r, 0.84 * r), (0.45 * r, 1.05 * r), (0.43 * r, 1.4 * r)], mat["gold"], turns=40)
    film.copies(ball, [s for s, _, _ in wires])
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1)
    stitch = bpy.context.object
    stitch.name = "stitch"
    stitch.data.materials.append(mat["gold"])
    stitch.data.shade_smooth()
    stitch.scale = (0.036, 0.020, 0.0045)
    film.copies(stitch, [(*e[:2], e[2] + 0.002, math.atan2(e[1] - s[1], e[0] - s[0])) for s, e, _ in wires])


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


def build_ground(film, mat, side, half_depth):
    """Plated ground strip at the board edge, and the holes that tie it to the copper underneath."""
    holes = []
    x0, x1, c = ant_x(D.ANT_EDGE_X), ant_x(D.ANT_EDGE_X + D.GROUND_DEPTH), 0.12
    long_up, long_down = ant_y(D.GROUND_LONG[0]), ant_y(D.GROUND_LONG[1])
    pieces = [(ant_y(b), ant_y(a), [ant_y((a + b) / 2)]) for a, b in D.GROUND_PIECES]
    pieces += [(long_up, half_depth, [long_up + 0.24, long_up + 0.60]), (-half_depth, long_down, [long_down - 0.24, long_down - 0.60])]
    circle = [(math.cos(a), math.sin(a)) for a in np.linspace(0, 2 * math.pi, 64, endpoint=False)]
    for y0, y1, rows in pieces:
        here = [(side * ant_x(px), y) for y in rows for px in D.VIA_X]
        outline = [(side * x, y) for x, y in ((x0, y0), (x1 - c, y0), (x1, y0 + c * 0.6), (x1, y1 - c * 0.6), (x1 - c, y1), (x0, y1))]
        loops = [np.array(kit.ccw(np.array(outline)))] + [np.array([(x + VIA_R * u, y + VIA_R * v) for u, v in circle[::-1]]) for x, y in here]
        kit.plate(film, "ground strip", loops, BOARD_TOP, COPPER, mat["plated"], 0.007)
        holes += here
    dark = Batch()
    for x, y in holes:
        dark.prism([(x + 1.1 * VIA_R * u, y + 1.1 * VIA_R * v) for u, v in circle], BOARD_TOP, 0.001)
    dark.build(film, "via holes", mat["hole"])


def build_boards(film, mat):
    half_w, half_d = 13.0, 6.2                 # half length and half depth of a board, by eye
    for side in (1, -1):
        centre = (side * (BOARD_EDGE + half_w), 0)
        film.slab("ground plane", (*centre, GLUE), (2 * half_w, 2 * half_d, 0.022), mat["copper"], 0.004)
        film.slab("laminate", (*centre, GLUE + 0.022), (2 * half_w, 2 * half_d, BOARD_H - 0.022), mat["laminate"], 0.006)
        film.slab("board glue", (*centre, 0), (2 * half_w + 0.06, 2 * half_d + 0.06, GLUE + 0.01), mat["glue"], 0.008)
        antenna_copper(side).build(film, "antenna", mat["copper"], 0.011)
        build_ground(film, mat, side, half_d)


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
CRESTS = range(-2, 3)                          # the last three are in the last picture
CREST_START = 0.62                             # age of the first crest when it fades in
WAVE_STARTS, WAVE_STOPS = 7.6, 12.8            # seconds: from here on time slows down to its stop
CREST_END = 2.575                              # at this age the oldest crest comes down on the board at the left end of the chip
VEIL_TURN = 1.45                               # the veil behind each crest line reaches this far round (radians)
RIM_R = 0.018                                  # radius of the crest line, by eye
RIM_POWER, VEIL_POWER = 5.0, 0.42              # brightness of the line and of the veil, by eye
FOOT = 1.0                                     # the lowest part of a crest dissolves over this height, by eye


def crest_age(t):
    """Periods since crest 0 left the patches (negative before). Time runs evenly, then slows, without a jump, to a stop."""
    span, rise = WAVE_STOPS - WAVE_STARTS, CREST_END - CREST_START
    if t < WAVE_STARTS:
        return CREST_START - (WAVE_STARTS - t) * 2.2 * rise / span
    return CREST_END - rise * max(0.0, (WAVE_STOPS - t) / span) ** 2.2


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
    film.bake(ob, "hide_render", lambda t: not 0.301 < age(t) < CREST_STAGES[-1] or t < 4.0)
    return ob


def build_wave(film):
    """Crests one period apart, each a fine line in the plane of the antenna with a faint veil behind it."""
    lines, veils = [rim_points(a) for a in CREST_STAGES], [veil_points(a) for a in CREST_STAGES]
    for n in CRESTS:
        for name, stages, turns, veil, color, power in (("crest", lines, 8, False, (0.03, 0.36, 1.0), RIM_POWER), ("veil", veils, 40, True, (0.0, 0.27, 0.95), VEIL_POWER)):
            material, level = light_film(film, f"{name} {n}", color, power, veil)
            growing(film, f"{name} {n}", stages, turns, not veil, material, lambda t, n=n: crest_age(t) - n)
            film.bake(level.outputs[0], "default_value", lambda t, n=n: smooth(crest_age(t) - n, 0.30, 0.60) * (1 - smooth(crest_age(t) - n, 2.62, 2.98)) * smooth(t, 4.2, 6.0))


# ---------------------------------------------------------------- the signal on its way to the antenna
def guided(width):
    """Wavelength on a microstrip line of this width (mm): Balanis 14-1."""
    return LAMBDA / math.sqrt((RO4003C_ER + 1) / 2 + (RO4003C_ER - 1) / 2 / math.sqrt(1 + 12 * BOARD_H / width))


def feed_line():
    """The upper transmit line from the chip to its first patch: points, widths, and how many wavelengths are left to go."""
    keys = [(ant_x(x), ant_y(y), w * ANT_SCALE) for x, y, w in D.BAND1["feed"][::-1]]
    keys += [(ant_x(D.BAND1["line_from"]) + 0.02, keys[-1][1], D.BAND1["line_w"] * ANT_SCALE), (ant_x(D.BAND1["patches"][0][0]), keys[-1][1], D.BAND1["line_w"] * ANT_SCALE)]
    points = [np.array(keys[0])]
    for a, b in pairwise(keys):
        n = max(1, round(math.dist(a[:2], b[:2]) / 0.04))
        points += [np.array(mix(a, b, i / n)) for i in range(1, n + 1)]
    p = np.array(points)
    step = np.hypot(*np.diff(p[:, :2], axis=0).T) / np.array([guided(w) for w in (p[1:, 2] + p[:-1, 2]) / 2])
    return p, np.concatenate([np.cumsum(step[::-1])[::-1], [0]])


SPILL = 0.36                                   # how far the light beside the copper reaches, mm


def build_signal(film):
    """Light on the board beside the line and at the two radiating edges of each patch, where the field leaves the copper."""
    verts, faces, left, out = [], [], [], []
    rows = np.array([0.0, 0.12, 0.3, 0.6, 1.0])

    def strip(edge, away, to_go):
        """One band from the copper's edge outwards: `edge` and `away` are lists of points and of unit steps."""
        k, n = len(verts), len(rows)
        for q, d, s in zip(edge, away, to_go):
            verts.extend((*(q + d * SPILL * r), BOARD_TOP + 0.002) for r in rows)
            left.extend([s] * n)
            out.extend(rows)
        faces.extend((k + i * n + j, k + (i + 1) * n + j, k + (i + 1) * n + j + 1, k + i * n + j + 1) for i in range(len(edge) - 1) for j in range(n - 1))

    p, to_go = feed_line()
    along = np.gradient(p[:, :2], axis=0)
    along /= np.linalg.norm(along, axis=1, keepdims=True)
    side = np.stack([-along[:, 1], along[:, 0]], 1)
    for sign in (1, -1):
        strip(p[:, :2] + sign * side * p[:, 2:] / 2, sign * side, to_go)
    for x0, y0, x1, y1 in D.BAND1["patches"]:
        for x, way in ((x0, -1), (x1, 1)):
            ys = np.linspace(ant_y(y0), ant_y(y1), 12)
            strip([np.array((ant_x(x), y)) for y in ys], [np.array((way, 0.0))] * 12, [0.0] * 12)
    m, b = film._principled("signal")
    nt, s = m.node_tree, None
    nt.nodes.remove(b)
    s = Sums(nt)
    read = {}
    for name in ("left", "out"):
        node = nt.nodes.new("ShaderNodeAttribute")
        node.attribute_name, read[name] = name, node.outputs["Fac"]
    age, level = nt.nodes.new("ShaderNodeValue"), nt.nodes.new("ShaderNodeValue")
    crest = s("POWER", s("ADD", 0.5, s("MULTIPLY", s("COSINE", s("MULTIPLY", s("ADD", read["left"], age.outputs[0]), 2 * math.pi)), 0.5)), 3.0)
    fall = s("MULTIPLY", s("EXPONENT", s("MULTIPLY", read["out"], -8.5)), s("SUBTRACT", 1.0, read["out"]))
    glow, clear, add = nt.nodes.new("ShaderNodeEmission"), nt.nodes.new("ShaderNodeBsdfTransparent"), nt.nodes.new("ShaderNodeAddShader")
    glow.inputs["Color"].default_value = (0.03, 0.36, 1.0, 1)
    nt.links.new(s("MULTIPLY", s("MULTIPLY", crest, fall), level.outputs[0]), glow.inputs["Strength"])
    nt.links.new(glow.outputs[0], add.inputs[0])
    nt.links.new(clear.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL").inputs["Surface"])
    film.bake(age.outputs[0], "default_value", crest_age)
    film.bake(level.outputs[0], "default_value", lambda t: SIGNAL_POWER * smooth(t, 1.6, 3.4))
    ob = film.mesh("signal", verts, faces, m)
    ob.visible_shadow = False
    for name, values in (("left", left), ("out", out)):
        ob.data.attributes.new(name, "FLOAT", "POINT").data.foreach_set("value", np.array(values, "f"))


SIGNAL_POWER = 2.2


# ---------------------------------------------------------------- light and camera
METALS = ("antenna", "ground strip", "ground plane", "landing pads", "die metal", "pads", "seal ring", "bond wire", "ball", "stitch", "silicon", "die cores")
WIRES = ("bond wire", "ball", "stitch")
FACES = ("stack", "die fill", "laminate")


def lights(film, eye, target):
    """Graded cards that go with the camera for the metal, thin lamps far out for the edges, a pool of soft light for the boards."""
    size, start, away = (90, 38) if film.cut == "wide" else (80, 86), lambda t: smooth(t, -1.5, 1.2), lambda t: smooth(t, 7.0, 10.0)
    guide(film, eye, target, METALS, lambda t: start(t) * mix(3.6, 7.5, away(t)), size, 45, (1, 0.85, 0.68), bands=3.0, low=0.03)
    guide(film, eye, target, FACES, lambda t: start(t) * mix(2.4, 3.0, away(t)), size, 45, bands=1.8, low=0.20, sky=SKY)
    for place, size, watts, colour in (((5, -40, 16), (60, 3.6), 11000, (0.80, 0.89, 1)), ((-6, 36, 11), (60, 3), 9000, (1, 0.90, 0.78))):
        line = film.card(place, (0, 0, 0), size, watts, colour)                      # a line along every wire and edge
        only(film, line, METALS)
    for back_by, up_by, size, watts in ((16, 7, (40, 30), 1000), (2, 18, (64, 46), 4400)):      # dark gold in the middle of the wires, which mirror the ceiling
        def place(t, back_by=back_by, up_by=up_by):
            e, to = np.array(eye(t)), np.array(target(t))
            return tuple(e - back_by * (to - e) / np.linalg.norm(to - e) + (0, 0, up_by))

        tent = film.card(place(0), eye(0), size, 1, (1, 0.80, 0.56))
        fade_card(tent, (-0.4, 0.9), (-0.2, 0.5), 1.4)
        only(film, tent, WIRES + ("silicon",))
        film.bake_aim(tent, place, eye)
        film.bake(tent.data, "energy", lambda t, watts=watts: watts * smooth(t, -1.5, 0.8))
    pool = film.card((4, -5, 24), (7, 0.5, 0), (30, 18), 1, (1, 0.95, 0.88))
    fade_card(pool, (-0.2, 0.8), (0, 0.5), 1.0)
    only(film, pool, FACES + ("carrier",))
    film.bake(pool.data, "energy", lambda t: 1500 * smooth(t, 2.0, 5.0))


# The skim: t, eye. In the arcade of the wires, up through the gap in their row, over the edge of the antenna board, along the line
SKIM = [(0, (-1.44, 1.06, 0.190)), (1.4, (-0.62, 1.03, 0.195)), (2.4, (0.12, 0.99, 0.225)), (3.2, (0.60, 0.92, 0.42)), (4.1, (1.35, 0.55, 0.74)), (5.2, (3.10, 0.00, 0.95)), (6.4, (5.60, -0.20, 1.35)), (7.6, (7.90, -1.60, 2.10)), (8.8, (8.60, -4.20, 3.20))]
# The gaze: t, degrees to the left of +x, degrees up
GAZE = [(0, 0, -1), (1.6, -2, -2), (2.6, -9, -6), (3.4, -26, -20), (4.3, -14, -23), (5.3, 12, -19), (6.4, 25, -15), (7.6, 36, -11), (8.8, 46, -9)]
# The orbit about a centre: t, azimuth (90 = it looks along +x, 0 = along +y), degrees above the board, width of the picture, lens, centre
WIDE = [(7.4, 60, 12, 8, 28, (13.0, 2.2, 1.2)), (9.0, 50, 17, 16, 34, (11.0, 1.6, 2.4)), (11.0, 36, 23, 28, 42, (7.4, 0.2, 2.7)), (13.0, 31, 24, 30, 44, (6.9, 0.0, 2.7))]
TALL = [(7.4, 62, 13, 7, 28, (13.0, 2.2, 1.2)), (9.0, 60, 20, 12, 34, (11.0, 1.6, 2.8)), (11.0, 60, 28, 20, 46, (8.0, 0.4, 3.0)), (13.0, 57, 29, 21.5, 48, (7.6, 0.3, 3.0))]


def camera_path(cut):
    """Functions of time: eye, target, lens, focus, opening."""
    keys = WIDE if cut == "wide" else TALL
    skim = path(SKIM, start=(0.50, 0, 0), end=(0.9, 0.2, 0.6))
    azimuth, height = (path([(k[0], k[c]) for k in keys], start=v) for c, v in ((1, -4), (2, 2)))
    log_width, lens = path([(k[0], math.log(k[3])) for k in keys], start=0.4), path([(0, 21), (2.4, 21), (4.2, 25)] + [(k[0], k[4]) for k in keys])
    centre = path([(k[0], k[5]) for k in keys])
    yaw_at, dip_at = path([(k[0], k[1]) for k in GAZE]), path([(k[0], k[2] + (0 if cut == "wide" else mix(13, -7, smooth(k[0], 1.6, 4.0)))) for k in GAZE])
    reach = path([(0, 0.42), (2.4, 0.50), (3.6, 1.0), (5.0, 2.2), (8.8, 5.0)])

    def orbit(t):
        e, a, r, (x, y, z) = math.radians(height(t)), math.radians(azimuth(t)), math.exp(log_width(t)) * lens(t) / 36 * (1 if cut == "wide" else 1.25), centre(t)
        return np.array((x - r * math.cos(e) * math.sin(a), y - r * math.cos(e) * math.cos(a), z + r * math.sin(e)))

    def eye(t):
        return tuple(mix(np.array(skim(t)), orbit(max(t, keys[0][0])), smooth(t, 7.0, 10.4)))

    def target(t):
        """Gaze by its two angles: along the way, then at the middle of the module and its wave."""
        e = np.array(eye(t))
        to = np.array(centre(t)) - e
        share = smooth(t, 6.8, 10.4)
        yaw = mix(yaw_at(t), math.degrees(math.atan2(to[1], to[0])), share)
        dip = mix(dip_at(t), math.degrees(math.atan2(to[2], math.hypot(to[0], to[1]))), share)
        yaw, dip, far = math.radians(yaw), math.radians(dip), mix(3.0, float(np.linalg.norm(to)), share)
        return tuple(e + far * np.array((math.cos(dip) * math.cos(yaw), math.cos(dip) * math.sin(yaw), math.sin(dip))))

    def focus(t):
        e, to = np.array(eye(t)), np.array(target(t))
        return tuple(mix(e + (to - e) / np.linalg.norm(to - e) * reach(t), np.array((7.0, 0.5, 0.3)), smooth(t, 7.6, 10.4)))

    return eye, target, lens, focus, path([(0, 0.0014), (2.6, 0.002), (4.2, 0.0035), (6.4, 0.006), (9.0, 0.02), (13.0, 0.045)])


def build(film):
    film.bake(film.scene.render, "motion_blur_shutter", lambda t: mix(0.18, 0.35, smooth(t, 2.5, 6.0)))   # short: wires pass near the lens, crests stay lines
    film.scene.cycles.transparent_max_bounces = 48
    mat = materials(film)
    build_carrier(film, mat)
    build_boards(film, mat)
    build_die(film, mat)
    build_wires(film, mat)
    build_wave(film)
    build_signal(film)
    for name, size, tilt, streaks in (("copper", 0.012, 0.025, 0.06), ("plated", 0.010, 0.02, 0), ("gold", 0.003, 0.010, 0), ("die_metal", 0.004, 0.02, 0), ("silicon", 0.010, 0.025, 0.06)):
        near = grains(mat[name], size, tilt, streaks)
        film.bake(near, "default_value", lambda t: 1 - smooth(t, 7.0, 9.5))
    # far away the filler pattern is finer than two pixels: let it melt into one tone, so that it cannot shimmer
    for name, start in (("die_fill", DIE_FILL), ("die", DIE_BASE)):
        film.bake_input(mat[name], "Base Color", lambda t, start=start: (*mix(start, DIE_FAR, smooth(t, 8.4, 10.0)), 1.0))
    eye, target, lens, focus, opening = camera_path(film.cut)
    lights(film, eye, target)
    film.camera(eye, target, lens, focus, opening)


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
