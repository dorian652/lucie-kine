# Les quatre objets 3D de la rubrique Soins. Formes organiques : fonctions de distance + marching cubes. Rendu : Cycles.
# usage : python soins3d.py <genou|bassin|grossesse|maison> <u,u,...> <largeur> <échantillons> <dossier>
import bpy, sys, math, os, time, numpy as np
from mathutils import Vector
from skimage.measure import marching_cubes
nom, us, larg, spp, dossier = sys.argv[1], [float(x) for x in sys.argv[2].split(',')], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
os.makedirs(dossier, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene

def lin(h): return [((c/12.92) if c <= .04045 else ((c+.055)/1.055)**2.4) for c in [int(h[i:i+2], 16)/255 for i in (1, 3, 5)]]+[1]
def mat(n, h, rug, vernis=0, emi=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(h); b.inputs['Roughness'].default_value = rug
    b.inputs['Coat Weight'].default_value = vernis; b.inputs['Coat Roughness'].default_value = .12
    if emi: b.inputs['Emission Color'].default_value = lin(h); b.inputs['Emission Strength'].default_value = emi
    return m
ROSE = mat('rose', '#D3A596', .5, .25); BORD = mat('bordeaux', '#8A1A4E', .28, .6); BLANC = mat('blanc', '#F3EAE5', .4, .3)
PALE = mat('pale', '#DDB9AC', .5, .2); ENCRE = mat('encre', '#2B3138', .4, .3); OS = mat('os', '#EAD6C6', .42, .3)
LUM = mat('lumiere', '#FFDDB0', .6, 0, .75); VERRE = mat('verre', '#FFE0B5', .3, .4, .5)

# --- fonctions de distance
def grille(a, b, n):
    ax = [np.linspace(a[i], b[i], max(8, int(round((b[i]-a[i])/n)))) for i in range(3)]; return np.meshgrid(*ax, indexing='ij'), ax
def boule(P, c, r): return np.sqrt(sum((P[i]-c[i])**2 for i in range(3)))-r
def ell(P, c, r):
    k0 = np.sqrt(sum(((P[i]-c[i])/r[i])**2 for i in range(3))); k1 = np.sqrt(sum(((P[i]-c[i])/r[i]**2)**2 for i in range(3))); return k0*(k0-1)/np.maximum(k1, 1e-6)
def cone(P, a, b, ra, rb):
    a = np.array(a, float); d = np.array(b, float)-a; h = np.clip(sum((P[i]-a[i])*d[i] for i in range(3))/(d@d), 0, 1)
    return np.sqrt(sum((P[i]-a[i]-h*d[i])**2 for i in range(3)))-(ra+(rb-ra)*h)
def uni(a, b, k): h = np.clip(.5+.5*(b-a)/k, 0, 1); return b+(a-b)*h-k*h*(1-h)
def inter(a, b, k): return -uni(-a, -b, k)
def ote(a, b, k): return inter(a, -b, k)
def maille(n, D, ax, m, parent=None):
    v, f, _, _ = marching_cubes(D, 0); v = np.stack([np.interp(v[:, i], np.arange(len(ax[i])), ax[i]) for i in range(3)], 1)
    me = bpy.data.meshes.new(n); me.from_pydata(v.tolist(), [], f[:, ::-1].tolist()); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.update()
    o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); me.materials.append(m); o.parent = parent
    s = o.modifiers.new('l', 'SMOOTH'); s.factor = .5; s.iterations = 3; return o

# --- pièces simples
def fini(o, m, b=.0, parent=None, seg=5):
    o.data.materials.clear(); o.data.materials.append(m)
    if b: k = o.modifiers.new('b', 'BEVEL'); k.width = b; k.segments = seg; k.limit_method = 'ANGLE'
    o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons))
    if b: o.modifiers.new('w', 'WEIGHTED_NORMAL')
    o.parent = parent; return o
def boite(c, t, m, b=.04, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c); o = bpy.context.object; o.scale = t
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    fini(o, m, b, parent)
    if not b: o.data.polygons.foreach_set('use_smooth', [False]*len(o.data.polygons))
    return o
def cyl(c, r, h, m, b=.03, parent=None, n=96): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=c, vertices=n); return fini(bpy.context.object, m, b, parent)
def sph(c, r, m, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=c, segments=64, ring_count=40); o = bpy.context.object; o.scale = (r,)*3 if np.isscalar(r) else r; return fini(o, m, 0, parent)
def vide(c=(0, 0, 0), parent=None): o = bpy.data.objects.new('v', None); o.location = c; o.parent = parent; sc.collection.objects.link(o); return o
def tube(pts, r, m, parent=None):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 8; c.use_fill_caps = True
    s = c.splines.new('POLY'); s.points.add(len(pts)-1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new('t', c); c.materials.append(m); o.parent = parent; sc.collection.objects.link(o); return o
doux = lambda x: x*x*(3-2*x)
tour = vide()   # tout l'objet pivote un peu : c'est ce qui fait sentir le volume
def socle(r=1.18): cyl((0, 0, .07), r, .14, BLANC, .045, tour, 160)
SOL = .14
cam_h, cam_z, cible, echelle = 9, 2.0, .86, 3.1

if nom == 'genou':
    socle(); g = vide((-.32, 0, 0), tour); H = 1.40
    cyl((-.28, 0, SOL+.36), .085, .74, ENCRE, .02, g); cyl((-.28, 0, SOL+.03), .34, .06, ENCRE, .02, g)
    boite((-.28, 0, .95), (1.22, .86, .09), ENCRE, .035, g); boite((-.28, 0, 1.075), (1.28, .92, .2), ROSE, .085, g)
    P, ax = grille((-1.05, -.42, .95), (.62, .42, 1.85), .016)
    c = uni(cone(P, (-.68, 0, H+.02), (.36, 0, H), .245, .165), ell(P, (-.22, 0, H+.09), (.42, .2, .17)), .12)
    c = np.maximum(c, -(P[0]+.72)); c = ote(c, boule(P, (-.8, 0, H+.02), .255), .03); c = ote(c, boule(P, (.44, 0, H), .205), .03); maille('cuisse', c, ax, OS, g); sph((-.8, 0, H+.02), .225, BORD, g)
    sph((.44, 0, H), .178, BORD, g); j = vide((.44, 0, H), g)
    P, ax = grille((-.3, -.3, -1.22), (.55, .3, -.02), .014)
    t = uni(cone(P, (0, 0, -.2), (0, 0, -.86), .15, .082), ell(P, (-.055, 0, -.4), (.13, .135, .24)), .09); t = ote(t, boule(P, (0, 0, 0), .205), .03)
    p = uni(ell(P, (-.03, 0, -1.02), (.12, .1, .1)), ell(P, (.2, 0, -1.075), (.24, .115, .062)), .13)
    p = uni(p, cone(P, (0, 0, -.86), (0, 0, -1.0), .085, .09), .08); p = np.maximum(p, -(P[2]+1.12)); k = boule(P, (0, 0, -.88), .108); maille('tibia', ote(np.maximum(t, -(P[2]+.8)), k, .02), ax, OS, j); maille('pied', ote(np.maximum(p, P[2]+.93), k, .02), ax, OS, j); sph((0, 0, -.88), .09, BORD, j)
    tube([(.44+1.2*math.sin(a), .34, H-1.2*math.cos(a)) for a in np.linspace(math.radians(4), math.radians(92), 60)], .016, PALE, g)
    curseur = sph((0, 0, 0), .05, BORD, g)
    def pose(u):
        a = math.radians(12+74*doux(u)); j.rotation_euler = (0, -a, 0); curseur.location = (.44+1.2*math.sin(a), .34, H-1.2*math.cos(a))
        tour.rotation_euler = (0, 0, math.radians(-26+20*u))

if nom == 'bassin':
    socle(); g = vide((0, 0, 1.02), tour)
    tube([(0, .36, SOL-1.02), (0, .42, -.45), (0, .42, .2)], .035, ENCRE, g); cyl((0, .36, SOL+.03-1.02), .24, .06, ENCRE, .02, g)
    P, ax = grille((-1.2, -.62, -.78), (1.2, .85, 1.02), .0165); Q = [np.abs(P[0]), P[1], P[2]]
    coque = np.abs(boule(Q, (.16, -.42, .62), .8))-(.045+.03*np.clip(Q[2]-.35, 0, 1))
    aile = inter(coque, ell(Q, (.64, .14, .33), (.56, .56, .44)), .05); aile = uni(aile, boule(Q, (.93, -.13, .36), .06), .12)
    o = uni(aile, boule(Q, (.56, .03, -.04), .2), .16)
    o = uni(o, cone(Q, (.52, -.05, -.06), (.07, -.34, -.17), .095, .085), .07)
    i = uni(cone(Q, (.56, .06, -.12), (.43, .12, -.52), .12, .125), cone(Q, (.43, .08, -.54), (.08, -.31, -.3), .085, .07), .06)
    o = uni(o, i, .07); o = ote(o, boule(Q, (.76, -.06, -.08), .17), .03)
    s = ell(Q, (0, .47, .34), (.34, .13, .24))
    for y, z, w, h in [(.54, .12, .25, .15), (.56, -.05, .17, .12), (.5, -.2, .1, .1), (.43, -.3, .055, .08)]: s = uni(s, ell(Q, (0, y, z), (w, .09, h)), .07)
    o = uni(o, s, .1)
    for x, y, z, k in [(.13, .37, .3, .036), (.115, .41, .14, .032), (.09, .43, 0, .026)]: o = ote(o, cone(Q, (x, y-.12, z), (x, y+.1, z), k, k), .02)
    maille('bassin', o, ax, OS, g)
    P, ax = grille((-.4, .1, .5), (.4, .75, 1.0), .0165)
    v = np.maximum(np.sqrt((P[0]/1.25)**2+(P[1]-.38)**2)-.19, np.abs(P[2]-.76)-.085)-.03; maille('vertebre', uni(v, ell(P, (0, .6, .76), (.07, .14, .06)), .05), ax, OS, g)
    sph((0, .4, .615), (.22, .17, .045), BORD, g); sph((0, -.36, -.215), (.035, .06, .1), BORD, g)
    n, m = 26, 96; R = np.linspace(0, 1, n); A = np.linspace(0, 2*math.pi, m, endpoint=False)
    me = bpy.data.meshes.new('plancher')
    f = [(0, 1+a, 1+(a+1) % m) for a in range(m)]+[(1+k*m+a, 1+(k+1)*m+a, 1+(k+1)*m+(a+1) % m, 1+k*m+(a+1) % m) for k in range(n-2) for a in range(m)]
    me.from_pydata([(0, 0, 0)]*(1+(n-1)*m), [], f); pl = bpy.data.objects.new('plancher', me); sc.collection.objects.link(pl); me.materials.append(BORD)
    me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); pl.parent = g; so = pl.modifiers.new('s', 'SOLIDIFY'); so.thickness = .045; so.offset = 0
    def pose(u):
        d = .40-.36*doux(u); co = [(0, .06, -.33-d)]
        for k in R[1:]:
            for a in A: co.append((.40*k*math.cos(a), .06+.42*k*math.sin(a), -.33+.05*math.cos(2*a)*k*k-d*(1-k**2.2)+.017*math.cos(a*24)*k*(1-k)))
        me.vertices.foreach_set('co', np.array(co, 'f').ravel()); me.update(); tour.rotation_euler = (0, 0, math.radians(-24+30*u))

if nom == 'grossesse':
    socle(); g = vide((-.06, 0, SOL), tour)
    P, ax = grille((-.62, -.6, -.02), (.85, .6, 1.62), .0155)
    c = cone(P, (0, 0, .1), (-.03, 0, .75), .36, .235); c = uni(c, ell(P, (-.04, 0, 1.12), (.19, .25, .27)), .16); c = uni(c, ell(P, (.09, 0, 1.12), (.13, .2, .12)), .09)
    c = uni(c, ell(P, (.2, 0, .76), (.31, .3, .3)), .13); c = np.maximum(c, -P[2]); maille('cou', cone(P, (-.045, 0, 1.28), (-.015, 0, 1.56), .1, .066), ax, OS, g)
    maille('corps', ote(c, boule(P, (.23, -.32, .77), .185), .025), ax, ROSE, g); sph((0, 0, 1.62), (.155, .145, .175), OS, g)
    P, ax = grille((-.42, -.3, 1.38), (.24, .3, 2.0), .0125)
    ch = np.maximum(ell(P, (-.025, 0, 1.65), (.18, .172, .185)), P[0]*.92-(P[2]-1.62)*.62-.02); maille('cheveux', uni(ch, boule(P, (-.2, 0, 1.74), .092), .03), ax, ENCRE, g)
    P, ax = grille((-.45, -.5, .4), (.75, .5, 1.4), .0145)
    def bras(s, coude, main): return uni(uni(cone(P, (-.045, .205*s, 1.235), coude, .085, .062), cone(P, coude, main, .064, .05), .03), ell(P, main, (.075, .05, .045)), .03)
    maille('bras1', bras(-1, (-.13, -.37, .93), (.17, -.33, 1.055)), ax, OS, g); maille('bras2', bras(1, (-.13, .37, .88), (.42, .2, .56)), ax, OS, g)
    b = vide((.23, -.315, .77), g); P, ax = grille((-.2, -.12, -.2), (.2, .12, .2), .007)
    e = uni(ell(P, (-.035, 0, -.03), (.062, .058, .095)), boule(P, (.028, -.005, .075), .068), .02)
    e = uni(e, cone(P, (-.02, -.02, -.1), (.075, -.02, -.035), .036, .026), .02); e = uni(e, cone(P, (.075, -.02, -.035), (.05, -.03, -.1), .024, .02), .01); maille('bebe', e, ax, BORD, b)
    def pose(u):
        s = doux(u); b.rotation_euler = (0, math.radians(-16+32*s), 0); b.scale = (1+.05*s,)*3
        tour.rotation_euler = (0, 0, math.radians(-34+38*u)); g.scale = (1+.012*s, 1+.02*s, 1)

if nom == 'maison':
    socle(1.22); g = vide((-.08, .12, SOL), tour); g.scale = (.93,)*3; L, Pr, Ht = 1.36, .98, .8
    F = [(-L/2, 0), (L/2, 0), (L/2, Ht), (0, Ht+.62), (-L/2, Ht)]
    me = bpy.data.meshes.new('murs'); me.from_pydata([(x, -Pr/2, z) for x, z in F]+[(x, Pr/2, z) for x, z in F], [], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 9, 4), (4, 9, 5, 0)])
    mu = bpy.data.objects.new('murs', me); sc.collection.objects.link(mu); me.materials.append(BLANC); mu.parent = g
    def trou(c, t):
        k = boite(c, t, ENCRE, 0, g); k.hide_render = True; q = mu.modifiers.new('t', 'BOOLEAN'); q.object = k; q.operation = 'DIFFERENCE'; q.solver = 'EXACT'
    trou((-.22, -Pr/2, .3), (.4, .3, .62)); trou((.36, -Pr/2, .42), (.34, .12, .34))
    boite((-.22, -Pr/2+.135, .3), (.4, .02, .62), LUM, 0, g); boite((.36, -Pr/2+.05, .42), (.34, .02, .34), VERRE, 0, g)
    boite((.36, -Pr/2, .42), (.026, .05, .36), ENCRE, .008, g); boite((.36, -Pr/2, .42), (.36, .05, .026), ENCRE, .008, g)
    boite((.36, -Pr/2-.03, .235), (.44, .12, .04), ROSE, .012, g); boite((-.22, -Pr/2-.1, .02), (.52, .26, .05), ROSE, .014, g)
    a = math.atan2(.62, L/2); lg = math.hypot(.62, L/2)+.16
    for s in (-1, 1):
        t = boite((0, 0, 0), (lg, Pr+.26, .09), ROSE, .035, g); t.rotation_euler = (0, s*a, 0); t.location = (s*(math.cos(a)*lg/2-.005), 0, Ht+.62+.055-math.sin(a)*lg/2)
    boite((.4, .2, Ht+.5), (.2, .2, .52), ROSE, .025, g); boite((.4, .2, Ht+.77), (.26, .26, .07), ENCRE, .02, g)
    h = vide((-.42, -Pr/2-.005, 0), g); boite((.2, 0, .305), (.39, .045, .6), BORD, .014, h); sph((.335, -.045, .3), .024, PALE, h)
    pin = vide((.62, -.86, 0), g); P, ax = grille((-.24, -.24, -.02), (.24, .24, .68), .009)
    d = uni(boule(P, (0, 0, .44), .2), cone(P, (0, 0, .4), (0, 0, .045), .13, .022), .1); d = ote(d, np.maximum(np.sqrt(P[0]**2+(P[2]-.44)**2)-.085, P[1]), .012)
    maille('repere', d, ax, BORD, pin); sph((0, -.115, .44), (.09, .05, .09), BLANC, pin)
    def pose(u):
        h.rotation_euler = (0, 0, math.radians(-14-92*doux(u))); pin.location = (.62, -.86, .02+.34*abs(math.sin(math.pi*u))); tour.rotation_euler = (0, 0, math.radians(20-26*u))

# --- lumière et caméra
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; fond = w.node_tree.nodes['Background']; fond.inputs[0].default_value = (1, .965, .95, 1); fond.inputs[1].default_value = .5
def aire(p, vers, t, e, c=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'DISK'; l.size = t; l.energy = e; l.color = c; o = bpy.data.objects.new('a', l); o.location = p
    o.rotation_euler = (Vector(vers)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
aire((-2.9, -3.1, 6.2), (0, 0, .9), 3.4, 330, (1, .97, .93)); aire((4.4, -2.2, 2.6), (0, 0, .9), 3, 70, (1, .9, .9)); aire((1.5, 4.2, 4.2), (0, 0, 1), 2.4, 150)
bpy.ops.mesh.primitive_plane_add(size=30); bpy.context.object.is_shadow_catcher = True
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); co.location = (0, -cam_h, cible+cam_z)
co.rotation_euler = (Vector((0, 0, cible-.06))-co.location).to_track_quat('-Z', 'Y').to_euler(); c.sensor_width = 36; c.lens = 36*math.hypot(cam_h, cam_z)/echelle; sc.camera = co
r = sc.render; r.engine = 'CYCLES'; r.resolution_x = larg; r.resolution_y = larg*4//5; r.film_transparent = True
r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '16'
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.view_settings.exposure = float(os.environ.get('EXPO', '-.12'))
y = sc.cycles; y.samples = spp; y.use_adaptive_sampling = False; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'
y.max_bounces = 4; y.diffuse_bounces = 2; y.glossy_bounces = 2; y.transmission_bounces = 2; y.caustics_reflective = False; y.caustics_refractive = False; y.sample_clamp_indirect = 4
r.use_persistent_data = True; r.threads_mode = 'FIXED'; r.threads = 2
for u in us:
    sortie = f'{dossier}/{nom}-{round(u*1000):04d}.png'
    if os.path.exists(sortie) and os.environ.get('REPRISE'): continue
    pose(u); r.filepath = sortie; t = time.time(); bpy.ops.render.render(write_still=True); print('RENDU', nom, u, round(time.time()-t, 1), flush=True)
