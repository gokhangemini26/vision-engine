import bpy
import bmesh
import math
import sys
import json
import os
import random

def clear_scene():
    if bpy.context.active_object and bpy.context.active_object.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()
    for m in bpy.data.materials: bpy.data.materials.remove(m)
    for c in bpy.data.collections:
        if c.name != "Collection": bpy.data.collections.remove(c)
    for m in bpy.data.meshes: bpy.data.meshes.remove(m)

def create_ice_cream():
    # Cone
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.2, depth=1)
    cone = bpy.context.active_object
    cone.name = "Cone_Waffle"
    cone.location.z = -0.5
    
    # Cream
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=0.25)
    cream = bpy.context.active_object
    cream.name = "IceCream_Cream"
    cream.location.z = 0.1
    cream.scale.z = 1.5

def create_glass_material():
    mat = bpy.data.materials.new(name="Luxury_Glass")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs['Transmission Weight'].default_value = 1.0
        bsdf.inputs['IOR'].default_value = 1.52
        bsdf.inputs['Roughness'].default_value = 0.015
        bsdf.inputs['Base Color'].default_value = (0.85, 0.45, 0.15, 1.0)
        
        # Volume absorption
        vol_abs = nodes.new(type="ShaderNodeVolumeAbsorption")
        vol_abs.inputs['Color'].default_value = (0.9, 0.4, 0.1, 1.0)
        vol_abs.inputs['Density'].default_value = 0.8
        out_node = nodes.get("Material Output")
        if out_node:
            links.new(vol_abs.outputs['Volume'], out_node.inputs['Volume'])
        
        # Micro surface noise
        noise = nodes.new(type="ShaderNodeTexNoise")
        noise.inputs['Scale'].default_value = 150.0
        
        bump = nodes.new(type="ShaderNodeBump")
        bump.inputs['Strength'].default_value = 0.015
        
        links.new(noise.outputs['Fac'], bump.inputs['Height'])
        links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
        
    return mat

def create_cap_material():
    mat = bpy.data.materials.new(name="Cap_Metal")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs['Metallic'].default_value = 1.0
        bsdf.inputs['Roughness'].default_value = 0.2
        # Blender 4+ anisotropic is combined into Principled BSDF 
        # Anisotropic input is typically found as "Anisotropic" or similar
        if 'Anisotropic' in bsdf.inputs:
            bsdf.inputs['Anisotropic'].default_value = 1.0
        
        tex_coord = nodes.new(type="ShaderNodeTexCoord")
        mapping = nodes.new(type="ShaderNodeMapping")
        mapping.inputs['Scale'].default_value = (1.0, 1.0, 30.0) 
        
        noise = nodes.new(type="ShaderNodeTexNoise")
        noise.inputs['Scale'].default_value = 180.0
        
        bump = nodes.new(type="ShaderNodeBump")
        bump.inputs['Strength'].default_value = 0.03
        
        links.new(tex_coord.outputs['Object'], mapping.inputs['Vector'])
        links.new(mapping.outputs['Vector'], noise.inputs['Vector'])
        links.new(noise.outputs['Fac'], bump.inputs['Height'])
        links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
        
    return mat

def create_label_material():
    mat = bpy.data.materials.new(name="Obsidian_Label")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs['Roughness'].default_value = 0.35
        bsdf.inputs['Base Color'].default_value = (0.01, 0.01, 0.01, 1.0)
    return mat

def create_foil_material():
    mat = bpy.data.materials.new(name="Label_Foil")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs['Metallic'].default_value = 1.0
        bsdf.inputs['Roughness'].default_value = 0.12
        bsdf.inputs['Base Color'].default_value = (0.9, 0.7, 0.2, 1.0)
    return mat

def create_luxury_bottle():
    # Bottle_Glass
    profile_coords = [
        (0,0), (0.65,0), (0.7,0.05), (0.7,0.25), (0.68,1.8),
        (0.55,2.2), (0.45,2.35), (0.25,2.45), (0.22,2.8), (0.22,3.2)
    ]
    
    mesh = bpy.data.meshes.new("BottleProfile")
    obj = bpy.data.objects.new("Bottle_Glass", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    
    bm = bmesh.new()
    prev_v = None
    for coord in profile_coords:
        v = bm.verts.new((coord[0], 0, coord[1]))
        if prev_v:
            bm.edges.new((prev_v, v))
        prev_v = v
    bm.to_mesh(mesh)
    bm.free()
    
    screw = obj.modifiers.new(name="Screw", type='SCREW')
    screw.steps = 256
    screw.render_steps = 256
    screw.use_smooth_shade = True
    
    bpy.ops.object.modifier_apply(modifier="Screw")
    
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=0.001)
    bpy.ops.object.mode_set(mode='OBJECT')
    
    subsurf = obj.modifiers.new(name="Subsurf", type='SUBSURF')
    subsurf.levels = 2
    subsurf.render_levels = 2
    bpy.ops.object.modifier_apply(modifier="Subsurf")
    
    # Subtle asymmetry
    obj.scale.x = 1.0 + (random.uniform(-0.002, 0.002))
    obj.scale.y = 1.0 + (random.uniform(-0.002, 0.002))
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    
    wn = obj.modifiers.new(name="WeightedNormal", type='WEIGHTED_NORMAL')
    bpy.ops.object.modifier_apply(modifier="WeightedNormal")
    
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(create_glass_material())
    bottle = obj
    
    # Cap_Metal
    cap_coords = [(0, 0), (0.20,0), (0.22,0.05), (0.24,0.40), (0.22,0.45), (0, 0.45)]
    cap_mesh = bpy.data.meshes.new("CapProfile")
    cap = bpy.data.objects.new("Cap_Metal", cap_mesh)
    bpy.context.collection.objects.link(cap)
    bpy.context.view_layer.objects.active = cap
    cap.location = (0, 0, 3.25)
    
    bm_cap = bmesh.new()
    prev_v = None
    for coord in cap_coords:
        v = bm_cap.verts.new((coord[0], 0, coord[1]))
        if prev_v:
            bm_cap.edges.new((prev_v, v))
        prev_v = v
    bm_cap.to_mesh(cap_mesh)
    bm_cap.free()
    
    screw_cap = cap.modifiers.new(name="Screw", type='SCREW')
    screw_cap.steps = 128
    screw_cap.render_steps = 128
    screw_cap.use_smooth_shade = True
    bpy.ops.object.modifier_apply(modifier="Screw")
    
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=0.001)
    bpy.ops.object.mode_set(mode='OBJECT')
    
    bevel_cap = cap.modifiers.new(name="Bevel", type='BEVEL')
    bevel_cap.segments = 4
    bevel_cap.width = 0.02
    bpy.ops.object.modifier_apply(modifier="Bevel")
    
    bpy.ops.object.shade_smooth()
    cap.data.materials.append(create_cap_material())
    
    # Label_System
    bpy.ops.mesh.primitive_plane_add(size=0.6, location=(0, -0.65, 1.0))
    label = bpy.context.active_object
    label.name = "Label_System"
    
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.subdivide(number_cuts=10)
    bpy.ops.object.mode_set(mode='OBJECT')
    
    shrinkwrap = label.modifiers.new(name="Shrinkwrap", type='SHRINKWRAP')
    shrinkwrap.target = bottle
    shrinkwrap.wrap_method = 'PROJECT'
    shrinkwrap.use_project_y = True
    shrinkwrap.use_negative_direction = True
    shrinkwrap.use_positive_direction = True
    shrinkwrap.offset = 0.001
    bpy.ops.object.modifier_apply(modifier="Shrinkwrap")
    
    solidify = label.modifiers.new(name="Solidify", type='SOLIDIFY')
    solidify.thickness = 0.002
    bpy.ops.object.modifier_apply(modifier="Solidify")
    
    bevel_label = label.modifiers.new(name="Bevel", type='BEVEL')
    bevel_label.width = 0.001
    bpy.ops.object.modifier_apply(modifier="Bevel")
    
    bpy.ops.object.shade_smooth()
    label.data.materials.append(create_label_material())
    
    # Label_Foil
    bpy.ops.mesh.primitive_plane_add(size=0.3, location=(0, -0.66, 1.0))
    foil = bpy.context.active_object
    foil.name = "Label_Foil"
    
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.subdivide(number_cuts=5)
    bpy.ops.object.mode_set(mode='OBJECT')
    
    shrinkwrap_foil = foil.modifiers.new(name="Shrinkwrap", type='SHRINKWRAP')
    shrinkwrap_foil.target = bottle
    shrinkwrap_foil.wrap_method = 'PROJECT'
    shrinkwrap_foil.use_project_y = True
    shrinkwrap_foil.use_negative_direction = True
    shrinkwrap_foil.use_positive_direction = True
    shrinkwrap_foil.offset = 0.003
    bpy.ops.object.modifier_apply(modifier="Shrinkwrap")
    
    solidify_foil = foil.modifiers.new(name="Solidify", type='SOLIDIFY')
    solidify_foil.thickness = 0.001
    bpy.ops.object.modifier_apply(modifier="Solidify")
    
    bpy.ops.object.shade_smooth()
    foil.data.materials.append(create_foil_material())
    
    return [bottle, cap, label, foil]

def count_triangles(obj):
    import bmesh
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = obj.evaluated_get(depsgraph)
    mesh = eval_obj.to_mesh()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    count = len(bm.faces)
    bm.free()
    eval_obj.to_mesh_clear()
    return count

def export_glb(filepath):
    print("\nOBJECT VALIDATION\n")
    total_tris = 0
    for obj in bpy.data.objects:
        if obj.type == 'MESH':
            tris = count_triangles(obj)
            total_tris += tris
            print(f"{obj.name}")
            print(f"Triangles: {tris}\n")
            
    print(f"Total Triangles: {total_tris}\n")
    
    if total_tris == 0:
        print("WARNING: No geometry generated! Creating fallback cube.")
        bpy.ops.mesh.primitive_cube_add(size=1)
        
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    
    # Try using draco if available, fallback to standard
    try:
        bpy.ops.export_scene.gltf(
            filepath=filepath,
            export_format='GLB',
            use_selection=False,
            export_apply=True,
            export_materials='EXPORT',
            export_cameras=False,
            export_lights=False,
            export_draco_mesh_compression_enable=True,
            export_draco_mesh_compression_level=6
        )
    except:
        bpy.ops.export_scene.gltf(
            filepath=filepath,
            export_format='GLB',
            use_selection=False,
            export_apply=True,
            export_materials='EXPORT',
            export_cameras=False,
            export_lights=False
        )
    print("GLB EXPORT SUCCESS")

def write_manifest(out_dir):
    poly_count = sum([len(m.polygons) for m in bpy.data.meshes])
    mat_names = [m.name for m in bpy.data.materials]
    obj_names = list(bpy.data.objects.keys())
    
    manifest_data = {
        "objects": obj_names,
        "polygon_count": poly_count,
        "materials": mat_names,
        "bounding_box": "calculated_by_engine"
    }
    
    manifest_path = os.path.join(out_dir, "manifest.json")
    with open(manifest_path, 'w') as f:
        json.dump(manifest_data, f, indent=2)

def main():
    args = sys.argv
    if '--' not in args:
        print("No intent file provided.")
        sys.exit(1)
        
    intent_idx = args.index('--') + 1
    intent_path = args[intent_idx]
    out_dir = args[intent_idx + 1]
    
    with open(intent_path, 'r') as f:
        intent = json.load(f)
        
    clear_scene()
    
    asset_intent = intent.get('asset', {})
    generator = asset_intent.get('generator')
    
    if generator == 'create_bottle':
        create_luxury_bottle()
    elif generator == 'create_ice_cream':
        create_ice_cream()
    else:
        if intent.get('type') == 'bottle':
            create_luxury_bottle()
        else:
            bpy.ops.mesh.primitive_cube_add(size=1)
        
    out_path = os.path.join(out_dir, "asset.glb")
    export_glb(out_path)
    write_manifest(out_dir)

if __name__ == "__main__":
    main()
