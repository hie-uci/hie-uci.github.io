"""Geometry of the 3.1-4.7 GHz class-D VCO, read by hand from the lab's own chip photograph.

Coordinates are pixels of the photograph (818 x 410, x to the right, y down). The photograph is slightly
stretched, so each axis has its own scale, set by the outer size of the RF choke, 603 um x 360 um
(TCAS-II 2024, doi 10.1109/TCSII.2024.3407842, Fig. 6a). Check: with these scales the inductor measures
178 um x 205 um, the paper says 180 um x 205 um.

Film unit: 10 um. Origin: centre of the inductor; x to the right and y up as in the photograph.
"""
UM_PER_PX_X, UM_PER_PX_Y = 1.256, 1.310
CENTRE = (356.0, 158.5)


def at(px, py):
    """Photograph pixel to film units."""
    return ((px - CENTRE[0]) * UM_PER_PX_X / 10, (CENTRE[1] - py) * UM_PER_PX_Y / 10)


def outline(points):
    """Pixel polygon to film units, counter-clockwise."""
    xy = [at(*p) for p in points]
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(xy, xy[1:] + xy[:1]))
    return xy if area > 0 else xy[::-1]


def rect(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


# ---------------------------------------------------------------- inductor: three turns, two crossings
TURN_W = 0.70           # line width, 7 um
RINGS = ((8.60, 9.95), (7.28, 8.63), (5.96, 7.31))  # half width, half height of each turn's centre line
RING_CUT = 4.95         # what the 45 degree corner of the outer turn takes off each side


def corner(ring, sx, sy, side):
    """End of a straight side of one turn. side 'v' = the vertical sides, 'h' = the horizontal ones."""
    hx, hy = RINGS[ring]
    cut = RING_CUT - ring * 1.32 * 0.586  # same 45 degree corners on parallel turns
    return (sx * hx, sy * (hy - cut)) if side == "v" else (sx * (hx - cut), sy * hy)


def half_turn(ring, sy, start_x):
    """Corners of the upper (sy = 1) or lower (sy = -1) half of a turn, from side start_x to the other."""
    a, b = start_x, -start_x
    return [corner(ring, a, sy, "v"), corner(ring, a, sy, "h"), corner(ring, b, sy, "h"), corner(ring, b, sy, "v")]


FEED_X = at(447, 0)[0]                     # the two feed lines step apart here
FEED_WIDE_X = at(455, 0)[0]
FEED_END_X = at(592, 0)[0]
FEED_Y, FEED_WIDE_Y = 1.71, 2.27           # half distance between the feed lines, before and after the step
FEED_W, FEED_WIDE_W = 0.78, 0.94

# Current path: feed, outer upper half, (left crossing, top metal) middle lower half, (right crossing, lower
# metal) inner turn, (right crossing, top metal) middle upper half, (left crossing, lower metal) outer lower
# half, feed. The supply enters at the middle of the inner turn, on the left.
LEFT_OVER = [at(287.6, 150.5), at(298.0, 166.5)]
LEFT_UNDER = [at(300.0, 154.5), at(285.3, 160.0)]
RIGHT_OVER = [at(413.9, 149.0), at(403.6, 166.0)]
RIGHT_UNDER = [at(403.7, 153.0), at(413.8, 163.5)]

TOP_RUNS = {  # pieces drawn in the thick top metal, as centre lines
    "outer upper": [(FEED_X, FEED_Y), (RINGS[0][0], FEED_Y)] + half_turn(0, 1, 1) + LEFT_OVER
                   + half_turn(1, -1, -1) + [at(413.9, 164.0)],
    "inner": [at(403.7, 152.0)] + half_turn(2, 1, 1) + half_turn(2, -1, -1) + RIGHT_OVER[::-1]
             + half_turn(1, 1, 1) + [at(298.0, 149.5), at(303.0, 157.5)],
    "outer lower": [at(280.8, 155.6), at(287.6, 166.0)] + half_turn(0, -1, -1) + [(RINGS[0][0], -FEED_Y), (FEED_X, -FEED_Y)],
}
SUPPLY_TAP = [(-RINGS[2][0], 0.0), (at(238, 0)[0], 0.0)]   # lower metal, under the turns to the left

# ---------------------------------------------------------------- what surrounds it
CHOKE = [at(*p) for p in ((181.5, 291.5), (181.5, 17.6), (655.5, 17.6), (655.5, 286.2), (209.2, 286.2),
                          (209.2, 40.4), (627.7, 40.4), (627.7, 124.3), (569.4, 124.3))]
CHOKE_W = 0.78
OUTPUTS = [  # buffer outputs to the two signal pads, dipping under the choke
    [[at(601.2, 164.6), at(601.2, 273.0)], [at(601.2, 291.5), at(601.2, 301.0), at(289.0, 301.0), at(289.0, 326.0)]],
    [[at(613.4, 151.4), at(613.4, 277.0)], [at(613.4, 291.5), at(613.4, 312.2), at(529.0, 312.2), at(529.0, 326.0)]],
]
OUTPUT_W = 0.74

VARACTORS = [rect(465.8, 123.3, 553.3, 130.3), rect(457.5, 147.8, 563.6, 155.6),
             rect(457.5, 161.4, 563.6, 169.2), rect(465.8, 186.7, 553.3, 193.7)]
OPENING = [(337.8, 107.6), (374.2, 107.6), (398.9, 131.2), (398.9, 185.8), (374.2, 209.4), (337.8, 209.4), (313.1, 185.8), (313.1, 131.2)]
SMALL_WINDOW = [(420.5, 150.0), (432.0, 150.0), (432.0, 165.0), (417.5, 165.0), (416.5, 160.0)]
CORE = [rect(573.3, 153.3, 583.3, 164.2), rect(586.5, 147.5, 591.7, 154.2), rect(586.5, 161.7, 591.7, 168.3)]

GUARD = [(323.3, 75.8), (388.7, 75.8), (431.2, 116.6), (431.2, 139.0)], [(431.2, 178.0), (431.2, 200.4), (388.7, 241.2), (323.3, 241.2), (280.8, 200.4), (280.8, 166.5)], [(280.8, 150.5), (280.8, 116.6), (323.3, 75.8)]
GUARD_TICKS = [((323.3, 75.8), (320.5, 69.5)), ((356, 75.8), (356, 67.5)), ((388.7, 75.8), (391.5, 69.5)), ((410, 96.2), (414, 92.0)),
               ((431.2, 116.6), (437.5, 113.8)), ((431.2, 200.4), (437.5, 203.2)), ((410, 220.8), (414, 225.0)), ((388.7, 241.2), (391.5, 247.5)),
               ((356, 241.2), (356, 249.5)), ((323.3, 241.2), (320.5, 247.5)), ((302, 220.8), (298, 225.0)), ((280.8, 200.4), (274.5, 203.2)),
               ((280.8, 116.6), (274.5, 113.8)), ((302, 96.2), (298, 92.0))]

GROUND = [  # areas of dense ground mesh, the lighter fields of the photograph
    [(236, 58), (303, 58), (258, 101), (258, 148), (236, 148)],
    [(236, 169), (258, 169), (258, 214), (303, 258), (236, 258)],
    [(408, 58), (594, 58), (594, 107), (547, 107), (547, 117), (453, 117), (453, 102)],
    [(453, 203), (570, 203), (570, 259), (406, 259), (453, 214)],
    [(10, 6), (147, 6), (147, 27), (10, 27)],
    [(667, 10), (732, 10), (732, 86), (667, 86)],
    [(672, 156), (732, 156), (732, 243), (672, 243)],
    [(70, 386), (8, 324), (8, 302), (30, 302), (30, 314), (86, 314), (86, 233), (163, 233), (163, 283), (172, 298), (262, 302),
     (262, 324), (670, 324), (670, 309), (728, 309), (733, 317), (790, 317), (790, 305), (808, 305), (808, 330), (750, 386)],
]
DECAPS = [((94, 36, 156, 78), "x"), ((94, 84, 156, 126), "x"), ((94, 132, 156, 172), "x"), ((94, 178, 156, 222), "x"),
          ((672, 94, 728, 143), "y"), ((672, 250, 728, 300), "y")]

PADS = ([rect(12, y, 72, y + 32) for y in (34, 157, 208, 263)] + [rect(745, y, 806, y + 32) for y in (19, 141, 197, 264)]
        + [rect(x, 324, x + 32, 383) for x in (152.5, 272, 392.3, 512.6, 632.7)])
DIE = [(0, -90), (818, -90), (818, 334), (757, 394), (61, 394), (0, 334)]   # the upper half of the die is another circuit
SEAL = [(5, -90), (5, 329), (64, 388), (754, 388), (813, 329), (813, -90)]
