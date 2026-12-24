# Section-only inspection rig and mechanical registers.
group('80 | Section guides',(0,0,120),lift=-120)
for x in (-4.26,4.26):
    for y in (-1.96,1.96):
        for z,end_z in ((.37,2.25),(5.81,7.71),(11.26,13.04)):
            cyl((x,y,z),(x,y,end_z),.044,al,16)
            for p,h in ((z,.35),(end_z-.24,.24)):
                cyl((x,y,p),(x,y,p+h),.091,cu,20)
                cyl((x,y,p),(x,y,p+.08),.128,brass,20)
for x in (-5.05,0,5.05):
    light((x,-.8,-.69),(x,0,-4),162,4,(1,.768,.546),3.38)
    light((x+4,-3.7,-4.19),(x+5,-4.25,-6.79),128,4,(.53,.696,1),3.2)
light((11,-8,2),(5,-4,-3.1),942,6,(.79,.89,1),4)
group('90 | Set lighting')
light((5,-6,19),(0,0,2),144,12,(.68,.74,1),9)
light((10,-2,10),(4,-2,5),424,1.9,(1,.775,.586),5)
light((-6,-7,6),(0,-3,4),101,2,(.81,.867,1),5.5)
light((13,10,11),(0,0,3),1800,11,(.48,.61,1),4)
light((-9,4,13),(0,1,3),2300,7,(.41,.60,1),4)
light((-8,-10,4),(0,0,3),250,10,(.46,.63,1),3)
light((13,-3,-2),(0,0,-2),360,10,(.72,.81,1),2)
light((2,-8,1),(0,-3,3),68,8,(1,.46,.23),1.5)
light((-3,8,17),(0,10,7),620,6,(1,.42,.12),2)
world=bpy.data.worlds.new('Blue hour | cyc')
sc.world=world;world.use_nodes=True
t=world.node_tree
bg=t.nodes['Background'];bg.inputs['Color'].default_value=rgba('#7186a5');bg.inputs[1].default_value=.18
# A controlled dark blue horizon for the type-safe area
tex=node(t,'ShaderNodeTexCoord',-1100,0)
dist=node(t,'ShaderNodeVectorMath',-890,0);dist.operation='DISTANCE';dist.inputs[1].default_value=(.711,.547,0)
link(t,tex,'Window',dist,0)
ramp=node(t,'ShaderNodeValToRGB',-600,-100);r=ramp.color_ramp;r.elements[0].color=rgba('#537489');r.elements[1].color=rgba('#090e15');r.elements[1].position=.77
r.elements.new(.393).color=rgba('#1a2c3d');r.interpolation='B_SPLINE'
link(t,dist,'Value',ramp,0)
env=node(t,'ShaderNodeBackground',-160,160);link(t,ramp,'Color',env,'Color')
lp=node(t,'ShaderNodeLightPath',-200,-300)
mix=node(t,'ShaderNodeMixShader',200,120);link(t,lp,'Is Camera Ray',mix,0);link(t,bg,0,mix,1);link(t,env,0,mix,2);link(t,mix,0,t.nodes['World Output'],0)
# Delicate diffusion around practical lights, in linear scene space
comp=bpy.data.node_groups.new('Lens | highlight diffusion','CompositorNodeTree')
sc.compositing_node_group=comp
comp.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
rl=node(comp,'CompositorNodeRLayers',-360,0)
glow=node(comp,'CompositorNodeGlare',0,0)
glow.inputs['Type'].default_value='Fog Glow'
glow.inputs['Quality'].default_value='High'
glow.inputs['Threshold'].default_value=1.28
glow.inputs['Strength'].default_value=.34
glow.inputs['Size'].default_value=.46
out=node(comp,'NodeGroupOutput',360,0)
link(comp,rl,'Image',glow,'Image');link(comp,glow,'Image',out,'Image')
def cam(name,center,az,pitch,width,offset=0,up=0,lens=75):
    cd=bpy.data.cameras.new(name);ob=bpy.data.objects.new(name,cd);coll.objects.link(ob)
    cd.lens=lens;cd.sensor_fit='HORIZONTAL';cd.clip_end=350;cd.clip_start=.05
    a=radians(az);p=radians(pitch)
    dr=Vector((sin(a)*cos(p),-cos(a)*cos(p),sin(p)))
    ob.rotation_euler=(-dr).to_track_quat('-Z','Y').to_euler()
    ob.location=Vector(center)+dr*width*lens/36
    cd.shift_x=-offset;cd.shift_y=-up
    cd.dof.use_dof=True;cd.dof.focus_distance=width*lens/36-4.6
    cd.dof.aperture_fstop=.108
    cd.dof.aperture_blades=8
    if name.startswith('02'):cd.dof.use_dof=False
    if name.startswith('04'):
        cd.dof.focus_distance=width*lens/36-.37
        cd.dof.aperture_fstop=2.4
    return ob
shots={
'hero':(cam('01 | Desktop',(0,2,3.27),45,18,37.8,.155,0,79),3840,2160,0),
'section':(cam('02 | Exploded',(4.03,-2.05,1.86),34,24,32.1,0,0,135),3200,3200,1),
'mobile':(cam('03 | Portrait',(0,2,3.1),50,22.5,21.2,.012,-.056,76),1080,1920,0),
'detail':(cam('04 | Detail',(4.31,-2.68,6.455),46,-12,5.08,0,0,97),2880,2025,0),
'corner2':(cam('04 | Seam',(4.84,-2.67,6.38),23,-11,3.78,0,0,97),2560,1800,0),
'corner3':(cam('04 | Upper',(4.49,-2.68,5.85),60,-13,5.79,0,0,97),2560,1800,0),
'crop':(cam('04 | Cornice',(4.19,-2.57,3.73),49,17,4.17,0,0,95),2560,1800,0),
'canopy':(cam('04 | Canopy',(-2.32,-2.74,2.61),49,-7,4.67,0,0,92),2560,1800,0),
'angle':(cam('05 | Angle',(0,2,3.35),48,15.5,39.4,.128,0,62),1366,768,0),
'corner':(cam('06 | Corner',(0,0,2),33,25,36,.19,0,74),1366,768,0)}
review_keys=('hero','section','mobile','detail')
if opt.save:
    for k in tuple(shots):
        if k not in review_keys and k not in opt.shots.split(','):
            c=shots.pop(k)[0]
            bpy.data.objects.remove(c,do_unlink=True)
    for k in review_keys:
        c,w,h,_=shots[k]
        c['Output pixels']=f'{w} x {h}'
    sc.name='Night Shift | Clinical operations'
    sc['Frames']='1 Desktop 3840 x 2160  /  2 Section 3200 x 3200  /  3 Mobile 1080 x 1920  /  4 Detail 2880 x 2025'
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.overlay.show_overlays=False
                space.shading.color_type='MATERIAL'
                space.region_3d.view_perspective='CAMERA'
                space.region_3d.view_camera_zoom=10
stats=finish()
def pose(k):
    c,w,h,explode=shots[k]
    for ob,l,d in groups:
        ob.location=l+d*explode
        if ob.name.startswith(('10 |','70 |')):ob.location.z+=explode*120
    sc.camera=c;sc.render.resolution_x=w;sc.render.resolution_y=h
    if not opt.final:
        scale=opt.size/max(w,h);sc.render.resolution_x=int(w*scale);sc.render.resolution_y=int(h*scale)
    bpy.context.view_layer.update()
if opt.save:
    for key,fr in [('hero',1),('section',2),('mobile',3),('detail',4)]:
        pose(key)
        sc.timeline_markers.new(key,frame=fr).camera=sc.camera
        for ob,l,d in groups:
            if d.length or ob.name.startswith(('10 |','70 |')):ob.keyframe_insert(data_path='location',frame=fr)
    sc.frame_start=1;sc.frame_end=4;sc.frame_set(1);pose('hero')
    sc.render.filepath='//../review/'
    bpy.ops.wm.save_as_mainfile(filepath=str(BASE/'scene'/'Night-Shift.blend'),compress=True)
    (BASE/'scene'/'geometry.json').write_text(json.dumps(stats,indent=2))
for key in opt.shots.split(','):
    if opt.save:sc.frame_set(list(shots.keys()).index(key)+1)
    pose(key)
    sc.render.filepath=str((BASE/'review'/(key+'.png')) if opt.final else BASE/'studies'/(opt.tag+'-'+key+'.png'))
    print('SHOT',key,sc.render.filepath,flush=True)
    bpy.ops.render.render(write_still=True)
