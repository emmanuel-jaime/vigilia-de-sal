"""Regenera Vigilia.blend con las mallas de index.html.

Uso (requiere Node.js y Blender 4.3 o posterior):
    blender -b --factory-startup -P exportar_blend.py

Reemplaza el archivo entero: guardá aparte cualquier cambio hecho a mano.
"""
import json
import os
import subprocess

import bpy

BASE = os.path.dirname(os.path.abspath(__file__))
JS = r"""
const src=require('fs').readFileSync(process.argv[1],'utf8').split('<script>')[1].split('const $=')[0]
const {classes,levels,model,GLOW}=new Function(src+';return {classes,levels,model,GLOW}')()
console.log(JSON.stringify({glow:[...GLOW],figuras:[
 ...classes.map((c,i)=>[c[0],i,0,model(i,false,0)]),
 ...levels.map((v,i)=>[v[1],i%5,1+(i/5|0),model(0,true,i)])]}))
"""


def material(color, glow):
    if color in bpy.data.materials:
        return bpy.data.materials[color]
    channels = [int(color[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    linear = [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in channels] + [1]
    mat = bpy.data.materials.new(color)
    mat.diffuse_color = linear
    mat.use_nodes = True
    shader = mat.node_tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = linear
    shader.inputs['Roughness'].default_value = .8
    if color in glow:
        shader.inputs['Emission Color'].default_value = linear
        shader.inputs['Emission Strength'].default_value = 3
    return mat


out = subprocess.run(['node', '-e', JS, os.path.join(BASE, 'index.html')],
                     check=True, capture_output=True).stdout
data = json.loads(out.decode('utf-8'))
bpy.ops.wm.read_factory_settings(use_empty=True)
for name, column, row, faces in data['figuras']:
    vertices, polygons, colors = [], [], []
    for color, points in faces:
        polygons.append(range(len(vertices), len(vertices) + len(points)))
        vertices += [(x, -z, y) for x, y, z in points]
        colors.append(color)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], polygons)
    slots = {}
    for polygon, color in zip(mesh.polygons, colors):
        if color not in slots:
            slots[color] = len(slots)
            mesh.materials.append(material(color, data['glow']))
        polygon.material_index = slots[color]
    figure = bpy.data.objects.new(name, mesh)
    figure.location = (column * 3 - 6, row * 4 - 4, 0)
    bpy.context.scene.collection.objects.link(figure)

bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BASE, 'Vigilia.blend'), compress=True)
