"""Shared studio for the website's films: Blender's Cycles path tracer driven from Python (the bpy wheel).

A film is a module with NAME, SECONDS, build(film) and, if it needs labels, anchors(film). It ends with
`kit.main(__name__, globals())`. Everything that moves is a function of time t in seconds, baked to one key
per frame, so motion blur is right and any frame can be rendered on its own.

    python pmcw.py still --t 3.2            one look-dev frame   (out/<name>/still-<cut>-<t>.png)
    python pmcw.py sheet                    contact sheet of the whole film
    python pmcw.py preview                  the film small and rough, 20 pictures a second, to judge pace and camera
    python pmcw.py final --cut wide         every frame as scene light, out/<name>/frames-<cut>/*.exr; resumes after a stop

`develop.py` turns the frames of `final` into the films and pictures of the page: exposure and contrast are chosen there, so a
change of look needs no new rendering.
"""
import argparse
import json
import math
import shutil
import subprocess
import time
from pathlib import Path

try:
    import fcntl
except ImportError:  # Windows has no flock: start the films one after the other there
    fcntl = None

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector
from mathutils.geometry import delaunay_2d_cdt

FPS = 60  # suits every screen: one picture each at 60 Hz, two each at 120 Hz
CUTS = {"wide": (3840, 1632), "tall": (1440, 1800)}  # desktop band in 4K, and phones
SAMPLES = 256  # at most: a point that is clear sooner stops sooner
OUT = Path(__file__).parent / "out"


def use_gpu(prefs):
    """Lets Cycles use the graphics card: OptiX on NVIDIA, Metal on a Mac."""
    for kind in ("OPTIX", "METAL"):
        try:
            prefs.compute_device_type = kind
        except TypeError:  # this build of Blender does not know it
            continue
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == kind
        if any(d.use for d in prefs.devices):
            return kind
    raise SystemExit("Cycles found neither an OptiX nor a Metal card; check the driver, a CPU would take days")


# ---------------------------------------------------------------- time
def smooth(t, a, b):
    """0 before a, 1 after b, smootherstep between: no jump in speed or acceleration."""
    x = min(1.0, max(0.0, (t - a) / (b - a)))
    return x * x * x * (x * (6 * x - 15) + 10)


def path(keys, start=None, end=None):
    """A smooth way through (time, value) keys, value a number or a point: speed and acceleration never jump. It leaves the first key
    and reaches the last at rest unless `start` or `end` gives the speed there (units a second)."""
    t, y = np.array([k[0] for k in keys], float), np.array([np.atleast_1d(k[1]) for k in keys], float)
    n, h = len(t), np.diff(t)
    a, r = np.zeros((n, n)), np.zeros_like(y)
    a[0, 0] = a[-1, -1] = 1
    r[0], r[-1] = 0 if start is None else start, 0 if end is None else end
    for i in range(1, n - 1):
        a[i, i - 1], a[i, i], a[i, i + 1] = 1 / h[i - 1], 2 / h[i - 1] + 2 / h[i], 1 / h[i]
        r[i] = 3 * ((y[i] - y[i - 1]) / h[i - 1] ** 2 + (y[i + 1] - y[i]) / h[i] ** 2)
    m = np.linalg.solve(a, r)

    def at(s):
        s = min(max(s, t[0]), t[-1])
        i = min(n - 2, int(np.searchsorted(t, s, side="right")) - 1)
        u = (s - t[i]) / h[i]
        v = (1 + 2 * u) * (1 - u) ** 2 * y[i] + u * (1 - u) ** 2 * h[i] * m[i] + u * u * (3 - 2 * u) * y[i + 1] + u * u * (u - 1) * h[i] * m[i + 1]
        return float(v[0]) if len(v) == 1 else tuple(map(float, v))
    return at


def mix(a, b, u):
    return tuple(np.asarray(a, float) * (1 - u) + np.asarray(b, float) * u) if np.ndim(a) else a * (1 - u) + b * u


class Film:
    """The scene being built, with its cut (wide or tall), length and per-frame baking."""

    def __init__(self, name, seconds, cut, width=None, samples=SAMPLES):
        self.name, self.seconds, self.cut, self.guides = name, seconds, cut, 0
        self.frames = round(seconds * FPS)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        s = self.scene = bpy.context.scene
        s.render.engine = "CYCLES"
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.kernel_optimization_level = "OFF"  # Metal: no per-scene shader compile, it costs two minutes a process
        use_gpu(prefs)
        s.cycles.device = "GPU"
        # Measured in 4K: 512 samples and a threshold of 0.02 take two to three times as long, and the pictures differ by less (48 dB) than the compression takes away (45 dB)
        s.cycles.samples, s.cycles.use_adaptive_sampling, s.cycles.adaptive_threshold, s.cycles.adaptive_min_samples = samples, True, 0.05, 16
        s.cycles.use_denoising, s.cycles.denoiser, s.cycles.denoising_use_gpu = True, "OPENIMAGEDENOISE", True
        s.cycles.denoising_input_passes, s.cycles.denoising_prefilter = "RGB_ALBEDO_NORMAL", "ACCURATE"  # keeps edges and grain
        s.cycles.max_bounces, s.cycles.sample_clamp_indirect = 8, 6
        s.render.use_persistent_data = True
        w, h = CUTS[cut]
        s.render.resolution_x, s.render.resolution_y = w, h
        s.render.resolution_percentage = 100 if width is None else round(100 * width / w)
        s.render.fps, s.frame_start, s.frame_end = FPS, 0, self.frames - 1
        s.render.use_motion_blur, s.render.motion_blur_shutter = True, 0.5
        s.view_settings.view_transform, s.view_settings.look = "AgX", "AgX - Medium High Contrast"
        s.render.image_settings.file_format = "PNG"
        world = s.world = bpy.data.worlds.new("black")
        world.color = (0, 0, 0)
        for node in world.node_tree.nodes:  # a new world comes with a 5 % grey background node
            if node.type == "BACKGROUND":
                node.inputs["Strength"].default_value = 0

    # ------------------------------------------------------------ materials
    def metal(self, name, color, rough=0.25, film_nm=0, film_ior=1.6, aniso=0.0, grain=0.0, grain_scale=40.0):
        """Conductor. film_nm > 0 adds thin-film colour that shifts with angle (oxide or passivation).
        grain > 0 varies roughness and height a little, so large faces do not look computer-flat."""
        m, b = self._principled(name)
        b.inputs["Base Color"].default_value = (*color, 1)
        b.inputs["Metallic"].default_value, b.inputs["Roughness"].default_value = 1, rough
        b.inputs["Anisotropic"].default_value = aniso
        if film_nm:
            b.inputs["Thin Film Thickness"].default_value, b.inputs["Thin Film IOR"].default_value = film_nm, film_ior
        if grain:
            nt = m.node_tree
            noise, ramp, bump = nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeMapRange"), nt.nodes.new("ShaderNodeBump")
            coord = nt.nodes.new("ShaderNodeTexCoord")
            noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = grain_scale, 6
            ramp.inputs["To Min"].default_value, ramp.inputs["To Max"].default_value = rough * (1 - grain), rough * (1 + grain)
            bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.15 * grain, 0.02
            nt.links.new(coord.outputs["Object"], noise.inputs["Vector"])
            nt.links.new(noise.outputs[0], ramp.inputs["Value"])
            nt.links.new(ramp.outputs[0], b.inputs["Roughness"])
            nt.links.new(noise.outputs[0], bump.inputs["Height"])
            nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
        return m

    def plastic(self, name, color, rough=0.5, coat=0.0, ior=1.5):
        m, b = self._principled(name)
        b.inputs["Base Color"].default_value = (*color, 1)
        b.inputs["Roughness"].default_value, b.inputs["IOR"].default_value = rough, ior
        b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = coat, 0.05
        return m

    def glass(self, name, color=(1, 1, 1), rough=0.0, ior=1.45):
        m, b = self._principled(name)
        b.inputs["Base Color"].default_value = (*color, 1)
        b.inputs["Transmission Weight"].default_value, b.inputs["Roughness"].default_value, b.inputs["IOR"].default_value = 1, rough, ior
        return m

    def glow(self, name, color, strength=1.0, alpha=1.0):
        """Light source material; alpha < 1 lets the scene show through (waves, beams, field lines)."""
        m, b = self._principled(name)
        b.inputs["Base Color"].default_value = (0, 0, 0, 1)
        b.inputs["Specular IOR Level"].default_value = 0
        b.inputs["Emission Color"].default_value = (*color, 1)
        b.inputs["Emission Strength"].default_value, b.inputs["Alpha"].default_value = strength, alpha
        return m

    @staticmethod
    def _principled(name):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        return m, next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")

    # ------------------------------------------------------------ geometry (units: whatever the film chooses, keep the scene 10-100 units wide)
    def mesh(self, name, verts, faces, material, bevel=0.0, smooth_angle=None):
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(map(int, f)) for f in faces])
        me.validate()
        ob = bpy.data.objects.new(name, me)
        self.scene.collection.objects.link(ob)
        me.materials.append(material)
        if smooth_angle is not None:
            me.shade_smooth()
        if bevel:
            mod = ob.modifiers.new("bevel", "BEVEL")
            mod.width, mod.segments, mod.limit_method = bevel, 3, "ANGLE"
            mod.harden_normals = True
            me.shade_smooth()
        return ob

    def slab(self, name, center, size, material, bevel=0.02):
        """Box with rounded edges; `center` is the middle of its underside."""
        (x, y, z), (w, d, h) = center, size
        v = [(x + sx * w / 2, y + sy * d / 2, z + sz * h) for sz in (0, 1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        return self.mesh(name, v, f, material, bevel)

    def prism(self, name, outline, z, height, material, bevel=0.0):
        """Any flat polygon (counter-clockwise xy points) raised to a height."""
        n = len(outline)
        v = [(x, y, z) for x, y in outline] + [(x, y, z + height) for x, y in outline]
        f = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        return self.mesh(name, v, f, material, bevel)

    def trace(self, name, path, width, z, height, material, bevel=0.01, closed=False):
        """Metal line of rectangular section along a polyline with mitred corners, as routed on a chip."""
        p = np.asarray(path, float)
        n = len(p)
        left, right = [], []
        for i in range(n):
            a = p[i] - p[i - 1] if (i > 0 or closed) else p[1] - p[0]
            b = p[(i + 1) % n] - p[i] if (i < n - 1 or closed) else p[-1] - p[-2]
            a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
            na, nb = np.array([-a[1], a[0]]), np.array([-b[1], b[0]])
            m = na + nb
            m /= np.linalg.norm(m)
            m *= (width / 2) / max(0.35, float(m @ na))
            left.append(p[i] + m)
            right.append(p[i] - m)
        ring = left + right
        v = [(x, y, z) for x, y in ring] + [(x, y, z + height) for x, y in ring]
        k, f = 2 * n, []
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            f += [(i, j, n + j, n + i), (k + i, k + n + i, k + n + j, k + j), (i, k + i, k + j, j), (n + i, n + j, k + n + j, k + n + i)]
        if not closed:
            f += [(0, n, k + n, k), (n - 1, k + n - 1, k + 2 * n - 1, 2 * n - 1)]
        return self.mesh(name, v, f, material, bevel)

    def wire(self, name, points, radius, material, resolution=8):
        """Round wire or tube through 3D points (smooth)."""
        c = bpy.data.curves.new(name, "CURVE")
        c.dimensions, c.bevel_depth, c.bevel_resolution, c.resolution_u, c.use_fill_caps = "3D", radius, resolution, 12, True
        sp = c.splines.new("NURBS")
        sp.points.add(len(points) - 1)
        for q, pt in zip(sp.points, points):
            q.co = (*map(float, pt), 1)
        sp.use_endpoint_u, sp.order_u = True, min(4, len(points))
        ob = bpy.data.objects.new(name, c)
        self.scene.collection.objects.link(ob)
        c.materials.append(material)
        return ob

    def lathe(self, name, profile, material, turns=48):
        """Round body about the z axis from its profile of (radius, height) points, listed from the bottom up."""
        n = len(profile)
        v = [(r * math.cos(a), r * math.sin(a), z) for a in np.arange(turns) * 2 * math.pi / turns for r, z in profile]
        f = [(a * n + i, (a + 1) % turns * n + i, (a + 1) % turns * n + i + 1, a * n + i + 1) for a in range(turns) for i in range(n - 1)]
        return self.mesh(name, v, f, material, smooth_angle=30)

    def copies(self, source, places):
        """The same object at many (x, y, z) or (x, y, z, rotation about z) places, sharing one mesh."""
        obs = []
        for i, pl in enumerate(places):
            ob = source if i == 0 else source.copy()
            if i:
                self.scene.collection.objects.link(ob)
            ob.location = pl[:3]
            ob.rotation_euler = (0, 0, pl[3] if len(pl) > 3 else 0)
            obs.append(ob)
        return obs

    # ------------------------------------------------------------ light and camera
    def card(self, position, target, size, watts, color=(1, 1, 1), visible=False):
        """Rectangular softbox. Long and thin = the strip whose reflection runs along edges. Light falls with area and distance squared."""
        data = bpy.data.lights.new("card", "AREA")
        data.shape, (data.size, data.size_y) = "RECTANGLE", size
        data.energy, data.color = watts, color
        ob = bpy.data.objects.new("card", data)
        self.scene.collection.objects.link(ob)
        self.aim(ob, position, target)
        ob.visible_camera = visible
        return ob

    @staticmethod
    def aim(ob, position, target, up=(0, 0, 1)):
        """Point ob's -Z at target, `up` upright in its picture (seen straight along +Z: +Y is up). Built from the
        axes: Vector.to_track_quat is off by up to 3 px near vertical, which shows as a jerk in a crane shot."""
        back = np.subtract(position, target).astype(float)
        back /= np.linalg.norm(back)
        right = np.cross(up, back)
        level = np.linalg.norm(right)
        right = right / level if level > 1e-9 else np.array([1.0, 0.0, 0.0])
        ob.location = position
        ob.rotation_mode = "QUATERNION"
        ob.rotation_quaternion = Matrix(np.column_stack([right, np.cross(back, right), back]).tolist()).to_quaternion()

    def bake(self, ob, path, fn, index=-1):
        """Key ob.path = fn(t) on every frame, one frame past each end, with linear steps between."""
        for f in range(-1, self.frames + 2):
            value = fn(max(0.0, f / FPS))
            if index < 0 and np.ndim(value) == 0 or np.ndim(value) > 0:
                setattr(ob, path, value)
            else:
                getattr(ob, path)[index] = value
            ob.keyframe_insert(path, index=index, frame=f)

    def bake_input(self, material, socket, fn, node_type="BSDF_PRINCIPLED"):
        """Key a material input (Emission Strength, Alpha ...) over time."""
        node = next(n for n in material.node_tree.nodes if n.type == node_type)
        self.bake(node.inputs[socket], "default_value", fn)

    def bake_aim(self, ob, position, target, up=lambda t: (0, 0, 1)):
        last = None
        for f in range(-1, self.frames + 2):
            t = max(0.0, f / FPS)
            self.aim(ob, position(t), target(t), up(t))
            if last is not None and last.dot(ob.rotation_quaternion) < 0:
                ob.rotation_quaternion.negate()
            last = ob.rotation_quaternion.copy()
            ob.keyframe_insert("location", frame=f)
            ob.keyframe_insert("rotation_quaternion", frame=f)

    def camera(self, eye, target, lens, focus, blur, up=lambda t: (0, 0, 1)):
        """All are functions of t. lens in mm on a 36 mm wide sensor; focus is the 3D point held sharp;
        blur is the diameter of the lens opening in scene units (0 = everything sharp)."""
        data = bpy.data.cameras.new("camera")
        data.sensor_fit, data.sensor_width = ("HORIZONTAL" if self.cut == "wide" else "VERTICAL"), 36
        data.sensor_height = 36
        data.clip_start, data.clip_end = 0.01, 20000
        ob = self.cam = bpy.data.objects.new("camera", data)
        self.scene.collection.objects.link(ob)
        self.scene.camera = ob
        self.bake_aim(ob, eye, target, up)
        self.bake(data, "lens", lens)
        data.dof.use_dof = True

        def distance(t):  # along the view axis, which is what the lens focuses on
            view = (Vector(target(t)) - Vector(eye(t))).normalized()
            return max(0.01, (Vector(focus(t)) - Vector(eye(t))).dot(view))

        self.bake(data.dof, "focus_distance", distance)
        # f-number N = focal length / opening; Blender's scene unit is a metre, the lens is in mm.
        self.bake(data.dof, "aperture_fstop", lambda t: lens(t) / 1000 / max(1e-6, blur(t)))
        return ob

    def where(self, point, t):
        """Where a 3D point lies in the picture at time t: percent from the left and from the top."""
        self.scene.frame_set(int(t * FPS), subframe=t * FPS % 1)
        c = world_to_camera_view(self.scene, self.cam, Vector(point))
        return [round(100 * c.x, 2), round(100 * (1 - c.y), 2)]


# ---------------------------------------------------------------- flat metal with openings, large meshes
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


def grains(material, size, tilt=.03, streaks=.0, name="close"):
    """Metal as it looks from very near: crystal grains about `size` units across, each leaning a little its own way (`tilt`), so each
    catches the light at another moment; `streaks` adds the upright marks that etching leaves on side walls. Both are finer than a
    pixel from afar: the returned value fades them, 1 = near, 0 = far."""
    g = Graph(material)
    bsdf = next(n for n in g.tree.nodes if n.type == "BSDF_PRINCIPLED")
    near = g.node("ShaderNodeValue", name=name)
    near.outputs[0].default_value = 1
    at, shape = g.node("ShaderNodeTexCoord").outputs["Object"], g.node("ShaderNodeNewGeometry")
    cells = g.node("ShaderNodeTexVoronoi")
    cells.inputs["Scale"].default_value = 1 / size
    wobble = g.node("ShaderNodeTexNoise")
    wobble.inputs["Scale"].default_value, wobble.inputs["Detail"].default_value = 2.2 / size, 2
    g.link(at, wobble.inputs["Vector"])
    bent = g.node("ShaderNodeVectorMath", operation="MULTIPLY_ADD")          # grain boundaries are not straight
    g.link(wobble.outputs["Color"], bent.inputs[0])
    bent.inputs[1].default_value = (size * .8,) * 3
    g.link(at, bent.inputs[2])
    g.link(bent.outputs[0], cells.inputs["Vector"])
    lean = g.node("ShaderNodeVectorMath", operation="SUBTRACT")
    g.link(cells.outputs["Color"], lean.inputs[0])
    lean.inputs[1].default_value = (.5, .5, .5)
    if streaks:
        thin = g.node("ShaderNodeMapping")
        thin.inputs["Scale"].default_value = (5 / size, 5 / size, .35 / size)
        g.link(at, thin.inputs["Vector"])
        marks = g.node("ShaderNodeTexNoise")
        marks.inputs["Scale"].default_value, marks.inputs["Detail"].default_value = 1, 3
        g.link(thin.outputs[0], marks.inputs["Vector"])
        side = g.node("ShaderNodeSeparateXYZ")
        g.link(shape.outputs["Normal"], side.inputs[0])
        wall = g.ramp(g.math("ABSOLUTE", side.outputs["Z"]), .75, .35)
        push = g.node("ShaderNodeVectorMath", operation="SUBTRACT")
        g.link(marks.outputs["Color"], push.inputs[0])
        push.inputs[1].default_value = (.5, .5, .5)
        scaled = g.node("ShaderNodeVectorMath", operation="SCALE")
        g.link(push.outputs[0], scaled.inputs[0])
        g.link(g.math("MULTIPLY", wall, streaks / tilt), scaled.inputs["Scale"])
        both = g.node("ShaderNodeVectorMath", operation="ADD")
        g.link(lean.outputs[0], both.inputs[0])
        g.link(scaled.outputs[0], both.inputs[1])
        lean = both
    amount = g.node("ShaderNodeVectorMath", operation="SCALE")
    g.link(lean.outputs[0], amount.inputs[0])
    g.link(g.math("MULTIPLY", near.outputs[0], tilt), amount.inputs["Scale"])
    turned = g.node("ShaderNodeVectorMath", operation="ADD")
    g.link(shape.outputs["Normal"], turned.inputs[0])
    g.link(amount.outputs[0], turned.inputs[1])
    unit = g.node("ShaderNodeVectorMath", operation="NORMALIZE")
    g.link(turned.outputs[0], unit.inputs[0])
    g.link(unit.outputs[0], bsdf.inputs["Normal"])
    return near.outputs[0]


def fade_card(light, across, along, power=1.0, bands=0, low=.06, stripes=0, colours=None):
    """Turn a card into a graded one: `across` and `along` are (dark until, full from) in 0..1 of its two sides, so its
    reflection has one sharp border and one that melts away (faster with a higher `power`); `along` tapers both ends.
    `bands` soft stripes, down to `low` between them, wander over the metal as the camera moves; `stripes` are the same across the other
    side: they run along a wire that leads away from the lens. `colours`, a list of (place 0..1, colour), tints the card from end to end."""
    data = light.data
    data.use_nodes = True
    g = Graph(data)
    emit = next(n for n in data.node_tree.nodes if n.type == "EMISSION")
    split = g.node("ShaderNodeSeparateXYZ")
    g.link(g.node("ShaderNodeNewGeometry").outputs["Parametric"], split.inputs[0])
    level = g.math("POWER", g.ramp(split.outputs[0], *across), power)
    for lo, hi in (along, (1 - along[0], 1 - along[1])):
        level = g.math("MULTIPLY", level, g.ramp(split.outputs[1], lo, hi))
    for count, slant in ((bands, g.math("ADD", split.outputs[1], g.math("MULTIPLY", split.outputs[0], .35))), (stripes, split.outputs[0])):
        if count:
            wave = g.math("ADD", .5, g.math("MULTIPLY", g.math("COSINE", g.math("MULTIPLY", slant, 2 * math.pi * count)), .5))
            level = g.math("MULTIPLY", level, g.math("ADD", low, g.math("MULTIPLY", wave, 1 - low)))
    g.link(level, emit.inputs["Strength"])
    if colours:
        ramp = g.node("ShaderNodeValToRGB")
        ramp.color_ramp.interpolation = "EASE"
        while len(ramp.color_ramp.elements) < len(colours):
            ramp.color_ramp.elements.new(.5)
        for stop, (place, colour) in zip(ramp.color_ramp.elements, colours):
            stop.position, stop.color = place, (*colour, 1)
        g.link(split.outputs[1], ramp.inputs[0])
        g.link(ramp.outputs[0], emit.inputs["Color"])


def mirrored(eye, target, reach, wall=False):
    """Place, as a function of t, of a card that level metal in the middle of the picture mirrors into the lens: straight ahead, as high
    as the camera looks down. With `wall` the place that an upright wall facing the lens mirrors: behind the camera, as deep as it looks down."""
    turned = (-1, -1, 1) if wall else (1, 1, -1)

    def at(t):
        e, to = np.array(eye(t), float), np.array(target(t), float)
        return tuple(to + reach * (to - e) / np.linalg.norm(to - e) * turned)
    return at


# Blue to violet: what the tops of the dies mirror, against the gold and the copper. Goes into `guide` as `sky`.
SKY = [(0.0, (0.05, 0.10, 0.55)), (0.3, (0.16, 0.34, 1.0)), (0.55, (0.72, 0.86, 1.0)), (0.8, (0.30, 0.30, 1.0)), (1.0, (0.16, 0.08, 0.5))]


def guide(film, eye, target, names, light, size, reach, colour=(1, 1, 1), bands=2.0, low=.2, sky=None):
    """A graded card that goes with the camera, `reach` away, where the level faces of the objects `names` mirror it: so they never go
    out on the way. `light(t)` is its brightness, whatever its size."""
    film.guides += 1
    place = mirrored(eye, target, reach * (1 + film.guides / 100))  # no two at one distance: of two lights in one place Cycles shows only the first
    card = film.card(place(0), target(0), size, 1, colour)
    fade_card(card, (-0.8, 0.6), (-0.1, 0.35), 1.0, bands=bands, low=low, colours=sky)
    only(film, card, names)
    film.bake_aim(card, place, target)
    film.bake(card.data, "energy", lambda t: size[0] * size[1] * light(t))
    return card


def only(film, light, names):
    """This light falls on the objects whose names begin like this, and on nothing else (light linking)."""
    chosen = bpy.data.collections.new("lit")
    film.scene.collection.children.link(chosen)
    for ob in film.scene.collection.objects:
        if ob.name.startswith(names):
            chosen.objects.link(ob)
    light.light_linking.receiver_collection = chosen


def picture_of(name, red, green, blue):
    """Float image from three maps (rows from the bottom up)."""
    h, w = red.shape
    image = bpy.data.images.new(name, w, h, float_buffer=True, is_data=True)
    image.pixels.foreach_set(np.stack([red, green, blue, np.ones_like(red)], -1).astype("f").ravel())
    image.pack()
    return image


# ---------------------------------------------------------------- command line
def _render(film, frame, path):
    film.scene.frame_set(frame)
    film.scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def _ffmpeg():
    """The system's ffmpeg, or the one that comes with the Python package imageio-ffmpeg."""
    found = shutil.which("ffmpeg")
    if found:
        return found
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def _sheet(film, here, cut, n):
    """`n` pictures spread over the film, side by side."""
    from PIL import Image, ImageDraw
    pics = []
    for i in range(n):
        f = round(i * (film.frames - 1) / (n - 1))
        _render(film, f, here / f"_sheet-{cut}-{i}.png")
        pics.append(Image.open(here / f"_sheet-{cut}-{i}.png").convert("RGB"))
        ImageDraw.Draw(pics[-1]).text((6, 4), f"{f / FPS:.1f} s", fill="#fff")
        (here / f"_sheet-{cut}-{i}.png").unlink()
    w, h = pics[0].size
    cols = 3 if cut == "wide" else 6
    sheet = Image.new("RGB", (cols * (w + 6), -(-n // cols) * (h + 6)), "#444")
    for i, p in enumerate(pics):
        sheet.paste(p, (i % cols * (w + 6), i // cols * (h + 6)))
    sheet.save(here / f"sheet-{cut}.jpg", quality=88)


def _preview(film, here, cut, part, parts, every=3):
    """Small rough film with every third picture. `parts` processes can share it; the last one to finish joins the pictures."""
    folder = here / f"preview-{cut}"
    folder.mkdir(exist_ok=True)
    wanted = range(0, film.frames, every)
    for i, f in enumerate(wanted):
        if i % parts == part:
            _render(film, f, folder / f"{i:04d}.png")
    if len(list(folder.glob("*.png"))) >= len(wanted):
        subprocess.run([_ffmpeg(), "-v", "error", "-y", "-framerate", str(FPS // every), "-i", str(folder / "%04d.png"), "-vf", "crop=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p",
                        "-movflags", "+faststart", str(here / f"preview-{cut}.mp4")], check=True)


def _final(film, folder, only):
    """Every frame as scene light in half floats. Each sixteenth frame comes first, then those between, so a fault shows early. A file
    named STOP in films/out ends the work after the frame in hand; the same command goes on from there."""
    folder.mkdir(exist_ok=True)
    kind = film.scene.render.image_settings
    kind.file_format, kind.color_mode, kind.color_depth, kind.exr_codec, kind.quality = "OPEN_EXR", "RGB", "16", "DWAA", 97
    order = sorted(range(film.frames), key=lambda f: (next(k for k, step in enumerate((16, 8, 4, 2, 1)) if f % step == 0), f))
    with open(OUT / "gpu.lock", "w") as lock:
        if fcntl:
            fcntl.flock(lock, fcntl.LOCK_EX)  # one final render at a time; the others wait here
        for f in only or order:
            if (OUT / "STOP").exists():
                raise SystemExit("stopped: films/out/STOP is there; delete it and run the same command to go on")
            if not (folder / f"{f:04d}.exr").exists():
                started = time.time()
                _render(film, f, folder / f"{f:04d}.part.exr")
                (folder / f"{f:04d}.part.exr").rename(folder / f"{f:04d}.exr")
                print(f"{film.name} {film.cut} {f:04d} {time.time() - started:.1f} s, {len(list(folder.glob('????.exr')))} of {film.frames}", flush=True)


DRAFT = {"still": (48, 960, 540), "sheet": (32, 480, 270), "preview": (24, 960, 540)}  # samples, width of the wide and of the tall picture


def main(run_as, film_module):
    if run_as != "__main__":
        return
    ap = argparse.ArgumentParser()
    ap.add_argument("what", choices=["still", "sheet", "preview", "final", "anchors"])
    ap.add_argument("--cut", choices=list(CUTS), default="wide")
    ap.add_argument("--t", type=float, nargs="+", default=[0.0])
    ap.add_argument("--width", type=int, default=None)
    ap.add_argument("--samples", type=int, default=None)
    ap.add_argument("--crop", type=float, nargs=4, metavar=("LEFT", "TOP", "RIGHT", "BOTTOM"), help="still: only this part of the picture, in shares of it, to look at fine detail quickly")
    ap.add_argument("--n", type=int, default=12, help="pictures on the sheet")
    ap.add_argument("--part", type=int, nargs=2, default=[0, 1], help="preview: this process, of how many")
    ap.add_argument("--frames", type=int, nargs="+", help="final: only these")
    a = ap.parse_args()
    name, seconds = film_module["NAME"], film_module["SECONDS"]
    samples, *widths = DRAFT.get(a.what, (SAMPLES, None, None))
    film = Film(name, seconds, a.cut, a.width or widths[a.cut == "tall"], a.samples or samples)
    film_module["build"](film)
    here = OUT / name
    here.mkdir(parents=True, exist_ok=True)
    started = time.time()
    if a.what == "still":
        if a.crop:
            r = film.scene.render
            r.use_border = r.use_crop_to_border = True
            r.border_min_x, r.border_max_y, r.border_max_x, r.border_min_y = a.crop[0], 1 - a.crop[1], a.crop[2], 1 - a.crop[3]
        for t in a.t:
            _render(film, min(film.frames - 1, round(t * FPS)), here / f"still-{a.cut}-{t:05.2f}{'-crop' if a.crop else ''}.png")
    elif a.what == "sheet":
        _sheet(film, here, a.cut, a.n)
    elif a.what == "preview":
        _preview(film, here, a.cut, *a.part)
    if a.what in ("anchors", "final") and "anchors" in film_module:
        points = {k: film.where(p, seconds - 1 / FPS) for k, p in film_module["anchors"](film).items()}
        (here / f"anchors-{a.cut}.json").write_text(json.dumps(points, indent=1))
        print(points)
    if a.what == "final":
        _final(film, here / f"frames-{a.cut}", a.frames)
    print(f"done in {time.time() - started:.0f} s")
