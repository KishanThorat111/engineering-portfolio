# Site and water. Mist bands use distance-separated silhouettes for depth.
group('10 | Tidal basin')
wet=texture(mat('Wet basalt paving','#343947',.4,.233),'#21242a','#525359',(1.45,1.35,4),.17,.003)
water=mat('Tidal pool | ripples','#272f3b',.49,.122)
nt=water.node_tree;bs=nt.nodes['Principled BSDF']
bs.inputs['Coat Weight'].default_value=.45;bs.inputs['Coat Roughness'].default_value=.093
co=node(nt,'ShaderNodeTexCoord',-1190,0)
mp=node(nt,'ShaderNodeVectorMath',-1040,-30);mp.operation='MULTIPLY';mp.inputs[1].default_value=(1.156,5,1)
nz=node(nt,'ShaderNodeTexNoise',-837,0);nz.inputs['Detail'].default_value=4;nz.inputs['Scale'].default_value=1.7
link(nt,co,'Object',mp,0);link(nt,mp,0,nz,0)
bum=node(nt,'ShaderNodeBump',-300,0);bum.inputs['Distance'].default_value=.019;bum.inputs['Strength'].default_value=.446
link(nt,nz,0,bum,'Height');link(nt,bum,0,bs,'Normal');link(nt,bum,0,bs,'Coat Normal')
box((0,0,-1.98),(470,470,.3),water)
box((0,0,-1.236),(23.38,14.59,1.38),stone,.028)
for j in range(9):
    z=-.06-j*.197
    w=23.88+j*.84
    y=-7.267-j*.615
    box((0,y,z-.158),(w,.756,.303),wet,.014)
    if j%3==1:edge(0,y-.383,z-.101,w-.18,.024,.029,lamp)
    for side in (-1,1):
        x=side*(11.61+j*.42)
        box((x,-.12-j*.284,z-.17),(.56,14.63+j*.554,.33),wet,.012)
for k in range(93):
    x=-9.33-k*1.38
    box((x,-5.267,-1.218),(1.367,3.45,1.348),wet,.011)
    if k%6==2:box((x,-7,-.806),(.213,.033,.069),lamp)
for x in (-9.3,-4,0,5,10):
    light((x,-6.942,3.477),(x,-7.39,0),99,4,(1,.55,.3),1)
walker(-4.78,-6.534,-.02,.15,1.811,0)
walker(-18.098,-5.54,-.544,.16,1.695,1)
# Distant ridges, carved with fractal ridgeline displacement and recessive colour
from mathutils import noise as cnoise
def unlit(name,color,gain):
    m=mat(name,color)
    t=m.node_tree;em=node(t,'ShaderNodeEmission',-20,180)
    em.inputs[0].default_value=rgba(color);em.inputs[1].default_value=gain
    link(t,em,0,t.nodes['Material Output'],0)
    return m
for j,(radius,hgt,col,veil) in enumerate([(161,16,'#655b6d','#ac7564'),(119,10.9,'#414259','#895f64'),(90,6.1,'#132031','#5a5668'),(68,2.43,'#111929','#58667b')]):
    vs=[];fs=[];N=1450
    ma=unlit('Range %d'%j,col,.699)
    t=ma.node_tree;co=node(t,'ShaderNodeTexCoord',-1360,0)
    mp=node(t,'ShaderNodeVectorMath',-1190,0);mp.operation='MULTIPLY';mp.inputs[1].default_value=(.052,.052,.23)
    nz=node(t,'ShaderNodeTexNoise',-938,0);nz.inputs['Scale'].default_value=2.7;nz.inputs['Detail'].default_value=7;nz.inputs['Roughness'].default_value=.64
    link(t,co,'Object',mp,0);link(t,mp,0,nz,0)
    z=node(t,'ShaderNodeSeparateXYZ',-1010,-330);link(t,co,'Object',z,0)
    field=node(t,'ShaderNodeMath',-781,-306);field.operation='MULTIPLY_ADD'
    link(t,z,2,field,0);field.inputs[1].default_value=-.88/(hgt+.8)
    field.inputs[2].default_value=[.64,.58,.47,.141][j]
    drift=node(t,'ShaderNodeMath',-542,-224);drift.operation='MULTIPLY_ADD'
    link(t,nz,0,drift,0);drift.inputs[1].default_value=.661;link(t,field,0,drift,2)
    fog=node(t,'ShaderNodeValToRGB',-308,0)
    fog.color_ramp.elements[0].color=rgba(col);fog.color_ramp.elements[1].color=rgba(veil)
    fog.color_ramp.interpolation='EASE'
    link(t,drift,0,fog,0);link(t,fog,0,t.nodes['Emission'],0)
    for i in range(N+1):
        a=i/N*2.95-2.12
        nv=abs(cnoise.fractal(Vector((a*4.2,j*6.01,9)),.72,2.24,8))
        h=hgt*(.336+.20*cos(a*8.5+j)+.445*nv)*(.99-.34*math.exp(-((a+1.06)*6)**2))-1.27
        h+=.17*cnoise.fractal(Vector((a*62,j*3.11,27)),.78,2.16,6)
        for z in [-2.9,h]:vs.append((sin(a)*radius,cos(a)*radius,z))
        n=i*2
        if i:fs.append((n-2,n,n+1,n-1))
    geo(vs,fs,ma)
