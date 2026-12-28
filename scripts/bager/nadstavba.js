// ===== nadstavba podľa skutočných strojov (vkladá scripts/bager/zostav.mjs) =====
// O = {xr: zadok, d1: predné dvierka, d2: dvierka motora}; x dopredu, y hore, z vpravo
const XR=-TAIL,X1=O.d1?O.d1[1]:-.4,X2=O.d2[1],WS=1.287;
const plocha=(g,m,x,y,s,off=0)=>U(g,m,x,y,s*(WS+.002+off),0,s<0?PI:0,0);
M.badge=sticker('Odznak',canvas(360,96,(g,w,h)=>{g.fillStyle='#0b0b0c';g.beginPath();g.moveTo(0,h);g.lineTo(52,0);g.lineTo(w,0);g.lineTo(w,h);g.fill();g.fillStyle='#f3f3f0';g.font='italic 900 74px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('VG',w*.57,h*.54)}));
// doska s otvorom: po lúčoch zo stredu, bez triangulácie (tá pri týchto tvaroch zlyháva)
function ramik(o,h,w,b,s){let cx0=0,cy0=0;for(const q of h){cx0+=q[0]/h.length;cy0+=q[1]/h.length}
 const uh=[...new Set([...o,...h].map(q=>+Math.atan2(q[1]-cy0,q[0]-cx0).toFixed(4)))].sort((a,b)=>a-b);
 const luc=(L,t)=>{const dx=Math.cos(t),dy=Math.sin(t);let m=0;L.forEach((p,i)=>{const q=L[(i+1)%L.length],ex=q[0]-p[0],ey=q[1]-p[1],d=dx*ey-dy*ex;if(Math.abs(d)<1e-9)return;const px=p[0]-cx0,py=p[1]-cy0,r=(px*ey-py*ex)/d,k=(px*dy-py*dx)/d;if(r>0&&k>-1e-4&&k<1.0001)m=Math.max(m,r)});return m};
 const O=uh.map(t=>luc(o,t)),H=uh.map(t=>luc(h,t)),R=[[H,0,-w/2],[H,0,w/2-b],[H,b*.35,w/2-b*.3],[H,b,w/2],[O,-b,w/2],[O,-b*.35,w/2-b*.3],[O,0,w/2-b],[O,0,-w/2]],P=[],n=uh.length;
 const v=(k,i)=>{const[r,d,z]=R[k],t=uh[i%n],l=r[i%n]+d;P.push(cx0+Math.cos(t)*l,cy0+Math.sin(t)*l,z*s)};
 for(let k=0;k<R.length-1;k++)for(let i=0;i<n;i++)for(const[x,y]of s>0?[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]:[[0,0],[1,1],[1,0],[0,0],[0,1],[1,1]])v(k+x,i+y);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));return BGU.toCreasedNormals(g,.55)}
const hood=node('Kapota',upper,-.4,2.09-Y0,0);
{ // spodný žltý lem s rohovou mriežkou
 for(const s of[-1,1])U(ext([[X2,1.05,.02],[1.0,1.05,.02],[1.0,1.3,.01],[X2,1.3,.01]],.06,.014,3),M.paint,0,0,s*(WS-.03));
 U(plan(poly([[.98,1.287],[1.5,1.287,.1],[1.52,1.1,.06],[1.52,.42,.04],[.98,.42]]),1.05,1.3,.018,4),M.paint);U(plan(poly([[.98,-1.287],[1.5,-1.287,.1],[1.52,-1.1,.06],[1.52,-.5,.04],[.98,-.5]]),1.05,1.3,.018,4),M.dark);
 for(let i=0;i<4;i++)for(let j=0;j<5;j++)if(!((i==0||i==3)&&(j==0||j==4)))U(new THREE.CylinderGeometry(.0165,.0165,.004,6),M.gloss,1.17+i*.04+(j%2)*.02,1.107+j*.034,-WS-.0005,PI/2,0,0);
 U(box(1.1,.2,1.6,.02),M.dark,-.9+.0,1.2,0);
 // jadro a strecha
 U(box(-.4-X2+.02,.95,2.4,.02),M.gloss,(-.4+X2)/2,1.76,0);U(plan(poly([[-.405,1.27,.02],[X2,1.27],[X2,-1.27],[-.405,-1.27,.02]]),2.235,2.285,.018,4),M.paint);
 // protizávažie: jeden odliatok s hranou, zadné svetlá a logo
 const zav=[[X2-.012,WS,.01],[XR+.24,WS,.14],[XR,1.0,.24],[XR,-1.0,.24],[XR+.24,-WS,.14],[X2-.012,-WS,.01]];
 U(plan(poly(zav),1.05,2.27,.05,6,16),M.paint);U(plan(poly(zav.map(([x,z,r])=>[x<X2-.1?x-.006:x,z*1.003,r])),1.3,1.306,0,1,16),M.gloss);
 for(const s of[-1,1]){U(ext([[-.05,-.17,.02],[.04,-.17,.02],[.075,.17,.02],[-.015,.17,.02]],.03,.008,2),M.red,XR+.118,1.86,s*1.146,0,s*PI*.27+PI/2,0);U(cy(.045,.07,20),M.gloss,XR+.35,2.3,s*.7);U(new THREE.TorusGeometry(.06,.018,10,24),M.dark,XR+.35,2.34,s*.7)}
 U(new THREE.PlaneGeometry(1.24,.617),M.text,XR-.003,1.7,0,0,-PI/2,0);U(new THREE.SphereGeometry(.045,20,12),M.gloss,XR+.06,2.29,0);
 for(const s of[-1,1]){ // dvierka
  if(O.d1){const[a,b]=O.d1;U(ext([[b+.006,1.312,.012],[a-.004,1.312,.012],[a-.004,2.232,.03],[b+.006,2.232,.012]],.05,.012,3),M.paint,0,0,s*(WS-.025))}
  const[a,b]=O.d2,L=a-b,q=(u,v,r)=>[a-u*L,v,r],okno=[q(.14,1.44,.02),q(.70,1.435,.05),q(.86,1.55,.04),q(.86,1.96,.03),q(.80,2.0,.03),q(.40,1.995,.05),q(.14,1.79,.05)],lem=[q(.08,1.385,.03),q(.73,1.38,.06),q(.92,1.525,.05),q(.92,1.985,.04),q(.83,2.045,.04),q(.37,2.045,.06),q(.08,1.815,.06)];
  U(ramik([[b+.006,1.312],[a-.006,1.312],[a-.006,2.232],[b+.006,2.232]],poly(okno).getPoints(10).map(v=>[v.x,v.y]),.05,.012,s),M.paint,0,0,s*(WS-.025));
  const r=poly(lem);r.holes.push(poly(okno,THREE.Path));U(ext(r,.024,.011,3),M.paint,0,0,s*(WS+.002));
  U(ext(okno,.01,.002,1),M.gloss,0,0,s*(WS-.05));const y0=1.45,y1=1.985;for(let i=0;i<20;i++){const y=y0+(y1-y0)*i/19,u0=y<1.79?.15:.15+(y-1.79)/.205*.25,u1=y<1.55?.70+(y-1.435)/.115*.15:.85;U(box((u1-u0)*L,.006,.008,.002),M.dark,a-(u0+u1)/2*L,y,s*(WS-.038))}
  for(let i=1;i<9;i++){const u=.15+i*.0875,yv=u<.4?1.79+(u-.15)/.25*.2:1.985,yd=u>.7?1.44+(u-.7)/.16*.11:1.445;U(box(.005,yv-yd,.008,.002),M.dark,a-u*L,(yv+yd)/2,s*(WS-.036))}
  plocha(new THREE.PlaneGeometry(.36,.096),M.badge,a-.62*L,2.13,s);
  for(const x of O.d1?[a+.05,a-.05]:[a-.05]){U(box(.05,.1,.02,.02),M.gloss,x,1.72,s*(WS+.004));U(cz(.012,.012,14),M.worn,x,1.735,s*(WS+.016))}
  U(ext([[-.05,-.04,.01],[.05,-.04,.01],[0,.045,.01]],.004,0,1),M.warn,X2+.12,1.175,s*(WS+.001));
 }
 if(O.d1)plocha(new THREE.PlaneGeometry(.6,.298),M.text,(O.d1[0]+O.d1[1])/2,1.93,-1);
 // zvýšená kapota s lamelami, rošt, výfuk
 const k0=O.d1?-1.05:-.62,k1=XR+.55;U(ext([[k0,2.27],[k0-.16,2.5,.05],[k1+.05,2.54,.1],[k1-.12,2.27]],1.55,.03,4),M.dark,0,0,.1);
 for(const s of[-1,1])for(let i=0;i<7;i++){const x=k0-.2-i*.075;if(x>k1+.1)U(box(.022,.15,.012,.004),M.gloss,x,2.39,.1+s*.776,0,0,.35)}
 for(let i=0;i<9;i++){const x=k0-.22-i*.09;if(x>k1+.12)U(box(.03,.012,1.2,.004),M.gloss,x,2.532,.1)}
 U(cy(.055,.28,24),M.steel,k1-.02,2.56,.72);U(pipe([[k1-.02,2.66,.72],[k1-.02,2.76,.72],[k1-.13,2.84,.72]],.05,.08,18),M.chrome);
 // strieborné zábradlie za kabínou
 const zab=(pts,r=.019)=>U(pipe(pts,r,.1,12),M.worn);if(O.d1){for(const z of[-1.17,-.62])zab([[-.52,2.27,z],[-.52,3.04,z],[-.92,3.04,z],[-.92,2.27,z]]);for(const y of[2.55,2.8])for(const z of[-1.17,-.62])U(cx(.014,.4,12),M.worn,-.72,y,z);U(cz(.014,.55,12),M.worn,-.92,2.8,-.895)}
 else zab([[-.5,2.27,-1.15],[-.5,2.72,-1.15],[-1.1,2.72,-1.15],[-1.1,2.27,-1.15]]);
 U(box(.1,.13,.09,.02),M.gloss,-.47,2.72,-1.16);U(box(.012,.085,.075,.01),M.lamp,-.412,2.72,-1.16);
 // pravá strana: nádrž, pochôdzny plech, šedá skrinka s madlami
 U(ext([[-.4,1.312,.012],[.6,1.312,.02],[.6,1.98,.12],[.46,2.13,.1],[-.4,2.13,.02]],.86,.022,5),M.paint,0,0,WS-.43);U(new THREE.PlaneGeometry(.78,.388),M.text,.1,1.74,WS+.003);U(box(.9,.012,.62,.004),M.alu,.02,2.137,.86);
 U(cy(.06,.05,24),M.gloss,-.2,2.16,1.05);U(box(.05,.1,.02,.02),M.gloss,.5,1.55,WS+.004);
 U(ext([[.64,1.3,.015],[1.5,1.3,.02],[1.5,1.62,.03],[1.44,1.7,.03],[.64,1.7,.015]],.76,.014,3),M.dark,0,0,.9);U(box(.76,.012,.62,.004),M.alu,1.04,1.708,.9);U(box(.05,.1,.02,.02),M.gloss,.76,1.52,1.285);U(box(.8,.006,.004,.001),M.gloss,1.07,1.64,1.281);
 for(const[x0,x1,h,z]of[[.72,1.02,2.5,1.24],[1.1,1.42,2.28,1.24],[.72,1.02,2.5,.58]]){zab([[x0,1.7,z],[x0+.03,h,z],[x1-.02,h,z],[x1,1.7,z]]);U(cx(.014,x1-x0-.03,12),M.worn,(x0+x1)/2,(h+1.7)/2,z)}
 for(const z of[.66,1.08]){U(box(.05,.11,.16,.02),M.gloss,1.515,1.42,z);U(box(.012,.075,.125,.008),M.lamp,1.538,1.42,z)}
 U(pipe([[1.42,2.0,1.24],[1.52,2.1,1.33],[1.5,2.5,1.36]],.013,.08,10),M.gloss);U(box(.075,.4,.23,.034),M.gloss,1.48,2.42,1.37,0,.25,0);U(box(.004,.33,.18,.001),M.mirror,1.441,2.42,1.362,0,.25,0);
}
//@@REZ
// kabína
const cabZ0=-1.27,cabZ1=-.43,cabZ=(cabZ0+cabZ1)/2,CW=cabZ1-cabZ0;
const cab=node('Kabina',upper,0,-Y0,0),C=(g,m,x=0,y=0,z=0,...r)=>add(cab,g,m,x,y,z,...r);
const prof=[[-.39,1.3,.04],[1.3,1.3,.16],[1.475,1.98,.8],[1.09,3.0,.2],[-.39,3.0,.2]];
const front=(()=>{const q=poly(prof).getPoints(40).filter(v=>v.x>.85).map(v=>[v.x,v.y]).sort((a,b)=>a[1]-b[1]);return q})();
const fx=y=>{for(let i=1;i<front.length;i++)if(front[i][1]>=y){const a=front[i-1],b=front[i];return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]||1)}return .9};
const arc=(y0,y1,n=22)=>[...Array(n+1)].map((_,i)=>{const y=y0+(y1-y0)*i/n;return[fx(y),y]});
const strip=(pts,t)=>[...pts,...[...pts].reverse().map(q=>[q[0]-t,q[1]])],dnu=(y0,y1,d,n=16)=>arc(y0,y1,n).map(q=>[q[0]-d,q[1]]);
{C(box(1.7,.07,CW-.02,.02),M.gloss,.46,1.3,cabZ);
 const STLP=.105,okraj=[[.135,1.895,.03],[-.09,2.06,.24],[-.215,2.45,.35],[-.17,2.925,.06]];
 for(const s of[-1,1]){const z=s<0?cabZ0+.035:cabZ1-.035,o=s*.036,vz=z+o;
  // biely spodok dverí a biely zadný stĺpik s oblým oknom
  C(ext([[.142,1.318,.015],...dnu(1.335,1.755,STLP+.006,12),[.142,1.888,.015]],.06,.018,4),M.cab,0,0,z);
  C(ext([[-.39,1.312,.03],[.128,1.312,.015],[.128,1.885,.02],[-.1,2.05,.24],[-.225,2.45,.35],[-.18,2.95,.05],[-.39,2.95,.05]],.066,.024,5,18),M.cab,0,0,z);
  // čierny rám okien: horné posuvné okno, spodný priezor, bočné okno
  const ram=poly([[.14,1.897],...dnu(1.765,2.93,STLP+.004,20),[.14,2.93,.02]]),o1=[[.2,2.225,.03],[.64,2.225,.012],[.64,2.86,.012],[.2,2.86,.04]],o2=[[.665,2.225,.012],...dnu(2.225,2.84,STLP+.055,10),[.665,2.86,.012]],o3=[[.2,1.945,.03],...dnu(1.835,2.17,STLP+.055,6),[.2,2.17,.02]];
  for(const h of[o1,o2,o3]){ram.holes.push(poly(h,THREE.Path));C(ext(h,.006,0,1),M.glass,0,0,z-o*.1)}C(ext(ram,.046,.01,3),M.gloss,0,0,z);
  const bok=poly([[.126,1.9],...okraj.slice(1),[.126,2.925]]),b1=[[.085,1.985,.03],[-.075,2.11,.2],[-.17,2.45,.3],[-.135,2.86,.05],[.085,2.86,.03]];bok.holes.push(poly(b1,THREE.Path));C(ext(bok,.04,.008,2,18),M.gloss,0,0,z);C(ext(b1,.006,0,1),M.glass,0,0,z-o*.1);
  C(box(.012,1.02,.05,.004),M.gloss,.134,2.42,z);C(box(.02,.14,.012,.004),M.alu,.136,2.74,vz);C(box(.02,.14,.012,.004),M.alu,.136,1.52,vz);
  // široký čierny predný stĺpik
  C(ext(strip(arc(1.31,2.95,30),STLP),.074,.024,5),M.gloss,0,0,z);
  // kľučka, vetracie štrbiny, skrutky
  C(box(.21,.055,.02,.016),M.gloss,.94,1.545,vz);C(box(.13,.022,.03,.01),M.plast,.955,1.552,vz+s*.004);C(cz(.013,.012,14),M.worn,.47,1.77,vz);
  for(let i=0;i<6;i++)C(box(.225-i*.012,.013,.012,.005),M.gloss,-.135-i*.004,1.47+i*.05,vz,0,0,.17);for(const[x,y]of[[-.33,1.37],[.07,1.37],[.07,1.8]])C(cz(.011,.012,12),M.gloss,x,y,vz);
 }
 // zadná stena
 {const s=poly([[-CW/2,1.3,.03],[CW/2,1.3,.03],[CW/2,2.98,.06],[-CW/2,2.98,.06]]),h=[[-.31,2.2,.08],[.31,2.2,.08],[.31,2.84,.08],[-.31,2.84,.08]];s.holes.push(poly(h,THREE.Path));C(ext(s,.06,.02,4),M.cab,-.362,0,cabZ,0,PI/2,0);C(ext(h,.008,0,1),M.glass,-.362,0,cabZ,0,PI/2,0)}
 // čelné sklo: čierny rám dole a hore, delenie, stierače
 C(ext(strip(arc(1.41,2.88,32),.01),CW-.1,0,1),M.glass,-.004,0,cabZ);C(ext(strip(arc(1.31,1.43,8),.07),CW-.05,.016,3),M.gloss,0,0,cabZ);C(ext(strip(arc(2.85,2.96,6),.09),CW-.05,.016,3),M.gloss,0,0,cabZ);C(ext(strip(arc(1.915,1.935,2),.022),CW-.09,.003,1),M.gloss,.003,0,cabZ);
 for(const z of[cabZ-.04,cabZ+.05]){C(pipe([[fx(2.88)+.03,2.9,z],[fx(2.72)+.045,2.72,z+.01],[fx(2.42)+.03,2.42,z+.02]],.009,.05,8),M.gloss);C(ext(strip(arc(2.16,2.74,12),.016),.02,.003,1),M.rubber,.024,0,z+.02)}
 C(pipe([[fx(2.42)+.03,2.42,cabZ],[fx(2.1)+.03,2.12,cabZ+.05],[fx(1.95)+.028,1.96,cabZ-.02]],.007,.05,8),M.gloss);
 // strecha s čelným štítom a LED svetlami
 C(plan(poly([[-.42,-cabZ0+.02,.12],[1.06,-cabZ0+.02,.16],[1.06,-cabZ1-.02,.16],[-.42,-cabZ1-.02,.12]]),2.925,3.085,.065,8,14),M.cab);C(plan(poly([[-.2,-cabZ0-.14,.08],[.72,-cabZ0-.14,.08],[.72,-cabZ1+.14,.08],[-.2,-cabZ1+.14,.08]]),3.07,3.1,.012,3),M.gloss);
 C(ext([[.92,3.02,.02],[1.02,3.035,.03],[1.4,2.945,.02],[1.4,2.925,.01],[1.02,2.99,.03]],CW+.02,.008,2),M.gloss,0,0,cabZ);
 const led=(x,y,z,ry=0,rz=-.12)=>{const g=new THREE.Group;g.position.set(x,y,z);g.rotation.set(0,ry,rz);cab.add(g);add(g,box(.055,.115,.13,.018),M.gloss);add(g,box(.01,.09,.105,.008),M.lamp,.026,0,0);for(const a of[-.022,.022])for(const b of[-.028,0,.028])add(g,cx(.011,.006,10),M.mirror,.033,a,b);add(g,box(.03,.05,.03,.006),M.plast,-.02,-.075,0)};
 led(1.38,2.875,cabZ0+.09,.12);led(1.38,2.875,cabZ1-.09,-.12);led(.98,3.16,cabZ0+.14,.1);led(.98,3.16,cabZ1-.12,-.1);
 C(cy(.07,.025,28),M.gloss,-.22,3.1,cabZ+.24);C(cy(.055,.09,28,.05),M.amber,-.22,3.155,cabZ+.24);C(new THREE.TorusGeometry(.028,.007,8,20),M.worn,.35,3.12,cabZ0+.12);C(cy(.006,.32,8),M.gloss,-.3,3.24,cabZ-.25);
 // veľké čierne zrkadlo na trubkovom držiaku, madlo
 C(pipe([[fx(2.62)-.05,2.62,cabZ0-.01],[1.42,2.62,cabZ0-.09],[1.44,2.28,cabZ0-.1],[fx(2.28)-.05,2.28,cabZ0-.01]],.013,.05,10),M.gloss);C(box(.085,.46,.25,.036),M.gloss,1.45,2.5,cabZ0-.2,0,-.3,0);C(box(.004,.39,.2,.001),M.mirror,1.406,2.5,cabZ0-.186,0,-.3,0);
 C(pipe([[fx(2.1)-.08,2.1,cabZ0],[fx(2.1)-.08,2.1,cabZ0-.05],[fx(1.6)-.08,1.6,cabZ0-.05],[fx(1.6)-.08,1.6,cabZ0]],.012,.04,10),M.gloss);
 C(box(.5,.03,.17,.012),M.alu,.62,1.03,cabZ0-.05);for(const x of[.42,.82])C(box(.03,.12,.03,.006),M.dark,x,1.08,cabZ0-.02);
 // interiér
 C(box(1.5,.02,CW-.1,.005),M.rubber,.45,1.34,cabZ);C(box(.4,.12,.4,.04),M.plast,.18,1.4,cabZ);C(cy(.14,.1,20),M.rubber,.18,1.49,cabZ);C(box(.5,.14,.48,.065),M.seat,.22,1.6,cabZ);C(box(.14,.68,.46,.065),M.seat,-.06,1.96,cabZ,0,0,.14);C(box(.1,.2,.28,.045),M.seat,-.13,2.4,cabZ,0,0,.14);
 for(const s of[-1,1]){C(box(.55,.1,.13,.045),M.plast,.32,1.69,cabZ+s*.31);C(box(.34,.05,.1,.022),M.seat,.16,1.83,cabZ+s*.31);C(cy(.045,.07,20,.03),M.rubber,.52,1.77,cabZ+s*.31);C(cy(.011,.14,10),M.steel,.52,1.85,cabZ+s*.31);C(ext([[-.022,0,.01],[.026,0,.01],[.034,.12,.02],[-.012,.14,.02]],.045,.012),M.plast,.52,1.9,cabZ+s*.31);
  C(box(.13,.012,.1,.005),M.rubber,1.0,1.42,cabZ+s*.1,0,0,.35);C(pipe([[.98,1.36,cabZ+s*.1],[.96,1.6,cabZ+s*.1],[.89,1.76,cabZ+s*.1]],.011),M.plast);C(cy(.02,.05,12),M.rubber,.88,1.78,cabZ+s*.1,0,0,.4)}
 C(box(.028,.2,.3,.012),M.gloss,1.02,2.06,cabZ1-.19,0,-.45,.1);C(box(.004,.17,.27,.001),M.screen,1.005,2.06,cabZ1-.197,0,-.45,.1);C(pipe([[1.2,1.46,cabZ1-.09],[1.15,1.88,cabZ1-.11],[1.04,2.03,cabZ1-.17]],.015),M.plast);C(box(.42,.35,.14,.05),M.inner,-.06,1.54,cabZ1-.14)}
//@@REZ
const door=node('Dvere',cab,.04,0,cabZ0+.022);
