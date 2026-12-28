"""Décor 3D du cabinet de Lucie : géométrie, dépliage, lumière indirecte précalculée (Cycles).
Coordonnées écrites comme dans Three.js (x droite, y haut, z vers la caméra), converties pour Blender.
Usage : python cabinet.py [taille] [échantillons]"""
import bpy, sys, math, json, numpy as np, random
from mathutils import Matrix, Vector
SIZE=int(sys.argv[1]) if len(sys.argv)>1 else 1024
SPP=int(sys.argv[2]) if len(sys.argv)>2 else 32
import os
OUT=os.environ.get("OUT","out/")
random.seed(7); np.random.seed(7)

def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return [ (v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in c]
# nom: (couleur, émission, densité de lumière dans l'atlas)
MATS={'rose':('#CFA598',0,1),'blanc':('#F1EEEA',0,1),'plafond':('#F6F4F1',0,.45),'sol':('#CBB08C',0,1.15),'sol2':('#CBB08C',0,.25),'chene':('#CDB189',0,2.2),
 'cadre':('#2A2F35',0,1.6),'verre':('#FFFFFF',2.3,.5),'roul':('#7F8286',0,2.6),'noir':('#25272B',0,2.6),'laque':('#F4F2EF',0,2.4),
 'housse':('#CFC9C4',0,2.8),'lin':('#D8CFC2',0,2.8),'tapis':('#C9C1B4',0,2.0),'natte':('#8E2A5B',0,2.2),'herbe':('#D9BE94',0,2.0),'gres':('#EFE9E1',0,3),
 'affiche':('#F3E7DA',0,3),'affiche2':('#D9A48F',0,3),'gris':('#A39B91',0,2.6),'ambre':('#5A3420',0,3)}
MN=list(MATS)
V=[];F=[];M=[];S=[]   # sommets, faces, matériau, lissage
def add(v,f,m,smooth=False):
    o=len(V); V.extend([tuple(p) for p in v])
    for q in f: F.append([o+i for i in q]); M.append(MN.index(m)); S.append(smooth)
def box(x0,x1,y0,y1,z0,z1,m,b=0.0,seg=2,smooth=False,skip=()):
    """Boîte éventuellement chanfreinée (bord arrondi b)."""
    if b<=0:
        v=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
        fs={'back':(0,3,2,1),'front':(4,5,6,7),'bot':(0,1,5,4),'top':(3,7,6,2),'left':(0,4,7,3),'right':(1,2,6,5)}
        add(v,[f for k,f in fs.items() if k not in skip],m); return
    import bmesh
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for w in bm.verts: w.co=Vector(((x0+x1)/2+w.co.x*(x1-x0),(y0+y1)/2+w.co.y*(y1-y0),(z0+z1)/2+w.co.z*(z1-z0)))
    bmesh.ops.bevel(bm,geom=bm.edges[:]+bm.verts[:],offset=b,segments=seg,profile=.5,affect='EDGES',clamp_overlap=True)
    bm.verts.ensure_lookup_table(); bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    add([w.co[:] for w in bm.verts],[[w.index for w in f.verts] for f in bm.faces],m,True); bm.free()
def lathe(prof,c,m,n=32,axis='y',cap=True,sx=1,sz=1):
    v=[];f=[]
    for r,h in prof:
        for i in range(n):
            a=2*math.pi*i/n; p=(r*math.cos(a)*sx,h,r*math.sin(a)*sz)
            if axis=='x': p=(p[1],p[0],p[2])
            if axis=='z': p=(p[0],p[2],p[1])
            v.append((c[0]+p[0],c[1]+p[1],c[2]+p[2]))
    k=len(prof)
    for j in range(k-1):
        for i in range(n):
            a,b=j*n+i,j*n+(i+1)%n; q=(a,a+n,b+n,b)
            f.append(q if axis!='x' else q[::-1])
    if cap:
        f.append(list(range(n)) if axis!='x' else list(range(n))[::-1]); f.append([(k-1)*n+i for i in range(n)][::-1] if axis!='x' else [(k-1)*n+i for i in range(n)])
    add(v,f,m,True)
def rod(a,b,r,m,n=10):
    a=np.array(a,float);b=np.array(b,float);d=b-a;d/=np.linalg.norm(d)
    u=np.cross(d,[0,1,0]) if abs(d[1])<.9 else np.cross(d,[1,0,0]);u/=np.linalg.norm(u);w=np.cross(d,u)
    v=[];f=[]
    for p in (a,b):
        for i in range(n):
            t=2*math.pi*i/n; v.append(p+r*(math.cos(t)*u+math.sin(t)*w))
    for i in range(n): f.append((i,(i+1)%n,n+(i+1)%n,n+i))
    f.append(list(range(n))[::-1]); f.append([n+i for i in range(n)]); add(v,f,m,True)

# --- coque de la pièce -------------------------------------------------
X0,X1=-6.5,30.0; Zp,Zb=-1.7,-2.05; H=2.95; ZF=4.8
segs=[(-6.5,3.1,'rose',Zp),(3.1,9.1,'blanc',Zb),(9.1,15.1,'rose',Zp),(15.1,21.1,'blanc',Zb),(21.1,30.0,'rose',Zp)]
def quadgrid(p,ux,uy,nx,ny,m):
    v=[];f=[]
    for j in range(ny+1):
        for i in range(nx+1): v.append(tuple(p[k]+ux[k]*i/nx+uy[k]*j/ny for k in range(3)))
    for j in range(ny):
        for i in range(nx): a=j*(nx+1)+i; f.append((a,a+1,a+nx+2,a+nx+1))
    add(v,f,m)
# ouvertures (fenêtres hautes, portes vitrées) : x0,x1,y0,y1,panneaux
openings={0:[(.98,2.98,2.06,2.62,3)],2:[(9.75,12.1,2.06,2.62,3),(12.75,14.75,2.06,2.62,2)],3:[(19.35,20.55,.0,2.35,1)],4:[(21.9,23.7,2.06,2.62,2),(25.05,26.35,.0,2.4,1)]}
for si,(a,b,m,z) in enumerate(segs):
    ops=sorted(openings.get(si,[])); x=a
    for (o0,o1,y0,y1,n) in ops:
        quadgrid((x,0,z),(o0-x,0,0),(0,H,0),1,1,m)
        if y0>0: quadgrid((o0,0,z),(o1-o0,0,0),(0,y0,0),1,1,m)
        quadgrid((o0,y1,z),(o1-o0,0,0),(0,H-y1,0),1,1,m)
        d=.16  # embrasure
        add([(o0,y0,z),(o0,y1,z),(o0,y1,z-d),(o0,y0,z-d)],[(0,1,2,3)],m); add([(o1,y0,z),(o1,y1,z),(o1,y1,z-d),(o1,y0,z-d)],[(3,2,1,0)],m)
        add([(o0,y1,z),(o1,y1,z),(o1,y1,z-d),(o0,y1,z-d)],[(0,1,2,3)],m)
        if y0>0: add([(o0,y0,z),(o1,y0,z),(o1,y0,z-d),(o0,y0,z-d)],[(3,2,1,0)],m)
        t=.055; w=(o1-o0)/n
        for i in range(n):
            p0,p1=o0+i*w,o0+(i+1)*w; zz=z-.10
            box(p0,p0+t,y0,y1,zz,zz+.055,'cadre'); box(p1-t,p1,y0,y1,zz,zz+.055,'cadre')
            box(p0+t,p1-t,y1-t,y1,zz,zz+.055,'cadre'); box(p0+t,p1-t,y0,y0+t,zz,zz+.055,'cadre')
            add([(p0+t,y0+t,zz+.015),(p1-t,y0+t,zz+.015),(p1-t,y1-t,zz+.015),(p0+t,y1-t,zz+.015)],[(0,1,2,3)],'verre')
            if y0==0:
                box(p1-t-.035,p1-t-.015,1.0,1.03,zz+.055,zz+.10,'gres'); box(p1-t-.13,p1-t-.015,1.0,1.02,zz+.09,zz+.108,'gres',.006,2)
        x=o1
    quadgrid((x,0,z),(b-x,0,0),(0,H,0),1,1,m)
    # retours entre murs
    if si+1<len(segs):
        z2=segs[si+1][3]; mm='rose' if m=='rose' else segs[si+1][2]
        lo,hi=min(z,z2),max(z,z2)
        if z>z2: add([(b,0,hi),(b,0,lo),(b,H,lo),(b,H,hi)],[(0,1,2,3)],mm)
        else: add([(b,0,lo),(b,0,hi),(b,H,hi),(b,H,lo)],[(0,1,2,3)],mm)
    # plinthe
    x=a
    for (o0,o1,y0,y1,n) in [o for o in ops if o[2]==0]+[(b,b,0,0,0)]:
        if o0-x>.02: box(x,o0,0,.075,z,z+.014,'chene',skip=('back','bot'))
        x=o1
quadgrid((X0,0,Zb),(X1-X0,0,0),(0,0,ZF-Zb),1,1,'sol'); F[-1]=F[-1][::-1]
quadgrid((X0,0,ZF),(X1-X0,0,0),(0,0,4.6),1,1,'sol2'); F[-1]=F[-1][::-1]
sl=.30 # pente du plafond
add([(X0,H,Zb),(X1,H,Zb),(X1,H,Zp),(X0,H,Zp)],[(0,1,2,3)],'plafond')
add([(X0,H,Zp),(X1,H,Zp),(X1,H+sl*(ZF-Zp),ZF),(X0,H+sl*(ZF-Zp),ZF)],[(0,1,2,3)],'plafond')
add([(X0,0,ZF),(X0,0,Zb),(X0,5,Zb),(X0,5,ZF)],[(0,1,2,3)],'blanc'); add([(X1,0,Zb),(X1,0,ZF),(X1,5,ZF),(X1,5,Zb)],[(0,1,2,3)],'blanc')
zb=-.55; box(X0,X1,H+sl*(zb-Zp)-.20,H+sl*(zb-Zp)+.05,zb-.09,zb+.09,'chene')

# --- accessoires --------------------------------------------------------
def pampas(cx,cy,cz,n=11,scale=1.):
    for k in range(n):
        a=random.uniform(0,2*math.pi); lean=random.uniform(.05,.30); L=random.uniform(.42,.72)*scale
        d=np.array([math.cos(a)*lean,1,math.sin(a)*lean*.6]); d/=np.linalg.norm(d); b=np.array([cx,cy,cz])+np.array([math.cos(a),0,math.sin(a)])*.012
        tip=b+d*L+np.array([math.cos(a),0,math.sin(a)])*lean*.12*scale; rod(b,b+d*L*.72,.0022,'herbe',5)
        v=[];f=[]
        for i in range(95):
            t=random.random(); p=b+(tip-b)*(.55+.45*t); r=.050*scale*math.sin(math.pi*min(1,.12+t*.88))**.7+.006
            an=random.uniform(0,2*math.pi); o=np.array([math.cos(an),random.uniform(.5,1.5),math.sin(an)]); o/=np.linalg.norm(o)
            q=p+o*r; s=np.cross(o,d); s/=np.linalg.norm(s)+1e-6; s*=.0035*scale; j=len(v)
            v+= [p-s*.4,p+s*.4,q+s,q+o*.012]; f.append((j,j+1,j+2,j+3))
        add(v,f,'herbe',True)
def vase(x,y,z,s=1.):
    lathe([(0.001,0),(.036*s,0),(.047*s,.03*s),(.052*s,.10*s),(.045*s,.165*s),(.022*s,.205*s),(.020*s,.235*s),(.026*s,.25*s),(.020*s,.25*s),(.016*s,.2*s)],(x,y,z),'gres',28,cap=False)
def sidetable(x,z,r=.25,h=.44):
    lathe([(0.001,h-.012),(r,h-.012),(r+.008,h-.004),(r+.008,h+.022),(r-.004,h+.022),(r-.008,h),(0.001,h)],(x,0,z),'chene',48,cap=False)
    for k in range(3):
        a=2*math.pi*k/3+.5; rod((x+math.cos(a)*r*.55,h-.01,z+math.sin(a)*r*.55),(x+math.cos(a)*r*.95,0,z+math.sin(a)*r*.95),.013,'chene',12)
def frame(x,y,w,h,z,art):
    t=.022
    box(x-w/2,x-w/2+t,y-h/2,y+h/2,z,z+.028,'chene'); box(x+w/2-t,x+w/2,y-h/2,y+h/2,z,z+.028,'chene')
    box(x-w/2+t,x+w/2-t,y+h/2-t,y+h/2,z,z+.028,'chene'); box(x-w/2+t,x+w/2-t,y-h/2,y-h/2+t,z,z+.028,'chene')
    add([(x-w/2+t,y-h/2+t,z+.008),(x+w/2-t,y-h/2+t,z+.008),(x+w/2-t,y+h/2-t,z+.008),(x-w/2+t,y+h/2-t,z+.008)],[(0,1,2,3)],'affiche')
    zz=z+.010
    def disc(cx,cy,r,m,a0=0,a1=2*math.pi,ri=0,n=40):
        v=[];f=[]
        for i in range(n+1):
            a=a0+(a1-a0)*i/n; v+=[(cx+ri*math.cos(a),cy+ri*math.sin(a),zz),(cx+r*math.cos(a),cy+r*math.sin(a),zz)]
        for i in range(n): f.append((2*i,2*i+1,2*i+3,2*i+2))
        add(v,f,m)
    if art==0:
        for k in range(5): disc(x,y-.05,.05+.026*k,'cadre',0,math.pi,.05+.026*k-.004)
        disc(x+.03,y+.10,.05,'affiche2')
    if art==1:
        disc(x-.02,y-.10,.13,'affiche2',0,math.pi,.07); disc(x-.02,y-.10,.055,'chene',0,math.pi); disc(x+.055,y+.11,.045,'natte')
    if art==2:
        disc(x,y+.02,.10,'chene'); disc(x+.045,y-.07,.06,'affiche2'); disc(x-.05,y+.10,.03,'cadre')
def bolster(cx,cy,cz,R=.17,e=1.,sens=1):
    """Coussin en fer à cheval posé au bout de la table."""
    n=40;k=16;v=[];f=[]
    for i in range(n+1):
        t=i/n; a=math.pi*(-.06+1.12*t)+math.pi/2*sens; b_=max(0,(abs(2*t-1)-.86)/.14); r=.072*e*(1-.30*abs(2*t-1)**4)*max(.02,math.sqrt(max(0,1-b_*b_)))
        c=np.array([cx+R*math.cos(a)*1.05,cy+r*.85,cz+R*math.sin(a)]); u=np.array([math.cos(a),0,math.sin(a)])
        for j in range(k):
            b=2*math.pi*j/k; v.append(c+u*r*math.cos(b)+np.array([0,1,0])*r*.85*math.sin(b))
    for i in range(n):
        for j in range(k): f.append((i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j))
    f.append(list(range(k))[::-1]); f.append([n*k+j for j in range(k)]); add(v,f,'lin',True)
# baie 0 : ballon (animé dans la page), gros rouleau gris et natte noire, comme sur la photo
lathe([(0.001,1.02),(.05,1.02),(.05,1.0),(.155,1.0),(.17,.985),(.17,.015),(.155,0),(0.001,0)][::-1],(2.02,0,-1.36),'roul',40,cap=False)
lathe([(0.001,.62),(.10,.62),(.112,.61),(.112,.01),(.10,0),(0.001,0)][::-1],(2.36,0,-1.22),'noir',36,cap=False)
# baie 1 : socle en chêne, trois cadres de la salle d'attente
lathe([(0.001,.07),(.60,.07),(.612,.062),(.612,.008),(.60,0),(0.001,0)][::-1],(6,0,.0),'chene',72,cap=False)
for i,(xx,art) in enumerate(((7.35,0),(7.87,1),(8.39,2))): frame(xx,1.72,.40,.54,Zb,art)
# baie 2 : table ronde, fleurs séchées, bougie, tapis
sidetable(13.75,-1.15); vase(13.70,.44,-1.20,1.05); pampas(13.70,.66,-1.20,12,1.0)
lathe([(0.001,0),(.035,0),(.037,.006),(.037,.075),(.028,.085),(.028,.095),(0.001,.095)],(13.86,.44,-1.06),'ambre',24,cap=False)
lathe([(0.001,0),(.95,0),(.957,.006),(.95,.013),(0.001,.013)],(12.15,0,.18),'tapis',72,cap=False)
bolster(12.92,.013,.30,.20,.92,-1)   # coussin d'allaitement posé sur le tapis
# baie 3 : table de soins, tapis tissé, coussin, natte d'exercice
TX=18.0
box(TX-.98,TX+.98,.70,.80,-1.06,-.40,'housse',.045,4)
for sx in (-.62,.62):
    for sz in (-.98,-.48): rod((TX+sx,.70,sz),(TX+sx*1.12,.03,sz),.018,'laque',12)
    box(TX+sx*1.12-.022,TX+sx*1.12+.022,.005,.045,-1.04,-.42,'laque',.008,2); rod((TX+sx,.62,-.98),(TX+sx,.62,-.48),.015,'laque')
rod((TX-.66,.30,-.73),(TX+.66,.62,-.73),.018,'laque'); rod((TX-.66,.62,-.73),(TX+.66,.30,-.73),.018,'laque')
box(TX-1.35,TX+1.35,0,.010,-1.45,-.02,'tapis',.004,1)
bolster(TX-.80,.795,-.73)
box(TX-.95,TX+.95,0,.014,.55,1.20,'natte',.006,2)
# étagère et flacons
box(16.0,16.62,1.42,1.45,Zb,Zb+.17,'chene',.004,1)
for i,xx in enumerate((16.12,16.22,16.34)): lathe([(0.001,0),(.028,0),(.03,.004),(.03,.105),(.012,.13),(.012,.15),(0.001,.15)],(xx,1.45,Zb+.09),'ambre',20,cap=False)
# baie 4 : chaise de la salle d'attente, vase
cx,cz=22.45,-1.05
box(cx-.27,cx+.27,.36,.46,cz-.26,cz+.27,'gris',.03,3); box(cx-.26,cx+.26,.58,.92,cz-.33,cz-.25,'gris',.03,3)
for sx in(-.22,.22):
    rod((cx+sx,.37,cz+.22),(cx+sx,0,cz+.25),.009,'cadre'); rod((cx+sx,.75,cz-.31),(cx+sx,.37,cz-.24),.009,'cadre'); rod((cx+sx,.37,cz-.24),(cx+sx,0,cz-.30),.009,'cadre')
sidetable(23.12,-1.18,.22,.42); vase(23.12,.42,-1.18,.95); pampas(23.12,.62,-1.18,10,.95)

# --- maillage Blender ----------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
tob=lambda p:(p[0],-p[2],p[1])
me=bpy.data.meshes.new('cabinet'); me.from_pydata([tob(p) for p in V],[],F); me.update()
ob=bpy.data.objects.new('cabinet',me); sc.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob; ob.select_set(True)
img=bpy.data.images.new('LM',SIZE,SIZE,float_buffer=True,alpha=True)
for n in MN:
    c,e,_=MATS[n]; m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
    o=nt.nodes.new('ShaderNodeOutputMaterial'); b=nt.nodes.new('ShaderNodeBsdfDiffuse'); b.inputs[0].default_value=(*lin(c),1)
    if e:
        em=nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=(1,.985,.96,1); em.inputs[1].default_value=e; a=nt.nodes.new('ShaderNodeAddShader')
        nt.links.new(b.outputs[0],a.inputs[0]); nt.links.new(em.outputs[0],a.inputs[1]); nt.links.new(a.outputs[0],o.inputs[0])
    else: nt.links.new(b.outputs[0],o.inputs[0])
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=img; nt.nodes.active=t; me.materials.append(m)
me.polygons.foreach_set('material_index',M); me.polygons.foreach_set('use_smooth',S); me.update()
uv=me.uv_layers.new(name='LM')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=0.0,area_weight=0,correct_aspect=True,scale_to_bounds=False)
bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
uv=me.uv_layers['LM']; D=[MATS[n][2] for n in MN]
for p in me.polygons:
    d=D[p.material_index]
    for l in p.loop_indices: uv.data[l].uv=uv.data[l].uv*d
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True,margin_method='ADD',margin=2.5/SIZE*1.0,scale=True); bpy.ops.object.mode_set(mode='OBJECT')

# --- export binaire compact ----------------------------------------------
me.calc_loop_triangles(); nl=len(me.loops)
co=np.array([v.co[:] for v in me.vertices],np.float32); cn=np.array([c.vector[:] for c in me.corner_normals],np.float32)
vi=np.array([l.vertex_index for l in me.loops]); uvs=np.array([d.uv[:] for d in me.uv_layers['LM'].data],np.float32)
print('uv',uvs.min(0),uvs.max(0))
P=co[vi][:,[0,2,1]]*[1,1,-1]; N=cn[:,[0,2,1]]*[1,1,-1]
tris=np.array([t.loops[:] for t in me.loop_triangles]); tm=np.array([t.material_index for t in me.loop_triangles])
key=np.concatenate([np.round(P*4000),np.round(N*120),np.round(np.clip(uvs,0,1)*65535)],1).astype(np.int64)
uq,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
P,N,U=P[ix],N[ix],np.clip(uvs[ix],0,1); T=inv[tris]
order=np.argsort(tm,kind='stable'); T=T[order]; tm=tm[order]; groups=[]
for i,n in enumerate(MN):
    w=np.where(tm==i)[0]
    if len(w): groups.append([n,int(w[0]*3),int(len(w)*3)])
lo,hi=P.min(0),P.max(0); q=np.round((P-lo)/(hi-lo)*65535).astype(np.uint16)
hdr=json.dumps({'n':len(P),'t':int(T.size),'lo':lo.tolist(),'hi':hi.tolist(),'g':groups}).encode(); hdr+=b' '*((4-len(hdr)%4)%4)
idx=T.astype(np.uint32 if len(P)>65535 else np.uint16).ravel()
with open(OUT+'cabinet.bin','wb') as f:
    f.write(np.uint32(len(hdr)).tobytes()); f.write(hdr); f.write(q.tobytes()+b'\0'*((4-q.nbytes%4)%4))
    f.write(np.concatenate([np.round(N*127),np.zeros((len(N),1))],1).astype(np.int8).tobytes()); f.write(np.round(U*65535).astype(np.uint16).tobytes()); f.write(idx.tobytes())
print('sommets',len(P),'triangles',T.size//3,'octets',__import__('os').path.getsize(OUT+'cabinet.bin'))

# --- lumière --------------------------------------------------------------
SUN=np.array([-.62,.36,1.0]); SUN/=np.linalg.norm(SUN)
GZ,SH,BAY=4.6,.26,6.0
WIN={'x':[-.35,.45,.53,1.33,1.41,2.21],'y':[-1.70,-.50,-.42,.78,.86,2.06]}   # découpe des carreaux, ramenée au mur du fond
json.dump({'sun':SUN.tolist(),'gz':GZ,'shear':SH,'bay':BAY,'win':WIN,'wall':Zp},open(OUT+'soleil.json','w'))
offx=-(GZ-Zp)*SUN[0]/SUN[2]*-1; offy=(GZ-Zp)*SUN[1]/SUN[2]   # décalage mur -> plan de découpe
xs=[];solid=[]
def gobo():
    v=[];f=[]
    ex=[-3.0]+WIN['x']+[3.0]; ey=[-9]+WIN['y']+[14]
    for b in range(-3,8):
        bx=b*BAY
        for i in range(len(ex)-1):
            for j in range(len(ey)-1):
                if i%2==1 and j%2==1: continue
                k=len(v)
                for (a,c) in ((ex[i],ey[j]),(ex[i+1],ey[j]),(ex[i+1],ey[j+1]),(ex[i],ey[j+1])): v.append(tob((bx+a+offx,c+offy-SH*a,GZ)))
                f.append((k,k+1,k+2,k+3))
    g=bpy.data.meshes.new('g'); g.from_pydata(v,[],f); o=bpy.data.objects.new('gobo',g); sc.collection.objects.link(o)
    m=bpy.data.materials.new('n'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0,0,0,1); g.materials.append(m); return o
go=gobo()
sun=bpy.data.lights.new('sun','SUN'); sun.energy=4.2; sun.angle=math.radians(1.5); sun.color=(1,.93,.82); so=bpy.data.objects.new('sun',sun); sc.collection.objects.link(so)
so.rotation_mode='QUATERNION'; so.rotation_quaternion=Vector(tob(SUN)).to_track_quat('Z','Y')
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=[n for n in w.node_tree.nodes if n.type=='BACKGROUND'][0]; bg.inputs[0].default_value=(1,.975,.94,1)
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SPP; sc.cycles.max_bounces=6; sc.cycles.diffuse_bounces=6; sc.cycles.use_denoising=True
sc.render.threads_mode='AUTO'; sc.view_settings.view_transform='Raw' if 'Raw' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
def still(name,loc,target,lens=50,res=(960,600),pano=False,spp=48):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); o.location=tob(loc)
    d=Vector(tob(target))-Vector(tob(loc)); o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('-Z','Y'); c.lens=lens; c.clip_end=200
    if pano: c.type='PANO'; (c if hasattr(c,'panorama_type') else c.cycles).panorama_type='EQUIRECTANGULAR'
    sc.camera=o; sc.render.resolution_x,sc.render.resolution_y=res; sc.cycles.samples=spp
    s=sc.render.image_settings; s.file_format='OPEN_EXR' if pano else 'PNG'; sc.view_settings.view_transform='Standard' if not pano else sc.view_settings.view_transform
    sc.render.filepath='//' ; sc.render.filepath=__import__('os').path.abspath(OUT+name); bpy.ops.render.render(write_still=True)
if 'still' in sys.argv:
    bg.inputs[1].default_value=.55; go.visible_camera=False
    still('vue0.png',(0,1.25,6.4),(0,1.15,-1.7),62); sys.exit()
def bake(passes):
    img.generated_color=(0,0,0,1); sc.cycles.samples=SPP
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ob
    bpy.ops.object.bake(type='DIFFUSE',pass_filter=passes,margin=6,use_clear=True)
    a=np.empty(SIZE*SIZE*4,np.float32); img.pixels.foreach_get(a); return a.reshape(SIZE,SIZE,4).copy()
import time
t=time.time(); bg.inputs[1].default_value=1.; so.hide_render=True; go.hide_render=True; A=bake({'DIRECT','INDIRECT'}); print('ciel',time.time()-t,flush=True)
t=time.time(); bg.inputs[1].default_value=0.; so.hide_render=False; go.hide_render=False
for n in MN:
    for nd in bpy.data.materials[n].node_tree.nodes:
        if nd.type=='EMISSION': nd.inputs[1].default_value=0
B=bake({'INDIRECT'}); print('rebond du soleil',time.time()-t,flush=True)
np.savez(OUT+'lumiere.npz',ciel=A[...,:3],soleil=B[...,:3],a=A[...,3])
# environnement pour les reflets
for n in MN:
    for nd in bpy.data.materials[n].node_tree.nodes:
        if nd.type=='EMISSION': nd.inputs[1].default_value=MATS[n][1]
bg.inputs[1].default_value=1.; go.hide_render=True; so.hide_render=True
still('env.exr',(12,1.15,.5),(12,1.15,-1.5),res=(512,256),pano=True,spp=64)
