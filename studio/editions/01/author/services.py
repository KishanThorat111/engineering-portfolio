# Central demonstration. Physical exploded strata are visual keys to the
# public demo's logical layers. They are not depictions of customer hardware.
group('21 | Control plane',lift=-2.08,slide=(4.75,-2.38))
rr((0,0,-1.75),(15.55,9.92,.215),1.41,ink,.027)
rim((0,0,-1.647),(15.56,9.93,.115),1.41,.171,al,.017)
rim((0,0,-1.585),(15.45,9.77,.052),1.38,.056,brass,.007)
rr((0,0,-1.63),(15.15,9.43,.047),1.28,pat,.013)
# Machine rails, insulators and captive bolts
for y in (-4.07,4.07):
    box((0,y,-1.51),(13.8,.135,.185),al,.02)
    for i in range(-5,6):
        x=i*1.23
        cyl((x,y,-1.41),(x,y,-1.349),.073,gasket,18)
        cyl((x,y,-1.363),(x,y,-1.327),.058,brass,6)
for s in (-1,1):
    for q in range(4):
        x=s*(6.51+q*.152)
        conduit([(x,y,-1.431) for y in [-3.97,4]],.051,cu)
    for p in range(-3,4):
        y=p*1.012
        box((s*7.17,y,-1.27),(.349,.748,.65),iron,.033)
        for k in range(5):box((s*7.357,y-.23+.113*k,-1.25),(.047,.045,.41),al,.005)
        box((s*7.398,y,-1.015),(.04,.57,.031),strip,.005)
    for y in (-3.3,0,3.3):
        x=s*6.76
        box((x,y,-1.308),(.75,.098,.09),al,.015)
# Interconnect paths with a fanned bus to each module
for i in range(-9,10):
    x=i*.69
    for y in (-1,1):
        for k in (-1,1):
            path=[(x+.088*k,.09*y,-1.5),(x+.088*k,.32*y,-1.5),(x+.088*k+.18,.502*y,-1.5),(x+.088*k+.18,1.89*y,-1.5)]
            conduit(path,.024,brass,8)
for x in (-4.1,0,4.1):
    for sy in (-1,1):
        y=2.32*sy
        rr((x,y,-1.42),(3.85,2.79,.31),.185,iron,.027)
        rr((x,y,-1.233),(3.67,2.65,.078),.146,cu,.014)
        rr((x,y,-1.108),(3.53,2.5,.185),.115,ink,.014)
        for j in range(-9,10):
            box((x+.18*j,y,-.938),(.063,2.24,.193),al,.014)
        for t in (-1,1):
            box((x+t*1.71,y,-.996),(.07,2.3,.081),brass,.007)
for i,text in enumerate(['FASTIFY','REDIS','POSTGRESQL']):
    x=(i-1)*4.23
    rr((x,0,-1.062),(3.99,1.49,.716),.24,ink,.043)
    rim((x,0,-.724),(4.0,1.495,.045),.24,.09,cu,.006)
    label(text,(x,0,-.674),.344,iv,(0,0,0),1.25)
    for side in (-1,1):
        for j in range(20):box((x-1.651+j*.172,side*.828,-1.361),(.083,.21,.119),brass,.01)
    for j in range(-1,2):
        xx=x+j*1.22
        box((xx,-4.693,-1.27),(1.125,.54,.604),iron,.037)
        box((xx,-4.968,-1.282),(.997,.04,.485),ink,.025)
        for k in range(5):
            box((xx-.319+k*.159,-4.997,-1.27),(.062,.028,.31),cu,.006)
            box((xx-.319+k*.159,-5.014,-1.21),(.023,.011,.13),strip)
group('22 | Data backplane',lift=-4.34,slide=(9.5,-4.76))
rr((0,0,-2.345),(15.41,9.88,.403),1.4,ink,.038)
rim((0,0,-2.223),(15.55,9.978,.111),1.435,.2,al,.014)
rim((0,0,-2.407),(15.49,9.941,.035),1.427,.159,strip)
rr((0,0,-2.57),(15.19,9.65,.13),1.4,cu,.037)
rr((0,0,-2.093),(15.17,9.56,.11),1.32,iron,.022)
rim((0,0,-2.032),(15.11,9.49,.05),1.29,.084,brass,.008)
# Cable trays, high-voltage and signal runs
for i in range(-10,11):
    y=i*.383
    xx=6.9-.62*(abs(i)/10)**3
    box((0,y,-1.987),(xx*2,.149,.099),gasket,.013)
    for side in (-1,1):
        conduit([(side*xx,y,-1.919),(side*(xx-.69),y,-1.919),(side*(xx-.98),y*.9,-1.919),(side*1.4,y*.9,-1.919)],.059,cu if i%3 else al)
        cyl((side*xx,y,-1.985),(side*xx,y,-1.856),.134,brass,16)
        cyl((side*xx,y,-1.85),(side*xx,y,-1.834),.074,iron,6)
for x in (-4.82,-3.1,3.1,4.82):
    box((x,0,-1.82),(.166,8.13,.067),al,.011)
rr((0,0,-1.912),(3.65,8.08,.265),.21,ink,.035)
for j in range(-2,3):
    y=j*1.48
    rr((0,y,-1.764),(3.48,1.325,.128),.154,pat,.017)
    for x in (-1,1):
        box((x,y,-1.687),(.85,1.064,.044),al,.012)
        box((x,y,-1.65),(.67,.89,.036),ink,.006)
for x in [-6,-5.65,5.65,6]:
    for j in range(8):
        box((x,-4.97,-2.4+.025*j),(.145,.028,.012),brass)
# Irises and steel structural connection points
for u in (-1,1):
    for v in (-1,1):
        x=u*6.2;y=v*4.36
        cyl((x,y,-2.12),(x,y,-1.92),.23,al,28)
        cyl((x,y,-1.925),(x,y,-1.37),.112,cu,24)
        cyl((x,y,-1.37),(x,y,-1.34),.065,gasket,8)
light((3,-5,-.97),(3,0,-2),73,8,(.75,.86,1),2.1)
