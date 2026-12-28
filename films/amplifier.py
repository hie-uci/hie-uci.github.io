"""The drawing behind the film on the card "AI-Driven Analog/RF Design": a two-stage differential mm-wave amplifier, laid out the way such
circuits are, mirrored about its axis. From left to right: pads (ground, signal, ground), input transformer, transistor pair, two spiral
inductors as its load, series capacitors, a larger transistor pair, output transformer, pads. A made-up example: no chip of ours and
no process, only shapes that a designer recognises. Lengths in scene units; y is up, the signal runs along y = 0.

Every piece: (kind, metal, base, thickness, data). kind "line": data (points, width), it can be drawn along its way; "flat": closed rings.
"""
import math

S, LOW, TOP = 0.2, (0.105, 0.05), (0.185, 0.1)  # half the distance of the pair; base and thickness of the lower and of the upper metal
DEVICE = (0.012, 0.05)


def rect(x0, y0, x1, y1):
    return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]


def flip(points):
    return [[x, -y] for x, y in points]


def octagon(cx, cy, r, first, last):
    """Corners of an octagon with upright sides, by number, counted from the upper right corner against the clock."""
    step = 1 if last >= first else -1
    return [[cx + r * math.cos(math.pi / 8 + k * math.pi / 4), cy + r * math.sin(math.pi / 8 + k * math.pi / 4)] for k in range(first, last + step, step)]


def winding(cx, r, side, leg):
    """One turn of a transformer with its two legs on one side (-1 left, 1 right) that end at x = leg."""
    a = r * math.cos(math.pi / 8)
    turn = octagon(cx, 0, r, 1, 1)  # placeholder, replaced below
    if side < 0:
        turn = octagon(cx, 0, r, 3, -4)  # upper left corner, over the top, down the right side, back along the bottom
        return [[leg, S], [cx - a, S], *turn, [cx - a, -S], [leg, -S]]
    turn = octagon(cx, 0, r, 0, 7)
    return [[leg, S], [cx + a, S], *turn, [cx + a, -S], [leg, -S]]


def transistor(x0, fingers, y0, height, up):
    """A multi-finger transistor: active area, gates across it, sources and drains between them, gate bar, guard ring. `up`: 1 or -1."""
    pitch, out = 0.082, []
    x1 = x0 + fingers * pitch + 0.034
    put = lambda metal, level, r: out.append(("flat", metal, *level, [r if up > 0 else flip(r)[::-1]]))
    put("active", (0.004, 0.012), rect(x0 - 0.02, y0 + 0.1, x1 + 0.02, y0 + height - 0.1))
    for k in range(fingers):
        x = x0 + 0.034 + k * pitch
        put("gate", DEVICE, rect(x + 0.012, y0 + 0.05, x + 0.036, y0 + height - 0.01))
    for k in range(fingers + 1):  # sources and drains take turns
        x, drain = x0 + k * pitch, k % 2
        put("aluminium", (0.066, 0.045), rect(x, y0 + (0.0 if drain else 0.12), x + 0.034, y0 + height - (0.14 if drain else 0.06)))
    put("gate", DEVICE, rect(x0, y0 + height - 0.03, x1, y0 + height + 0.03))
    put("aluminium", (0.066, 0.045), rect(x0, y0 - 0.02, x1, y0 + 0.035))
    ring = [[x0 - 0.13, y0 - 0.085], [x1 + 0.13, y0 - 0.085], [x1 + 0.13, y0 + height + 0.12], [x0 - 0.13, y0 + height + 0.12]]
    inner = [[x0 - 0.085, y0 - 0.045], [x0 - 0.085, y0 + height + 0.075], [x1 + 0.085, y0 + height + 0.075], [x1 + 0.085, y0 - 0.045]]
    out.append(("flat", "gold", 0.012, 0.03, [r if up > 0 else flip(r)[::-1] for r in (ring, inner)]))
    return out, x1


def spiral(cx, cy, r, up, supply):
    """Two turns: up the leg, once round outside, a step inwards at the lower left, once round inside; then under the outer turn to the supply."""
    w, gap = 0.082, 0.055
    q, a = r - w - gap, math.cos(math.pi / 8)
    corner = lambda rr, k: [cx + rr * math.cos(math.pi / 8 + k * math.pi / 4), up * (cy + rr * math.sin(math.pi / 8 + k * math.pi / 4))]
    wire = [[cx + 0.1, up * (S - 0.05)], [cx + 0.1, up * (cy - r * a)], *[corner(r, k) for k in range(-2, 5)], *[corner(q, k) for k in range(5, 13)]]
    end = wire[-1]
    out = cx - r * a - 0.17
    return wire, [end, [out, end[1]], [out, up * supply]]


def comb(x0, y0, x1, y1, teeth, metal, level):
    """A capacitor of interleaved fingers between a bar on the left and one on the right."""
    out, t = [], (y1 - y0) / (2 * teeth - 1)
    out.append(("flat", metal, *level, [rect(x0, y0, x0 + 0.04, y1)]))
    out.append(("flat", metal, *level, [rect(x1 - 0.04, y0, x1, y1)]))
    for k in range(teeth):
        a, b = (x0 + 0.04, x1 - 0.075) if k % 2 else (x0 + 0.075, x1 - 0.04)
        out.append(("flat", metal, *level, [rect(a, y0 + 2 * k * t, b, y0 + (2 * k + 1) * t)]))
    return out


def drawing():
    """All pieces by group: name -> (box of the group, pieces). The groups are what is placed; wires and pads come after."""
    g, wires, top = {}, [], 2.2
    line = lambda pts, w, metal="copper", level=TOP: ("line", metal, *level, (pts, w))
    both = lambda pts, w, metal="copper", level=TOP: [line(pts, w, metal, level), line(flip(pts), w, metal, level)]
    # input transformer
    t1, r1, r2 = -4.12, 0.86, 0.66
    g["T1"] = ((t1 - 0.95, -0.95, t1 + 0.95, 0.95), [line(winding(t1, r1, -1, t1 - 1.02), 0.15), line(winding(t1, r2, 1, t1 + 1.02), 0.13, "gold", LOW)])
    # first pair
    m1, x1 = transistor(-2.72, 10, 0.1925, 0.66, 1)
    m1b, _ = transistor(-2.72, 10, 0.1925, 0.66, -1)
    g["M1u"], g["M1d"] = ((-2.87, 0.07, x1 + 0.15, 0.97), m1), ((-2.87, -0.97, x1 + 0.15, -0.07), m1b)
    # its load: two spiral inductors
    lx = -1.28
    for name, up in (("L1u", 1), ("L1d", -1)):
        wire, under = spiral(lx, 1.36, 0.56, up, top)
        g[name] = ((lx - 0.62, min(up * 0.76, up * 1.96), lx + 0.62, max(up * 0.76, up * 1.96)), [line(wire, 0.082)])
        wires.append(line(under, 0.075, "gold", LOW))
    # series capacitors
    for name, up in (("C1u", 1), ("C1d", -1)):
        lo, hi = sorted((up * 0.07, up * 0.37))
        g[name] = ((-0.98, lo - 0.05, -0.42, hi + 0.05), comb(-0.94, lo, -0.46, hi, 5, "aluminium", TOP))
    # second pair, larger
    m2, x2 = transistor(0.22, 14, 0.1925, 0.78, 1)
    m2b, _ = transistor(0.22, 14, 0.1925, 0.78, -1)
    g["M2u"], g["M2d"] = ((0.07, 0.07, x2 + 0.15, 1.09), m2), ((0.07, -1.09, x2 + 0.15, -0.07), m2b)
    # output transformer
    t2, r3, r4 = 2.86, 0.98, 0.76
    g["T2"] = ((t2 - 1.07, -1.07, t2 + 1.07, 1.07), [line(winding(t2, r3, -1, t2 - 1.14), 0.17), line(winding(t2, r4, 1, t2 + 1.14), 0.14, "gold", LOW)])
    # the ways between them, along the signal, always both halves at once
    wires += both([[t1 + 1.02, S], [-3.0, S], [-3.0, 0.8525], [-2.70, 0.8525]], 0.1)
    wires += both([[x1 - 0.02, S], [-0.94, S]], 0.1)
    wires += both([[-0.46, S], [-0.08, S], [-0.08, 0.9725], [0.24, 0.9725]], 0.1)
    wires += both([[x2 - 0.02, S], [t2 - 1.14, S]], 0.12)
    # supply: from the rails to the middle of the windings and to the inductors, on the lower metal, passing under the pair
    wires += [line([[t1 - r2 * 0.92, 0], [t1 - 0.92, 0], [t1 - 0.92, top]], 0.07, "gold", LOW), line([[t2 + r3 * 0.92, 0], [t2 + 1.32, 0], [t2 + 1.32, top]], 0.09, "gold", LOW)]
    rails = [("line", "gold", *TOP, ([[-5.3, side * top], [4.5, side * top]], 0.2)) for side in (1, -1)]
    # pads: ground, signal, ground at both ends; the ends of the outer windings go to the signal pad and to ground
    pads = [("flat", "aluminium", 0.185, 0.14, [rect(x, y - 0.29, x + 0.62, y + 0.29)]) for x in (-6.0, 4.98) for y in (0.86, 0, -0.86)]
    feed = [line([[t1 - 1.02, S], [-5.27, S], [-5.27, 0], [-5.42, 0]], 0.12), line([[t1 - 1.02, -S], [-5.27, -S], [-5.27, -0.86], [-5.42, -0.86]], 0.12),
            line([[t2 + 1.14, S], [4.7, S], [4.7, 0], [5.02, 0]], 0.12), line([[t2 + 1.14, -S], [4.7, -S], [4.7, -0.86], [5.02, -0.86]], 0.12)]
    # capacitors that steady the supply, in even rows under the rails
    decaps = []
    for x in (-3.42, -2.72, 0.2, 0.9, 1.6):
        for side in (1, -1):
            lo, hi = sorted((side * 1.38, side * 1.94))
            decaps += comb(x, lo, x + 0.56, hi, 7, "dark", (0.012, 0.09))
    return g, wires, feed, rails, pads, decaps


def flat():
    """The finished drawing from above, to check it by eye."""
    from PIL import Image, ImageDraw
    k, w, h = 150, 12.6, 5.4
    im = Image.new("RGB", (int(w * k), int(h * k)), (52, 60, 84))
    d = ImageDraw.Draw(im)
    P = lambda p: ((p[0] + w / 2) * k, (h / 2 - p[1]) * k)
    colour = {"copper": (214, 122, 82), "gold": (222, 176, 84), "aluminium": (196, 200, 206), "gate": (176, 62, 52), "active": (40, 104, 96), "dark": (24, 28, 44)}
    g, *rest = drawing()
    items = [p for _, ps in g.values() for p in ps] + [p for r in rest for p in r]
    for kind, metal, base, thick, data in sorted(items, key=lambda p: (len(p[4]) == 1 or p[0] == "line", p[2])):
        if kind == "flat":
            d.polygon([P(p) for p in data[0]], fill=colour[metal])
            for hole in data[1:]:
                d.polygon([P(p) for p in hole], fill=(52, 60, 84))
        else:
            pts, width = data
            d.line([P(p) for p in pts], fill=colour[metal], width=int(width * k), joint="curve")
    for x0, y0, x1, y1 in (b for b, _ in g.values()):
        d.rectangle([*P((x0, y1)), *P((x1, y0))], outline=(120, 200, 255), width=2)
    return im


if __name__ == "__main__":
    import sys
    flat().save(sys.argv[1], quality=90)
