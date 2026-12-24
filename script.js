const NAME = "شروق";
const QUESTIONS = [
  ["لو اليوم كله فاضي ليكي؟", ["بحر وهوا", "مسلسل وبطانية", "خروجة مع صحابي", "لفّة من غير خطة"]],
  ["الأكلة اللي متقوليلهاش لأ؟", ["كشري", "بيتزا", "محشي ماما", "أي حاجة فيها شوكولاتة"]],
  ["لما تزعلي بتحبي إيه؟", ["أتساب شوية", "حد يسمعني", "حد يضحكني", "حاجة حلوة وخلاص"]],
  ["ونفسك في إيه في 2027؟", ["راحة البال", "نجاح كبير", "سفرية حلوة", "أتعلم حاجة جديدة"]]
];
const $ = id => document.getElementById(id), m = $("m"), answers = [];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const rand = (a, b) => a + Math.random() * (b - a);

/* ───────── الصوت: موج وأنغام بصدى وصوت الألعاب ───────── */
const Sound = (() => {
  let ac, out, verb, muted = false, started = false;
  function init(){
    if (ac){ if (ac.state === "suspended") ac.resume(); return true; }
    try{
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain(); out.gain.value = muted ? 0 : .9; out.connect(ac.destination);
      verb = ac.createConvolver();
      const len = ac.sampleRate * 3.2, ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++){ const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      verb.buffer = ir; const wet = ac.createGain(); wet.gain.value = .55; verb.connect(wet).connect(out);
      return true;
    }catch(e){ return false; }
  }
  function tone(f, at = 0, vol = .1, dur = 2.2, type = "sine", attack = .012){
    if (!init()) return;
    const t = ac.currentTime + at, g = ac.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    g.connect(out); g.connect(verb);
    [[1, 1], [2.001, .22], [3.003, .07]].forEach(([mul, a]) => { const o = ac.createOscillator(), h = ac.createGain(); o.type = type; o.frequency.value = f * mul; h.gain.value = a; o.connect(h).connect(g); o.start(t); o.stop(t + dur); });
  }
  function noise(seconds){
    const b = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate), d = b.getChannelData(0);
    let last = 0; for (let i = 0; i < d.length; i++){ last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    const s = ac.createBufferSource(); s.buffer = b; return s;
  }
  function start(){
    if (started || !init()) return; started = true;
    // موج البحر
    const s = noise(6); s.loop = true;
    const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 520;
    const g = ac.createGain(); g.gain.value = .11;
    const lfo = ac.createOscillator(), depth = ac.createGain(); lfo.frequency.value = .11; depth.gain.value = .075;
    lfo.connect(depth).connect(g.gain); s.connect(f).connect(g).connect(out); s.start(); lfo.start();
    // كوردات هادية ولحن خفيف
    const chords = [[130.8,196,329.6,493.9],[110,164.8,261.6,392],[87.3,174.6,261.6,329.6],[98,196,293.7,440]];
    const melody = [659.3,784,987.8,880,659.3,523.3,587.3,659.3,880,784,659.3,587.3];
    let c = 0, n = 0;
    const bar = () => {
      if (document.hidden) return;
      chords[c++ % 4].forEach(f => tone(f, 0, .022, 6, "sine", 1.6));
      [0.4, 1.9, 3.4].forEach(at => tone(melody[n++ % melody.length], at, .028, 2.6));
    };
    bar(); setInterval(bar, 4800);
  }
  function boom(){
    if (!ac || muted) return;
    const t = ac.currentTime + .12, s = noise(1.8), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = "lowpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(70, t + 1.4);
    g.gain.setValueAtTime(.45, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.6);
    s.connect(f).connect(g); g.connect(out); g.connect(verb); s.start(t);
    for (let i = 0; i < 22; i++) tone(rand(2200, 5200), rand(.3, 1.3), .006, .08);
  }
  function toggle(){ muted = !muted; if (out) out.gain.value = muted ? 0 : .9; return muted; }
  return {start, tone, boom, toggle};
})();
const icon = off => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z"/>${off ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>'}</svg>`;
function soundOn(){ Sound.start(); const b = $("mute"); if (b.hidden){ b.hidden = false; b.innerHTML = icon(false); b.onclick = () => b.innerHTML = icon(Sound.toggle()); } }

/* ───────── محرك الرسم (WebGL) ───────── */
let goal = 0, rise = 0, H0 = .36, H0goal = .36, flash = [0, 0, 0], veil = 0;
let W = innerWidth, H = innerHeight;
const glc = $("gl");
const gl = glc.getContext("webgl", {antialias:false, alpha:false, powerPreference:"high-performance"});
const quadVS = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
const sceneFS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 R;uniform float T,K,H0;uniform vec3 FL;uniform sampler2D FX,BL;varying vec2 v;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 sunD(){return normalize(vec3(0.,-.075+.175*K,1.4));}
vec3 moonD(){return normalize(vec3(.135,.43,1.4));}
vec3 sky(vec3 d,float detail){
  float y=max(d.y,0.),day=smoothstep(.02,.75,K),night=1.-smoothstep(.12,.55,K);
  vec3 S=sunD(),M=moonD();float mu=max(dot(d,S),0.);
  vec3 c=mix(vec3(.038,.066,.135),vec3(.003,.006,.022),pow(y,.45));
  vec3 hor=mix(vec3(.2,.035,.075),vec3(.78,.22,.05),smoothstep(.35,.95,K));
  hor=mix(hor*vec3(.55,.5,.85),hor,pow(mu,3.));
  vec3 dawn=mix(hor,vec3(.13,.04,.13),smoothstep(0.,.17,y));
  dawn=mix(dawn,vec3(.01,.022,.085),smoothstep(.1,.46,y));
  c=mix(c,dawn,day);
  float up=smoothstep(.12,.55,K);
  c+=vec3(1.,.5,.2)*(pow(mu,10.)*.18+pow(mu,90.)*.45+pow(mu,900.)*1.1)*up;
  if(night>0.&&detail>.5){
    vec2 q=d.xy/d.z*230.;vec2 id=floor(q);float r=h(id);
    if(r>.965){vec2 o=vec2(h(id+7.),h(id+19.))*.6+.2;float s=smoothstep(.2+(r-.965)*5.,0.,length(fract(q)-o));
      c+=mix(vec3(.65,.75,1.),vec3(1.,.86,.7),h(id+3.))*s*(.45+.55*sin(T*(1.+2.*h(id+5.))+r*90.))*night*smoothstep(.01,.12,y)*(.5+r*r*r*.6)*1.5;}
    vec2 g=d.xy/d.z;float band=exp(-pow((g.y-.34-g.x*.9)*6.,2.));
    float neb=fbm(g*9.)*fbm(g*23.+4.);
    c+=(vec3(.09,.1,.19)*neb*.8+vec3(.03,.01,.03)*fbm(g*5.+9.)*.4)*band*night;
    c+=vec3(.5,.55,.7)*step(.992,h(floor(g*520.)))*band*neb*2.*night;
  }
  float md=length(d/d.z*1.4-M/M.z*1.4);
  if(night>0.){
    float disk=smoothstep(.033,.0305,md);
    vec2 mp=(d.xy/d.z-M.xy/M.z)*1.4/.032;
    float shade=sqrt(max(0.,1.-dot(mp,mp)));
    float maria=fbm(mp*2.3+11.);
    vec3 moon=vec3(1.,.96,.88)*(.45+.55*shade)*(1.05-.55*smoothstep(.42,.68,maria))*(.9+.2*n(mp*14.));
    c=mix(c,moon,disk*night);
    c+=vec3(.35,.45,.7)*(exp(-md*22.)*.22+exp(-md*5.)*.07)*night*(1.-disk);
  }
  float sd=length(d.xy/d.z-S.xy/S.z)*1.4;
  c+=vec3(9.,6.2,3.1)*smoothstep(.047,.040,sd)*up;
  if(detail>.3){
    vec2 cp=vec2(d.x*2.2,1.)/(d.y+.11);cp=cp*vec2(1.3,.9)+vec2(T*.008,3.);
    float den=fbm(cp+fbm(cp*1.7)*.7);
    float cov=smoothstep(.47,.82,den)*smoothstep(.004,.05,y)*(1.-smoothstep(.17,.42,y));
    float rim=clamp((den-fbm(cp+vec2(-d.x*.6,.28)+fbm(cp*1.7)*.7))*3.5,0.,1.);
    vec3 cdark=mix(vec3(.012,.018,.045),vec3(.055,.018,.065),day);
    vec3 clit=mix(vec3(.075,.1,.18),vec3(.95,.22,.12),day);
    vec3 cc=mix(cdark,clit,clamp(rim*.8+pow(mu,6.)*.55*up,0.,1.));
    c=mix(c,cc,cov*.88);
  }
  float x=d.x/d.z*1.4;
  float ridge=(.006+.05*fbm(vec2(x*7.+2.,1.)))*smoothstep(.07,.26,abs(x+.02))*(x<0.?1.:.6)-.004;
  float land=smoothstep(ridge+.0015,ridge-.0015,d.y/d.z*1.4);
  c=mix(c,mix(vec3(.006,.009,.022),vec3(.075,.032,.07),day),land);
  return c;
}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 px=v*R;float x=(px.x-.5*R.x)/R.y,y=v.y-H0;
  vec3 d=normalize(vec3(x,y,1.4)),c;
  if(y>0.){c=sky(d,1.);}
  else{
    float t=1./max(-d.y,.0012);vec2 p=d.xz*t;
    float foot=t*t/(R.y*1.1);
    vec2 g=vec2(0.);float L=2.6,a=.075,ang=1.35;
    for(int i=0;i<9;i++){
      vec2 k=vec2(cos(ang),sin(ang));float f=6.2831/L;
      float fade=1.-smoothstep(L*.12,L*.6,foot);
      float ph=dot(k,p)*f+T*sqrt(f)*1.25+n(p*.6/L+float(i))*3.;
      g+=k*a*cos(ph)*fade;
      L*=.71;a*=.9;ang+=2.39+.4*sin(float(i));
    }
    float nf=1.-smoothstep(.05,.5,foot);
    g+=(vec2(n(p*5.+T*.7),n(p*5.+31.-T*.6))-.5)*.14*nf;
    vec3 N=normalize(vec3(-g.x,1.,-g.y));
    vec3 r=reflect(d,N);r.y=abs(r.y)+.004;r=normalize(r);
    float fr=.025+.975*pow(1.-clamp(dot(N,-d),0.,1.),5.);
    vec3 deep=mix(vec3(.002,.008,.02),vec3(.018,.022,.05),smoothstep(0.,.8,K));
    c=mix(deep,sky(r,.4),clamp(fr*1.15,0.,1.));
    float far=smoothstep(3.,60.,t);
    float S=max(dot(r,sunD()),0.),Mn=max(dot(r,moonD()),0.);
    float sp=.55+.9*n(p*14.+T*2.);
    c+=vec3(1.6,.82,.34)*(pow(S,mix(500.,90.,far))*2.2*sp+pow(S,30.)*.12)*smoothstep(.25,.7,K);
    c+=vec3(.5,.62,.9)*(pow(Mn,mix(260.,50.,far))*1.1*sp+pow(Mn,18.)*.04)*(1.-smoothstep(.15,.6,K));
    c=mix(c,sky(normalize(vec3(d.x,.004,d.z)),0.),smoothstep(25.,420.,t)*.85);
  }
  c=aces(c*1.05);
  c=pow(c,vec3(.4545));
  if(y<0.){
    float depth=-y;
    float w=(n(vec2(x*38./(depth+.12),y*26./(depth+.06)+T*2.2))-.5)+(n(vec2(x*14.,y*90./(depth+.2)-T*1.4))-.5);
    vec2 m=vec2(v.x+w*.022*(.3+depth*3.),2.*H0-v.y+w*.03*(.2+depth));
    if(m.y<1.){
      vec3 rf=texture2D(BL,m).rgb*1.1+texture2D(BL,m+vec2(0.,.028)).rgb*.8+texture2D(BL,m-vec2(0.,.028)).rgb*.8+texture2D(FX,m).rgb*.45;
      c+=rf*(.55+.45*smoothstep(.6,0.,depth));
    }
    c+=FL*(.05+.12*max(0.,w))*smoothstep(.45,0.,depth);
  } else c+=FL*.045*smoothstep(.7,.1,y);
  c+=(h(px+fract(T))-.5)/160.;
  gl_FragColor=vec4(c,1.);
}`;
const compFS = `precision mediump float;uniform sampler2D SC,FX,BL;uniform float T,V;uniform vec2 R;varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec3 c=texture2D(SC,v).rgb;
  c*=1.-V*.42*smoothstep(.52,.95,v.y);
  c*=1.-V*.26*exp(-pow((v.y-.57)*8.,2.));
  vec3 f=texture2D(FX,v).rgb,b=texture2D(BL,v).rgb;
  c=c+(f*.9+b*.85)*(1.-c*.5);
  vec2 q=v-.5;c*=1.-dot(q,q)*.55;
  c+=(h(v*R+fract(T))-.5)*.028;
  gl_FragColor=vec4(c,1.);
}`;
const blurFS = `precision mediump float;uniform sampler2D S;uniform vec2 D;varying vec2 v;
void main(){vec3 c=texture2D(S,v).rgb*.227;
c+=(texture2D(S,v+D*1.385).rgb+texture2D(S,v-D*1.385).rgb)*.316;
c+=(texture2D(S,v+D*3.23).rgb+texture2D(S,v-D*3.23).rgb)*.070;gl_FragColor=vec4(c,1.);}`;
const ptVS = `attribute vec2 p;attribute vec4 col;attribute vec2 s;uniform vec2 R;uniform float S;varying vec4 C;varying float kind;
void main(){C=col;kind=s.y;gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0.,1.);gl_PointSize=s.x*S;}`;
const ptFS = `precision mediump float;varying vec4 C;varying float kind;
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  if(kind<.5){float d=length(q);float a=exp(-d*d*9.)+.22*exp(-d*d*2.4);a*=smoothstep(1.,.7,d);gl_FragColor=vec4(C.rgb*a*C.a+vec3(exp(-d*d*40.))*.35*C.a,1.);return;}
  /* فانوس ورق */
  float y=q.y*1.25+.1;
  float w=.34+.2*smoothstep(.75,-.55,y);w*=sqrt(clamp((y+.86)/.3,0.,1.));
  float body=smoothstep(w,w-.05,abs(q.x))*smoothstep(.66,.62,y)*step(-.86,y);
  float nx=abs(q.x)/max(w,.01);
  float glow=mix(.35,1.,smoothstep(-.9,.65,y))*(1.-.45*nx*nx);
  float rib=1.-.14*smoothstep(.7,1.,abs(sin(asin(clamp(q.x/max(w,.01),-1.,1.))*4.)));
  vec3 paper=mix(vec3(.85,.24,.05),vec3(1.,.72,.3),glow*glow)*glow*rib;
  float flame=exp(-dot(vec2(q.x*7.,(y-.56)*9.),vec2(q.x*7.,(y-.56)*9.)));
  float halo=exp(-dot(q,q)*3.2)*.2*(1.-body)*smoothstep(1.,.6,length(q));
  gl_FragColor=vec4((paper*body+vec3(1.,.95,.7)*flame+vec3(1.,.45,.12)*halo)*C.a,1.);
}`;

let prog = {}, quad, pbuf, targets = {}, DPR = 1, quality = 1;
const MAXP = 24000, data = new Float32Array(MAXP * 8); let np = 0;
function compile(vs, fs){
  const p = gl.createProgram();
  [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++){ const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
  return {p, u};
}
function target(w, h){
  const tex = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return {tex, fb, w, h};
}
function resizeGL(){
  if (!gl) return;
  DPR = Math.min(devicePixelRatio || 1, 2);
  glc.width = Math.round(W * DPR); glc.height = Math.round(H * DPR);
  Object.values(targets).forEach(t => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); });
  const s = Math.min(DPR, 1.35) * quality, bw = Math.max(64, Math.round(W / 3)), bh = Math.max(64, Math.round(H / 3));
  targets = {scene: target(Math.round(W * s), Math.round(H * s)), fx: target(glc.width, glc.height), a: target(bw, bh), b: target(bw, bh)};
}
let ok = false;
if (gl) try{
  prog = {scene: compile(quadVS, sceneFS), comp: compile(quadVS, compFS), blur: compile(quadVS, blurFS), pt: compile(ptVS, ptFS)};
  quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  pbuf = gl.createBuffer(); ok = true;
}catch(e){ console.error(e); }
if (!ok) glc.style.background = "linear-gradient(#070b26,#2b2158 45%,#c0576a 66%,#ffb36a 70%,#1a1a3a 71%,#050818)";

function pass(pr, tgt, texs){
  gl.useProgram(pr.p);
  gl.bindFramebuffer(gl.FRAMEBUFFER, tgt ? tgt.fb : null);
  gl.viewport(0, 0, tgt ? tgt.w : glc.width, tgt ? tgt.h : glc.height);
  Object.entries(texs).forEach(([name, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.uniform1i(pr.u[name], i); });
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  const a = gl.getAttribLocation(pr.p, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
}
const flat = () => { gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); };
function dot(x, y, size, r, g, b, a, kind = 0){
  if (np >= MAXP) return; const i = np++ * 8;
  data[i] = x; data[i+1] = y; data[i+2] = r; data[i+3] = g; data[i+4] = b; data[i+5] = a; data[i+6] = size; data[i+7] = kind;
}
function render(T){
  if (!ok) return;
  // 1) طبقة النور (الاسم والألعاب والفوانيس)
  const P = prog.pt; gl.useProgram(P.p);
  gl.bindFramebuffer(gl.FRAMEBUFFER, targets.fx.fb); gl.viewport(0, 0, targets.fx.w, targets.fx.h);
  gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  gl.uniform2f(P.u.R, W, H); gl.uniform1f(P.u.S, DPR);
  gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, np * 8), gl.DYNAMIC_DRAW);
  [["p", 2, 0], ["col", 4, 8], ["s", 2, 24]].forEach(([n, c, off]) => { const a = gl.getAttribLocation(P.p, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, c, gl.FLOAT, false, 32, off); });
  gl.drawArrays(gl.POINTS, 0, np);
  ["p", "col", "s"].forEach(n => gl.disableVertexAttribArray(gl.getAttribLocation(P.p, n)));
  gl.disable(gl.BLEND);
  // 2) التوهج
  const B = prog.blur;
  pass(B, targets.a, {S: targets.fx}); gl.uniform2f(B.u.D, 1 / targets.a.w, 0); flat();
  pass(B, targets.b, {S: targets.a}); gl.uniform2f(B.u.D, 0, 1 / targets.a.h); flat();
  pass(B, targets.a, {S: targets.b}); gl.uniform2f(B.u.D, 2 / targets.a.w, 0); flat();
  pass(B, targets.b, {S: targets.a}); gl.uniform2f(B.u.D, 0, 2 / targets.a.h); flat();
  // 3) السما والبحر
  const S = prog.scene; pass(S, targets.scene, {FX: targets.fx, BL: targets.b});
  gl.uniform2f(S.u.R, targets.scene.w, targets.scene.h); gl.uniform1f(S.u.T, T % 900); gl.uniform1f(S.u.K, rise); gl.uniform1f(S.u.H0, H0); gl.uniform3fv(S.u.FL, flash); flat();
  // 4) التجميع
  const C = prog.comp; pass(C, null, {SC: targets.scene, FX: targets.fx, BL: targets.b});
  gl.uniform2f(C.u.R, glc.width, glc.height); gl.uniform1f(C.u.T, T % 10); gl.uniform1f(C.u.V, veil); flat();
}

/* ───────── الألعاب النارية ───────── */
const PALETTE = [[1,.72,.3],[1,.35,.55],[.55,.7,1],[1,.9,.75],[.75,.45,1],[1,.5,.2]];
let shells = [], sparks = [], lanterns = [];
function launch(tx, ty){
  const color = PALETTE[Math.random() * PALETTE.length | 0];
  shells.push({x: tx + rand(-30, 30), y: H * (1 - H0), tx, ty, t: 0, sx: 0, color, trail: []});
  shells[shells.length - 1].sx = shells[shells.length - 1].x;
}
function explode(s){
  const style = Math.random(), count = 120, scale = Math.min(1.25, W / 390);
  const second = PALETTE[Math.random() * PALETTE.length | 0];
  for (let i = 0; i < count; i++){
    const z = rand(-1, 1), a = rand(0, 6.283), r = Math.sqrt(1 - z * z);
    const speed = (style < .3 ? 3.6 : rand(2.4, 3.9)) * scale;
    sparks.push({x: s.tx, y: s.ty, vx: Math.cos(a) * r * speed, vy: Math.sin(a) * r * speed, life: 1, decay: rand(.008, .014) * (style > .7 ? .65 : 1),
      color: style < .3 && i % 2 ? second : (style > .7 ? PALETTE[0] : s.color), trail: [], willow: style > .7});
  }
  flash = s.color.map(c => c * .8); Sound.boom();
}
function fireworks(dt){
  shells = shells.filter(s => {
    s.t += dt / 62; const e = 1 - Math.pow(1 - Math.min(1, s.t), 2.2);
    const y = s.y + (s.ty - s.y) * e, x = s.sx + (s.tx - s.sx) * e;
    s.trail.unshift([x, y]); if (s.trail.length > 12) s.trail.pop();
    s.trail.forEach(([px, py], i) => dot(px + rand(-.6, .6), py, 7 - i * .4, 1, .75, .45, (1 - i / 12) * .9));
    if (s.t >= 1){ explode(s); return false; } return true;
  });
  sparks = sparks.filter(p => {
    p.trail.unshift(p.x, p.y); if (p.trail.length > (p.willow ? 16 : 10)) p.trail.length -= 2;
    const drag = Math.pow(.963, dt);
    p.vx *= drag; p.vy = p.vy * drag + (p.willow ? .032 : .024) * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.decay * dt;
    if (p.life <= 0) return false;
    const tw = p.life < .4 ? (Math.random() < .5 ? 1.6 : .25) : 1, heat = Math.max(0, p.life - .78) * 4;
    const [r, g, b] = p.color.map(c => c + (1 - c) * heat);
    dot(p.x, p.y, 6.5, r, g, b, Math.min(1, p.life * 1.7) * tw * .75);
    let px = p.x, py = p.y;
    for (let i = 0; i < p.trail.length; i += 2){
      const fade = Math.min(1, p.life * 1.5) * (1 - i / p.trail.length) * .24;
      dot((px + p.trail[i]) / 2, (py + p.trail[i+1]) / 2, 3.6, r, g, b, fade);
      px = p.trail[i]; py = p.trail[i+1];
      dot(px, py, 3.6, r, g, b, fade);
    }
    return true;
  });
  flash = flash.map(c => c * Math.pow(.93, dt));
}

/* ───────── فوانيس الأمنيات ───────── */
function lantern(x, y, size, speed){ lanterns.push({x, y, size, speed, phase: rand(0, 6.3), age: 0}); }
function floatLanterns(dt, T){
  lanterns = lanterns.filter(l => {
    l.age += dt; l.y -= l.speed * dt; l.x += Math.sin(T * .5 + l.phase) * .18 * dt;
    const far = Math.max(.35, 1 - l.age / 2600);
    const a = Math.min(1, l.age / 70) * (.88 + .12 * Math.sin(T * 9 + l.phase));
    dot(l.x, l.y, l.size * far, 1, .6, .25, a, 1);
    return l.y > -l.size;
  });
}

/* ───────── الكتابة بالنور ───────── */
let glyphs = [], shape = -1;
const finger = {x: -999, y: -999};
function form(which){
  shape = which;
  const o = document.createElement("canvas"); o.width = W; o.height = H;
  const g = o.getContext("2d", {willReadFrequently: true});
  const cx = W / 2, cy = H * .175;
  g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl"; g.fillStyle = g.strokeStyle = "#fff";
  if (which < 2){
    const text = which ? "2027" : NAME;
    let fs = Math.min(W * .4, H * .2, 230); g.font = `700 ${fs}px 'Aref Ruqaa', serif`;
    g.fillText(text, cx, cy);
  } else {
    const R = Math.min(W * .34, H * .14);
    g.lineWidth = 4; g.lineCap = "round";
    g.beginPath(); g.arc(cx, cy + R * .35, R * .5, Math.PI, 0); g.fill();
    for (let k = 0; k <= 8; k++){ const a = Math.PI + k * Math.PI / 8, len = k % 2 ? .82 : 1; g.beginPath(); g.moveTo(cx + Math.cos(a) * R * .64, cy + R * .35 + Math.sin(a) * R * .64); g.lineTo(cx + Math.cos(a) * R * len, cy + R * .35 + Math.sin(a) * R * len); g.stroke(); }
    g.fillRect(cx - R, cy + R * .45, R * 2, 3); g.fillRect(cx - R * .6, cy + R * .62, R * 1.2, 3);
  }
  const d = g.getImageData(0, 0, W, Math.round(H * .4)).data, pts = [], h = d.length / 4 / W;
  const step = 2.15;
  for (let y = 0; y < h; y += step) for (let x = 0; x < W; x += step){
    const px = x | 0, py = y | 0; if (d[(py * W + px) * 4 + 3] > 140) pts.push([x + rand(-.5, .5), y + rand(-.5, .5)]);
  }
  pts.sort(() => Math.random() - .5);
  const old = glyphs;
  glyphs = pts.slice(0, 6500).map(([tx, ty], i) => {
    const p = old[i % (old.length || 1)];
    return {x: p ? p.x : rand(0, W), y: p ? p.y : H * (1 - H0), tx, ty, vx: rand(-3, 3), vy: rand(-4, 1), k: rand(.014, .032), ph: rand(0, 6.3)};
  });
}
function writeName(dt, T){
  glyphs.forEach(n => {
    n.vx += (n.tx - n.x) * n.k * dt; n.vy += (n.ty - n.y) * n.k * dt;
    const damp = Math.pow(.8, dt); n.vx *= damp; n.vy *= damp;
    const dx = n.x - finger.x, dy = n.y - finger.y, d = Math.hypot(dx, dy);
    if (d < 70 && d > .1){ n.vx += dx / d * 2.6; n.vy += dy / d * 2.6; }
    n.x += n.vx * dt; n.y += n.vy * dt;
    const tw = .72 + .28 * Math.sin(T * 3 + n.ph);
    dot(n.x + Math.sin(T * 1.3 + n.ph) * .25, n.y, 4.6, 1, .76, .4, tw * .72);
  });
}

/* ───────── باقة الورد ───────── */
let bouquet = null;
if (window.THREE && $("r")) try{
  const T3 = THREE, R = new T3.WebGLRenderer({canvas: $("r"), alpha: true, antialias: true});
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  R.outputEncoding = T3.sRGBEncoding; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = 1.0; R.setClearColor(0x000000, 0);
  const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(24, 1, .1, 200); cam.position.z = 40;
  scene.add(new T3.HemisphereLight(0x9a86c8, 0x14060c, .42));
  const key = new T3.DirectionalLight(0xffd9c0, .95); key.position.set(-5, 8, 9); scene.add(key);
  const rim = new T3.DirectionalLight(0xff9a55, .9); rim.position.set(2, 5, -8); scene.add(rim);
  const cool = new T3.DirectionalLight(0x6f7cff, .45); cool.position.set(8, 0, 3); scene.add(cool);
  // ملمس البتلة: عروق رفيعة
  const tex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
    g.fillStyle = "#e4e4e4"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 150; i++){ const x = rand(-.5, .5); g.strokeStyle = Math.random() < .5 ? `rgba(255,255,255,${rand(.1,.35)})` : `rgba(90,90,90,${rand(.05,.2)})`; g.lineWidth = rand(.4, 1.4); g.beginPath(); g.moveTo(128 + x * 20, 256); g.quadraticCurveTo(128 + x * 180, 150, 128 + x * 340 + rand(-8, 8), rand(0, 60)); g.stroke(); }
    for (let i = 0; i < 2600; i++){ g.fillStyle = `rgba(${Math.random() < .5 ? "255,255,255" : "60,60,60"},.09)`; g.fillRect(rand(0,256), rand(0,256), 1.5, 1.5); }
    return new T3.CanvasTexture(c);
  })();
  function velvet(params, amount){
    const m = new T3.MeshStandardMaterial(params);
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <dithering_fragment>",
      `#include <dithering_fragment>
      float fz=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.5);
      gl_FragColor.rgb+=diffuseColor.rgb*fz*${amount.toFixed(2)};`); };
    return m;
  }
  const petalMat = velvet({vertexColors: true, map: tex, bumpMap: tex, bumpScale: .012, side: T3.DoubleSide, roughness: .66}, .5);
  // بتلة ملفوفة حوالين محور الوردة، وحرفها متني لبرّه
  function petal(f){
    const g = new T3.PlaneGeometry(1, 1, 22, 18), p = g.attributes.position, uv = g.attributes.uv, col = [], c = new T3.Color();
    const span = 4.6 - 3.0 * Math.pow(f, .6), R0 = .07 + .8 * Math.pow(f, 1.1), tall = 1.12 + .08 * Math.sin(f * 3.14) - .22 * f;
    const open = Math.pow(f, 2.2), wob = rand(0, 6);
    for (let i = 0; i < p.count; i++){
      const u = uv.getX(i) * 2 - 1, v = uv.getY(i);
      const width = .22 + .78 * Math.sin(Math.min(1, v * .95) * 1.75);
      const top = 1 - .2 * Math.pow(Math.abs(u), 3) - .035 * Math.exp(-u * u * 40);
      const vv = v * top, lip = Math.pow(Math.max(0, (vv - .62) / .38), 2);
      const th = u * span / 2 * width;
      const r = R0 * Math.pow(Math.sin(Math.min(1, vv * 1.1) * 1.45), .75) * (1 - .55 * (1 - f) * (1 - f) * vv * vv)
        + lip * (.04 + .5 * open) + open * vv * vv * .42 + .07 * u * u * f * vv
        + .022 * Math.sin(u * 7 + wob) * vv * f;
      const y = tall * vv * (1 - .42 * open) - lip * open * .3 + .025 * Math.sin(u * 4 + wob) * vv;
      p.setXYZ(i, Math.sin(th) * r, y, Math.cos(th) * r);
      const edge = Math.pow(vv, 9);
      c.setHSL(.968 + .008 * Math.sin(wob), .88, .022 + .05 * vv + .045 * f * vv + .17 * edge); c.convertSRGBToLinear();
      c.multiplyScalar(2.6); col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new T3.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }
  function leafGeo(){
    const g = new T3.PlaneGeometry(1, 1, 8, 28), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++){
      const u = uv.getX(i) * 2 - 1, v = uv.getY(i);
      const half = .55 * Math.pow(Math.sin(Math.PI * Math.min(1, v * .96 + .02)), .8) * (1 - .25 * v) * (1 + .09 * Math.abs(Math.sin(v * 52)));
      p.setXYZ(i, u * half, v * 2.1, Math.abs(u) * .2 - .5 * v * v + .025 * Math.sin(v * 40) * Math.abs(u));
    }
    g.computeVertexNormals(); return g;
  }
  const leafMat = velvet({color: 0x1d3a22, map: tex, bumpMap: tex, bumpScale: .03, side: T3.DoubleSide, roughness: .55}, .5);
  const stemMat = new T3.MeshStandardMaterial({color: 0x24401f, roughness: .7});
  const lg = leafGeo(), heads = [0, 1, 2].map(() => {
    const head = new T3.Group();
    for (let i = 0; i < 30; i++){
      const f = i / 29, mesh = new T3.Mesh(petal(f), petalMat);
      mesh.rotation.y = i * 2.39996; mesh.position.y = -.1 * f; head.add(mesh);
    }
    for (let i = 0; i < 5; i++){ const h = new T3.Group(), s = new T3.Mesh(lg, leafMat); s.scale.set(.28, .48, .4); s.rotation.x = 1.85; h.rotation.y = i * 1.2566; h.position.y = -.02; h.add(s); head.add(h); }
    return head;
  });
  const group = new T3.Group(); scene.add(group);
  // مكان كل وردة: x, y, z, حجم
  const spots = [[0,3.5,.0,1.5],[-2.05,2.9,.3,1.38],[2.05,2.95,.2,1.4],[-1.1,1.7,1.7,1.45],[1.15,1.65,1.8,1.42],[-3.3,1.35,.2,1.2],[3.3,1.4,.1,1.22],[0,1.0,2.8,1.3],[-1.1,3.9,-1.2,1.2],[1.2,4.0,-1.1,1.18],[-2.55,.5,1.6,1.12],[2.55,.5,1.6,1.14]];
  const base = new T3.Vector3(0, -3.6, 0), upv = new T3.Vector3(0, 1, 0);
  const flowers = spots.map(([x, y, z, s], i) => {
    const f = new T3.Group(), pos = new T3.Vector3(x, y, z), top = heads[i % 3].clone(), tint = [1, .72, 1.25, .86][i % 4];
    if (tint !== 1){ const mt = petalMat.clone(); mt.onBeforeCompile = petalMat.onBeforeCompile; mt.color.setRGB(tint, tint, tint * 1.05); top.children.forEach(c => { if (c.material === petalMat) c.material = mt; }); }
    top.scale.setScalar(s); top.position.copy(pos);
    top.quaternion.setFromUnitVectors(upv, new T3.Vector3(x * .15, .58, .8 + z * .05).normalize()); top.rotateY(i * 1.7);
    const curve = new T3.QuadraticBezierCurve3(base, new T3.Vector3(x * .22, y - 1.8, z * .5), pos);
    f.add(top, new T3.Mesh(new T3.TubeGeometry(curve, 20, .085, 8), stemMat));
    f.userData.i = i; group.add(f); return f;
  });
  for (let i = 0; i < 20; i++){
    const h = new T3.Group(), l = new T3.Mesh(lg, leafMat), a = i / 20 * 6.283;
    h.position.set(Math.cos(a) * rand(.7, 2.2), rand(-.6, 1.6), Math.sin(a) * 1.1 - .2);
    h.rotation.set(Math.sin(a) * .9, 0, -Math.cos(a) * 1.15); l.scale.setScalar(rand(.85, 1.25)); h.add(l); group.add(h);
  }
  // ورق اللف والشريطة
  const wrap = new T3.CylinderGeometry(2.7, .62, 5.4, 56, 8, true), wp = wrap.attributes.position;
  for (let i = 0; i < wp.count; i++){
    const x = wp.getX(i), y = wp.getY(i), z = wp.getZ(i), a = Math.atan2(x, z), t = y / 5.4 + .5;
    const k = 1 + .085 * Math.sin(a * 9 + y) * t + .03 * Math.sin(a * 23);
    wp.setXYZ(i, x * k, y + t * t * t * (Math.pow(Math.sin(a * 2.5), 2) * 1.0 - Math.max(0, Math.cos(a)) * 1.35), z * k * .72);
  }
  wrap.computeVertexNormals();
  const paper = new T3.Mesh(wrap, velvet({color: 0x1b1426, side: T3.DoubleSide, roughness: .72, bumpMap: tex, bumpScale: .05}, 2.2));
  paper.position.set(0, -2.2, .5); group.add(paper);
  const silk = new T3.MeshStandardMaterial({color: 0xc99a55, metalness: .65, roughness: .34, side: T3.DoubleSide});
  const band = new T3.Mesh(new T3.TorusGeometry(1.06, .11, 8, 60), silk); band.rotation.x = Math.PI / 2; band.scale.set(1, .74, 2.2); band.position.set(0, -3.55, .5); group.add(band);
  [[-1, 0], [1, 0]].forEach(([s]) => {
    const loop = new T3.Mesh(new T3.TorusGeometry(.55, .09, 8, 40), silk); loop.scale.set(1, .55, 2.4); loop.position.set(s * .55, -3.55, 1.45); loop.rotation.z = s * .35; group.add(loop);
    const tail = new T3.Mesh(new T3.TubeGeometry(new T3.QuadraticBezierCurve3(new T3.Vector3(0, -3.55, 1.45), new T3.Vector3(s * .9, -4.2, 1.7), new T3.Vector3(s * .8, -5.6, 1.4)), 20, .12, 6), silk); group.add(tail);
  });
  // بتلات بتقع
  const fallMat = petalMat.clone(); fallMat.onBeforeCompile = petalMat.onBeforeCompile; fallMat.emissive.setHex(0x4a0612); const fallGeo = petal(.95); fallGeo.translate(0, -.4, -.6);
  const falling = Array.from({length: calm ? 0 : 8}, () => { const p = new T3.Mesh(fallGeo, fallMat); p.userData = {x: rand(-1, 1), y: rand(0, 1), s: rand(.09, .16), v: rand(.0006, .0016), r: rand(0, 6)}; p.visible = false; scene.add(p); return p; });
  let w = 0, h = 0, grow = 0, shown = false, px = 0;
  R.clear();
  bouquet = (t, dt, on) => {
    if (!on){ if (shown){ R.clear(); shown = false; grow = 0; } return; }
    shown = true;
    if (w !== W || h !== H){ w = W; h = H; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const viewH = 2 * cam.position.z * Math.tan(cam.fov * Math.PI / 360), viewW = viewH * cam.aspect;
    const s = Math.min(viewW * .94 / 9.4, viewH * .265 / 9);
    grow = Math.min(1, grow + .006 * dt); const g = 1 - Math.pow(1 - grow, 3);
    px += ((finger.x > 0 ? (finger.x / W - .5) : 0) - px) * .04;
    group.scale.setScalar(s);
    group.position.set(0, -viewH / 2 + 4.0 * s - (1 - g) * viewH * .45, 0);
    group.rotation.y = Math.sin(t * .35) * .1 + px * .45;
    group.rotation.x = .08;
    flowers.forEach(f => { const i = f.userData.i; f.rotation.z = Math.sin(t * .8 + i) * .008; const o = Math.max(0, Math.min(1, grow * 2.2 - i * .06)); f.scale.setScalar(.55 + .45 * o * o * (3 - 2 * o)); });
    falling.forEach(p => {
      const u = p.userData; p.visible = grow > .5;
      u.y -= u.v * dt; if (u.y < -.1){ u.y = 1.15; u.x = rand(-1, 1); }
      p.position.set(u.x * viewW / 2 + Math.sin(t * .7 + u.r) * .8, (u.y - .5) * viewH, 2);
      p.rotation.set(t * .6 + u.r, t * .4 + u.r * 2, Math.sin(t + u.r)); p.scale.setScalar(u.s * s * 3);
    });
    R.render(scene, cam);
  };
}catch(e){ console.error(e); bouquet = null; }

/* ───────── الحلقة الرئيسية ───────── */
let ending = false, last = 0, slow = 0, frames = 0, nextShot = 0, nextLantern = 0;
function frame(ms){
  const real = last ? ms - last : 16.7, dt = Math.min(3, real / 16.7), T = ms / 1000; last = ms;
  // لو الموبايل تقيل نخفف دقة البحر
  if (real < 200){ slow += real; if (++frames === 60){ if (slow / 60 > 28 && quality > .55){ quality -= .2; resizeGL(); } slow = frames = 0; } }
  rise += (goal - rise) * (1 - Math.pow(.975, dt));
  H0 += (H0goal - H0) * (1 - Math.pow(.98, dt));
  veil += ((ending ? 1 : 0) - veil) * .02 * dt;
  np = 0;
  if (ending){
    if (!calm && T > nextShot){ nextShot = T + rand(1.4, 3.4); launch(rand(W * .15, W * .85), H * rand(.09, .34)); }
    if (T > nextLantern && lanterns.length < 14){ nextLantern = T + rand(.9, 2.2); lantern(rand(0, W), H * (1 - H0) - rand(0, 20), rand(16, 34), rand(.22, .5)); }
    writeName(dt, T);
  } else if (!calm){
    // شهاب من وقت للتاني
    const q = (T % 7) / .9;
    if (q < 1 && rise < .4) for (let i = 0; i < 24; i++) dot(W * (.85 - q * .6) + i * 4.2, H * (.08 + q * .12) - i * .85, 5 - i * .16, .8, .86, 1, (1 - i / 24) * Math.sin(q * 3.14));
  }
  fireworks(dt); floatLanterns(dt, T);
  render(T);
  if (bouquet) bouquet(T, dt, ending && !m.classList.contains("scroll"));
  requestAnimationFrame(frame);
}

/* ───────── الشاشات ───────── */
function el(tag, text, cls, parent = m){
  const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; parent.appendChild(e); return e;
}
function screen(title, text, buttons = []){
  m.textContent = ""; m.scrollTop = 0; m.classList.remove("scroll");
  let i = 0; const stagger = e => (e.style.animationDelay = (i++ * .09) + "s", e);
  if (title) stagger(el("h1", title, "in"));
  if (text) stagger(el("p", text, "in"));
  buttons.forEach(([label, fn, cls]) => { const b = stagger(el("button", label, "in " + (cls || ""))); b.type = "button"; b.onclick = fn; });
}
function ask(i){
  if (i === QUESTIONS.length) return finale();
  const [q, opts] = QUESTIONS[i];
  const choose = o => {
    answers[i] = o; Sound.tone([523.3,587.3,659.3,784][i], 0, .11, 3); Sound.tone([784,880,987.8,1174.7][i], .12, .07, 3);
    goal = [.3, .46, .64, .82][i];
    ask(i + 1);
  };
  const track = () => { const d = el("div", "", "track"); d.setAttribute("aria-label", `سؤال ${i + 1} من ${QUESTIONS.length}`); QUESTIONS.forEach((_, n) => el("i", "", n <= i ? "on" : "", d)); };
  screen(q, "", [...opts.map(o => [o, () => choose(o)]), ["حاجة تانية", () => {
    screen(q, "اكتبيها بطريقتك");
    const f = el("input", "", "in"); f.id = "other"; f.maxLength = 60; f.setAttribute("aria-label", q);
    const send = () => { const v = f.value.trim(); if (v) choose(v); else f.focus(); };
    f.onkeydown = e => { if (e.key === "Enter") send(); };
    el("button", "تمام", "in primary").onclick = send;
    el("button", "رجوع", "in").onclick = () => ask(i);
    track(); f.focus();
  }]]);
  track();
}
const wishes = [];
function greeting(){
  screen("كل سنة وإنتي طيبة", "السنة لسه بتبدأ، ومبسوط إني بدأت أعرفك فيها.", [
    ["ابعتي أمنية للسما", wishScreen, "primary"],
    ["شوفي اختياراتك", choices]
  ]);
  const hint = el("p", "المسي السما تولّع", "in"); hint.style.cssText = "font-size:.85rem;opacity:.75;animation-delay:1s"; m.insertBefore(hint, m.querySelector("button"));
}
function wishScreen(){
  screen("", "اتمني حاجة، وسيبي الفانوس يطلع بيها");
  const f = el("input", "", "in"); f.id = "wish"; f.maxLength = 50; f.placeholder = "أمنيتي في 2027..."; f.setAttribute("aria-label", "أمنيتك");
  const send = () => {
    const v = f.value.trim(); if (!v) return f.focus();
    wishes.push(v); f.blur();
    const w = el("div", v, "wish", document.body); setTimeout(() => w.remove(), 7100);
    lantern(W / 2, H * .6, 96, 1.1);
    [659.3, 830.6, 987.8, 1318.5].forEach((n, k) => Sound.tone(n, k * .28, .08, 3.5));
    screen("", "وصلت للسما");
    setTimeout(greeting, 6200);
  };
  f.onkeydown = e => { if (e.key === "Enter") send(); };
  el("button", "طيّري الفانوس", "in primary").onclick = send;
  el("button", "رجوع", "in").onclick = greeting;
}
function choices(){
  screen("صوريها وابعتيهالي", "");
  m.classList.add("scroll");
  const card = el("div", "", "card in"), dl = el("dl", "", "", card);
  QUESTIONS.forEach(([q], i) => { const row = el("div", "", "", dl); el("dt", q, "", row); el("dd", answers[i] || "", "", row); });
  const text = QUESTIONS.map(([q], i) => `${q}\n${answers[i] || ""}`).join("\n\n") + (wishes.length ? `\n\nأمنيتي: ${wishes.join("، ")}` : "");
  const wa = el("a", "ابعتيها على واتساب", "btn in"); wa.href = "https://wa.me/?text=" + encodeURIComponent(text); wa.target = "_blank"; wa.rel = "noopener";
  const row = el("div", "", "row in");
  const copy = el("button", "انسخيها", "", row);
  copy.onclick = () => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => copy.textContent = "اتنسخت", () => copy.textContent = "صوري الشاشة");
  el("button", "ارجعي للسما", "", row).onclick = greeting;
}
async function finale(){
  screen("", "");
  goal = .64; H0goal = .34;
  try{ await document.fonts.load("700 100px 'Aref Ruqaa'", NAME); }catch(e){}
  m.classList.add("end"); ending = true;
  form(0);
  clearInterval(finale.timer);
  finale.timer = setInterval(() => { form((shape + 1) % 3); Sound.tone([784, 880, 1046.5][shape], 0, .06, 3); }, 7000);
  [523.3,659.3,784,987.8,1318.5].forEach((f, i) => Sound.tone(f, i * .2, .09, 4));
  if (!calm) for (let i = 0; i < 5; i++) setTimeout(() => launch(W * [.5,.22,.78,.35,.66][i], H * [.14,.24,.2,.31,.1][i]), 600 + i * 380);
  nextShot = performance.now() / 1000 + 4;
  setTimeout(greeting, 2800);
}
const intro = () => screen(`يا ${NAME}، ثانية من وقتك؟`, "فبراير 2001 أنا وصلت الدنيا، وفضلت مستني شهرين لحد ما الشروق يطلع في أبريل", [["طلّعي الشمس", () => {
  soundOn(); Sound.tone(523.3, 0, .1, 3); goal = .12; ask(0);
}, "primary"]]);
// عد تنازلي لحد رأس السنة (بتوقيت الموبايل)
const OPEN_AT = new Date(2027, 0, 1).getTime();
function countdown(){
  screen("في حاجة مستنياكي", "هتتفتح مع أول ثانية في 2027");
  const box = el("div", "", "count in");
  const cells = ["يوم","ساعة","دقيقة","ثانية"].map(label => { const d = el("div", "", "", box), b = el("b", "", "", d); el("span", label, "", d); return b; });
  // للتجربة: 5 لمسات على العنوان بتفتح الهدية
  let taps = 0, timer;
  const done = () => { clearInterval(timer); intro(); };
  m.querySelector("h1").onclick = () => { if (++taps === 5){ soundOn(); done(); } };
  const tick = () => {
    const s = Math.ceil((OPEN_AT - Date.now()) / 1000);
    if (s <= 0) return done();
    [s / 86400, s / 3600 % 24, s / 60 % 60, s % 60].forEach((v, i) => cells[i].textContent = String(Math.floor(v)).padStart(2, "0"));
  };
  timer = setInterval(tick, 250); tick();
}
// اللمس: ألعاب نارية في النهاية، وتحريك حروف النور
addEventListener("pointerdown", e => {
  finger.x = e.clientX; finger.y = e.clientY;
  if (ending && !e.target.closest("button,input,a,.card") && e.clientY < H * (1 - H0) - 10) launch(e.clientX, e.clientY);
});
addEventListener("pointermove", e => { finger.x = e.clientX; finger.y = e.clientY; });
["pointerup","pointercancel"].forEach(n => addEventListener(n, () => { finger.x = finger.y = -999; }));
addEventListener("resize", () => {
  const nw = innerWidth, nh = innerHeight;
  if (nw === W && Math.abs(nh - H) < 1) return;
  W = nw; H = nh; resizeGL(); if (ending) form(shape);
});
resizeGL(); requestAnimationFrame(frame);
Date.now() >= OPEN_AT ? intro() : countdown();
