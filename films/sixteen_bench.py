"""The bench of the film "sixteen": the terahertz imager up to its target, computed.

C. Jiang et al., "A Fully Integrated 320 GHz Coherent Imaging Transceiver in 130 nm SiGe BiCMOS", IEEE JSSC 2016,
doi 10.1109/JSSC.2016.2599533, Fig. 32 and 33; reviewed in A. Mostajeran, H. Aghasi et al., "Fully Integrated Solutions for High
Resolution Terahertz Imaging", CICC 2019, doi 10.1109/CICC.2019.8780262, Fig. 7.

FROM THE PAPERS  the beam runs level; transmitter chip - 10 cm - Teflon lens - 3 cm - Teflon lens - 10 cm - target; the target is moved
  point by point through the focus and a receiver chip behind it (two more lenses, 23 cm; not shown) records the picture. One of the
  targets was a student card: its chip and the wire of its antenna, both inside the plastic, show in the picture.
COMPUTED  the wave from the silicon lens to the card: scalar beam propagation in steps of 0.08 mm, both lenses as solid Teflon. The
  picture: metal inside the card seen through the square of the field at the focus (the same lenses send and receive).
BY EYE  lens diameter (5 cm) and shape (equal curves, focal length 10 cm for an index of 1.43), the card's print, its chip and the
  run of its antenna. No photograph or data of the papers is used.

Unit 0.1 mm, axes as in sixteen.py: the beam runs along -z.
"""
import hashlib
import math
from pathlib import Path

import bpy
import numpy as np
from kit import Graph, only, path, picture_of, smooth
from PIL import Image, ImageDraw, ImageFilter

TEFLON = 1.43                       # refractive index at 0.3 THz
LENS_AT = (-1000.0, -1300.0)        # middle of the two lenses
CARD_AT = -2300.0
RADIUS, CURVE, RIM = 250.0, 860.0, 20.0   # of a lens: half its diameter, radius of both faces, thickness at the edge
START, END = -60.0, -2760.0         # the wave is computed between these
GRID, CELLS, STEP = 2.0, 512, 0.8


def half_thickness(r):
    """Half the thickness of a lens at the distance r from its axis."""
    return np.where(r < RADIUS, RIM / 2 + np.sqrt(CURVE ** 2 - np.minimum(r, RADIUS) ** 2) - math.sqrt(CURVE ** 2 - RADIUS ** 2), 0.0)


def propagate(start, wavelength, cut):
    """The wave from the plane START on. Returns its slice at x = cut (rows: z falling, columns: y) and the field across the card."""
    k = 2 * math.pi / wavelength
    axis = (np.arange(CELLS) - CELLS // 2) * GRID
    r = np.hypot(*np.meshgrid(axis, axis, indexing="ij"))
    f = np.fft.fftfreq(CELLS, GRID) * 2 * math.pi
    kz = np.sqrt(np.clip(k ** 2 - f[:, None] ** 2 - f[None] ** 2, 0, None))
    on = np.exp(1j * kz * STEP)
    edge = 1 / (1 + np.exp((r - 470) / 8))          # nothing comes back from the border of the grid
    inside = half_thickness(r)
    column = round(cut / GRID) + CELLS // 2
    field, rows, card = start.astype(np.complex64), [], None
    steps = round((START - END) / STEP)
    for n in range(steps):
        z = START - (n + .5) * STEP
        rows.append(field[column].copy())
        if card is None and z < CARD_AT:
            card = field.copy()
        field = np.fft.ifft2(np.fft.fft2(field) * on)
        for middle in LENS_AT:
            if abs(z - middle) < inside.max():
                within = np.abs(z - middle) < inside
                field = field * np.where(within, np.exp(1j * k * (TEFLON - 1) * STEP), 1)
                field = np.where((r > RADIUS) & (abs(z - middle) < STEP), 0, field)      # the mount, and all beyond it, stops the side lobes
        field = field * edge
    return np.array(rows), card


def solve(source, wavelength, cut, folder):
    """`source`(points) gives the field near the silicon lens. The result is kept on disk until this file or the start changes."""
    axis = (np.arange(CELLS) - CELLS // 2) * GRID
    x, y = np.meshgrid(axis, axis, indexing="ij")
    near = np.hypot(x, y) < 150
    start = np.zeros(x.shape, complex)
    start[near] = source(np.stack([x[near], y[near], np.full(near.sum(), START)], 1))
    key = hashlib.sha256(Path(__file__).read_bytes() + np.round(start, 6).tobytes()).hexdigest()[:12]
    cache = Path(folder) / f"bench-{key}.npz"
    if not cache.exists():
        cache.parent.mkdir(parents=True, exist_ok=True)
        rows, card = propagate(start, wavelength, cut)
        np.savez(cache, rows=rows.astype(np.complex64), card=card.astype(np.complex64))
    kept = np.load(cache)
    return kept["rows"], kept["card"]


# ---------------------------------------------------------------- the card: what is printed on it, what is inside
CARD = (856.0, 540.0, 7.6)          # 85.6 x 54 x 0.76 mm
DOT = 0.5                           # of the drawings below: units per picture point
CORNER = 31.8


def drawing(color, mode="RGB"):
    im = Image.new(mode, (round(CARD[0] / DOT), round(CARD[1] / DOT)), color)
    draw = ImageDraw.Draw(im)
    box = lambda x0, y0, x1, y1, fill, r=0: draw.rounded_rectangle([v / DOT for v in (x0, y0, x1, y1)], r / DOT, fill)
    return im, draw, box


def printed():
    """The face of a plain student card, seen by eye: a band, a portrait without a face, lines of text as bars."""
    im, draw, box = drawing((226, 231, 236))
    box(0, 0, 856, 118, (0, 70, 122))
    box(0, 118, 856, 126, (236, 178, 20))
    box(40, 44, 330, 74, (222, 232, 242), 4)
    box(690, 40, 816, 78, (110, 160, 200), 6)
    box(44, 172, 254, 446, (176, 190, 204), 10)
    draw.ellipse([v / DOT for v in (104, 206, 194, 312)], (120, 138, 158))
    draw.pieslice([v / DOT for v in (66, 326, 232, 566)], 180, 360, (120, 138, 158))
    for y, w, h, c in ((186, 330, 30, (52, 66, 84)), (240, 236, 18, (138, 150, 164)), (278, 280, 18, (138, 150, 164)), (392, 210, 24, (52, 66, 84)), (430, 150, 16, (138, 150, 164))):
        box(300, y, 300 + w, y + h, c, 4)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(.7)), float) / 255


def metal_inside():
    """1 where there is metal in the plastic: an antenna of three turns, 1.4 mm wide, and the chip on its carrier."""
    im, draw, box = drawing(0, "L")
    first, pitch, wide = 36, 38, 14
    for n in range(3):
        e = first + pitch * n
        box(e, e, 856 - e, 540 - e, 255, 30 - 6 * n)
        box(e + wide, e + wide, 856 - e - wide, 540 - e - wide, 0, 22 - 6 * n)
    box(560, first, 620, first + 2 * pitch + wide, 0)           # the turns are open here, each leads into the next
    line = lambda *points: draw.line([(x / DOT, y / DOT) for x, y in points], 255, round(wide / DOT), "curve")
    mid = first + wide / 2
    for n in range(2):
        line((556, mid + pitch * n), (572, mid + pitch * n), (608, mid + pitch * (n + 1)), (624, mid + pitch * (n + 1)))
    line((620, mid), (640, mid), (640, 214), (622, 214))         # from the outer end, across the turns, to the chip
    line((562, mid + 2 * pitch), (540, mid + 2 * pitch), (540, 214), (560, 214))
    box(551, 178, 631, 250, 255, 6)                              # carrier of the chip, 8 x 7.2 mm
    return np.asarray(im, float) / 255


def seen(card_field):
    """The picture the imager records: at every point the receiver adds up what passes, weighted with the square of the focused field."""
    mask = metal_inside()
    h, w = mask.shape
    half, fine = 60.0, np.arange(-60.0, 60.0 + DOT, DOT)
    axis = (np.arange(CELLS) - CELLS // 2) * GRID
    along = np.array([np.interp(fine, axis, row.real) + 1j * np.interp(fine, axis, row.imag) for row in card_field[np.abs(axis) <= half]])
    rows = axis[np.abs(axis) <= half]
    spot = np.array([np.interp(fine, rows, c.real) + 1j * np.interp(fine, rows, c.imag) for c in along.T]).T ** 2
    n = len(fine)
    size = (h + n, w + n)
    pad = np.pad(mask, ((0, n), (0, n)), mode="constant")
    lost = np.fft.ifft2(np.fft.fft2(pad) * np.fft.fft2(spot, size))[n // 2:n // 2 + h, n // 2:n // 2 + w] / spot.sum()
    return np.abs(1 - lost)


# ---------------------------------------------------------------- the things on the bench
TABLE = 640.0                       # the bench lies at y = TABLE: "up" is -y here
BEAM_LEAVES, BEAM_ARRIVES = 8.0, 10.6
SCAN = (10.7, 13.5)                 # the card moves through the focus
SCANNED = 372.0                     # how far, of its 540


def half_lens(f, middle, cut, material):
    """One Teflon lens, cut open at x = cut like the silicon."""
    n, m = 181, 97
    y = (RADIUS - .01) * np.sin(np.linspace(-math.pi / 2, math.pi / 2, n))
    reach = np.sqrt(RADIUS ** 2 - y ** 2)
    x = cut + np.linspace(0, 1, m)[None] * (reach - cut)[:, None]
    t = half_thickness(np.minimum(np.hypot(x, y[:, None]), RADIUS - .01))
    face = lambda sign: np.stack([x, np.broadcast_to(y[:, None], x.shape), middle + sign * t], -1).reshape(-1, 3)
    verts = np.vstack([face(1), face(-1)])
    i, k = np.meshgrid(np.arange(n - 1), np.arange(m - 1), indexing="ij")
    a, low = (i * m + k).ravel(), n * m
    faces = [np.stack([a, a + m, a + m + 1, a + 1], 1)[:, ::-1], (np.stack([a, a + m, a + m + 1, a + 1], 1) + low)]
    e = np.arange(n - 1) * m
    faces += [np.stack([e, e + m, e + m + low, e + low], 1), np.stack([e + m - 1, e + 2 * m - 1, e + 2 * m - 1 + low, e + m - 1 + low], 1)[:, ::-1]]
    c = np.arange(m - 1)
    last = (n - 1) * m
    faces += [np.stack([c, c + 1, c + 1 + low, c + low], 1)[:, ::-1], np.stack([c + last, c + 1 + last, c + 1 + last + low, c + last + low], 1)]
    return f.mesh("teflon lens", verts, np.vstack(faces), material, 1.6)


def mount(f, middle, cut, black, steel):
    """Black ring that holds a lens, cut open with it, on a steel post."""
    arc = [(269 * math.cos(a), 269 * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 97)]
    f.trace("mount", [(cut, -269), *arc, (cut, 269)], 38, middle - 26, 52, black, 3)
    f.wire(f"mount post {-middle:.0f}", [(cut + 66, 280, middle), (cut + 66, TABLE, middle)], 63.5, steel, 24)
    f.wire("foot", [(cut + 66, TABLE - 60, middle), (cut + 66, TABLE, middle)], 150, black, 24)


def card_path(t):
    """Height of the card's middle: its upper edge starts just below the focus, then the card rises through it."""
    return CARD[1] / 2 + 5 - SCANNED * smooth(t, *SCAN)


def card_material(f, card_field):
    """Print on the part that waits; on the part that has passed the focus, what the terahertz wave sees inside."""
    m = f.plastic("student card", (1, 1, 1), .34, coat=.25)
    g = Graph(m)
    surface = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    local, world = g.node("ShaderNodeSeparateXYZ"), g.node("ShaderNodeSeparateXYZ")
    g.link(g.node("ShaderNodeTexCoord").outputs["Object"], local.inputs[0])
    g.link(g.node("ShaderNodeNewGeometry").outputs["Position"], world.inputs[0])
    u = g.math("ADD", .5, g.math("DIVIDE", local.outputs[0], CARD[0]))
    v = g.math("ADD", .5, g.math("DIVIDE", local.outputs[1], CARD[1]))
    face, inside = printed()[::-1], seen(card_field)[::-1]
    ink = g.picture(picture_of("print", *np.moveaxis(face, 2, 0)), u, v)
    metal = g.picture(picture_of("inside", inside, inside, inside), u, v)[0]
    down = world.outputs[1]
    done = g.ramp(down, 5, -5)
    shade = g.node("ShaderNodeCombineColor")
    for socket, color, clear in zip(shade.inputs, ink, (.80, .90, 1.0)):
        g.link(g.math("ADD", g.math("MULTIPLY", color, g.math("SUBTRACT", 1.0, done)), g.math("MULTIPLY", g.math("MULTIPLY", metal, clear), done)), socket)
    g.link(shade.outputs[0], surface.inputs["Base Color"])
    busy = g.node("ShaderNodeValue", name="busy").outputs[0]
    f.bake(busy, "default_value", lambda t: smooth(t, SCAN[0] - .25, SCAN[0] + .2) * (1 - .55 * smooth(t, SCAN[1] - .3, SCAN[1] + .3)))
    line = g.math("EXPONENT", g.math("MULTIPLY", g.math("POWER", g.math("DIVIDE", down, 5.5), 2.0), -1.0))
    glow = g.math("ADD", g.math("MULTIPLY", line, 1.7), g.math("MULTIPLY", g.math("MULTIPLY", metal, done), .10))
    front = g.node("ShaderNodeSeparateXYZ")
    g.link(g.node("ShaderNodeNewGeometry").outputs["Normal"], front.inputs[0])
    g.link(g.math("MULTIPLY", g.math("MULTIPLY", glow, busy), g.math("GREATER_THAN", front.outputs[2], .5)), surface.inputs["Emission Strength"])
    surface.inputs["Emission Color"].default_value = (.12, .45, 1.0, 1)
    return m


def student_card(f, card_field, black, steel):
    """The target in its clamp; clamp and post rise with it."""
    w, h, thick = CARD
    corner = [(CORNER * math.cos(a), CORNER * math.sin(a)) for a in np.linspace(0, math.pi / 2, 13)]
    outline = [(sx * (w / 2 - CORNER) + x * c - y * d, sy * (h / 2 - CORNER) + x * d + y * c)
               for sx, sy, c, d in ((1, 1, 1, 0), (-1, 1, 0, 1), (-1, -1, -1, 0), (1, -1, 0, -1)) for x, y in corner]
    card = f.prism("student card", outline, 0, thick, card_material(f, card_field), .9)
    clamp = f.slab("clamp", (0, -h / 2 - 12, -26), (150, 60, 58), black, 4)
    post = f.wire("clamp post", [(0, -h / 2 - 40, 3), (0, -h / 2 - 900, 3)], 40, steel, 24)
    for ob in (card, clamp, post):
        ob.rotation_euler = (0, 0, math.pi)                         # the card's own "up" points to -y
        ob.location.z = CARD_AT - thick / 2
        f.bake(ob, "location", card_path, 1)


def bench_light(f):
    """Cards for the bench alone. They come up while the camera backs away, so nothing of them reaches the chip."""
    groups = {"all": ("teflon lens", "mount", "student card", "clamp", "table", "board", "lead", "holder"), "no table": ("mount", "clamp", "holder"), "module": ("board", "lead"), "card": ("student card",),
              "lens": ("teflon lens",), "table": ("table", "foot")}
    things = {}
    for key, names in groups.items():
        things[key] = bpy.data.collections.new(key)
        for ob in f.scene.collection.objects:
            if ob.name.startswith(names):
                things[key].objects.link(ob)
    late = lambda t: smooth(t, 7.6, 10.4)
    for place, target, size, watts, color, seen_by in (
            ((-2600, -2600, 900), (0, 0, -1300), (2600, 1500), 9.0e7, (1, .95, .88), "no table"),    # key, above and beside the camera
            ((-2600, -2600, 900), (0, 0, -2300), (2200, 1500), 9.5e7, (1, .97, .93), "card"),        # weak on the card, so the focus shows on it
            ((-1500, -1800, 2600), (0, 0, 0), (1500, 1500), 2.6e8, (1, .95, .88), "module"),
            ((300, -3600, -3400), (0, TABLE, -1500), (3000, 2200), 7.0e8 if f.cut == "wide" else 2.0e8, (.66, .80, 1), "table"),  # a pool of light that ends before the edge of the picture
            ((2600, -1800, -4200), (0, 0, -1500), (500, 2600), 1.6e8, (.62, .80, 1), "no table"),    # rim from behind
            ((2300, -1500, -2900), (0, 0, -1150), (500, 1800), 0.9e8, (.70, .85, 1), "lens"),        # the Teflon glows from behind and stays dim on its cut
            ((600, -3000, -1300), (0, 0, -1300), (300, 3600), 3.0e7, (1, .97, .93), "no table")):    # long strip above: a line along every ring
        card = f.card(place, target, size, 1, color)
        f.bake(card.data, "energy", lambda t, watts=watts: watts * late(t))
        card.light_linking.receiver_collection = things[seen_by]


def post_light(f, cut):
    """Two upright strips for every steel post: a broad one mirrored left of its middle, a thin one near its right edge."""
    lens_side = 141 if f.cut == "wide" else 123                      # direction of the camera in the plane of the table, degrees from +x to +z
    for name, x, z in (("holder post", cut + 66, 3), *((f"mount post {-m:.0f}", cut + 66, m) for m in LENS_AT), ("clamp post", 0, CARD_AT)):
        for turn, width, level in ((-62, 150, 2.6), (104, 46, 6.0)):
            a = math.radians(lens_side + turn)
            card = f.card((x + 450 * math.cos(a), 220, z + 450 * math.sin(a)), (x, 220, z), (840, width), 1, (.84, .91, 1))
            f.bake(card.data, "energy", lambda t, watts=840 * width * level: watts * smooth(t, 7.6, 10.4))
            only(f, card, (name,))


def backdrop(f, target):
    """A breath of blue light far behind the lenses, so their black rings stand out; nothing of it at the edges of the picture and at the table."""
    m = bpy.data.materials.new("backdrop")
    m.use_nodes = True
    g = Graph(m)
    m.node_tree.nodes.clear()
    at = g.node("ShaderNodeSeparateXYZ")
    g.link(g.node("ShaderNodeTexCoord").outputs["Object"], at.inputs[0])
    away = g.math("SQRT", g.math("ADD", g.math("POWER", g.math("DIVIDE", at.outputs[0], 2800.0), 2.0), g.math("POWER", g.math("DIVIDE", g.math("SUBTRACT", at.outputs[1], 200.0), 1000.0), 2.0)))
    late = g.node("ShaderNodeValue").outputs[0]
    f.bake(late, "default_value", lambda t: (.075 if f.cut == "wide" else .035) * smooth(t, 8.4, 10.8))
    emit, clear, add, out = (g.node(k) for k in ("ShaderNodeEmission", "ShaderNodeBsdfTransparent", "ShaderNodeAddShader", "ShaderNodeOutputMaterial"))
    emit.inputs["Color"].default_value = (.10, .30, 1.0, 1)
    g.link(g.math("MULTIPLY", g.math("MULTIPLY", g.ramp(away, 1.0, 0.0), g.ramp(at.outputs[1], TABLE, 60.0)), late), emit.inputs["Strength"])
    g.link(emit.outputs[0], add.inputs[0])
    g.link(clear.outputs[0], add.inputs[1])
    g.link(add.outputs[0], out.inputs["Surface"])                    # it adds its light and hides nothing: the table goes on behind it
    a = math.radians((141 if f.cut == "wide" else 123) + 180)
    middle, right = np.array((target[0] + 4200 * math.cos(a), 0, target[2] + 4200 * math.sin(a))), np.array((math.sin(a), 0, -math.cos(a)))
    wall = f.mesh("backdrop", [(-4500, TABLE, 0), (4500, TABLE, 0), (4500, -3500, 0), (-4500, -3500, 0)], [(0, 1, 2, 3)], m)
    wall.location = middle
    wall.rotation_euler = (0, math.atan2(-right[2], right[0]), 0)
    wall.visible_glossy = wall.visible_diffuse = wall.visible_shadow = False


def front_of_beam(t):
    """How far the locked beam has come (z)."""
    return path([(BEAM_LEAVES, -60.0), (9.2, -620.0), (BEAM_ARRIVES, -2300.0), (11.2, -3200.0)], end=-800)(t) if t > BEAM_LEAVES else -60.0


def steep(f, g, y, z):
    """Fades what leaves the silicon lens far off the axis, once the camera is away: from there those side lobes are a few loose arcs."""
    far = g.node("ShaderNodeValue").outputs[0]
    f.bake(far, "default_value", lambda t: smooth(t, 8.0, 9.2))
    narrow = g.ramp(g.math("DIVIDE", g.math("ABSOLUTE", y), g.math("MAXIMUM", g.math("MULTIPLY", z, -1.0), 1.0)), .85, .50)
    return g.math("SUBTRACT", 1.0, g.math("MULTIPLY", far, g.math("SUBTRACT", 1.0, narrow)))


def beam(f, rows, wavelength, turn, line, cut):
    """The wave of the bench on a sheet in the plane of the cut: it adds its light and hides nothing."""
    peak = np.abs(rows).max(1)
    keep = np.exp(-(np.arange(-60, 61) / 25.0) ** 2)
    peak = np.convolve(np.pad(peak, 60, mode="edge"), keep / keep.sum(), "valid")
    even = rows / peak[:, None]
    bright = (peak / peak[50]) ** .42
    image = picture_of("beam", even.real[::-1], even.imag[::-1], np.broadcast_to(bright[::-1, None], even.shape))
    m = bpy.data.materials.new("beam")
    m.use_nodes = True
    g = Graph(m)
    m.node_tree.nodes.clear()
    split = g.node("ShaderNodeSeparateXYZ")
    g.link(g.node("ShaderNodeNewGeometry").outputs["Position"], split.inputs[0])
    y, z = split.outputs[1], split.outputs[2]
    side = CELLS * GRID
    real, imag, level = g.picture(image, g.math("ADD", g.math("DIVIDE", y, side), .5 + .5 / CELLS), g.math("DIVIDE", g.math("SUBTRACT", z, END), START - END))[:3]
    now, sharp, tip = (g.node("ShaderNodeValue", name=n).outputs[0] for n in ("turn", "sharp", "tip"))
    f.bake(now, "default_value", turn)
    f.bake(sharp, "default_value", line)
    f.bake(tip, "default_value", front_of_beam)
    size = g.math("SQRT", g.math("ADD", g.math("MULTIPLY", real, real), g.math("MULTIPLY", imag, imag)))
    crest = g.math("MAXIMUM", g.math("COSINE", g.math("SUBTRACT", g.math("ARCTAN2", imag, real), now)), 0.0)
    wave = g.math("ADD", g.math("POWER", crest, sharp), g.math("MULTIPLY", g.math("POWER", crest, 2.0), .07))
    here = g.math("MULTIPLY", g.math("MULTIPLY", g.ramp(z, JOIN[0], JOIN[1]), steep(f, g, y, z)), g.ramp(g.math("SUBTRACT", z, tip), -160.0, 160.0))
    ends = g.math("MULTIPLY", g.ramp(z, END + 20, END + 330), g.math("MAXIMUM", g.ramp(g.math("ABSOLUTE", y), 330.0, 150.0), g.ramp(z, -760.0, -160.0)))  # side lobes fade before the mount
    strength = g.total([g.math("MULTIPLY", g.math("MULTIPLY", g.math("MULTIPLY", wave, g.math("POWER", g.math("MINIMUM", size, 1.1), 2.6)), g.math("MULTIPLY", level, 1.8)), g.math("MULTIPLY", here, ends))])
    emit, clear, add, out = (g.node(k) for k in ("ShaderNodeEmission", "ShaderNodeBsdfTransparent", "ShaderNodeAddShader", "ShaderNodeOutputMaterial"))
    emit.inputs["Color"].default_value = (.0, .30, 1.0, 1)
    g.link(strength, emit.inputs["Strength"])
    g.link(emit.outputs[0], add.inputs[0])
    g.link(clear.outputs[0], add.inputs[1])
    g.link(add.outputs[0], out.inputs["Surface"])
    x = cut - .6
    sheet = f.mesh("beam", [(x, -side / 2, END), (x, side / 2, END), (x, side / 2, START), (x, -side / 2, START)], [(0, 1, 2, 3)], m)
    sheet.visible_shadow = False
    return sheet


JOIN = (-84.0, -112.0)              # here the wave of the first part (four rows, sixteen.py) hands over to the beam of the bench


def table(f):
    """Black bench plate with its threaded holes every 25 mm."""
    m = f.plastic("table", (.014, .015, .018), .34)
    g = Graph(m)
    surface = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    split = g.node("ShaderNodeSeparateXYZ")
    g.link(g.node("ShaderNodeNewGeometry").outputs["Position"], split.inputs[0])
    away = [g.math("SUBTRACT", g.math("FRACT", g.math("DIVIDE", split.outputs[k], 250.0)), .5) for k in (0, 2)]
    r = g.math("SQRT", g.math("ADD", g.math("MULTIPLY", away[0], away[0]), g.math("MULTIPLY", away[1], away[1])))
    hole = g.math("LESS_THAN", r, .125)
    g.link(g.math("MULTIPLY", .5, g.math("SUBTRACT", 1.0, hole)), surface.inputs["Specular IOR Level"])
    f.mesh("table", [(-5000, TABLE, -9000), (6000, TABLE, -9000), (6000, TABLE, 4000), (-5000, TABLE, 4000)], [(0, 1, 2, 3)], m)


def build(f, rows, card_field, wavelength, turn, line, cut):
    """Lenses, card, holders, table, light and the wave between them."""
    teflon = f.plastic("teflon", (.80, .82, .84), .42)
    surface = next(n for n in teflon.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    surface.inputs["Subsurface Weight"].default_value, surface.inputs["Subsurface Scale"].default_value = .6, 14
    surface.inputs["Subsurface Radius"].default_value = (1, 1, 1)
    black, steel = f.plastic("black anodized", (.018, .019, .021), .36), f.metal("steel", (.64, .65, .67), .20)
    for middle in LENS_AT:
        half_lens(f, middle, cut, teflon)
        mount(f, middle, cut, black, steel)
    student_card(f, card_field, black, steel)
    f.slab("holder", (cut + 75, 172, -14), (150, 60, 34), black, 3)
    f.wire("holder post", [(cut + 66, 190, 3), (cut + 66, TABLE, 3)], 63.5, steel, 24)
    f.wire("foot", [(cut + 66, TABLE - 60, 3), (cut + 66, TABLE, 3)], 150, black, 24)
    table(f)
    beam(f, rows, wavelength, turn, line, cut)
    bench_light(f)
    post_light(f, cut)
    backdrop(f, (cut, 0, -1100))
