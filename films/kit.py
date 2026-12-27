"""Shared studio for the website's films: Blender's Cycles path tracer driven from Python (the bpy wheel).

A film is a module with NAME, SECONDS, build(film) and, if it needs labels, anchors(film). It ends with
`kit.main(__name__, globals())`. Everything that moves is a function of time t in seconds, baked to one key
per frame, so motion blur is right and any frame can be rendered on its own.

    python pmcw.py still --t 3.2            one look-dev frame   (out/<name>/still-<cut>-<t>.png)
    python pmcw.py sheet                    contact sheet of the whole film
    python pmcw.py final --cut wide         every frame, then the MP4 and posters (resumes; queues for the GPU)
"""
import argparse, fcntl, json, math, subprocess, sys, time
from pathlib import Path

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

FPS = 24
CUTS = {"wide": (1920, 816), "tall": (1080, 1350)}  # desktop band and phone
OUT = Path(__file__).parent / "out"


# ---------------------------------------------------------------- time
def smooth(t, a, b):
    """0 before a, 1 after b, smootherstep between: no jump in speed or acceleration."""
    x = min(1.0, max(0.0, (t - a) / (b - a)))
    return x * x * x * (x * (6 * x - 15) + 10)


def mix(a, b, u):
    return tuple(np.asarray(a, float) * (1 - u) + np.asarray(b, float) * u) if np.ndim(a) else a * (1 - u) + b * u


class Film:
    """The scene being built, with its cut (wide or tall), length and per-frame baking."""

    def __init__(self, name, seconds, cut, width=None, samples=128):
        self.name, self.seconds, self.cut = name, seconds, cut
        self.frames = round(seconds * FPS)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        s = self.scene = bpy.context.scene
        s.render.engine = "CYCLES"
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "METAL"
        prefs.kernel_optimization_level = "OFF"  # no per-scene shader compile: it costs two minutes a process
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == "METAL"
        s.cycles.device = "GPU"
        s.cycles.samples, s.cycles.use_adaptive_sampling, s.cycles.adaptive_threshold = samples, True, 0.015
        s.cycles.use_denoising, s.cycles.denoiser, s.cycles.denoising_use_gpu = True, "OPENIMAGEDENOISE", True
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
    def aim(ob, position, target):
        """Point ob's -Z at target, its picture upright (straight down: +Y is up in the picture). Built from the
        axes: Vector.to_track_quat is off by up to 3 px near vertical, which shows as a jerk in a crane shot."""
        back = np.subtract(position, target).astype(float)
        back /= np.linalg.norm(back)
        right = np.array([-back[1], back[0], 0.0])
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

    def bake_aim(self, ob, position, target):
        last = None
        for f in range(-1, self.frames + 2):
            t = max(0.0, f / FPS)
            self.aim(ob, position(t), target(t))
            if last is not None and last.dot(ob.rotation_quaternion) < 0:
                ob.rotation_quaternion.negate()
            last = ob.rotation_quaternion.copy()
            ob.keyframe_insert("location", frame=f)
            ob.keyframe_insert("rotation_quaternion", frame=f)

    def camera(self, eye, target, lens, focus, blur):
        """All five are functions of t. lens in mm on a 36 mm wide sensor; focus is the 3D point held sharp;
        blur is the diameter of the lens opening in scene units (0 = everything sharp)."""
        data = bpy.data.cameras.new("camera")
        data.sensor_fit, data.sensor_width = ("HORIZONTAL" if self.cut == "wide" else "VERTICAL"), 36
        data.sensor_height = 36
        data.clip_start, data.clip_end = 0.01, 5000
        ob = self.cam = bpy.data.objects.new("camera", data)
        self.scene.collection.objects.link(ob)
        self.scene.camera = ob
        self.bake_aim(ob, eye, target)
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


# ---------------------------------------------------------------- command line
def _render(film, frame, path):
    film.scene.frame_set(frame)
    film.scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def _encode(folder, target, cut, crf):
    size = CUTS[cut]
    background = ["/usr/sbin/taskpolicy", "-b"] if sys.platform == "darwin" else ["nice", "-n", "19"]  # leave the machine usable
    subprocess.run([*background, "ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", str(folder / "%04d.png"), "-vf", f"scale={size[0]}:{size[1]}:flags=lanczos",
                    "-c:v", "libx264", "-threads", "4", "-preset", "veryslow", "-crf", str(crf), "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709",
                    "-color_trc", "bt709", "-movflags", "+faststart", "-an", str(target)], check=True)


def main(run_as, film_module):
    if run_as != "__main__":
        return
    ap = argparse.ArgumentParser()
    ap.add_argument("what", choices=["still", "sheet", "final", "anchors"])
    ap.add_argument("--cut", choices=list(CUTS), default="wide")
    ap.add_argument("--t", type=float, nargs="+", default=[0.0])
    ap.add_argument("--width", type=int, default=None)
    ap.add_argument("--samples", type=int, default=None)
    ap.add_argument("--n", type=int, default=12, help="pictures on the sheet")
    ap.add_argument("--crf", type=int, default=21)
    a = ap.parse_args()
    name, seconds = film_module["NAME"], film_module["SECONDS"]
    draft = a.what in ("still", "sheet")
    samples = a.samples or (32 if a.what == "sheet" else 48 if draft else 128)
    width = a.width or ((480 if a.what == "sheet" else 960) if draft and a.cut == "wide" else (270 if a.what == "sheet" else 540) if draft else None)
    film = Film(name, seconds, a.cut, width, samples)
    film_module["build"](film)
    here = OUT / name
    here.mkdir(parents=True, exist_ok=True)
    started = time.time()

    if a.what == "still":
        for t in a.t:
            _render(film, min(film.frames - 1, round(t * FPS)), here / f"still-{a.cut}-{t:05.2f}.png")
    elif a.what == "sheet":
        from PIL import Image, ImageDraw
        times = [i * (film.frames - 1) / (a.n - 1) for i in range(a.n)]
        pics = []
        for i, f in enumerate(times):
            _render(film, round(f), here / f"_sheet{i}.png")
            pics.append(Image.open(here / f"_sheet{i}.png").convert("RGB"))
        w, h = pics[0].size
        cols = 3 if a.cut == "wide" else 6
        sheet = Image.new("RGB", (cols * (w + 6), -(-a.n // cols) * (h + 6)), "#444")
        for i, (p, f) in enumerate(zip(pics, times)):
            ImageDraw.Draw(p).text((6, 4), f"{f / FPS:.1f} s", fill="#fff")
            sheet.paste(p, (i % cols * (w + 6), i // cols * (h + 6)))
            (here / f"_sheet{i}.png").unlink()
        sheet.save(here / f"sheet-{a.cut}.jpg", quality=88)
    if a.what in ("anchors", "final") and "anchors" in film_module:
        points = {k: film.where(p, seconds - 1 / FPS) for k, p in film_module["anchors"](film).items()}
        (here / f"anchors-{a.cut}.json").write_text(json.dumps(points, indent=1))
        print(points)
    if a.what == "final":
        folder = here / f"frames-{a.cut}"
        folder.mkdir(exist_ok=True)
        with open(OUT / "gpu.lock", "w") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)  # one final render at a time; the others wait here
            for f in range(film.frames):
                if not (folder / f"{f:04d}.png").exists():
                    _render(film, f, folder / f"{f:04d}.part.png")
                    (folder / f"{f:04d}.part.png").rename(folder / f"{f:04d}.png")
            _encode(folder, here / f"{name}-{a.cut}.mp4", a.cut, a.crf)
        from PIL import Image
        Image.open(folder / f"{film.frames - 1:04d}.png").convert("RGB").save(here / f"{name}-{a.cut}.webp", quality=86)
        print("mp4", (here / f"{name}-{a.cut}.mp4").stat().st_size // 1024, "KB")
    print(f"done in {time.time() - started:.0f} s")
