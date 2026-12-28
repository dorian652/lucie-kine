"""Débruite la lumière calculée par Blender et l'écrit en image légère pour la page."""
import os; os.environ['OPENCV_IO_ENABLE_OPENEXR']='1'
import numpy as np, cv2, json, sys
os.environ['OPENCV_IO_ENABLE_OPENEXR']='1'
from PIL import Image
d=np.load('out/lumiere.npz'); C,S,a=d['ciel'],d['soleil'],d['a']
KC,KS=float(os.environ.get('KC',1.0)),float(os.environ.get('KS',1.0))
L=C*KC+S*KS
# hors îlots : on propage la valeur voisine pour éviter les liserés
m=(L.sum(-1)>1e-5).astype(np.uint8)
inp=L.astype(np.float32).copy()
for _ in range(28):
    k=cv2.blur(inp*m[...,None],(3,3)); w=cv2.blur(m.astype(np.float32),(3,3)); n=(m==0)&(w>0); inp[n]=k[n]/w[n][:,None]; m=(m|n.astype(np.uint8))
import pyoidn; L=pyoidn.denoise(np.ascontiguousarray(inp,dtype=np.float32),filter_type='RTLightmap'); L=cv2.GaussianBlur(L,(0,0),.7); L=L*np.array([float(x) for x in os.environ.get('TEINTE','1,1,1').split(',')],np.float32)
R=float(np.percentile(L,99.7)); R=max(R,1.0)
e=np.clip(L/R,0,1)**(1/2.2)*255+np.random.default_rng(1).uniform(-.5,.5,L.shape)
im=Image.fromarray(np.clip(np.round(e),0,255).astype(np.uint8)[::-1]); im.save('out/lumiere.webp',quality=90,method=6)
json.dump({'plage':R},open('out/lumiere.json','w')); print('plage',R,'moyenne',L.mean(),os.path.getsize('out/lumiere.webp')//1024,'Ko')
import bpy; i=bpy.data.images.load(os.path.abspath('out/env.exr')); i.colorspace_settings.name='Non-Color'; e=np.array(i.pixels[:],np.float32).reshape(i.size[1],i.size[0],4)[::-1,:,:3][...,::-1].copy(); e=np.roll(e,-e.shape[1]//4,axis=1); e=cv2.resize(e,(256,128),interpolation=cv2.INTER_AREA); cv2.imwrite('out/reflets.hdr',e.astype(np.float32)); print('reflets',e.mean(),e.max(),os.path.getsize('out/reflets.hdr')//1024,'Ko')
