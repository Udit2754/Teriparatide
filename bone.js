/* The bone: one 3D form drawn in a WebGL shader.
   The same shape is written twice, once in JS (to seat cells on the surface)
   and once in GLSL (to draw it). Keep the two in step. */

const F = 2.05, CAM = 6.2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

const N = 56, G = 8, P = 5;
/* Besides the big bone, the same shape has two wide poses, both a band across the screen:
   1 "split": thick on the left of a handle, thin on the right.  2 "strand": a long bone to travel along; it is lost in the middle.
   STOP is the distance between two dates on the strand. */
const SMALL = .78, STOP = 4.2, MID = .1, FACE = .25;
/* how thin the strand is at x: whole in 1932, crumbling, gone for decades, back as thin struts by 1976, rich by 2002. The ripple opens holes where it is weak. */
const strand = (x, y) => .46 + .75 * sm(.8, 2.8, x) + 1.3 * sm(2.7, 5.6, x) - 1.15 * sm(5.6, 8, x) - 1.2 * sm(8, 12.4, x)
  + .62 * sm(1.2, 3, x) * (1 - sm(8.2, 10.5, x)) * Math.sin(7.3 * x + 2 * y) * Math.sin(6.1 * y + 1);

/* One shader per pose, so the big bone never pays for the wide ones. Each has room only for the cells it shows: [cells, groups, hollows] */
const ROOM = [[40, 6, 3], [N, G, P], [N, G, 1]];
const FRAG = (pose, [N, G, P]) => `#version 300 es
precision highp float; out vec4 o;
uniform vec4 cells[${N}],norms[${N}],tans[${N}],pits[${P}],groups[${G}]; uniform ivec2 span[${G}];
uniform float thick,fov,shift,pan; uniform vec2 res,off; uniform vec4 band; uniform int tall,steps; const int pose=${pose};
const float F=${F};
float sbox(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float strand(float x,float y){ // the same sum as in JS, leaving out what is constant at this x
 if(x>10.5)return 1.36-1.2*smoothstep(8.,12.4,x); if(x<.8)return .46;
 float t,e; if(x<5.6){t=.46+.75*smoothstep(.8,2.8,x)+1.3*smoothstep(2.7,5.6,x);e=smoothstep(1.2,3.,x);}
 else{t=2.51-1.15*smoothstep(5.6,8.,x)-1.2*smoothstep(8.,12.4,x);e=1.-smoothstep(8.2,10.5,x);}
 return t+.62*e*sin(7.3*x+2.*y)*sin(6.1*y+1.);}
float bone(vec3 p){
 vec3 w=vec3(p.x+.22*sin(1.7*p.y+.6)+.12*sin(2.9*p.z),p.y+.2*sin(1.5*p.z+1.3)+.12*sin(2.3*p.x),p.z+.2*sin(1.9*p.x+2.1));
 vec3 q=vec3(w.x*F+.7,w.y*F*.86+.4,w.z*F+1.1);
 float g=sin(q.x)*cos(q.y)+sin(q.y)*cos(q.z)+sin(q.z)*cos(q.x);
 float t=.16*sin(1.1*p.x+.8*p.y);
 if(pose==0){float c=tall==1?p.y+.12*sin(3.*p.x):p.x+.12*sin(3.*p.y);t+=thick+2.4*(1.-smoothstep(shift-1.75,shift-.55,c));}
 else{
  t+=pose==1?mix(thick,band.z,smoothstep(band.y-.45,band.y+.45,p.x+.1*sin(3.*p.y)))
   :strand(p.x,p.y);
  t+=band.w+2.4*smoothstep(band.x-.5,band.x+.2,abs(p.y-0.1+.12*sin(1.7*p.x)));}
 float d=sbox((t-g)/(F*1.75),p.z-.55,.16);
 for(int i=0;i<${P};i++){if(pits[i].w<.03)continue;float s=length(p-pits[i].xyz)-pits[i].w-.018*sin(14.*p.x)*sin(13.*p.y);d=sbox(d,-s,.05);}
 return d;}
vec2 cell(vec3 p){float d=1e3,id=0.;
 for(int g=0;g<${G};g++){
  if(groups[g].w<=0.)continue;
  float far=length(p-groups[g].xyz)-groups[g].w; if(far>.12){d=min(d,far);continue;}
  for(int i=span[g].x;i<span[g].y;i++){float r=cells[i].w;if(r<.008)continue;vec3 q=p-cells[i].xyz;float h=dot(q,norms[i].xyz),s;
   if(norms[i].w<.5){float m=dot(q,q);if(m>.09)s=sqrt(m)-.14;else{vec3 a=vec3(dot(q,tans[i].xyz),dot(q,cross(norms[i].xyz,tans[i].xyz)),h*1.12);a*=a;a*=a;s=(pow(a.x+a.y+a.z,.25)-r*.9)*.8;}}
   else s=length(q+norms[i].xyz*h*.5)-r*(1.+.05*sin(22.*q.x+4.)*sin(19.*q.y)+.05*sin(9.*q.x)*sin(11.*q.y+1.));
   if(s<d){d=s;id=norms[i].w+1.;}}}
 return vec2(d,id);}
float map(vec3 p){return min(bone(p),cell(p).x);}
vec3 normal(vec3 p){vec2 e=vec2(1,-1)*.0025;return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
vec3 boneNormal(vec3 p){vec2 e=vec2(1,-1)*.0025;return normalize(e.xyy*bone(p+e.xyy)+e.yyx*bone(p+e.yyx)+e.yxy*bone(p+e.yxy)+e.xxx*bone(p+e.xxx));}
float grain(vec3 p){return noise(p*34.)+.5*noise(p*80.);}
void main(){
 vec2 uv=(2.*gl_FragCoord.xy-res)/res.y+off;
 vec3 ro=vec3(pan,0,${CAM}),rd=normalize(vec3(uv,-fov));
 vec3 bg=mix(vec3(.235,.055,.065),vec3(.42,.12,.125),smoothstep(-.9,1.6,uv.y+uv.x*-.35));
 float fat=0.;for(int i=0;i<3;i++){float s=3.+float(i)*2.2;vec2 g=uv*s+float(i)*7.3,id=floor(g),f=fract(g)-.5;f+=.28*vec2(hash(vec3(id,1))-.5,hash(vec3(id,2))-.5);float r=.2+.16*hash(vec3(id,3));fat+=smoothstep(r,r-.12,length(f))*.022*step(.45,hash(vec3(id,4)));}
 bg+=fat*vec3(1.,.55,.45);
 vec3 col=bg,p;float t=5.35/-rd.z;bool ok=false;
 bool empty=pose==0&&tall==0&&rd.x*(rd.x>0.?9.4:5.3)<shift-1.9; // nothing is ever drawn this far left, so skip the search
 if(pose>0){float a=rd.y/-rd.z,n=a*5.5-.1,f=a*8.7-.1,e=band.x+.35;empty=min(n,f)>e||max(n,f)<-e;} // nor above or below the band
 for(int i=0;i<steps;i++){if(empty)break;p=ro+rd*t;float d=map(p);if(d<.002){ok=true;break;}t+=d*.66;if(t>8.6)break;}
 if(ok){
  vec2 c=cell(p);bool isc=c.y>.5&&c.x<bone(p)+.001;vec3 n=isc?normal(p):boneNormal(p);
  if(!isc){float e=.006,b0=grain(p);vec3 b=vec3(grain(p+vec3(e,0,0)),grain(p+vec3(0,e,0)),grain(p+vec3(0,0,e)))-b0;n=normalize(n-b*.42);}
  vec3 L=normalize(vec3(-.55,.75,.62));
  float dif=max(dot(n,L),0.),sh=1.,s=.05;
  if(dif>0.)for(int i=0;i<11;i++){float h=map(p+n*.012+L*s);sh=min(sh,9.*h/s);s+=clamp(h,.06,.26);if(sh<.01||s>1.6)break;}sh=clamp(sh,0.,1.);
  float ao=0.,w=1.;for(int i=1;i<5;i++){float h=.075*float(i);ao+=(h-map(p+n*h))*w;w*=.7;}ao=clamp(1.-1.9*ao,.3,1.);
  vec3 alb;
  if(isc)alb=c.y<1.5?vec3(1.,.47,.29):vec3(.46,.55,1.);
  else{alb=mix(vec3(.80,.69,.54),vec3(.95,.87,.73),noise(p*3.))*(.9+.16*noise(p*vec3(9.,30.,9.)));
   float nb=1e3;for(int g=0;g<${pose ? 4 : 2};g++)if(groups[g].w>0.&&length(p-groups[g].xyz)<groups[g].w+.3)for(int i=span[g].x;i<span[g].y;i++)if(cells[i].w>.03&&norms[i].w<.5)nb=min(nb,length(p-cells[i].xyz));
   alb=mix(alb,vec3(1.,.93,.80),.8*smoothstep(.26,.08,nb));}
  col=alb*(vec3(1.26,1.18,1.04)*dif*sh+vec3(.36,.20,.18)*ao+vec3(.22,.12,.12)*ao*max(0.,.5-.5*n.y));
  col+=alb*vec3(.5,.14,.09)*.22*(1.-dif)*ao;
  col+=pow(max(dot(reflect(rd,n),L),0.),isc?34.:18.)*sh*(isc?.34:.07);
  col=mix(col,bg,smoothstep(5.55,8.6,t));
 }
 col=col/(1.+col*.12);o=vec4(pow(col,vec3(.86)),1);
}`;
const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

class Bone {
  constructor(canvas) {
    this.cv = canvas;
    this.view = { thick: .42, shift: 0, B: .3, C: .3 };
    this.scale = innerWidth < 820 ? 1.2 : .8; this.patches = []; this.pitsBase = [];
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 unavailable');
    const make = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      return s;
    };
    gl.getExtension('KHR_parallel_shader_compile');
    this.programs = ROOM.map((room, pose) => { /* all three are prepared side by side; the first is needed now, the others by the time you scroll to them */
      const pr = gl.createProgram();
      gl.attachShader(pr, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, make(gl.FRAGMENT_SHADER, FRAG(pose, room))); gl.linkProgram(pr); return { pr };
    });
    this.use(0);
    this.buf = { cells: new Float32Array(N * 4), norms: new Float32Array(N * 4), tans: new Float32Array(N * 4), pits: new Float32Array(P * 4), groups: new Float32Array(G * 4), span: new Int32Array(G * 2) };
  }

  use(pose) {
    const { gl } = this, p = this.programs[pose];
    if (!p.u) {
      if (!gl.getProgramParameter(p.pr, gl.LINK_STATUS)) throw new Error('shader failed: ' + gl.getAttachedShaders(p.pr).map(s => gl.getShaderInfoLog(s)).join(' '));
      p.u = {}; for (const n of ['cells', 'norms', 'tans', 'pits', 'groups', 'span', 'thick', 'fov', 'shift', 'res', 'off', 'tall', 'steps', 'band', 'pan']) p.u[n] = gl.getUniformLocation(p.pr, n);
    }
    gl.useProgram(p.pr); this.u = p.u;
  }

  /* ---------- shape, JS copy ---------- */
  local(x, y) { /* how thin the bone is at this spot */
    const { thick, shift, band } = this.view;
    if (!band) return thick + 2.4 * (1 - sm(shift - 1.75, shift - .55, this.tall ? y + .12 * Math.sin(3 * x) : x + .12 * Math.sin(3 * y)));
    const t = band.pose === 1 ? thick + (band.thin - thick) * sm(band.split - .45, band.split + .45, x + .1 * Math.sin(3 * y)) : strand(x, y);
    return t + band.gone + 2.4 * sm(band.half - .5, band.half + .2, Math.abs(y - MID + .12 * Math.sin(1.7 * x)));
  }
  sdf(p) {
    const [x, y, z] = p;
    const a = (x + .22 * Math.sin(1.7 * y + .6) + .12 * Math.sin(2.9 * z)) * F + .7;
    const b = (y + .2 * Math.sin(1.5 * z + 1.3) + .12 * Math.sin(2.3 * x)) * F * .86 + .4;
    const c = (z + .2 * Math.sin(1.9 * x + 2.1)) * F + 1.1;
    const g = Math.sin(a) * Math.cos(b) + Math.sin(b) * Math.cos(c) + Math.sin(c) * Math.cos(a);
    const t = this.local(x, y) + .16 * Math.sin(1.1 * x + .8 * y);
    const d = (t - g) / (F * 1.75), cut = z - .55, k = .16, h = Math.max(k - Math.abs(d - cut), 0) / k;
    return Math.max(d, cut) + h * h * k * .25;
  }
  normal(p) {
    const e = .004, f = q => this.sdf(q);
    return unit([f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])]);
  }
  hit(sx, sy) {
    const off = this.offset(), pan = this.view.band?.pan || 0, u = (2 * sx - this.w) / this.h + off[0], v = (this.h - 2 * sy) / this.h + off[1];
    const d = unit([u, v, -this.lens]); let t = 5;
    for (let i = 0; i < 90; i++) { const p = [pan + d[0] * t, d[1] * t, CAM + d[2] * t], s = this.sdf(p); if (s < .004) return p; t += s * .75; if (t > 7.4) return null; }
    return null;
  }
  project(p) {
    const s = this.lens / (CAM - p[2]), off = this.offset();
    return [(((p[0] - (this.view.band?.pan || 0)) * s - off[0]) * this.h + this.w) / 2, (this.h - (p[1] * s - off[1]) * this.h) / 2];
  }
  get far() { return this.tall ? 1.36 : 2.05; }                                   // the lens for the wide poses
  get lens() { const b = this.view.band; return b ? this.far * (b.pose === 2 ? SMALL : 1) : this.fov; }   // the strand is seen from a little further away
  get unit() { return this.far / (CAM - FACE) * this.h / 2; }                    // pixels per unit at the front of the bone
  offset() { const b = this.view.band; return b ? [0, MID * this.lens / (CAM - FACE) - (this.h - 2 * b.y) / this.h] : this.off; }   // centre the band on y

  /* ---------- layout: seat the cells for this screen ---------- */
  layout(w, full, h = full) { /* full: canvas height. h: height the picture is composed for, from the top */
    this.w = w; this.h = h; this.full = full; this.tall = w < 820;
    this.fov = this.tall ? 1.72 : 2.05;
    this.off = this.tall ? [.62, -.39] : [0, -.2];
    const keep = this.view; this.view = { ...keep, thick: .55, shift: 0 };
    const at = (fx, fy) => {
      let best = null, bs = -1e9; const X = fx * w, Y = fy * h, R = Math.min(w, h) * .2;
      for (let r = 0; r <= R; r += R / 12) for (let k = 0; k < 14; k++) {
        const x = X + r * Math.cos(k * .449), y = Y + r * Math.sin(k * .449);
        if (x < 24 || x > w - 24) continue;
        const p = this.hit(x, y); if (!p) continue;
        const s = p[2] * 1.4 + this.normal(p)[2] - r / R; if (s > bs) { bs = s; best = p; } if (!r) break;
      }
      return best || [1, 0, .4];
    };
    const pos = this.tall
      ? { b: [[.6, .095], [.2, .225]], c: [[.72, .245], [.88, .025], [.44, .225]] }
      : { b: [[.64, .3], [.5, .62]], c: [[.79, .58], [.47, .17], [.9, .16]] };
    this.patches = pos.b.map(([x, y], i) => {
      return this.patch(at(x, y), 3, i ? 5 : 7, i ? 1.2 : .5);
    });
    this.pitsBase = pos.c.map(([x, y], i) => ({ o: at(x, y), r: [.27, .24, .25][i] }));
    this.view = { thick: .62, shift: 0, band: { pose: 1, thin: .62, split: 0, half: 1.4, pan: 0, y: 0, gone: 0 } };
    const wide = !this.tall, reach = Math.min(w / h, 1.65) * h / 2 / this.unit;   // very wide screens: keep the cells on the near bone
    this.split = {
      b: (wide ? [[-.74, .3, 6], [-.2, -.35, 5], [.56, .15, 6]] : [[-.6, .25, 5], [.42, -.3, 5]]).map(([x, y, cols]) => this.patch(this.seat(x * reach, y, .36), 3, cols, .5)),
      c: (wide ? [[-.5, -.4, .24, .9], [.2, .35, .25, 0], [.4, .5, .23, .85], [.68, -.35, .26, 0], [.93, 0, .24, 0]] : [[-.12, .3, .2, .9], [.2, .4, .2, 0], [.78, .1, .22, 0]]).map(([x, y, r, w0]) => ({ o: this.seat(x * reach, y), r, w0 }))
    };
    this.view.band.pose = 2;
    this.strand = [[12.6, .45, 3, 6, 1, .36], [15.2, -.5, 4, 5, .3, .3], [11.3, -.4, 2, 4, 1.2, .24], [9.2, .3, 2, 2, 1], [.75, .2, 2, 3, 1]].map(([x, y, rows, cols, turn, room]) => this.patch(this.seat(x, y, room), rows, cols, turn));
    this.strand.forEach(({ list }) => list.push(...list.splice(1).sort((a, b) => a.p[0] - b.p[0])));   // the middle block first (draw() measures from it), then row after row in the direction of travel
    this.view = keep;
  }
  front(x, y) { /* the front surface at x, y, or null where there is only a hole */
    let z = .75, s = 1;
    for (let i = 0; i < 24 && s > .006 && z > -.3; i++) z -= (s = this.sdf([x, y, z])) * .8;
    return s > .02 ? null : [x, y, z];
  }
  seat(X, Y, room = .16) { /* the spot nearest X, Y with solid bone facing the viewer all around it; room: half the width it needs */
    let best = [X, Y, .3], bs = -1e9;
    for (let r = 0; r <= .75; r += .15) for (let k = 0; k < (r ? 10 : 1); k++) {
      const x = X + r * Math.cos(k * .628), y = Y + r * Math.sin(k * .628), p = this.front(x, y); if (!p) continue;
      let v = p[2] + 2 * this.normal(p)[2] - r;
      for (const [i, j] of [[room, 0], [-room, 0], [0, .16], [0, -.16]]) { const q = this.front(x + i, y + j); v += q ? this.normal(q)[2] - 2 * Math.abs(q[2] - p[2]) : -1.5; }
      if (v > bs) { bs = v; best = p; }
    }
    return best;
  }
  patch(o, rows, cols, turn) { /* a sheet of builder blocks lying on the surface */
    const n = this.normal(o), t = unit(cross(n, [Math.sin(turn), Math.cos(turn), .01])), b = cross(n, t), list = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
      list.push({ p: add(add(o, t, (c - (cols - 1) / 2) * .135 + (r % 2) * .06), b, (r - (rows - 1) / 2) * .125), t, order: Math.hypot(c - (cols - 1) / 2, r - (rows - 1) / 2) + (r * 7 + c * 3) % 5 * .12, r: .073 + .004 * Math.sin(c * 3 + r * 5) });
    return { o, list: list.sort((a, b) => a.order - b.order) };
  }

  snap(p) { for (let i = 0; i < 4; i++) p = add(p, this.normal(p), -this.sdf(p) * .85); return p; }

  /* time one heavy picture on this computer, then pick the sharpness that keeps motion smooth */
  tune(max) {
    const { gl } = this, px = new Uint8Array(4), keep = this.view, time = () => { const t = performance.now(); this.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    this.scale = .5; this.view = { thick: .8, shift: 0, B: .38, C: .7 };
    time(); const ms = Math.max(1, Math.min(time(), time()));
    this.scale = this.best = clamp(.5 * Math.sqrt(8 / ms), .32, max); this.view = keep;
  }

  /* ---------- draw ---------- */
  draw(quality = 1, slowly = false) { /* slowly: prepare a sharp picture off screen, strip by strip, with refine() */
    this.job = null; this.use(this.view.band ? this.view.band.pose : 0);
    const { gl, u, buf, view } = this; let k = 0, g = 0;
    buf.groups.fill(0); buf.cells.fill(0); buf.pits.fill(0);
    const put = (p, r, n, kind, t) => { buf.cells.set([...p, r], k * 4); buf.norms.set([...n, kind], k * 4); buf.tans.set([...t, 0], k * 4); k++; };
    const band = view.band, ready = band ? sm(.7, 1, band.open) : 1, onScreen = band ? ready > .05 : view.shift < 1.2, side = x => sm(band.split - .3, band.split + .3, x); /* side: 0 daily pulse, 1 constant signal */
    const sheets = band ? band.pose === 1 ? this.split.b : this.strand : this.patches, pits = band ? band.pose === 1 ? this.split.c : [] : this.pitsBase;
    this.anchor = {};
    sheets.forEach((pa, i) => {
      const from = k, n = pa.list.length, live = n * (!band ? clamp(view.B * 1.5 - i * .5, 0, 1) : band.pose === 1 ? 1 - .68 * side(pa.o[0]) : 1 - sm(band.reach * .5, band.reach, pa.o[0] - band.pan)) + (band ? .5 : 0) - (1 - ready) * n;
      if (band && Math.abs(pa.o[0] - band.pan) > band.reach + 1) return;
      let c = null;
      pa.list.forEach((m, j) => {
        const grow = onScreen ? sm(0, 1, live - j) : 0; if (grow < .05) return;
        const q = this.snap(m.p), nn = this.normal(q), d = dot(m.t, nn);
        const t = unit(add(m.t, nn, -d)), at = add(q, nn, .035 * grow);
        if (!c) c = at; put(at, m.r * grow, nn, 0, t);
      });
      if (c) { buf.groups.set([...c, .56], g * 4); if (!i) this.anchor.builders = this.project(c); }
      buf.span.set([from, k], g * 2); g++;
    });
    pits.forEach((q, i) => {
      const grow = !onScreen ? 0 : band ? ready * (q.w0 + (1 - q.w0) * side(q.o[0])) : sm(0, 1, view.C * 3.2 - i), from = k;
      if (grow > .05) {
        const o = this.snap(q.o), n = this.normal(o), r = q.r * grow, c = add(o, n, .06);
        buf.pits.set([...add(o, n, .05), r * 1.2], i * 4); put(c, r, n, 1, [1, 0, 0]);
        buf.groups.set([...c, r * 1.25], g * 4); if (!i) this.anchor.clearers = this.project(c);
      }
      buf.span.set([from, k], g * 2); g++;
    });
    const s = clamp(this.scale * quality, .3, 1.5), W = Math.round(this.w * s), H = Math.round(this.full * s);
    for (const n of ['cells', 'norms', 'tans', 'pits', 'groups']) gl.uniform4fv(u[n], buf[n]);
    gl.uniform2iv(u.span, buf.span);
    gl.uniform1f(u.thick, view.thick); gl.uniform1f(u.shift, view.shift); gl.uniform1f(u.fov, this.lens);
    gl.uniform2f(u.res, W, this.h * s); const off = this.offset(); gl.uniform2f(u.off, off[0], off[1] + 2 * (this.h - this.full) / this.h);
    gl.uniform1f(u.pan, band ? band.pan : 0); gl.uniform4f(u.band, band ? band.half : 0, band ? band.split : 0, band ? band.thin : 0, band ? band.gone : 0);
    gl.uniform1i(u.tall, this.tall ? 1 : 0); gl.uniform1i(u.steps, 110);
    if (slowly) {
      if (!this.tex) { this.tex = gl.createTexture(); this.fbo = gl.createFramebuffer(); }
      gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.job = { W, H, y: 0, rows: Math.max(8, Math.ceil(H * .7 * (this.scale / s) ** 2)) }; return;
    }
    this.size(W, H); gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  size(W, H) { if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } }
  refine() { /* one strip per frame, so the page never freezes; shown only when complete */
    const { gl, job } = this; if (!job) return;
    const { W, H, rows } = job;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, job.y, W, rows);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if ((job.y += rows) < H) return;
    this.size(W, H); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fbo); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    this.job = null;
  }
}
