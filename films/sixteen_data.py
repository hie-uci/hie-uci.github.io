"""Coordinates for sixteen.py, traced by hand from the two published photographs of the 320 GHz transmitter
(JSSC 2015, doi 10.1109/JSSC.2015.2471847, Fig. 18a; the die photograph is also on the lab's chip page).

RADIATOR: one cell, in pixels of the enlarged cell photograph, measured from the centre of the coupling line;
x to the right, y up, right half only (the cell is mirror symmetric). CELL_PX pixels are one array pitch, 220 um;
that scale also gives the paper's 3 um wide coupling line, its 6 um gaps and the 90 um cell height.

DIE: items around the array, in pixels of the die photograph (709 x 539, origin top left, y down).
"""

CELL_PX = 1208.0  # one 220 um pitch

# Openings in the top metal: (centre line, width). The first list radiates (green in the photograph: nothing but
# oxide and silicon below), the second lies over the lower ground metal.
TOP_SLOT = [((22.5, 56), (22.5, 120), (561.5, 120), (561.5, 192), (0, 192)), 25]
OPEN_SLOTS = [
    [((22.5, 69), (54, 69)), 25],                                                       # foot of the top slot
    [((294, 25), (604, 25)), 32], [((294, -25), (604, -25)), 32],                       # both sides of the coupling line
    [((22.5, -64), (22.5, -126), (302, -126), (302, -194), (75.5, -194), (75.5, -264), (314, -264)), 24],  # bottom slots
]
COVERED_SLOTS = [
    [((54, 71), (218, 71), (272, 25), (300, 25)), 28],                                  # outside of the self-feeding line
    [((22.5, -78), (218, -78), (272, -25), (300, -25)), 28],
    [((30, 21), (198, 21), (210, 9), (210, -16), (198, -28), (30, -28)), 26],           # inside of the self-feeding line
    [((72.5, 84), (72.5, 12)), 32],                                                     # the transistor
    [((22.5, -126), (22.5, -254), (0, -254)), 24],                                      # supply feed
]
CENTRE_GAP = ((-36, 34), (36, 34), (36, -41), (-36, -41))                               # return-path gap
APRON_TOP, APRON_LOW, APRON_FOOT, FOOT_HALF = 226, -82, -294, 345                       # outline of the solid metal

# Die photograph.
PHOTO = (709, 539)
ARRAY_CENTRE_PX = (240.0, 190.5)
PITCH_PX = (92.5, 88.5)
PADS_LEFT = {"x": 22, "y": [472 - 41.6 * k for k in range(12)], "size": (35, 24)}
PADS_BOTTOM = {"x": [27, 70.6, 113.7, 159.5, 202, 246, 288, 330, 372.5, 415, 457, 499], "y": 518.6, "size": (25, 34)}
PADS_TOP = [(602, 21, 25, 28), (690, 17, 33, 22)]
PLL_FIELD = (44, 384, 470, 500)                                                          # dark ground of the PLL blocks
CAPACITORS = [(54 + 51.3 * k, 396, 48, 36) for k in range(8)] + [(365, 434, 47, 32), (415, 434, 47, 30)]
STAIR = [(155, 468), (198, 472), (240, 476), (268, 480), (305, 484), (370, 491)]         # left end and height of the supply lines
INDUCTOR = {"centre": (593, 462), "outer": 38, "inner": 26, "core": 19}
INDUCTOR_FIELD = [(541, 432), (566, 409), (618, 409), (646, 432), (646, 508), (541, 508)]
VCOS = [(590, 47), (590, 135), (590, 223), (590, 312), (590, 401)]
VCO_GAPS = [(28, 5, 17, 24), (-27, -1, 9, 13), (-3, 33, 13, 13), (19, 47, 9, 12), (-20, 47, 5, 4), (-17, 53, 5, 4)]  # dark openings beside each VCO
RIGHT_GAPS = [(696, y / 3, 9, 13) for y in (230, 350, 420, 490, 620, 685, 765, 880, 950, 1025, 1150)]
LINE_GAPS = [(473, y, 7, 7) for y in (60, 148, 237, 325)] + [(508, y, 5, 9) for y in (115, 203, 292)]
