'use strict';
{
/* ───────── layout ───────── */
/* pondF is negative over water and grows with distance from the bank */
var pondF=(x,z)=>{const a=hypot((x+1.7)/1.14,z-.45)-3.0,b=hypot(x-3.7,(z+.35)/.95)-2.05;return sm(a,b,1.9)+.13*sin(x*1.7+z*.6)+.10*sin(z*2.3-x*.9+1)+.05*sin(x*4.1+z*3.3)};
var pondG=(x,z)=>{const e=.06,a=pondF(x+e,z)-pondF(x-e,z),b=pondF(x,z+e)-pondF(x,z-e),l=hypot(a,b)||1;return[a/l,b/l]};
globalThis.pondF=pondF;globalThis.pondG=pondG;
const FALL=[-2.75,-2.62], hill=(x,z)=>1.75*exp(-(pow((x-FALL[0])/1.75,2)+pow((z+4.55)/1.15,2)))+.55*exp(-(pow((x+5.6)/2,2)+pow((z+4.6)/1.8,2)))+.5*exp(-(pow((x-4.8)/2.4,2)+pow((z+4.6)/1.3,2)));
const hgt=(x,z)=>{const f=pondF(x,z);if(f<0)return -.10-.92*ss(0,-1.5,f)-.05*sin(x*3)*sin(z*2.6)*ss(-.3,-1,f)+.10*ss(-.22,0,f);return ss(0,.28,f)*.16+.10*ss(.3,1.8,f)+(fbm(x*.5+9,z*.5+3)-.45)*.30*ss(.5,2,f)+hill(x,z)};
const BR={p:[1.75,0,.05],yaw:.16,L:2.75,w:.52},BM=euler(BR.yaw,0,0,BR.p),arch=s=>.20+.86*cos(s*PI/2*.98);
const L1=[-5.55,0,.35],L2=[4.7,0,2.45];L1[1]=hgt(L1[0],L1[2]);L2[1]=hgt(L2[0],L2[2]);
const lamp=[[L1[0],L1[1]+1.02,L1[2]],[L2[0],L2[1]+.63,L2[2]]];
const nearBridge=(x,z,r=0)=>{const q=toL(BM,x,0,z);return abs(q[0])<BR.w+.28+r&&abs(q[2])>1.4&&abs(q[2])<BR.L+.75+r};

/* ───────── shaders ───────── */
const LIGHT=`uniform vec3 uSunC,uAmb,uGnd,uFog,uSun,uEye,uDeep,uL0,uL1,uLc;uniform float uT;uniform sampler2DShadow uD0;uniform sampler2D uCa;
float sh(vec4 p){vec3 c=p.xyz*.5+.5;c.z-=.0011;if(max(abs(p.x),abs(p.y))>.99)return 1.;float a=0.;for(int i=0;i<4;i++)a+=texture(uD0,c+vec3((float(i&1)-.5)*.0011,(float(i>>1)-.5)*.0011,0.));return a*.25;}
vec3 lamps(vec3 q,vec3 n){vec3 a=uL0-q,b=uL1-q;return uLc*((.35+.65*max(dot(n,normalize(a)),0.))/(1.+dot(a,a)*1.1)+(.35+.65*max(dot(n,normalize(b)),0.))/(1.+dot(b,b)*1.1));}
float caust(vec3 q){vec2 p=q.xz-uSun.xz/uSun.y*q.y;float a=texture(uCa,p*.36+vec2(uT*.018,uT*.011)).r,b=texture(uCa,p*.31+vec2(-uT*.014,uT*.017)+.37).r;return min(a,b);}
/* light lost through water: reds fade first, and depth tends to the pond's own green */
vec3 water(vec3 c,vec3 q,vec3 v){if(q.y>0.)return c;float d=-q.y*(1.+.55/max(v.y,.3));return mix(uDeep*(uAmb+uSunC*.6),c*exp(-d*vec3(.40,.13,.16)),exp(-d*.40));}
`;
const main=prog(`in vec3 aP,aN,aC;in vec2 aU;in float aW;${WARP}uniform mat4 uVP,uS0;uniform vec3 uSun,uEye;uniform float uSoft,uFl;out vec3 vC,vN,vO,vQ;out vec2 vU;out float vL,vF,vW;out vec4 v0;
void main(){vec4 q=warp(aP,aN,uFl>1.5?0.:aW);if(uFl>.5&&uFl<1.5)q.y+=.006*sin(uT*1.1+q.x*3.+q.z*2.);vec3 n=normalize(mat3(uM)*aN+uBb*.35*crn(aU,aP));gl_Position=uVP*q;vC=aC;vU=aU;vN=n;vO=aP;vQ=q.xyz;vW=aW;vL=smoothstep(-.12-uSoft,.75,dot(n,uSun));vF=.86*(1.-exp(-max(distance(uEye,q.xyz)-15.,0.)*.016));v0=uS0*vec4(q.xyz+n*.035,1.);}`,
LIGHT+`in vec3 vC,vN,vO,vQ;in vec2 vU;in float vL,vF,vW;in vec4 v0;out vec4 o;uniform sampler2D uTex,uTx2;uniform float uCut,uTri,uTr,uRim,uEm,uSh,uFl,uClip,uSpec,uNight,uGh;uniform vec4 uSee;
void main(){if(uClip>.5&&vQ.y<.0)discard;vec4 t;
 /* anything between the viewer and the koi being followed dissolves */
 if(uGh*uSee.w>.5){vec3 a=uSee.xyz-uEye;float k=clamp(dot(vQ-uEye,a)/dot(a,a),0.,.97),d=length(vQ-uEye-a*k);if(d<.45+.95*k+(fract(dot(floor(gl_FragCoord.xy),vec2(.7549,.5698)))-.5)*.5)discard;}
 if(uTri>0.){vec3 w=pow(abs(vN),vec3(4.));w/=w.x+w.y+w.z;t=texture(uTex,vO.zy*uTri)*w.x+texture(uTex,vO.xz*uTri)*w.y+texture(uTex,vO.xy*uTri)*w.z;}else t=texture(uTex,vU);
 if(uFl>1.5)t=mix(t,texture(uTx2,vU*1.5),clamp(vW,0.,1.));
 if(t.a<uCut)discard;if(uCut>0.)t.rgb/=max(t.a,.35);
 float s=mix(1.,sh(v0),uSh);vec3 v=normalize(uEye-vQ),n=normalize(vN),b=t.rgb*vC,amb=mix(uGnd,uAmb,n.y*.5+.5);
 float w=vQ.y<0.?1.:0.;vec3 L=uSunC*vL*s;if(w>.5)L*=.80+2.5*caust(vQ)*exp(vQ.y*.5);
 vec3 c=b*(amb+L+lamps(vQ,n)*(1.+uTr));c+=b*uSunC*uTr*(.3+pow(max(dot(-v,uSun),0.),3.))*s;
 float wet=uSpec+(uFl>1.5?smoothstep(.09,.0,vQ.y)*(1.-w)*.5:0.);c+=wet*uSunC*s*pow(max(dot(n,normalize(v+uSun)),0.),40.)*.8;
 c+=uRim*pow(1.-abs(dot(n,v)),3.)*(amb*.4+uSunC*.3*s);c+=b*uEm;
 c=water(c,vQ,v);o=vec4(mix(c,uFog,vF),w);}`);
const depth=prog(`in vec3 aP,aN;in vec2 aU;in float aW;${WARP}uniform mat4 uVP;out vec2 vU;void main(){gl_Position=uVP*warp(aP,aN,aW);vU=aU;}`,`in vec2 vU;uniform sampler2D uTex;uniform float uCut;void main(){if(uCut>0.&&texture(uTex,vU).a<uCut)discard;}`);
const koiP=prog(KVS,LIGHT+`in vec3 vN,vQ;in vec2 vU;in float vId;out vec4 o;uniform sampler2D uTex;uniform float uMet,uFin;uniform mat4 uS0;
void main(){vec4 t=texture(uTex,vU);vec3 v=normalize(uEye-vQ),n=normalize(vN);if(uFin>.5&&dot(n,v)<0.)n=-n;
 float g=uFin>.5?.35:t.a;
 if(uFin<.5&&vId<.5){vec3 dx=dFdx(vQ),dy=dFdy(vQ);float hx=dFdx(t.a),hy=dFdy(t.a);vec3 r1=cross(dy,n),r2=cross(n,dx);float D=dot(dx,r1);n=normalize(abs(D)*n-sign(D)*(hx*r1+hy*r2)*.006);}
 float s=sh(uS0*vec4(vQ+n*.03,1.)),l=smoothstep(-.35,.8,dot(n,uSun)),k=caust(vQ);
 vec3 L=uSunC*l*s*(.72+1.25*k),amb=mix(uGnd,uAmb,n.y*.5+.5),c=t.rgb*(amb*1.06+L+lamps(vQ,n));if(uFin>.5)c+=t.rgb*uSunC*.18*s;
 vec3 h=normalize(v+uSun);float sp=pow(max(dot(n,h),0.),mix(26.,60.,g))*g;c+=uSunC*s*sp*mix(vec3(.55),t.rgb*1.5+.3,min(uMet,1.))*(.6+uMet*.9);
 float f=pow(1.-max(dot(n,v),0.),2.5);c+=f*uAmb*(.10+.35*uMet)*mix(vec3(1.),t.rgb,.5);if(uMet>0.)c+=t.rgb*uMet*.16*(.4+n.y)*(uAmb+uSunC*s*.4);
 vec3 q=vQ;q.y*=.42;o=vec4(water(c,q,v),uFin>.5?t.a:1.);}`);
const koiD=prog(KVS,`in vec2 vU;in float vId;uniform sampler2D uTex;uniform float uFin;void main(){if(uFin>.5&&texture(uTex,vU).a<.5)discard;}`);
/* ripples: a height field stepped on the GPU; r = height, g = the previous height */
const wave=prog(FS,`in vec2 q;out vec4 o;uniform sampler2D uTex,uMk;uniform vec4 uDr[16];uniform int uN;void main(){vec2 e=1./vec2(textureSize(uTex,0));vec4 c=texture(uTex,q);
 float s=texture(uTex,q+vec2(e.x,0)).r+texture(uTex,q-vec2(e.x,0)).r+texture(uTex,q+vec2(0,e.y)).r+texture(uTex,q-vec2(0,e.y)).r;float h=(c.r+ (s-4.*c.r)*.24+(c.r-c.g)*.985)*.9965;
 for(int i=0;i<uN;i++){float d=distance(q,uDr[i].xy)/uDr[i].z;h+=uDr[i].w*exp(-d*d*2.)*(1.-d*d);}o=vec4(clamp(h,-.3,.3)*texture(uMk,q).r,c.r,0.,1.);}`);
const surf=prog(`in vec3 aP;uniform mat4 uVP;out vec3 vQ;void main(){vQ=aP;gl_Position=uVP*vec4(aP,1.);}`,LIGHT+`in vec3 vQ;out vec4 o;uniform sampler2D uRf,uRl,uH,uNz;uniform vec2 uRes;uniform mat4 uS0;uniform vec4 uBox;uniform vec2 uFall;
void main(){vec2 s=gl_FragCoord.xy/uRes,u=(vQ.xz-uBox.xy)/uBox.zw,e=1.2/vec2(textureSize(uH,0));float D=distance(uEye,vQ),h=texture(uH,u).r;
 vec2 g=vec2(texture(uH,u-vec2(e.x,0)).r-texture(uH,u+vec2(e.x,0)).r,texture(uH,u-vec2(0,e.y)).r-texture(uH,u+vec2(0,e.y)).r);
 vec2 d=(texture(uNz,vQ.xz*.23+vec2(uT*.012,uT*.019)).rg+texture(uNz,vQ.xz*.51-vec2(uT*.021,uT*.013)).rg-1.);
 vec3 n=normalize(vec3(g.x*5.+d.x*.10,1.,g.y*5.+d.y*.10)),v=normalize(uEye-vQ);
 vec2 off=vec2(n.x,-n.z)*.34/max(D,1.5);vec4 r=texture(uRf,s+off);if(r.a<.5)r=texture(uRf,s);
 vec3 l=texture(uRl,s+vec2(n.x,-n.z)*vec2(.09,.13)).rgb;float F=.022+.978*pow(1.-max(dot(n,v),0.),5.);F=min(F*1.12+.012,.92);
 float sd=sh(uS0*vec4(vQ,1.));vec3 c=mix(r.rgb,l,F);vec3 hh=normalize(v+uSun);c+=uSunC*sd*(pow(max(dot(n,hh),0.),mix(6000.,900.,clamp(D/9.,0.,1.)))*1.5+pow(max(dot(n,hh),0.),90.)*.03);
 for(int i=0;i<2;i++){vec3 q=i==0?uL0:uL1;vec3 a=normalize(q-vQ);c+=uLc*pow(max(dot(n,normalize(v+a)),0.),160.)*.5/(1.+.3*dot(q-vQ,q-vQ));}
 float w=length((vQ.xz-uFall)*vec2(.9,1.2)),fm=smoothstep(1.35,.1,w)*smoothstep(.50,.80,texture(uNz,vQ.xz*1.9+vec2(uT*.03,-uT*.16)).b*.55+texture(uNz,vQ.xz*4.3+vec2(-uT*.05,-uT*.21)).r*.5+.42*smoothstep(1.1,.0,w)-.10+abs(h)*4.);
 c=mix(c,(uAmb+uSunC*.7*sd)*1.02,fm*.8);c+=max(h,0.)*1.2*(uAmb*.6+uSunC*.4*sd);o=vec4(c,1.);}`);
const fallP=prog(`in vec3 aP,aN;in vec2 aU;in float aW;uniform mat4 uVP;uniform float uT;out vec2 vU;out vec3 vQ;out float vW;void main(){vec3 p=aP+aN*aW*.018*sin(uT*7.+aU.x*19.+aU.y*8.);vU=aU;vQ=p;vW=aW;gl_Position=uVP*vec4(p,1.);}`,
`in vec2 vU;in vec3 vQ;in float vW;out vec4 o;uniform sampler2D uNz;uniform float uT;uniform vec3 uAmb,uSunC;void main(){float a=texture(uNz,vec2(vU.x*1.1,vU.y*.20-uT*.62)).b,b=texture(uNz,vec2(vU.x*2.7+.3,vU.y*.13-uT*.95)).r,c=texture(uNz,vec2(vU.x*.55,.5)).b;
 float e=smoothstep(0.,.16,vU.x)*smoothstep(1.,.84,vU.x),k=smoothstep(.30,.75,a*.6+b*.55+(c-.5)*.5);float al=mix(.72+.2*k,.30+.68*k,vW)*smoothstep(0.,.35,e*(.55+a)+(c-.5)*.35);
 vec3 col=mix(vec3(.50,.68,.70),vec3(1.),k*mix(.6,1.,vW))*(uAmb*.95+uSunC*.55);o=vec4(col*al,al);}`);

/* ───────── textures ───────── */
T.pebble=tex(canv(256,256,(x,w)=>{x.fillStyle='#4c4a44';x.fillRect(0,0,w,w);for(let i=0;i<900;i++){const X=R(w),Y=R(w),r=R(4,13)*(1-i/1500),g=R(80,178),t=R(-10,12);for(const ox of[-w,0,w])for(const oy of[-w,0,w]){if(X+ox<-20||X+ox>w+20||Y+oy<-20||Y+oy>w+20)continue;x.save();x.translate(X+ox,Y+oy);x.rotate(i);x.fillStyle=rgb(30,30,28,.55);x.beginPath();x.ellipse(1.5,1.5,r,r*.75,0,0,TAU);x.fill();x.fillStyle=rgb(g+t,g,g-t-8);x.beginPath();x.ellipse(0,0,r*.94,r*.7,0,0,TAU);x.fill();x.fillStyle=rgb(255,255,250,.14);x.beginPath();x.ellipse(-r*.25,-r*.2,r*.45,r*.3,0,0,TAU);x.fill();x.restore()}}}));
T.moss=tex(canv(256,256,(x,w)=>{x.fillStyle='#66804a';x.fillRect(0,0,w,w);for(let i=0;i<5200;i++){const s=R();x.fillStyle=s<.4?rgb(70,98,56,.5):s<.8?rgb(126,150,84,.45):rgb(156,170,104,.4);x.beginPath();x.arc(R(w),R(w),R(1,4.5),0,TAU);x.fill()}}));
T.stone=tex(canv(256,256,(x,w)=>{x.fillStyle='#a9a7a0';x.fillRect(0,0,w,w);for(let i=0;i<2600;i++){const s=R();x.fillStyle=s<.45?rgb(92,92,94,.28):s<.85?rgb(206,203,194,.25):rgb(120,128,96,.3);x.beginPath();x.ellipse(R(w),R(w),R(1,10),R(1,4),R(3),0,TAU);x.fill()}for(let i=0;i<22;i++){x.strokeStyle=rgb(70,70,74,.35);x.lineWidth=R(.8,2);let X=R(w),Y=R(w);x.beginPath();x.moveTo(X,Y);for(let k=0;k<6;k++)x.lineTo(X+=R(-22,22),Y+=R(-9,16));x.stroke()}}));
T.plank=tex(canv(128,128,(x,w)=>{x.fillStyle='#c9b299';x.fillRect(0,0,w,w);for(let i=0;i<220;i++){x.strokeStyle=R()<.5?rgb(120,92,70,.3):rgb(236,218,194,.3);x.lineWidth=R(.6,2.2);const Y=R(w);x.beginPath();x.moveTo(0,Y);x.bezierCurveTo(40,Y+R(-4,4),90,Y+R(-4,4),w,Y);x.stroke()}}));
const bloom=(x,X,Y,s,a,c)=>{x.save();x.translate(X,Y);x.rotate(a);x.fillStyle=c;for(let i=0;i<5;i++){x.rotate(TAU/5);x.beginPath();x.moveTo(0,0);x.bezierCurveTo(-s*.62,-s*.45,-s*.45,-s*1.06,-s*.1,-s);x.lineTo(0,-s*.86);x.lineTo(s*.1,-s);x.bezierCurveTo(s*.45,-s*1.06,s*.62,-s*.45,0,0);x.fill()}x.fillStyle='#d8557c';x.beginPath();x.arc(0,0,s*.17,0,TAU);x.fill();x.restore()};
T.sakura=tex(canv(256,256,(x,w)=>{for(let i=0;i<96;i++){const r=sqrt(R())*98,a=R(TAU),k=i/96;bloom(x,w/2+cos(a)*r,w/2+sin(a)*r,R(12,20),R(TAU),rgb(mix(226,255,k),mix(150,226,k)+R(-10,8),mix(178,236,k)))}}),{clamp:1});
T.pine=tex(canv(128,128,(x,w)=>{for(let i=0;i<420;i++){const k=i/420,X=R(16,112),Y=R(24,110),a=R(-.9,.9)-PI/2,l=R(12,24);x.strokeStyle=rgb(mix(26,96,k),mix(64,140,k),mix(44,72,k));x.lineWidth=2;x.beginPath();x.moveTo(X,Y);x.lineTo(X+cos(a)*l,Y+sin(a)*l);x.stroke()}}),{clamp:1});
T.bamboo=tex(canv(128,128,(x,w)=>{for(let i=0;i<60;i++){const k=i/60;x.save();x.translate(R(20,108),R(14,96));x.rotate(R(-.9,.9));x.fillStyle=rgb(mix(74,164,k),mix(120,196,k),mix(52,86,k));x.beginPath();x.ellipse(0,14,3.6,17,0,0,TAU);x.fill();x.restore()}}),{clamp:1});
T.lily=tex(canv(128,128,(x)=>{const g=x.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'#b4cf72');g.addColorStop(.3,'#6fa54c');g.addColorStop(1,'#4b8540');x.fillStyle=g;x.fillRect(0,0,128,128);x.strokeStyle='#a9cc7a88';x.lineWidth=1.6;for(let i=0;i<18;i++){const a=i/18*TAU;x.beginPath();x.moveTo(64,64);x.lineTo(64+cos(a)*62,64+sin(a)*62);x.stroke()}x.strokeStyle='#8a6a3a';x.lineWidth=3;x.beginPath();x.arc(64,64,61,0,TAU);x.stroke()}),{clamp:1});
T.tile=tex(canv(64,64,(x)=>{x.fillStyle='#4a505c';x.fillRect(0,0,64,64);for(let i=0;i<4;i++){const g=x.createLinearGradient(i*16,0,i*16+16,0);g.addColorStop(0,'#2c313b');g.addColorStop(.5,'#7c8494');g.addColorStop(1,'#2c313b');x.fillStyle=g;x.fillRect(i*16+2,0,12,64)}x.fillStyle='#23272f88';x.fillRect(0,28,64,3);x.fillRect(0,60,64,4)}));
{/* caustics: bright seams between drifting cells; noise: three soft channels */
 const n=256,d=new Uint8Array(n*n*4),P=Array.from({length:46},()=>[R(n),R(n)]);for(let j=0;j<n;j++)for(let i=0;i<n;i++){let a=1e9,b=1e9;for(const p of P){let X=abs(p[0]-i),Y=abs(p[1]-j);if(X>n/2)X=n-X;if(Y>n/2)Y=n-Y;const e=X*X+Y*Y;if(e<a){b=a;a=e}else if(e<b)b=e}const q=sqrt(b)-sqrt(a),k=(j*n+i)*4;d[k]=255*(.72*exp(-q*.20)+.28*exp(-q*.06));d[k+3]=255}
 T.caust=(()=>{const c=canv(n,n,x=>{const m=x.createImageData(n,n);m.data.set(d);x.putImageData(m,0,0)});return tex(c)})();
 T.noise=tex(canv(n,n,x=>{const m=x.createImageData(n,n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j*n+i)*4;m.data[k]=255*cl(nz(i/32,j/32)*1.5-.25);m.data[k+1]=255*cl(nz(j/32+3,i/32+5)*1.5-.25);m.data[k+2]=255*cl(nz(i/32+4.5,j/32+2.5)*1.7-.35);m.data[k+3]=255}x.putImageData(m,0,0)}))}

/* ───────── garden pieces ───────── */
const boxM=(m,M,c,h,col,uv=1)=>{for(let a=0;a<3;a++)for(const s of[-1,1]){const n=[0,0,0];n[a]=s;const u=(a+1)%3,v=(a+2)%3,b=m.n,N=V.sub(toW(M,n),toW(M,[0,0,0]));for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=[0,0,0];p[a]=s*h[a];p[u]=x*h[u];p[v]=y*h[v];m.p(toW(M,V.add(c,p)),N,(x*.5+.5)*h[u]*2*uv,(y*.5+.5)*h[v]*2*uv,col)}m.q(b,b+1,b+2,b+3)}};
/* stacked rings: [height, radius, colour] */
const lathe=(m,P,prof_,sides,col,flat=1,rot=0)=>{for(let i=1;i<prof_.length;i++){const[y0,r0]=prof_[i-1],[y1,r1,c]=prof_[i],C_=c||col;for(let j=0;j<sides;j++){const a=(j+rot)/sides*TAU,b=(j+1+rot)/sides*TAU,mid=(a+b)/2,k=(r0-r1)/(y1-y0||1e-4),nn=x=>V.norm([sin(x),abs(y1-y0)<1e-3?(r1<r0?99:-99):k,cos(x)]),q=m.n;for(const[x,y,r]of[[a,y0,r0],[b,y0,r0],[b,y1,r1],[a,y1,r1]])m.p([P[0]+sin(x)*r,P[1]+y,P[2]+cos(x)*r],nn(flat?mid:x),x*sides*.1,y,C_);m.q(q,q+1,q+2,q+3)}}};
/* rocks: a ball cut by random planes, smoothed a little, mossy on top */
const rock=(m,p,s,yaw,o={})=>{const nL=Array.from({length:o.cuts||11},()=>{const u=R(-.6,1),a=R(TAU),q=sqrt(1-u*u);return[q*cos(a),u,q*sin(a),R(.62,.95)]});if(o.top)nL.push([0,1,0,o.top]);const A=12,B=9,sd=R(99),c=cos(yaw),d=sin(yaw),P=[];
 const g=(i,j)=>{const a=i/A*TAU,b=j/B*PI,v=[sin(b)*cos(a),cos(b),sin(b)*sin(a)];let r=1.05;for(const n of nL){const k=V.dot(v,n);if(k>.15)r=sm(r,n[3]/k,.10)}r*=1+.05*(noise(v[0]*3+sd,v[2]*3+v[1]*2)-.5);const q=[v[0]*r*s[0],v[1]*r*s[1],v[2]*r*s[2]];return[p[0]+q[0]*c+q[2]*d,p[1]+q[1],p[2]-q[0]*d+q[2]*c]};
 const t=R(.80,1.12),wr=R(-.02,.04);for(let j=0;j<=B;j++)for(let i=0;i<=A;i++)P.push(g(i,j));const at=(i,j)=>P[cl(j,0,B)*(A+1)+((i%A)+A)%A];const b0=m.n;
 for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){let n=V.cross(V.sub(at(i,j+1),at(i,j-1)),V.sub(at(i+1,j),at(i-1,j)));n=j===0?[0,1,0]:j===B?[0,-1,0]:V.norm(n);if(V.dot(n,V.sub(at(i,j),p))<0)n=V.mul(n,-1);const q=at(i,j),mo=(o.moss??.8)*ss(.55,.95,n[1]+.35*(noise(q[0]*4,q[2]*4)-.5))*ss(.05,.25,q[1]);let C_=V.mix([t+wr,t,t-wr],[.62,.80,.36],mo);C_=V.mul(C_,mix(.52,1,ss(-.02,.10,q[1]))*mix(.75,1,ss(-.6,.4,n[1])));m.p(q,n,0,0,C_);if(j&&i){const k=m.n-1;m.q(k-A-2,k-A-1,k,k-1)}}};
const cardBall=(m,c,r,sq,n,s0,s1,cf,keep)=>{for(let i=0;i<n;i++){const u=R(-1,1),a=R(TAU),q=sqrt(1-u*u),d=[q*cos(a),u,q*sin(a)],k=r*(.55+.45*sqrt(R())),p=[c[0]+d[0]*k,c[1]+d[1]*k*sq,c[2]+d[2]*k];if(keep&&!keep(p))continue;const N=V.norm(V.add(d,[0,.45,0])),s=R(s0,s1),C_=cf(d,p),b=m.n;for(const[x,y]of[[0,0],[1,0],[1,1],[0,1]])m.p(p,N,x,y,C_,s);m.q(b,b+1,b+2,b+3)}};

/* ground and pond bed: one sheet, moss blending to pebbles below the waterline */
{const m=new Mesh(),nx=170,nz_=140,X0=-10.5,X1=11,Z0=-7.6,Z1=9.5;for(let j=0;j<=nz_;j++)for(let i=0;i<=nx;i++){const x=mix(X0,X1,i/nx),z=mix(Z0,Z1,j/nz_),y=hgt(x,z),e=.07,n=V.norm([hgt(x-e,z)-hgt(x+e,z),2*e,hgt(x,z-e)-hgt(x,z+e)]),f=pondF(x,z),k=fbm(x*.8+2,z*.8+7);
 let c=f<.12?V.mul([.94,.96,.90],mix(.8,1.05,k)):V.mul(V.mix([.80,.90,.74],[1.04,1.03,.86],k),mix(.72,1,ss(.1,.6,f)));m.p([x,y,z],n,x*.42,z*.42,c,ss(.16,-.02,f+(k-.5)*.22));if(i&&j){const q=m.n-1;m.q(q-nx-2,q-nx-1,q,q-1)}}
 draw(m,{tex:T.moss,fl:2,cast:0,refl:0});
 const o=new Mesh(),n0=48;for(let i=0;i<=n0;i++){const a=i/n0*TAU;for(const r of[8.2,60]){const x=sin(a)*r*1.1,z=cos(a)*r*.98+.8;o.p([x,r>9?-.6:.13,z],[0,1,0],x*.3,z*.3,[.86,.94,.74])}if(i){const q=i*2;o.q(q-2,q,q+1,q-1)}}draw(o,{tex:T.moss,cast:0,refl:0})}

/* bank stones, walked round the waterline */
{const m=new Mesh();let x=-1.7,z=3.6;const P=[];for(let k=0;k<120;k++){for(let i=0;i<5;i++){const n=pondG(x,z),e=pondF(x,z)-.10;x-=n[0]*e*.8;z-=n[1]*e*.8}if(P.length>8&&hypot(x-P[0][0],z-P[0][1])<.36)break;const n=pondG(x,z),big=R()<.24,s=big?R(.36,.54):R(.16,.33);
  const beach=x>-3.6&&x<-1.3&&z>3,fall=hypot(x-FALL[0],z-FALL[1])<.75;if(!nearBridge(x,z,-.1)&&!fall&&!(beach&&R()<.8)){rock(m,[x+n[0]*R(-.05,.14),R(-.03,.05),z+n[1]*R(-.05,.14)],[s*R(.9,1.35),s*R(.55,.95),s*R(.8,1.1)],R(TAU));if(R()<.45)rock(m,[x+n[0]*(s+R(.1,.3)),.12,z+n[1]*(s+R(.1,.3))],[s*.5,s*.4,s*.55],R(TAU))}P.push([x,z]);const st=s*1.25+.10;x+=-n[1]*st;z+=n[0]*st}
 /* the fall: stepped blocks between tall flankers */
 const[fx]=FALL;for(const[X,Y,Z,a,b,c,t]of[[fx,.62,-3.86,.95,1.13,.72,.95],[fx+.02,.26,-3.08,.86,.58,.50,.9],[fx-1.12,.66,-3.30,.62,1.18,.66],[fx+1.10,.50,-3.34,.60,1.02,.62],[fx-1.0,.22,-2.62,.46,.56,.42],[fx+.98,.16,-2.62,.44,.48,.40],[fx-1.85,.42,-3.55,.62,.82,.6],[fx+1.9,.36,-3.6,.66,.66,.6],[fx-.75,1.48,-4.2,.42,.55,.5],[fx+.82,1.4,-4.25,.4,.5,.5],[fx+2.7,.2,-3.3,.4,.42,.36]])rock(m,[X,Y,Z],[a,b,c],R(-.3,.3),t?{top:t,cuts:7,moss:.15}:{});
 for(const[X,Z,s]of[[-6.2,2.3,.62],[-6.8,1.7,.42],[5.9,1.9,.5],[6.4,1.5,.34],[.0,4.9,.42],[-5.0,4.4,.36],[6.4,-2.4,.62]])rock(m,[X,hgt(X,Z)+s*.25,Z],[s*1.1,s*.95,s*.9],R(TAU));
 /* two stones standing in the water */
 rock(m,[-3.9,-.18,1.5],[.46,.52,.38],.4);rock(m,[-3.35,-.22,1.95],[.26,.34,.24],1);rock(m,[4.9,-.2,-.9],[.36,.44,.32],2);
 draw(m,{tex:T.stone,tri:.8,rim:.12,spec:.10,refl:1});
 /* stepping stones */
 const s=new Mesh();for(const[X,Z]of[[2.3,3.55],[2.75,4.25],[2.55,5.0],[3.05,5.7],[2.8,6.45],[3.3,7.15],[1.25,-3.25],[1.55,-3.95],[1.15,-4.6],[1.45,-5.3]])rock(s,[X,hgt(X,Z)-.05,Z],[.36*R(.9,1.12),.13,.29*R(.9,1.12)],R(TAU),{top:.8,cuts:8,moss:.12});draw(s,{tex:T.stone,tri:.9,rim:.1,spec:.06,refl:0})}

/* the bridge */
{const RED=hex(0xd4311f),DK=hex(0x9c1f16),m=new Mesh(),d=new Mesh(),L=BR.L,n=26,seg=(s0,s1,x,y0,y1,w,h,c)=>{const a=[x,arch(s0)+y0,s0*L],b=[x,arch(s1)+y1,s1*L],D=V.norm(V.sub(b,a)),X=[1,0,0],Y=V.cross(D,X),F=mm(BM,frame(X,Y,D,V.mix(a,b,.5)));boxM(m,F,[0,0,0],[w,h,hypot(...V.sub(b,a))/2+.008],c)};
 for(let i=0;i<n;i++){const s=(i+.5)/n*2-1,e=.01,a=Math.atan2((arch(s+e)-arch(s-e)),2*e*L);boxM(d,mm(BM,euler(0,-a,0,[0,arch(s),s*L])),[0,0,0],[BR.w,.026,L/n*.93],V.mul([1,.94,.88],R(.84,1.08)),1.2)}
 for(const x of[-BR.w+.05,BR.w-.05]){for(let i=0;i<20;i++){const a=i/10-1,b=(i+1)/10-1;seg(a,b,x,-.10,-.10,.055,.085,DK);seg(a,b,x,.60,.60,.042,.036,RED);seg(a,b,x,.36,.36,.026,.026,RED);seg(a,b,x,.13,.13,.03,.022,RED)}
  for(let i=0;i<7;i++){const s=(i/6*2-1)*.97,p=[x,arch(s)-.12,s*L],end=i===0||i===6,mid=i===3,h=end||mid?.92:.76;boxM(m,BM,[p[0],p[1]+h/2,p[2]],[end?.062:.046,h/2,end?.062:.046],RED);
   if(end||mid)lathe(m,toW(BM,[p[0],p[1]+h,p[2]]),[[0,.07],[.03,.075],[.05,.052],[.09,.074],[.14,.066],[.19,.024],[.215,.004]],10,hex(0x3a3330),0)}
  for(const s of[-.46,.46])boxM(m,BM,[x*.9,(arch(s)-.95)/2,s*L],[.07,(arch(s)+.85)/2,.07],DK)}
 for(const s of[-.46,.46])boxM(m,BM,[0,arch(s)-.3,s*L],[BR.w,.05,.05],DK);
 draw(m,{rim:.22,spec:.35,refl:1,gh:1});draw(d,{tex:T.plank,rim:.08,refl:1,gh:1})}

/* stone lanterns */
const glow=[];{const m=new Mesh(),G=[1.02,1.01,.96],g=new Mesh();
 const lan=(p,k,tall)=>{const L=(q,s,r=0)=>lathe(m,p,q.map(([y,w,c])=>[y*k,w*k,c]),s,G,1,r);const b=tall?.62:.34;if(tall)L([[-.1,.24],[.07,.24],[.12,.17],[.14,.09],[.32,.085],[.36,.11],[.40,.085],[b,.09]],6);else for(let i=0;i<3;i++){const a=i/3*TAU+.5;tube(m,[V.add(p,[sin(a)*.34*k,-.08,cos(a)*.34*k]),V.add(p,[sin(a)*.30*k,.2*k,cos(a)*.30*k]),V.add(p,[sin(a)*.14*k,b*k,cos(a)*.14*k])],()=>.055*k,6,5,{col:()=>G})}
  L([[b-.02,.02],[b,.12],[b+.05,.27],[b+.10,.27],[b+.101,.16]],6);for(let i=0;i<6;i++){const a=i/6*TAU;boxM(m,euler(a,0,0,p),[0,(b+.21)*k,.165*k],[.028*k,.11*k,.022*k],G)}
  lathe(g,p,[[(b+.10)*k,.135*k],[(b+.32)*k,.135*k]],6,[1,.86,.58],1,.5);
  L([[b+.31,.1],[b+.32,.42],[b+.37,.44],[b+.42,.34],[b+.50,.18],[b+.56,.08],[b+.57,.05],[b+.60,.075],[b+.66,.075],[b+.72,.012]],6,.0)};
 lan(L1,1.32,1);lan(L2,1.12,0);draw(m,{tex:T.stone,tri:1.3,rim:.14,refl:1});glow.push(draw(g,{cast:0,refl:1,em:.2}))}

/* sakura */
const petalsFrom=[];{const b=new Mesh(),f=new Mesh();
 const tree=(X,Z,H,lean,sd,n)=>{seed=sd;const y=hgt(X,Z)-.1,base=[X,y,Z],top=[X+lean[0]*.55,y+H*.46,Z+lean[1]*.55],tips=[];tube(b,[base,V.add(V.mix(base,top,.45),[R(-.2,.2),0,R(-.2,.2)]),top],t=>mix(.30,.17,pow(t,.6))*(1+.5*exp(-t*9)),9,9,{uk:2,vk:.9,col:(t,d)=>V.mul([.80,.66,.62],.72+.3*d[1])});
  const grow=(p,dir,L,r,d)=>{const e=V.add(p,dir,L),mid=V.add(V.mix(p,e,.5),[R(-.14,.14),R(.02,.16)*L,R(-.14,.14)]);tube(b,[p,mid,e],t=>mix(r,r*.6,t),d>1?6:5,d>1?5:3,{uk:1,vk:.9,col:(t,q)=>V.mul([.78,.64,.60],.72+.28*q[1])});if(d===0){tips.push(e);return}if(d===1)tips.push(mid);const k=d>1?3:2+(R()<.6);for(let i=0;i<k;i++){const a=R(TAU);grow(V.mix(mid,e,R(.4,1)),V.norm(V.add(dir,[cos(a)*.85,R(-.18,.45),sin(a)*.85],.95)),L*R(.62,.82),r*.58,d-1)}};
  for(let i=0;i<5;i++){const a=i/5*TAU+R(.6);grow(V.mix(base,top,R(.82,1)),V.norm([cos(a)*1.0+lean[0]*.55,R(.35,.8),sin(a)*1.0+lean[1]*.55]),H*.27,.12,2)}
  const cy=tips.reduce((s,t)=>s+t[1],0)/tips.length;for(const t of tips){petalsFrom.push(t);cardBall(f,t,R(.42,.68),.72,n,.15,.25,(d,p)=>V.mul([1.04,.99,1.01],mix(.80,1.06,ss(cy-1.1,cy+1,p[1]))*R(.93,1.05)))}};
 tree(-5.35,-2.5,3.9,[.8,.35],41,21);tree(5.7,-3.0,4.3,[-.55,.45],77,21);tree(-7.6,3.6,3.7,[.4,-.2],123,19);tree(8.4,2.6,3.8,[-.3,-.1],311,18);
 draw(b,{tex:T.bark,rim:.12,refl:1});draw(f,{tex:T.sakura,cut:.42,bb:1,wi:.035,soft:.35,tr:.24,rim:0,refl:1,gh:1})}

/* cloud-pruned pine, clipped azaleas, ferny tufts, bamboo, wall */
{const b=new Mesh(),f=new Mesh(),X=6.75,Z=.35,y=hgt(X,Z);const P=[[X,y-.1,Z],[X-.25,y+.55,Z+.1],[X+.2,y+1.05,Z-.1],[X-.15,y+1.6,Z],[X+.05,y+2.1,Z]];tube(b,P,t=>mix(.17,.05,t),8,14,{uk:2,vk:1,col:()=>[.8,.72,.66]});
 for(const[t,a,L,r]of[[.3,2.6,.75,.46],[.42,-.5,.7,.44],[.55,1.2,.62,.40],[.66,3.6,.6,.38],[.8,.2,.42,.34],[1,0,.0,.40]]){const p=spline(P,t),e=V.add(p,[cos(a)*L,.12,sin(a)*L]);if(L)tube(b,[p,V.add(V.mix(p,e,.5),[0,-.05,0]),e],t=>mix(.05,.025,t),5,4,{col:()=>[.8,.72,.66]});cardBall(f,V.add(e,[0,.05,0]),r,.36,120,.09,.15,(d)=>V.mul([1.05,1.08,1],mix(.6,1.12,d[1]*.5+.5)))}
 draw(b,{tex:T.bark,rim:.1,refl:1});draw(f,{tex:T.pine,cut:.4,bb:1,wi:.008,soft:.2,refl:1});
 const a=new Mesh(),fl=new Mesh();for(const[x,z,r]of[[-4.5,-3.55,.48],[-6.5,-1.35,.55],[-6.35,.95,.42],[.55,-3.0,.36],[3.2,-3.0,.46],[3.95,-3.25,.36],[6.3,-1.25,.48],[5.5,2.55,.40],[-3.9,4.45,.44],[-4.6,4.05,.32],[.9,4.05,.36],[7.0,2.0,.42]]){if(pondF(x,z)<r*.6)continue;const y=hgt(x,z)+r*.22,pk=R()<.6;cardBall(a,[x,y,z],r,.72,r*560|0,.06,.10,(d)=>V.mul(pk&&R()<.34?[2.3,.72,1.6]:[.74,.98,.62],mix(.5,1.12,d[1]*.5+.5)*R(.88,1.1)),p=>p[1]>.05)}
 draw(a,{tex:T.leaves||(T.leaves=T.bamboo),cut:.4,bb:1,wi:.004,soft:.25,refl:1});
 const g=new Mesh();for(let i=0;i<900;i++){let x,z,k=0;do{x=R(-9.5,9.5);z=R(-6.6,8.6);k++}while(k<20&&(pondF(x,z)<.22||pondF(x,z)>(R()<.62?.8:9)));if(pondF(x,z)<.22||nearBridge(x,z,.15)||hypot(x-FALL[0],z+3.4)<1.6||x>1.9&&x<3.7&&z>3)continue;const h=R(.10,.26)*(R()<.12?1.7:1),y=hgt(x,z)-.02,A=R(TAU),c=V.mul([.80,.88,.80],R(.8,1.1));for(const o of[0,PI/2]){const s=h*.75,X=sin(A+o)*s,Z=cos(A+o)*s,b=g.n,N=[0,1,0];g.p([x-X,y,z-Z],N,0,.02,V.mul(c,.75));g.p([x+X,y,z+Z],N,1,.02,V.mul(c,.75));g.p([x+X,y+h,z+Z],N,1,1,c,h);g.p([x-X,y+h,z-Z],N,0,1,c,h);g.q(b,b+1,b+2,b+3)}}
 draw(g,{tex:T.tuft,cut:.42,wi:.10,tr:.2,refl:0,cast:0});
 /* fallen petals on the moss */
 const pt=new Mesh();for(let i=0;i<1500;i++){const s=petalsFrom[R(petalsFrom.length)|0],x=s[0]+R(-1.3,1.3),z=s[2]+R(-1.3,1.3);if(pondF(x,z)<.2)continue;const y=hgt(x,z)+.012,a=R(TAU),r=R(.018,.032),b=pt.n,c=V.mul([1,.80,.87],R(.9,1.08));for(const[u,v]of[[-1,-.6],[1,-.6],[1,.6],[-1,.6]])pt.p([x+(u*cos(a)-v*sin(a))*r,y+R(.008),z+(u*sin(a)+v*cos(a))*r],[0,1,0],0,0,c);pt.q(b,b+1,b+2,b+3)}draw(pt,{cast:0,refl:0});
 const c=new Mesh(),l=new Mesh();for(let i=0;i<84;i++){const side=i<52,x=side?R(-10,10.5):R(-12.2,-10.6),z=side?R(-9.6,-7.9):R(-7,6),H=R(4.6,7),q=[R(-.5,.5),0,R(-.3,.3)];tube(c,[[x,-.2,z],[x+q[0]*.3,H*.55,z],[x+q[0],H,z+q[2]]],t=>mix(.055,.02,t),6,7,{vk:2,col:(t)=>V.mul([.78,.98,.52],(t*9%1)<.12?.7:1)});for(let k=0;k<3;k++)cardBall(l,[x+q[0]*(.5+k*.25),H*(.55+k*.18),z],.75,.9,13,.26,.44,(d)=>V.mul([.95,1.03,.85],mix(.62,1.1,d[1]*.5+.5)))}
 draw(c,{rim:.1,refl:1,cast:0});draw(l,{tex:T.bamboo,cut:.4,bb:1,wi:.06,soft:.3,tr:.25,refl:1,cast:0});
 const w=new Mesh(),t=new Mesh();const wall=(x,z,yaw,L)=>{const M=euler(yaw,0,0,[x,0,z]);boxM(w,M,[0,.18,0],[L,.32,.17],[.62,.60,.57]);boxM(w,M,[0,.98,0],[L,.58,.12],[1.02,.98,.88]);for(let i=-L+.05;i<=L;i+=1.7)boxM(w,M,[i,.98,0],[.055,.58,.135],[.36,.27,.21]);for(const s of[-1,1]){const b=t.n,n=V.sub(toW(M,V.norm([0,.8,s*.6])),toW(M,[0,0,0]));for(const[u,Y,D,v]of[[-L,1.86,0,0],[L,1.86,0,0],[L,1.55,s*.42,1],[-L,1.55,s*.42,1]])t.p(toW(M,[u,Y,D]),n,u*1.6,v,[1,1,1]);t.q(b,b+1,b+2,b+3)}boxM(t,M,[0,1.89,0],[L,.055,.075],[.8,.82,.86])};
 wall(.2,-7.1,0,10.3);wall(-10.1,.6,PI/2,7.7);draw(w,{refl:1});draw(t,{tex:T.tile,refl:1});
 /* trees and hills beyond */
 const far=new Mesh();for(let i=0;i<70;i++){const a=R(TAU),r=R(17,42),x=sin(a)*r,z=cos(a)*r,s=R(2,3.8),k=R()<.28,c=V.mul(k?[1.55,.98,1.42]:[1,1,1],R(.85,1.08)),X=cos(a)*s,Z=-sin(a)*s,b=far.n,N=[0,.9,.4];far.p([x-X,-.4,z-Z],N,0,0,[1,1,1]);far.p([x+X,-.4,z+Z],N,1,0,[1,1,1]);far.p([x+X,2*s-.4,z+Z],N,1,1,c);far.p([x-X,2*s-.4,z-Z],N,0,1,c);far.q(b,b+1,b+2,b+3)}draw(far,{tex:T.tree,cut:.45,cast:0,refl:1})}

/* lily pads and lotus */
{const m=new Mesh(),f=new Mesh();for(const[X,Z,n]of[[-4.35,2.35,6],[-.1,2.75,5],[4.9,.75,6],[-4.7,-.6,4],[3.2,-1.7,3]])for(let k=0;k<n;k++){const x=X+R(-.55,.55),z=Z+R(-.45,.45),r=R(.13,.25);if(pondF(x,z)>-.24)continue;const a0=R(TAU),c=m.p([x,.012+k*.0025,z],[0,1,0],.5,.5,[1,1,1]),N=18,t=V.mul([1,1,1],R(.86,1.1));for(let i=0;i<=N;i++){const a=a0+.16+i/N*(TAU-.32);m.p([x+sin(a)*r,.013+k*.0025+.008*R(),z+cos(a)*r],[sin(a)*.15,1,cos(a)*.15],.5+sin(a)*.48,.5+cos(a)*.48,t);if(i)m.i.push(c,m.n-2,m.n-1)}
  if(k===1||k===3&&R()<.5){const h=.05;for(let ring_=0;ring_<3;ring_++)for(let i=0;i<8;i++){const a=i/8*TAU+ring_*.4,e=[.95,.6,.28][ring_],L=[.13,.12,.10][ring_],D=[sin(a)*sin(e),cos(e),cos(a)*sin(e)],S=[cos(a),0,-sin(a)],p=[x,h,z],b=f.n,cc=(q)=>V.mix([1,.95,.96],[.98,.55,.72],q);f.p(p,D,0,0,cc(.1));f.p(V.add(V.add(p,D,L*.55),S,.032),D,0,0,cc(.3));f.p(V.add(p,D,L),D,0,0,cc(1));f.p(V.add(V.add(p,D,L*.55),S,-.032),D,0,0,cc(.3));f.q(b,b+1,b+2,b+3)}lathe(f,[x,h,z],[[0,.02],[.05,.03],[.055,.0]],8,[1,.85,.3])}}
 draw(m,{tex:T.lily,fl:1,rim:.05,spec:.12,refl:0});draw(f,{fl:1,soft:.4,tr:.3,refl:1})}

/* shishi-odoshi: the bamboo tips, empties, and knocks */
const SO=[.35,0,-2.72];SO[1]=hgt(SO[0],SO[2]);const SOM=euler(.35,0,0,SO);let sTip=0,sW=.2;
const spout=(()=>{const m=new Mesh(),G=[.80,.86,.44];for(const x of[-.10,.10])tube(m,[toW(SOM,[x,-.1,0]),toW(SOM,[x,.50,0])],()=>.026,7,1,{col:()=>V.mul(G,.8)});tube(m,[toW(SOM,[-.13,.36,0]),toW(SOM,[.13,.36,0])],()=>.014,6,1,{col:()=>V.mul(G,.6)});tube(m,[toW(SOM,[.42,-.1,-.42]),toW(SOM,[.42,.88,-.42])],()=>.034,7,1,{col:()=>G});tube(m,[toW(SOM,[.44,.80,-.44]),toW(SOM,[.0,.66,.20])],()=>.024,7,1,{col:()=>G});rock(m,toW(SOM,[0,-.02,-.42]),[.17,.12,.14],1);draw(m,{rim:.12,refl:1});
 const t=new Mesh();tube(t,[[0,0,-.46],[0,0,.36]],()=>.042,9,4,{up:[0,1,0],col:(q)=>V.mul(G,abs(q-.5)<.04||q<.03?.72:1.05)});tube(t,[[0,.0,.355],[0,0,.362]],()=>.034,9,1,{up:[0,1,0],col:()=>[.2,.18,.1]});return draw(t,{rim:.12,refl:1})})();

/* waterfall sheet: aW = how much it is falling rather than running */
const fallM=(()=>{const m=new Mesh(),P=[[-4.9,1.83],[-4.3,1.80],[-3.75,1.76],[-3.36,1.70],[-3.17,1.50],[-3.09,1.12],[-3.04,.84],[-2.86,.80],[-2.66,.77],[-2.55,.62],[-2.48,.30],[-2.45,-.04]],n=60,k=14;let L=0,lp=null;for(let i=0;i<=n;i++){const p=spline(P,i/n),q=spline(P,min((i+1)/n,1)),b=spline(P,max((i-1)/n,0)),D=V.norm([0,q[1]-b[1],q[0]-b[0]]),N=[0,D[2],-D[1]];if(lp)L+=hypot(p[0]-lp[0],p[1]-lp[1]);lp=p;for(let j=0;j<=k;j++){const u=j/k,s=u*2-1,w=.50+.06*sin(i*.2)+.08*ss(.6,1,i/n);m.p([FALL[0]+s*w,p[1]+.03-.03*s*s,p[0]+.05*(1-s*s)*ss(.1,.6,-D[1])],N,u,L*1.6,[1,1,1],ss(.35,.9,-D[1]));if(i&&j){const q_=m.n-1;m.q(q_-k-2,q_-k-1,q_,q_-1)}}}return m.up()})();
const BOX=[-6.6,-4.6,13.4,9.6],waterM=(()=>{const m=new Mesh();for(const[x,z]of[[0,0],[1,0],[1,1],[0,1]])m.p([BOX[0]+x*BOX[2],0,BOX[1]+z*BOX[3]],[0,1,0]);m.q(0,1,2,3);return m.up()})();

/* ───────── targets ───────── */
const S0=shadowT(2048);
const HF=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'),WN=[384,276];
const waveT=[0,1].map(()=>{const f=gl.createFramebuffer(),t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,HF?gl.RGBA16F:gl.RGBA8,...(HF?WN:[1,1]),0,gl.RGBA,HF?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);return{f,t}});let wi_=0;
T.mask=tex(canv(...WN,(x,w,h)=>{const m=x.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const f=pondF(BOX[0]+(i+.5)/w*BOX[2],BOX[1]+(j+.5)/h*BOX[3]),k=(j*w+i)*4;m.data[k]=m.data[k+1]=m.data[k+2]=255*ss(.12,-.02,f);m.data[k+3]=255}x.putImageData(m,0,0)}),{clamp:2,noflip:1});
const drops=[];globalThis.ring=(x,z,r,s)=>{if(drops.length<60)drops.push([(x-BOX[0])/BOX[2],(z-BOX[1])/BOX[3],r/BOX[2],s])};
let lift=0,ps2=false,RT,RF,RL,B1,B2,ascii=null,asciiOn=false;
const resize=()=>{lift=min(.26,document.getElementById('hud').offsetHeight/innerHeight*.7);const D=min(devicePixelRatio||1,2),d=asciiOn?1:D,w=max(2,innerWidth*d|0),h=max(2,innerHeight*d|0);cv.width=w;cv.height=h;if(asciiOn)ascii.resize(innerWidth*D,innerHeight*D).set({cell:ACELL[acell]*D});const k=ps2&&!asciiOn?min(1,480/min(h,w*1.1)):min(1,1700/max(w,h));[RT,RF,RL,B1,B2].forEach(t=>t&&t.free());const W=max(2,w*k|0),H=max(2,h*k|0);RT=target(W,H,1);RF=target(W,H);RL=target(max(2,W>>1),max(2,H>>1),1);B1=target(max(1,W>>2),max(1,H>>2));B2=target(max(1,W>>2),max(1,H>>2))};
addEventListener('resize',resize);

/* ───────── light ───────── */
const TIMES={day:{sun:V.norm([-.42,.82,.46]),sc:[.80,.74,.62],amb:[.50,.55,.64],gnd:[.36,.39,.34],top:hex(0x4d97dc),hor:hex(0xd3e9f3),fog:hex(0xc9e2ea),cl:[1,1,1],cs:hex(0xb4cde8),deep:[.13,.31,.28],gr:[1.02,1,.99],night:0,lc:[0,0,0]},
 dusk:{sun:V.norm([-.74,.42,.40]),sc:[1.0,.55,.32],amb:[.46,.40,.54],gnd:[.38,.28,.30],top:hex(0x5b5da6),hor:hex(0xffbd8c),fog:hex(0xe9ae98),cl:hex(0xffd6b8),cs:hex(0xb67ea2),deep:[.19,.27,.33],gr:[1.04,.98,.97],night:.15,lc:[1.3,.75,.32]},
 night:{sun:V.norm([-.34,.80,.30]),sc:[.32,.42,.66],amb:[.20,.25,.44],gnd:[.13,.16,.27],top:hex(0x0a1334),hor:hex(0x2b4480),fog:hex(0x1f3464),cl:hex(0x6a82b6),cs:hex(0x223464),deep:[.07,.14,.20],gr:[1,1.02,1.07],night:1,lc:[2.3,1.35,.58]}};
const E=JSON.parse(JSON.stringify(TIMES.day));let goal=TIMES.day;const ease=k=>{for(const a in E)E[a]=Array.isArray(E[a])?V.mix(E[a],goal[a],k):mix(E[a],goal[a],k);E.sun=V.norm(E.sun)};

/* ───────── fish ───────── */
seed=2024;const fish=KOI.map((K,i)=>new Koi(K,i)),food=[];

/* ───────── camera and input ───────── */
const SHOT={garden:{t:[.15,.1,-.35],az:.32,el:.72,d:13.4},above:{t:[.25,0,.15],az:0,el:1.52,d:12.6},fall:{t:[-2.55,.55,-2.5],az:.42,el:.30,d:5.4},bridge:{t:[1.6,.42,.1],az:-.82,el:.27,d:6.3},koi:{t:[0,0,0],az:.5,el:.92,d:2.1}};
const cam={t:[0,.8,0],az:-.5,el:.34,d:19},tg={...SHOT.garden};let speed=.012,now=0,lastIn=-9,idle=0,follow=-1;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;if(calm)Object.assign(cam,SHOT.garden);
const $=i=>document.getElementById(i),tip=$('tip');let tipT=9;const say=(t,s=5)=>{tip.textContent=t;tip.style.opacity=1;tipT=s};
const press=(sel,b)=>document.querySelectorAll(sel).forEach(x=>x.setAttribute('aria-pressed',x===b));
document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const s=b.dataset.s;speed=calm?1:.02;press('[data-s]',b);if(s==='koi'){follow=(follow+1)%fish.length;Object.assign(tg,{az:cam.az,el:SHOT.koi.el,d:SHOT.koi.d});const K=fish[follow].K;b.textContent='Next koi';say(`${K.n}: ${K.d}`,7)}else{end();Object.assign(tg,SHOT[s])}});
const end=()=>{follow=-1;tipT=min(tipT,.01);document.querySelector('[data-s=koi]').textContent='Meet the koi'};
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{goal=TIMES[b.dataset.t];press('[data-t]',b)});
$('ps2').onclick=e=>{ps2=!ps2;e.target.setAttribute('aria-pressed',ps2);resize()};
const ACELL=[7,10,14,20],ALOOK=[['tinted','Tinted'],['black','On black'],['terminal','Terminal'],['paper','Paper']],ASET=[['ascii','ASCII'],['blocks','Blocks'],['katakana','カタカナ']];let acell=0,alook=0,aset=0;
const setAscii=v=>{if(v&&!ascii){try{ascii=new AsciiFilter({canvas:$('a'),edges:.4})}catch{$('ascii').disabled=true;return}}asciiOn=v;$('a').hidden=!v;$('aopt').hidden=!v;$('ascii').setAttribute('aria-pressed',v);if(v)ascii.set({look:ALOOK[alook][0],charset:ASET[aset][0]});$('alook').textContent='Look: '+ALOOK[alook][1];$('aset').textContent='Text: '+ASET[aset][1];$('asize').textContent='Size: '+ACELL[acell];resize()};
$('ascii').onclick=()=>setAscii(!asciiOn);$('alook').onclick=()=>{alook=(alook+1)%4;setAscii(true)};$('aset').onclick=()=>{aset=(aset+1)%3;setAscii(true)};$('asize').onclick=()=>{acell=(acell+1)%4;setAscii(true)};
const ptr=new Map();let moved=0,pinch=0,mid=null;
const pan=(dx,dy)=>{if(follow>=0)return;const k=tg.d*.00125,s=sin(cam.az),c=cos(cam.az);tg.t=[cl(tg.t[0]-(dx*c+dy*s)*k,-6,6.5),tg.t[1],cl(tg.t[2]+(dx*s-dy*c)*k,-4.5,5)]};
cv.oncontextmenu=e=>e.preventDefault();cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1)moved=0;else moved=99;pinch=0;mid=null};
cv.onpointermove=e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;moved+=abs(dx)+abs(dy);lastIn=now;speed=.14;if(ptr.size===2){const[a,b]=[...ptr.values()],l=hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(pinch){zoom(pinch/l);pan(m[0]-mid[0],m[1]-mid[1])}pinch=l;mid=m}else if(e.buttons&2||e.shiftKey)pan(dx,dy);else if(moved>5){tg.az-=dx*.0052;tg.el+=dy*.0042}};
cv.onpointerup=cv.onpointercancel=e=>{const one=ptr.size===1;ptr.delete(e.pointerId);if(one&&moved<8&&e.type==='pointerup'&&e.button===0)tap(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)};
const zoom=k=>{tg.d=cl(tg.d*k,1.1,20);speed=.14;lastIn=now};cv.addEventListener('wheel',e=>{e.preventDefault();zoom(exp(cl(e.deltaY,-120,120)*.0014))},{passive:false});
addEventListener('keydown',e=>{const k={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]}[e.key],w={w:[0,60],s:[0,-60],a:[60,0],d:[-60,0]}[e.key.toLowerCase()];if(e.metaKey||e.ctrlKey)return;if(k){tg.az+=k[0];tg.el+=k[1];e.preventDefault()}else if(w)pan(...w);else if(e.key==='+'||e.key==='=')zoom(.88);else if(e.key==='-')zoom(1.14);else return;speed=.1;lastIn=now});
let VP=I4,Vw=I4,eye=[0,5,8],asp=1;const fov=.62;
const feed=(x,z)=>{for(let i=0;i<8;i++){const X=x+R(-.28,.28),Z=z+R(-.28,.28);if(pondF(X,Z)<-.16&&food.length<60)food.push({x:X,z:Z,y:R(.5,1.1),t:0})}sfx('drop')};
const tap=(x,y)=>{const t=Math.tan(fov/2),r=[x*t*asp,(y-lift)*t,-1],d=V.norm([Vw[0]*r[0]+Vw[1]*r[1]+Vw[2]*r[2],Vw[4]*r[0]+Vw[5]*r[1]+Vw[6]*r[2],Vw[8]*r[0]+Vw[9]*r[1]+Vw[10]*r[2]]);if(d[1]>-.02)return;const k=-eye[1]/d[1],X=eye[0]+d[0]*k,Z=eye[2]+d[2]*k;if(pondF(X,Z)<-.05)feed(X,Z)};

/* ───────── sprites ───────── */
const petals=Array.from({length:150},(_,i)=>({s:i<85?1:0,p:[0,0,0],r:R(TAU),z:R(.026,.042),v:R(.22,.42),w:R(.6,1.4),t:R(40)}));
const place=(q,w)=>{if(w){do{q.p=[R(-5.2,5.8),.012,R(-3,3.8)]}while(pondF(q.p[0],q.p[2])>-.15);q.s=1;q.t=R(20,60)}else{const s=petalsFrom[Math.random()*petalsFrom.length|0];q.p=[s[0]+R(-.5,.5),s[1]+R(-.3,.3),s[2]+R(-.5,.5)];q.s=0}};petals.forEach(q=>{place(q,q.s);if(!q.s)q.p[1]*=R(.2,1)});
const flies=Array.from({length:30},()=>({p:[R(-7,7),R(.25,1.7),R(-4,5)],f:R(TAU)})),mist=Array.from({length:46},()=>({t:R(1),x:0,z:0,v:0,s:0,y:0}));
const SB=new Float32Array(9*6*520);let sn=0;const sva=gl.createVertexArray(),sbo=gl.createBuffer();gl.bindVertexArray(sva);gl.bindBuffer(gl.ARRAY_BUFFER,sbo);gl.bufferData(gl.ARRAY_BUFFER,SB.byteLength,gl.DYNAMIC_DRAW);[[3,0],[2,12],[4,20]].forEach(([s,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,36,o)});
const quad=(p,X,Y,k,c,a)=>{if(sn+54>SB.length)return;const u=(k&3)/4,v=1-((k>>2)+1)/2;for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){SB[sn++]=p[0]+X[0]*x+Y[0]*y;SB[sn++]=p[1]+X[1]*x+Y[1]*y;SB[sn++]=p[2]+X[2]*x+Y[2]*y;SB[sn++]=u+(x*.49+.5)*.25;SB[sn++]=v+(y*.49+.5)*.5;SB[sn++]=c[0];SB[sn++]=c[1];SB[sn++]=c[2];SB[sn++]=a}};
const sprites=(t,dt,rx,uy)=>{sn=0;const lit=V.add(E.amb,E.sc,.8),Lc=c=>[c[0]*lit[0],c[1]*lit[1],c[2]*lit[2]];
 for(const q of petals){const p=q.p;q.t-=dt;if(q.s){const n=pondG(p[0],p[2]),e=pondF(p[0],p[2])+.12,fx=p[0]-FALL[0],fz=p[2]-FALL[1],fd=hypot(fx,fz)+.3;p[0]+=(.022*sin(t*.11+q.r)+.05*fx/fd/fd-(e>0?n[0]*e*.6:0))*dt;p[2]+=(.022*cos(t*.13+q.r*2)+.05*fz/fd/fd-(e>0?n[1]*e*.6:0))*dt;p[1]=.012;q.r+=dt*.07*q.w;const c=cos(q.r)*q.z,s=sin(q.r)*q.z;quad(p,[c,0,s],[-s,0,c],1,Lc([1,.83,.90]),1);if(q.t<0)place(q,0)}
  else{p[1]-=q.v*dt;p[0]+=(.16+.22*sin(t*1.2*q.w+q.r))*dt;p[2]+=.18*cos(t*1.0*q.w+q.r*2)*dt;const g=pondF(p[0],p[2])<-.05?.012:hgt(p[0],p[2]);if(p[1]<=g){if(g===.012){q.s=1;q.t=R(25,60);ring(p[0],p[2],.04,.007)}else place(q,0)}const a=t*2.1*q.w+q.r,X=[cos(a)*q.z,sin(a*.7)*q.z*.6,sin(a)*q.z],Y=V.mul(V.norm(V.cross(X,[sin(a),.5,cos(a)])),q.z);quad(p,X,Y,1,Lc([1,.84,.91]),1)}}
 for(let i=food.length;i--;){const q=food[i];q.t+=dt;if(q.y>.012){q.y=max(.012,q.y-(1.2+q.t*3)*dt);if(q.y===.012)ring(q.x,q.z,.05,.03)}if(q.eaten||q.t>26){food.splice(i,1);continue}quad([q.x,q.y+.004,q.z],[.020,0,0],[0,0,.020],4,Lc([.62,.36,.16]),1);quad([q.x,q.y+.005,q.z],[.011,0,0],[0,0,.011],4,Lc([.75,.46,.2]),1)}
 for(const m of mist){m.t+=dt*m.v;if(m.t>=1||!m.v){m.t=0;m.v=R(.6,1.5);m.x=FALL[0]+R(-.55,.55);m.z=-2.42+R(.1);m.s=R(.05,.15);m.y=R(.06,.24)}const p=[m.x+(m.x-FALL[0])*m.t*.4,.04+m.y*4*m.t*(1-m.t),m.z+m.t*.3],a=.22*sin(m.t*PI);quad(p,V.mul(rx,m.s*(.5+m.t)),V.mul(uy,m.s*(.5+m.t)),4,lit,-a)}
 {const w=toW(SOM,[0,.655,.205]),b=toW(SOM,[0,.40,.21]);quad(V.mix(w,b,.5),V.mul(rx,.009),[0,(w[1]-b[1])/2,0],4,lit,.8);if(sTip>.35){const k=ss(.35,.55,sTip),e=toW(SOM,[0,.12,.40]);quad(V.add(e,[0,.02,0]),V.mul(rx,.02),[0,.16,0],4,lit,k*.8)}}
 if(E.night>.1){for(const l of lamp){quad(l,V.mul(rx,.95),V.mul(uy,.95),4,[1,.62,.28],-.30*ss(.1,.8,E.night))}for(const f of flies){const p=[f.p[0]+.6*sin(t*.4+f.f),f.p[1]+.25*sin(t*.7+f.f*3),f.p[2]+.6*cos(t*.33+f.f*2)],b=pow(max(sin(t*1.3+f.f*7),0),2)*ss(.15,1,E.night);quad(p,V.mul(rx,.055),V.mul(uy,.055),4,[.75,1,.35],-b);quad(p,V.mul(rx,.015),V.mul(uy,.015),4,[1,1,.7],-b)}}};

/* ───────── frame ───────── */
const bind=(u,t,n)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,n)};
const empty=gl.createVertexArray(),full=()=>{gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLES,0,3)};
const env=(u,t,m0)=>{for(const[a,b]of[['uSun','sun'],['uSunC','sc'],['uAmb','amb'],['uGnd','gnd'],['uFog','fog'],['uDeep','deep'],['uLc','lc']])if(u[a])gl.uniform3fv(u[a],E[b]);gl.uniform3fv(u.uL0,lamp[0]);gl.uniform3fv(u.uL1,lamp[1]);gl.uniform1f(u.uT,t);if(u.uS0)gl.uniformMatrix4fv(u.uS0,false,m0);bind(u.uD0,S0.t,5);if(u.uCa)bind(u.uCa,T.caust,6)};
const pass=(P,vp,sh,rf,rx,uy)=>{const u=P.u;gl.uniformMatrix4fv(u.uVP,false,vp);gl.uniform3fv(u.uRx,rx);gl.uniform3fv(u.uUy,uy);for(const o of items){if(sh?!o.cast:rf&&!o.refl)continue;gl.uniformMatrix4fv(u.uM,false,o.M);gl.uniform1f(u.uBr,0);gl.uniform1f(u.uWi,o.wi);gl.uniform1f(u.uBb,o.bb);gl.uniform1f(u.uCut,o.cut);if(!sh||o.cut)bind(u.uTex,o.tex,0);
 if(!sh){gl.uniform1f(u.uTri,o.tri);gl.uniform1f(u.uTr,o.tr);gl.uniform1f(u.uRim,o.rim);gl.uniform1f(u.uSoft,o.soft);gl.uniform1f(u.uEm,o.em);gl.uniform1f(u.uSh,o.sh);gl.uniform1f(u.uSpec,o.spec||0);gl.uniform1f(u.uFl,o.fl||0);gl.uniform1f(u.uGh,rf?0:o.gh||0)}gl.bindVertexArray(o.m.a);gl.drawElements(gl.TRIANGLES,o.m.c,gl.UNSIGNED_INT,0)}};
const koiPass=(P,vp,fins)=>{const u=P.u;gl.uniformMatrix4fv(u.uVP,false,vp);gl.uniform1f(u.uFin,fins);const L=fins?[...fish].sort((a,b)=>a.p[1]-b.p[1]):fish;for(const f of L){gl.uniformMatrix4fv(u.uM,false,f.M);gl.uniform4fv(u['uSp[0]'],f.sp);gl.uniform1f(u.uFan,f.fan);gl.uniform1f(u.uGi,f.girth);gl.uniform1f(u.uMo,f.mouth);gl.uniform1f(u.uGl,cl(1.25-f.v*2.2,.2,1));if(u.uMet)gl.uniform1f(u.uMet,f.K.metal||0);if(u.uTex)bind(u.uTex,f.tex,0);const m=fins?f.m.f:f.m.b;gl.bindVertexArray(m.a);gl.drawElements(gl.TRIANGLES,m.c,gl.UNSIGNED_INT,0)}};
const skyDraw=(t,vw,l,fl)=>{gl.disable(gl.DEPTH_TEST);gl.useProgram(sky.p);const u=sky.u,s=fl;gl.uniformMatrix4fv(u.uB,false,new Float32Array([vw[0],s*vw[4],vw[8],0,vw[1],s*vw[5],vw[9],0,vw[2],s*vw[6],vw[10],0,0,0,0,1]));gl.uniform2f(u.uK,Math.tan(fov/2)*asp,Math.tan(fov/2));gl.uniform1f(u.uS,l);for(const[a,b]of[['uTop','top'],['uHor','hor'],['uSun','sun'],['uSunC','sc'],['uCl','cl'],['uCs','cs']])gl.uniform3fv(u[a],E[b]);gl.uniform1f(u.uT,t);gl.uniform1f(u.uNight,E.night);bind(u.uTex,T.cloud,0);full();gl.enable(gl.DEPTH_TEST)};
let wt=0;const ripples=dt=>{if(!HF)return;wt=min(wt+dt,.05);gl.useProgram(wave.p);gl.disable(gl.DEPTH_TEST);gl.viewport(0,0,...WN);while(wt>0){wt-=1/60;if(Math.random()<.9)ring(FALL[0]+(Math.random()-.5)*.9,-2.34+(Math.random()-.5)*.16,.07,(Math.random()-.4)*.05);const d=drops.splice(0,16),a=waveT[wi_],b=waveT[wi_^=1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);bind(wave.u.uTex,a.t,0);bind(wave.u.uMk,T.mask,1);gl.uniform1i(wave.u.uN,d.length);if(d.length)gl.uniform4fv(wave.u['uDr[0]'],new Float32Array(d.flat()));full()}};
const render=(t,dt)=>{now=t;ease(1-exp(-dt*1.6));if(tipT>0&&(tipT-=dt)<=0)tip.style.opacity=0;
 for(const f of fish)f.step(dt,fish,food,hgt);
 /* bamboo spout: fills, tips, knocks */
 sW+=dt*.085;const tipG=sW>1?1:0;if(sW>1.12){sW=0;setTimeout(()=>sfx('tok'),380)}sTip=mix(sTip,tipG,1-exp(-dt*(tipG?6:9)));spout.M=mm(SOM,euler(0,mix(-.30,.52,sTip),0,[0,.36,0]));glow[0].em=.15+E.night*1.5+.05*sin(t*7)*E.night;
 /* camera */
 tg.el=cl(tg.el,.09,1.53);if(follow>=0){const f=fish[follow];tg.t=[...f.p]}const k=1-pow(1-speed,dt*60);if(speed<.05&&!ptr.size)speed=min(speed+dt*.004,.05);cam.t=V.mix(cam.t,tg.t,follow>=0?max(k,1-exp(-dt*2.6)):k);cam.az=mix(cam.az,tg.az,k);cam.el=mix(cam.el,tg.el,k);cam.d=mix(cam.d,tg.d,k);
 const dr=calm||t-lastIn<4?0:1;idle=mix(idle,dr,1-exp(-dt*.5));const az=cam.az+idle*.10*sin(t*.10),el=min(cam.el+idle*.018*sin(t*.17),1.54);asp=cv.width/cv.height;const D=cam.d*pow(max(1,1.42/asp),mix(.15,.52,ss(2,8,cam.d)))*(1+lift*.5);
 eye=[cam.t[0]+sin(az)*cos(el)*D,cam.t[1]+sin(el)*D,cam.t[2]+cos(az)*cos(el)*D];eye[1]=max(eye[1],max(hgt(eye[0],eye[2]),0)+.22);
 Vw=look(eye,cam.t,[-sin(az)*.02,1,-cos(az)*.02]);const Pm=persp(fov,asp,.08,220);Pm[9]=-lift;VP=mm(Pm,Vw);const rx=[Vw[0],Vw[4],Vw[8]],uy=[Vw[1],Vw[5],Vw[9]];
 gl.disable(gl.BLEND);ripples(dt);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
 /* shadows */
 const c=[.2,0,-.4],lv=look(V.add(c,E.sun,20),c),m0=mm(ortho(9.4,3,36),lv);gl.bindFramebuffer(gl.FRAMEBUFFER,S0.f);gl.viewport(0,0,S0.n,S0.n);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(depth.p);gl.uniform1f(depth.u.uT,t);pass(depth,m0,1,0,[lv[0],lv[4],lv[8]],[lv[1],lv[5],lv[9]]);gl.useProgram(koiD.p);koiPass(koiD,m0,0);koiPass(koiD,m0,1);
 /* mirrored garden for the water's surface */
 const FY=new Float32Array([1,0,0,0,0,-1,0,0,0,0,1,0,0,0,0,1]);gl.bindFramebuffer(gl.FRAMEBUFFER,RL.f);gl.viewport(0,0,RL.w,RL.h);gl.clear(gl.DEPTH_BUFFER_BIT);skyDraw(t,Vw,lift,-1);gl.useProgram(main.p);env(main.u,t,m0);gl.uniform3f(main.u.uEye,eye[0],-eye[1],eye[2]);gl.uniform1f(main.u.uClip,1);bind(main.u.uTx2,T.pebble,1);pass(main,mm(VP,FY),0,1,rx,[uy[0],-uy[1],uy[2]]);
 /* garden and everything under water */
 gl.bindFramebuffer(gl.FRAMEBUFFER,RT.f);gl.viewport(0,0,RT.w,RT.h);gl.clear(gl.DEPTH_BUFFER_BIT);skyDraw(t,Vw,lift,1);gl.useProgram(main.p);gl.uniform3fv(main.u.uEye,eye);gl.uniform1f(main.u.uClip,0);gl.uniform4f(main.u.uSee,...cam.t,follow>=0&&cam.d<5?1:0);pass(main,VP,0,0,rx,uy);
 gl.useProgram(koiP.p);env(koiP.u,t,m0);gl.uniform3fv(koiP.u.uEye,eye);koiPass(koiP,VP,0);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);koiPass(koiP,VP,1);gl.disable(gl.BLEND);gl.depthMask(true);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,RT.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,RF.f);gl.blitFramebuffer(0,0,RT.w,RT.h,0,0,RT.w,RT.h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,RT.f);
 /* the water itself */
 let u=surf.u;gl.useProgram(surf.p);env(u,t,m0);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform3fv(u.uEye,eye);gl.uniform2f(u.uRes,RT.w,RT.h);gl.uniform4f(u.uBox,...BOX);gl.uniform2f(u.uFall,FALL[0],-2.3);bind(u.uRf,RF.t,0);bind(u.uRl,RL.t,1);bind(u.uH,waveT[wi_].t,2);bind(u.uNz,T.noise,3);gl.bindVertexArray(waterM.a);gl.drawElements(gl.TRIANGLES,waterM.c,gl.UNSIGNED_INT,0);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);u=fallP.u;gl.useProgram(fallP.p);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform1f(u.uT,t);gl.uniform3fv(u.uAmb,E.amb);gl.uniform3fv(u.uSunC,E.sc);bind(u.uNz,T.noise,0);gl.bindVertexArray(fallM.a);gl.drawElements(gl.TRIANGLES,fallM.c,gl.UNSIGNED_INT,0);
 sprites(t,dt,rx,uy);gl.useProgram(spr.p);gl.uniformMatrix4fv(spr.u.uVP,false,VP);bind(spr.u.uTex,T.atlas,0);gl.bindVertexArray(sva);gl.bindBuffer(gl.ARRAY_BUFFER,sbo);gl.bufferSubData(gl.ARRAY_BUFFER,0,SB,0,sn);gl.drawArrays(gl.TRIANGLES,0,sn/9);gl.disable(gl.BLEND);gl.depthMask(true);
 gl.disable(gl.DEPTH_TEST);gl.useProgram(blur.p);for(const[a,b,x,y,th]of[[RT,B1,1/B1.w,0,.74],[B1,B2,0,1/B1.h,0]]){gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);bind(blur.u.uTex,a.t,0);gl.uniform2f(blur.u.uD,x,y);gl.uniform1f(blur.u.uB,th);full()}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.useProgram(post.p);bind(post.u.uTex,RT.t,0);bind(post.u.uBl,B2.t,1);gl.uniform2f(post.u.uRes,RT.w,RT.h);gl.uniform1f(post.u.uPs,ps2&&!asciiOn?1:0);gl.uniform1f(post.u.uT,t);gl.uniform3fv(post.u.uGr,E.gr);full();if(asciiOn)ascii.render(cv)};

/* ───────── sound: falling water, a plucked koto, the bamboo's knock ───────── */
let ac,out,on=false,buf;const note=(f,t,l,g,ty='sine')=>{const o=ac.createOscillator(),e=ac.createGain();o.type=ty;o.frequency.setValueAtTime(f*1.006,t);o.frequency.exponentialRampToValueAtTime(f,t+.05);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+.004);e.gain.exponentialRampToValueAtTime(.0003,t+l);o.connect(e);e.connect(out);o.start(t);o.stop(t+l+.05)};
const koto=(m,t,g)=>{const f=440*pow(2,(m-69)/12);note(f,t,2.6,g,'triangle');note(f*2.003,t,1.4,g*.4);note(f*3.01,t,.6,g*.22);note(f*5.02,t,.18,g*.12)};
globalThis.sfx=k=>{if(!on)return;const t=ac.currentTime;if(k==='tok'){note(410,t,.16,.22,'triangle');note(905,t,.07,.10);note(405,t+.13,.10,.05,'triangle')}else if(k==='gulp'){note(190,t,.10,.10);note(330,t+.05,.08,.06)}else if(k==='drop')for(let i=0;i<5;i++)note(900+Math.random()*900,t+.35+i*.05,.06,.018)};
const noiseLoop=(ty,f,q,g)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),e=ac.createGain();s.buffer=buf;s.loop=true;s.playbackRate.value=.8+Math.random()*.4;b.type=ty;b.frequency.value=f;b.Q.value=q;e.gain.value=g;s.connect(b);b.connect(e);e.connect(ac.destination);s.start()};
let nt=0;const SC=[62,63,67,69,70,74,75,79,81,82];let at=4;const music=()=>{if(!on)return;while(nt<ac.currentTime+1){const run=Math.random()<.22?3:1;for(let i=0;i<run;i++){at=cl(at+(Math.random()*5|0)-2,0,9);koto(SC[at],nt+i*.16,.075)}if(Math.random()<.35)koto(SC[at%5]-12,nt,.07);if(E.night<.5&&Math.random()<.3){const f=2600+Math.random()*900;for(let j=0;j<5;j++)note(f*(1+.1*(j%2)),nt+.4+j*.1,.08,.008)}if(E.night>.5)for(let j=0;j<4;j++)note(4200,nt+.2+j*.07,.045,.006,'triangle');nt+=[.55,.8,1.1,1.7][Math.random()*4|0]}};
$('snd').onclick=async()=>{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();out=ac.createGain();const d=ac.createDelay(1),f=ac.createGain();d.delayTime.value=.31;f.gain.value=.36;out.connect(ac.destination);out.connect(d);d.connect(f);f.connect(d);f.connect(ac.destination);buf=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const b=buf.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1;noiseLoop('bandpass',900,.5,.030);noiseLoop('lowpass',340,.4,.05);noiseLoop('bandpass',3200,.8,.010);setInterval(music,250)}on=!on;$('snd').setAttribute('aria-pressed',on);try{on?await ac.resume():await ac.suspend()}catch{}if(on){nt=max(nt,ac.currentTime+.1);music()}};

resize();
window.__pond={render,cam,tg,SHOT,TIMES,fish,tris,feed,food,set(s,tm){const o=typeof s==='string'?SHOT[s]:s;Object.assign(cam,o);Object.assign(tg,o);if(tm){goal=TIMES[tm];ease(1)}},follow(i){follow=i},ascii(l,c,z){alook=l;aset=c;acell=z;setAscii(true)}};
if(!window.__manual){let last=0,T0=0;const loop=ms=>{const s=ms/1000,dt=min(max(s-last,0),.05);last=s;T0+=dt;render(T0,dt);requestAnimationFrame(loop)};requestAnimationFrame(loop)}
}
