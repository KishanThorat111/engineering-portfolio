group('90 | Softboxes')
light((-17,-12,22),(1,0,7),3740,10,(1,.625,.376),17)
light((22,-5,23),(3,0,6),3500,14,(.45,.639,1),16)
light((4,-23,10),(3,-5,5),438,12,(.71,.822,1),6)
light((1,12,21),(0,0,10),2910,14,(.85,.924,1),9)
light((-12,-6,3),(-4,-5,8),276,6,(1,.5,.295),3)
light((-31,2,5.4),(-3,-6,2.29),685,8,(1,.389,.213),2.2)
coll.objects[-1].visible_glossy=False
# Retractable bearing pins register each exposed surface.
group('80 | Datums',(0,0,145),lift=-145)
for x in (-8.29,7.85):
    for y in (-4.36,4.3):
        for z1,z2 in ((.42,2.548),(7.64,10.27),(16.37,19.91)):
            cyl((x,y,z1),(x,y,z2),.052,al,20)
            for z in (z1,z2-.24):
                cyl((x,y,z),(x,y,z+.244),.110,cu,18)
                cyl((x,y,z),(x,y,z+.067),.167,brass,18)
                cyl((x,y,z+.149),(x,y,z+.176),.116,lamp,18)
# Jacketed optical guides pass from the slab into the shutter race.
for side in (-1,1):
    for index in range(7):
        off=(index-3)*.117
        start=(3.25+off,-6.27,-.48) if side<0 else (10.76,2.64+off,-.49)
        end=(5.13+off,-10.14,-4.14) if side<0 else (15.35+off,2.86,-4.14)
        trace=[]
        for k in range(39):
            f=k/38
            s=f*f*(3-2*f)
            trace.append((start[0]+(end[0]-start[0])*s+off*sin(f*pi),
                          start[1]+(end[1]-start[1])*s+sin(f*pi)*side,
                          start[2]+(end[2]-start[2])*f))
        conduit(trace,.051,[cu,al,bronze,strip,bronze,al,cu][index],8)
        if index==3:
            box(start,(1.31,.78,.21),iron,.026)
            box(end,(1.24,.63,.22),iron,.026)
light((23,9,14),(8,1,9),2510,4,(.6,.738,1),13)
world=bpy.data.worlds.new('Sound | civil twilight')
sc.world=world;world.use_nodes=True
t=world.node_tree
def colors(n,pairs):
    r=n.color_ramp
    r.elements[0].position=pairs[0][0];r.elements[0].color=rgba(pairs[0][1])
    r.elements[1].position=pairs[-1][0];r.elements[1].color=rgba(pairs[-1][1])
    for at,c in pairs[1:-1]:r.elements.new(at).color=rgba(c)
    r.interpolation='B_SPLINE'
co=node(t,'ShaderNodeTexCoord',-1560,0)
sp=node(t,'ShaderNodeSeparateXYZ',-1340,170);link(t,co,'Normal',sp,0)
mp=node(t,'ShaderNodeVectorMath',-1360,-122);mp.operation='MULTIPLY';mp.inputs[1].default_value=(4,4,23)
nz=node(t,'ShaderNodeTexNoise',-1080,-200);nz.inputs['Scale'].default_value=1.7;nz.inputs['Detail'].default_value=7
link(t,co,'Normal',mp,0);link(t,mp,0,nz,0)
s=node(t,'ShaderNodeMath',-850,210);s.operation='MULTIPLY_ADD'
link(t,sp,2,s,0);s.inputs[1].default_value=-1.6;s.inputs[2].default_value=.051
no=node(t,'ShaderNodeMath',-668,-60);no.operation='MULTIPLY_ADD';link(t,nz,0,no,0);no.inputs[1].default_value=.207;link(t,s,0,no,2)
ramp=node(t,'ShaderNodeValToRGB',-462,95)
colors(ramp,[(0,'#465366'),(.138,'#fcdb9d'),(.218,'#ffad76'),(.308,'#74697b'),(.47,'#303e56'),(.8,'#121d30'),(1,'#0e1a2b')])
link(t,no,0,ramp,0)
# Broad aureole at grazing incidence. Kept analytic for the real-time counterpart.
halo=node(t,'ShaderNodeVectorMath',-710,440);halo.operation='DISTANCE';halo.inputs[1].default_value=(.8792,-.4738,-.047)
link(t,co,'Normal',halo,0)
rf=node(t,'ShaderNodeValToRGB',-484,475)
colors(rf,[(0,(19,10,4)),(.008,(16,10,4)),(.009,(2.4,.78,.253)),(.021,(1.31,.42,.127)),(.052,(.436,.109,.035)),(.129,(.055,.014,.007)),(.203,(.008,.002,.001)),(.29,(0,0,0))])
rf.color_ramp.interpolation='EASE'
link(t,halo,'Value',rf,0)
sumsky=node(t,'ShaderNodeVectorMath',-282,214);sumsky.operation='ADD'
link(t,rf,0,sumsky,0);link(t,ramp,0,sumsky,1)
sky=node(t,'ShaderNodeBackground',-130,75);link(t,sumsky,0,sky,0);sky.inputs[1].default_value=.81
# The cutaway occupies a separate inspection light field.
d=node(t,'ShaderNodeVectorMath',-805,-442);d.operation='DISTANCE';d.inputs[1].default_value=(.696,.55,0);link(t,co,'Window',d,0)
r=node(t,'ShaderNodeValToRGB',-515,-480);colors(r,[(0,'#58657a'),(.51,'#232933'),(.92,'#0b0d11')]);link(t,d,'Value',r,0)
inspection=node(t,'ShaderNodeBackground',-110,-369);link(t,r,0,inspection,0)
sw=node(t,'ShaderNodeMixShader',300,0);link(t,sky,0,sw,1);link(t,inspection,0,sw,2);link(t,sw,0,t.nodes['World Output'],0)
# Delicate diffusion around practical lights, in linear scene space
comp=bpy.data.node_groups.new('Lens | highlight diffusion','CompositorNodeTree')
sc.compositing_node_group=comp
comp.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
rl=node(comp,'CompositorNodeRLayers',-360,0)
glow=node(comp,'CompositorNodeGlare',0,0)
glow.inputs['Type'].default_value='Fog Glow'
glow.inputs['Quality'].default_value='High'
glow.inputs['Threshold'].default_value=1.28
glow.inputs['Strength'].default_value=.24
glow.inputs['Size'].default_value=.46
out=node(comp,'NodeGroupOutput',360,0)
link(comp,rl,'Image',glow,'Image');link(comp,glow,'Image',out,'Image')
def cam(name,center,az,pitch,width,offset=0,up=0,lens=75):
    cd=bpy.data.cameras.new(name);ob=bpy.data.objects.new(name,cd);coll.objects.link(ob)
    cd.lens=lens;cd.sensor_fit='HORIZONTAL';cd.clip_end=625;cd.clip_start=.05
    a=radians(az);p=radians(pitch)
    dr=Vector((sin(a)*cos(p),-cos(a)*cos(p),sin(p)))
    ob.rotation_euler=(-dr).to_track_quat('-Z','Y').to_euler()
    ob.location=Vector(center)+dr*width*lens/36
    cd.shift_x=-offset;cd.shift_y=-up

    cd.dof.use_dof=False
    return ob
shots={
'hero':(cam('01 | Shore',(0,0,5.26),39.5,-4.92,47.64,.23,-.021,30.6),3840,2160,0),
'section':(cam('02 | Shutter',(6.9,-2.4,4.06),26,26,51.8,.005,0,71),3200,3200,1),
'mobile':(cam('03 | Approach',(0,0,5.34),33,-6.45,26.7,.044,-.079,41),1080,1920,0),
'detail':(cam('04 | Aperture',(4,-6.3,7.79),44,-15,6,0,0,63),2360,1620,0),
'angle':(cam('05 | South',(0,0,5.35),40,-5.3,48,.226,-.025,30),1680,945,0)}
review_keys=('hero','section','mobile')
if opt.save:
    for k in tuple(shots):
        if k not in review_keys and k not in opt.shots.split(','):
            c=shots.pop(k)[0]
            bpy.data.objects.remove(c,do_unlink=True)
    for k in review_keys:
        c,w,h,_=shots[k]
        c['Output pixels']=f'{w} x {h}'
    sc.name='Breakwater | Clinical operations'
    sc['Frames']='1 Desktop 3840 x 2160  /  2 Section 3200 x 3200  /  3 Mobile 1080 x 1920'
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

        if ob.name.startswith('10 |'):ob.location.z+=165*explode
        if ob.name.startswith(('21 |','22 |')):ob.location.z-=140*(1-explode)
    sw.inputs[0].default_value=explode
    sc.camera=c;sc.render.resolution_x=w;sc.render.resolution_y=h
    if not opt.final:
        scale=opt.size/max(w,h);sc.render.resolution_x=int(w*scale);sc.render.resolution_y=int(h*scale)
    bpy.context.view_layer.update()
if opt.save:
    for fr,key in enumerate(review_keys,1):
        pose(key)
        sc.timeline_markers.new(key,frame=fr).camera=sc.camera
        sw.inputs[0].keyframe_insert(data_path='default_value',frame=fr)
        for ob,l,d in groups:
            ob.keyframe_insert(data_path='location',frame=fr)
    sc.frame_start=1;sc.frame_end=3;sc.frame_set(1);pose('hero')
    sc.render.filepath='//../review/'
    bpy.ops.wm.save_as_mainfile(filepath=str(BASE/'scene'/'Breakwater.blend'),compress=True)
    (BASE/'scene'/'geometry.json').write_text(json.dumps(stats,indent=2))
for key in opt.shots.split(','):
    if opt.save:sc.frame_set(list(shots.keys()).index(key)+1)
    pose(key)
    sc.render.filepath=str((BASE/'review'/(key+'.png')) if opt.final else BASE/'studies'/(opt.tag+'-'+key+'.png'))
    print('SHOT',key,sc.render.filepath,flush=True)
    bpy.ops.render.render(write_still=True)
