/* AsciiFilter: turns any picture source into text characters, on the GPU.

   const ascii = new AsciiFilter({ charset: 'ascii', look: 'tinted', cell: 12 });
   document.body.append(ascii.canvas);
   ascii.resize(1280, 720);          // output size in real pixels
   ascii.render(source);             // canvas, image, video, ImageBitmap or OffscreenCanvas

   For a WebGL canvas, call render() straight after you draw, in the same frame
   (or create that canvas with preserveDrawingBuffer: true).
   ascii.set({ ... }) changes any option at any time.

   How a character is chosen, for each cell:
     1. average the pixels under the cell
     2. hue picks the family: neutral, red, yellow, green, cyan, blue or magenta
     3. brightness picks the character in that family whose ink, measured from the font, fits best
     4. where colours change sharply, an outline character replaces it
   Ink is measured rather than listed, so any set of characters works, in any order. */
(() => {
'use strict';
const FAMILIES = ['neutral', 'red', 'yellow', 'green', 'cyan', 'blue', 'magenta'];
const MONO = '"DejaVu Sans Mono",Menlo,Consolas,"Roboto Mono",monospace';
const KANA = '"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP","Noto Sans CJK JP",sans-serif';
const CHARSETS = {
  ascii: { font: MONO, aspect: .58, edges: '|\\-/', families: {
    neutral: " .:-=+*#%@", red: " .,vxVXKHAMW", yellow: " .'17253968", green: " `\"()ftyYwkm&",
    cyan: " .^<>zZsS$", blue: " .~coCO0GQ8", magenta: " .;ueaqdpbgB" } },
  blocks: { font: MONO, aspect: .5, edges: '|\\-/', families: {
    neutral: ' ░▒▓█', red: ' ·▪■█', yellow: ' ▁▂▃▄▅▆▇█', green: ' ▘▚▜█', cyan: ' ░▞▒▟█', blue: ' ▏▎▍▌▋▊▉█', magenta: ' ·•●█' } },
  katakana: { font: KANA, aspect: 1, edges: '｜＼ー／', families: {
    neutral: ' ・ノニトエモホ', red: ' ・ヽハクケカガザ', yellow: ' ・ヘフラヲヨヨ゛ロ', green: ' ・イソメキサネボ',
    cyan: ' ・ミシツンジヅ', blue: ' ・レルオヌネポ', magenta: ' ・リコユセヤゼグ' } }
};
/* ink and paper matter only for the looks that use them */
const LOOKS = {
  tinted:   { mode: 0, tint: .42, paper: [0, 0, 0], ink: [1, 1, 1] },
  black:    { mode: 0, tint: 0,   paper: [.015, .015, .02], ink: [1, 1, 1] },
  terminal: { mode: 1, tint: 0,   paper: [.01, .045, .025], ink: [.36, 1, .5] },
  paper:    { mode: 2, tint: 0,   paper: [.95, .925, .87], ink: [.12, .11, .16] }
};
const VERT = `#version 300 es
void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(q*2.-1.,0.,1.);}`;
/* Pass 1: one texel per character cell, holding the cell's average colour */
const CELLS = `#version 300 es
precision highp float;uniform sampler2D uSrc,uPrev;uniform vec2 uCell,uOut;uniform float uLod,uHold;out vec4 o;
void main(){vec3 c=vec3(0);vec2 p=floor(gl_FragCoord.xy);
 for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec4 t=textureLod(uSrc,min((p+(vec2(x,y)+.5)/4.)*uCell/uOut,vec2(.9999)),uLod);c+=t.rgb*t.a;}
 c/=16.;vec3 b=texelFetch(uPrev,ivec2(p),0).rgb,d=abs(c-b);
 /* keep the last colour through tiny changes, so characters don't flicker */
 o=vec4(max(d.r,max(d.g,d.b))<uHold?b:c,1.);}`;
/* Pass 2: choose the character and draw it */
const TEXT = `#version 300 es
precision highp float;uniform sampler2D uCells,uAtlas,uLut;uniform vec2 uCell,uGrid;uniform float uGamma,uGain,uEdge,uTint,uFam,uSat;uniform int uMode,uE0,uPer;uniform vec3 uInk,uPaper;out vec4 o;
vec3 at(ivec2 p){return texelFetch(uCells,clamp(p,ivec2(0),ivec2(uGrid)-1),0).rgb;}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
int family(vec3 c){float v=max(c.r,max(c.g,c.b)),n=min(c.r,min(c.g,c.b)),d=v-n;if(v<.05||d/v<.17)return 0;
 float h=60.*(v==c.r?mod((c.g-c.b)/d,6.):v==c.g?(c.b-c.r)/d+2.:(c.r-c.g)/d+4.);
 return h<16.||h>=342.?1:h<66.?2:h<165.?3:h<198.?4:h<264.?5:6;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy/uCell);vec2 f=gl_FragCoord.xy-vec2(p)*uCell;vec3 c=at(p);
 float l=clamp(pow(lum(c)*uGain,uGamma),0.,1.),k=uMode==2?1.-l:l;
 int g=int(texelFetch(uLut,ivec2(int(k*63.+.5),uFam>.5?family(c):0),0).r*255.+.5);
 if(uEdge>0.){vec3 a=at(p+ivec2(-1,1)),b=at(p+ivec2(0,1)),d=at(p+ivec2(1,1)),e=at(p+ivec2(-1,0)),h=at(p+ivec2(1,0)),i=at(p+ivec2(-1,-1)),j=at(p+ivec2(0,-1)),m=at(p+ivec2(1,-1));
  vec3 X=(d+2.*h+m-a-2.*e-i)/4.,Y=(a+2.*b+d-i-2.*j-m)/4.;vec3 M=X*X+Y*Y;float s=sqrt(M.r+M.g+M.b);
  if(s>mix(1.1,.16,uEdge)){vec2 G=M.g>=M.r&&M.g>=M.b?vec2(X.g,Y.g):M.r>=M.b?vec2(X.r,Y.r):vec2(X.b,Y.b);G/=uCell;
   g=uE0+int(mod(floor(atan(G.y,G.x)/.7853982+.5),4.));}}
 ivec2 t=ivec2(g%uPer,g/uPer);float q=texelFetch(uAtlas,ivec2(vec2(t)*uCell+vec2(f.x,uCell.y-f.y)),0).a;
 vec3 ink=uInk,bg=uPaper;
 if(uMode==0){float v=max(c.r,max(c.g,c.b));vec3 z=mix(vec3(lum(c)),c,uSat);
  /* a character covers only part of its cell, so lift its colour to keep the overall brightness */
  ink=clamp(z*mix(1.,1./max(v,.12),.62)*(.45+.55*sqrt(l))*1.12,0.,1.);bg=mix(uPaper,z,uTint);}
 else if(uMode==1)ink=uInk*(.45+.65*l);
 o=vec4(mix(bg,ink,q),1.);}`;

/* Block elements are drawn as exact rectangles so they join up in any font */
const drawBlock = (x, ch, X, Y, w, h) => {
  const n = ch.codePointAt(0), box = (a, b, c, d) => { const l = Math.round(X + a * w), t = Math.round(Y + b * h); x.fillRect(l, t, Math.round(X + c * w) - l, Math.round(Y + d * h) - t); };
  if (n >= 0x2581 && n <= 0x2588) box(0, 1 - (n - 0x2580) / 8, 1, 1);
  else if (n >= 0x2589 && n <= 0x258f) box(0, 0, (0x2590 - n) / 8, 1);
  else if (n >= 0x2591 && n <= 0x2593) { const s = Math.max(1, Math.round(h / 12)), k = n - 0x2590; for (let j = 0; j * s < h; j++) for (let i = 0; i * s < w; i++) { const on = k === 1 ? !(j % 2) && !((i + (j >> 1)) % 2) : k === 2 ? !((i + j) % 2) : j % 2 || (i + (j >> 1)) % 2; if (on) x.fillRect(X + i * s, Y + j * s, Math.min(s, w - i * s), Math.min(s, h - j * s)); } }
  else if (n >= 0x2596 && n <= 0x259f) { const q = [4, 8, 1, 13, 9, 7, 11, 2, 6, 14][n - 0x2596]; if (q & 1) box(0, 0, .5, .5); if (q & 2) box(.5, 0, 1, .5); if (q & 4) box(0, .5, .5, 1); if (q & 8) box(.5, .5, 1, 1); }
  else return false;
  return true;
};

class AsciiFilter {
  constructor(options = {}) {
    this.canvas = options.canvas || document.createElement('canvas');
    this.options = { charset: 'ascii', look: 'tinted', cell: 12, edges: .5, gamma: .75, gain: 1.12, saturation: 1.15, families: true, steady: .025, weight: 700 };
    const gl = this.gl = this.canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('AsciiFilter needs WebGL 2');
    this._cells = this._program(CELLS); this._text = this._program(TEXT);
    this._vao = gl.createVertexArray(); this._src = this._texture(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
    this._atlas = this._texture(gl.NEAREST); this._lut = this._texture(gl.NEAREST);
    this._grid = [0, 1].map(() => ({ tex: this._texture(gl.NEAREST), fb: gl.createFramebuffer() })); this._flip = 0;
    this._dirty = true; this.set(options);
    if (!options.canvas) this.resize(640, 360);
  }
  /* charset: a name in AsciiFilter.CHARSETS, or your own { font, aspect, edges, families }
     look:    a name in AsciiFilter.LOOKS, or your own { mode, tint, paper, ink }
     cell:    character height in output pixels */
  set(o) { for (const k in o) if (k !== 'canvas' && this.options[k] !== o[k]) { this.options[k] = o[k]; if (['charset', 'cell', 'weight'].includes(k)) this._dirty = true; } return this; }
  resize(w, h) { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; this._dirty = true; } return this; }
  render(source) {
    const gl = this.gl, o = this.options, W = this.canvas.width, H = this.canvas.height;
    const sw = source.videoWidth || source.naturalWidth || source.width, sh = source.videoHeight || source.naturalHeight || source.height;
    if (!sw || !sh || gl.isContextLost()) return this;
    if (this._dirty) this._build();
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this._vao);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this._src);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    const [cw, ch] = this._size, [gw, gh] = this.grid, prev = this._grid[this._flip], next = this._grid[this._flip ^= 1];
    const bind = (p, name, t, n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[name], n); };
    let p = this._cells, u = p.u; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, next.fb); gl.viewport(0, 0, gw, gh);
    bind(p, 'uSrc', this._src, 0); bind(p, 'uPrev', prev.tex, 1);
    gl.uniform2f(u.uCell, cw, ch); gl.uniform2f(u.uOut, W, H); gl.uniform1f(u.uHold, this._fresh ? 0 : o.steady); gl.uniform1f(u.uLod, Math.max(0, Math.log2(Math.max(sw / W * cw, sh / H * ch) / 4))); gl.drawArrays(gl.TRIANGLES, 0, 3); this._fresh = false;
    const L = typeof o.look === 'string' ? LOOKS[o.look] : o.look; p = this._text; u = p.u; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    bind(p, 'uCells', next.tex, 0); bind(p, 'uAtlas', this._atlas, 1); bind(p, 'uLut', this._lut, 2);
    gl.uniform2f(u.uCell, cw, ch); gl.uniform2f(u.uGrid, gw, gh); gl.uniform1f(u.uGamma, o.gamma); gl.uniform1f(u.uGain, o.gain); gl.uniform1f(u.uEdge, o.edges); gl.uniform1f(u.uSat, o.saturation); gl.uniform1f(u.uFam, o.families ? 1 : 0);
    gl.uniform1f(u.uTint, L.tint || 0); gl.uniform1i(u.uMode, L.mode); gl.uniform3fv(u.uInk, L.ink); gl.uniform3fv(u.uPaper, L.paper); gl.uniform1i(u.uE0, this._edge0); gl.uniform1i(u.uPer, 16); gl.drawArrays(gl.TRIANGLES, 0, 3);
    return this;
  }
  dispose() { const e = this.gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); }

  _build() {
    const gl = this.gl, o = this.options, S = typeof o.charset === 'string' ? CHARSETS[o.charset] : o.charset;
    const ch = Math.max(5, Math.round(o.cell)), cw = Math.max(3, Math.round(ch * (S.aspect || .58))); this._size = [cw, ch];
    const list = [], idx = new Map(), add = c => { if (!idx.has(c)) { idx.set(c, list.length); list.push(c); } return idx.get(c); };
    const fam = FAMILIES.map(n => [...(S.families[n] || S.families.neutral)].map(add)), edge = [...(S.edges || '|\\-/')]; this._edge0 = list.length; list.push(...edge);
    if (list.length > 256) throw new Error('AsciiFilter: a charset can hold up to 252 different characters');
    const c = document.createElement('canvas'); c.width = cw * 16; c.height = ch * Math.ceil(list.length / 16); const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const size = Math.min(ch * .94, cw / (S.aspect >= .9 ? 1 : .6)); x.font = `${o.weight} ${size}px ${S.font || MONO}`; const base = ch * .5 + size * .35;
    list.forEach((s, i) => { const X = i % 16 * cw, Y = (i / 16 | 0) * ch; x.save(); x.beginPath(); x.rect(X, Y, cw, ch); x.clip(); if (!drawBlock(x, s, X, Y, cw, ch)) { const w = x.measureText(s).width, k = w > cw * 1.05 ? cw / w : 1; x.translate(X + cw / 2, Y + base); x.scale(k, 1); x.fillText(s, 0, 0); } x.restore(); });
    /* measure how much ink each character lays down, then map brightness to the closest.
       Half the position comes from ink and half from rank, so similar characters still all get used */
    const d = x.getImageData(0, 0, c.width, c.height).data, ink = list.map((_, i) => { let s = 0; for (let y = 0; y < ch; y++) for (let k = 0; k < cw; k++) s += d[(((i / 16 | 0) * ch + y) * c.width + i % 16 * cw + k) * 4 + 3]; return s; });
    const lut = new Uint8Array(64 * FAMILIES.length * 4); fam.forEach((g, r) => { const f = [...g].sort((a, b) => ink[a] - ink[b]), top = ink[f[f.length - 1]] || 1; for (let l = 0; l < 64; l++) { let b = f[0], e = 9; for (let n = 0; n < f.length; n++) { const i = f[n], q = Math.abs(ink[i] / top * .5 + n / (f.length - 1 || 1) * .5 - l / 63); if (q < e) { e = q; b = i; } } lut[(r * 64 + l) * 4] = b; } });
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this._atlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.bindTexture(gl.TEXTURE_2D, this._lut); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, FAMILIES.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, lut);
    this.grid = [Math.ceil(this.canvas.width / cw), Math.ceil(this.canvas.height / ch)];
    for (const g of this._grid) { gl.bindTexture(gl.TEXTURE_2D, g.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ...this.grid, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, g.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, g.tex, 0); }
    this._dirty = false; this._fresh = true;
  }
  _texture(min, mag = min) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
  _program(frag) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u };
  }
}
AsciiFilter.CHARSETS = CHARSETS; AsciiFilter.LOOKS = LOOKS; AsciiFilter.FAMILIES = FAMILIES;
globalThis.AsciiFilter = AsciiFilter;
})();
