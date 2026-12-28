# Propositions d'image d'accueil, dans le style des objets 3D des soins.
# usage : python accueil3d.py <seance|cabinet|ballon|colonne|maman> <largeur> <échantillons> <sortie.png>
import sys, os, re
scene, largeur, ech, sortie = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'soins3d.py')).read()
sys.argv = ['x', 'aucun', '0', str(largeur), str(ech), '/tmp/rien']
exec(src[:src.index("if nom == 'genou':")])          # outils de modélisation et matières communes
A = lambda *v: np.array(v, float)
def norme(v): v = np.array(v, float); return v/np.linalg.norm(v)
PEAU = mat('peau', '#EFCDB9', .5, .2); BRUN = mat('brun', '#3A2620', .5, .3); CHATAIN = mat('chatain', '#6B4632', .5, .3); GRIS = mat('gris', '#B9B2AE', .5, .15)
BOIS = mat('bois', '#D2A97F', .5, .2); MUR = mat('mur', '#D9AD9E', .75, 0); FOND = mat('fond', '#E6D3CC', .9, 0); CREME = mat('creme', '#F4E9DF', .55, .15); TAPIS = mat('tapis', '#CFC6BC', .9, 0)
SOLB = mat('solb', '#D9B790', .55, .15); VITRE = mat('vitre', '#F4F8FA', .2, .3, .55); PAILLE = mat('paille', '#DDBF90', .8, 0)

def forme(n, fn, pts, marge, m, parent=None, res=.0135):
    q = np.array(pts, float); P, ax = grille(q.min(0)-marge, q.max(0)+marge, res); return maille(n, fn(P), ax, m, parent)
def os2(a, c, l1, l2, pole):
    a, c = A(*a), A(*c); d = c-a; L = np.linalg.norm(d); L2 = min(L, (l1+l2)*.999); d = d/L; c = a+d*L2
    x = (l1*l1-l2*l2+L2*L2)/(2*L2); h = math.sqrt(max(0, l1*l1-x*x)); p = A(*pole); p = norme(p-d*(p@d)); return a+d*x+p*h, c
def loc(P, c, f, s, u): return [sum((P[i]-c[i])*e[i] for i in range(3)) for e in (f, s, u)]

def perso(bassin, haut, avant, mains, pieds, poles_c, poles_g, f=None, u=None, cheveux='chignon', cc=ENCRE, top=ROSE, bas=ENCRE, chaussures=BLANC, dirpieds=None, dirmains=None, penche_tete=0, parent=None, ventre=0, manches=.55, tunique=.02, pull=False, visage=False):
    b = A(*bassin); up = norme(haut); av = A(*avant); av = norme(av-up*(av@up)); s = np.cross(up, av)       # s : côté gauche du personnage
    po = b+up*.42; cou = b+up*.565; f = norme(f) if f is not None else av; u = norme(u) if u is not None else up; f = norme(f-u*(f@u)); sd = np.cross(u, f)
    te = cou+u*.215+f*.02
    ep = [po+up*.075+s*k*.195 for k in (1, -1)]; ha = [b-up*.02+s*k*.095 for k in (1, -1)]
    co, ma = zip(*[os2(ep[i], mains[i], .30, .275, poles_c[i]) for i in (0, 1)]); ge, ch = zip(*[os2(ha[i], pieds[i], .42, .41, poles_g[i]) for i in (0, 1)])
    dp = dirpieds or [av, av]
    def F_haut(P):
        d = uni(cone(P, b+up*.12, po, .16, .168), cone(P, ep[0], ep[1], .082, .082), .13); d = uni(d, cone(P, b+up*(.05-tunique)+s*.082, b+up*(.05-tunique)-s*.082, .158, .158), .11)
        if ventre: d = uni(d, boule(P, b+up*.17+av*.11, ventre), .12)
        for i in (0, 1):
            d = uni(d, cone(P, ep[i], ep[i]+(co[i]-ep[i])*(1 if pull else manches), .082, .074), .03)
            if pull: d = uni(d, cone(P, co[i], co[i]+(ma[i]-co[i])*.86, .073, .062), .03)
        return d
    forme('haut', F_haut, [b-up*tunique-up*.1, po, *ep, *co, *(ma if pull else []), b+up*.17+av*.11], .2+ventre, top, parent, .006 if pull else .0135)
    if pull:                                                          # rayures du pull : couleur par sommet
        me = sorted((m for m in bpy.data.meshes if m.name.startswith('haut')), key=lambda m: m.name)[-1]
        X = np.zeros(len(me.vertices)*3, 'f'); me.vertices.foreach_get('co', X); X = X.reshape(-1, 3); T = [X[:, 0], X[:, 1], X[:, 2]]
        dt = cone(T, b, po+up*.02, .165, .19); par = (X-b)@up+.012
        for i in (0, 1):
            d1, d2 = cone(T, ep[i], co[i], .08, .074), cone(T, co[i], ma[i], .072, .06); e1 = norme(co[i]-ep[i]); e2 = norme(ma[i]-co[i]); L1 = np.linalg.norm(co[i]-ep[i])
            t1 = np.clip((X-ep[i])@e1, 0, L1); t2 = L1+np.clip((X-co[i])@e2, 0, 1); bras_ = np.minimum(d1, d2) < dt; par = np.where(bras_, np.where(d1 < d2, t1, t2)+.055, par)
        k = np.clip((np.abs((par/.128) % 1-.5)-.25)*22+.5, 0, 1)[:, None]; C = A(*lin('#1D1E22')[:3])*(1-k)+A(*lin('#EBDCC2')[:3])*k
        at = me.color_attributes.new('raies', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1))], 1).astype('f').ravel())
    def F_bas(P):
        d = uni(cone(P, ha[0], ha[1], .135, .135), cone(P, b, b+up*.06, .15, .15), .08)
        for i in (0, 1): d = uni(d, uni(cone(P, ha[i], ge[i], .128, .088), cone(P, ge[i], ge[i]+(ch[i]-ge[i])*.86, .088, .062), .03), .035)
        return d
    forme('bas', F_bas, [*ha, *ge, *ch, b], .2, bas, parent)
    for i in (0, 1):
        dm = norme(dirmains[i]) if dirmains and dirmains[i] is not None else norme(ma[i]-co[i])
        forme('bras', lambda P: uni(uni(cone(P, ep[i]+(co[i]-ep[i])*.3, co[i], .066, .056), cone(P, co[i], ma[i], .056, .041), .02), cone(P, ma[i], ma[i]+dm*.085, .046, .036), .025), [ep[i], co[i], ma[i], ma[i]+dm*.1], .1, PEAU, parent, .011)
        d = norme(dp[i]); n = norme(np.cross(np.cross(d, ge[i]-ch[i]), d))
        forme('cheville', lambda P: cone(P, ge[i]+(ch[i]-ge[i])*.75, ch[i], .05, .044), [ge[i], ch[i]], .08, PEAU, parent)
        forme('pied', lambda P: uni(cone(P, ch[i]-d*.035-n*.03, ch[i]+d*.15-n*.045, .062, .052), cone(P, ch[i]-d*.01, ch[i]-d*.01+n*.01, .056, .052), .03), [ch[i]-d*.1, ch[i]+d*.2, ch[i]-n*.05], .09, chaussures, parent, .011)
    forme('cou', lambda P: cone(P, cou-up*.05, te-u*.08, .066, .06), [cou, te], .1, PEAU, parent)
    forme('tete', lambda P: ell(loc(P, te, f, sd, u), (0, 0, 0), (.148, .138, .172)), [te], .2, PEAU, parent, .011)
    if visage:
        F = lambda x, y, z: tuple(te+f*x+sd*y+u*z)
        for k in (1, -1):
            o = sph(F(.136, .05*k, .018), (.013, .013, .019), ENCRE, parent); sph(F(.121, .078*k, -.032), (.022, .022, .015), ROSE, parent)
            tube([F(.139-1.3*y*y, y, .062-.22*abs(abs(y)-.05)*(1 if abs(y) > .05 else .25)) for y in np.linspace(.05*k-.021, .05*k+.021, 9)], .0042, cc, parent)
        forme('sourire', lambda P: (lambda Q: np.maximum(ell(Q, (.112, 0, -.042), (.036, .046, .040)), Q[2]+.044))(loc(P, te, f, sd, u)), [F(.12, 0, -.05)], .07, BLANC, parent, .003)
        tube([F(.1395-1.15*y*y, y, -.0425+1.2*y*y) for y in np.linspace(-.047, .047, 15)], .0045, BORD, parent)
        tube([F(.139-1.15*y*y-.35*(.046-abs(y))*.2, y, -.043-.038*math.sqrt(max(0, 1-(y/.047)**2))) for y in np.linspace(-.047, .047, 25)], .0045, BORD, parent)
    if cheveux == 'boucles':
        pts = []; N = 120
        for k in range(N):                                            # calotte ondulée
            z = 1-2*(k+.5)/N; r = math.sqrt(1-z*z); t = k*2.39996; x, y = r*math.cos(t), r*math.sin(t)
            if x*.95-z*.62 < .10 and z > -.55: pts.append((A(x*.158-.012, y*.156, z*.183+.014), .044+.016*((k*7) % 5)/4))
        for m in range(15):                                           # mèches qui tombent sur les épaules
            t = math.radians(74+212*m/14); lg = 6 if 2 < m < 12 else 5
            for q in range(lg*2):
                z = -.01-q*.022-.012*(m % 3); w = q*.95+m*2.1; e = 1+.10*q/lg
                pts.append((A(math.cos(t)*.150*e-.022+.020*math.cos(w), math.sin(t)*.172*e+.020*math.sin(w), z), .043-.0012*q+.006*(m % 2)))
        def F_ch(P):
            Q = loc(P, te, f, sd, u); d = np.maximum(ell(Q, (-.022, 0, .02), (.165, .16, .182)), Q[0]*.95-Q[2]*.62-.012)
            for c0, r0 in pts: d = uni(d, boule(Q, c0, r0), .010)
            return d
        forme('cheveux', F_ch, [te], .36, cc, parent, .0075)
    else:
        def F_ch(P):
            Q = loc(P, te, f, sd, u); d = np.maximum(ell(Q, (-.022, 0, .025), (.168, .162, .18)), Q[0]*.92-Q[2]*.62-.02)
            if cheveux == 'chignon': d = uni(d, boule(Q, (-.185, 0, .115), .088), .03)
            if cheveux == 'long': d = uni(d, uni(cone(Q, (-.09, 0, 0), (-.13, 0, -.24), .115, .075), cone(Q, (-.05, .09, 0), (-.08, .1, -.18), .06, .05), .05), .05)
            return d
        forme('cheveux', F_ch, [te], .38, cc, parent, .0115)
    return dict(tete=te, mains=ma, coudes=co, genoux=ge, chevilles=ch, epaules=ep)

def table(x0, x1, y, h, larg, parent=None):
    L = x1-x0; m = (x0+x1)/2
    boite((m, y, h-.07), (L, larg, .13), CREME, .055, parent); boite((m, y, h-.155), (L-.05, larg-.06, .05), ENCRE, .02, parent)
    for k in (-1, 1):
        boite((m+k*(L*.5-.32), y, h/2-.05), (.09, .12, h-.25), BLANC, .025, parent); boite((m+k*(L*.5-.32), y, .045), (.12, larg-.06, .07), BLANC, .025, parent)
    boite((m, y, .05), (L-.7, .1, .06), BLANC, .02, parent); boite((m, y, h*.45), (L-.75, .07, .07), BLANC, .02, parent)
def plante(c, r=.07, parent=None, n=26, ht=.5):
    forme('vase', lambda P: uni(boule(P, (c[0], c[1], c[2]+r*.95), r), cone(P, (c[0], c[1], c[2]+r), (c[0], c[1], c[2]+r*2.5), r*.5, r*.36), .03), [c, (c[0], c[1], c[2]+r*2.6)], r*1.3, CREME, parent, r/9)
    rg = np.random.default_rng(3)
    for k in range(n):
        a = rg.uniform(0, 6.28); e = rg.uniform(.03, .3); q = A(math.cos(a)*e, math.sin(a)*e, 1)*ht*rg.uniform(.75, 1.05); p = A(*c)+(0, 0, r*2.3)
        tube([tuple(p+q*t+A(math.cos(a), math.sin(a), 0)*.05*t*t) for t in np.linspace(0, 1, 7)], .0035, PAILLE, parent)
        fin = p+q+A(math.cos(a), math.sin(a), 0)*.05; o = sph(tuple(fin), (.016, .016, .05), PAILLE, parent); o.rotation_euler = (Vector(tuple(q))).to_track_quat('Z', 'Y').to_euler()

cam = dict(pos=(3.2, -8.2, 3.3), vise=(0, 0, .95), larg=3.3); fond = True
if scene == 'seance':
    cyl((0, 0, .05), 1.72, .1, BLANC, .04, tour, 200); g = vide((-.12, -.05, .1), tour); h = .80
    table(-1.12, 1.08, 0, h, .74, g); boite((-.84, 0, h+.035), (.42, .5, .09), ROSE, .042, g)
    # patiente couchée, jambe gauche soutenue
    perso((.02, 0, h+.145), (-1, 0, .03), (0, 0, 1), [(.02, -.32, h+.07), (.02, .30, h+.07)], [(.84, -.12, h+.075), (.70, .10, h+.50)],
          [(0, -1, .1), (0, 1, .1)], [(0, 0, 1), (-.2, 0, 1)], f=(.12, 0, 1), u=(-1, 0, .12), cheveux='chignon', cc=CHATAIN, top=ROSE, bas=GRIS, chaussures=CREME, dirpieds=[(.25, -.1, 1), (.75, 0, .75)], parent=g, tunique=.0)
    # Lucie, debout derrière la table
    perso((.52, .66, .86), (-.02, -.16, 1), (-.1, -1, 0), [(.70, .17, h+.40), (.36, .19, h+.36)], [(.62, .68, .07), (.42, .70, .07)],
          [(1, .1, -.4), (-1, .1, -.4)], [(0, -1, 0), (0, -1, 0)], f=(-.05, -1, -.42), u=(0, -.38, 1), cheveux='boucles', cc=BRUN, top=BORD, bas=ENCRE, dirmains=[(-.5, -.7, .2), (.5, -.7, .25)], parent=g, tunique=.08, manches=.62)
    sph((-1.18, .72, .30), .30, BORD, g)
    cam = dict(pos=(1.9, -8.6, 3.5), vise=(-.03, 0, .80), larg=3.75)

if scene == 'ballon':
    cyl((0, 0, .05), 1.3, .1, BLANC, .04, tour, 200); g = vide((.05, 0, .1), tour)
    forme('tapis', lambda P: np.maximum(np.maximum(np.abs(P[0]+.02)-.86, np.abs(P[1]+.12)-.4), np.abs(P[2]-.012)-.006)-.008, [(-.9, -.55, 0), (.9, .32, .03)], .04, ROSE, g, .012)
    sph((0, .04, .43), (.455, .455, .41), BORD, g)
    perso((0, .0, .93), (-.30, 0, 1), (.1, -1, 0), [(-.44, -.05, 2.02), (-.47, -.06, .80)], [(.38, -.56, .09), (-.32, -.56, .09)],
          [(.8, 0, .8), (-1, -.1, .1)], [(.5, -1, .6), (-.5, -1, .6)], f=(-.05, -1, .02), u=(-.38, 0, 1), cheveux='chignon', cc=ENCRE, top=CREME, bas=ENCRE, dirpieds=[(.35, -1, 0), (-.35, -1, 0)], dirmains=[(-1, 0, .25), (.25, -.1, -1)], parent=g, tunique=.02, manches=.35)
    cam = dict(pos=(2.6, -8.4, 2.6), vise=(-.02, 0, .96), larg=3.0)

if scene == 'maman':
    cyl((0, 0, .05), 1.25, .1, BLANC, .04, tour, 200); g = vide((0, 0, .1), tour)
    m = perso((.30, 0, .86), (.02, .03, 1), (-.32, -1, 0), [(.13, -.36, 1.12), (.40, -.40, 1.05)], [(.40, .0, .07), (.22, .02, .07)],
          [(1, -.1, -.5), (-1, -.1, -.5)], [(0, -1, 0), (0, -1, 0)], f=(-.42, -1, -.5), u=(-.1, -.36, 1), cheveux='long', cc=CHATAIN, top=ROSE, bas=GRIS, dirmains=[(-1, .1, .2), (1, -.1, .1)], parent=g, tunique=.05, manches=.9)
    c0 = A(.30, -.30, 1.20)     # bébé emmailloté dans les bras
    forme('lange', lambda P: uni(cone(P, c0+(.16, .02, -.04), c0+(-.10, .0, .02), .085, .11), ell(P, c0+(-.12, -.0, .05), (.11, .11, .11)), .05), [c0+(.2, 0, 0), c0-(.2, 0, 0)], .16, CREME, g, .01)
    sph(tuple(c0+(-.155, -.045, .105)), (.082, .08, .085), PEAU, g)
    forme('bonnet', lambda P: np.maximum(ell(P, c0+(-.158, -.043, .108), (.092, .09, .094)), (P[0]-c0[0]+.155)*.8-(P[2]-c0[2]-.105)*.75+.012), [c0+(-.158, -.043, .108)], .13, BORD, g, .007)
    perso((-.34, .06, .88), (.05, -.02, 1), (.42, -1, 0), [(-.03, -.27, 1.14), (-.66, .02, .80)], [(-.24, .06, .07), (-.42, .05, .07)],
          [(.1, .3, -1), (-1, .4, 0)], [(0, -1, 0), (0, -1, 0)], f=(.75, -1, -.28), u=(.12, -.14, 1), cheveux='boucles', cc=BRUN, top=BORD, bas=ENCRE, dirmains=[(1, -.2, .25), (.1, -.15, -1)], parent=g, tunique=.09, manches=.62)
    cam = dict(pos=(.9, -8.8, 2.5), vise=(0, 0, .97), larg=2.8)

if scene == 'colonne':
    cyl((0, 0, .05), 1.05, .1, BLANC, .04, tour, 200)
    # le bassin vient du script des soins
    b = src[src.index("if nom == 'bassin':"):src.index("if nom == 'grossesse':")]
    b = b.split('\n', 1)[1]; b = '\n'.join(l[4:] for l in b.split('\n')).replace('socle(); g = vide((0, 0, 1.02), tour)', 'g = vide((0, 0, .66), tour); g.scale = (.62,)*3').replace("tube([(0, .36, SOL-1.02), (0, .42, -.45), (0, .42, .2)], .035, ENCRE, g); cyl((0, .36, SOL+.03-1.02), .24, .06, ENCRE, .02, g)", '')
    b = re.sub(r'\nP, ax = grille\(\(-\.4, \.1, \.5\).*?\nsph\(\(0, \.4, \.615\).*?BORD, g\); ', '\n', b, flags=re.S)
    exec(b); pose(.55); tour.rotation_euler = (0, 0, 0)
    # vertèbre type, puis 24 copies le long d'une courbe naturelle
    P, ax = grille((-.62, -.4, -.3), (.62, .95, .3), .017)
    v = np.maximum(np.sqrt((P[0]/1.22)**2+P[1]**2)-.235, np.abs(P[2])-.105)-.035; v = uni(v, ell(P, (0, 0, 0), (.29, .235, .11)), .02)
    Q = [np.abs(P[0]), P[1], P[2]]; v = uni(v, cone(Q, (.13, .18, .04), (.13, .40, .03), .05, .045), .05); v = uni(v, cone(Q, (.13, .40, .03), (.0, .47, .01), .05, .05), .05)
    v = uni(v, cone(Q, (.14, .37, .03), (.46, .44, .06), .05, .042), .05); v = uni(v, ell(Q, (.47, .445, .065), (.06, .05, .055)), .04); v = uni(v, cone(P, (0, .46, .01), (0, .80, -.10), .052, .05), .05); v = uni(v, ell(P, (0, .80, -.10), (.05, .075, .07)), .04)
    base = maille('v', v, ax, OS); base.hide_render = True
    z = 1.17; y = .245; n = 24
    for k in range(n):
        t = k/(n-1); e = .80-.47*t**.9
        courbe = lambda q: .245-.10*math.sin(min(1, q*4.2)*math.pi)*(q < .238)+.115*math.sin(max(0, min(1, (q-.2)/.52))*math.pi)-.055*math.sin(max(0, (q-.72)/.28)*math.pi)-.05*q
        y0, y1 = courbe(t), courbe(min(1, t+.02)); hz = .285*e
        a = math.atan2(-(y1-y0), .035); o = bpy.data.objects.new('v', base.data); sc.collection.objects.link(o); q = o.modifiers.new('l', 'SMOOTH'); q.iterations = 3
        o.scale = (e*.86, e*.86, e*.92); o.location = (0, y0, z); o.rotation_euler = (a*.55, 0, 0); o.parent = tour
        d = sph((0, y0, z-hz*.5-.006*e), (.27*e*.86, .235*e*.86, .062*e), BORD, tour); d.rotation_euler = (a*.55, 0, 0)
        z += hz+.045*e
    tube([(0, .36, .1), (0, .36, .5), (0, .30, .8)], .022, ENCRE, tour); cyl((0, .36, .13), .17, .05, ENCRE, .018, tour)
    tour.rotation_euler = (0, 0, math.radians(-52))
    cam = dict(pos=(.6, -8.8, 2.3), vise=(0, 0, z*.43), larg=z*1.34)

if scene == 'cabinet':
    g = vide((0, 0, 0), tour); W, Dp, Hh = 3.5, 2.7, 1.75; x0, y1 = -W/2, Dp/2
    boite((0, 0, -.06), (W+.16, Dp+.16, .12), BLANC, .04, g)
    for i in range(9):                                       # parquet
        yb = -Dp/2+(i+.5)*Dp/9; dec = (i*.37) % 1
        for j in range(-1, 3):
            a, b2 = max(x0, x0+(j+dec)*1.45), min(-x0, x0+(j+1+dec)*1.45)
            if b2-a > .05: boite(((a+b2)/2, yb, .012), (b2-a-.012, Dp/9-.012, .03), SOLB, .006, g)
    def mur(orig, le, axe, trous, m, ep=.10):
        # panneau troué : bandes verticales autour des ouvertures
        xs = sorted({0, le, *[t[0] for t in trous], *[t[1] for t in trous]})
        for a, b2 in zip(xs, xs[1:]):
            t = [q for q in trous if q[0] <= a and q[1] >= b2]; zs = [(0, Hh)] if not t else [(0, t[0][2]), (t[0][3], Hh)]
            for z0, z1 in zs:
                if z1-z0 < .01: continue
                c = A(*orig)+A(*axe)*(a+b2)/2; tl = b2-a; dim = (tl if axe[0] else ep, tl if axe[1] else ep, z1-z0); boite((c[0], c[1], (z0+z1)/2+.02), dim, m, 0, g)
        for q in trous:
            c = A(*orig)+A(*axe)*(q[0]+q[1])/2; l, hh, zc = q[1]-q[0], q[3]-q[2], (q[2]+q[3])/2+.02; dim = lambda a, h2, e: (a if axe[0] else e, a if axe[1] else e, h2)
            boite((c[0], c[1], zc), dim(l, hh, .02), VITRE, 0, g)
            for k in (-1, 1): boite((c[0], c[1], zc+k*(hh/2-.02)), dim(l, .045, .07), ENCRE, .006, g); d = A(*axe)*k*(l/2-.02); boite((c[0]+d[0], c[1]+d[1], zc), dim(.045, hh, .07), ENCRE, .006, g)
            if l > .7: boite((c[0], c[1], zc), dim(.04, hh, .06), ENCRE, .006, g)
    mur((x0, y1+.05, 0), W, (1, 0, 0), [(.28, 1.18, 1.10, 1.42), (2.0, 2.95, 1.10, 1.42)], MUR); mur((x0-.05, y1+.1, 0), Dp+.1, (0, -1, 0), [(.75, 1.4, 0.02, 1.42)], CREME)
    table(-.75, 1.05, -.42, .62, .62, g)
    forme('coussin', lambda P: uni(uni(cone(P, (-.68, -.62, .71), (-.42, -.62, .70), .085, .08), cone(P, (-.68, -.22, .71), (-.42, -.22, .70), .085, .08), .02), cone(P, (-.70, -.60, .71), (-.70, -.24, .71), .09, .09), .06), [(-.75, -.65, .7), (-.4, -.2, .72)], .12, ROSE, g, .012)
    forme('tapis', lambda P: np.maximum(np.maximum(np.abs(P[0]-.15)-1.12, np.abs(P[1]+.42)-.52), np.abs(P[2]-.035)-.004)-.008, [(-1.05, -1.0, .03), (1.35, .15, .04)], .05, TAPIS, g, .014)
    sph((-1.38, .96, .31), .28, BORD, g)
    for x, r, hh, m in [(-.98, .095, .78, GRIS), (-.76, .10, .5, ENCRE)]: cyl((x, 1.14, hh/2+.03), r, hh, m, .02, g)
    boite((.22, 1.13, .36), (1.05, .36, .66), BLANC, .02, g); boite((.55, 1.10, .715), (1.75, .44, .045), BOIS, .015, g); boite((1.39, 1.10, .36), (.05, .4, .68), BLANC, .01, g)
    for i in range(3): boite((.22, .945, .16+.2*i), (1.0, .012, .012), PALE, .003, g)
    for x in (.62, 1.12):
        cyl((x, .66, .5), .15, .06, GRIS, .025, g); boite((x, .55, .63), (.28, .045, .24), GRIS, .02, g)
        for k in range(4): a = math.pi/4+k*math.pi/2; tube([(x+.09*math.cos(a), .66+.09*math.sin(a), .47), (x+.15*math.cos(a), .66+.15*math.sin(a), .03)], .010, ENCRE, g)
    boite((.0, 1.22, 1.24), (.62, .16, .035), BOIS, .01, g); boite((-.16, 1.20, 1.305), (.09, .06, .1), CREME, .012, g); boite((.1, 1.20, 1.30), (.16, .08, .085), GRIS, .012, g)
    plante((1.24, 1.08, .74), .055, g, 24, .36)
    for k, m in enumerate((PALE, ROSE, BORD)):
        yc = -.52-.30*k; boite((x0+.012, yc, 1.12), (.025, .235, .32), BOIS, .006, g); boite((x0+.026, yc, 1.12), (.008, .195, .28), CREME, 0, g); c = cyl((x0+.032, yc, 1.12), .055, .008, m, 0, g); c.rotation_euler = (0, math.pi/2, 0)
    # Lucie comme sur sa photo : assise au bord de la table, un bras levé, pull rayé et jean
    PULL = mat('pull', '#FFFFFF', .85, 0); nt = PULL.node_tree; an = nt.nodes.new('ShaderNodeAttribute'); an.attribute_name = 'raies'; nt.links.new(an.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    JEAN = mat('jean', '#8FA9BD', .8, 0); CROCS = mat('crocs', '#A9ABAE', .35, .3); K = .86; v = vide((.22, -.60, .03), g); v.scale = (K,)*3; ht = (.615-.03)/K
    q = perso((0, 0, ht+.13), (.17, .13, 1), (.45, -.9, 0), [(.37, .22, ht+.055), (-.40, -.22, ht+1.09)], [(-.22, -.50, .075), (-.36, -.47, .085)],
          [(.3, .4, 0), (-1, -.2, -.3)], [(.2, -1, .6), (.2, -1, .6)], f=(.52, -1, .30), u=(.10, .30, 1), cheveux='boucles', cc=BRUN, top=PULL, bas=JEAN, chaussures=CROCS, dirpieds=[(.05, -1, 0), (-.35, -1, 0)], dirmains=[(.8, .3, -.12), (-.18, -.1, 1)], parent=v, tunique=.05, pull=True, visage=True)
    d = norme(q['mains'][1]-q['coudes'][1]); bpy.ops.mesh.primitive_torus_add(major_radius=.05, minor_radius=.021, major_segments=48, minor_segments=16, location=tuple(q['mains'][1]-d*.01)); o = bpy.context.object; o.rotation_euler = Vector(tuple(d)).to_track_quat('Z', 'Y').to_euler(); fini(o, BORD, 0, v)
    cam = dict(pos=(5.4, -7.4, 5.6), vise=(-.02, .1, .52), larg=float(os.environ.get('LARG', '5.2')))

# --- fond de studio, lumière, caméra
prof = [(-9, 0), (3.2, 0)]+[(3.2+2.2*math.sin(a), 2.2-2.2*math.cos(a)) for a in np.linspace(.1, math.pi/2, 14)]+[(5.4, 12)]
bas_z = -.12 if scene == 'cabinet' else 0
me = bpy.data.meshes.new('fond'); me.from_pydata([(x, y, z+bas_z) for x in (-14, 14) for y, z in prof], [], [(i, i+1, i+1+len(prof), i+len(prof)) for i in range(len(prof)-1)]); fo = bpy.data.objects.new('fond', me); sc.collection.objects.link(fo); me.materials.append(FOND); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, .965, .95, 1); bg.inputs[1].default_value = .72
def aire(p, vers, t, e, c=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'DISK'; l.size = t; l.energy = e; l.color = c; o = bpy.data.objects.new('a', l); o.location = p
    o.rotation_euler = (Vector(vers)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
aire((-3.6, -3.9, 6.6), (0, 0, .8), 2.8, 370, (1, .97, .93)); aire((5, -3, 3), (0, 0, .9), 3, 90, (1, .9, .88)); aire((2.4, 2.6, 5.5), (0, 0, 1), 2.4, 130)
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); co.location = cam['pos']; vi = Vector(cam['vise']); co.rotation_euler = (vi-co.location).to_track_quat('-Z', 'Y').to_euler(); c.sensor_width = 36; c.lens = 36*(vi-co.location).length/cam['larg']; sc.camera = co
r = sc.render; r.engine = 'CYCLES'; r.resolution_x = largeur; r.resolution_y = largeur; r.image_settings.file_format = 'PNG'; r.filepath = os.path.abspath(sortie)
sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = float(os.environ.get('EXPO', '-.2'))
y = sc.cycles; y.samples = ech; y.use_adaptive_sampling = False; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.max_bounces = 5; y.diffuse_bounces = 3; y.glossy_bounces = 2; y.caustics_reflective = False; y.caustics_refractive = False; y.sample_clamp_indirect = 4
r.threads_mode = 'FIXED'; r.threads = 2
t = time.time(); bpy.ops.render.render(write_still=True); print('RENDU', scene, round(time.time()-t, 1), flush=True)
