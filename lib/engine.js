/* Shared WebGL2 engine: maths, meshes, textures, render targets and the final-image passes */
'use strict';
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

const T={};
T.white=tex(canv(4,4,(x)=>{x.fillStyle='#fff';x.fillRect(0,0,4,4)}));
const speck=(n,f)=>canv(n,n,(x)=>{const d=x.createImageData(n,n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const c=f(i,j)*255,k=(j*n+i)*4;d.data[k]=d.data[k+1]=d.data[k+2]=c;d.data[k+3]=255}x.putImageData(d,0,0)});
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
class Mesh{constructor(){this.v=[];this.i=[];this.n=0}
 p(p,n,u=0,v=0,c=[1,1,1],w=0){this.v.push(p[0],p[1],p[2],n[0],n[1],n[2],u,v,c[0],c[1],c[2],w);return this.n++}
 q(a,b,c,d){this.i.push(a,b,c,a,c,d)}
 up(){const a=gl.createVertexArray();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.v),gl.STATIC_DRAW);
  [[3,0],[3,12],[2,24],[3,32],[1,44]].forEach(([s,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,48,o)});
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(this.i),gl.STATIC_DRAW);this.a=a;this.c=this.i.length;this.v=this.i=null;return this}}
const items=[]; let tris=0;
const draw=(m,o={})=>{m.up();tris+=m.c/3;const it={m,tex:T.white,cut:0,tri:0,tr:0,rim:0,br:0,wi:0,soft:0,em:0,sh:1,bb:0,ck:0,cast:1,M:I4,...o};items.push(it);return it};

const sm=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25};
const spline=(P,t)=>{const n=P.length-1,u=cl(t,0,.99999)*n,i=floor(u),f=u-i,a=P[max(i-1,0)],b=P[i],c=P[i+1],d=P[min(i+2,n)];return b.map((_,k)=>.5*(2*b[k]+(c[k]-a[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f*f+(3*b[k]-a[k]-3*c[k]+d[k])*f*f*f))};
const tube=(m,P,r,seg,n,o={})=>{let N=o.up||[0,0,1],pr=0,L=0,lp=P[0];for(let i=0;i<=n;i++){const t=i/n,p=spline(P,t),T_=V.norm(V.sub(spline(P,min(t+.02,1)),spline(P,max(t-.02,0))));N=V.norm(V.add(N,T_,-V.dot(N,T_)));const S=V.cross(T_,N),rr=r(t);L+=hypot(...V.sub(p,lp));lp=p;const s=m.n;
  for(let j=0;j<=seg;j++){const a=j/seg*TAU,d=V.add(V.mul(N,cos(a)),S,sin(a));m.p(V.add(p,d,rr*(o.bump?o.bump(a,L):1)),d,j/seg*(o.uk||1),L*(o.vk||1),o.col?o.col(t,d,p):[1,1,1],o.w?o.w(t):0)}
  if(i)for(let j=0;j<seg;j++)m.q(pr+j,s+j,s+j+1,pr+j+1);pr=s}return m};

const target=(w,h,dep)=>{const f=gl.createFramebuffer(),t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);let r;if(dep){r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r)}
 return{f,t,w,h,free(){gl.deleteFramebuffer(f);gl.deleteTexture(t);if(r)gl.deleteRenderbuffer(r)}}};
const shadowT=n=>{const f=gl.createFramebuffer(),t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,n,n,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);return{f,t,n}};
