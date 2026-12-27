"""Magnetic field of the drawn inductor and the field lines of the film "coil".

Law of Biot and Savart for the traced current path (three turns, both crossings, feed lines closed in the
middle of the varactor bank), uniform current over the drawn cross-section (2 x 3 filaments). No ground
metal, no silicon losses. Check: a Neumann sum over this path, with a 7 um x 3 um conductor, gives 2.3 nH; the
paper's field solver, which includes the ground around the coil, gives 2.0 to 2.05 nH.
Units: 10 um, current 1, field in units of mu0 / (4 pi) per 10 um.

Which lines are drawn, and how they move. Let psi be the share of the flux through the opening that lies
between the axis and a point, 0 on the axis and 1 at the inner turn. A drawn line encloses a FIXED amount
of flux, CONTOURS[k] of the peak flux, so at current i (peak 1) it sits where i * psi = CONTOURS[k]: it is born at
the copper as the current grows, swells outward to psi = CONTOURS[k] at the peak and shrinks back. Eight
azimuths, each an equal share of the flux, times two contours: sixteen lines, of which the film draws twelve.
"""
import numpy as np

import coil_data as d

Z_LOW, Z_TOP = 0.35, 1.55      # underside and top of the thick metal as drawn (exaggerated, by eye)
Z_UNDER = 0.14                 # middle of the lower metal in the crossings
CONTOURS = (0.32, 0.48)        # flux that the two sets of lines enclose, as a share of the peak flux through the opening
AZIMUTHS, ORDERS = 8, 2
LEVELS = np.linspace(0.30, 0.90, 41)  # psi values for which lines are traced; the film interpolates
POINTS = 72


def current_path():
    """Centre line of the current as 3D corners, closed."""
    mid = (Z_LOW + Z_TOP) / 2
    bank = d.at(510, 0)[0]
    top, low = (lambda pts: [(*p, mid) for p in pts]), (lambda pts: [(*p, Z_UNDER) for p in pts])
    path = top([(bank, d.FEED_WIDE_Y), (d.FEED_WIDE_X, d.FEED_WIDE_Y), (d.FEED_X, d.FEED_Y), (d.RINGS[0][0], d.FEED_Y)])
    path += top(d.half_turn(0, 1, 1) + d.LEFT_OVER + d.half_turn(1, -1, -1) + [d.RIGHT_UNDER[1]])
    path += low(d.RIGHT_UNDER[::-1]) + top([d.RIGHT_UNDER[0]] + d.half_turn(2, 1, 1) + d.half_turn(2, -1, -1))
    path += top(d.RIGHT_OVER[::-1] + d.half_turn(1, 1, 1) + [d.LEFT_UNDER[0]])
    path += low(d.LEFT_UNDER) + top([d.LEFT_UNDER[1]] + d.half_turn(0, -1, -1))
    path += top([(d.RINGS[0][0], -d.FEED_Y), (d.FEED_X, -d.FEED_Y), (d.FEED_WIDE_X, -d.FEED_WIDE_Y), (bank, -d.FEED_WIDE_Y)])
    return np.array(path + path[:1])


def filaments():
    """Straight pieces (start, end) of six filaments spread over the drawn cross-section, and their weight."""
    p = current_path()
    a, b = p[:-1], p[1:]
    side = np.stack([-(b - a)[:, 1], (b - a)[:, 0], np.zeros(len(a))], 1)
    side /= np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-9)
    starts, ends = [], []
    for across in (-0.25, 0.25):
        for up in (-1 / 3, 0, 1 / 3):
            shift = side * across * d.TURN_W + np.array([0, 0, up * (Z_TOP - Z_LOW)])
            starts.append(a + shift)
            ends.append(b + shift)
    return np.concatenate(starts), np.concatenate(ends), 1 / 6


A, B, WEIGHT = filaments()


def field(points):
    """B at an (n, 3) array of points: closed form of the Biot-Savart integral over each straight piece."""
    out = np.empty_like(points)
    for i in range(0, len(points), 2048):
        q = points[i:i + 2048, None, :]
        r1, r2 = q - A, q - B
        n1, n2 = np.linalg.norm(r1, axis=2), np.linalg.norm(r2, axis=2)
        k = (n1 + n2) / (n1 * n2 * (n1 * n2 + np.einsum("ijk,ijk->ij", r1, r2)) + 1e-9)
        out[i:i + 2048] = WEIGHT * np.einsum("ij,ijk->ik", k, np.cross(r1, r2))
    return out


def trace(seeds, direction, step=0.12, count=900, floor=-0.9):
    """Runge-Kutta along B from each seed until the line is below the silicon surface or far away."""
    p, alive, lines = seeds.copy(), np.ones(len(seeds), bool), [seeds.copy()]

    def unit(x):
        b = field(x)
        return direction * b / np.linalg.norm(b, axis=1, keepdims=True)

    for _ in range(count):
        q = p[alive]
        h = step * np.clip(np.linalg.norm(q, axis=1, keepdims=True) / 9, 0.5, 6)  # longer steps far from the coil
        k1 = unit(q)
        k2 = unit(q + h / 2 * k1)
        p[alive] = q + h * unit(q + h * 0.75 * k2) * (4 / 9) + h * (k1 * 2 / 9 + k2 / 3)
        lines.append(p.copy())
        alive &= (p[:, 2] > floor) & (np.linalg.norm(p, axis=1) < 400)
        if not alive.any():
            break
    return np.array(lines).transpose(1, 0, 2)


def seeds():
    """Points in the middle plane of the turns, [azimuth][order][level], from the flux through the opening."""
    z = (Z_LOW + Z_TOP) / 2
    angles = np.linspace(0, 2 * np.pi, 720, endpoint=False)
    # distance from the centre to the inner face of the inner turn, a stretched octagon
    hx, hy = np.array(d.RINGS[2]) - d.TURN_W / 2
    cut = hx + hy - (d.corner(2, 1, 1, "v")[1] - d.TURN_W * 0.207)
    c, s = np.abs(np.cos(angles)), np.abs(np.sin(angles))
    edge = np.minimum.reduce([hx / np.maximum(c, 1e-9), hy / np.maximum(s, 1e-9), cut / (c + s)])
    u = (np.arange(60) + 0.5) / 60
    r = u[:, None] * edge
    pts = np.stack([r * np.cos(angles), r * np.sin(angles), np.full_like(r, z)], 2)
    bz = field(pts.reshape(-1, 3))[:, 2].reshape(r.shape)
    share = np.cumsum(bz * r * edge / 60, axis=0)        # flux per radian inside r, per angle
    total = share[-1]
    around = np.cumsum(total) / total.sum()
    psi = np.vstack([np.zeros(720), share / total])
    grid = np.concatenate([[0], (np.arange(60) + 1) / 60])
    out = np.empty((AZIMUTHS, ORDERS, len(LEVELS), 3))
    for a in range(AZIMUTHS):
        for k in range(ORDERS):
            want = (a + 0.5 * (1 - k)) / AZIMUTHS  # mirror-symmetric about the feed, the two sets interleaved
            j = int(np.argmin(np.abs(around - want)))
            radius = np.interp(LEVELS, psi[:, j], grid) * edge[j]
            out[a, k] = np.stack([radius * np.cos(angles[j]), radius * np.sin(angles[j]), np.full(len(LEVELS), z)], 1)
    return out


def lines():
    """All lines, shape [azimuth, order, level, POINTS, 3], from the floor inside the coil to the floor outside."""
    s = seeds()
    flat = s.reshape(-1, 3)
    up, down = trace(flat, 1), trace(flat, -1)
    out = np.empty((len(flat), POINTS, 3))
    for i in range(len(flat)):
        whole = np.vstack([down[i][::-1], up[i][1:]])
        length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(whole, axis=0), axis=1))])
        keep = np.concatenate([[True], np.diff(length) > 1e-9])
        where = np.linspace(0, 1, POINTS) * length[-1]
        out[i] = np.stack([np.interp(where, length[keep], whole[keep, c]) for c in range(3)], 1)
    return out.reshape(*s.shape[:3], POINTS, 3)
