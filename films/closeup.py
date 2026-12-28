"""closeup: the pictures of the chips' tours, path-traced with Blender's Cycles (the bpy wheel, see README.md).

Every stop of a tour is one picture in two shapes, `wide` for desktops and `tall` for phones: the whole chip, then each part
with the light on it and dusk around. Shapes, cameras and lamps come from the site's own code through closeup_export.ts, so a
picture fits exactly over the live 3D view that flies between them.

    npx tsx films/closeup_export.ts                       what to draw, after any change to a model, a tour or a camera
    venv/bin/python films/closeup.py stills [slug ...]    public/chips3d/stills/<slug>/<shape>-<stop>.webp, about 3 min a chip
    venv/bin/python films/closeup.py shade  [slug ...]    public/chips3d/shade/<slug>.webp, contact shadows for the live view
    venv/bin/python films/closeup.py look                 public/chips3d/look.bin, the tone curve for the live view

The outlines come from the model (src/lib/chipModel.ts), the two colours of the surface from the photograph. Chosen by eye: all
heights, the lattice of filling metal, the metals' colours, the light. Nothing here says anything about the process.
"""
import argparse
import json
import math
import time
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image

ROOT = Path(__file__).parent.parent
SCENES = ROOT / "films/out/closeup/scene"
PUBLIC = ROOT / "public/chips3d"
SIZE = {"wide": (3840, 2134), "tall": (1080, 1350)}
WIDTHS = {"-l": 3840, "": 2400, "-s": 1200}  # the wide pictures: for 4K screens, for most, for small ones
SLAB = 0.72  # thickness of the die, as in src/lib/chipModel.ts
WINDOW = 0.3  # light given back where no metal lies, as in chipScene.ts
DUSK, LIT, WHOLE = 0.075, 1.45, 1.08  # light beside a chosen part, on it, and on a chip shown whole


# ---------------------------------------------------------------- scene
def new_scene(size, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.kernel_optimization_level = "OFF"  # no per-scene shader compile
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "METAL"
    c = s.cycles
    c.device, c.samples, c.use_adaptive_sampling, c.adaptive_threshold = "GPU", samples, True, 0.012
    c.use_denoising, c.denoiser, c.denoising_use_gpu, c.denoising_input_passes = True, "OPENIMAGEDENOISE", True, "RGB"
    c.max_bounces, c.sample_clamp_indirect = 7, 8
    s.render.resolution_x, s.render.resolution_y = size
    s.render.use_persistent_data = True
    s.render.image_settings.file_format = "PNG"
    s.view_settings.view_transform, s.view_settings.look = "AgX", "AgX - Medium High Contrast"
    return s


def material(name, **values):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    for key, value in values.items():
        b.inputs[key].default_value = value
    return m, b


def metal(name, color, rough, grain=0.28, scale=60, speck=None):
    """Conductor whose shine and height vary a little, with dark specks if asked: (scale, from, to, darkness)."""
    m, b = material(name, **{"Base Color": (*color, 1), "Metallic": 1, "Roughness": rough})
    nt = m.node_tree
    coord, noise, shine, bump = (nt.nodes.new(n) for n in ("ShaderNodeTexCoord", "ShaderNodeTexNoise", "ShaderNodeMapRange", "ShaderNodeBump"))
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = scale, 5
    shine.inputs["To Min"].default_value, shine.inputs["To Max"].default_value = rough * (1 - grain), rough * (1 + grain)
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.12 * grain, 0.01
    nt.links.new(coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs[0], shine.inputs["Value"])
    nt.links.new(shine.outputs[0], b.inputs["Roughness"])
    nt.links.new(noise.outputs[0], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    if speck:
        spots, edge, tone = (nt.nodes.new(n) for n in ("ShaderNodeTexNoise", "ShaderNodeMapRange", "ShaderNodeMix"))
        spots.inputs["Scale"].default_value, spots.inputs["Detail"].default_value = speck[0], 3
        edge.interpolation_type = "SMOOTHSTEP"
        edge.inputs["From Min"].default_value, edge.inputs["From Max"].default_value = speck[1:3]
        tone.data_type = "RGBA"
        tone.inputs[6].default_value, tone.inputs[7].default_value = (*(speck[3] * np.array(color)), 1), (*color, 1)
        nt.links.new(coord.outputs["Object"], spots.inputs["Vector"])
        nt.links.new(spots.outputs[0], edge.inputs["Value"])
        nt.links.new(edge.outputs[0], tone.inputs[0])
        nt.links.new(tone.outputs[2], b.inputs["Base Color"])
    return m


def polished(name, colour, level, tiles=True, rough=0.085):
    """The die's top: a dark body under clear oxide in the photograph's colour, cooler at a low angle, with a fine lattice of filling metal."""
    c = np.array([int(colour[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    deep = (c / max(c.max(), 1e-3)) ** 1.25 * level + 0.003
    m, b = material(name, **{"Metallic": 1, "Roughness": rough, "Coat Weight": 0.5, "Coat Roughness": 0.025, "Coat IOR": 1.46})
    nt = m.node_tree
    coord, tiles, shine, angle, tone = (nt.nodes.new(n) for n in ("ShaderNodeTexCoord", "ShaderNodeTexBrick", "ShaderNodeMapRange", "ShaderNodeLayerWeight", "ShaderNodeMix"))
    tiles.offset = 0.5
    for key, value in {"Scale": 1, "Brick Width": 0.046, "Row Height": 0.036, "Mortar Size": 0.006, "Mortar Smooth": 0.15}.items():
        tiles.inputs[key].default_value = value
    for key, share in ({"Color1": 1, "Color2": 0.88, "Mortar": 0.58} if tiles else {"Color1": 1, "Color2": 1, "Mortar": 1}).items():
        tiles.inputs[key].default_value = (*(deep * share), 1)
    shine.inputs["To Min"].default_value, shine.inputs["To Max"].default_value = rough, 2 * rough
    angle.inputs["Blend"].default_value = 0.5
    tone.data_type = "RGBA"
    tone.inputs[7].default_value = (*(deep * 0.35 + np.array([0.010, 0.026, 0.075])), 1)
    nt.links.new(coord.outputs["Object"], tiles.inputs["Vector"])
    nt.links.new(tiles.outputs["Color"], tone.inputs[6])
    nt.links.new(tiles.outputs["Fac"], shine.inputs["Value"])
    nt.links.new(shine.outputs[0], b.inputs["Roughness"])
    nt.links.new(angle.outputs["Facing"], tone.inputs[0])
    nt.links.new(tone.outputs[2], b.inputs["Base Color"])
    return m


def add(scene, mesh, name, mat):
    mesh.materials.clear()
    mesh.materials.append(mat)
    ob = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(ob)
    return ob


def outline(rings, extrude, bevel=0.0):
    """Flat shape from closed rings (the first is the rim, the others are holes), thickened both ways."""
    cu = bpy.data.curves.new("outline", "CURVE")
    cu.dimensions, cu.fill_mode, cu.extrude = "2D", "BOTH", extrude - bevel
    cu.bevel_depth, cu.bevel_resolution, cu.offset = bevel, 2, -bevel
    for ring in rings:
        sp = cu.splines.new("POLY")
        sp.points.add(len(ring) - 1)
        sp.use_cyclic_u = True
        for q, (x, y) in zip(sp.points, ring):
            q.co = (x, y, 0, 1)
    return cu


def build_metals(scene, chip, mats):
    """One mesh per metal, of all its plates with rounded edges."""
    groups = {}
    for o in chip["solids"]:
        half = o["thickness"] / 2
        ob = bpy.data.objects.new("solid", outline([o["outer"], *o["holes"]], half, o["bevel"]))
        ob.location.z = o["base"] + half
        scene.collection.objects.link(ob)
        groups.setdefault(o["metal"], []).append(ob)
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    for name, obs in groups.items():
        verts, faces, count = [], [], 0
        for ob in obs:
            part = bpy.data.meshes.new_from_object(ob.evaluated_get(graph))
            v = np.empty(3 * len(part.vertices))
            part.vertices.foreach_get("co", v)
            v = v.reshape(-1, 3) + [0, 0, ob.location.z]
            verts.append(v)
            faces += [tuple(i + count for i in p.vertices) for p in part.polygons]
            count += len(v)
            bpy.data.meshes.remove(part)
            bpy.data.objects.remove(ob)
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(np.concatenate(verts).tolist(), [], faces)
        mesh.shade_smooth()
        add(scene, mesh, name, mats[name]).data.set_sharp_from_angle(angle=math.radians(38))


def build(scene, chip):
    w, d = chip["width"], chip["depth"]
    mats = {
        "copper": metal("copper", (0.60, 0.215, 0.10), 0.13, speck=(22, 0.27, 0.36, 0.62)),
        "gold": metal("gold", (0.78, 0.47, 0.13), 0.12),
        "aluminium": metal("aluminium", (0.46, 0.445, 0.42), 0.20, 0.35, 70, (48, 0.33, 0.42, 0.5)),
        "dark": metal("dark", (0.045, 0.055, 0.095), 0.18, 0.3),
    }
    body = bpy.data.meshes.new("body")
    corners = ((-1, -1), (1, -1), (1, 1), (-1, 1))
    body.from_pydata([(x * w / 2, y * d / 2, z) for z in (-SLAB, -0.004) for x, y in corners], [], [(3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
    edge = add(scene, body, "body", metal("silicon", (0.10, 0.11, 0.14), 0.16, 0.5, 1.2)).modifiers.new("edge", "BEVEL")
    edge.width, edge.segments = 0.02, 3
    top = bpy.data.meshes.new("top")
    top.from_pydata([(x * w / 2, y * d / 2, 0) for x, y in corners], [], [(0, 1, 2, 3)])
    add(scene, top, "top", polished("bare", chip["bare"], 0.20))
    field = polished("field", chip["field"], 0.15)
    for rings in chip["plates"]:
        add(scene, outline(rings, 0.006), "plate", field).location.z = 0.006
    if chip.get("windows"):  # no metal here: the photograph is brightest
        clear = polished("window", chip["windows"]["colour"], WINDOW, tiles=False)
        for rings in chip["windows"]["items"]:
            add(scene, outline(rings, 0.003), "window", clear).location.z = 0.003
    table, _ = material("table", **{"Base Color": (0.0015, 0.002, 0.003, 1), "Roughness": 0.26, "Specular IOR Level": 0.10})
    plane = bpy.data.meshes.new("table")
    plane.from_pydata([(60 * x, 60 * y, -SLAB - 0.01) for x, y in corners], [], [(0, 1, 2, 3)])
    add(scene, plane, "table", table)
    build_metals(scene, chip, mats)
    for points in chip["wires"]:
        cu = bpy.data.curves.new("wire", "CURVE")
        cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.resolution_u = "3D", 0.02, 5, 14
        sp = cu.splines.new("BEZIER")
        sp.bezier_points.add(len(points) - 1)
        for q, p in zip(sp.bezier_points, points):
            q.co, q.handle_left_type, q.handle_right_type = p, "AUTO", "AUTO"
        add(scene, cu, "wire", mats["gold"])


# ---------------------------------------------------------------- light and camera
def slope(x, a, b, c, d):
    up, down = np.clip((x - a) / (b - a), 0, 1), np.clip((d - x) / (d - c), 0, 1)
    return up * up * (3 - 2 * up) * down * down * (3 - 2 * down)


def float_image(name, pixels, linear=True):
    h, w = pixels.shape[:2]
    im = bpy.data.images.new(name, w, h, float_buffer=True)
    if not linear:
        im.colorspace_settings.name = "Non-Color"
    rgba = np.ones((h, w, 4), "f")
    rgba[..., :3] = pixels if pixels.ndim == 3 else pixels[..., None]
    im.pixels.foreach_set(rgba.ravel())
    im.update()
    return im


def studio(scene, ahead):
    """The page's lamps (studioLight.ts) as the world's light, turned to face the way the camera looks. The camera itself sees black."""
    lamps = json.loads((SCENES / "studio.json").read_text())
    az, el = np.meshgrid((np.arange(1024) + 0.5) / 1024 * 360 - 180, (np.arange(512) + 0.5) / 512 * 180 - 90)
    light = np.zeros((512, 1024, 3)) + lamps["dusk"]
    for lamp in lamps["lamps"]:
        light += (slope(az, *lamp["azimuth"]) * slope(el, *lamp["elevation"]))[..., None] * np.array(lamp["colour"]) * lamp["power"]
    world = scene.world = bpy.data.worlds.new("studio")
    world.use_nodes = True
    nt = world.node_tree
    seen = next(n for n in nt.nodes if n.type == "BACKGROUND")
    out = next(n for n in nt.nodes if n.type == "OUTPUT_WORLD")
    env, coord, turn, ray, mix, black = (nt.nodes.new(n) for n in ("ShaderNodeTexEnvironment", "ShaderNodeTexCoord", "ShaderNodeMapping", "ShaderNodeLightPath", "ShaderNodeMixShader", "ShaderNodeBackground"))
    env.image = float_image("studio", light)
    turn.inputs["Rotation"].default_value = (0, 0, -ahead)
    black.inputs[0].default_value = (0, 0, 0, 1)
    nt.links.new(coord.outputs["Generated"], turn.inputs["Vector"])
    nt.links.new(turn.outputs[0], env.inputs["Vector"])
    nt.links.new(env.outputs[0], seen.inputs[0])
    nt.links.new(ray.outputs["Is Camera Ray"], mix.inputs[0])
    nt.links.new(seen.outputs[0], mix.inputs[1])
    nt.links.new(black.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])


def light_on(chip, areas):
    """Brightness over the die: full on the areas, dusk elsewhere, a little spilling over. The same formula is in src/lib/focusLight.ts."""
    w, d = chip["width"], chip["depth"]
    if not areas:
        return np.full((8, 8), WHOLE)
    rows = 700
    x, y = np.meshgrid(((np.arange(round(rows * w / d)) + 0.5) / round(rows * w / d) - 0.5) * w, ((np.arange(rows) + 0.5) / rows - 0.5) * d)
    lit = np.zeros_like(x)
    for a in areas:
        off_x = np.maximum(a["x"] - 0.04 - x, x - a["x"] - a["w"] - 0.04)
        off_y = np.maximum(-a["z"] - a["d"] - 0.04 - y, y + a["z"] - 0.04)
        u = np.clip(1 - np.maximum(off_x, off_y) / 0.16, 0, 1)
        far = np.hypot(np.maximum(off_x, 0), np.maximum(off_y, 0)) / 1.1
        lit = np.maximum(lit, np.maximum(u * u * (3 - 2 * u), 0.22 * np.exp(-far * far)))
    return DUSK + (LIT - DUSK) * lit


def make_dimmable(chip):
    """Multiplies the colour of every material on the die by a picture in die coordinates, set per stop by `dim`."""
    for m in bpy.data.materials:
        if m.name in ("table", "silicon"):
            continue
        nt = m.node_tree
        b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        place, over, light = (nt.nodes.new(n) for n in ("ShaderNodeNewGeometry", "ShaderNodeMapping", "ShaderNodeTexImage"))
        over.inputs["Location"].default_value = (0.5, 0.5, 0)
        over.inputs["Scale"].default_value = (1 / chip["width"], 1 / chip["depth"], 0)
        light.name, light.extension = "light", "EXTEND"
        nt.links.new(place.outputs["Position"], over.inputs["Vector"])
        nt.links.new(over.outputs[0], light.inputs[0])
        for key in ("Base Color", "Coat Weight"):
            socket, times = b.inputs[key], nt.nodes.new("ShaderNodeMix")
            times.data_type, times.blend_type = "RGBA", "MULTIPLY"
            times.inputs[0].default_value = 1
            if socket.is_linked:
                nt.links.new(socket.links[0].from_socket, times.inputs[6])
            else:
                v = socket.default_value
                times.inputs[6].default_value = tuple(v) if key == "Base Color" else (v, v, v, 1)
            nt.links.new(light.outputs[0], times.inputs[7])
            nt.links.new(times.outputs[2], socket)


def dim(picture):
    im = float_image("light", picture, linear=False)
    for m in bpy.data.materials:
        if m.use_nodes and "light" in m.node_tree.nodes:
            m.node_tree.nodes["light"].image = im


def aim(scene, chip, stop):
    """The stop's camera, focused on its part: sharp over the part, soft before and behind it."""
    lean, turn, distance = math.radians(stop["lean"]), math.radians(stop["turn"]), stop["distance"]
    target = np.array([stop["x"], -stop["z"], 0.0])
    eye = target + distance * np.array([math.sin(lean) * math.sin(turn), -math.sin(lean) * math.cos(turn), math.cos(lean)])
    tan, areas = math.tan(math.radians(stop["fov"]) / 2), stop["areas"]
    if areas:
        half = max(0.35, max(a["z"] + a["d"] for a in areas) - min(a["z"] for a in areas)) / 2 * math.sin(lean)
    else:
        half = chip["depth"] / 2
    opening = min(0.34, (0.0026 if areas else 0.0016) * (distance + half) * 2 * tan * distance / half)
    data = bpy.data.cameras.new("camera")
    data.sensor_fit, data.sensor_height, data.lens = "VERTICAL", 24, 12 / tan
    data.clip_start, data.clip_end = 0.01, 500
    ob = bpy.data.objects.new("camera", data)
    scene.collection.objects.link(ob)
    scene.camera = ob
    back = Vector(eye - target).normalized()
    right = Vector((-back.y, back.x, 0)).normalized()
    ob.matrix_world = Matrix.Translation(eye) @ Matrix((right, back.cross(right), back)).transposed().to_4x4()
    shape = scene.render.resolution_x / scene.render.resolution_y
    data.shift_x, data.shift_y = (0.5 - stop["middle"]["x"]) * shape, stop["middle"]["y"] - 0.5
    data.dof.use_dof = True
    data.dof.focus_distance = (Vector(target + [0, 0, 0.1]) - Vector(eye)).dot(-back)
    data.dof.aperture_fstop = data.lens / 1000 / opening
    ahead = target - eye
    studio(scene, math.atan2(ahead[1], ahead[0]))


# ---------------------------------------------------------------- what can be asked for
def render(scene, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    return Image.open(path).convert("RGB")


def stills(slug, samples, only, shapes):
    out = PUBLIC / "stills" / slug
    out.mkdir(parents=True, exist_ok=True)
    for shape, size in ((k, v) for k, v in SIZE.items() if k in shapes):
        chip = json.loads((SCENES / f"{slug}.json").read_text())
        scene = new_scene(size, samples)
        build(scene, chip)
        make_dimmable(chip)
        for i, stop in enumerate(chip["stops"][shape]):
            if only and i not in only:
                continue
            dim(light_on(chip, stop["areas"]))
            aim(scene, chip, stop)
            picture = render(scene, ROOT / f"films/out/closeup/{slug}/{shape}-{i}.png")
            if shape == "tall":
                picture.save(out / f"{shape}-{i}.webp", quality=80, method=6)
                continue
            for name, width in WIDTHS.items():
                size = (width, round(width * picture.height / picture.width))
                picture.resize(size, Image.LANCZOS).save(out / f"{shape}-{i}{name}.webp", quality=74 if name == "-l" else 80, method=6)


def shade(slug):
    """How much of the sky each point of the chip sees from above."""
    chip = json.loads((SCENES / f"{slug}.json").read_text())
    scene = new_scene((1024, round(1024 * chip["depth"] / chip["width"])), 96)
    build(scene, chip)
    m = bpy.data.materials.new("sky")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    ao, glow, out = (nt.nodes.new(n) for n in ("ShaderNodeAmbientOcclusion", "ShaderNodeEmission", "ShaderNodeOutputMaterial"))
    ao.inputs["Distance"].default_value = 0.55
    nt.links.new(ao.outputs["AO"], glow.inputs[0])
    nt.links.new(glow.outputs[0], out.inputs[0])
    for ob in scene.collection.objects:
        ob.hide_render = ob.name.split(".")[0] in ("table", "wire")
        for slot in ob.material_slots:
            slot.material = m
    data = bpy.data.cameras.new("above")
    data.type, data.sensor_fit, data.ortho_scale = "ORTHO", "HORIZONTAL", chip["width"]
    ob = bpy.data.objects.new("above", data)
    ob.location = (0, 0, 5)
    scene.collection.objects.link(ob)
    scene.camera = ob
    scene.view_settings.view_transform, scene.view_settings.look = "Raw", "None"
    picture = render(scene, ROOT / f"films/out/closeup/{slug}/shade.png")
    (PUBLIC / "shade").mkdir(exist_ok=True)
    picture.convert("L").save(PUBLIC / "shade" / f"{slug}.webp", quality=82, method=6)


def look():
    """Blender's AgX with its medium high contrast, as a 32 x 32 x 32 table. Each axis is (log2(light + 2^-10) + 10) / 15."""
    scene = new_scene((256, 128), 1)
    scene.cycles.use_denoising, scene.cycles.pixel_filter_type, scene.render.dither_intensity = False, "BOX", 0
    scene.render.image_settings.color_depth = "16"
    v = 2.0 ** (np.arange(32) / 31 * 15 - 10) - 2.0 ** -10
    b, g, r = np.meshgrid(v, v, v, indexing="ij")
    mesh = bpy.data.meshes.new("card")
    mesh.from_pydata([(-1, -0.5, 0), (1, -0.5, 0), (1, 0.5, 0), (-1, 0.5, 0)], [], [(0, 1, 2, 3)])
    mesh.uv_layers.new().data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1])
    m = bpy.data.materials.new("card")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    tex, glow, out = (nt.nodes.new(n) for n in ("ShaderNodeTexImage", "ShaderNodeEmission", "ShaderNodeOutputMaterial"))
    tex.image, tex.interpolation = float_image("card", np.stack([r, g, b], -1).reshape(128, 256, 3)), "Closest"
    nt.links.new(tex.outputs[0], glow.inputs[0])
    nt.links.new(glow.outputs[0], out.inputs[0])
    add(scene, mesh, "card", m)
    data = bpy.data.cameras.new("above")
    data.type, data.ortho_scale = "ORTHO", 2
    ob = bpy.data.objects.new("above", data)
    ob.location = (0, 0, 2)
    scene.collection.objects.link(ob)
    scene.camera = ob
    table = np.asarray(render(scene, ROOT / "films/out/closeup/look.png"))[::-1].reshape(-1, 3)
    (PUBLIC / "look.bin").write_bytes(table.astype("uint8").tobytes())


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("what", choices=["stills", "shade", "look"])
    ap.add_argument("slugs", nargs="*")
    ap.add_argument("--samples", type=int, default=160)
    ap.add_argument("--only", type=int, nargs="+", help="stops to draw, 0 is the whole chip")
    ap.add_argument("--shapes", nargs="+", default=list(SIZE), choices=list(SIZE))
    a = ap.parse_args()
    if a.what == "look":
        return look()
    for slug in a.slugs or sorted(p.stem for p in SCENES.glob("*.json") if p.stem != "studio"):
        started = time.time()
        stills(slug, a.samples, a.only, a.shapes) if a.what == "stills" else shade(slug)
        print(f"{slug}: {time.time() - started:.0f} s", flush=True)


if __name__ == "__main__":
    main()
