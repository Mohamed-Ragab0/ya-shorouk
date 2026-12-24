const NAME = "شروق";
const QUESTIONS = [
  ["مودك الصبح عامل إزاي؟", ["محدش يكلمني قبل القهوة ☕", "رايقة وبغني 🎶", "لسه نايمة أصلًا 😴", "على حسب نمت كام ساعة 🙃"]],
  ["لو اليوم كله فاضي ليكي؟", ["بحر وهوا 🌊", "مسلسل وبطانية 🛋️", "خروجة مع صحابي 👯", "لفّة من غير خطة 🗺️"]],
  ["الأكلة اللي متقوليلهاش لأ؟", ["كشري 🍲", "بيتزا 🍕", "محشي ماما 🥬", "أي حاجة فيها شوكولاتة 🍫"]],
  ["إيه اللي بيظبط مزاجك؟", ["أغنية حلوة 🎧", "كلمة طيبة 🤍", "أكلة من برّه 🍔", "نومة طويلة 🌙"]],
  ["لما تزعلي بتحبي إيه؟", ["أتساب شوية 🤫", "حد يسمعني 👂", "حد يضحكني 😂", "حاجة حلوة وخلاص 🍩"]],
  ["ونفسك في إيه في 2027؟", ["راحة البال 🕊️", "نجاح كبير 🚀", "سفرية حلوة ✈️", "أتعلم حاجة جديدة 📚"]]
];
const $ = id => document.getElementById(id), m = $("m"), answers = [];
let audio;
function note(f, delay = 0, vol = .12){
  try{
    audio = audio || new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + delay;
    o.type = "triangle"; o.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.4);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 1.4);
  }catch(e){}
}
function screen(title, text, buttons){
  m.textContent = "";
  const add = (tag, s) => { const el = document.createElement(tag); el.textContent = s; el.className = "in"; m.appendChild(el); return el; };
  add("h1", title); if (text) add("p", text);
  buttons.forEach(([label, fn]) => add("button", label).onclick = fn);
}
function ask(i){
  if (i === QUESTIONS.length) return finale();
  const [q, opts] = QUESTIONS[i];
  const choose = o => {
    answers.push(o); note([523,587,659,784,880,1047][i]);
    const k = (i + 1) / QUESTIONS.length;
    goal = k;
    document.body.classList.toggle("day", k >= .75);
    ask(i + 1);
  };
  screen(q, "", [...opts.map(o => [o, () => choose(o)]), ["حاجة تانية ✍️", () => {
    screen(q, "اكتبيها بطريقتك", [["تمام ✔️", () => { const v = field.value.trim(); if (v) choose(v); }]]);
    const field = document.createElement("input"); field.setAttribute("aria-label", q);
    m.insertBefore(field, m.querySelector("button")); field.focus();
  }]]);
  const dots = document.createElement("div"); dots.className = "dots";
  QUESTIONS.forEach((_, n) => { const d = document.createElement("i"); if (n <= i) d.className = "on"; dots.appendChild(d); });
  m.appendChild(dots);
}
// شرار نور مكان اللمس
function spark(e){
  for (let i = 0; i < 14; i++){ const a = Math.random() * 6.28, v = Math.random() * 2.5; sparks.push({x:e.clientX, y:e.clientY, vx:Math.cos(a) * v, vy:Math.sin(a) * v, life:.6, hue:35 + Math.random() * 25}); }
}
addEventListener("pointerdown", spark);
addEventListener("pointermove", e => { if (Math.random() < .25) spark(e); });
// مشهد واقعي: سما وسحاب وشمس وبحر
let goal = 0, rise = 0;
const glc = $("gl"), gl = glc.getContext("webgl");
let uR, uT, uK;
if (gl){
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision mediump float;uniform vec2 R;uniform float T,K;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
  vec3 sky(float x,float y){
    vec3 low=mix(vec3(.11,.1,.26),vec3(1.,.52,.27),K),top=mix(vec3(.015,.025,.09),vec3(.17,.27,.52),K);
    vec3 c=mix(low,top,smoothstep(0.,.45,y));
    float d=length(vec2(x,y-(-.09+.2*K)));
    c+=vec3(1.,.6,.25)*exp(-d*6.)*K*.7;
    c=mix(c,vec3(1.,.93,.72),smoothstep(.06,.052,d)*step(.01,K));
    float cl=smoothstep(.48,.8,fb(vec2(x*3.+T*.015,y*11.)))*smoothstep(0.,.08,y)*smoothstep(.55,.2,y);
    return mix(c,mix(vec3(.06,.06,.16),vec3(.93,.45,.42),K)+exp(-d*5.)*K*.4,cl*.75);
  }
  void main(){
    vec2 u=gl_FragCoord.xy/R;float x=(gl_FragCoord.x-.5*R.x)/R.y,y=u.y-.3;vec3 c;
    if(y>0.)c=sky(x,y);else{
      float z=1./(-y+.04);
      float w=fb(vec2(x*z*2.5+T*.1,z*2.2+T*.5))-.5;
      c=sky(x+w*.08,-y+w*.12)*mix(.75,.35,smoothstep(0.,.3,-y));
      c+=vec3(1.,.72,.4)*K*exp(-abs(x+w*.12)*14.)*smoothstep(.02,.2,w);
    }
    gl_FragColor=vec4(c,1.);
  }`));
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  [uR, uT, uK] = ["R", "T", "K"].map(k => gl.getUniformLocation(pr, k));
}
function sea(t){
  rise += (goal - rise) * .02;
  if (!gl) return;
  const w = Math.round(innerWidth), hh = Math.round(innerHeight);
  if (glc.width !== w || glc.height !== hh){ glc.width = w; glc.height = hh; gl.viewport(0, 0, w, hh); }
  gl.uniform2f(uR, w, hh); gl.uniform1f(uT, t / 1000 % 600); gl.uniform1f(uK, rise); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
// السما: نجوم + الاسم بالنور + ألعاب نارية
const c = $("c"), x = c.getContext("2d");
let W, H, name = [], sparks = [], shape = 0;
const finger = {x:-999, y:-999};
["pointerdown","pointermove"].forEach(e => addEventListener(e, v => { finger.x = v.clientX; finger.y = v.clientY; }));
["pointerup","pointercancel"].forEach(e => addEventListener(e, () => { finger.x = finger.y = -999; }));
const stars = Array.from({length:90}, () => [Math.random(), Math.random() * .7, Math.random() * 6]);
function size(){ W = c.width = innerWidth; H = c.height = innerHeight; if (name.length) write(); }
function write(){
  const o = document.createElement("canvas"); o.width = W; o.height = H;
  const g = o.getContext("2d");
  g.font = `700 ${Math.min(W * .36, 180)}px 'Aref Ruqaa', serif`;
  g.textAlign = "center"; g.direction = "rtl";
  if (shape < 2) g.fillText(shape ? "2027" : NAME, W / 2, H * .3);
  else {
    // وردة
    const cx = W / 2, cy = H * .24, R = Math.min(W * .24, H * .15);
    for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4; g.beginPath(); g.ellipse(cx + Math.cos(a) * R * .6, cy + Math.sin(a) * R * .6, R * .42, R * .17, a, 0, 7); g.lineWidth = 7; g.stroke(); }
    g.beginPath(); g.arc(cx, cy, R * .2, 0, 7); g.fill();
  }
  const d = g.getImageData(0, 0, W, H).data, pts = [];
  for (let y = 0; y < H; y += 4) for (let px = 0; px < W; px += 4) if (d[(y * W + px) * 4 + 3] > 128) pts.push([px, y]);
  name = pts.map(([tx, ty], i) => ({x: name[i] ? name[i].x : Math.random() * W, y: name[i] ? name[i].y : Math.random() * H, tx, ty, s: .02 + Math.random() * .04}));
}
function burst(bx, by){
  const hue = Math.random() * 60 + (Math.random() < .5 ? 0 : 300);
  for (let i = 0; i < 60; i++){ const a = Math.random() * 6.28, v = Math.random() * 4; sparks.push({x:bx, y:by, vx:Math.cos(a) * v, vy:Math.sin(a) * v, life:1, hue}); }
}
function draw(t){
  x.clearRect(0, 0, W, H);
  stars.forEach(([sx, sy, p]) => { x.fillStyle = `rgba(255,255,255,${(.4 + .4 * Math.sin(t / 600 + p)) * (1 - rise * .9)})`; x.fillRect(sx * W, sy * H * .75, 1.6, 1.6); });
  sea(t);
  // شهاب كل كام ثانية
  const q = (t % 5000) / 700;
  if (q < 1){ const sx = W * (1 - q), sy = H * (.05 + q * .2); x.strokeStyle = `rgba(255,255,255,${1 - q})`; x.lineWidth = 2; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + 60, sy - 18); x.stroke(); }
  // فوانيس بتزيد مع كل إجابة
  for (let i = 0; i < answers.length * 5; i++){
    const lx = (i * 137 % 100) / 100 * W + Math.sin(t / 900 + i) * 12, ly = H - ((t / (28 + i % 7 * 5) + i * 97) % (H + 40));
    const r = 4 + i % 4, g = x.createRadialGradient(lx, ly, 0, lx, ly, r * 4);
    g.addColorStop(0, "rgba(255,190,100,.55)"); g.addColorStop(1, "rgba(255,140,60,0)");
    x.fillStyle = g; x.fillRect(lx - r * 4, ly - r * 4, r * 8, r * 8);
    x.fillStyle = "#ffc77a"; x.beginPath(); x.moveTo(lx - r * .7, ly - r); x.quadraticCurveTo(lx, ly - r * 1.5, lx + r * .7, ly - r); x.lineTo(lx + r * .5, ly + r); x.lineTo(lx - r * .5, ly + r); x.fill();
  }
  x.fillStyle = shape === 2 ? "#ffb3c6" : "#fff3c4";
  name.forEach(n => {
    const dx = n.x - finger.x, dy = n.y - finger.y, d = Math.hypot(dx, dy) || 1;
    if (d < 70){ n.x += dx / d * 9; n.y += dy / d * 9; }
    n.x += (n.tx - n.x) * n.s; n.y += (n.ty - n.y) * n.s; x.fillRect(n.x, n.y, 3, 3);
  });
  sparks = sparks.filter(s => s.life > 0);
  sparks.forEach(s => { s.x += s.vx; s.y += s.vy; s.vy += .04; s.life -= .014; x.fillStyle = `hsla(${s.hue},100%,70%,${Math.max(s.life,0)})`; x.fillRect(s.x, s.y, 3, 3); });
  requestAnimationFrame(draw);
}
async function finale(){
  m.textContent = ""; m.id = "end";
  try{ await document.fonts.load("700 100px 'Aref Ruqaa'", NAME); }catch(e){}
  write();
  document.body.style.touchAction = "none";
  setInterval(() => { shape = (shape + 1) % 3; write(); note([784,880,1047][shape]); if (shape === 0) burst(W / 2, H * .2); }, 5000);
  [523,659,784,1047,1319].forEach((f, i) => note(f, i * .18));
  const boom = () => burst(Math.random() * W, H * (.08 + Math.random() * .4));
  for (let i = 0; i < 7; i++) setTimeout(boom, 1500 + i * 450);
  setTimeout(() => screen("كل سنة وإنتي طيبة ✨", "السنة لسه بتبدأ، ومبسوط إني بدأت أعرفك فيها. (المسي النور 👆)", [
    ["شوفي اختياراتك", () => screen("صوريها وابعتيهالي 😄", answers.join("، "), [["ارجعي للسما", () => location.reload()]])]
  ]), 2600);
}
addEventListener("resize", size); size(); requestAnimationFrame(draw);
const intro = () => screen(`يا ${NAME}، ثانية من وقتك؟`, "فبراير 2001 أنا وصلت الدنيا، وفضلت مستني شهرين لحد ما الشروق يطلع في أبريل 😄", [["طلّعي الشمس ☀️", () => {
  note(523); ask(0);
  // موسيقى هادية في الخلفية
  const tune = [262,330,392,523,392,330,220,262,330,440,330,262]; let n = 0;
  setInterval(() => { if (!document.hidden) note(tune[n++ % tune.length], 0, .035); }, 650);
}]]);
// عد تنازلي لحد رأس السنة (بتوقيت الموبايل)
const OPEN_AT = new Date(2027, 0, 1).getTime();
function countdown(){
  screen("في حاجة مستنياكي ✨", "هتتفتح مع أول ثانية في 2027", []);
  const box = document.createElement("div"); box.className = "count"; m.appendChild(box);
  const cells = ["يوم","ساعة","دقيقة","ثانية"].map(label => {
    const d = document.createElement("div"), b = document.createElement("b"), s = document.createElement("span");
    s.textContent = label; d.append(b, s); box.appendChild(d); return b;
  });
  // للتجربة: 5 لمسات على العنوان بتفتح الهدية
  let taps = 0, timer;
  const done = () => { clearInterval(timer); intro(); };
  m.querySelector("h1").onclick = () => { if (++taps === 5) done(); };
  const tick = () => {
    const s = Math.ceil((OPEN_AT - Date.now()) / 1000);
    if (s <= 0) return done();
    [s / 86400, s / 3600 % 24, s / 60 % 60, s % 60].forEach((v, i) => cells[i].textContent = String(Math.floor(v)).padStart(2, "0"));
  };
  timer = setInterval(tick, 250); tick();
}
Date.now() >= OPEN_AT ? intro() : countdown();
