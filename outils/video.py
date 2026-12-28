# Images -> fond blanc, ombre fondue vers les bords -> aller-retour adouci -> mp4 (H.264) + image fixe
import sys,glob,os,subprocess,math,numpy as np
from PIL import Image
import cv2
D='/home/claude/atelier/soins3d'; S='/home/claude/lucie-kine/soins'; os.makedirs(S,exist_ok=True)
for n in sys.argv[1:]:
    fs=sorted(glob.glob(f'{D}/images/{n}-*.png')); assert len(fs)==36,(n,len(fs))
    T=f'{D}/plat/{n}'; os.makedirs(T,exist_ok=True); im=[]
    for f in fs:
        a=cv2.imread(f,cv2.IMREAD_UNCHANGED).astype(np.float32)/65535; h,w=a.shape[:2]; c,al=a[...,:3],a[...,3:]
        y,x=np.mgrid[0:h,0:w]; bord=np.minimum.reduce([x,w-1-x,y,h-1-y])/ (w*.11); m=np.clip(bord,0,1); m=(m*m*(3-2*m))[...,None]
        ombre=(c.max(2,keepdims=True)<.02)|(al<.55)            # zones d'ombre portée seulement
        al2=np.where(ombre,al*m,al); r=c*np.where(al>0,1,0)*np.where(ombre,al2/np.maximum(al,1e-4)*1,1)
        # couleurs non prémultipliées dans le PNG
        r=c*al2+(1-al2)
        e=((x/w*480-240)/180)**2+((y/h*384-321)/49)**2; hors=np.clip((e-.90)/.05,0,1)*(y/h*384>292); lum=r.min(2); sombre=1-np.clip((lum-.55)/.25,0,1)   # ombre au sol adoucie autour du socle
        k=(1-.62*hors*sombre)[...,None]; r=1-(1-r)*k; im.append(np.clip(r*255+.5,0,255).astype('uint8'))
    N=42; idx=[round(35*(.5-.5*math.cos(math.pi*k/N))) for k in range(N+1)]; ordre=idx+idx[-2::-1]
    for k,i in enumerate(ordre): cv2.imwrite(f'{T}/{k:03d}.png',im[i])
    for f in glob.glob(f'{T}/*.png'):
        if int(os.path.basename(f)[:3])>=len(ordre): os.remove(f)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','30','-i',f'{T}/%03d.png','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryslow','-crf','19','-tune','animation','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-movflags','+faststart',f'{S}/{n}.mp4'],check=True)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','30','-i',f'{T}/%03d.png','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libvpx-vp9','-b:v','0','-crf','27','-row-mt','1','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',f'{S}/{n}.webm'],check=True)
    Image.fromarray(im[0][...,::-1]).save(f'{S}/{n}.webp',quality=90,method=6)
    print(n,len(ordre),os.path.getsize(f'{S}/{n}.mp4')//1024,'Ko',os.path.getsize(f'{S}/{n}.webp')//1024,'Ko', 'coins',im[0][0,0],im[0][-1,-1])
