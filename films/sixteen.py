"""Film "sixteen": sixteen sources, one beam. The 320 GHz SiGe transmitter with its phase-locked loop.

R. Han, C. Jiang, A. Mostajeran, M. Emadi, H. Aghasi, H. Sherry, A. Cathelin, E. Afshari, "A SiGe Terahertz Heterodyne
Imaging Transmitter With 3.3 mW Radiated Power and Fully-Integrated Phase-Locked Loop", IEEE JSSC 2015,
doi 10.1109/JSSC.2015.2471847 (first shown at ISSCC 2015, doi 10.1109/ISSCC.2015.7063118).

One camera move, straight back from one radiator to the whole assembly. The silicon under the chip (carrier and lens) is cut
open along the left edge of the die, so the wave shows on the cut. While the four rows run at their own frequencies it is torn
into skewed lobes; the loop locks row after row, and the wave closes into one beam that leaves through the lens.

FROM THE PAPERS  4 x 4 radiators at 220 um; die 1.6 x 1.3 mm, 250 um substrate; silicon carrier 0.3 mm thick, about
  1 cm square; silicon hemisphere 1 cm across; 317 GHz measured; the standing wave in the top slots (Fig. 9); the pattern of
  one radiator (Fig. 13); inside a row the radiators pull each other into step, without the loop the rows run at different
  frequencies (Fig. 20); the oscillator of each row injects at its right end, the bottom one closes the loop. Layout: traced
  from the published photographs (sixteen_data.py).
COMPUTED  phases of the sixteen oscillators from Adler's equation. The wave on the cut: sum of the sixteen slots as line
  sources in silicon at their true places, Fresnel transmission at the sphere, Kirchhoff integral over the sphere for the
  field in air; scalar, one pass, no reflections. Crests lie at true spacing (0.28 mm in silicon, 0.95 mm in air) and the
  side lobes are left in. Check: in silicon the sum has its first null at 18 degrees and side lobes of -9.5 and -11 dB at 28
  and 51 degrees; the paper's own simulation (Fig. 16) shows the null near 18 and lobes of about -9 and -11 dB near 27 and 50.
  The beam is 17 degrees wide in silicon and 13 degrees behind the lens; the paper measured about 20 degrees.
BY EYE  the pace (about 0.9 cycles a second), how unequal the free frequencies are, the half second from row to row, and that
  order spreads through the silicon about eight times faster than the crests travel; the fall of brightness with distance is
  levelled out, crests are drawn as thin lines, and the beam fades towards the edge of the picture. Metal height (5 um; the
  paper gives 3 um), colours and light. Silicon is opaque to the eye: the wave on the cut is drawn, not seen. The circuit
  board and its bond wires are left out, and the array is taken to sit on the lens axis.

Unit: 0.1 mm. The array centre is the origin, z = 0 is the top of the die, the beam runs along -z.
"""
import itertools
import math

import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

import kit
import sixteen_data as D
from kit import FPS, mix, smooth

NAME, SECONDS = "sixteen", 12

# ---------------------------------------------------------------- measured and published numbers
FREQ = 317e9                    # Hz, measured output (ISSCC 2015)
N_SI = 3.418                    # refractive index of high-resistivity silicon
AIR = 299792458 / FREQ * 1e4    # wavelength in air, in units of 0.1 mm: 9.46
PITCH = 2.2                     # 220 um between radiators
DIE = (16.0, 13.0, 2.5)         # 1.6 x 1.3 mm; the 250 um substrate of the paper's simulation
WAFER = (100.0, 3.0)            # silicon carrier, about 1 cm square and 0.3 mm thick
LENS_R = 50.0                   # hemisphere, 1 cm across
LENS_Z = -DIE[2] - WAFER[1]     # flat side (and centre) of the hemisphere

METAL = 0.05                    # height of the top metal: 5 um drawn, 3 um in the paper
CELL = PITCH / D.CELL_PX        # cell photograph to scene
PX = (DIE[0] / D.PHOTO[0], DIE[1] / D.PHOTO[1])
CELLS = [((i - 1.5) * PITCH, (1.5 - j) * PITCH) for j in range(4) for i in range(4)]  # row by row from the top left
CUT = -D.ARRAY_CENTRE_PX[0] * PX[0]  # x of the cut: the left edge of the die, 0.54 mm from the axis


def on_die(px, py):
    """Die photograph pixel to scene."""
    return (px - D.ARRAY_CENTRE_PX[0]) * PX[0], (D.ARRAY_CENTRE_PX[1] - py) * PX[1]


# ---------------------------------------------------------------- phases: Adler's equation for sixteen oscillators
PACE = 0.9  # cycles per film second once locked


def reference_phase(t):
    """Phase of the locked loop; a whole number of turns at the last frame, so the film ends on a crest."""
    return 2 * math.pi * PACE * (t - (SECONDS - 1 / FPS))


def lock_time(row):
    """When the loop takes hold of a row: from, to. The bottom row (3) goes first; its oscillator feeds the divider."""
    return 4.2 + 0.5 * (3 - row), 4.9 + 0.5 * (3 - row)


def solve_phases():
    """Phase of every radiator at every frame. Neighbours in a row pull strongly on each other (they share a line), rows
    only weakly (through the silicon). At lock_time the loop injects its phase at the right end of each row, bottom row first."""
    rng = np.random.default_rng(320)
    free = np.array([0.70, 1.02, 0.77, 1.06])[:, None] + rng.uniform(-0.05, 0.05, (4, 4))
    phase = rng.uniform(0, 2 * math.pi, (4, 4))
    steps = 20
    dt = 1 / FPS / steps
    out = [phase.copy()]
    for k in range((round(SECONDS * FPS) + 3) * steps):
        t = k * dt
        rate = free.copy()
        pull = 10.0 * smooth(t, 0.6, 2.6)
        rate[:, :-1] += pull * np.sin(phase[:, 1:] - phase[:, :-1])
        rate[:, 1:] += pull * np.sin(phase[:, :-1] - phase[:, 1:])
        rate[:-1] += 0.02 * np.sin(phase[1:] - phase[:-1])
        rate[1:] += 0.02 * np.sin(phase[:-1] - phase[1:])
        for j in range(4):
            lock = 16.0 * smooth(t, *lock_time(j))
            rate[j, 3] += lock * math.sin(reference_phase(t) - phase[j, 3])
        phase = phase + 2 * math.pi * rate * dt
        if (k + 1) % steps == 0:
            out.append(phase.copy())
    return np.array(out)


def breath(phase):
    """Brightness of a radiator over its cycle: dim, never off."""
    return 0.2 + 0.8 * ((1 + np.cos(phase)) / 2) ** 1.6


# ---------------------------------------------------------------- the wave on the plane of the cut
STEP_SI, STEP_AIR = 0.1, 0.6                         # sampling of the two maps
AREA_SI = (-50.0, 50.0, -56.0, 0.0)                  # y from, to; z from, to
AREA_AIR = (-75.0, 75.0, -150.0, LENS_Z)


def grid(area, step):
    """Points of a map on the cut, row by row from the lowest z, as images are stored."""
    y0, y1, z0, z1 = area
    y, z = np.meshgrid(np.arange(y0 + step / 2, y1, step), np.arange(z0 + step / 2, z1, step))
    return y.shape, np.stack([np.full(y.size, CUT), y.ravel(), z.ravel()], 1)


E_PLANE = ((0, 15, 30, 45, 60, 75, 90), (0, .8, 2.0, 1.2, -1.0, -4.4, -8.0))  # degrees off axis, dB: one radiator, Fig. 13 (both sides averaged)


def one_radiator(x, y, depth):
    """Field strength of one radiator by direction: across the slots as in Fig. 13; along them a further cosine, which with the length
    of the slot gives the figure's H-plane."""
    across = np.maximum(np.hypot(x, y), 1e-6)
    angle = np.degrees(np.arctan2(across, depth))
    e_plane = 10 ** (np.interp(angle, *E_PLANE) / 20)
    return np.sqrt((y / across * e_plane) ** 2 + (x / across * np.cos(np.radians(angle))) ** 2)


def in_silicon(points, offsets):
    """Field of each row at `points` inside the silicon: every top slot is a line source with the standing wave of the
    paper's Fig. 9 (cosine along the slot). `offsets` is the settled phase of each radiator against the loop."""
    half = 561.5 * CELL
    along = np.linspace(-half, half, 9)
    share = np.cos(math.pi / 2 * along / half)
    share /= share.sum()
    k = 2 * math.pi * N_SI / AIR
    out = np.zeros((4, len(points)), complex)
    for n, (x, y) in enumerate(CELLS):
        strength = one_radiator(points[:, 0] - x, points[:, 1] - y - 156 * CELL, -points[:, 2])
        for dx, a in zip(along, share):
            r = np.sqrt((points[:, 0] - x - dx) ** 2 + (points[:, 1] - y - 156 * CELL) ** 2 + points[:, 2] ** 2)
            out[n // 4] += strength * a * np.exp(1j * (k * r - offsets[n // 4, n % 4])) / np.maximum(r, .3)
    return out


def sphere_patches(size=1.4, widest=1.08):
    """Points spread evenly over the lens: outward normals and the area each stands for. `widest` is the angle covered, 62 degrees."""
    normals, areas = [], []
    step = size / LENS_R
    for a in np.arange(step / 2, widest, step):
        n = max(6, int(2 * math.pi * math.sin(a) / step))
        ph = np.arange(n) * 2 * math.pi / n
        normals.append(np.stack([np.sin(a) * np.cos(ph), np.sin(a) * np.sin(ph), np.full(n, -np.cos(a))], 1))
        areas.append(np.full(n, 2 * math.pi * math.sin(a) * step * LENS_R ** 2 / n))
    return np.vstack(normals), np.concatenate(areas)


def leaving(normals, offsets):
    """Field of each row just outside the lens, and the cosine of the angle at which the ray leaves. Rays come from the array centre."""
    at = normals * LENS_R + (0, 0, LENS_Z)
    cos_in = (at * normals).sum(1) / np.linalg.norm(at, axis=1)
    cos_out = np.sqrt(np.clip(1 - N_SI ** 2 * (1 - cos_in ** 2), 0, 1))
    pass_on = 2 * N_SI * cos_in / (N_SI * cos_in + cos_out) * (cos_out > 0)
    return at, in_silicon(at, offsets) * pass_on, cos_out


def in_air(points, offsets):
    """Field of each row in the air: Kirchhoff integral over the lens. Closer than 0.3 mm to it, where the sum over patches is too
    coarse, the wave is carried on from the nearest point of the lens instead."""
    k = 2 * math.pi / AIR
    normals, areas = sphere_patches()
    at, field, cos_out = leaving(normals, offsets)
    away = points - (0, 0, LENS_Z)
    height = np.linalg.norm(away, axis=1) - LENS_R
    out = np.zeros((4, len(points)), complex)
    far = np.where(height > 2)[0]
    for part in np.array_split(far, 24):
        d = points[part, None] - at[None]
        r = np.linalg.norm(d, axis=2)
        lean = (np.clip((d * normals[None]).sum(2) / r, 0, 1) + cos_out) / 2
        out[:, part] = field * areas / (1j * AIR) @ (np.exp(1j * k * r) / r * lean).T
    near = np.where((height > -1.5) & (height < 4))[0]
    _, start, slant = leaving(away[near] / np.linalg.norm(away[near], axis=1)[:, None], offsets)
    share = np.clip((height[near] - 2) / 2, 0, 1)
    out[:, near] = out[:, near] * share + start * np.exp(1j * k * height[near] * slant) * (1 - share)
    return out


def beam_width(offsets):
    """Half-power width in degrees of the locked beam in the plane of the cut's normal: in silicon, and far behind the lens."""
    normals, areas = sphere_patches()
    at, field, cos_out = leaving(normals, offsets)
    angle = np.radians(np.linspace(-30, 30, 1201))
    way = np.stack([0 * angle, np.sin(angle), -np.cos(angle)], 1)
    inside = np.abs(in_silicon(way * 1e5, offsets).sum(0))
    outside = np.abs((np.exp(-2j * math.pi / AIR * (way @ at.T)) * np.clip((way @ normals.T + cos_out) / 2, 0, 1)) @ (field.sum(0) * areas))
    return [float(np.degrees(np.ptp(angle[p > p.max() / math.sqrt(2)]))) for p in (inside, outside)]


def pattern_check(offsets):
    """Levels in dB of the array in silicon across the slots (E-plane): first null, first and second side lobe. The paper's Fig. 16
    has the null near 18 degrees, the lobes near 27 and 50 degrees at about -9 and -10 dB."""
    angle = np.radians(np.linspace(0, 80, 1601))
    p = np.abs(in_silicon(np.stack([0 * angle, np.sin(angle), -np.cos(angle)], 1) * 1e5, offsets).sum(0))
    level = 20 * np.log10(p / p[0])
    turning = [i for i in range(1, 1600) if (level[i] - level[i - 1]) * (level[i + 1] - level[i]) < 0]
    return [(round(float(np.degrees(angle[i])), 1), round(float(level[i]), 1)) for i in turning[:5]]


# ---------------------------------------------------------------- flat geometry
def ribbon(path, width, overlap=0.0):
    """Outline of a line of constant width with mitred corners; both ends run on by `overlap`."""
    p = np.array(path, float)
    p[0] += (p[0] - p[1]) / np.linalg.norm(p[0] - p[1]) * overlap
    p[-1] += (p[-1] - p[-2]) / np.linalg.norm(p[-1] - p[-2]) * overlap
    d = np.diff(p, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    n = np.stack([-d[:, 1], d[:, 0]], 1)
    m = np.vstack([n[:1], n[:-1] + n[1:], n[-1:]])
    m /= np.linalg.norm(m, axis=1)[:, None]
    along = np.vstack([n[:1], n[1:], n[-1:]])
    m *= (width / 2) / np.maximum(0.4, (m * along).sum(1))[:, None]
    return np.vstack([p + m, (p - m)[::-1]])


def ccw(poly):
    x, y = np.asarray(poly, float).T
    return poly if np.sum(x * np.roll(y, -1) - y * np.roll(x, -1)) > 0 else poly[::-1]


def cut_out(solid, holes):
    """Edge loops of (union of `solid`) minus (union of `holes`), all given as polygons."""
    coords, faces = [], []
    for poly in [ccw(np.asarray(q, float)) for q in solid + holes]:
        faces.append(tuple(range(len(coords), len(coords) + len(poly))))
        coords += [Vector(q) for q in poly]
    verts, _, tris, _, _, origin = delaunay_2d_cdt(coords, [], faces, 0, 1e-5, True)
    half = {}
    for tri, src in zip(tris, origin):
        if any(s < len(solid) for s in src) and not any(s >= len(solid) for s in src):
            for a, b in zip(tri, tri[1:] + tri[:1]):
                half[(a, b)] = True
    after = {}
    for a, b in half:
        if (b, a) not in half:
            after.setdefault(a, []).append(b)
    loops = []
    while after:
        start = next(iter(after))
        loop, at = [start], after[start].pop()
        while at != start:
            loop.append(at)
            at = after[at].pop()
        after = {k: v for k, v in after.items() if v}
        loops.append(np.array([verts[i] for i in loop]))
    return loops


def plate(f, name, loops, z, height, material, bevel):
    """Flat metal with openings and rounded edges, from the loops of cut_out."""
    c = bpy.data.curves.new(name, "CURVE")
    c.dimensions, c.fill_mode = "2D", "BOTH"
    c.extrude, c.bevel_depth, c.bevel_resolution, c.offset = height / 2 - bevel, bevel, 2, -bevel
    for loop in loops:
        sp = c.splines.new("POLY")
        sp.points.add(len(loop) - 1)
        sp.points.foreach_set("co", np.column_stack([loop, np.zeros(len(loop)), np.ones(len(loop))]).ravel())
        sp.use_cyclic_u = True
    ob = bpy.data.objects.new(name, c)
    f.scene.collection.objects.link(ob)
    ob.location.z = z + height / 2
    c.materials.append(material)
    return ob


def quads(f, name, verts, faces, material, smooth_shading=False, attribute=None):
    """Large mesh from numpy arrays; `attribute` is one number per vertex, read in the shader as "field"."""
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(verts))
    me.vertices.foreach_set("co", np.asarray(verts, "f").ravel())
    me.loops.add(faces.size)
    me.loops.foreach_set("vertex_index", np.asarray(faces, "i").ravel())
    me.polygons.add(len(faces))
    me.polygons.foreach_set("loop_start", np.arange(0, faces.size, faces.shape[1], dtype="i"))
    if attribute is not None:
        me.attributes.new("field", "FLOAT", "POINT").data.foreach_set("value", np.asarray(attribute, "f"))
    me.update(calc_edges=True)
    if smooth_shading:
        me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    f.scene.collection.objects.link(ob)
    me.materials.append(material)
    return ob


# ---------------------------------------------------------------- the chip
def both_sides(path):
    return [path, [(-x, y) for x, y in path]]


def slots_of(items, overlap=1.0):
    """Polygons of all traced openings of one cell, still in photograph pixels."""
    return [ribbon(side, width, overlap) for path, width in items for side in both_sides(path)]


def place(poly, cx, cy=0.0):
    return np.asarray(poly, float) * CELL + (cx, cy)


def radiators(f, copper, ground):
    """The slotted top metal of one row as a single plate, copied to four rows; dull lower ground under the covered slots."""
    apron = lambda x: [place([(-606, D.APRON_LOW), (606, D.APRON_LOW), (606, D.APRON_TOP), (-606, D.APRON_TOP)], x),
                       place([(-D.FOOT_HALF, D.APRON_FOOT), (D.FOOT_HALF, D.APRON_FOOT), (D.FOOT_HALF, D.APRON_LOW + 20), (-D.FOOT_HALF, D.APRON_LOW + 20)], x)]
    columns = [c[0] for c in CELLS[:4]]
    end = 2 * PITCH
    solid = [q for x in columns for q in apron(x)]
    solid += [np.array([(s * end - .1, D.APRON_LOW * CELL), (s * end + .1, D.APRON_LOW * CELL), (s * end + .1, D.APRON_TOP * CELL), (s * end - .1, D.APRON_TOP * CELL)]) for s in (-1, 1)]
    open_slots = slots_of([D.TOP_SLOT] + D.OPEN_SLOTS) + [np.array(D.CENTRE_GAP, float)]
    covered = slots_of(D.COVERED_SLOTS)
    holes = [place(q, x) for x in columns for q in open_slots + covered]
    top = plate(f, "radiator row", cut_out(solid, holes), 0.02, METAL, copper, 0.004)
    under = [place(q, x) for x in columns for q in ([(-306, -96), (306, -96), (306, 88), (-306, 88)], [(-38, -270), (38, -270), (38, -90), (-38, -90)])]
    low = plate(f, "lower ground", cut_out(under, [place(q, x) for x in columns for q in open_slots]), 0.002, 0.012, ground, 0.002)
    for ob in (top, low):
        z = ob.location.z
        f.copies(ob, [(0, CELLS[4 * j][1], z) for j in range(4)])


def in_boxes(x, y, boxes, margin):
    """True where (x, y) lies in one of the boxes (cx, cy, w, h), all in scene units."""
    hit = np.zeros(x.shape, bool)
    for cx, cy, w, h in boxes:
        hit |= (np.abs(x - cx) < w / 2 + margin) & (np.abs(y - cy) < h / 2 + margin)
    return hit


def photo_box(px, py, w, h):
    return (*on_die(px, py), w * PX[0], h * PX[1])


def fill_mesh(f, material):
    """The woven metal fill around the circuits: square openings at 9.5 um, in groups of four, wherever the photograph shows it."""
    pitch, inner = 0.0955, 0.031
    left, top = -D.ARRAY_CENTRE_PX[0] * PX[0], D.ARRAY_CENTRE_PX[1] * PX[1]
    nx, ny = int((DIE[0] - .3) / pitch), int((DIE[1] - .3) / pitch)
    gx, gy = np.meshgrid(left + .15 + (np.arange(nx) + .5) * pitch, top - .15 - (np.arange(ny) + .5) * pitch)
    x, y = gx.ravel(), gy.ravel()
    ix, iy = np.meshgrid(np.arange(nx) % 4, np.arange(ny) % 4)
    bar = np.where((ix == 0) | (iy == 0), 0.6, 1.0).ravel()  # every fourth bar is wide
    keep_out = [(cx, cy + (D.APRON_TOP + D.APRON_LOW) / 2 * CELL, PITCH, (D.APRON_TOP - D.APRON_LOW) * CELL) for cx, cy in CELLS]
    keep_out += [(cx, cy + (D.APRON_LOW + D.APRON_FOOT) / 2 * CELL, 2 * D.FOOT_HALF * CELL, (D.APRON_LOW - D.APRON_FOOT) * CELL) for cx, cy in CELLS]
    keep_out += [(0, c[1] + (D.APRON_TOP + D.APRON_LOW) / 2 * CELL, 4 * PITCH + .2, (D.APRON_TOP - D.APRON_LOW) * CELL) for c in CELLS[::4]]
    x0, y0, x1, y1 = D.PLL_FIELD
    dark = [photo_box((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0), photo_box(505, 430, 72, 76), photo_box(593, 468, 104, 76), photo_box(593, 420, 60, 24)]
    dark += [photo_box(*g) for g in D.RIGHT_GAPS + D.LINE_GAPS]
    dark += [photo_box(vx + dx, vy + dy, w, h) for vx, vy in D.VCOS for dx, dy, w, h in D.VCO_GAPS]
    pads = [photo_box(D.PADS_LEFT["x"], y_, 50, 41) for y_ in D.PADS_LEFT["y"]] + [photo_box(x_, D.PADS_BOTTOM["y"], 43, 46) for x_ in D.PADS_BOTTOM["x"]]
    pads += [photo_box(px, py, w + 8, h + 8) for px, py, w, h in D.PADS_TOP]
    keep = ~(in_boxes(x, y, keep_out, -.04) | in_boxes(x, y, dark + pads, 0))
    x, y, bar = x[keep], y[keep], bar[keep]
    sx, sy = np.array([-1, 1, 1, -1]), np.array([-1, -1, 1, 1])
    rings = [(pitch / 2 * np.ones_like(bar), .045), (inner * bar + .002, .045), (inner * bar, .043), (inner * bar, .01)]
    verts = np.stack([np.stack([x[:, None] + sx * r[:, None], y[:, None] + sy * r[:, None], np.full((len(x), 4), z)], -1) for r, z in rings], 1)
    face = np.array([(4 * k + a, 4 * k + (a + 1) % 4, 4 * k + 4 + (a + 1) % 4, 4 * k + 4 + a) for k in range(3) for a in range(4)])
    faces = (face[None] + 16 * np.arange(len(x))[:, None, None]).reshape(-1, 4)
    quads(f, "metal fill", verts.reshape(-1, 3), faces, material)


def octagon(cx, cy, flat_radius):
    r = flat_radius / math.cos(math.pi / 8)
    return np.array([(cx + r * math.cos(math.pi / 8 + k * math.pi / 4), cy + r * math.sin(math.pi / 8 + k * math.pi / 4)) for k in range(8)])


def pll_and_pads(f, copper, dull, gold):
    """Everything of the die around the array: pads, loop filter capacitors, supply lines and the octagonal inductor."""
    for k, y in enumerate(D.PADS_LEFT["y"]):
        x_, y_, w, h = photo_box(D.PADS_LEFT["x"], y, *D.PADS_LEFT["size"])
        f.slab("pad", (x_, y_, .01), (w, h, .07), gold, .012)
    for x in D.PADS_BOTTOM["x"]:
        x_, y_, w, h = photo_box(x, D.PADS_BOTTOM["y"], *D.PADS_BOTTOM["size"])
        f.slab("pad", (x_, y_, .01), (w, h, .07), gold, .012)
    for p in D.PADS_TOP:
        x_, y_, w, h = photo_box(*p)
        f.slab("pad", (x_, y_, .01), (w, h, .07), gold, .012)
    for px, py, w, h in D.CAPACITORS:
        x_, y_, w, h = photo_box(px + w / 2, py + h / 2, w - 3, h)
        f.slab("capacitor", (x_, y_, .005), (w, h, .04), dull, .008)
    for k in range(16):  # supply lines, each starting where the stair in the photograph lets it
        py = 468.5 + 1.75 * k
        start = max([x for x, y in D.STAIR if y <= py + .5], default=155)
        (xa, y_), (xb, _) = on_die(start, py), on_die(530 - max(0, k - 6) * 3, py)
        f.trace("supply", [(xa, y_), (xb, y_)], .026, .01, .03, copper, .004)
    cx, cy = on_die(*D.INDUCTOR["centre"])
    ring = [octagon(cx, cy, D.INDUCTOR[k] * PX[0]) for k in ("outer", "inner", "core")]
    slit = np.array([(cx - .035, cy), (cx + .035, cy), (cx + .035, cy + 1.2), (cx - .035, cy + 1.2)])
    plate(f, "inductor", cut_out([ring[0]], [ring[1], slit]), .02, METAL, copper, .006)
    spokes = [ribbon([(cx, cy), (cx + .30 * math.cos(a), cy + .30 * math.sin(a))], .018) for a in np.arange(8) * math.pi / 4 + math.pi / 8]
    plate(f, "inductor core", cut_out([ring[2]], spokes), .02, .03, dull, .004)
    for s in (-1, 1):
        f.trace("inductor feed", [(cx + s * .10, cy + .8), (cx + s * .10, cy + 1.25)], .05, .02, METAL, copper, .006)
    for vx, vy in D.VCOS[1:]:
        for s in (-1, 1):
            x_, y_ = on_die(vx + s * 6, vy)
            f.trace("vco", [(x_ - s * .02, y_ + .32), (x_ + s * .07, y_ + .25), (x_ + s * .07, y_ - .22), (x_ - s * .04, y_ - .30)], .035, .015, .04, copper, .006)


# ---------------------------------------------------------------- shader pieces
class Graph:
    """Short hand for a node graph: every method makes one node and returns its output."""

    def __init__(self, material):
        self.tree = material.node_tree
        self.link = self.tree.links.new

    def node(self, kind, **settings):
        n = self.tree.nodes.new(kind)
        for key, value in settings.items():
            setattr(n, key, value)
        return n

    def math(self, op, *values):
        n = self.node("ShaderNodeMath", operation=op)
        for socket, value in zip(n.inputs, values):
            if isinstance(value, (int, float)):
                socket.default_value = value
            else:
                self.link(value, socket)
        return n.outputs[0]

    def total(self, values):
        out = values[0]
        for v in values[1:]:
            out = self.math("ADD", out, v)
        return out

    def ramp(self, value, lo, hi):
        """0 at lo, 1 at hi, smooth between."""
        n = self.node("ShaderNodeMapRange", interpolation_type="SMOOTHERSTEP")
        n.inputs["From Min"].default_value, n.inputs["From Max"].default_value = lo, hi
        self.link(value, n.inputs["Value"])
        return n.outputs[0]

    def picture(self, image, u, v, interpolation="Cubic"):
        n = self.node("ShaderNodeTexImage", image=image, interpolation=interpolation, extension="EXTEND")
        at = self.node("ShaderNodeCombineXYZ")
        self.link(u, at.inputs[0])
        self.link(v, at.inputs[1]) if not isinstance(v, float) else setattr(at.inputs[1], "default_value", v)
        self.link(at.outputs[0], n.inputs[0])
        parts = self.node("ShaderNodeSeparateColor")
        self.link(n.outputs[0], parts.inputs[0])
        return parts.outputs


def picture_of(name, red, green, blue):
    """Float image from three maps (rows from the bottom up)."""
    h, w = red.shape
    image = bpy.data.images.new(name, w, h, float_buffer=True, is_data=True)
    image.pixels.foreach_set(np.stack([red, green, blue, np.ones_like(red)], -1).astype("f").ravel())
    image.pack()
    return image


def levelled(fields, points, reach):
    """Divide a map by the strength of the locked wave on its axis (smoothed over a wavelength), so crests are equally bright from the chip to the
    end of the beam; angles, side lobes and what happens while unlocked keep their true proportions."""
    r = np.linalg.norm(points, axis=1)
    locked = np.abs(fields.sum(0))
    rings = np.arange(0, r.max() + reach, reach)
    peak = np.array([locked[(r >= a - reach) & (r < a + reach)].max(initial=0) for a in rings])
    floor = np.interp(12, rings, peak) * 12 / np.maximum(rings, 12)
    return fields / np.maximum(np.interp(r, rings, np.maximum(peak, .8 * floor)), 1e-9)


SPREAD = 19.0  # units per second at which order spreads through the silicon (the crests themselves: 2.5)


class Wave:
    """The field on the cut as images, and the shader that adds the four rows with their phases of the moment."""

    def __init__(self, f, phases):
        self.f = f
        t = np.arange(len(phases)) / FPS
        against = np.exp(1j * (phases - np.array([reference_phase(x) for x in t])[:, None, None]))
        offsets = np.angle(against[-1] / against[-1].sum())
        rows = np.angle((against / against[-1]).sum(2))  # frames x rows, zero once settled
        self.length, self.offsets = len(t) / FPS, offsets
        self.history = picture_of("phase history", np.cos(rows).T, np.sin(rows).T, 0 * rows.T)
        self.maps = {}
        for name, area, step, solve in (("silicon", AREA_SI, STEP_SI, in_silicon), ("air", AREA_AIR, STEP_AIR, in_air)):
            shape, points = grid(area, step)
            fields = levelled(solve(points, offsets), points, AIR / N_SI if name == "silicon" else 4.0)
            r = np.linalg.norm(points, axis=1)
            delay = np.minimum(r, 55) / SPREAD + np.maximum(r - 55, 0) / SPREAD / N_SI
            self.maps[name] = (area, [picture_of(f"{name} row {j}", *(m.reshape(shape) for m in (e.real, e.imag, delay))) for j, e in enumerate(fields)])
        print("beam width in silicon and in air:", beam_width(offsets), "null and side lobes, equal phases:", pattern_check(0 * offsets))

    def shade(self, g, medium, line):
        """Brightness of the crests: a thin line where the phase passes zero (`line`(t) = power of the cosine) on a faint body of light."""
        (y0, y1, z0, z1), images = self.maps[medium]
        split = g.node("ShaderNodeSeparateXYZ")
        g.link(g.node("ShaderNodeNewGeometry").outputs["Position"], split.inputs[0])
        u = g.math("DIVIDE", g.math("SUBTRACT", split.outputs[1], y0), y1 - y0)
        v = g.math("DIVIDE", g.math("SUBTRACT", split.outputs[2], z0), z1 - z0)
        now = g.node("ShaderNodeValue", name="now").outputs[0]
        turn = g.node("ShaderNodeValue", name="turn").outputs[0]
        sharp = g.node("ShaderNodeValue", name="sharp").outputs[0]
        self.f.bake(sharp, "default_value", line)
        self.f.bake(now, "default_value", lambda t: t)
        self.f.bake(turn, "default_value", reference_phase)
        real, imag = [], []
        for j, image in enumerate(images):
            a, b, delay = g.picture(image, u, v)[:3]
            c, s, _ = g.picture(self.history, g.math("DIVIDE", g.math("ADD", g.math("SUBTRACT", now, delay), .5 / FPS), self.length), (j + .5) / 4, "Linear")[:3]
            real.append(g.math("ADD", g.math("MULTIPLY", a, c), g.math("MULTIPLY", b, s)))       # field x exp(-i phase)
            imag.append(g.math("SUBTRACT", g.math("MULTIPLY", b, c), g.math("MULTIPLY", a, s)))
        re, im = g.total(real), g.total(imag)
        size = g.math("SQRT", g.math("ADD", g.math("MULTIPLY", re, re), g.math("MULTIPLY", im, im)))
        phase = g.math("SUBTRACT", g.math("ARCTAN2", im, re), turn)
        wave = g.math("COSINE", phase)
        # Within a wavelength of the metal the phase is nearly the same over a wide patch: a sharp line would flash there for three
        # frames every cycle. There the wave is a soft swell instead, and the lines form below it.
        formed = g.ramp(split.outputs[2], -.8, -4.5)
        sharp = g.math("ADD", 1.6, g.math("MULTIPLY", g.math("SUBTRACT", sharp, 1.6), g.math("MULTIPLY", formed, formed)))
        crest = g.math("MULTIPLY", g.math("POWER", g.math("MAXIMUM", wave, 0.0), sharp), g.math("ADD", .3, g.math("MULTIPLY", formed, .7)))
        body = g.math("MULTIPLY", g.math("POWER", g.math("MAXIMUM", wave, 0.0), 2.0), .07)
        return g.math("MULTIPLY", g.math("ADD", crest, body), g.math("POWER", g.math("MINIMUM", size, 1.15), 2.6))


BLUE = (.0, .30, 1.0)


def line_power(wavelength):
    """Power of the cosine that draws crests of the same width at any wavelength: 0.014 mm close to the chip, 0.04 mm in the last picture."""
    width = lambda t: mix(.14, .40, smooth(t, 3.0, 10.0))
    return lambda t: 2 * math.log(2) * (wavelength / (math.pi * width(t))) ** 2


def grinding_marks(g):
    """0 to 1: long fine streaks along y, as a grinding wheel leaves them on a sawn face."""
    noise, scaled = g.node("ShaderNodeTexNoise"), g.node("ShaderNodeVectorMath", operation="MULTIPLY")
    scaled.inputs[1].default_value = (1.2, .035, 3.0)
    g.link(g.node("ShaderNodeNewGeometry").outputs["Position"], scaled.inputs[0])
    g.link(scaled.outputs[0], noise.inputs["Vector"])
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = 1, 4
    return noise.outputs[0]


def cut_silicon(f, wave):
    """Silicon with the wave drawn on whatever faces the cut. Sawn faces are half dull, the upper side of the carrier is polished."""
    m = f.metal("cut silicon", (.30, .32, .36), .36)
    g = Graph(m)
    surface = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    split = g.node("ShaderNodeSeparateXYZ")
    g.link(g.node("ShaderNodeNewGeometry").outputs["True Normal"], split.inputs[0])
    on_cut = g.math("LESS_THAN", split.outputs[0], -.995)
    g.link(g.math("MULTIPLY", g.math("MULTIPLY", wave.shade(g, "silicon", line_power(AIR / N_SI)), on_cut), 1.7), surface.inputs["Emission Strength"])
    surface.inputs["Emission Color"].default_value = (*BLUE, 1)
    polished = g.math("GREATER_THAN", split.outputs[2], .9)
    grind = g.math("ADD", g.math("MULTIPLY", grinding_marks(g), g.math("SUBTRACT", 1.0, polished)), g.math("MULTIPLY", polished, .5))
    g.link(g.math("MULTIPLY", g.math("ADD", .33, g.math("MULTIPLY", grind, .14)), g.math("SUBTRACT", 1.0, g.math("MULTIPLY", polished, .8))), surface.inputs["Roughness"])
    shade = g.node("ShaderNodeCombineColor")
    for socket, c in zip(shade.inputs, (.30, .32, .36)):
        g.link(g.math("MULTIPLY", c, g.math("SUBTRACT", 1.15, g.math("MULTIPLY", grind, .3))), socket)
    g.link(shade.outputs[0], surface.inputs["Base Color"])
    return m


def air_light(f, wave):
    """The same wave outside, on a sheet that adds its light and hides nothing. It fades before it meets the edge of the picture."""
    m = bpy.data.materials.new("wave in air")
    m.use_nodes = True
    g = Graph(m)
    m.node_tree.nodes.clear()
    position = g.node("ShaderNodeNewGeometry").outputs["Position"]
    away = g.node("ShaderNodeVectorMath", operation="DISTANCE")
    away.inputs[1].default_value = (0, 0, LENS_Z)
    g.link(position, away.inputs[0])
    split = g.node("ShaderNodeSeparateXYZ")
    g.link(position, split.inputs[0])
    fade = g.math("MULTIPLY", g.ramp(split.outputs[2], *BEAM_FADE[f.cut]), g.ramp(g.math("ABSOLUTE", split.outputs[1]), *SIDE_FADE[f.cut]))
    outside = g.math("GREATER_THAN", away.outputs["Value"], LENS_R + .05)
    level = g.math("MULTIPLY", g.math("MULTIPLY", wave.shade(g, "air", line_power(AIR)), outside), g.math("MULTIPLY", fade, 1.8))
    emit, clear, add, out = (g.node(k) for k in ("ShaderNodeEmission", "ShaderNodeBsdfTransparent", "ShaderNodeAddShader", "ShaderNodeOutputMaterial"))
    emit.inputs["Color"].default_value = (*BLUE, 1)
    g.link(level, emit.inputs["Strength"])
    g.link(emit.outputs[0], add.inputs[0])
    g.link(clear.outputs[0], add.inputs[1])
    g.link(add.outputs[0], out.inputs["Surface"])
    return m


BEAM_FADE = {"wide": (-80.0, -65.0), "tall": (-125.0, -70.0)}  # height at which the beam has faded, and from which it is full
SIDE_FADE = {"wide": (74.0, 50.0), "tall": (56.0, 34.0)}      # the same sideways: |y| at which the side lobes have gone


def slot_light(f, material):
    """Light on the floor of the top slots of one radiator, below the metal: |E|^2 of the standing wave at 320 GHz, strongest
    at the middle and zero at the far ends (paper, Fig. 9)."""
    path, width = D.TOP_SLOT
    fine = [np.array(path[0], float)]
    for a, b in itertools.pairwise(path):
        n = max(2, int(np.hypot(b[0] - a[0], b[1] - a[1]) / 14))
        fine += [np.array(a) + (np.array(b) - np.array(a)) * k / n for k in range(1, n + 1)]
    p = np.array(fine)
    edge = ribbon(p, width * 1.3)
    n = len(p)
    level = np.cos(math.pi / 2 * np.clip(np.abs(p[:, 0]) / 561.5, 0, 1)) ** 2 * np.interp(p[:, 1], (60, 130), (.2, 1))
    flat = np.vstack([edge[:n], edge[::-1][:n]])
    i = np.arange(n - 1)
    faces = np.stack([i, i + 1, i + 1 + n, i + n], 1)
    verts = np.vstack([np.column_stack([flat[:, 0] * CELL * side, flat[:, 1] * CELL, np.full(2 * n, .0195)]) for side in (1, -1)])
    return quads(f, "slot light", verts, np.vstack([faces, faces + 2 * n]), material, attribute=np.tile(level, 4))


def soft_patch(f, name, centre, size, material):
    """Light that melts away on all sides, just above the metal. Over a slot it is the same light once more for the distant pictures:
    there a slot is thinner than a pixel and its floor hides behind the metal."""
    u, v = np.meshgrid(np.linspace(-1, 1, 25), np.linspace(-1, 1, 13), indexing="ij")
    verts = np.stack([centre[0] + u * size[0], centre[1] + v * size[1], np.full(u.shape, METAL + .04)], -1).reshape(-1, 3)
    i, k = np.meshgrid(np.arange(24), np.arange(12), indexing="ij")
    a = (i * 13 + k).ravel()
    level = np.cos(math.pi / 2 * u) ** 2 * np.cos(math.pi / 2 * v) ** 4
    return quads(f, name, verts, np.stack([a, a + 13, a + 14, a + 1], 1), material, attribute=level.ravel())


def slot_material(f, color=BLUE, additive=False):
    """Emission = "field" of the vertex x the object's colour, so sixteen copies share one material. `additive` lets the metal show through."""
    m = bpy.data.materials.new("slot light")
    m.use_nodes = True
    g = Graph(m)
    m.node_tree.nodes.clear()
    level = g.node("ShaderNodeSeparateColor")
    g.link(g.node("ShaderNodeObjectInfo").outputs["Color"], level.inputs[0])
    emit, out = g.node("ShaderNodeEmission"), g.node("ShaderNodeOutputMaterial")
    emit.inputs["Color"].default_value = (*color, 1)
    field = g.node("ShaderNodeAttribute", attribute_name="field")
    g.link(g.math("MULTIPLY", field.outputs["Fac"], level.outputs[0]), emit.inputs["Strength"])
    if additive:
        add = g.node("ShaderNodeAddShader")
        g.link(emit.outputs[0], add.inputs[0])
        g.link(g.node("ShaderNodeBsdfTransparent").outputs[0], add.inputs[1])
        g.link(add.outputs[0], out.inputs["Surface"])
    else:
        g.link(emit.outputs[0], out.inputs["Surface"])
    return m


def bake_level(f, ob, level):
    """Key the brightness of an object with slot_material (its colour) over time."""
    for k in range(-1, f.frames + 2):
        v = level(max(0, k) / FPS)
        ob.color = (v, v, v, 1)
        ob.keyframe_insert("color", frame=k)


# ---------------------------------------------------------------- the cut lens
def cut_lens(f, face_material, dome_material, chamfer=.35):
    """Lower half of a sphere, cut open at x = CUT: one flat face with a small rounded edge, and the polished dome behind it."""
    turn = np.linspace(math.pi, 2 * math.pi, 257)

    def ring(x, r):
        return np.column_stack([np.full(len(turn), x), r * np.cos(turn), LENS_Z + r * np.sin(turn)])

    rounded = [(CUT + chamfer * (1 - math.cos(a)), chamfer * (1 - math.sin(a))) for a in np.linspace(0, math.pi / 2, 5)]
    edge = [ring(x, math.sqrt(LENS_R ** 2 - x * x) - back) for x, back in rounded]
    f.mesh("lens cut", edge[0], [tuple(range(len(turn)))], face_material)
    tilt = np.linspace(math.asin((CUT + chamfer) / LENS_R), math.pi / 2, 129)
    rings = edge + [ring(LENS_R * math.sin(b), LENS_R * math.cos(b)) for b in tilt[1:]]
    n, i, k = len(turn), *np.meshgrid(np.arange(len(rings) - 1), np.arange(len(turn) - 1), indexing="ij")
    a = (i * n + k).ravel()
    return quads(f, "lens", np.vstack(rings), np.stack([a, a + n, a + n + 1, a + 1], 1), dome_material, True)


# ---------------------------------------------------------------- one long camera move
def spline(keys, start=0.0):
    """C2 curve through (time, value) keys, leaving the first with slope `start` and at rest at the last."""
    x, y = np.array([k[0] for k in keys], float), np.array([k[1] for k in keys], float)
    n, h = len(x), np.diff(x)
    a, rhs = np.zeros((n, n)), np.zeros(n)
    a[0, 0] = a[-1, -1] = 1
    rhs[0] = start
    for i in range(1, n - 1):
        a[i, i - 1], a[i, i], a[i, i + 1] = 1 / h[i - 1], 2 / h[i - 1] + 2 / h[i], 1 / h[i]
        rhs[i] = 3 * ((y[i] - y[i - 1]) / h[i - 1] ** 2 + (y[i + 1] - y[i]) / h[i] ** 2)
    m = np.linalg.solve(a, rhs)

    def at(t):
        t = min(max(t, x[0]), x[-1])
        i = min(n - 2, int(np.searchsorted(x, t, side="right")) - 1)
        u = (t - x[i]) / h[i]
        return float((1 + 2 * u) * (1 - u) ** 2 * y[i] + u * (1 - u) ** 2 * h[i] * m[i] + u * u * (3 - 2 * u) * y[i + 1] + u * u * (u - 1) * h[i] * m[i + 1])
    return at


LENS_MM = 85
AZIMUTH = 180 - 27  # the last picture is taken from here


def move(f):
    """The camera backs away; `width` is what the picture spans at the subject. Aim and height angle follow from one radiator to the whole."""
    wide = f.cut == "wide"
    if wide:
        width = [(0, 3.6), (2.2, 7.4), (4.5, 24), (6.8, 56), (9.2, 162), (10.6, 206), (12, 213)]
    else:
        width = [(0, 2.8), (2.2, 5.6), (4.5, 17.5), (6.8, 40), (9.2, 102), (10.6, 126), (12, 130.5)]
    log_w = spline([(t, math.log(w)) for t, w in width], start=.22)
    rise = spline([(0, 30), (2, 28), (4.4, 24), (6.8, 20), (9.8, 15.5), (12, 15)])
    around = spline([(0, AZIMUTH - 8), (4.4, AZIMUTH - 4), (9.8, AZIMUTH), (12, AZIMUTH)])
    first = CELLS[4]
    aim = [spline([(0, first[0]), (1.4, first[0] - .1), (4.5, CUT + 2), (6.8, CUT), (12, CUT)]),
           spline([(0, first[1] + .15), (1.4, first[1]), (4.5, 0), (6.8, 0), (12, 0)]),
           spline([(0, 0), (1.4, 0), (4.5, -2), (6.8, -6 if wide else -9), (9.8, -29 if wide else -44), (12, -32 if wide else -47)])]
    shift = spline([(0, 0), (4.4, .04), (9.8, .13 if wide else .07), (12, .13 if wide else .07)])  # subject to the right of the middle, in picture widths
    distance = lambda t: math.exp(log_w(t)) * LENS_MM / 36 * (1 if wide else 1350 / 1080)

    def target(t):
        a, w = math.radians(around(t)), math.exp(log_w(t))
        return aim[0](t) + math.sin(a) * w * shift(t), aim[1](t) - math.cos(a) * w * shift(t), aim[2](t)

    def eye(t):
        d, a, e = distance(t), math.radians(around(t)), math.radians(rise(t))
        x, y, z = target(t)
        return x + d * math.cos(e) * math.cos(a), y + d * math.cos(e) * math.sin(a), z + d * math.sin(e)

    sharp = [spline([(0, first[0]), (2, first[0]), (4.4, CUT), (12, CUT)]), spline([(0, first[1] + .28), (2, first[1] + .2), (4.4, 0), (12, 0)])]
    f.camera(eye, target, lambda t: LENS_MM, lambda t: (sharp[0](t), sharp[1](t), 0), lambda t: mix(.22, .8, smooth(t, 1.5, 7)))


def only_for(light, objects, blockers=None):
    """Light linking: this card is seen by these objects alone (a flag on a film set does the same), and shadowed by `blockers` alone."""
    group = bpy.data.collections.new("lit by one card")
    for ob in objects:
        group.objects.link(ob)
    light.light_linking.receiver_collection = group
    if blockers:
        light.light_linking.blocker_collection = group


def polar(radius, azimuth, height):
    """Position at a distance and direction (degrees) from the array centre, `height` degrees above the die."""
    a, e = math.radians(azimuth), math.radians(height)
    return radius * math.cos(e) * math.cos(a), radius * math.cos(e) * math.sin(a), radius * math.sin(e)


def fade_card(light, across, along, power=1.0):
    """Turn a card into a graded one: `across` and `along` are (dark until, full from) in 0..1 of its two sides, so its
    reflection has one sharp border and one that melts away (faster with a higher `power`); `along` tapers both ends."""
    data = light.data
    data.use_nodes = True
    g = Graph(data)
    emit = next(n for n in data.node_tree.nodes if n.type == "EMISSION")
    split = g.node("ShaderNodeSeparateXYZ")
    g.link(g.node("ShaderNodeNewGeometry").outputs["Parametric"], split.inputs[0])
    level = g.math("POWER", g.ramp(split.outputs[0], *across), power)
    for lo, hi in (along, (1 - along[0], 1 - along[1])):
        level = g.math("MULTIPLY", level, g.ramp(split.outputs[1], lo, hi))
    g.link(level, emit.inputs["Strength"])


def lights(f, chip, silicon):
    """World-fixed cards. Cards marked "mirrored" stand where the camera sees them reflected in a flat face; graded, they give it a slope of light."""
    behind = AZIMUTH + 180

    def set_card(position, target, size, watts, color, receivers, rise, across=None, along=(0, .5), power=1.0, blockers=None):
        card = f.card(position, target, size, 1, color)
        if across:
            fade_card(card, across, along, power)
        f.bake(card.data, "energy", lambda t: watts * smooth(t, *rise))
        only_for(card, receivers, blockers)

    warm, cool, copper = (1, .92, .82), (.62, .79, 1), (1, .88, .74)
    middle, face = (CUT, 0, -28), 360 - AZIMUTH
    set_card(polar(120, behind + 6, 24), (0, 0, 0), (100, 80), 6e4, copper, chip, (-.8, 1.4), across=(0, 1), along=(0, .3), power=1.6)  # mirrored by the metal of the chip
    set_card(polar(60, behind - 50, 60), (0, 0, 0), (50, 1.6), 4e3, (.80, .88, 1), chip, (-.5, 1.5))                                    # line along every edge
    set_card((-10, 10, 80), (0, 0, 0), (60, 60), 2500, (.80, .88, 1), [ob for ob in chip if not ob.name.startswith("pad")], (-.5, 2))
    set_card(polar(420, face + 4, -8), middle, (900, 620), 1.1e6, cool, silicon, (1.5, 5), across=(0, 1), along=(0, .5), power=1.5)                # mirrored by the cut
    block = [ob for ob in silicon if ob.name == "die"]
    for height, watts in ((-20, 3.5e4), (22, 9e3)):  # mirrored by the side wall of the die, seen directly and by way of the polished carrier
        set_card(polar(160, 180 - AZIMUTH + 4, height), (0, 6, 0), (110, 70), watts, cool, block, (1.5, 4), across=(1, 0), along=(0, .3), blockers=block)
    for azimuth, height, watts in ((236, 60, 5.5e5), (118, -18, 3.5e5)):  # mirrored by the bevels: the top front edges, the standing corners
        set_card(polar(300, azimuth, height), (0, 0, 0), (90, 90), watts, (.86, .92, 1), silicon, (1, 4), across=(0, .5))
    lens, slab = ([ob for ob in silicon if ob.name == name] for name in ("lens", "carrier"))
    set_card(polar(300, -14, -14), middle, (190, 420), 9e5, warm, lens, (5, 9), across=(1, 0), along=(0, .3), power=5)                  # limb of the dome: bright rim ...
    set_card(polar(300, 24, -30), middle, (120, 420), 6e4, cool, lens, (5, 9), across=(0, 1), along=(0, .3))                          # ... and a cool window inside it
    set_card(polar(300, 180 - AZIMUTH, -16), (0, 50, -4), (260, 120), 5e4, warm, slab, (1.5, 5), across=(1, 0))                 # mirrored by the left edge of the carrier
    set_card(polar(300, behind, 19), (0, 0, 0), (400, 160), 6e4, cool, slab, (1.5, 5), across=(0, 1), power=1.5)                               # mirrored by the top of the carrier
    set_card(polar(300, behind + 4, 14), (0, 0, 0), (400, 120), 5e4, cool, slab, (8, 10.8), across=(0, 1), power=1.5)                            # and once more for the low last picture


def build(f):
    # A long shutter while the metal fill rushes past by about its own pitch per frame, where it would strobe; half a frame otherwise.
    f.bake(f.scene.render, "motion_blur_shutter", lambda t: .5 + .4 * smooth(t, .6, 1.4) * (1 - smooth(t, 3.6, 5)))
    f.scene.cycles.transparent_max_bounces = 24
    f.scene.cycles.max_bounces, f.scene.cycles.adaptive_threshold = 5, .03
    phases = solve_phases()
    wave = Wave(f, phases)
    f.offsets = wave.offsets
    copper = f.metal("copper", (.94, .69, .50), .17, grain=.22, grain_scale=16)
    dull = f.metal("dull copper", (.36, .28, .22), .30, grain=.3, grain_scale=14)
    ground = f.metal("lower ground", (.46, .33, .26), .25, grain=.4, grain_scale=14)
    gold = f.metal("gold", (1, .73, .36), .24, grain=.16, grain_scale=3)
    skin = f.metal("die surface", (.022, .014, .034), .32, film_nm=380, film_ior=1.8, grain=.3, grain_scale=2)
    cut, polished = cut_silicon(f, wave), f.metal("polished silicon", (.30, .32, .36), .07, grain=.25, grain_scale=.35)
    cx, cy = on_die(D.PHOTO[0] / 2, D.PHOTO[1] / 2)
    f.slab("die", (cx, cy, -DIE[2]), (DIE[0], DIE[1], DIE[2] - .01), cut, .03)
    half = WAFER[0] / 2
    f.slab("carrier", ((CUT + half) / 2, 0, LENS_Z), (half - CUT, WAFER[0], WAFER[1]), cut, .12)
    cut_lens(f, cut, polished)
    silicon = list(bpy.data.objects)
    f.slab("die top", (cx, cy, -.02), (DIE[0] - .08, DIE[1] - .08, .02), skin, .004)
    fill_mesh(f, dull)
    radiators(f, copper, ground)
    pll_and_pads(f, copper, dull, gold)
    chip = [ob for ob in bpy.data.objects if ob not in silicon] + [ob for ob in silicon if ob.name == "die"]
    pulse = lambda t, k: breath(phases[min(len(phases) - 1, round(t * FPS)), k // 4, k % 4])
    places = [(x, y, 0) for x, y in CELLS]
    for k, ob in enumerate(f.copies(slot_light(f, slot_material(f)), places)):
        bake_level(f, ob, lambda t, k=k: pulse(t, k) * smooth(t, -.2, .8) * mix(3.6, 8, smooth(t, 2.0, 4.5)))
    for k, ob in enumerate(f.copies(soft_patch(f, "slot halo", (0, 156 * CELL), (561.5 * CELL, 150 * CELL), slot_material(f, additive=True)), places)):
        bake_level(f, ob, lambda t, k=k: pulse(t, k) * (.5 * smooth(t, 2.8, 5) + 1.1 * smooth(t, 5, 7) + 2.2 * smooth(t, 6.5, 10)))
    gold_light = slot_material(f, (1.0, .50, .06), additive=True)  # the locking signal: the oscillator at the end of a row lights up as the loop takes hold of it
    for row, (vx, vy) in enumerate(D.VCOS[1:]):
        start = lock_time(row)[0] - .3
        spot = soft_patch(f, "locking signal", on_die(vx, vy), (.42, .40), gold_light)
        bake_level(f, spot, lambda t, start=start: 1.0 * breath(reference_phase(t)) * smooth(t, start, start + .4) * (1 - .6 * smooth(t, 7, 9)))
    y0, y1, z0, z1 = AREA_AIR
    x = CUT + .03  # just behind the cut, so that the two never lie in one plane
    sheet = f.mesh("wave in air", [(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)], [(0, 1, 2, 3)], air_light(f, wave))
    sheet.visible_shadow = False
    lights(f, chip, silicon)
    move(f)


def anchors(f):
    """Label points. The crests are read off the computed field: the first two below the lens on the axis of the beam, in the last frame."""
    z = np.arange(LENS_Z - LENS_R - 2, -110, -.02)
    field = in_air(np.stack([np.full(len(z), CUT), 0 * z, z], 1), f.offsets).sum(0)
    crest = [float(z[i]) for i in range(1, len(z)) if field[i].real > 0 and field[i - 1].imag * field[i].imag <= 0]
    return {"die": (0, 0, 0), "one radiator": (CELLS[8][0], CELLS[8][1] + 156 * CELL, METAL), "PLL": (*on_die(*D.INDUCTOR["centre"]), METAL),
            "lens": (CUT, -.55 * LENS_R, LENS_Z - .4 * LENS_R), "beam crest 1": (CUT, 0, crest[0]), "beam crest 2": (CUT, 0, crest[1])}


kit.main(__name__, globals())
