"""Extract the source topology and materials for the progressive gallery GLB.

Run from the repository root with Blender 5.3 in background mode:
blender -b studio/scene/Breakwater.blend --python-exit-code 1 -P studio/pipeline/export.py
"""
import json
from pathlib import Path
import subprocess

import bpy


COLLECTIONS = {
    "10": "shore",
    "21": "selector",
    "22": "isolation",
    "31": "base",
    "41": "lower",
    "51": "upper",
    "60": "roof",
    "80": "datums",
}
GLAZING = ("Insulated glazing", "Cathedral glass", "Smoked glazing")


def extract(obj):
    """Read unmodified cage geometry, dropping subpixel Cycles bevels."""
    if obj.type != "MESH":
        return
    group = COLLECTIONS.get(obj.users_collection[0].name[:2])
    mat = obj.active_material
    if not group or mat.name.startswith(("Tidal pool", "Range ")):
        return
    matrix = obj.matrix_world
    if group in ("selector", "isolation", "datums"):
        # The optical groups and guide pins are parked outside the camera frustum in frame 1.
        matrix = obj.parent.matrix_world.inverted() @ matrix
    if mat.name.startswith(GLAZING):
        group += "Glass"

    # Blender stores the Principled color in linear space already. Sample
    # the centre of the finish ramp when the base is procedurally textured.
    inputs = mat.node_tree.nodes["Principled BSDF"].inputs
    albedo = inputs["Base Color"]
    rgb = albedo.default_value[:3]
    if albedo.is_linked:
        ramp = albedo.links[0].from_node
        if ramp.type == "VALTORGB":
            rgb = ramp.color_ramp.evaluate(.5)[:3]
    emission = inputs["Emission Strength"].default_value
    if emission:
        rgb = inputs["Emission Color"].default_value[:3]
    surface = [emission / 8, inputs["Roughness"].default_value, inputs["Metallic"].default_value]

    mesh = obj.data
    mesh.calc_loop_triangles()
    normal_matrix = matrix.to_3x3().inverted().transposed()
    xyz = [matrix @ v.co for v in mesh.vertices]
    corners = mesh.corner_normals
    seen, indices, points, normals = {}, [], [], []
    for tri in mesh.loop_triangles:
        if tri.area < 1e-10:
            continue
        # The exterior sees only the outward prism facets. Leave a single
        # front surface to prevent coplanar glazing and excess overdraw.
        if mat.name.startswith("Cathedral glass"):
            centre = matrix @ tri.center
            if abs(centre.y) > 4.8 and abs(centre.x) < (8.99 if group == "lowerGlass" else 9.99):
                if tri.normal.y > -.99:
                    continue
            elif tri.normal.x * centre.x < 0.99:
                continue
        for i, corner in zip(tri.vertices, tri.loops):
            normal = normal_matrix @ corners[corner].vector
            normal.normalize()
            key = (i, *[round(c * 127) for c in normal])
            if key not in seen:
                seen[key] = len(points) // 3
                points.extend(round(c, 6) for c in xyz[i])
                normals.extend(key[1:])
            indices.append(seen[key])
    if not indices:
        return
    return dict(name=group, material=mat.name, indices=indices, points=points,
                normals=normals, rgb=rgb, surface=surface)


scene = bpy.context.scene
scene.frame_set(1)
objects = sorted(scene.objects, key=lambda obj: obj.name)
parts = [mesh for obj in objects if (mesh := extract(obj))]
assert {m["name"] for m in parts} == {*COLLECTIONS.values(), "lowerGlass", "upperGlass"}
subprocess.run(
    ["node", str(Path(__file__).with_name("pack.mjs"))],
    input=json.dumps(parts, separators=(",", ":")).encode("utf8"),
    check=True,
)
