"""Prépare les vraies photos du cabinet : le texte MERCI est effacé du mur, rien d'autre n'est retouché."""
import cv2, numpy as np, glob
U='/mnt/user-data/attachments/46246729-bbbb-5023-893a-478ec0a37822/'
im=cv2.imread(U+'52a81742-1791793299103_image.png')
box=(632,108,955,350); x0,y0,x1,y1=box; r=im[y0:y1,x0:x1].copy()
loc=cv2.GaussianBlur(r,(0,0),18).astype(int); d=(r.astype(int)-loc).min(2); m=((d>9)&(r.min(2)>205)).astype(np.uint8)
hair=np.zeros_like(m); m=cv2.dilate(m,np.ones((13,13),np.uint8))
Y=np.arange(y0,y1)[:,None]; X=np.arange(x0,x1)[None,:]; m[(X<830)&(Y>206+np.clip(X-760,0,None)*.75)]=0  # on ne touche ni aux cheveux ni au pull
full=np.zeros(im.shape[:2],np.uint8); full[y0:y1,x0:x1]=m*255; cv2.imwrite('photos/masque.png',full)
out=cv2.inpaint(im,full,9,cv2.INPAINT_TELEA); bl=cv2.GaussianBlur(out,(0,0),7); g=np.random.default_rng(2).normal(0,1.6,im.shape[:2])[...,None]
a=cv2.GaussianBlur(full,(0,0),3)[...,None]/255.; out=np.clip(out*(1-a)+(bl+g)*a,0,255).astype(np.uint8)
out=out[26:1054,26:1054]; cv2.imwrite('photos/lucie.png',out)
E=[('84182e62-1791793306590_image.png','soins'),('b50a12e9-1791793314221_image.png','attente'),('b205ed26-1791793321164_image.png','reeducation')]
from PIL import Image
def ecrire(a,n,larg):
    p=Image.fromarray(cv2.cvtColor(a,cv2.COLOR_BGR2RGB))
    for w in larg:
        q=p.resize((w,round(p.height*w/p.width)),Image.LANCZOS) if w<p.width else p; q.save(f'photos/{n}-{w}.webp',quality=82,method=6)
for f,n in E: ecrire(cv2.imread(U+f),n,(560,1080))
ecrire(out[0:944,320:1028],'lucie',(480,708))
