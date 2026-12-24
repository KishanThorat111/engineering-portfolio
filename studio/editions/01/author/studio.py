"""Night shift | art direction study. Run in Blender 5.3 background mode."""
import bpy, math, sys, random, os, time, json, argparse
from pathlib import Path
from math import pi, sin, cos, radians, sqrt, atan2
from mathutils import Vector, Matrix, Euler
from collections import defaultdict
BASE=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--shots',default='hero,section,mobile,detail')
parser.add_argument('--samples',default=12,type=int)
parser.add_argument('--size',default=1100,type=int)
parser.add_argument('--tag',default='test')
parser.add_argument('--save',action='store_true')
parser.add_argument('--final',action='store_true')
opt=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
(BASE / ('review' if opt.final else 'studies')).mkdir(exist_ok=True)
if opt.save:
    (BASE/'scene').mkdir(exist_ok=True)
def include(script):
    src=BASE/'author'/(script+'.py')
    exec(compile(src.read_text(encoding='utf-8-sig'),str(src),'exec'),globals())
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
pref=bpy.context.preferences.addons['cycles'].preferences
pref.compute_device_type='OPTIX'
pref.refresh_devices()
for d in pref.devices:
    d.use=d.type=='OPTIX' and '5060' in d.name
assert any(d.use for d in pref.devices), 'RTX 5060 OptiX missing'
print('Cycles / OptiX',[(d.name,d.type) for d in pref.devices if d.use],flush=True)
sc.cycles.device='GPU'
sc.cycles.samples=opt.samples
sc.cycles.use_adaptive_sampling=True
sc.cycles.adaptive_threshold=.012 if opt.final else .055
sc.cycles.adaptive_min_samples=8 if opt.final else 2
sc.cycles.use_denoising=True
sc.cycles.denoiser='OPENIMAGEDENOISE'
sc.cycles.max_bounces=7
sc.cycles.diffuse_bounces=3
sc.cycles.glossy_bounces=3
sc.cycles.transmission_bounces=6
sc.cycles.transparent_max_bounces=10
sc.cycles.sample_clamp_indirect=4
sc.cycles.blur_glossy=0.6
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGB'
sc.render.image_settings.color_depth='8'
sc.render.image_settings.compression=20
sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=.15
sc.render.film_transparent=False
bpy.context.preferences.filepaths.save_version=0
def rgba(col):
    if type(col)!=str:return tuple(col[:3])+(1.,)
    return tuple(((int(col[i:i+2],16)/255+.055)/1.055)**2.4 for i in (1,3,5))+(1.,)
def node(nt,kind,x=0,y=0):
    v=nt.nodes.new(kind);v.location=(x,y);return v
def link(nt,a,x,b,y):
    nt.links.new(a.outputs[x],b.inputs[y])
def mat(name,col,metal=0,rough=.45,emit=0):
    m=bpy.data.materials.get(name)
    if m:return m
    m=bpy.data.materials.new(name);m.use_nodes=True
    m.diffuse_color=rgba(col)
    bs=m.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',rgba(col)),('Metallic',metal),('Roughness',rough),('Emission Color',rgba(col)),('Emission Strength',emit)]:
        bs.inputs[k].default_value=v
    return m
def texture(m,col1,col2,scale,strength,depth):
    t=m.node_tree;b=t.nodes['Principled BSDF']
    tex=node(t,'ShaderNodeTexCoord',-1130,0)
    mp=node(t,'ShaderNodeVectorMath',-950,0);mp.operation='MULTIPLY';mp.inputs[1].default_value=scale
    nz=node(t,'ShaderNodeTexNoise',-735,0);nz.inputs['Scale'].default_value=1;nz.inputs['Detail'].default_value=3
    link(t,tex,'Object',mp,0);link(t,mp,0,nz,0)
    ramp=node(t,'ShaderNodeValToRGB',-475,250);r=ramp.color_ramp
    r.elements[0].color=rgba(col1);r.elements[1].color=rgba(col2);r.elements[0].position=.24;r.elements[1].position=.77
    link(t,nz,0,ramp,0);link(t,ramp,0,b,'Base Color')
    bump=node(t,'ShaderNodeBump',-265,-160)
    bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=depth
    link(t,nz,0,bump,'Height');link(t,bump,0,b,'Normal')
    return m
def glazing(name,col,ratio,rough):
    m=mat(name,col,.15,rough)
    t=m.node_tree;pr=t.nodes['Principled BSDF']
    tr=node(t,'ShaderNodeBsdfTransparent',-180,355);tr.inputs[0].default_value=rgba('#f3faff')
    mix=node(t,'ShaderNodeMixShader',260,160);mix.inputs[0].default_value=ratio
    link(t,tr,0,mix,1);link(t,pr,0,mix,2);link(t,mix,0,t.nodes['Material Output'],0)
    return m
def group(name,loc=(0,0,0),rot=(0,0,0),lift=0,slide=(0,0),scale=1):
    global root,coll
    coll=bpy.data.collections.new(name);sc.collection.children.link(coll)
    root=bpy.data.objects.new(name,None);coll.objects.link(root);root.location=loc;root.rotation_euler=rot
    root.scale=(scale,)*3
    groups.append((root,Vector(loc),Vector((slide[0],slide[1],lift))))
    return root
groups=[]
batch=defaultdict(lambda:[[],[]])
def geo(verts,faces,material,bevel=0,smooth=False):
    v,f=batch[(root,coll,material,bevel,smooth)]
    k=len(v);v.extend(verts);f.extend(tuple(k+j for j in p) for p in faces)
bf=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def box(pos,size,material,bevel=0,rot=0):
    x,y,z=[a*.5 for a in size]
    v=[(i,j,k) for k in (-z,z) for i,j in ((-x,-y),(x,-y),(x,y),(-x,y))]
    if rot:
        m=Euler(rot if hasattr(rot,'__len__') else (0,0,rot)).to_matrix()
        v=[m@Vector(a) for a in v]
    geo([(a+pos[0],b+pos[1],c+pos[2]) for a,b,c in v],bf,material,bevel)
def between(n,cap=True):
    f=[(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)]
    if cap:f.extend([tuple(reversed(range(n))),tuple(range(n,n*2))])
    return f
def cyl(a,b,r,material,n=12):
    a=Vector(a);b=Vector(b);d=(b-a).normalized()
    u=d.orthogonal().normalized()*r;v=d.cross(u)
    vs=[p+u*cos(i*2*pi/n)+v*sin(i*2*pi/n) for p in (a,b) for i in range(n)]
    geo(vs,between(n),material,0,True)
def ball(pos,scale,material):
    if isinstance(scale,(float,int)):scale=(scale,)*3
    vs=[];fs=[];n=16
    for i in range(9):
        a=(i/8-.5)*pi
        for j in range(n):
            u=2*pi*j/n
            vs.append((pos[0]+scale[0]*cos(u)*cos(a),pos[1]+scale[1]*sin(u)*cos(a),pos[2]+scale[2]*sin(a)))
            k=i*n+j;l=i*n+(j+1)%n
            if i<8:fs.append((k,l,l+n,k+n))
    geo(vs,fs,material,0,True)
def outline(x,y,r,N=14):
    return [(a*(x*.5-r)+r*cos(t),b*(y*.5-r)+r*sin(t)) for i,(a,b) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))) for t in [(i+j/N)*pi/2 for j in range(N+1)]]
def rr(pos,size,rad,material,bevel=0):
    path=outline(size[0],size[1],rad,20 if rad>.5 else 7)
    geo([(pos[0]+x,pos[1]+y,pos[2]+z) for z in (-size[2]/2,size[2]/2) for x,y in path],between(len(path)),material,bevel)
def rim(pos,size,rad,w,material,bevel=0):
    x,y,z=size; ext=outline(x,y,rad,24);inside=outline(x-2*w,y-2*w,rad-w,24)
    n=len(ext)
    vs=[(pos[0]+u,pos[1]+v,pos[2]+h) for h,p in [(-z/2,ext),(z/2,ext),(z/2,inside),(-z/2,inside)] for u,v in p]
    fs=[(j*n+i,j*n+(i+1)%n,(j+1)%4*n+(i+1)%n,(j+1)%4*n+i) for i in range(n) for j in range(4)]
    geo(vs,fs,material,bevel)
def make_meshes():
    for (parent,collection,material,bv,smooth),(v,f) in batch.items():
        if not f:continue
        mesh=bpy.data.meshes.new(material.name);mesh.from_pydata(v,[],f);mesh.update()
        ob=bpy.data.objects.new(material.name,mesh);collection.objects.link(ob);ob.parent=parent
        mesh.materials.append(material)
        if smooth:
            mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
            mesh.set_sharp_from_angle(angle=radians(48))
        if bv>0:
            mod=ob.modifiers.new('Rolled arris','BEVEL')
            mod.width=bv;mod.segments=3 if bv>=.012 else 2;mod.limit_method='ANGLE';mod.angle_limit=radians(25)
            mod.harden_normals=True
            m=ob.modifiers.new('Plane normals','WEIGHTED_NORMAL');m.keep_sharp=True
    batch.clear()
def light(pos,target,watts,size,color=(1,.72,.5),sy=None):
    la=bpy.data.lights.new('Softbox','AREA');la.energy=watts;la.color=color
    la.shape='RECTANGLE' if sy else 'DISK';la.size=size
    if sy:la.size_y=sy
    ob=bpy.data.objects.new('Softbox',la);coll.objects.link(ob);ob.parent=root;ob.location=pos
    ob.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
def label(text,pos,size,material,rot=(pi/2,0,0),space=1.1):
    ft=bpy.data.curves.new(text,'FONT');ft.body=text;ft.size=size;ft.align_x='CENTER';ft.align_y='CENTER'
    ft.extrude=.008;ft.bevel_depth=.002;ft.bevel_resolution=2;ft.space_character=space
    ob=bpy.data.objects.new(text,ft);coll.objects.link(ob);ob.location=pos;ob.rotation_euler=rot;ob.parent=root
    ft.materials.append(material)
    bpy.context.view_layer.objects.active=ob;ob.select_set(True)
    bpy.ops.object.convert(target='MESH');ob.select_set(False)
def conduit(path,r,material,n=10):
    # Swept round section with continuous elbows
    p=[Vector(a) for a in path];verts=[];f=[]
    for i,pt in enumerate(p):
        d=(p[min(len(p)-1,i+1)]-p[max(0,i-1)]).normalized()
        if i==0:u=d.orthogonal().normalized()
        u=(u-u.dot(d)*d).normalized();v=d.cross(u)
        for j in range(n):
            t=2*pi*j/n;verts.append(pt+(u*cos(t)+v*sin(t))*r)
            a=i*n+j;b=i*n+(j+1)%n
            if i:f.append((a-n,b-n,b,a))
    geo(verts,f,material,0,True)
def finish():
    make_meshes()
    dg=bpy.context.evaluated_depsgraph_get()
    stats=defaultdict(int)
    for ob in sc.objects:
        if ob.type!='MESH':continue
        mesh=ob.evaluated_get(dg).data
        stats[ob.parent.name]+=sum(len(p.vertices)-2 for p in mesh.polygons)
    print('TRIANGLES',sum(stats.values()),dict(stats),flush=True)
    return {'triangles':sum(stats.values()),'parts':dict(stats),'objects':len(sc.objects)}
for lib in ['garden','interiors','cafe']:
    if (BASE/'author'/(lib+'.py')).exists():include(lib)
include('world')
include('photography')
