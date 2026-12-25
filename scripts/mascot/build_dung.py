"""
Builds Dung, the FTC mascot, in Blender and exports public/mascot/dung.glb.

Run from the project folder (Blender 4.5 LTS):
    blender -b --factory-startup --python scripts/mascot/build_dung.py

It also saves assets/mascot/dung.blend so a designer can keep improving the model by hand.
After exporting, it compresses the file with gltf-transform (meshopt), which needs Node.js
(npx); the website decodes it without any extra download.
The shapes follow the drawing in public/mascot/dung.webp.

The website moves these named parts itself (see components/mascot/dung-glb.tsx), so keep the
names if you edit the model: body, head, antenna, arm_left, arm_right, forearm_left,
forearm_right, eye_left, eye_right, mouth.
The file also carries animation clips: idle, wave, present, point, cheer, react.
"""

import math
import os
import shutil
import subprocess

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
LOGO = os.path.join(ROOT, "public", "ftc-logo.png")
OUT_GLB = os.path.join(ROOT, "public", "mascot", "dung.glb")
OUT_BLEND = os.path.join(ROOT, "assets", "mascot", "dung.blend")

# The model is laid out in web (three.js) coordinates: y up, z toward the viewer, feet at y=0.
# C turns those into Blender's: z up, -y toward the viewer.
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
C_INV = C.inverted()


def web(x, y, z):
    return Vector((x, -z, y))


# ---------------------------------------------------------------- materials

def srgb(h):
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i : i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


def material(name, color, rough=0.4, coat=0.0, coat_rough=0.2, emission=None, strength=0.0, sheen=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = srgb(color)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Coat Roughness"].default_value = coat_rough
    if sheen:
        # Soft fabric glow at the edges, like cotton.
        p.inputs["Sheen Weight"].default_value = sheen
        p.inputs["Sheen Tint"].default_value = (1, 1, 1, 1)
    if emission:
        p.inputs["Emission Color"].default_value = srgb(emission)
        p.inputs["Emission Strength"].default_value = strength
    return m


def logo_material():
    m = bpy.data.materials.new("logo")
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Roughness"].default_value = 0.35
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(LOGO)
    tex.image.scale(512, 512)
    nt.links.new(tex.outputs["Color"], p.inputs["Base Color"])
    return m


M = {
    "blue": material("blue", "#3d9ccf", rough=0.32, coat=0.7, coat_rough=0.2),
    "face": material("face", "#e4f0f8", rough=0.12, coat=1.0, coat_rough=0.05),
    "rim": material("eye_rim", "#1e2d45", rough=0.2, coat=1.0),
    "iris": material("iris", "#3e6fae", rough=0.15, coat=1.0, coat_rough=0.05),
    "iris_light": material("iris_light", "#78b0e8", rough=0.15, coat=1.0, coat_rough=0.05),
    "blue_dark": material("blue_dark", "#2b7fb0", rough=0.3, coat=0.8, coat_rough=0.15),
    "pupil": material("pupil", "#0d1017", rough=0.1, coat=1.0, coat_rough=0.05),
    "glint": material("glint", "#ffffff", rough=0.2, emission="#ffffff", strength=1.0),
    "cheek": material("cheek", "#f08a70", rough=0.6),
    "mouth": material("mouth", "#1e2d45", rough=0.5),
    "tongue": material("tongue", "#e8766a", rough=0.5),
    "shirt": material("shirt", "#cfe5f1", rough=0.75, sheen=0.6),
    "navy": material("navy", "#22344f", rough=0.55, coat=0.3),
    "button": material("button", "#f4f8fb", rough=0.3, coat=0.8),
    "tip": material("antenna_tip", "#3d9ccf", rough=0.2, coat=1.0, emission="#7fd3ff", strength=0.6),
    "logo": logo_material(),
}

# ---------------------------------------------------------------- helpers

COLLECTION = bpy.context.scene.collection


def finish(obj, mat, smooth=True):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth = True
    return obj


def place(obj, pos, rot=(0, 0, 0), scale=(1, 1, 1)):
    """Position an object using web coordinates, then bake its scale into the mesh."""
    m3 = Matrix.Translation(Vector(pos)) @ Euler(rot, "XYZ").to_matrix().to_4x4() @ Matrix.Diagonal((*scale, 1))
    obj.matrix_world = C @ m3 @ C_INV
    bpy.context.view_layer.update()
    sx, sy, sz = obj.scale
    obj.data.transform(Matrix.Diagonal((sx, sy, sz, 1)))
    obj.scale = (1, 1, 1)
    return obj


def rounded_box(name, size, pos, radius, mat, rot=(0, 0, 0), segments=8):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.active_object
    obj.name = name
    place(obj, pos, rot, size)
    bev = obj.modifiers.new("round", "BEVEL")
    bev.width = radius
    bev.segments = segments
    bev.limit_method = "NONE"
    bev.harden_normals = True
    return finish(obj, mat)


def soften(obj, levels=2):
    sub = obj.modifiers.new("soft_cloth", "SUBSURF")
    sub.levels = levels
    sub.render_levels = levels
    return obj


def sphere(name, radius, pos, mat, scale=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=48, ring_count=24)
    obj = bpy.context.active_object
    obj.name = name
    place(obj, pos, rot, scale)
    return finish(obj, mat)


def capsule(name, radius, length, top, mat):
    """A rounded rod hanging straight down from `top` (web coordinates)."""
    x, y, z = top
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=length, vertices=40, end_fill_type="NOTHING")
    rod = bpy.context.active_object
    place(rod, (x, y - length / 2, z))
    parts = [rod]
    for cy in (y, y - length):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=40, ring_count=20)
        cap = bpy.context.active_object
        place(cap, (x, cy, z))
        parts.append(cap)
    join(parts, name)
    return finish(bpy.context.active_object, mat)


def cone(name, r_bottom, r_top, height, pos, rot, mat):
    bpy.ops.mesh.primitive_cone_add(radius1=r_bottom, radius2=r_top, depth=height, vertices=48)
    obj = bpy.context.active_object
    obj.name = name
    place(obj, pos, rot)
    bev = obj.modifiers.new("soft", "BEVEL")
    bev.width = 0.03
    bev.segments = 3
    bev.limit_method = "ANGLE"
    return finish(obj, mat)


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = name
    return obj


def mesh_from_web(name, verts, faces, mat, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata([web(*v) for v in verts], [], faces)
    me.update()
    obj = bpy.data.objects.new(name, me)
    COLLECTION.objects.link(obj)
    return finish(obj, mat, smooth)


def disc(name, radius, center, mat, half=False, depth=0.02, uv=False):
    """A thin round (or half-round) plate facing the viewer. Web coordinates."""
    cx, cy, cz = center
    n = 48
    start, span = (math.pi, math.pi) if half else (0, 2 * math.pi)
    ring = [(cx + radius * math.cos(start + span * i / n), cy + radius * math.sin(start + span * i / n)) for i in range(n + (1 if half else 0))]
    if half:
        ring = [(cx, cy)] + ring  # straight top edge, curved bottom: a smile
    verts = [(x, y, cz + depth) for x, y in ring] + [(x, y, cz) for x, y in ring]
    k = len(ring)
    faces = [list(range(k)), list(reversed(range(k, 2 * k)))]
    for i in range(k):
        j = (i + 1) % k
        faces.append([i, k + i, k + j, j])
    obj = mesh_from_web(name, verts, faces, mat)
    if uv:
        uvl = obj.data.uv_layers.new(name="UVMap")
        for loop in obj.data.loops:
            v = obj.data.vertices[loop.vertex_index].co
            # web x -> Blender x, web y -> Blender z
            uvl.data[loop.index].uv = ((v.x - cx) / (2 * radius) + 0.5, (v.z - cy) / (2 * radius) + 0.5)
    return obj


def tube(name, points, radius, mat):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 6
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for p, xyz in zip(sp.points, points):
        p.co = (*web(*xyz), 1)
    obj = bpy.data.objects.new(name, cu)
    COLLECTION.objects.link(obj)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")
    return finish(bpy.context.active_object, mat)


def pivot(name, pos, parent=None):
    e = bpy.data.objects.new(name, None)
    e.empty_display_type = "PLAIN_AXES"
    e.empty_display_size = 0.2
    COLLECTION.objects.link(e)
    e.location = web(*pos)
    if parent:
        attach(e, parent)
    return e


def attach(child, parent):
    bpy.context.view_layer.update()
    world = child.matrix_world.copy()
    child.parent = parent
    child.matrix_parent_inverse = parent.matrix_world.inverted()
    child.matrix_world = world


# ---------------------------------------------------------------- start clean

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete()
bpy.context.view_layer.update()

# Web coordinates of the main joints (feet at y=0, about 4.45 tall to the antenna tip).
HEAD_Y = 2.68
SHOULDER_Y = 1.70
SHOULDER_X = 0.78

dung = pivot("dung", (0, 0, 0))
body = pivot("body", (0, 0, 0), dung)
head = pivot("head", (0, 1.98, 0), body)
antenna = pivot("antenna", (0.05, HEAD_Y + 0.72, 0), head)
arm_left = pivot("arm_left", (-SHOULDER_X, SHOULDER_Y, 0), body)
arm_right = pivot("arm_right", (SHOULDER_X, SHOULDER_Y, 0), body)
bpy.context.view_layer.update()

# ---------------------------------------------------------------- head

attach(rounded_box("head_shell", (1.9, 1.5, 1.0), (0, HEAD_Y, 0), 0.4, M["blue"]), head)
# A darker frame around the face screen, like a monitor bezel.
attach(rounded_box("screen_bezel", (1.56, 1.2, 0.1), (0, HEAD_Y - 0.02, 0.48), 0.09, M["blue_dark"], segments=6), head)
attach(rounded_box("face_screen", (1.42, 1.06, 0.1), (0, HEAD_Y - 0.02, 0.495), 0.07, M["face"], segments=6), head)
for side in (-1, 1):
    tag = "left" if side < 0 else "right"
    attach(rounded_box(f"ear_{tag}", (0.18, 0.52, 0.44), (side * 1.0, HEAD_Y - 0.02, 0), 0.07, M["blue"], segments=5), head)
    attach(rounded_box(f"ear_cap_{tag}", (0.07, 0.34, 0.28), (side * 1.09, HEAD_Y - 0.02, 0), 0.03, M["blue_dark"], segments=4), head)

FACE_Z = 0.555
for name, x in (("eye_left", -0.36), ("eye_right", 0.36)):
    ey = HEAD_Y + 0.12
    eye = pivot(name, (x, ey, FACE_Z), head)
    bpy.context.view_layer.update()
    for part in (
        sphere(f"{name}_rim", 0.2, (x, ey, FACE_Z), M["rim"], scale=(1, 1, 0.35)),
        sphere(f"{name}_iris", 0.165, (x, ey, FACE_Z + 0.066), M["iris"], scale=(1, 1, 0.3)),
        sphere(f"{name}_iris_light", 0.12, (x, ey - 0.045, FACE_Z + 0.09), M["iris_light"], scale=(1, 0.75, 0.3)),
        sphere(f"{name}_pupil", 0.095, (x, ey, FACE_Z + 0.11), M["pupil"], scale=(1, 1, 0.3)),
        sphere(f"{name}_glint", 0.035, (x + 0.055, ey + 0.07, FACE_Z + 0.135), M["glint"]),
        sphere(f"{name}_glint2", 0.025, (x - 0.06, ey - 0.06, FACE_Z + 0.13), M["glint"], scale=(1.4, 0.8, 0.5)),
    ):
        attach(part, eye)

for name, x in (("cheek_left", -0.47), ("cheek_right", 0.47)):
    attach(sphere(name, 0.065, (x, HEAD_Y - 0.2, FACE_Z), M["cheek"], scale=(1, 0.8, 0.25)), head)

# The mouth hangs from its top edge so it can open wider by scaling down.
MOUTH_TOP = HEAD_Y - 0.13
mouth = pivot("mouth", (0, MOUTH_TOP, FACE_Z), head)
bpy.context.view_layer.update()
attach(disc("mouth_shape", 0.17, (0, MOUTH_TOP, FACE_Z - 0.005), M["mouth"], half=True, depth=0.025), mouth)
attach(disc("tongue", 0.08, (0, MOUTH_TOP - 0.12, FACE_Z + 0.006), M["tongue"], half=False, depth=0.02), mouth)

AX, AY = 0.05, HEAD_Y + 0.72
attach(
    tube(
        "antenna_rod",
        [(AX - 0.1, AY - 0.1, 0), (AX - 0.1, AY, 0), (AX + 0.3, AY + 0.42, 0), (AX + 0.02, AY + 0.62, 0), (AX + 0.38, AY + 0.95, 0)],
        0.05,
        M["blue"],
    ),
    antenna,
)
attach(sphere("antenna_tip", 0.11, (AX + 0.38, AY + 0.95, 0), M["tip"]), antenna)
attach(sphere("antenna_socket", 0.13, (AX - 0.1, AY + 0.02, 0), M["blue_dark"], scale=(1, 0.45, 1)), head)

# ---------------------------------------------------------------- polo shirt

TORSO_Y = 1.48
attach(soften(rounded_box("shirt", (1.3, 1.0, 0.8), (0, TORSO_Y, 0), 0.22, M["shirt"], segments=4)), body)
attach(soften(rounded_box("shirt_hem", (1.34, 0.1, 0.84), (0, TORSO_Y - 0.44, 0), 0.05, M["shirt"], segments=3), 1), body)
# Polo collar: two flaps lying on the chest in a V under the chin.
for side in (-1, 1):
    attach(
        soften(
            rounded_box(
                f"collar_{'left' if side < 0 else 'right'}",
                (0.34, 0.17, 0.05),
                (side * 0.16, TORSO_Y + 0.39, 0.41),
                0.04,
                M["navy"],
                rot=(-0.12, 0, -side * 0.6),
                segments=3,
            ),
            1,
        ),
        body,
    )
attach(rounded_box("placket", (0.07, 0.34, 0.02), (0, TORSO_Y + 0.2, 0.402), 0.008, M["navy"], segments=2), body)
for i, y in enumerate((0.32, 0.22, 0.12)):
    attach(sphere(f"button_{i + 1}", 0.022, (0, TORSO_Y + y, 0.415), M["button"], scale=(1, 1, 0.5)), body)
attach(disc("badge", 0.15, (0.36, TORSO_Y + 0.12, 0.4), M["navy"], depth=0.02), body)
attach(disc("badge_logo", 0.125, (0.36, TORSO_Y + 0.12, 0.421), M["logo"], depth=0.004, uv=True), body)
for side in (-1, 1):
    attach(
        cone(f"sleeve_{'left' if side < 0 else 'right'}", 0.27, 0.22, 0.36, (side * 0.72, TORSO_Y + 0.3, 0), (0, 0, side * 0.5), M["shirt"]),
        body,
    )

# ---------------------------------------------------------------- arms, shorts, legs

# Each arm has two parts: the upper arm turns at the shoulder, the forearm bends at the elbow.
ELBOW_DROP = 0.3
FOREARM = 0.2
forearms = {}
for side, arm in ((-1, arm_left), (1, arm_right)):
    sx = side * SHOULDER_X
    tag = "left" if side < 0 else "right"
    attach(capsule(f"upper_arm_{tag}", 0.13, ELBOW_DROP, (sx, SHOULDER_Y, 0), M["blue"]), arm)
    elbow_y = SHOULDER_Y - ELBOW_DROP
    fore = pivot(f"forearm_{tag}", (sx, elbow_y, 0), arm)
    forearms[tag] = fore
    attach(capsule(f"forearm_{tag}_limb", 0.12, FOREARM, (sx, elbow_y, 0), M["blue"]), fore)
    hand_y = elbow_y - FOREARM - 0.13
    attach(sphere(f"hand_{tag}", 0.16, (sx, hand_y, 0), M["navy"], scale=(1, 1.15, 0.8)), fore)
    attach(sphere(f"thumb_{tag}", 0.065, (sx - side * 0.13, hand_y + 0.05, 0.06), M["navy"], scale=(1, 1.3, 1)), fore)

attach(soften(rounded_box("shorts", (1.26, 0.55, 0.78), (0, 0.75, 0), 0.16, M["navy"], segments=4)), body)
for side in (-1, 1):
    tag = "left" if side < 0 else "right"
    attach(capsule(f"leg_{tag}", 0.2, 0.3, (side * 0.32, 0.51, 0), M["blue"]), body)
    # Rounded boots, a little forward of the legs.
    attach(rounded_box(f"shoe_{tag}", (0.46, 0.22, 0.58), (side * 0.32, 0.11, 0.07), 0.1, M["blue_dark"], segments=6), body)

# ---------------------------------------------------------------- animation clips
# Values are web rotations (radians); the arms swing sideways around their shoulders.
# A web z-rotation is a Blender rotation of the opposite sign around Y.

FPS = 30
bpy.context.scene.render.fps = FPS


def key_rot(obj, frame, x=0.0, y=0.0, z=0.0):
    obj.rotation_euler = (x, -z, y)
    obj.keyframe_insert("rotation_euler", frame=frame)


REST = {}


def key_lift(obj, frame, lift):
    obj.location = web(0, lift, 0) + REST[obj.name]
    obj.keyframe_insert("location", frame=frame)


ANIMATED = (dung, body, head, antenna, arm_left, arm_right, forearms["left"], forearms["right"])

for o in ANIMATED:
    REST[o.name] = o.location.copy()
    o.rotation_mode = "XYZ"


def clip(name, length, keys):
    """keys(obj_name) -> list of (frame, kind, value); each object's action becomes an NLA track."""
    for obj in ANIMATED:
        frames = keys.get(obj.name)
        if not frames:
            continue
        obj.animation_data_create()
        action = bpy.data.actions.new(f"{name}_{obj.name}")
        obj.animation_data.action = action
        for frame, kind, value in frames:
            if kind == "rot":
                key_rot(obj, frame, *value)
            else:
                key_lift(obj, frame, value)
        track = obj.animation_data.nla_tracks.new()
        track.name = name
        strip = track.strips.new(name, 1, action)
        # Outside its frames a clip has no effect, so frame 0 shows Dung's plain standing pose.
        strip.extrapolation = "NOTHING"
        obj.animation_data.action = None
        obj.rotation_euler = (0, 0, 0)
        obj.location = REST[obj.name]


def loop(values, length, kind):
    n = len(values)
    return [(1 + round(i * length / n), kind, v) for i, v in enumerate(values)] + [(1 + length, kind, values[0])]


REST_L, REST_R = (0, 0, -0.12), (0, 0, 0.12)
FORE_L, FORE_R = (0, 0, -0.1), (0, 0, 0.1)

clip("idle", 60, {
    "body": loop([0.0, 0.03], 60, "lift"),
    "head": loop([(0, 0, 0.04), (0, 0, -0.04)], 60, "rot"),
    "arm_left": loop([REST_L, (0, 0, -0.16)], 60, "rot"),
    "arm_right": loop([REST_R, (0, 0, 0.16)], 60, "rot"),
    "forearm_left": loop([FORE_L, (0, 0, -0.2)], 60, "rot"),
    "forearm_right": loop([FORE_R, (0, 0, 0.2)], 60, "rot"),
})
# Wave: upper arm out to the side, forearm up, swinging at the elbow.
clip("wave", 30, {
    "arm_left": loop([REST_L], 30, "rot"),
    "forearm_left": loop([FORE_L], 30, "rot"),
    "arm_right": loop([(0, 0, 1.5), (0, 0, 1.6)], 30, "rot"),
    "forearm_right": loop([(0, 0, 0.85), (0, 0, 1.65)], 30, "rot"),
    "head": loop([(0, 0, 0.05), (0, 0, -0.02)], 30, "rot"),
})
clip("present", 60, {
    "arm_left": loop([(0, 0, -0.9), (0, 0, -0.95)], 60, "rot"),
    "forearm_left": loop([(0, 0, -0.6), (0, 0, -0.7)], 60, "rot"),
    "arm_right": loop([(0, 0, 0.15)], 60, "rot"),
    "forearm_right": loop([FORE_R], 60, "rot"),
    "head": loop([(0, -0.25, 0)], 60, "rot"),
})
clip("point", 60, {
    "arm_left": loop([(0, 0, -1.55), (0, 0, -1.5)], 60, "rot"),
    "forearm_left": loop([(0, 0, -0.05)], 60, "rot"),
    "arm_right": loop([REST_R], 60, "rot"),
    "forearm_right": loop([FORE_R], 60, "rot"),
    "head": loop([(0, -0.3, 0)], 60, "rot"),
})
clip("cheer", 20, {
    "arm_left": loop([(0, 0, -2.4), (0, 0, -2.7)], 20, "rot"),
    "arm_right": loop([(0, 0, 2.4), (0, 0, 2.7)], 20, "rot"),
    "forearm_left": loop([(0, 0, -0.3), (0, 0, -0.5)], 20, "rot"),
    "forearm_right": loop([(0, 0, 0.3), (0, 0, 0.5)], 20, "rot"),
    "body": loop([0.0, 0.12], 20, "lift"),
})
clip("react", 18, {
    "dung": [(1, "lift", 0.0), (9, "lift", 0.45), (18, "lift", 0.0)],
    "arm_right": [(1, "rot", REST_R), (9, "rot", (0, 0, 2.6)), (18, "rot", REST_R)],
    "arm_left": [(1, "rot", REST_L), (9, "rot", (0, 0, -2.6)), (18, "rot", REST_L)],
    "forearm_right": [(1, "rot", FORE_R), (9, "rot", (0, 0, 0.6)), (18, "rot", FORE_R)],
    "forearm_left": [(1, "rot", FORE_L), (9, "rot", (0, 0, -0.6)), (18, "rot", FORE_L)],
})

bpy.context.scene.frame_set(0)

# ---------------------------------------------------------------- save and export

os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
RAW_GLB = OUT_GLB.replace(".glb", ".raw.glb")
bpy.ops.export_scene.gltf(
    filepath=RAW_GLB,
    export_format="GLB",
    export_apply=True,
    export_yup=True,
    export_animations=True,
    export_animation_mode="NLA_TRACKS",
    # Keep channels that hold one value for the whole clip (e.g. a still arm while the other waves).
    export_optimize_animation_size=False,
    export_optimize_animation_keep_anim_object=True,
    export_extras=False,
    export_cameras=False,
    export_lights=False,
    export_image_format="WEBP",
)


def compress(src, dst):
    """Merge duplicate data, weld vertices, then meshopt-compress (about 3x smaller)."""
    tmp1, tmp2 = dst + ".1.glb", dst + ".2.glb"
    steps = [
        ["dedup", src, tmp1],
        ["weld", tmp1, tmp2],
        ["meshopt", tmp2, dst, "--level", "high"],
    ]
    try:
        for args in steps:
            cmd = ["npx", "-y", "@gltf-transform/cli@4", *args]
            subprocess.run(cmd, check=True, shell=os.name == "nt", capture_output=True)
        return True
    except (subprocess.CalledProcessError, FileNotFoundError) as err:
        print("WARNING: compression failed, keeping the uncompressed file:", err)
        return False
    finally:
        for f in (tmp1, tmp2):
            if os.path.exists(f):
                os.remove(f)


if not compress(RAW_GLB, OUT_GLB):
    shutil.copyfile(RAW_GLB, OUT_GLB)
os.remove(RAW_GLB)
print("DUNG_EXPORTED", OUT_GLB, os.path.getsize(OUT_GLB))
