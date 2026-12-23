'use strict';
/* The koi: painting each skin, building the body, and swimming.
   Lengths are in body lengths: t = 0 at the snout, 1 at the base of the tail. */

/* ───────── varieties ───────── */
const KOI=[
 {n:'Kohaku',d:'white with red',base:0xfbf6ee,hi:0xe2391f,hiAmt:.50},
 {n:'Taisho Sanke',d:'white, red and small black spots',base:0xfaf4ea,hi:0xdc3a20,hiAmt:.50,sumi:.36,sumiSize:5.2},
 {n:'Showa Sanshoku',d:'black, red and white in bold bands',base:0xf6efe6,hi:0xd8351c,hiAmt:.42,sumi:.46,sumiSize:2.5,darkFin:1},
 {n:'Tancho',d:'white with a single red crown',base:0xfdf9f2,hi:0xe02c1c,tancho:1},
 {n:'Yamabuki Ogon',d:'metallic gold',base:0xf6bd2c,metal:1,net:.35},
 {n:'Platinum Ogon',d:'metallic white',base:0xf0f0ea,metal:1.1,net:.2},
 {n:'Asagi',d:'blue net pattern with a red belly',base:0x6f93b4,net:1.2,netCol:0x24405f,belly:0xe0592a,head:0xb9c9d4},
 {n:'Shusui',d:'scaleless blue with a line of dark scales',base:0xb8cfdd,belly:0xe8602c,doitsu:1,dorsal:0x223a5c,head:0xdfe7ea},
 {n:'Hi Utsuri',d:'black with flame orange',base:0xf0601c,sumi:.52,sumiSize:2.3,darkFin:1},
 {n:'Shiro Utsuri',d:'black and white',base:0xf8f4ec,sumi:.66,sumiSize:2.5,darkFin:1},
 {n:'Ki Bekko',d:'lemon with black flecks',base:0xf7d24a,sumi:.42,sumiSize:4.6},
 {n:'Chagoi',d:'tea brown, the friendliest of koi',base:0x9a7440,net:1,netCol:0x4d3519},
 {n:'Kujaku',d:'metallic, netted, with copper patches',base:0xeeeae0,metal:.8,net:1.15,netCol:0x3b3a40,hi:0xe5742a,hiAmt:.52,head:0xf5efe2},
 {n:'Goshiki',d:'five colours: grey net under deep red',base:0xa9aab8,net:1.2,netCol:0x272a40,hi:0xc42a1c,hiAmt:.46,head:0xe6e2e2},
 {n:'Hirenaga Kohaku',d:'a butterfly koi with trailing fins',base:0xfcf4ec,hi:0xea5430,hiAmt:.62,long:1},
 {n:'Beni Kumonryu',d:'scaleless, clouded black and red',base:0xf4efe8,sumi:.50,sumiSize:1.9,hi:0xdc4a20,hiAmt:.36,doitsu:1},
 {n:'Karashigoi',d:'mustard yellow, the largest in the pond',base:0xe6bb58,net:.7,netCol:0xa87a28,size:1.18},
 {n:'Hirenaga Ogon',d:'a golden butterfly koi',base:0xf7a92a,metal:1,net:.3,long:1}
];
const NT=(()=>{const n=256,a=new Float32Array(n*n);for(const[c,w]of[[8,.5],[16,.28],[32,.15],[64,.07]]){const g=Array.from({length:c*c},()=>R()),k=c/n;for(let j=0;j<n;j++){const y=j*k,y0=y|0,v=ss(0,1,y-y0);for(let i=0;i<n;i++){const x=i*k,x0=x|0,u=ss(0,1,x-x0),q=(X,Y)=>g[Y%c*c+X%c];a[j*n+i]+=w*mix(mix(q(x0,y0),q(x0+1,y0),u),mix(q(x0,y0+1),q(x0+1,y0+1),u),v)}}}return a})();
/* tileable noise lookup; one unit is one blob */
const nz=(x,y)=>{x=(x*32%256+256)%256;y=(y*32%256+256)%256;const i=x|0,j=y|0,u=x-i,v=y-j,I=(i+1)&255,J=((j+1)&255)*256,j_=j*256;return mix(mix(NT[j_+i],NT[j_+I],u),mix(NT[J+i],NT[J+I],u),v)};

const TW=512,BH=256,FH=72; /* body rows on top, then a strip for the fins and the eye */
const paintKoi=(K,s)=>tex(canv(TW,BH+FH,(x)=>{const im=x.createImageData(TW,BH+FH),D=im.data,sx=s*3.17,sy=s*5.71;
 const base=hex(K.base),hi=K.hi&&hex(K.hi),bel=K.belly&&hex(K.belly),head=K.head&&hex(K.head),nc=K.netCol?hex(K.netCol):V.mul(base,.62),dc=K.dorsal&&hex(K.dorsal),blk=[.075,.07,.085],wh=V.mix(base,[1,.98,.94],.55);
 const pat=(t,a)=>{ /* flat colour at t along, a = 0 back .. ±1 belly */
  let c=base,A=abs(a),h=0,su=0;
  if(head)c=V.mix(head,c,ss(.13,.23,t+.02*nz(t*20,a*9)));
  c=V.mix(c,wh,ss(.62,.95,A)*(K.belly?0:.8));
  if(bel)c=V.mix(c,bel,ss(-.04,.05,A-.60+(nz(t*6+sx,a*3+sy)-.5)*.5)*(t<.2?ss(.45,.6,A):1));
  if(hi&&!K.tancho){const n=nz(t*3.1+sx,a*1.25+sy)+.16*(nz(t*11+sy,a*5)-.5);h=ss(.0,.022,n-(1-K.hiAmt)*.62-.19+.0-ss(.5,.85,A)*.35-ss(.88,1,t)*.2-ss(.07,.0,t)*.3)}
  if(K.tancho){const u=(t-.118)/.052,v=a/.36;h=ss(1.06,.94,hypot(u,v)+(nz(t*30,a*8)-.5)*.16)}
  if(hi&&h)c=V.mix(c,V.mul(hi,.92+.16*nz(t*9,a*4+7)),h);
  if(K.sumi){const z=K.sumiSize,n=nz(t*z+sy+3.3,a*z*.42+sx+1.7)+.2*(nz(t*z*4,a*z*2+sx)-.5);su=ss(.0,.025,n-(1-K.sumi)*.5-.27-ss(.6,.95,A)*.12-(z>4?ss(.2,.12,t)*.4:0));c=V.mix(c,blk,su*.96)}
  return[c,h,su]};
 const cols=40,rows=30;
 for(let j=0;j<BH;j++){const v=(j+.5)/BH,a=v*2-1,A=abs(a);for(let i=0;i<TW;i++){const t=(i+.5)/TW,[c0,h,su]=pat(t,a);let c=c0,gl_=.5;
  /* overlapping scales: each has a dark rear edge and a lit centre */
  const sc=ss(.19,.23,t-.03*(1-A))*(K.doitsu?0:1);
  if(sc){const cy=(v+.0)*rows,cx=t*cols,r0=floor(cx),dy0=((cy+(r0&1)*.5)%1)-.5;const f=cx-r0,arc=f-.78+dy0*dy0*1.5;let q,e;
   if(arc<0){q=f+.22-dy0*dy0*1.5+.0;e=-arc}else{const d2=((cy+((r0+1)&1)*.5)%1)-.5;q=f-.78+d2*d2*1.5;e=1.0-q+0;e=abs(e)>1?1:e}
   const edge=ss(.17,.0,e)*sc,lit=ss(.0,.75,e)*sc,N=(K.net||.42)*(1-su*.75);c=V.mix(c,h>.5?V.mul(c,.58):nc,edge*.62*min(N,1.2)*(1-ss(.8,1,A)*.7));c=V.mul(c,1+lit*(K.net?.16:.07)+(K.metal?lit*.14:0));gl_=.42+.5*lit-.3*edge}
  if(K.doitsu){const d=abs(abs(a)-.045),dd=((t*24)%1)-.5,m=t>.22&&t<.97&&d*13+abs(dd)*1.2<.95?1:0;if(m&&(dc||A<.1))c=V.mix(c,dc||V.mul(c,.7),.82);gl_=.75}
  if(K.metal){c=V.mul(c,1+(nz(t*14,a*7)-.5)*.12)}
  /* face: gill cover, cheek, nostrils, mouth */
  if(t<.3){const g=.205-.055*pow(cl((A-.35)/.5,-1,1),2)*(A>.35?1:.3),gd=abs(t-g);if(A>.24)c=V.mul(c,1-.42*ss(.011,.0,gd));c=V.mul(c,1+.10*ss(.03,.0,g-t)*(t<g?1:0));
   c=V.mul(c,1-.6*ss(.012,.006,hypot(t-.042,(A-.24)*.22)));c=V.mul(c,1-.35*ss(.012,.0,abs(t-.012))*(A<.8?1:0));if(!K.metal&&!su)c=V.mix(c,V.mix(c,[1,.72,.62],.4),ss(.04,.0,t));gl_=max(gl_,.62)}
  /* lateral line */
  if(t>.22)c=V.mul(c,1-.22*ss(.012,.004,abs(A-.52))*(abs(((t*cols)%1)-.5)<.22?1:0));
  const k=(j*TW+i)*4;D[k]=min(c[0],1)*255;D[k+1]=min(c[1],1)*255;D[k+2]=min(c[2],1)*255;D[k+3]=gl_*255}}
 /* fins: rays fanning from the root; Showa and Utsuri types carry black at the pectoral root */
 for(let j=0;j<FH;j++){const v=(j+.5)/FH;for(let i=0;i<TW;i++){const k=((BH+j)*TW+i)*4;
  if(i>=TW-64){const X=(i-TW+32)/30,Y=(j-FH/2)/34,r=hypot(X,Y),c=r<.5?[.02,.02,.03]:r<.8?V.mix([.72,.52,.22],[.16,.12,.08],abs(r-.65)*4):[.2,.17,.15];const gl0=hypot(X+.2,Y+.25)<.15;D[k]=(gl0?1:c[0])*255;D[k+1]=(gl0?1:c[1])*255;D[k+2]=(gl0?1:c[2])*255;D[k+3]=255;continue}
  const u=i/(TW-64),ray=.5+.5*cos((u*17+nz(u*8,v*2)*.12*(1-v))*TAU*(v>.55?1:1)),split=.5+.5*cos(u*34*TAU);let c=V.mix(base,[1,.99,.96],K.metal?.25:.5);if(bel)c=V.mix(c,bel,ss(.75,.0,v)*.8);
  if(hi&&nz(u*2+sx,v*1.2+sy)>.6)c=V.mix(c,hi,ss(.7,.1,v)*.7);if(K.darkFin)c=V.mix(c,blk,ss(.62,.18,v+.25*(nz(u*4,v*2+s)-.5))*.93);else if(K.sumi&&nz(u*7+sx,v*1.4)>.62)c=V.mix(c,blk,.75);if(K.n==='Chagoi'||K.n==='Asagi')c=V.mul(c,.8);
  const rr=mix(ray,ray*.6+split*.4,ss(.45,.8,v));c=V.mul(c,.8+.24*rr);const al=mix(.97,.34,ss(.02,1,v))*(.66+.34*rr);D[k]=min(c[0],1)*255;D[k+1]=min(c[1],1)*255;D[k+2]=min(c[2],1)*255;D[k+3]=max(al,.2)*255}}
 x.putImageData(im,0,0)}),{clamp:1,noflip:1});

/* ───────── body ───────── */
const PT=[0,.018,.05,.10,.17,.26,.38,.52,.67,.82,.93,1.0],PW=[.010,.030,.047,.063,.077,.088,.092,.082,.060,.036,.022,.016],PH=[.010,.026,.043,.062,.083,.102,.112,.102,.078,.052,.042,.041],PY=[-.012,-.012,-.009,-.002,.004,.006,.004,.003,.004,.004,.003,.003];
const prof=(A,t)=>{let i=0;while(i<PT.length-2&&t>PT[i+1])i++;const f=(t-PT[i])/(PT[i+1]-PT[i]),a=A[max(i-1,0)],b=A[i],c=A[i+1],d=A[min(i+2,PT.length-1)];return max(.5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f*f*f),A===PY?-1:.003)};
/* vertex: position (across, up, t), colour = (part, root height, root t), w = distance from the fin's root
   parts: 0 body, 1/2 side fins, 3 tail and back fins, 4 belly fins, 5 whiskers, 6 eyes */
const koiMesh=long=>{const b=new Mesh(),f=new Mesh(),vB=v=>v*BH/(BH+FH),vF=v=>(BH+1+v*(FH-2))/(BH+FH),uF=u=>(.01+u*.98)*(TW-64)/TW,S=34,N=18;
 for(let i=0;i<=S;i++){const t=pow(i/S,1.25),w=prof(PW,t),h=prof(PH,t),y=prof(PY,t),e=.012,dw=(prof(PW,min(t+e,1))-prof(PW,max(t-e,0)))/(2*e);
  for(let j=0;j<=N;j++){const v=j/N,a=(v*2-1)*PI,c=cos(a),s=sin(a),q=c<0?.90:1.0,pw=1-.10*c*c*(t<.2?1:.4);b.p([s*w*pw,y+c*h*q,t],V.norm([s*h,c*w,-dw*max(w,h)]),t,vB(v),[0,0,0],0);if(i&&j<N){const k=i*(N+1)+j;b.q(k-N-1,k,k+1,k-N)}}}
 {const c=b.p([0,-.012,-.004],[0,0,-1],.002,vB(.5),[0,0,0],0);for(let j=0;j<N;j++)b.i.push(c,j,j+1)}
 for(const s of[-1,1]){ /* eyes */
  const t=.082,w=prof(PW,t),c=[s*w*.90,.017,t],n0=b.n,r=.0125;for(let i=0;i<=5;i++)for(let j=0;j<=8;j++){const p=i/5*PI*.5,a=j/8*TAU,d=[s*cos(p),sin(p)*sin(a),sin(p)*cos(a)];b.p([c[0]+d[0]*r*.62,c[1]+d[1]*r,c[2]+d[2]*r],d,(TW-32+sin(p)*cos(a)*29)/TW,(BH+FH/2-sin(p)*sin(a)*32)/(BH+FH),[6,0,0],0);if(i&&j){const k=b.n-1;b.q(k-10,k-9,k,k-1)}}
  /* whiskers */
  for(const[t0,y0,L]of[[.022,-.018,.05],[.034,-.026,.034]]){const w0=prof(PW,t0)*.9,n1=b.n;for(let i=0;i<=5;i++){const k=i/5,r=.0032*(1.1-k);for(let j=0;j<4;j++){const a=j/4*TAU;b.p([s*(w0+L*k*.75)+cos(a)*r*.4,y0-L*k*.55+k*k*.012+sin(a)*r,t0+L*k*.35+cos(a)*r],[cos(a)*s,sin(a),0],.04,vB(.38),[5,0,0],k);if(i){const q=n1+(i-1)*4+j,e=n1+(i-1)*4+(j+1)%4;b.q(q,q+4,e+4,e)}}}}}
 const fan=(nu,nv,g,id,root,nrm)=>{const n0=f.n;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv,p=g(u,v),r=root(u);f.p(p,nrm(u,v),uF(u),vF(v),[id,r[0],r[1]],v);if(i&&j){const k=f.n-1;f.q(k-nv-2,k-nv-1,k,k-1)}}};
 const X=long?1.75:1,top=t=>prof(PY,t)+prof(PH,t),bot=t=>prof(PY,t)-prof(PH,t)*.90;
 /* back fin: tall leading spine, long low sweep */
 fan(13,5,(u,v)=>{const t=.35+u*.36,H=(.088*pow(1-u,.6)+.034+.012*sin(u*PI))*(long?1.35:1)*ss(-.03,.05,u);return[.004*sin(u*9)*v,top(t)-.006+v*H*(1-.18*v),t+v*(.055+.05*u)*(long?1.5:1)]},3,u=>[0,.35+u*.36],()=>[1,.15,0]);
 /* tail: two rounded lobes with a soft fork */
 fan(18,8,(u,v)=>{const s=u*2-1,A=abs(s),L=(.135+.10*pow(A,1.2)-.06*pow(A,7))*X,yy=s*(.036+v*(.088+.022*A)*(long?1.5:1));return[.022*s*v*v*X,.003+yy,.965+v*L]},3,()=>[0,1],()=>[1,0,.1]);
 /* anal fin */
 fan(7,4,(u,v)=>{const t=.75+u*.075;return[0,bot(t)+.005-v*(.075-.03*u)*(long?1.4:1),t+v*.07*X]},3,u=>[0,.75],()=>[1,0,0]);
 for(const s of[-1,1]){
  fan(12,6,(u,v)=>{const a=mix(.18,1.38,u),L=(.165-.045*u*u+.018*sin(u*PI))*(long?1.6:1),t=.205+u*.028,w=prof(PW,t);return[s*(w*.86+v*L*cos(a)),-.052-v*.030+.014*sin(u*PI)*v,t+v*L*sin(a)]},s<0?1:2,()=>[-.052,.215],()=>[s*.15,1,0]);
  fan(8,5,(u,v)=>{const a=mix(.55,1.45,u),L=(.105-.03*u)*(long?1.6:1),t=.50+u*.02;return[s*(prof(PW,t)*.5+v*L*cos(a)),-.083-v*.034,t+v*L*sin(a)]},4,()=>[-.083,.51],()=>[s*.2,1,0])}
 return{b:b.up(),f:f.up()}};
const KM=[koiMesh(0),koiMesh(1)];

/* ───────── swimming ───────── */
const SN=14; /* spine nodes, 0.1 of a body apart; the last few run on into the tail fin */
class Koi{
 constructor(K,i){this.K=K;this.i=i;this.L=R(.76,1.0)*(K.size||1)*(K.long?.92:1);this.girth=R(.94,1.12);this.tex=paintKoi(K,i+1);this.m=KM[K.long?1:0];
  let x,z;do{x=R(-5,5.8);z=R(-3,3.6)}while(pondF(x,z)>-.7);this.p=[x,R(-.42,-.2),z];this.yaw=R(TAU);this.rate=0;this.v=R(.1,.3);this.on=1;this.tm=R(3);this.ph=R(TAU);this.bend=0;this.amp=.4;this.wan=R(-1,1);this.dep=R(-.5,-.16);this.dt=R(4,12);this.pitch=0;this.roll=0;this.fan=R(TAU);this.lazy=R(.75,1.25);this.sp=new Float32Array(SN*4);this.M=I4;this.mouth=0;this.spine()}
 step(dt,all,food,floor){const f=[sin(this.yaw),cos(this.yaw)],L=this.L,p=this.p;let dx=f[0]*1.1,dz=f[1]*1.1,urge=0;
  /* wander: a heading that drifts slowly rather than jumping */
  this.wan=cl(this.wan+(Math.random()-.5)*dt*3.2-this.wan*dt*.25,-1.2,1.2);const wa=this.yaw+this.wan*.9;dx+=sin(wa)*.55;dz+=cos(wa)*.55;
  /* feel for the bank ahead and curve away along it */
  for(const[k,g]of[[L*.55,2.6],[L*1.25+this.v*1.1,1.7]]){const X=p[0]+f[0]*k,Z=p[2]+f[1]*k,e=pondF(X,Z)+.52;if(e>0){const n=pondG(X,Z),t=[-n[1],n[0]],s=t[0]*f[0]+t[1]*f[1]>0?1:-1;dx+=(-n[0]*1.5+t[0]*s*.8)*e*g*2.2;dz+=(-n[1]*1.5+t[1]*s*.8)*e*g*2.2;urge=max(urge,cl(e))}}
  let ax=0,az=0,cx=0,cz=0,c=0;for(const o of all)if(o!==this){const X=o.p[0]-p[0],Z=o.p[2]-p[2],d=hypot(X,Z),Y=abs(o.p[1]-p[1]);if(d<L*.85&&Y<.30){const k=(L*.85-d)/L*3.6/(d+.05);dx-=X*k*(food.length?.95:.5);dz-=Z*k*(food.length?.95:.5);if(o.p[1]>p[1])this.dep=max(this.dep-dt*.12,-.6);else this.dep=min(this.dep+dt*.12,-.12)}else if(d<2){ax+=sin(o.yaw);az+=cos(o.yaw);cx+=X;cz+=Z;c++}}
  if(c){dx+=ax/c*.16+cx/c*.09;dz+=az/c*.16+cz/c*.09}
  /* food: turn, hurry, rise and gulp */
  let best=6,eat=null;for(const q of food){const d=hypot(q.x-p[0],q.z-p[2]);if(d<best){best=d;eat=q}}
  let want=this.on?.30*this.lazy:.09;if(eat){const k=2.6;dx+=(eat.x-p[0])/best*k;dz+=(eat.z-p[2])/best*k;want=best>.5?.78:.34;this.on=1;if(best<1.1)this.dep=-.085;const hx=p[0]+f[0]*L*.3,hz=p[2]+f[1]*L*.3;if(hypot(eat.x-hx,eat.z-hz)<.13&&p[1]>-.17){eat.eaten=1;this.mouth=1;ring(hx,hz,.055,.05);sfx('gulp')}}
  let err=atan2(dx,dz)-this.yaw;err=((err+PI*5)%TAU)-PI;const lim=(eat?2.4:1.05)*(1+urge*.9);
  this.rate=mix(this.rate,cl(err*(eat?2.6:1.35)*(1+urge),-lim,lim),1-exp(-dt*(eat?5:2.6)));this.yaw+=this.rate*dt*cl(.45+this.v*1.6,0,1.25);
  /* burst and glide: a few tail beats, then coast */
  this.tm-=dt;if(this.tm<0){this.on=!this.on;this.tm=this.on?R(1.6,4.6):R(.7,2.6)}
  const th=want+urge*.10,acc=th>this.v?1:0;this.v+=((th-this.v)*(acc?1.5:.55))*dt;
  const eff=cl((acc?.42:.10)+abs(this.rate)*.26+(th-this.v)*1.1+(eat?.25:0),.07,1);this.amp=mix(this.amp,eff,1-exp(-dt*2.8));
  this.ph+=dt*TAU*(.42+this.v/L*1.55+abs(this.rate)*.18)*mix(.6,1,cl(this.amp*2));this.bend=mix(this.bend,cl(this.rate,-1.8,1.8)*.62,1-exp(-dt*4));this.fan+=dt*mix(3.4,1.5,cl(this.v*3));
  this.dt-=dt;if(this.dt<0){this.dt=R(5,15);this.dep=Math.random()<.22?-.10:R(-.55,-.17)}
  p[0]+=sin(this.yaw)*this.v*dt;p[2]+=cos(this.yaw)*this.v*dt;const e=pondF(p[0],p[2])+.34;if(e>0){const n=pondG(p[0],p[2]);p[0]-=n[0]*e*dt*3;p[2]-=n[1]*e*dt*3}
  const fl=floor(p[0],p[2])+.12*L+.06,vy=cl((min(max(this.dep,fl),-.085)-p[1])*.9,-.16,.2);p[1]+=vy*dt;
  this.pitch=mix(this.pitch,cl(vy*1.6,-.35,.38),1-exp(-dt*3));this.roll=mix(this.roll,cl(-this.rate*.16,-.3,.3),1-exp(-dt*3));this.mouth*=exp(-dt*3);
  if(p[1]>-.16&&Math.random()<dt*2.2)ring(p[0]-f[0]*L*.4,p[2]-f[1]*L*.4,.045,.010+.016*this.amp);this.spine()}
 /* The spine bends along the turn and carries a wave that grows towards the tail */
 spine(){const N=SN,S=this.sp,th=i=>{const t=i*.1,s=t-.3;return -this.bend*(s*1.15+max(s,0)*.55)+this.amp*(.055+.10*t+.62*t*t)*sin(this.ph-t*4.6)*(t>1?1.12:1)-this.amp*.05*sin(this.ph)};
  let X=0,Z=0;const P=3;for(let i=P;i<N;i++){const a=th(i);S[i*4]=X;S[i*4+1]=Z;S[i*4+2]=sin(a);S[i*4+3]=cos(a);const m=th(i+.5);X-=sin(m)*.1;Z-=cos(m)*.1}
  X=0;Z=0;for(let i=P-1;i>=0;i--){const m=th(i+.5),a=th(i);X+=sin(m)*.1;Z+=cos(m)*.1;S[i*4]=X;S[i*4+1]=Z;S[i*4+2]=sin(a);S[i*4+3]=cos(a)}
  const M=euler(this.yaw,-this.pitch,this.roll,this.p);for(let i=0;i<12;i++)if(i%4<3)M[i]*=this.L;this.M=M}
}
const KVS=`in vec3 aP,aN,aC;in vec2 aU;in float aW;uniform mat4 uM,uVP;uniform vec4 uSp[${SN}];uniform float uFan,uAmp,uGi,uMo,uGl;out vec3 vN,vQ;out vec2 vU;out float vId;
void main(){vec3 p=aP;float id=aC.x;p.x*=id<.5||id>5.5?uGi:1.;
 if(id>.5&&id<2.5){float s=id<1.5?-1.:1.;vec3 r=vec3(p.x*0.+s*.07,aC.y,aC.z),d=p-r;float a=.34*sin(uFan+s*.7)*(.35+.65*uGl)+(1.-uGl)*.42,c=cos(a),n=sin(a);d.xz=vec2(d.x*c-s*d.z*n*-1.*0.-s*d.z*n*.35,d.z*c+s*d.x*n);d.y+=aW*aW*.055*sin(uFan*1.-aW*2.1+s*.4)+aW*.02;p=r+d;}
 if(id>3.5&&id<4.5)p.y+=aW*aW*.02*sin(uFan*.8-aW*2.);
 if(id>2.5&&id<3.5)p.x+=aW*aW*.022*sin(uFan*1.3-aW*2.6+p.y*14.);
 if(p.z<.05)p.y-=uMo*(.05-p.z)*.35*step(p.y,-.012);
 float k=clamp(p.z*10.,0.,${SN-1}.001);int i=int(min(floor(k),${SN-2}.));float f=p.z*10.-float(i);vec4 a=uSp[i],b=uSp[i+1];
 vec2 c=mix(a.xy,b.xy,f),t=normalize(mix(a.zw,b.zw,clamp(f,0.,1.)));vec3 q=vec3(c.x+t.y*p.x,p.y,c.y-t.x*p.x),n=vec3(t.y*aN.x-t.x*aN.z,aN.y,-t.x*aN.x-t.y*aN.z);
 vec4 w=uM*vec4(q,1.);vN=normalize(mat3(uM)*n);vQ=w.xyz;vU=aU;vId=id;gl_Position=uVP*w;}`;
