import numpy as np, cv2, sys, json
S=sys.argv[1]
pts=[ # (x,z) modelo -> (u,v) original
 ((-282.6,-97.4),(1112.5,881)),((-192.6,-97.4),(1184,872)),((-192.6,-5),(1190.6,925)),((-282.6,-5),(1119,934)),
 ((-627,-151),(840.6,968.8)),((-1059.9,-102.4),(562.5,1056)),((44,0),(1357,916)),
]
A=[];bu=[];bv=[]
for (x,z),(u,v) in pts: A.append([x,z,1]); bu.append(u); bv.append(v)
A=np.array(A); pu,*_=np.linalg.lstsq(A,bu,rcond=None); pv,*_=np.linalg.lstsq(A,bv,rcond=None)
for (x,z),(u,v) in pts: print(round(pu@[x,z,1]-u,1), round(pv@[x,z,1]-v,1))
np.save(S+'/reyes_aff.npy',np.array([pu,pv]))
im=cv2.imread('bn_1829_reyes_plano_montevideo.jpg')
P=lambda x,z:(int(pu@[x,z,1]),int(pv@[x,z,1]))
xT=[-106,-187.6,-287.6,-388,-483.2,-578.5,-674.7,-772.8,-871.2,-966,-1059.9,-1154.9]
zL=[-479.6,-384.6,-295.3,-199.5,-102.4,0,97.5,199.8,294.8,389.8]
for x in xT: cv2.line(im,P(x,-500),P(x,420),(0,0,255),1)
for z in zL: cv2.line(im,P(-1200,z),P(0,z),(255,0,0),1)
cv2.imwrite(S+'/reyes_overlay.png', im[600:1350,450:1450])
