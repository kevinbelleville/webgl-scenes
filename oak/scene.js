'use strict';
{
/* ───────── small maths ───────── */
const {sin,cos,PI,abs,min,max,sqrt,exp,floor,hypot,atan2,pow}=Math, TAU=PI*2;
let seed=7; const R=(a=1,b)=>{seed=(seed*16807)%2147483647;const r=seed/2147483647;return b===undefined?r*a:a+r*(b-a)};
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x, mix=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const V={add:(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
 dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 norm:a=>{const l=hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},mix:(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]};
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
const mm=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const persp=(f,a,n,z)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])};
const ortho=(s,n,f)=>new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]);
const look=(e,t,u=[0,1,0])=>{const z=V.norm(V.sub(e,t)),x=V.norm(V.cross(u,z)),y=V.cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1])};
const frame=(x,y,z,p)=>new Float32Array([...x,0,...y,0,...z,0,...p,1]);
const euler=(yaw,pitch,roll,p)=>{const a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch),e=cos(roll),f=sin(roll);
 const Y=new Float32Array([a,0,-b,0,0,1,0,0,b,0,a,0,0,0,0,1]),X=new Float32Array([1,0,0,0,0,c,d,0,0,-d,c,0,0,0,0,1]),Z=new Float32Array([e,f,0,0,-f,e,0,0,0,0,1,0,0,0,0,1]);
 const m=mm(Y,mm(X,Z));m[12]=p[0];m[13]=p[1];m[14]=p[2];return m};
const I4=euler(0,0,0,[0,0,0]);
const toL=(m,x,y,z)=>{x-=m[12];y-=m[13];z-=m[14];return[x*m[0]+y*m[1]+z*m[2],x*m[4]+y*m[5]+z*m[6],x*m[8]+y*m[9]+z*m[10]]};
const toW=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const hash=(x,y)=>{const s=sin(x*127.1+y*311.7)*43758.5453;return s-floor(s)};
const noise=(x,y)=>{const i=floor(x),j=floor(y),a=ss(0,1,x-i),b=ss(0,1,y-j);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)};
const fbm=(x,y)=>noise(x,y)*.5+noise(x*2.1,y*2.1)*.3+noise(x*4.3,y*4.3)*.2;

/* ───────── GL ───────── */
const cv=document.getElementById('c'), gl=cv.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:false});
if(!gl){document.getElementById('tip').textContent='This scene needs WebGL 2, which this browser has turned off.';throw new Error('no webgl2')}
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,'#version 300 es\nprecision highp float;precision highp sampler2DShadow;\n'+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
 ['aP','aN','aU','aC','aW'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}return{p,u}};

const WARP=`uniform mat4 uM;uniform float uT,uBr,uWi,uBb;uniform vec3 uRx,uUy;
vec3 crn(vec2 u,vec3 p){float a=fract(p.x*7.13+p.z*3.71+p.y*5.17)*6.2832;vec2 c=mat2(cos(a),sin(a),-sin(a),cos(a))*(u*2.-1.);return uRx*c.x+uUy*c.y;}
vec4 warp(vec3 p,vec3 n,float w){p+=n*uBr*w;vec4 q=uM*vec4(p,1.);if(uBb>0.){q.xyz+=crn(aU,p)*w;w=1.;}
 float a=uT*1.5+q.x*.55+q.z*.4,b=uT*3.7+q.x*2.3+q.y*1.7;q.xyz+=uWi*w*vec3(sin(a)+.35*sin(b),.25*sin(b*.8),.6*cos(a*.8)+.3*cos(b));return q;}`;
/* Lighting is evaluated per vertex (Gouraud), as the PS2's vector units did */
const main=prog(`in vec3 aP,aN,aC;in vec2 aU;in float aW;${WARP}
uniform mat4 uVP,uS0,uS1;uniform vec3 uSun,uEye;uniform float uSoft;
out vec3 vC,vN,vO,vQ;out vec2 vU;out float vL,vF,vR;out vec4 v0,v1;
void main(){vec4 q=warp(aP,aN,aW);vec3 n=normalize(mat3(uM)*aN+uBb*.35*crn(aU,aP));gl_Position=uVP*q;vC=aC;vU=aU;vN=n;vO=aP;vQ=q.xyz;
 float l=dot(n,uSun);vL=smoothstep(-.12-uSoft,.72,l);vec3 v=normalize(uEye-q.xyz);vR=pow(1.-abs(dot(n,v)),3.);
 float d=distance(uEye,q.xyz);vF=.84*(1.-exp(-max(d-10.,0.)*.0095));
 v0=uS0*vec4(q.xyz+n*.012,1.);v1=uS1*vec4(q.xyz+n*.05,1.);}`,
`in vec3 vC,vN,vO,vQ;in vec2 vU;in float vL,vF,vR;in vec4 v0,v1;out vec4 o;
uniform sampler2D uTex;uniform sampler2DShadow uD0,uD1;uniform vec3 uSunC,uAmb,uGnd,uFog,uSun,uEye;uniform float uCut,uTri,uTr,uRim,uEm,uSh,uCk,uT;
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float sh(sampler2DShadow s,vec4 p,float r,float b){vec3 c=p.xyz*.5+.5;c.z-=b;float a=0.;for(int i=0;i<4;i++)a+=texture(s,c+vec3((float(i&1)-.5)*r,(float(i>>1)-.5)*r,0.));return a*.25;}
void main(){vec4 t;
 if(uTri>0.){vec3 w=pow(abs(vN),vec3(4.));w/=w.x+w.y+w.z;t=texture(uTex,vO.zy*uTri)*w.x+texture(uTex,vO.xz*uTri)*w.y+texture(uTex,vO.xy*uTri)*w.z;}else t=texture(uTex,vU);
 if(t.a<uCut)discard;if(uCut>0.)t.rgb/=max(t.a,.35);
 float k=max(abs(v0.x),abs(v0.y)),s=1.;
 if(max(abs(v1.x),abs(v1.y))<.98)s=sh(uD1,v1,.0016,.0012);
 if(k<.96)s=mix(sh(uD0,v0,.0016,.0010),s,smoothstep(.8,.96,k));
 s=mix(1.,s,uSh);if(uCk>0.){vec2 q=vQ.xz-uSun.xz/uSun.y*vQ.y+.06*vec2(sin(uT*.9+vQ.x),cos(uT*.7+vQ.z));float g=vn(q*3.1)*.6+vn(q*7.3+4.)*.4;s*=1.-uCk*smoothstep(7.5,2.5,length(vQ.xz))*(1.-smoothstep(.40,.56,g));}vec3 b=t.rgb*vC,amb=mix(uGnd,uAmb,vN.y*.5+.5);
 vec3 c=b*(amb+uSunC*vL*s);
 vec3 v=normalize(vQ-uEye);c+=b*uSunC*uTr*(.25+pow(max(dot(v,uSun),0.),3.)*1.1)*s;
 c+=uRim*vR*(amb*.45+uSunC*.35*s)*(.35+.65*b);c+=b*uEm;
 o=vec4(mix(c,uFog,vF),1.);}`);
const depth=prog(`in vec3 aP,aN;in vec2 aU;in float aW;${WARP}uniform mat4 uVP;out vec2 vU;void main(){gl_Position=uVP*warp(aP,aN,aW);vU=aU;}`,
`in vec2 vU;uniform sampler2D uTex;uniform float uCut;void main(){if(uCut>0.&&texture(uTex,vU).a<uCut)discard;}`);
const FS=`out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(q*2.-1.,0.,1.);}`;
const sky=prog(FS,`in vec2 q;out vec4 o;uniform mat4 uB;uniform vec2 uK;uniform float uS;uniform vec3 uTop,uHor,uSun,uSunC,uCl,uCs;uniform float uT,uNight;uniform sampler2D uTex;
float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
void main(){vec3 d=normalize(mat3(uB)*vec3((q*2.-1.-vec2(0.,uS))*uK,-1.));float y=max(d.y,0.);vec3 c=mix(uHor,uTop,pow(y,.55));
 float s=max(dot(d,uSun),0.);c+=uSunC*(pow(s,700.)*1.6+pow(s,24.)*.28+pow(s,4.)*.1);
 if(uNight>.01){vec3 g=floor(d*150.);float r=h(g);vec3 f=fract(d*150.)-.5;c+=uNight*step(.9965,r)*smoothstep(.3,.0,length(f))*(.6+.4*sin(uT*2.+r*9e3));}
 float a=atan(d.x,d.z)/6.28318;vec2 u=vec2(a*2.+uT*.0009,1.-(d.y+.04)/.62);
 if(u.y>0.&&u.y<1.){vec4 t=textureLod(uTex,u,0.);c=mix(c,mix(uCs,uCl,t.r),t.a*.96*smoothstep(-.03,.05,d.y));}
 o=vec4(c,1.);}`);
const spr=prog(`layout(location=0)in vec3 aP;layout(location=1)in vec2 aU;layout(location=2)in vec4 aC;uniform mat4 uVP;out vec2 u;out vec4 c;void main(){gl_Position=uVP*vec4(aP,1.);u=aU;c=aC;}`,
`in vec2 u;in vec4 c;out vec4 o;uniform sampler2D uTex;void main(){vec4 t=texture(uTex,u);o=vec4(t.rgb*c.rgb*t.a*abs(c.a),c.a<0.?0.:t.a*c.a);}`);
const blur=prog(FS,`in vec2 q;out vec4 o;uniform sampler2D uTex;uniform vec2 uD;uniform float uB;void main(){vec3 c=vec3(0);float w=0.;for(int i=-4;i<=4;i++){float g=exp(-float(i*i)*.12);c+=max(texture(uTex,q+uD*float(i)).rgb-uB,0.)*g;w+=g;}o=vec4(c/w*(1.+uB),1.);}`);
/* Final pass: soft bloom, ordered dither down to 16-bit colour, faint interlace */
const post=prog(FS,`in vec2 q;out vec4 o;uniform sampler2D uTex,uBl;uniform vec2 uRes;uniform float uPs,uT;uniform vec3 uGr;
void main(){vec3 c=texture(uTex,q).rgb;c+=texture(uBl,q).rgb*.62;c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.1)*uGr;c=c/(1.+max(c-.82,0.)*.75);
 vec2 e=q-.5;c*=1.-dot(e,e)*.42;
 if(uPs>.5){ivec2 p=ivec2(q*uRes);int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);float d=(float(m[(p.x&3)+(p.y&3)*4])+.5)/16.-.5;
  c=floor(c*31.+d*.9+.5)/31.;c*=1.-.028*float(p.y&1);}
 o=vec4(c,1.);}`);

const tex=(c,o={})=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,!o.noflip);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.clamp===2?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 if(o.clamp){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}return t};
const canv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f(x,w,h);return c};
const rgb=(r,g,b,a=1)=>`rgba(${r|0},${g|0},${b|0},${a})`;

/* ───────── painted textures ───────── */
const T={};
T.white=tex(canv(4,4,(x)=>{x.fillStyle='#fff';x.fillRect(0,0,4,4)}));
const speck=(n,f)=>canv(n,n,(x)=>{const d=x.createImageData(n,n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const c=f(i,j)*255,k=(j*n+i)*4;d.data[k]=d.data[k+1]=d.data[k+2]=c;d.data[k+3]=255}x.putImageData(d,0,0)});
T.knit=tex(speck(64,(i,j)=>{const a=(i%16)/16,b=((j+abs(a-.5)*16)%8)/8;return .84+.16*sin(b*PI)*(.55+.45*sin(abs(a-.5)*TAU))-(a<.07?.12:0)}));
T.denim=tex(speck(64,(i,j)=>.88+.1*(((i+j)>>1)%2)+.06*(hash(i,j)-.5)));
T.nylon=tex(speck(32,(i,j)=>.93+.07*((i>>1)+(j>>1)&1)));
T.fur=tex(speck(64,(i,j)=>.86+.18*(hash(i,floor(j/5)+(i%3))-.3)));
T.bark=tex(canv(256,256,(x,w,h)=>{x.fillStyle='#8a7258';x.fillRect(0,0,w,h);
 for(let i=0;i<900;i++){const X=R(w),Y=R(h),l=R(14,60),s=R();x.strokeStyle=s<.5?rgb(62,46,36,.45):s<.8?rgb(176,150,116,.4):rgb(110,122,82,.28);x.lineWidth=R(1.5,5);
  for(const oy of[0,-h,h]){x.beginPath();x.moveTo(X,Y+oy);x.quadraticCurveTo(X+R(-7,7),Y+oy+l/2,X+R(-5,5),Y+oy+l);x.stroke()}}
 for(let i=0;i<21;i++){let X=i*w/21+R(-5,5);const X0=X;x.strokeStyle=rgb(50,37,30,.55);x.lineWidth=R(1.5,3.6);x.beginPath();x.moveTo(X,0);for(let y=16;y<h;y+=16){X=X0+R(-4,4);x.lineTo(X,y)}x.lineTo(X0,h);x.stroke()}}));
T.grass=tex(canv(256,256,(x,w,h)=>{x.fillStyle='#84ad58';x.fillRect(0,0,w,h);for(let i=0;i<4200;i++){const X=R(w),Y=R(h),s=R();x.strokeStyle=s<.4?rgb(94,138,60,.55):s<.8?rgb(158,190,98,.5):rgb(196,206,120,.45);x.lineWidth=1.5;x.beginPath();x.moveTo(X,Y);x.lineTo(X+R(-4,4),Y-R(5,13));x.stroke()}}));
const leaf=(x,X,Y,a,s,c,v)=>{x.save();x.translate(X,Y);x.rotate(a);x.scale(s,s);x.fillStyle=c;x.beginPath();x.moveTo(0,10);
 for(const[p,q]of[[[-5,8],[-4,5]],[[-7,4],[-4.5,1]],[[-7.5,-2],[-4,-4]],[[-5,-9],[0,-11]],[[5,-9],[4,-4]],[[7.5,-2],[4.5,1]],[[7,4],[4,5]],[[5,8],[0,10]]])x.quadraticCurveTo(p[0],p[1],q[0],q[1]);x.fill();
 x.strokeStyle=v;x.lineWidth=.9;x.beginPath();x.moveTo(0,12);x.lineTo(0,-8);x.stroke();x.restore()};
T.leaves=tex(canv(256,256,(x,w)=>{for(let i=0;i<78;i++){const r=sqrt(R())*98,a=R(TAU),k=i/78;leaf(x,w/2+cos(a)*r,w/2+sin(a)*r,R(TAU),R(1.5,2.3),rgb(mix(66,166,k)+R(-14,14),mix(112,204,k)+R(-12,12),mix(48,84,k)),rgb(214,232,140,.4))}}),{clamp:1});
T.tuft=tex(canv(128,128,(x,w,h)=>{for(let i=0;i<34;i++){const X=R(18,110),l=R(45,112),b=R(-26,26),k=i/34,W=R(3,6);const g=x.createLinearGradient(0,h,0,h-l);g.addColorStop(0,rgb(112,152,70));g.addColorStop(1,rgb(mix(140,196,k),mix(178,220,k),mix(74,110,k)));x.fillStyle=g;x.beginPath();x.moveTo(X-W,h);x.quadraticCurveTo(X-W+b*.2,h-l*.6,X+b,h-l);x.quadraticCurveTo(X+W+b*.2,h-l*.6,X+W,h);x.fill()}}),{clamp:1});
T.flower=tex(canv(128,128,(x,w,h)=>{for(const[X,Y,s,c]of[[34,38,13,'#fff'],[80,24,14,'#fff'],[102,64,11,'#ffd9e4'],[58,72,10,'#ffe27a']]){x.strokeStyle='#6f9a48';x.lineWidth=3;x.beginPath();x.moveTo(64,h);x.quadraticCurveTo(X,h-24,X,Y);x.stroke();x.fillStyle=c;for(let i=0;i<7;i++){const a=i/7*TAU;x.beginPath();x.ellipse(X+cos(a)*s*.62,Y+sin(a)*s*.62,s*.5,s*.3,a,0,TAU);x.fill()}x.fillStyle='#f2b01e';x.beginPath();x.arc(X,Y,s*.34,0,TAU);x.fill()}}),{clamp:1});
T.hair=tex(canv(256,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#7d4a34');g.addColorStop(.3,'#6d3d2c');g.addColorStop(1,'#93573a');x.fillStyle=g;x.fillRect(0,0,w,h);
 for(let i=0;i<260;i++){const X=R(w);x.strokeStyle=R()<.5?rgb(66,32,26,.3):rgb(186,116,76,.26);x.lineWidth=R(1,3.5);x.beginPath();x.moveTo(X,0);x.bezierCurveTo(X+R(-6,6),h*.3,X+R(-6,6),h*.6,X,h);x.stroke()}
 /* zig-zag anime sheen */
 const Y=h*(.15-.052)/.75;for(let i=0;i<43;i++){const X=i*6,l=R(6,24);x.fillStyle=rgb(246,176,128,.3);x.beginPath();x.moveTo(X-2,Y+3);x.lineTo(X+3,Y-l*.45);x.lineTo(X+8,Y+3);x.lineTo(X+3,Y+l);x.fill()}}));
T.page=tex(canv(128,128,(x)=>{x.fillStyle='#f6efdd';x.fillRect(0,0,128,128);x.fillStyle='#8b8478';for(const X of[9,73])for(let y=14;y<116;y+=8)if(!(X>60&&y<56))x.fillRect(X,y,y%32<8?30:46,2.4);x.fillStyle='#9cc4d6';x.fillRect(73,14,46,36);x.fillStyle='#6d9a58';x.beginPath();x.arc(90,58,20,PI,TAU);x.arc(110,56,14,PI,TAU);x.fill();const g=x.createLinearGradient(52,0,76,0);g.addColorStop(0,'#0000');g.addColorStop(.5,'#5a402a88');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(52,0,24,128)}),{clamp:1});
T.tree=tex(canv(256,256,(x,w,h)=>{x.fillStyle='#5d4a3a';x.beginPath();x.moveTo(116,h);x.lineTo(122,150);x.lineTo(136,150);x.lineTo(143,h);x.fill();const B=[[128,120,74],[78,140,44],[180,138,46],[104,78,50],[156,82,48]];
 for(let i=0;i<1500;i++){const k=i/1500,b=B[R(5)|0],a=R(TAU),q=sqrt(R())*b[2]*(1-k*.22);x.fillStyle=rgb(mix(48,142,k)+R(-10,10),mix(88,180,k)+R(-10,10),mix(58,80,k));x.beginPath();x.ellipse(b[0]+cos(a)*q-k*9,b[1]+sin(a)*q*.92-k*12,R(4,8),R(3,5),R(TAU),0,TAU);x.fill()}}),{clamp:1});
T.wood=tex(canv(64,64,(x)=>{x.fillStyle='#7f9a62';x.fillRect(0,0,64,64);for(let i=0;i<150;i++){const k=i/150;x.fillStyle=rgb(mix(84,150,k),mix(124,182,k),mix(80,104,k));const X=R(64),Y=R(64),r=R(3,7);for(const o of[-64,0,64]){x.beginPath();x.arc(X+o,Y,r,0,TAU);x.fill()}}}));
T.cloud=tex(canv(1024,256,(x,w,h)=>{const puff=(X,Y,r,l,a)=>{for(const o of[-w,0,w]){const g=x.createRadialGradient(X+o,Y,r*.55,X+o,Y,r);g.addColorStop(0,rgb(l,l,l,a));g.addColorStop(1,rgb(l,l,l,0));x.fillStyle=g;x.beginPath();x.arc(X+o,Y,r,0,TAU);x.fill()}};
 for(const[X,Y,S,H]of[[90,238,130,125],[330,240,90,60],[520,236,150,150],[760,240,110,80],[930,238,90,55],[640,110,60,16],[250,90,70,14],[880,120,54,14]]){const n=S*.75|0,P=[];for(let i=0;i<n;i++){const u=R(-1,1),t=pow(1-u*u,.8);P.push([X+u*S,Y-R()*H*t*(.75+.25*cos(u*7)),R(10,24)*(.5+S/200)])}
  P.sort((a,b)=>a[1]-b[1]);for(const p of P)puff(p[0],p[1],p[2]*1.12,mix(225,95,cl((p[1]-Y+H)/H)),.9);for(const p of P)puff(p[0]-p[2]*.2,p[1]-p[2]*.26,p[2]*.78,mix(255,175,cl((p[1]-Y+H)/H)),.62)}
 x.globalCompositeOperation='destination-in';const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0000');g.addColorStop(.12,'#000');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,w,h)}),{noflip:1});
/* sprite atlas 4×2: leaf, petal, heart, z, glow, shaft, wing */
T.atlas=tex(canv(256,128,(x)=>{leaf(x,32,32,.4,2.4,'#fff','#ccc');x.fillStyle='#fff';x.beginPath();x.ellipse(96,32,24,13,.6,0,TAU);x.fill();
 x.beginPath();x.moveTo(160,54);x.bezierCurveTo(128,32,134,8,150,10);x.quadraticCurveTo(158,12,160,20);x.quadraticCurveTo(162,12,170,10);x.bezierCurveTo(186,8,192,32,160,54);x.fill();
 x.font='bold 50px sans-serif';x.textAlign='center';x.lineWidth=5;x.strokeStyle='#3b4a78';x.strokeText('z',224,46);x.fillText('z',224,46);
 let g=x.createRadialGradient(32,96,0,32,96,30);g.addColorStop(0,'#fff');g.addColorStop(.25,'#fff9');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,64,64,64);
 for(let i=0;i<60;i++){const e=1-abs(i-30)/30;x.globalAlpha=e*e*(3-2*e);const q=x.createLinearGradient(0,66,0,126);q.addColorStop(0,'#fff0');q.addColorStop(.3,'#fff');q.addColorStop(1,'#fff0');x.fillStyle=q;x.fillRect(66+i,66,1,60)}x.globalAlpha=1;
 x.fillStyle='#fff';x.beginPath();x.ellipse(160,88,24,16,-.5,0,TAU);x.ellipse(152,110,14,11,.6,0,TAU);x.fill()}),{clamp:2});
/* face: open, half, closed, happy. Lids rest on the iris, so the gaze stays soft */
const faceTex=st=>tex(canv(512,512,(x)=>{x.fillStyle='#ffdfcb';x.fillRect(0,0,512,512);
 const soft=(X,Y,r,sy,c)=>{x.save();x.translate(X,Y);x.scale(1,sy);const g=x.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');x.fillStyle=g;x.fillRect(-r,-r,2*r,2*r);x.restore()};
 for(const s of[-1,1]){soft(256+s*106,322,50,.5,'#ff8d8088');
  x.save();x.translate(256+s*92,268);x.scale(s*1.24,1.27);x.lineCap='round';x.lineJoin='round';
  const lash='#4a2620';
  if(st<2){const t=st?-6:-28,b=30;
   const lid=()=>{x.moveTo(-41,9);x.bezierCurveTo(-34,t+2,-14,t-8,6,t-7);x.bezierCurveTo(28,t-5,42,t+14,47,11)};
   x.save();x.beginPath();lid();x.bezierCurveTo(40,25,24,b,2,b);x.bezierCurveTo(-20,b,-35,24,-41,9);x.closePath();x.fillStyle='#fffaf6';x.fill();x.clip();
   const g=x.createLinearGradient(0,-36,0,36);g.addColorStop(0,'#2b3b34');g.addColorStop(.4,'#3f7a62');g.addColorStop(.75,'#7dbb8e');g.addColorStop(1,'#cdeeb4');x.fillStyle=g;x.beginPath();x.ellipse(-1,3,29,36,0,0,TAU);x.fill();x.strokeStyle='#26352f';x.lineWidth=3.5;x.stroke();
   soft(-1,2,19,1.25,'#14231fff');soft(-1,24,24,.5,'#efffd2bb');
   /* shade cast by the lid */
   x.fillStyle='#4a262055';x.beginPath();lid();x.lineTo(47,t+13);x.bezierCurveTo(30,t+8,-14,t+4,-41,16);x.fill();
   x.fillStyle='#fff';x.beginPath();x.ellipse(-10*s-1,-9+(st?13:0),8.5,10,.2,0,TAU);x.fill();x.globalAlpha=.8;x.beginPath();x.arc(11*s,16,4.5,0,TAU);x.fill();x.restore();
   x.fillStyle=lash;x.beginPath();lid();x.quadraticCurveTo(54,11,58,5);x.bezierCurveTo(50,t+20,34,t-13,6,t-15);x.bezierCurveTo(-16,t-15,-36,t-2,-42,10);x.fill();
   x.strokeStyle='#b87a68';x.lineWidth=2.6;x.beginPath();x.moveTo(20,b);x.quadraticCurveTo(35,26,42,17);x.stroke();
   x.strokeStyle='#d59a86';x.lineWidth=2.6;x.beginPath();x.moveTo(-24,t-14);x.quadraticCurveTo(8,t-29,38,t-8);x.stroke();
  }else{const d=st===2?1:-1,y=st===2?14:12;x.strokeStyle=lash;x.lineWidth=6.5;x.beginPath();x.moveTo(-39,y-3*d);x.quadraticCurveTo(4,y+24*d,45,y-3*d);x.stroke();if(st===2){x.lineWidth=4;x.beginPath();x.moveTo(38,y+3);x.lineTo(49,y+7);x.stroke()}}
  /* brows: outer ends lower than inner, which reads as gentle */
  x.strokeStyle='#a5634a';x.lineWidth=5;x.beginPath();x.moveTo(-28,-55);x.quadraticCurveTo(8,-65-(st===3?6:0),41,-46);x.stroke();x.restore()}
 x.fillStyle='#eba893';x.beginPath();x.ellipse(258,330,4,2.6,0,0,TAU);x.fill();
 x.strokeStyle='#b3574b';x.lineWidth=4;x.lineCap='round';
 if(st===3){x.fillStyle='#b9504a';x.beginPath();x.moveTo(234,364);x.quadraticCurveTo(256,370,278,364);x.quadraticCurveTo(273,391,256,391);x.quadraticCurveTo(239,391,234,364);x.fill();x.fillStyle='#ff9f95';x.beginPath();x.ellipse(256,385,10,5,0,0,TAU);x.fill();x.stroke()}
 else{x.beginPath();x.moveTo(238,364);x.quadraticCurveTo(256,375,274,364);x.stroke();soft(256,379,14,.4,'#ee9c8c88')}}),{clamp:1});
T.face=[0,1,2,3].map(faceTex);

/* ───────── mesh building ───────── */
class Mesh{constructor(){this.v=[];this.i=[];this.n=0}
 p(p,n,u=0,v=0,c=[1,1,1],w=0){this.v.push(p[0],p[1],p[2],n[0],n[1],n[2],u,v,c[0],c[1],c[2],w);return this.n++}
 q(a,b,c,d){this.i.push(a,b,c,a,c,d)}
 up(){const a=gl.createVertexArray();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.v),gl.STATIC_DRAW);
  [[3,0],[3,12],[2,24],[3,32],[1,44]].forEach(([s,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,48,o)});
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(this.i),gl.STATIC_DRAW);this.a=a;this.c=this.i.length;this.v=this.i=null;return this}}
const items=[]; let tris=0;
const draw=(m,o={})=>{m.up();tris+=m.c/3;const it={m,tex:T.white,cut:0,tri:0,tr:0,rim:0,br:0,wi:0,soft:0,em:0,sh:1,bb:0,ck:0,cast:1,M:I4,...o};items.push(it);return it};

/* Sculpting: smooth-blended distance fields turned into low-poly surfaces (surface nets) */
const ell=(x,y,z,a,b,c)=>{const k=hypot(x/a,y/b,z/c),l=hypot(x/a/a,y/b/b,z/c/c);return l?k*(k-1)/l:-min(a,b,c)};
const cap=(x,y,z,a,b,r,s=r)=>{const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2],h=cl(((x-a[0])*X+(y-a[1])*Y+(z-a[2])*Z)/(X*X+Y*Y+Z*Z));return hypot(x-a[0]-X*h,y-a[1]-Y*h,z-a[2]-Z*h)-mix(r,s,h)};
const box=(x,y,z,a,b,c,r)=>{x=abs(x)-a+r;y=abs(y)-b+r;z=abs(z)-c+r;return hypot(max(x,0),max(y,0),max(z,0))+min(max(x,y,z),0)-r};
const sm=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25};
let world=()=>9;
const sculpt=(f,lo,hi,s,col,o={})=>{const m=o.m||new Mesh(),n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/s)+1),[A,B,C]=n,D=new Float32Array(A*B*C),id=new Int32Array(A*B*C).fill(-1),g=(i,j,k)=>i+A*(j+B*k);
 for(let k=0;k<C;k++)for(let j=0;j<B;j++)for(let i=0;i<A;i++)D[g(i,j,k)]=f(lo[0]+i*s,lo[1]+j*s,lo[2]+k*s);
 const G=(p,e=s*.3)=>V.norm([f(p[0]+e,p[1],p[2])-f(p[0]-e,p[1],p[2]),f(p[0],p[1]+e,p[2])-f(p[0],p[1]-e,p[2]),f(p[0],p[1],p[2]+e)-f(p[0],p[1],p[2]-e)]);
 const M=o.M||I4,K=o.ao??1;
 for(let k=0;k<C-1;k++)for(let j=0;j<B-1;j++)for(let i=0;i<A-1;i++){let c=0,X=0,Y=0,Z=0;
  for(let a=0;a<8;a++)for(let b=0;b<3;b++)if(!(a>>b&1)){const e=a|1<<b,u=D[g(i+(a&1),j+(a>>1&1),k+(a>>2))],v=D[g(i+(e&1),j+(e>>1&1),k+(e>>2))];if(u<0!==v<0){const t=u/(u-v);c++;X+=mix(a&1,e&1,t);Y+=mix(a>>1&1,e>>1&1,t);Z+=mix(a>>2,e>>2,t)}}
  if(!c)continue;let p=[lo[0]+(i+X/c)*s,lo[1]+(j+Y/c)*s,lo[2]+(k+Z/c)*s],q=G(p);p=V.add(p,q,-cl(f(...p),-s*.6,s*.6));q=G(p);
  let ao=1;const wp=toW(M,p),wn=V.sub(toW(M,q),toW(M,[0,0,0]));for(const h of[.03,.09]){const w=V.add(wp,wn,h);ao*=mix(.62,1,cl(min(world(...w),w[1],f(...V.add(p,q,h)))/h))}
  const cc=col(p,q),un=o.uv?o.uv(p,q):[0,0];id[g(i,j,k)]=m.p(p,o.nm?o.nm(p,q):q,un[0],un[1],V.mul(cc,mix(1,ao,K)),o.w?o.w(p):0)}
 const F=(a,b,c,d,r)=>{if(min(a,b,c,d)<0)return;r?m.q(a,b,c,d):m.q(d,c,b,a)};
 for(let k=1;k<C-1;k++)for(let j=1;j<B-1;j++)for(let i=1;i<A-1;i++){const d=D[g(i,j,k)]<0;
  if(d!==D[g(i+1,j,k)]<0)F(id[g(i,j-1,k-1)],id[g(i,j,k-1)],id[g(i,j,k)],id[g(i,j-1,k)],d);
  if(d!==D[g(i,j+1,k)]<0)F(id[g(i-1,j,k-1)],id[g(i-1,j,k)],id[g(i,j,k)],id[g(i,j,k-1)],d);
  if(d!==D[g(i,j,k+1)]<0)F(id[g(i-1,j-1,k)],id[g(i,j-1,k)],id[g(i,j,k)],id[g(i-1,j,k)],d)}
 return m};
const spline=(P,t)=>{const n=P.length-1,u=cl(t,0,.99999)*n,i=floor(u),f=u-i,a=P[max(i-1,0)],b=P[i],c=P[i+1],d=P[min(i+2,n)];return b.map((_,k)=>.5*(2*b[k]+(c[k]-a[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f*f+(3*b[k]-a[k]-3*c[k]+d[k])*f*f*f))};
const tube=(m,P,r,seg,n,o={})=>{let N=o.up||[0,0,1],pr=0,L=0,lp=P[0];for(let i=0;i<=n;i++){const t=i/n,p=spline(P,t),T_=V.norm(V.sub(spline(P,min(t+.02,1)),spline(P,max(t-.02,0))));N=V.norm(V.add(N,T_,-V.dot(N,T_)));const S=V.cross(T_,N),rr=r(t);L+=hypot(...V.sub(p,lp));lp=p;const s=m.n;
  for(let j=0;j<=seg;j++){const a=j/seg*TAU,d=V.add(V.mul(N,cos(a)),S,sin(a));m.p(V.add(p,d,rr*(o.bump?o.bump(a,L):1)),d,j/seg*(o.uk||1),L*(o.vk||1),o.col?o.col(t,d,p):[1,1,1],o.w?o.w(t):0)}
  if(i)for(let j=0;j<seg;j++)m.q(pr+j,s+j,s+j+1,pr+j+1);pr=s}return m};

/* ───────── layout ───────── */
const C=[.57,0,.34], TR=[0,-1.42];
const hgt=(x,z)=>{const r=hypot(x,z+.4);return -3.4*(1-exp(-r*r/420))+(fbm(x*.13+9,z*.13+4)-.5)*1.7*ss(4,18,r)+.05*sin(x*1.7)*sin(z*1.3)*ss(1.6,4,r)};
const HM0=[.0,.748,-.098];
const HEAD=euler(.32,.06,-.07,HM0);

/* girl: body fields */
const armL=[[.135,.492,-.125],[.282,.305,-.04],[.415,.212,.185]], armR=[[-.135,.492,-.125],[-.262,.29,-.01],[-.135,.366,.157]];
const sweater=(x,y,z)=>{let d=ell(x,y-.41,z+.115,.122,.14,.09);d=sm(d,ell(x,y-.25,z+.055,.118,.1,.095),.08);d=sm(d,cap(x,y,z,[-.1,.505,-.13],[.1,.505,-.13],.046),.06);
 for(const a of[armL,armR]){d=sm(d,cap(x,y,z,a[0],a[1],.05,.041),.05);d=sm(d,cap(x,y,z,a[1],a[2],.041,.035),.03);d=sm(d,cap(x,y,z,V.mix(a[1],a[2],.9),a[2],.0365,.0365),.008)}
 d=sm(d,hypot(hypot(x,z+.122)-.046,max(abs(y-.578+(z+.122)*.25)-.014,0))-.0155,.02);
 d+=.0035*sin(y*95+x*20)*ss(.36,.2,y)*ss(.16,.1,abs(x)); return max(d,-(cap(x,y,z,[0,.56,-.122],[0,.7,-.12],.035)))};
const skirt=(x,y,z)=>{const X=abs(x);let d=ell(x,y-.165,z+.035,.138,.10,.115);d=sm(d,ell(X-.06,y-.095,z+.05,.085,.1,.1),.05);d=sm(d,cap(X,y,z,[.075,.13,0],[.086,.262,.41],.09,.07),.05);
 const l=sm(cap(X,y,z,[.086,.262,.41],[.086,.12,.75],.07,.079),d,.035);d=l;
 d+=.004*sin(z*62+x*30)*max(ss(.1,.05,abs(z-.36)),ss(.22,.02,z)*ss(-.02,.05,z))+.003*sin(z*48+y*60)*ss(.52,.62,z);return max(d,z*.92-y*.4-.605,-y)};
const socks=(x,y,z)=>cap(abs(x),y,z,[.082,.2,.6],[.085,.105,.865],.046,.034);
const shoeM=s=>{const a=.22*s,Y=[0,.69,-.724],Z=[sin(a)*.69,.724,cos(a)*.69],X=V.norm(V.cross(Y,Z)),z=V.norm(Z),y=V.cross(z,X);const m=frame(X,y,z,[0,0,0]),k=toW(m,[0,.09,-.035]);m[12]=s*.085-k[0];m[13]=.108-k[1];m[14]=.868-k[2];return m};
const SH=[shoeM(-1),shoeM(1)];
const shoe=(x,y,z)=>{let d=cap(x,y,z,[0,.045,-.032],[0,.036,.105],.041,.038);d=sm(d,cap(x,y,z,[0,.05,-.03],[0,.105,-.037],.041,.043),.03);d=max(d,-y+.012,y-.115);
 const w=.043-.007*abs(z-.03)/.1;return sm(d,box(x,y-.012,z-.04,w,.014,.115,.013),.004)};
const handF=(m,s)=>(X,Y,Z)=>{const[x,y,z]=toL(m,X,Y,Z);let d=ell(x,y,z-.034,.031,.0145,.042);d=sm(d,cap(x,y,z,[0,0,-.05],[0,0,.012],.021,.02),.02);
 for(let i=0;i<4;i++){const u=-.0245+i*.0162,l=.052+(i===1||i===2?.009:0);d=sm(d,min(cap(x,y,z,[u,.001,.058],[u*1.12,-.001,.058+l*.55],.008,.0072),cap(x,y,z,[u*1.12,-.001,.058+l*.55],[u*1.12,-.014,.058+l],.0072,.0055)),.004)}
 return sm(d,min(cap(x,y,z,[s*.024,-.002,.014],[s*.046,-.004,.042],.0115,.0095),cap(x,y,z,[s*.046,-.004,.042],[s*.05,-.009,.064],.0092,.0075)),.012)};
const fr=(p,d,u)=>{const z=V.norm(d),x=V.norm(V.cross(u,z));return frame(x,V.cross(z,x),z,p)};
const hL=fr([.436,.207,.207],[.55,-.16,.75],[-.18,1,.2]), hR=fr([-.112,.366,.175],[.62,-.10,.72],[.05,1,-.25]);
const HL=handF(hL,-1), HR=handF(hR,1);

/* cat */
/* Built on a spine that curls loosely, in the cat's own axes: u = right, v = towards the viewer.
   Legs, paws and tail are separate models, so they stay distinct where they touch. */
const CA=.46,cw=(u,v,y)=>[C[0]+u*cos(CA)+v*sin(CA),y,C[2]-u*sin(CA)+v*cos(CA)],cl_=(x,z)=>{x-=C[0];z-=C[2];return[x*cos(CA)-z*sin(CA),x*sin(CA)+z*cos(CA)]};
const SP=[[-.168,.022,.072,.068],[-.128,-.055,.080,.074],[-.045,-.098,.083,.074],[.045,-.098,.084,.077],[.118,-.055,.080,.072],[.150,.008,.075,.058],[.130,.052,.078,.05]].map(([u,v,y,q])=>[cw(u,v,y),q]);
const cF=V.norm([sin(CA-.25),.06,cos(CA-.25)]),cH=fr(cw(.112,.100,.080),cF,[-.24,1,0]);
const catHead=(x,y,z)=>{const[u,v,w]=toL(cH,x,y,z),U=abs(u);let d=ell(u,v,w,.069,.057,.06);d=sm(d,ell(U-.016,v+.019,w-.047,.021,.016,.02),.02);d=sm(d,ell(U-.036,v+.016,w-.02,.031,.026,.031),.02);
 const ear=cap(U,v,w*1.5,[.039,.036,0],[.054,.094,.002],.026,.003);return sm(d,max(ear,-cap(U,v,w,[.042,.046,.027],[.053,.086,.02],.016,.002)),.012)};
const catBody=(x,y,z)=>{let d=9;for(let i=0;i<SP.length-1;i++){const[a,r]=SP[i],[b,q]=SP[i+1],e=cap(x,y,z,a,b,r,q);d=i?sm(d,e,.035):e}
 const[u,v]=cl_(x,z);d=sm(d,ell(u-.137,y-.066,v+.012,.052,.062,.062),.022);
 d=sm(d,ell(u+.146,y-.064,v-.036,.066,.064,.068),.012);d=sm(d,ell(u+.012,y-.05,v+.012,.115,.055,.075),.045);return max(d,-y)};
const catF=(x,y,z)=>sm(catHead(x,y,z),catBody(x,y,z),.014);
const paw=(x,y,z,p,a,k=1)=>{const dx=x-p[0],dz=z-p[2],s=sin(a),c=cos(a),u=(dx*c-dz*s)/k,v=(dx*s+dz*c)/k,Y=(y-p[1])/k;let d=ell(u,Y,v,.0215,.0165,.027);for(const t of[-1,0,1])d=sm(d,ell(u-t*.0125,Y+.002,v-.0195+abs(t)*.004,.0082,.0125,.0115),.0035);return d*k};
const LIMB=[/* front legs under the chin, then hind feet by the belly */
 {P:[[.165,.045,.038],[.168,.120,.024],[.142,.176,.021]],r:[.029,.0195],a:CA-.3,k:1},
 {P:[[.105,.060,.034],[.098,.125,.022],[.078,.172,.021]],r:[.027,.0195],a:CA-.45,k:1},
 {P:[[-.150,.082,.026],[-.095,.105,.022],[-.050,.112,.021]],r:[.026,.0185],a:CA+1.3,k:1.02}].map(o=>{const P=o.P.map(([u,v,y])=>cw(u,v,y));return{P,f:(x,y,z)=>{let d=sm(cap(x,y,z,P[0],P[1],o.r[0],o.r[1]),cap(x,y,z,P[1],P[2],o.r[1],o.r[1]*.94),.012);d=sm(d,paw(x,y,z,[P[2][0]+sin(o.a)*.012,P[2][1]-.002,P[2][2]+cos(o.a)*.012],o.a,o.k),.007);return max(d,-y+.001)}}});
const TAIL=[[-.200,.030,.055],[-.246,.080,.03],[-.232,.146,.0235],[-.165,.186,.022],[-.085,.196,.021],[-.022,.190,.024]].map(([u,v,y])=>cw(u,v,y));

/* backpack */
const BP=euler(.38,-.2,.05,[-.60,.205,-.235]);
const bagMain=(x,y,z)=>{const t=ss(.0,.24,y);let d=box(x,y,z,.165-.02*t,.205,.095-.015*t,.07);d=sm(d,box(x,y+.075,z-.105,.118,.095,.05,.036),.012);d=min(d,box(abs(x)-.168,y+.1,z,.03,.075,.06,.026));return d+.003*sin(x*38+y*22)*sin(y*31)};
world=(x,y,z)=>min(sweater(x,y,z),skirt(x,y,z),hypot(x-C[0],y-.05,z-C[2])<.4?catF(x,y,z):9,bagMain(...toL(BP,x,y,z)),hypot(x-HM0[0],y-HM0[1],z-HM0[2])-.12<0?9:9,hypot(x-TR[0],z-TR[1])-1.1);

/* ───────── the girl ───────── */
const SKIN=[1,.86,.755];
draw(sculpt(sweater,[-.34,.14,-.24],[.5,.64,.25],.0135,(p)=>{const c=hex(0xf7e6c6);const cuff=min(hypot(...V.sub(p,armL[2])),hypot(...V.sub(p,armR[2])));return cuff<.05||p[1]>.545?V.mul(hex(0xe6c79a),1):c},{w:p=>exp(-pow((p[1]-.41)/.1,2))*ss(.17,.08,abs(p[0]))*ss(-.16,-.05,p[2])}),{tex:T.knit,tri:14,rim:.35,soft:.1,br:.006,key:'body'});
const HEM=hex(0x5a79b0);
draw(sculpt(skirt,[-.25,-.02,-.2],[.25,.38,.78],.0145,(p)=>{const e=p[2]*.92-p[1]*.4-.605;return e>-.006?V.mul(HEM,.45):e>-.05?hex(0xb9cbe6):HEM}),{tex:T.denim,tri:11,rim:.3,soft:.08,ck:.35});
{const m=new Mesh();for(const s of[-1,1])sculpt((x,y,z)=>max(socks(x,y,z),-x*s),[min(0,s*.15),.04,.56],[max(0,s*.15),.27,.92],.0125,p=>{const k=p[2];return k>.735&&k<.752?hex(0xd8343a):[1,.98,.95]},{m});draw(m,{tex:T.knit,tri:16,rim:.3,soft:.1})}
for(const M of SH){const m=sculpt(shoe,[-.07,-.02,-.1],[.07,.13,.17],.0098,p=>p[1]<.027||p[2]>.112?[1,.97,.92]:abs(p[0])<.02&&p[2]>.02&&p[2]<.1&&p[1]>.05&&sin(p[2]*300)>-.1?[1,1,1]:p[1]>.108?hex(0x7c1c22):hex(0xd8343a),{M});draw(m,{M,rim:.3,soft:.05})}
draw(sculpt(HL,[.37,.11,.14],[.6,.29,.40],.0068,()=>SKIN),{rim:.2,soft:.25,sh:.6});
draw(sculpt(HR,[-.18,.27,.11],[.04,.42,.33],.0068,()=>SKIN),{rim:.2,soft:.25,sh:.6});
/* book */
{const z=V.norm([0,.17,.98]),x=[1,0,0],y=V.cross(z,x);const M=frame(x,y,z,[.005,.333,.25]);const m=new Mesh(),k=new Mesh(),n=14;
 for(let i=0;i<=n;i++){const u=i/n*2-1,h=.017*pow(sin(min(abs(u)*1.02,1)*PI*.86+.12),.8),e=.002;const nx=V.norm([-(u>0?1:-1)*(abs(u)<.35?-.5:.3),1,0]);for(const s of[-1,1]){m.p([u*.125,h+.006,s*.088],nx,i/n,s<0?1:0);k.p([u*.133,-.002+e,s*.095],[0,1,0]);}if(i){const b=i*2;m.q(b-2,b,b+1,b-1);k.q(b-2,b,b+1,b-1)}}
 for(const s of[-1,1])for(const f of[[m,.125]]){const a=f[0].n;for(let i=0;i<=n;i++){const u=i/n*2-1,h=.017*pow(sin(min(abs(u)*1.02,1)*PI*.86+.12),.8);m.p([u*.125,h+.006,s*.088],[0,.3,s],.04,.02,[.86,.84,.8]);m.p([u*.125,0,s*.088],[0,.3,s],.04,.02,[.8,.78,.74]);if(i){const b=a+i*2;m.q(b-2,b,b+1,b-1)}}}
 draw(m,{M,tex:T.page,soft:.1});const c=new Mesh();sculpt((X,Y,Z)=>box(X,Y+.002,Z,.134,.0045,.096,.004),[-.15,-.02,-.11],[.15,.02,.11],.008,()=>hex(0x2f6f8f),{m:c});draw(c,{M})}

/* head */
const headF=(x,y,z)=>{const X=abs(x);let d=ell(x,y-.02,z+.008,.095,.106,.105);d=sm(d,ell(x,y+.043,z-.024,.068,.066,.066),.055);d=sm(d,hypot(x,y+.094,z-.054)-.017,.05);d=sm(d,hypot(X-.043,y+.046,z-.047)-.031,.04);d=sm(d,cap(x,y,z,[0,-.036,.088],[0,-.05,.094],.002,.0045),.016);
 d=sm(d,cap(x,y,z,[0,-.08,-.018],[0,-.21,-.03],.031,.034),.022);return sm(d,ell(X-.095,y+.025,z+.012,.012,.028,.018),.012)};
const mix3=V.mix,headIt=[draw(sculpt(headF,[-.125,-.22,-.13],[.125,.14,.12],.0105,p=>mix3([1,.955,.93],[.97,.86,.82],ss(-.095,-.125,p[1])*ss(.06,.03,p[2])),{uv:p=>[(p[0]+.11)/.22,(p[1]+.14)/.24],M:HEAD,nm:(p,n)=>p[1]<-.12?n:V.norm(V.add(V.mul(n,.28),V.norm([p[0]*.8,p[1]*.45+.03,p[2]+.08]),.9)),ao:.45}),{tex:T.face[0],rim:.2,soft:.35,sh:.35,em:.02,M:HEAD,face:1})];
const hUV=p=>[atan2(p[0],p[2]+.01)/TAU*3+.5,1-(.15-p[1])/.75], sphN=p=>V.norm([p[0],max(p[1],-.12)*.8+.02,p[2]+.012]);
const hairC=p=>V.mul([1,1,1],mix(1.12,.86,ss(.1,-.16,p[1]))*(p[2]<-.05&&p[1]<-.1?.8:1));
const H=sculpt((x,y,z)=>{let d=ell(x,y-.024,z+.014,.108,.117,.118);d=sm(d,ell(x,y+.05,z+.05,.092,.09,.072),.05);d+=.0035*sin(atan2(x,z+.01)*22);return max(d,-max(.034-z+max(abs(x)-.04,0)*.7,y-.078))},[-.13,-.16,-.16],[.13,.16,.13],.0125,hairC,{uv:hUV,M:HEAD,nm:(p,n)=>V.norm(V.add(n,sphN(p),1.2))});
const strand=(P,w,th,o={})=>{const n=o.n||9,X=[-1,-.55,0,.55,1,0],Y=[-.1,.75,1,.75,-.1,-.6];let pr;for(let i=0;i<=n;i++){const t=i/n,p=spline(P,t),Tn=V.norm(V.sub(spline(P,min(t+.03,1)),spline(P,max(t-.03,0))));let N=o.nf?o.nf(p):sphN(p);N=V.norm(V.add(N,Tn,-V.dot(N,Tn)));const S=V.cross(Tn,N),k=w*(t<.35?mix(o.w0??.65,1,t/.35):pow(max(1-(t-.35)/.65,0),o.tp||.7)),h=th*(.3+.7*k/w),s=H.n;
  for(let j=0;j<6;j++){const q=V.add(V.add(p,S,X[j]*k),N,Y[j]*h),nn=V.norm(V.add(V.add(N,S,X[j]*.75),sphN(p),.4));const uv=hUV(q);H.p(q,j===5?V.mul(N,-1):nn,(o.u||0)+X[j]*.09+uv[0]*.02,uv[1],V.mul(hairC(q),j===0||j===4?.8:j===2?1.08:1),(o.sw||0)*t*t)}
  if(i)for(let j=0;j<6;j++){const e=(j+1)%6;H.q(pr+j,s+j,s+e,pr+e)}pr=s}};
/* fringe */
[[-.09,-.045,.021,-.006],[-.067,-.012,.024,-.012],[-.043,.004,.025,-.012],[-.018,.007,.024,-.01],[.006,.012,.02,-.004],[.03,.005,.024,.01],[.054,-.002,.025,.012],[.076,-.022,.023,.009],[.094,-.05,.019,.004]].forEach(([x,y,w,k],i)=>{const zf=q=>sqrt(max(1-pow(q/.11,2),.05))*.121-.008,X=x+k;strand([[.012+x*.22,.138,.0],[.008+x*.6,.118,zf(x*.62)*.74],[x*.94,.07,zf(x*.94)*.985],[x*1.02+k*.3,.034,zf(x*1.02)+.003],[X*1.02,y,zf(X)+.002]],w,.0095,{u:i*.13,sw:.12,w0:.62,n:9,tp:.55})});
/* side locks, then long hair over shoulders and down the back */
for(const s of[-1,1]){strand([[s*.05,.125,.0],[s*.1,.07,.03],[s*.103,-.01,.05],[s*.093,-.09,.062],[s*.091,-.19,.074],[s*.1,-.3,.092],[s*.09,-.41,.104]],.033,.017,{u:.2+s*.3,sw:.7,n:13,tp:.55});
 strand([[s*.06,.12,-.02],[s*.112,.05,.004],[s*.116,-.05,.008],[s*.116,-.14,.012],[s*.118,-.215,.05],[s*.122,-.32,.078],[s*.112,-.44,.092]],.038,.018,{tp:.55,u:.5+s*.2,sw:.5,n:13});
 strand([[s*.06,.11,-.03],[s*.115,.03,-.03],[s*.122,-.08,-.04],[s*.138,-.17,-.03],[s*.168,-.27,-.035],[s*.178,-.39,-.01],[s*.165,-.5,.005]],.042,.02,{tp:.55,u:.8+s*.2,sw:.3,n:13})}
for(let i=0;i<9;i++){const f=(i-4)/4,a=f*1.25,x=sin(a),z=-cos(a);strand([[x*.03,.13,-.03],[x*.1,.08,z*.105-.012],[x*.119,-.02,z*.118-.012],[x*.125,-.13,z*.085-.045],[f*.15,-.26,-.115],[f*.18,-.4,-.12],[f*.19,-.52+.03*cos(i*2),-.11]],.04,.015,{tp:.55,u:i*.17,sw:.1,n:11})}
strand([[0,.132,-.01],[.012,.165,.0],[.04,.172,.012],[.066,.148,.026]],.0105,.006,{u:.4,sw:.6,n:6,tp:.9});
headIt.push(draw(H,{tex:T.hair,rim:.5,soft:.15,sh:.75,M:HEAD,wi:.012}));
/* hair clip: a little yellow star */
{const m=new Mesh();for(const e of[0,.006]){const c=m.p([0,0,.007],[0,0,1],0,0,hex(0xffd24a));}
 for(let i=0;i<=10;i++){const a=i/10*TAU,r=i%2?.0085:.019;m.p([sin(a)*r,cos(a)*r,0],V.norm([sin(a),cos(a),1]),0,0,hex(0xf6b51e));if(i)m.i.push(0,m.n-1,m.n-2)}
 const d=V.norm([.72,.32,.68]),x=V.norm(V.cross([0,1,0],d));headIt.push(draw(m,{M:mm(HEAD,frame(x,V.cross(d,x),d,[.088,.052,.083])),rim:.3,em:.12,loc:frame(x,V.cross(d,x),d,[.088,.052,.083])}))}

/* ───────── the cat ───────── */
const GR=hex(0x8f96a4),DG=hex(0x5a606f),WH=[1,.99,.97];
const spineT=p=>{let b=9,t=0;for(let i=0;i<SP.length-1;i++){const a=SP[i][0],q=SP[i+1][0],X=q[0]-a[0],Z=q[2]-a[2],h=cl(((p[0]-a[0])*X+(p[2]-a[2])*Z)/(X*X+Z*Z)),d=hypot(p[0]-a[0]-X*h,p[2]-a[2]-Z*h);if(d<b){b=d;t=i+h}}return t};
const catCol=(p,n)=>{const[u,v,w]=toL(cH,...p);
 if(catHead(...p)<catBody(...p)){if(v>.052&&w>.004&&abs(u)>.032&&abs(u)<.062&&V.dot(n,[cH[8],cH[9],cH[10]])>.55)return hex(0xf0b6b4);if(abs(u)<.008+max(0,-v+.01)*1.1&&w>0||v<-.022)return WH;return v>.018&&abs(u)<.034&&sin(abs(u)*340)>.25?DG:GR}
 const t=spineT(p),[a,b]=cl_(p[0],p[2]);if(p[1]<.034||t>4.7&&b>.02&&p[1]<.075||b>.035&&a>-.075&&a<.1&&p[1]<.075)return WH;const hc=hypot(a+.146,b-.036,(p[1]-.064)*.9);if(t<.75&&b>-.03)return sin((a*.8-p[1]*.6+hc*.5)*105)>.5&&p[1]>.04?DG:GR;return sin(t*7.6+sin(p[1]*40)*.35)>.38&&p[1]>.05?DG:GR};
draw(sculpt(catF,[C[0]-.33,-.02,C[2]-.3],[C[0]+.34,.21,C[2]+.34],.0098,catCol,{w:p=>ss(.04,.12,p[1])*ss(.9,.5,cl(1-hypot(p[0]-cH[12],p[2]-cH[14])/.24))}),{tex:T.fur,tri:9,rim:.6,soft:.2,br:.006,key:'cat'});
{const m=new Mesh();LIMB.forEach((L,i)=>{const lo=[0,1,2].map(k=>min(...L.P.map(p=>p[k]))-.055),hi=[0,1,2].map(k=>max(...L.P.map(p=>p[k]))+.055),e=L.P[2];lo[1]=-.012;sculpt(L.f,lo,hi,.0066,p=>{const d=hypot(p[0]-e[0],p[2]-e[2]);return d<(i>1?.045:.075)?WH:sin(d*170)>.4?DG:GR},{m,ao:.75})});
 tube(m,TAIL,t=>t>.93?.0185*sqrt(max(1-pow((t-.93)/.072,2),.03)):mix(.027,.0185,t),9,26,{up:[0,1,0],col:(t,d)=>V.mul(t>.84?WH:sin(t*37)>.3?DG:GR,.72+.28*cl(d[1]+.6))});draw(m,{tex:T.fur,tri:9,rim:.5,soft:.2})}
{const m=new Mesh(),on=(u,v,o=.0008)=>{let w=.12;for(let i=0;i<24;i++)w-=catHead(...toW(cH,[u,v,w]))*.8;return toW(cH,[u,v,w+o])},ink=()=>[.16,.14,.18];
 for(const s of[-1,1]){tube(m,[on(s*.016,.001),on(s*.024,-.0065),on(s*.033,-.007),on(s*.042,.001)],()=>.0023,5,8,{col:ink});tube(m,[on(0,-.0205),on(s*.006,-.0265),on(s*.014,-.025)],()=>.0014,4,5,{col:ink});
  for(let i=0;i<3;i++){const a=on(s*.027,-.016-i*.005);tube(m,[a,toW(cH,[s*.065,-.014-i*.012,.07]),toW(cH,[s*.105,-.022-i*.02,.058])],t=>.0011*(1.1-t),3,5,{col:()=>[1,1,1]})}}
 const c=on(0,-.0135,-.001);sculpt((x,y,z)=>{const[u,v,w]=toL(cH,x-c[0]+cH[12],y-c[1]+cH[13],z-c[2]+cH[14]);return ell(u,v,w,.0068-.0*v,.0045,.004)},V.add(c,[-.012,-.012,-.012]),V.add(c,[.012,.012,.012]),.0024,()=>hex(0xf59a9c),{m});draw(m,{rim:.1,soft:.3})}

/* ───────── red backpack ───────── */
{const RED=hex(0xdd2f35),DK=hex(0x9d1d25),m=sculpt(bagMain,[-.23,-.23,-.12],[.23,.23,.18],.0145,p=>p[1]<-.165?hex(0x6b3a2a):abs(p[0])>.168?DK:RED,{M:BP});draw(m,{M:BP,tex:T.nylon,tri:16,rim:.4,soft:.05,ck:.3});
 const d=new Mesh(),on=(x,y,o=.002)=>{let z=.2;for(let i=0;i<30;i++)z-=bagMain(x,y,z)*.8;return[x,y,z+o]};
 const zip=()=>[.2,.1,.11],met=()=>[.95,.9,.72],arc=(w,y0,h)=>Array.from({length:9},(_,i)=>{const a=i/8*PI;return on(-cos(a)*w,y0+sin(a)*h)});
 tube(d,arc(.125,.03,.118),()=>.0052,5,26,{col:zip});tube(d,arc(.09,-.045,.042),()=>.0045,5,18,{col:zip});
 for(const[x,y]of[[.095,.107],[.06,-.014]]){const a=on(x,y,.006);tube(d,[a,V.add(a,[.004,-.018,.004]),V.add(a,[.006,-.036,.002])],t=>t<.35?.0045:.0068,5,5,{col:met})}
 tube(d,[[-.045,.185,-.03],[-.04,.235,-.035],[0,.252,-.035],[.04,.235,-.035],[.045,.185,-.03]],()=>.0105,6,12,{col:()=>DK});
 for(const s of[-1,1])tube(d,[[s*.08,.17,-.07],[s*.13,.13,-.13],[s*.19,.0,-.12],[s*.215,-.13,-.06],[s*.2,-.195,.0],[s*.13,-.19,-.05]],t=>.0165-.007*t,6,14,{col:()=>DK});
 sculpt((x,y,z)=>{const c=on(0,-.095,-.001);return box(x,y-c[1],z-c[2],.034,.024,.004,.004)},[-.05,-.13,.13],[.05,-.06,.18],.006,()=>hex(0xc98a4e),{m:d,M:BP});
 /* bottle in the side pocket, cat charm on the zip */
 sculpt((x,y,z)=>sm(cap(x,y,z,[.182,-.09,.0],[.182,.045,.0],.029),cap(x,y,z,[.182,.07,0],[.182,.092,0],.017),.01),[.14,-.13,-.05],[.225,.12,.05],.011,p=>p[1]>.064?[.96,.96,.94]:hex(0x6fbfe0),{m:d,M:BP});
 const q=on(-.105,.055,.014);sculpt((x,y,z)=>{x-=q[0];y-=q[1];z-=q[2];return sm(ell(x,y,z,.02,.017,.012),cap(abs(x),y,z,[.012,.01,0],[.016,.023,0],.006,.001),.004)},V.add(q,[-.03,-.03,-.02]),V.add(q,[.03,.03,.02]),.0055,p=>[1,.96,.86],{m:d,M:BP});
 tube(d,[on(-.098,.105,.004),V.add(q,[0,.026,0])],()=>.002,4,3,{col:met});draw(d,{M:BP,rim:.3})}

/* ───────── the oak ───────── */
const SUN=V.norm([-.62,.66,.62]), DUSK=V.norm([-.72,.36,.62]);
{const m=new Mesh(),roots=[[1.15,1],[2.1,.8],[3,.9],[-1.32,1],[-2.2,.85]],seg=64,ys=[-.3,0,.1,.22,.38,.6,.9,1.3,1.8,2.4,3,3.6,4.2,4.8,5.5];
 const rad=(a,y)=>{let r=1.03-.055*y+.12*exp(-max(y,0)*1.4)+.14*ss(3,5,y);for(const[b,k]of roots){let d=abs(((a-b+PI*3)%TAU)-PI);r+=k*.85*exp(-d*d/.075)*exp(-max(y,0)*2.1)+k*.12*exp(-d*d/.1)*exp(-y*.35)}r+=.035*sin(a*9+y*.7)+.025*sin(a*17-y*1.3)+.05*noise(a*3+20,y*1.4);
   const f=exp(-pow(((a+PI)%TAU-PI)/.42,2));return mix(r,min(r,1.09),f)};
 ys.forEach((y,j)=>{for(let i=0;i<=seg;i++){const a=i/seg*TAU-PI,r=rad(a,y),e=.03,t=(rad(a+e,y)-rad(a-e,y))/(2*e*r),n=V.norm([sin(a)-cos(a)*t,.05+(rad(a,y)-rad(a,y+.1))*2,cos(a)+sin(a)*t]);const g=ss(.7,0,y);
   const crease=.72+.28*cl((r-.95+.055*y)/.18);let c=V.mul(V.mix([1,.95,.88],[.78,.86,.6],g*.6),crease);
   m.p([TR[0]+sin(a)*r+.05*y*sin(y*.5),y,TR[1]+cos(a)*r],n,i/seg*5,y*.55,c);if(j&&i<seg){const b=j*(seg+1)+i;m.q(b-seg-1,b,b+1,b-seg)}}});
 for(const[b,k]of roots){const D=[sin(b),cos(b)],P=[1.1,1.7,2.4,3.2,4.1].map((r,i)=>{const w=i*.16*(b>0?1:-1)*sin(i*1.7+b);const x=TR[0]+D[0]*r*k+D[1]*w,z=TR[1]+D[1]*r*k-D[0]*w;return[x,hgt(x,z)+[.22,.13,.07,.02,-.1][i],z]});tube(m,P,t=>mix(.27,.05,t),9,14,{up:[0,1,0],uk:2,vk:.6,col:(t,d)=>V.mul([.88,.86,.7],.7+.3*cl(d[1]+.5))})}
 const blobs=[], limb=(P,r0,r1,n)=>tube(m,P,t=>mix(r0,r1,pow(t,.8)),r0>.3?10:6,n,{uk:2,vk:.5,col:(t,d)=>V.mul([.95,.9,.84],.72+.28*d[1])});
 for(let i=0;i<9;i++){const a=i/9*TAU+.35,l=R(4.6,6.3),up=R(1.6,3.6),D=[sin(a),cos(a)],p=(r,y,w=0)=>[TR[0]+D[0]*r+D[1]*w,y,TR[1]+D[1]*r-D[0]*w],w=R(-.6,.6),y0=4.1+i%3*.45;
  const P=[p(.1,y0-.9),p(1.1,y0+.25,w*.3),p(l*.5,y0+.65+up*.25,w),p(l*.78,y0+up*.55,w*.4),p(l,y0+up,w*1.4)];limb(P,.44,.09,12);
  blobs.push([p(l,y0+up+.4,w),1.75]);
  for(const f of[.45,.65,.85]){const q=spline(P,f),b=a+R(-1.3,1.3),L=R(1.4,2.4),e=[q[0]+sin(b)*L,q[1]+R(.5,1.7),q[2]+cos(b)*L];limb([q,V.add(V.mix(q,e,.5),[0,.35,0]),e],.15,.035,5);blobs.push([e,R(1.25,1.8)])}}
 limb([[0,4.8,TR[1]],[.4,6.5,TR[1]-.2],[.1,8.3,TR[1]+.2],[.3,9.6,TR[1]]],.62,.1,10);
 for(let i=0;i<20;i++){const a=i*2.399,r=sqrt(i/20)*4.7,y=10.6-r*r*.11+R(-.5,.5);blobs.push([[TR[0]+sin(a)*r,y,TR[1]+cos(a)*r],R(1.6,2.1)])}
 draw(m,{tex:T.bark,rim:.12,ck:.6});
 const L=new Mesh(),cc=[TR[0],6.4,TR[1]];
 const aims=[[HM0,.62],[C,.42],[[-.05,.35,.4],.42]];
 const blocked=p=>aims.some(([q,r])=>[SUN,DUSK].some(d=>{const v=V.sub(p,q),k=V.dot(v,d);return hypot(...V.sub(v,V.mul(d,k)))<r}));
 for(const[c,r]of blobs){const n=r*r*21|0;for(let i=0;i<n;i++){const u=R(-1,1),a=R(TAU),q=sqrt(1-u*u),d=[q*cos(a),u,q*sin(a)],k=r*(.62+.38*sqrt(R())),p=V.add(c,[d[0]*k,d[1]*k*.78,d[2]*k]);if(p[1]<4.1||blocked(p))continue;
   const N=V.norm(V.add(V.mul(d,.75),V.norm(V.sub(p,cc)),.7)),s=R(.36,.62);const o=cl(hypot(...V.sub(p,cc).map((v,i)=>v/[6.6,4.4,6.6][i])))*.55+.45,h=ss(4,11,p[1]);const col=V.mul(V.mix([.72,.86,.72],[1.06,1.04,.86],h),o*R(.86,1.1));const b=L.n;
   [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([x,y])=>{L.p(p,N,x*.5+.5,y*.5+.5,col,s)});L.q(b,b+1,b+2,b+3)}}
 draw(L,{tex:T.leaves,cut:.42,tr:.55,wi:.05,soft:.3,bb:1})}

/* ───────── ground, grass, distance ───────── */
{const m=new Mesh(),A=72,Rn=64;const seat=(x,z)=>{const g=min(cap(x,0,z,[0,0,-.05],[0,0,.85],.13),cap(x,0,z,cw(-.13,.03,0),cw(.12,.03,0),.165),box(x+.6,0,z+.2,.17,1,.12,.02));return g};
 for(let i=0;i<=Rn;i++){const r=i?.05*pow(1.139,i)-.05+i*.03:0;for(let j=0;j<=A;j++){const a=j/A*TAU,x=sin(a)*r+.05,z=cos(a)*r+.2,y=hgt(x,z),e=.25,n=V.norm([hgt(x-e,z)-hgt(x+e,z),2*e,hgt(x,z-e)-hgt(x,z+e)]);
  const f=fbm(x*.35+30,z*.35),q=hypot(x-TR[0],z-TR[1]),dirt=ss(2.3,1.2,q+(f-.5)*1.1);let c=V.mix([.86,.97,.74],[1.1,1.06,.8],f);c=V.mix(c,[1.05,.78,.62],dirt*.75);c=V.mul(c,mix(.55,1,ss(-.04,.13,seat(x,z)))*mix(.6,1,ss(1.1,1.9,q)));m.p([x,y-.004,z],n,x*.42,z*.42,c);
  if(i&&j<A){const b=i*(A+1)+j;m.q(b-A-1,b,b+1,b-A)}}}
 draw(m,{tex:T.grass,cast:0,ck:.7,ground:1});
 const g=new Mesh(),fl=new Mesh();const card=(M,x,z,s,h,c,w,nq=2)=>{const y=hgt(x,z)-.02,a=R(TAU);for(let k=0;k<nq;k++){const X=sin(a+k*PI/nq)*s,Z=cos(a+k*PI/nq)*s,b=M.n,N=V.norm([R(-.07,.07),1,R(-.07,.07)]),lo=V.mul(c,.86);M.p([x-X,y,z-Z],N,0,.02,lo);M.p([x+X,y,z+Z],N,1,.02,lo);M.p([x+X,y+h,z+Z],N,1,1,c,w);M.p([x-X,y+h,z-Z],N,0,1,c,w);M.q(b,b+1,b+2,b+3)}};
 for(let i=0;i<5200;i++){const r=.3+pow(R(),1.9)*26,a=R(TAU),x=sin(a)*r,z=cos(a)*r+.3,q=hypot(x-TR[0],z-TR[1]),s0=seat(x,z);if(q<1.45||s0<.06)continue;const near=ss(.0,.7,s0),h=(r>4?R(.18,.42):R(.07,.17)+.1*ss(1.4,3.5,r))*mix(.5,1,near)*(q<2.2?.7:1),f=fbm(x*.35+30,z*.35);card(g,x,z,h*R(.7,1.1),h,V.mul(V.mix([.84,.95,.72],[1.08,1.05,.8],f),R(.9,1.08)),h*1.2)}
 draw(g,{tex:T.tuft,cut:.45,wi:.12,tr:.25,cast:0,ck:.7});
 for(let i=0;i<330;i++){const k=i%11,ca=k*2.4+1,cr=1.7+k*1.25,x=sin(ca)*cr+R(-1,1)*(.5+k*.13),z=cos(ca)*cr+.6+R(-1,1)*(.5+k*.13);if(hypot(x-TR[0],z-TR[1])<1.9||seat(x,z)<.22)continue;const h=R(.13,.24);card(fl,x,z,h*.55,h,[1,1,1],h,2)}
 for(const[X,Z,n]of[[-.55,.95,9],[1.12,.35,8],[.45,1.0,6],[-1.05,.2,7],[1.45,-.15,7],[-.5,1.5,6]])for(let i=0;i<n;i++){const x=X+R(-.22,.22),z=Z+R(-.2,.2);if(seat(x,z)<.09)continue;const h=R(.1,.17);card(fl,x,z,h*.55,h,[1,1,1],h,2)}
 draw(fl,{tex:T.flower,cut:.4,wi:.12,cast:0,soft:.4,tr:.2});
 /* tree lines and layered hills */
 const t=new Mesh();for(let i=0;i<150;i++){const a=R(TAU),r=R(30,82),x=sin(a)*r,z=cos(a)*r;if(abs(((a-3.92+PI*3)%TAU)-PI)<.16&&r<70)continue;const s=R(1.9,3.9),y=hgt(x,z)-.3,c=V.mul([1,1,1],R(.8,1.08));for(const o of[0]){const X=cos(a+o)*s,Z=-sin(a+o)*s,b=t.n,N=[0,.9,.4];t.p([x-X,y,z-Z],N,0,0,V.mul(c,.8));t.p([x+X,y,z+Z],N,1,0,V.mul(c,.8));t.p([x+X,y+2*s,z+Z],N,1,1,c,.4);t.p([x-X,y+2*s,z-Z],N,0,1,c,.4);t.q(b,b+1,b+2,b+3)}}
 draw(t,{tex:T.tree,cut:.45,cast:0,wi:.08,tr:.1});
 const h=new Mesh();[[95,6,.0],[150,14,3],[230,30,7]].forEach(([r,k,s],L)=>{const b=h.n,n=140;for(let i=0;i<=n;i++){const a=i/n*TAU,u=i%n,y=k*(.35+.9*fbm(cos(u/n*TAU)*3+s+9,sin(u/n*TAU)*3+s+5))+(L?0:hash(u,3)*.9);const c=[[.9,1,.85],[.72,.9,.88],[.6,.76,.95]][L];h.p([sin(a)*r,-12,cos(a)*r],[-sin(a)*.3,.9,-cos(a)*.3],i*2.0,0,c);h.p([sin(a)*r,y-2,cos(a)*r],[-sin(a)*.3,.9,-cos(a)*.3],i*2.0,3,c);if(i){const q=b+i*2;h.q(q-2,q,q+1,q-1)}}});
 draw(h,{tex:T.wood,cast:0});
 /* fence */
 const w=new Mesh(),fp=i=>{const x=-15+i*2.1,z=-9.5-3*sin(i*.35);return[x,hgt(x,z),z]};for(let i=0;i<15;i++){const p=fp(i);tube(w,[V.add(p,[0,-.2,0]),V.add(p,[.02,1.05,0])],()=>.075,5,1,{uk:1,vk:.6,col:()=>[1.2,1.15,1.05]});if(i)for(const y of[.45,.85])tube(w,[V.add(fp(i-1),[0,y,0]),V.add(p,[0,y,0])],()=>.045,4,1,{uk:1,vk:.6,col:()=>[1.25,1.2,1.1]})}
 draw(w,{tex:T.bark});}
/* windmill on the far rise */
const WM=[-47,0,-44];WM[1]=hgt(WM[0],WM[2])-.5;
{const m=new Mesh();tube(m,[WM,V.add(WM,[0,9,0])],t=>mix(2.3,1.5,t),12,4,{up:[1,0,0],col:()=>[1.02,.98,.9]});tube(m,[V.add(WM,[0,8.9,0]),V.add(WM,[0,11.2,0])],t=>mix(2,.05,t),12,2,{up:[1,0,0],col:()=>hex(0xc65a48)});draw(m,{cast:0})}
const mill=(()=>{const m=new Mesh();for(let i=0;i<4;i++){const a=i*PI/2,X=[cos(a),sin(a),0],Y=[-sin(a),cos(a),0],q=(u,v,z=0)=>V.add(V.add([0,0,z],X,u),Y,v),n=[0,0,1];let b=m.n;for(const[u,v]of[[0,-.1],[6,-.1],[6,.1],[0,.1]])m.p(q(u,v,.05),n,0,0,[.5,.38,.3]);m.q(b,b+1,b+2,b+3);b=m.n;for(const[u,v]of[[1.2,.1],[5.9,.1],[5.9,1.3],[1.2,1.1]])m.p(q(u,v),n,0,0,[1,.97,.9]);m.q(b,b+1,b+2,b+3)}return draw(m,{cast:0})})();

/* ───────── render targets ───────── */
const target=(w,h,dep)=>{const f=gl.createFramebuffer(),t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);let r;if(dep){r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r)}
 return{f,t,w,h,free(){gl.deleteFramebuffer(f);gl.deleteTexture(t);if(r)gl.deleteRenderbuffer(r)}}};
const shadowT=n=>{const f=gl.createFramebuffer(),t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,n,n,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);return{f,t,n}};
const S0=shadowT(1024),S1=shadowT(1024);
let lift=0,ps2=true,RT,B1,B2,ascii=null,asciiOn=false;
const resize=()=>{lift=min(.3,document.getElementById('hud').offsetHeight/innerHeight*.8);const D=min(devicePixelRatio||1,2),d=asciiOn?1:D,w=max(2,innerWidth*d|0),h=max(2,innerHeight*d|0);cv.width=w;cv.height=h;if(asciiOn)ascii.resize(innerWidth*D,innerHeight*D).set({cell:ACELL[acell]*D});const k=asciiOn?min(1,1300/max(w,h)):ps2?min(1,480/min(h,w*1.1)):min(1,1300/max(w,h));[RT,B1,B2].forEach(t=>t&&t.free());const W=max(2,w*k|0),Hh=max(2,h*k|0);RT=target(W,Hh,1);B1=target(max(1,W>>2),max(1,Hh>>2));B2=target(max(1,W>>2),max(1,Hh>>2))};
addEventListener('resize',resize);
/* ASCII mode: the finished frame is handed to AsciiFilter, which draws over it */
const ACELL=[7,10,14,20],ALOOK=[['tinted','Tinted'],['black','On black'],['terminal','Terminal'],['paper','Paper']],ASET=[['ascii','ASCII'],['blocks','Blocks'],['katakana','カタカナ']];let acell=1,alook=0,aset=0;
const abox=document.getElementById('aopt'),abtn=document.getElementById('ascii'),alab=()=>{document.getElementById('alook').textContent='Look: '+ALOOK[alook][1];document.getElementById('aset').textContent='Text: '+ASET[aset][1];document.getElementById('asize').textContent='Size: '+ACELL[acell]};
const setAscii=v=>{if(v&&!ascii){try{ascii=new AsciiFilter({canvas:document.getElementById('a'),edges:.45})}catch{abtn.disabled=true;return}}asciiOn=v;document.getElementById('a').hidden=!v;abox.hidden=!v;abtn.setAttribute('aria-pressed',v);if(v)ascii.set({look:ALOOK[alook][0],charset:ASET[aset][0]});alab();resize()};
abtn.onclick=()=>setAscii(!asciiOn);
document.getElementById('alook').onclick=()=>{alook=(alook+1)%4;setAscii(true)};document.getElementById('aset').onclick=()=>{aset=(aset+1)%3;setAscii(true)};document.getElementById('asize').onclick=()=>{acell=(acell+1)%4;setAscii(true)};

/* ───────── time of day ───────── */
const TIMES={day:{sun:SUN,sc:hex(0xffe9c0).map(v=>v*.66),amb:[.53,.59,.71],gnd:[.42,.44,.38],top:hex(0x2f7fd6),hor:hex(0xbfe4f5),fog:hex(0xb4d8ea),cl:[1,1,1],cs:hex(0xa9c6e8),gr:[1.02,1,.98],night:0,shaft:.13},
 dusk:{sun:DUSK,sc:[.92,.52,.27],amb:[.50,.44,.60],gnd:[.43,.31,.31],top:hex(0x4a5fae),hor:hex(0xffb878),fog:hex(0xf0ae8c),cl:hex(0xffd9b0),cs:hex(0xb87a9c),gr:[1.04,.98,.96],night:.12,shaft:.2},
 night:{sun:SUN,sc:[.40,.52,.80],amb:[.25,.31,.54],gnd:[.17,.20,.32],top:hex(0x0b1538),hor:hex(0x2f4a86),fog:hex(0x263f74),cl:hex(0x7088bc),cs:hex(0x24366a),gr:[1,1.02,1.08],night:1,shaft:.06}};
const E=JSON.parse(JSON.stringify(TIMES.day));let goal=TIMES.day;
const ease=k=>{for(const a in E)E[a]=Array.isArray(E[a])?V.mix(E[a],goal[a],k):mix(E[a],goal[a],k);E.sun=V.norm(E.sun)};

/* ───────── camera & input ───────── */
const SHOT={her:{t:[.03,.34,.14],az:.46,el:.22,d:2.3},face:{t:[.0,.665,-.03],az:.42,el:.06,d:1.0},cat:{t:[C[0]-.05,.09,C[2]],az:.62,el:.42,d:1.15},wide:{t:[0,5,-1],az:.55,el:.04,d:24}};
const cam={t:[0,3.2,-.6],az:-.25,el:.07,d:15},tg={...SHOT.her};let speed=.012,idle=0,lastIn=-9,now=0;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;if(calm)Object.assign(cam,SHOT.her);
const press=(sel,b)=>document.querySelectorAll(sel).forEach(x=>x.setAttribute('aria-pressed',x===b));
document.querySelectorAll('[data-s]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.s==='her');b.onclick=()=>{Object.assign(tg,SHOT[b.dataset.s]);speed=calm?1:.02;press('[data-s]',b)}});
document.querySelectorAll('[data-t]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.t==='day');b.onclick=()=>{goal=TIMES[b.dataset.t];press('[data-t]',b)}});
document.getElementById('ps2').onclick=e=>{ps2=!ps2;e.target.setAttribute('aria-pressed',ps2);resize()};
const ptr=new Map();let moved=0,pinch=0;const tip=document.getElementById('tip');setTimeout(()=>tip.style.opacity=0,9000);
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1)moved=0;pinch=0};
cv.onpointermove=e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;moved+=abs(dx)+abs(dy);lastIn=now;speed=.14;
 if(ptr.size===2){const[a,b]=[...ptr.values()],l=hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/l);pinch=l}else{tg.az-=dx*.0052;tg.el+=dy*.004}};
cv.onpointerup=cv.onpointercancel=e=>{const one=ptr.size===1;ptr.delete(e.pointerId);if(one&&moved<8&&e.type==='pointerup')tap(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)};
const zoom=k=>{tg.d=cl(tg.d*k,.75,26);speed=.14;lastIn=now;if(tg.d>5){const f=ss(5,20,tg.d);tg.t=V.mix(tg.t,SHOT.wide.t,f*.25)}else if(k>1)tg.t=V.mix(tg.t,SHOT.her.t,.08);else tg.t=V.mix(tg.t,tg.d<1.5?tg.t:SHOT.her.t,.12)};
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(exp(cl(e.deltaY,-120,120)*.0014))},{passive:false});
addEventListener('keydown',e=>{const k={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]}[e.key];if(k){tg.az+=k[0];tg.el+=k[1];speed=.1;lastIn=now}else if(e.key==='+'||e.key==='=')zoom(.88);else if(e.key==='-')zoom(1.14)});
let VP=I4,eye=[0,1,3],happy=-9,purr=-9;
const proj=p=>{const w=VP[3]*p[0]+VP[7]*p[1]+VP[11]*p[2]+VP[15];return[(VP[0]*p[0]+VP[4]*p[1]+VP[8]*p[2]+VP[12])/w,(VP[1]*p[0]+VP[5]*p[1]+VP[9]*p[2]+VP[13])/w]};
const tap=(x,y)=>{const a=innerWidth/innerHeight,near=(p,r)=>{const q=proj(p),u=proj([p[0],p[1]+r,p[2]]);return hypot((q[0]-x)*a,q[1]-y)<max(abs(u[1]-q[1]),.05)};
 if(near([C[0],.1,C[2]],.24)){purr=now;for(let i=0;i<7;i++)pops.push({k:2,p:[C[0]+R(-.15,.15),.24,C[2]+R(-.1,.15)],t:-i*.16,s:.035,c:[1,.42,.5]});sfx('purr')}else if(near([0,.62,-.05],.27)){happy=now;for(let i=0;i<5;i++)pops.push({k:1,p:[R(-.2,.2),.9+R(.1),.05],t:-i*.1,s:.022,c:[1,.75,.82]});sfx('chime')}};

/* ───────── sprites: falling leaves, pollen, fireflies, butterflies, light shafts, zzz ───────── */
const pops=[];let zt=0;
const leavesP=Array.from({length:26},()=>({p:[R(-5,5),R(0,6),R(-3,5)],r:R(TAU),s:R(.03,.055),v:R(.25,.5),c:V.mix([.62,.8,.35],[.95,.8,.35],R())}));
const dust=Array.from({length:60},()=>({p:[R(-2.6,2.6),R(.1,2.3),R(-.6,2.8)],f:R(TAU),s:R(.006,.013)}));
const flies=Array.from({length:34},()=>({p:[R(-5,5),R(.15,1.7),R(-1,6)],f:R(TAU)}));
const SB=new Float32Array(9*6*420);let sn=0;const sva=gl.createVertexArray(),sbo=gl.createBuffer();gl.bindVertexArray(sva);gl.bindBuffer(gl.ARRAY_BUFFER,sbo);gl.bufferData(gl.ARRAY_BUFFER,SB.byteLength,gl.DYNAMIC_DRAW);[[3,0],[2,12],[4,20]].forEach(([s,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,36,o)});
const quad=(p,X,Y,k,c,a)=>{if(sn+54>SB.length)return;const u=(k&3)/4,v=1-((k>>2)+1)/2;for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){SB[sn++]=p[0]+X[0]*x+Y[0]*y;SB[sn++]=p[1]+X[1]*x+Y[1]*y;SB[sn++]=p[2]+X[2]*x+Y[2]*y;SB[sn++]=u+(x*.49+.5)*.25;SB[sn++]=v+(y*.49+.5)*.5;SB[sn++]=c[0];SB[sn++]=c[1];SB[sn++]=c[2];SB[sn++]=a}};
const sprites=(t,dt,rx,uy)=>{sn=0;const lit=mix(1,.4,E.night),L=c=>V.mul(c,lit);
 const vd=V.norm(V.sub(tg.t,eye));let sx=V.norm(V.cross(E.sun,vd));for(let i=0;i<7;i++){const b=[-1.5+i*.55,.2,.1+.55*sin(i*2.3)],m=V.add(b,E.sun,2.3),fl=.6+.4*sin(t*.35+i*1.9);quad(m,V.mul(sx,.12+.07*(i%3)),V.mul(E.sun,2.6),5,E.sc,-E.shaft*fl*ss(8,3,cam.d))}
 for(const l of leavesP){l.p[1]-=l.v*dt;l.p[0]+=(.22+.3*sin(t*1.3+l.r))*dt;l.p[2]+=.18*cos(t*1.1+l.r*2)*dt;if(l.p[1]<hgt(l.p[0],l.p[2]))l.p=[R(-6,4),R(4.4,6.5),R(-3,5)];const a=t*1.7+l.r,X=[cos(a)*l.s,sin(a*.7)*l.s*.6,sin(a)*l.s],Y=V.mul(V.norm(V.cross(X,[sin(a),.4,cos(a)])),l.s);quad(l.p,X,Y,0,L(l.c),1)}
 for(const d of dust){const p=[d.p[0]+.25*sin(t*.21+d.f),d.p[1]+.18*sin(t*.33+d.f*2),d.p[2]+.2*cos(t*.17+d.f)];quad(p,V.mul(rx,d.s),V.mul(uy,d.s),4,E.sc,-(.35+.35*sin(t*1.1+d.f*5))*(1-E.night*.8))}
 if(E.night>.15)for(const f of flies){const p=[f.p[0]+.6*sin(t*.4+f.f),f.p[1]+.25*sin(t*.7+f.f*3),f.p[2]+.6*cos(t*.33+f.f*2)],b=pow(max(sin(t*1.3+f.f*7),0),2)*ss(.15,1,E.night);quad(p,V.mul(rx,.05),V.mul(uy,.05),4,[.75,1,.35],-b);quad(p,V.mul(rx,.014),V.mul(uy,.014),4,[1,1,.7],-b)}
 for(let i=0;i<2;i++){const q=i*2.6,p=[-.25+i*1.25+.42*sin(t*.5+q),.82-i*.32+.14*sin(t*1.1+q),.75+.3*cos(t*.43+q)],a=t*.5+q+1.2,f=sin(t*13+q)*.95,F=[cos(a),0,-sin(a)],S=[sin(a),0,cos(a)];for(const s of[-1,1]){const W=V.norm(V.add(V.mul(S,s*cos(f)),[0,1,0],sin(f)+.35));quad(V.add(p,W,.022),V.mul(W,.024),V.mul(F,.026),6,L(i?[1,.9,.45]:[.62,.86,1]),1-.95*ss(.3,.9,E.night))}}
 zt-=dt;if(zt<0&&t-purr>2.5){zt=2.1;pops.push({k:3,p:[cH[12]-.02,.2,cH[14]],t:0,s:.026,c:[1,1,1]})}
 for(let i=pops.length;i--;){const o=pops[i];o.t+=dt;if(o.t>2.6){pops.splice(i,1);continue}if(o.t<0)continue;const k=o.t/2.6,s=o.s*(.5+k*.9),p=[o.p[0]+.03*sin(o.t*3+i)+k*.05,o.p[1]+k*.34,o.p[2]];quad(p,V.mul(rx,s),V.mul(uy,s),o.k,o.c,ss(0,.12,k)*ss(1,.6,k)*.95)}};

/* ───────── drawing ───────── */
const bind=(u,t,n)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,n)};
const pass=(P,t,sh)=>{for(const o of items){if(sh&&!o.cast)continue;const u=P.u;gl.uniformMatrix4fv(u.uM,false,o.M);gl.uniform1f(u.uBr,o.brv||0);gl.uniform1f(u.uWi,o.wi);gl.uniform1f(u.uBb,o.bb);gl.uniform1f(u.uCut,o.cut);if(!sh||o.cut)bind(u.uTex,o.tex,0);
  if(!sh){gl.uniform1f(u.uTri,o.tri);gl.uniform1f(u.uTr,o.tr);gl.uniform1f(u.uRim,o.rim);gl.uniform1f(u.uSoft,o.soft);gl.uniform1f(u.uEm,o.em);gl.uniform1f(u.uSh,o.sh);gl.uniform1f(u.uCk,o.ck)}gl.bindVertexArray(o.m.a);gl.drawElements(gl.TRIANGLES,o.m.c,gl.UNSIGNED_INT,0)}};
const empty=gl.createVertexArray();const full=()=>{gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLES,0,3)};
let blink=2.5,rest=14,ha=0,nod=.05;
const render=(t,dt)=>{now=t;ease(1-exp(-dt*1.6));
 /* camera */
 tg.el=cl(tg.el,-.02,1.15);const wide=tg.d>4;if(!wide)tg.az=cl(tg.az,-1.15,1.25);const k=1-pow(1-speed,dt*60);if(speed<.05&&!ptr.size)speed=min(speed+dt*.004,.05);
 cam.t=V.mix(cam.t,tg.t,k);cam.az=mix(cam.az,tg.az,k);cam.el=mix(cam.el,tg.el,k);cam.d=mix(cam.d,tg.d,k);
 const dr=calm||t-lastIn<3?0:1;idle=mix(idle,dr,1-exp(-dt*.6));const az=cam.az+idle*.075*sin(t*.16),el=cam.el+idle*.02*sin(t*.23),asp=cv.width/cv.height,D=cam.d*pow(max(1,1.25/asp),.85)*(1+lift*.9*ss(.8,1.4,asp));
 eye=[cam.t[0]+sin(az)*cos(el)*D,cam.t[1]+sin(el)*D,cam.t[2]+cos(az)*cos(el)*D];eye[1]=max(eye[1],hgt(eye[0],eye[2])+.14);
 const fov=.62,Vw=look(eye,cam.t),Pm=persp(fov,asp,.08,400);Pm[9]=-lift; /* centre the view above the buttons */VP=mm(Pm,Vw);const rx=[Vw[0],Vw[4],Vw[8]],uy=[Vw[1],Vw[5],Vw[9]];
 /* life: breathing, blinking, a glance your way */
 const br=sin(t*1.35),cb=sin(t*1.05);for(const o of items)if(o.br)o.brv=o.br*(o.key==='cat'?cb*(t-purr<4?1.5:1):br);
 blink-=dt;if(blink<-.17)blink=R(2.4,5.5);rest-=dt;if(rest<-5)rest=R(13,22);let fs=blink<0?(blink<-.05&&blink>-.12?2:1):0;if(rest<0)fs=rest>-.12||rest<-4.85?1:2;if(t-happy<2.8)fs=3;headIt[0].tex=T.face[fs];
 const look_=ss(.25,.6,sin(t*.23+.9))*(rest<0?0:1),want=t-happy<2.8?cl(az-.32,-.5,.45)*.6:mix(.10,cl(az-.32,-.4,.4)*.5,look_);nod=mix(nod,t-happy<2.8?-.03:mix(.1,.0,look_),1-exp(-dt*1.4));ha=mix(ha,want,1-exp(-dt*1.5));const hm=euler(.32+ha+.02*sin(t*.4),.05+nod+.018*sin(t*.31)+(rest<0?.05:0)-(t-happy<2.8?.04:0),-.07+.02*sin(t*.27)+(t-happy<2.8?-.05*sin(cl((t-happy)/2.8)*PI):0),[0,HM0[1]+.0028*br,HM0[2]+.001*br]);
 for(const o of headIt)o.M=o.loc?mm(hm,o.loc):hm;
 {const p=V.add(WM,[1.4,9.4,1.8]);mill.M=euler(.62,0,t*.35,p)}
 /* shadows */
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);gl.useProgram(depth.p);gl.uniform1f(depth.u.uT,t);
 const sm_=(S,c,r,n,f)=>{const lv=look(V.add(c,E.sun,24),c),m=mm(ortho(r,n,f),lv);gl.uniform3f(depth.u.uRx,lv[0],lv[4],lv[8]);gl.uniform3f(depth.u.uUy,lv[1],lv[5],lv[9]);gl.bindFramebuffer(gl.FRAMEBUFFER,S.f);gl.viewport(0,0,S.n,S.n);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(depth.u.uVP,false,m);pass(depth,t,1);return m};
 const m0=sm_(S0,[0,.4,.2],1.75,6,30),m1=sm_(S1,[1.5,1.2,-1.6],12.5,2,48);
 /* scene */
 gl.bindFramebuffer(gl.FRAMEBUFFER,RT.f);gl.viewport(0,0,RT.w,RT.h);gl.clear(gl.DEPTH_BUFFER_BIT);
 gl.disable(gl.DEPTH_TEST);gl.useProgram(sky.p);let u=sky.u;gl.uniformMatrix4fv(u.uB,false,new Float32Array([Vw[0],Vw[4],Vw[8],0,Vw[1],Vw[5],Vw[9],0,Vw[2],Vw[6],Vw[10],0,0,0,0,1]));gl.uniform2f(u.uK,Math.tan(fov/2)*asp,Math.tan(fov/2));for(const[a,b]of[['uTop','top'],['uHor','hor'],['uSun','sun'],['uSunC','sc'],['uCl','cl'],['uCs','cs']])gl.uniform3fv(u[a],E[b]);gl.uniform1f(u.uT,t);gl.uniform1f(u.uS,lift);gl.uniform1f(u.uNight,E.night);bind(u.uTex,T.cloud,0);full();
 gl.enable(gl.DEPTH_TEST);gl.useProgram(main.p);u=main.u;gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniformMatrix4fv(u.uS0,false,m0);gl.uniformMatrix4fv(u.uS1,false,m1);for(const[a,b]of[['uSun','sun'],['uSunC','sc'],['uAmb','amb'],['uGnd','gnd'],['uFog','fog']])gl.uniform3fv(u[a],E[b]);gl.uniform3fv(u.uEye,eye);gl.uniform3fv(u.uRx,rx);gl.uniform3fv(u.uUy,uy);gl.uniform1f(u.uT,t);bind(u.uD0,S0.t,1);bind(u.uD1,S1.t,2);pass(main,t,0);
 sprites(t,dt,rx,uy);gl.useProgram(spr.p);gl.uniformMatrix4fv(spr.u.uVP,false,VP);bind(spr.u.uTex,T.atlas,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.bindVertexArray(sva);gl.bindBuffer(gl.ARRAY_BUFFER,sbo);gl.bufferSubData(gl.ARRAY_BUFFER,0,SB,0,sn);gl.drawArrays(gl.TRIANGLES,0,sn/9);gl.disable(gl.BLEND);gl.depthMask(true);
 /* bloom + output */
 gl.disable(gl.DEPTH_TEST);gl.useProgram(blur.p);for(const[a,b,x,y,th]of[[RT,B1,1/B1.w,0,.72],[B1,B2,0,1/B1.h,0]]){gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);bind(blur.u.uTex,a.t,0);gl.uniform2f(blur.u.uD,x,y);gl.uniform1f(blur.u.uB,th);full()}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.useProgram(post.p);bind(post.u.uTex,RT.t,0);bind(post.u.uBl,B2.t,1);gl.uniform2f(post.u.uRes,RT.w,RT.h);gl.uniform1f(post.u.uPs,ps2&&!asciiOn?1:0);gl.uniform1f(post.u.uT,t);gl.uniform3fv(post.u.uGr,E.gr);full();if(asciiOn)ascii.render(cv)};

/* ───────── sound: wind, birds or crickets, a slow electric piano, purring ───────── */
let ac,out,on=false,nz;const sbtn=document.getElementById('snd');
const note=(f,t,l,g,ty='sine')=>{const o=ac.createOscillator(),e=ac.createGain();o.type=ty;o.frequency.value=f;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+.012);e.gain.exponentialRampToValueAtTime(.0004,t+l);o.connect(e);e.connect(out);o.start(t);o.stop(t+l+.05)};
const keys=(m,t,g)=>{const f=440*pow(2,(m-69)/12);note(f,t,2.8,g);note(f*2,t,1.3,g*.28);note(f*7,t,.12,g*.09)};
const sfx=k=>{if(!on)return;const t=ac.currentTime;if(k==='chime')[79,83,86,91].forEach((m,i)=>keys(m,t+i*.08,.07));else{const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();s.buffer=nz;s.loop=true;f.type='lowpass';f.frequency.value=170;g.gain.value=.7;l.frequency.value=24;lg.gain.value=.65;l.connect(lg);lg.connect(g.gain);s.connect(f);f.connect(g);g.connect(out);s.start(t);l.start(t);s.stop(t+3.2);l.stop(t+3.2)}};
const CH=[[53,60,64,69],[52,59,62,67],[50,57,60,65],[48,55,59,64]];let bar=0,nt=0;
const music=()=>{if(!on)return;while(nt<ac.currentTime+1.2){const c=CH[bar%4];c.forEach((m,i)=>keys(m,nt+i*.05,.05));for(let i=0;i<6;i++)if(Math.random()<.5)keys([72,74,76,79,81,84][Math.random()*6|0],nt+.6+i*.55,.045);
  if(E.night>.5)for(let i=0;i<5;i++)for(let j=0;j<3;j++)note(4300,nt+i*.8+j*.06,.045,.008,'triangle');else for(let i=0;i<2;i++){const s=nt+Math.random()*3,f=2400+Math.random()*1200;for(let j=0;j<4;j++)note(f*(1+.12*(j%2)),s+j*.09,.075,.012)}nt+=4.2;bar++}};
sbtn.onclick=async()=>{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();out=ac.createGain();const dl=ac.createDelay(1),fb=ac.createGain();dl.delayTime.value=.38;fb.gain.value=.34;out.connect(ac.destination);out.connect(dl);dl.connect(fb);fb.connect(dl);fb.connect(ac.destination);
  nz=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();s.buffer=nz;s.loop=true;f.type='bandpass';f.frequency.value=520;f.Q.value=.5;g.gain.value=.028;l.frequency.value=.13;lg.gain.value=.014;l.connect(lg);lg.connect(g.gain);s.connect(f);f.connect(g);g.connect(out);s.start();l.start();setInterval(music,300)}
 on=!on;sbtn.setAttribute('aria-pressed',on);try{on?await ac.resume():await ac.suspend()}catch{}if(on){nt=max(nt,ac.currentTime+.1);music()}};

resize();
const dbg=window.__oak={render,ascii(l,c,z){alook=l;aset=c;acell=z;setAscii(l>=0)},cam,tg,SHOT,TIMES,E,tris,set(s,tm){Object.assign(cam,typeof s==='string'?SHOT[s]:s);Object.assign(tg,typeof s==='string'?SHOT[s]:s);if(tm){goal=TIMES[tm];ease(1)}},happy(){happy=now}};
if(!window.__manual){let last=0,T0=0;const loop=ms=>{const s=ms/1000,dt=min(s-last,.05);last=s;T0+=dt;render(T0,dt);requestAnimationFrame(loop)};requestAnimationFrame(loop)}
}
