"""Contours du nom de Lucie (police Jost, comme le lettrage de sa vitrine) pour les lettres en relief."""
import json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.boundsPen import BoundsPen
f=TTFont('node_modules/@fontsource-variable/jost/files/jost-latin-wght-normal.woff2'); f=instantiateVariableFont(f,{'wght':235}); gs=f.getGlyphSet(); cm=f.getBestCmap(); hm=f['hmtx']
out=[];X0=1e9;X1=-1e9;Y0=1e9;Y1=-1e9
INTER=880
for li,mot in enumerate(['Lucie','Delhaye']):
    x=0;y=-li*INTER
    for ch in mot:
        g=cm[ord(ch)]; b=BoundsPen(gs); gs[g].draw(b); p=DecomposingRecordingPen(gs); gs[g].draw(p); cmds=[]
        if ch==mot[0]: x-=b.bounds[0]
        for op,a in p.value:
            a=[(q[0]+x,q[1]+y) for q in a if q]
            if op=='moveTo': cmds.append(['M',*a[0]]); dep=a[0]; cur=a[0]
            elif op=='lineTo': cmds.append(['L',*a[0]]); cur=a[0]
            elif op=='qCurveTo':
                for i in range(len(a)-1):
                    c=a[i]; e=a[i+1] if i==len(a)-2 else ((a[i][0]+a[i+1][0])/2,(a[i][1]+a[i+1][1])/2); cmds.append(['Q',*c,*e]); cur=e
            elif op=='closePath': cmds.append(['L',*dep])
        X0=min(X0,b.bounds[0]+x);X1=max(X1,b.bounds[2]+x);Y0=min(Y0,b.bounds[1]+y);Y1=max(Y1,b.bounds[3]+y)
        out.append([[c if isinstance(c,str) else round(c,1) for c in k] for k in cmds]); x+=hm[g][0]
json.dump({'glyphes':out,'x0':X0,'x1':X1,'y0':Y0,'y1':Y1},open('out/enseigne.json','w')); print(X0,X1,Y0,Y1,f['head'].unitsPerEm)
