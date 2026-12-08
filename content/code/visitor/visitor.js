/* VISITOR PLAYER — script for pages/cyberborea-kzgallery.html. Settings are at the top (GALLERY_URL, LANG, TIME). */
(() => {
'use strict';

/* =====================================================================
   SETTINGS
   ===================================================================== */
// Exhibition to walk through (VR version of https://kzgallery.com/exhibitions/alek-borisov/cyberborea/).
// Can be overridden for tests: visitor.html?gallery=https://.../
const GALLERY_URL = new URLSearchParams(location.search).get('gallery') || 'https://kzgallery.github.io/cyberborea/';

const LANG = 'en';                 // 'en' | 'ru'
const T = {
  en: { loading:'loading', of:'of', ready:'ready', error:'could not load the exhibition',
        loc:'room', paused:'paused', enter:'▶ Enter', pause:'❚❚ Pause', resume:'▶ Resume',
        endText:'The visitor has walked through the whole exhibition.<br>Walk through the other KZ gallery exhibitions?',
        more:'KZ gallery exhibitions →', again:'Again', close:'Close', nowebgl:'WebGL is not available in this browser' },
  ru: { loading:'загрузка', of:'из', ready:'готово', error:'не удалось загрузить выставку',
        loc:'зал', paused:'пауза', enter:'▶ Ввод', pause:'❚❚ Пауза', resume:'▶ Дальше',
        endText:'Посетитель прошёл всю выставку.<br>Пройти остальные выставки KZ gallery?',
        more:'Выставки KZ gallery →', again:'Ещё раз', close:'Закрыть', nowebgl:'В этом браузере недоступен WebGL' },
}[LANG];

// Timings at speed 1x, seconds
const TIME = { arrive:1.4, look:28, turn:3.2, approach:2.6, leave:0.9 };
const FOV_V = 70 * Math.PI / 180;   // vertical field of view
const MAX_PORTALS = 4;

// Fallback: Cyberborea structure (from kzgallery.github.io/cyberborea/index.html), used if live parsing fails
const FALLBACK = {
  base: 'https://kzgallery.github.io/cyberborea/',
  start: 'loc_1',
  sound: 'https://kzgallery.github.io/cyberborea/assets/Raf.mp3',
  locs: [
    { id:'loc_1', n:1, portals:[{to:'loc_2', pos:[-9.91,-1.34,0.19]}] },
    { id:'loc_2', n:2, portals:[{to:'loc_3', pos:[-7.51,6.59,-0.31]}] },
    { id:'loc_3', n:3, portals:[{to:'loc_2', pos:[0,-10,0]}, {to:'loc_4', pos:[0,10,0]}] },
    { id:'loc_4', n:4, portals:[{to:'loc_5', pos:[-9.97,0.79,-0.24]}] },
    { id:'loc_5', n:5, portals:[{to:'loc_6', pos:[6.82,-7.24,-1.08]}, {to:'loc_4', pos:[0,10,0]}] },
    { id:'loc_6', n:6, portals:[{to:'loc_3', pos:[-9.41,-2.74,-1.97]}, {to:'loc_5', pos:[-4.48,8.83,-1.38]}] },
  ].map(l => ({ id:l.id, img:`https://kzgallery.github.io/cyberborea/assets/cyberborea_${l.n}.jpg`,
                portals:l.portals.map(p => ({...p, r:1.2})) })),
};

/* =====================================================================
   PARSER: A-Frame exhibition (loc_N entities + a-sky + portals)
   Supports <a-portal to src position> and legacy <a-sphere portal_legacy toid>
   ===================================================================== */
function parseExhibition(html, baseUrl) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const assets = {};
  doc.querySelectorAll('a-assets [id]').forEach(e => {
    const s = e.getAttribute('src'); if (s) assets[e.id] = new URL(s, baseUrl).href;
  });
  const ref = (v) => {
    if (!v) return null;
    v = v.trim();
    const m = v.match(/(?:^|;)\s*src\s*:\s*([^;]+)/); if (m) v = m[1].trim();
    if (v.startsWith('#')) return assets[v.slice(1)] || null;
    if (v.startsWith('url(')) v = v.slice(4, -1);
    return /\.(jpe?g|png|webp|mp3|ogg|wav)(\?|$)/i.test(v) ? new URL(v, baseUrl).href : null;
  };
  const vec = (s, d) => { const a = (s || d).trim().split(/[\s,]+/).map(Number); return a.length === 3 && a.every(isFinite) ? a : d.split(' ').map(Number); };

  const locs = [];
  let start = null;
  doc.querySelectorAll('[id^="loc_"]').forEach(el => {
    const sky = [...el.querySelectorAll('a-sky')].find(s => s.closest('[id^="loc_"]') === el);
    if (!sky) return;
    const img = ref(sky.getAttribute('src')) || ref(sky.getAttribute('material'));
    if (!img) return;
    const portals = [];
    el.querySelectorAll('a-portal, [portal_legacy], [toid]').forEach(p => {
      const to = (p.getAttribute('to') || p.getAttribute('toid') || '').replace(/^#/, '').trim();
      if (!to) return;
      const legacy = p.tagName.toLowerCase() !== 'a-portal';
      const sc = vec(p.getAttribute('scale'), '1 1 1')[0];
      const rad = parseFloat(p.getAttribute('radius')) || 1;
      portals.push({ to, pos: vec(p.getAttribute('position'), '0 0 -10'), r: legacy ? Math.min(4, rad * sc) : 1.2 });
    });
    if (!start && (el.getAttribute('visible') || 'true') !== 'false') start = el.id;
    locs.push({ id: el.id, img, portals });
  });
  if (!locs.length) throw new Error('not an A-Frame panorama exhibition');
  const ids = new Set(locs.map(l => l.id));
  locs.forEach(l => l.portals = l.portals.filter(p => ids.has(p.to) && p.to !== l.id));

  const snd = doc.querySelector('a-sound[src]');
  const sound = snd ? ref(snd.getAttribute('src')) : ref((doc.querySelector('[sound]') || { getAttribute(){} }).getAttribute('sound'));
  return { base: baseUrl, start: start || locs[0].id, sound, locs };
}

async function loadExhibition(url) {
  try {
    const r = await fetch(url, { mode: 'cors' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return parseExhibition(await r.text(), r.url || url);
  } catch (e) {
    console.warn('[visitor] live parse failed, using fallback:', e);
    if (url === FALLBACK.base) return FALLBACK;
    throw e;
  }
}

// Route: depth-first walk over portals, every room once
function buildRoute(g) {
  const by = Object.fromEntries(g.locs.map(l => [l.id, l]));
  const order = [], seen = new Set();
  const dfs = id => { seen.add(id); order.push(id); by[id].portals.forEach(p => { if (!seen.has(p.to)) dfs(p.to); }); };
  dfs(g.start);
  g.locs.forEach(l => { if (!seen.has(l.id)) dfs(l.id); });   // rooms not reachable by portals
  return order;
}

/* =====================================================================
   RENDERER: raw WebGL, equirectangular panorama + portal spheres
   (no external libraries; same projection as A-Frame <a-sky>)
   ===================================================================== */
const stage = document.getElementById('vp-stage');
const canvas = document.getElementById('vp-canvas');
const gl = canvas.getContext('webgl', { antialias: false, alpha: false });

const VS = `attribute vec2 p; varying vec2 v; void main(){ v=p; gl_Position=vec4(p,0.,1.); }`;
const FS = `
precision highp float;
varying vec2 v;
uniform vec3 uF, uR, uU, uCam;
uniform vec2 uTan;
uniform float uFade, uTime;
uniform sampler2D uPano, uT0, uT1, uT2, uT3;
uniform vec4 uP[4];
const float PI = 3.14159265359;
vec3 pano(sampler2D t, vec3 d){
  float u = fract(atan(d.z, d.x) / (2.0*PI));
  float w = acos(clamp(d.y, -1.0, 1.0)) / PI;
  return texture2D(t, vec2(u, w)).rgb;
}
float hit(vec3 o, vec3 d, vec4 s){
  if (s.w <= 0.0) return -1.0;
  vec3 oc = o - s.xyz; float b = dot(oc, d); float c = dot(oc, oc) - s.w*s.w; float h = b*b - c;
  if (h < 0.0) return -1.0; float t = -b - sqrt(h); return t > 0.0 ? t : -1.0;
}
vec3 portalCol(sampler2D t, vec3 n, vec3 d){
  float a = uTime * 0.35; float c = cos(a), s = sin(a);
  vec3 q = vec3(-(c*n.x + s*n.z), n.y, -s*n.x + c*n.z);
  float rim = pow(1.0 - abs(dot(n, -d)), 2.5);
  return pano(t, q) * (0.85 + 0.15*dot(n, -d)) + vec3(0.6, 0.9, 1.0) * rim * 0.9;
}
void main(){
  vec3 d = normalize(uF + v.x*uTan.x*uR + v.y*uTan.y*uU);
  vec3 col = pano(uPano, d);
  float best = 1e9, t;
  t = hit(uCam, d, uP[0]); if (t > 0.0 && t < best){ best = t; col = portalCol(uT0, normalize(uCam + d*t - uP[0].xyz), d); }
  t = hit(uCam, d, uP[1]); if (t > 0.0 && t < best){ best = t; col = portalCol(uT1, normalize(uCam + d*t - uP[1].xyz), d); }
  t = hit(uCam, d, uP[2]); if (t > 0.0 && t < best){ best = t; col = portalCol(uT2, normalize(uCam + d*t - uP[2].xyz), d); }
  t = hit(uCam, d, uP[3]); if (t > 0.0 && t < best){ best = t; col = portalCol(uT3, normalize(uCam + d*t - uP[3].xyz), d); }
  gl_FragColor = vec4(mix(col, vec3(0.0), uFade), 1.0);
}`;

let prog, U = {};
function initGL() {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  ['uF','uR','uU','uCam','uTan','uFade','uTime','uPano','uT0','uT1','uT2','uT3'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
  U.uP = gl.getUniformLocation(prog, 'uP');
  ['uPano','uT0','uT1','uT2','uT3'].forEach((n, i) => gl.uniform1i(U[n], i));
}

const blackTex = (() => { if (!gl) return null; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0,0,0,255])); return t; })();

async function fetchImage(url) {
  // download as data (the same way as the exhibition page itself), then decode locally:
  // works from file:// pages and does not depend on how the browser caches cross-site images
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 90000);
  let blob;
  try {
    const r = await fetch(url, { mode: 'cors', signal: ctl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    blob = await r.blob();
  } catch (e) { throw new Error(e.name === 'AbortError' ? 'timeout' : (e.message || 'network error')); }
  finally { clearTimeout(to); }
  const obj = URL.createObjectURL(blob);
  try {
    return await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('cannot decode image')); im.src = obj; });
  } finally { setTimeout(() => URL.revokeObjectURL(obj), 1000); }
}
function uploadTexture(img) {
  let src = img; const max = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 8192);
  if (img.width > max || img.height > max) {
    const k = Math.min(max / img.width, max / img.height), c = document.createElement('canvas');
    c.width = Math.floor(img.width * k); c.height = Math.floor(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); src = c;
  }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
async function loadTexture(url) { return uploadTexture(await fetchImage(url)); }

/* =====================================================================
   CAMERA + AGENT
   ===================================================================== */
const cam = { yaw: 0, pitch: 0, pos: [0, 0, 0], fade: 1 };
const S = {                    // agent state
  g: null, by: {}, tex: {}, route: [], idx: 0, cur: null,
  phase: 'idle', t: 0, from: null, to: null,
  speed: 1, paused: false, started: false, time: 0,
};

const ease = x => x < 0 ? 0 : x > 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * x);
const lerp = (a, b, k) => a + (b - a) * k;
const wrapPi = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const dirAngles = ([x, y, z]) => ({ yaw: Math.atan2(-x, -z), pitch: Math.max(-1.4, Math.min(1.4, Math.atan2(y, Math.hypot(x, z)))) });

function portalTo(locId, toId) { return (S.by[locId].portals || []).find(p => p.to === toId) || null; }

function setPhase(name) {
  S.phase = name; S.t = 0;
  const cur = S.by[S.cur];
  if (name === 'arrive') { S.from = { pitch: cam.pitch, fade: cam.fade }; }
  if (name === 'look') { S.from = { yaw: cam.yaw, pitch: cam.pitch }; }
  if (name === 'turn') {
    const next = S.route[S.idx + 1];
    S.portal = next ? portalTo(S.cur, next) : null;
    if (!S.portal) { setPhase(next ? 'leave' : 'finish'); return; }
    const a = dirAngles(S.portal.pos);
    S.from = { yaw: cam.yaw, pitch: cam.pitch };
    S.to = { yaw: cam.yaw + wrapPi(a.yaw - cam.yaw), pitch: a.pitch };
  }
  if (name === 'approach') { S.from = { pos: cam.pos.slice() }; }
  if (name === 'leave' || name === 'finish') { S.from = { fade: cam.fade }; }
  updateHud();
}

function enterLoc(i) {
  S.idx = i; S.cur = S.route[i];
  cam.pos = [0, 0, 0];
  setPhase('arrive');
}

function step(dt) {
  if (S.phase === 'idle') { cam.yaw -= dt * 0.04; cam.fade = lerp(cam.fade, 0.45, Math.min(1, dt * 1.5)); return; }
  if (S.paused || S.phase === 'done') return;
  dt *= S.speed;
  S.t += dt;
  const p = (k) => Math.min(1, S.t / TIME[k]);

  switch (S.phase) {
    case 'arrive': {
      const k = p('arrive'), e = ease(k);
      cam.fade = lerp(S.from.fade, 0, e); cam.pitch = lerp(S.from.pitch, 0, e); cam.yaw -= dt * 0.08;
      if (k >= 1) setPhase('look'); break;
    }
    case 'look': {
      const k = p('look');
      cam.yaw = S.from.yaw - 2 * Math.PI * ease(k);
      cam.pitch = S.from.pitch + Math.sin(k * Math.PI * 2) * 0.12;
      if (k >= 1) setPhase('turn'); break;
    }
    case 'turn': {
      const k = p('turn'), e = ease(k);
      cam.yaw = lerp(S.from.yaw, S.to.yaw, e); cam.pitch = lerp(S.from.pitch, S.to.pitch, e);
      if (k >= 1) setPhase('approach'); break;
    }
    case 'approach': {
      // fly into the portal sphere until it fills the screen, then the next room opens at once (as in the original VR versions)
      const k = p('approach'), e = k * k;
      const L = Math.hypot(...S.portal.pos) || 1, f = Math.max(0, 1 - S.portal.r * 1.03 / L);
      const tgt = S.portal.pos.map(c => c * f);
      cam.pos = S.from.pos.map((c, j) => lerp(c, tgt[j], e));
      if (k >= 1) { S.idx + 1 < S.route.length ? enterLoc(S.idx + 1) : setPhase('finish'); }
      break;
    }
    case 'leave': {                                         // no direct portal: cut straight to the next room
      enterLoc(S.idx + 1); break;
    }
    case 'finish': {
      const k = p('leave'); cam.fade = lerp(S.from.fade, 0.6, k); cam.yaw -= dt * 0.04;
      fadeSound(1 - k);
      if (k >= 1) { S.phase = 'done'; showEnd(); }
      break;
    }
  }
}

function render() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(stage.clientWidth * dpr), h = Math.round(stage.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h);

  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const F = [-sy * cp, sp, -cy * cp], R = [cy, 0, -sy];
  const Up = [R[1]*F[2] - R[2]*F[1], R[2]*F[0] - R[0]*F[2], R[0]*F[1] - R[1]*F[0]];
  const ty = Math.tan(FOV_V / 2);
  gl.uniform3fv(U.uF, F); gl.uniform3fv(U.uR, R); gl.uniform3fv(U.uU, Up);
  gl.uniform3fv(U.uCam, cam.pos);
  gl.uniform2f(U.uTan, ty * w / h, ty);
  gl.uniform1f(U.uFade, Math.max(0, Math.min(1, cam.fade)));
  gl.uniform1f(U.uTime, S.time);

  const cur = S.cur && S.by[S.cur];
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, (cur && S.tex[cur.id]) || blackTex);
  let ports = cur ? cur.portals.slice() : [];
  if (S.portal) ports.sort((a, b) => (b === S.portal) - (a === S.portal));   // the one we are heading to goes first
  ports = ports.slice(0, MAX_PORTALS);
  const P = new Float32Array(16);
  for (let i = 0; i < MAX_PORTALS; i++) {
    const pr = ports[i];
    gl.activeTexture(gl.TEXTURE1 + i);
    gl.bindTexture(gl.TEXTURE_2D, (pr && S.tex[pr.to]) || blackTex);
    if (pr) P.set([pr.pos[0], pr.pos[1], pr.pos[2], pr.r], i * 4);
  }
  gl.uniform4fv(U.uP, P);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  S.time += dt;
  step(dt);
  if (gl) render();
  requestAnimationFrame(frame);
}

/* =====================================================================
   UI
   ===================================================================== */
const $ = id => document.getElementById(id);
const splash = $('vp-splash'), endBox = $('vp-end'), hud = $('vp-hud');
const bPlay = $('b-play'), bNext = $('b-next'), bSound = $('b-sound'), rSpeed = $('r-speed');
const audio = new Audio(); audio.loop = true; audio.preload = 'auto';
let soundOn = true;

$('vp-end-text').innerHTML = T.endText; $('vp-more').textContent = T.more;
$('vp-again').textContent = T.again; $('vp-close').textContent = T.close;
$('vp-enter').textContent = T.enter; bPlay.textContent = T.enter;

function updateHud() {
  if (!S.started) { hud.textContent = ''; return; }
  hud.textContent = `${T.loc} ${S.idx + 1} ${T.of} ${S.route.length}` + (S.paused ? ` · ${T.paused}` : '') + (S.speed !== 1 ? ` · ${S.speed}×` : '');
}
function fadeSound(v) { audio.volume = Math.max(0, Math.min(1, v)); }

function start() {
  if (!S.route.length) return;
  splash.classList.add('hidden'); endBox.classList.add('hidden');
  S.started = true; S.paused = false; S.portal = null;
  cam.fade = 1;
  bPlay.disabled = false; bNext.disabled = false; bPlay.textContent = T.pause;
  if (S.g.sound) { audio.src === S.g.sound || (audio.src = S.g.sound); audio.currentTime = 0; fadeSound(1); audio.muted = !soundOn; audio.play().catch(() => {}); }
  enterLoc(0);
  stage.focus({ preventScroll: true });
}
function togglePause() {
  if (!S.started || S.phase === 'done') { if (!S.started) start(); return; }
  S.paused = !S.paused;
  if (!S.paused) resumeFromCurrentView();
  bPlay.textContent = S.paused ? T.resume : T.pause;
  S.paused ? audio.pause() : audio.play().catch(() => {});
  updateHud();
}
function resumeFromCurrentView() {        // after the user looked around: continue smoothly from where the camera is
  if (S.phase === 'look') { const k = Math.min(1, S.t / TIME.look); S.from.yaw = cam.yaw + 2 * Math.PI * ease(k); S.from.pitch = cam.pitch - Math.sin(k * Math.PI * 2) * 0.12; }
  else if (S.phase === 'turn' || S.phase === 'arrive') setPhase(S.phase);
}
function nextRoom() {
  if (!S.started || S.phase === 'done') return;
  if (S.paused) togglePause();
  if (['arrive', 'look'].includes(S.phase)) setPhase('turn');
  else if (S.phase === 'turn') setPhase('approach');
}
function setSpeed(v) { S.speed = Math.max(0.25, Math.min(4, v)); rSpeed.value = S.speed; $('t-speed').textContent = S.speed + '×'; updateHud(); }
function toggleSound() { soundOn = !soundOn; audio.muted = !soundOn; bSound.classList.toggle('on', soundOn); }
function toggleFull() {
  if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else (stage.requestFullscreen || stage.webkitRequestFullscreen).call(stage);
}
function showEnd() { endBox.classList.remove('hidden'); audio.pause(); bNext.disabled = true; bPlay.textContent = T.enter; S.started = false; updateHud(); }

$('vp-enter').onclick = start;
bPlay.onclick = () => (S.started ? togglePause() : start());
bNext.onclick = nextRoom;
bSound.onclick = toggleSound;
rSpeed.oninput = () => setSpeed(parseFloat(rSpeed.value));
$('b-full').onclick = toggleFull;
$('b-clean').onclick = () => {
  const u = new URL(location.href); u.searchParams.set('clean', '1'); u.hash = '';
  window.open(u.href, 'visitor_clean', 'width=1920,height=1080,menubar=no,toolbar=no,location=no,status=no');
};
$('vp-again').onclick = start;
$('vp-close').onclick = () => { endBox.classList.add('hidden'); S.phase = 'idle'; S.cur = S.route[0]; S.portal = null; splash.classList.remove('hidden'); };

document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
  const k = e.key;
  if (k === 'Enter') { e.preventDefault(); if (!S.started && !$('vp-enter').disabled) start(); }
  else if (k === ' ' && S.started) { e.preventDefault(); togglePause(); }
  else if ((k === 'ArrowRight' || k === 'n' || k === 'N') && S.started) { e.preventDefault(); nextRoom(); }
  else if (k === '+' || k === '=') setSpeed(S.speed + 0.25);
  else if (k === '-' || k === '_') setSpeed(S.speed - 0.25);
  else if (k === 'm' || k === 'M') toggleSound();
  else if (k === 'f' || k === 'F') toggleFull();
});

// drag to look (when paused or on the splash)
let drag = null;
stage.addEventListener('pointerdown', e => {
  if (e.target !== canvas || (S.started && !S.paused)) return;
  drag = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch }; stage.classList.add('dragging'); stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', e => {
  if (document.body.classList.contains('clean')) { stage.classList.add('show-cursor'); clearTimeout(stage._ct); stage._ct = setTimeout(() => stage.classList.remove('show-cursor'), 1500); }
  if (!drag) return;
  const k = FOV_V / stage.clientHeight;
  cam.yaw = drag.yaw + (e.clientX - drag.x) * k;
  cam.pitch = Math.max(-1.3, Math.min(1.3, drag.pitch + (e.clientY - drag.y) * k));
});
const endDrag = () => { drag = null; stage.classList.remove('dragging'); };
stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);

/* =====================================================================
   BOOT
   ===================================================================== */
if (new URLSearchParams(location.search).has('clean')) document.body.classList.add('clean');
// "KZ gallery" in the static parts of the page
(() => { const t = document.querySelector('#vp-splash .kz-text'), l = document.querySelector('#vp-splash img.kz'), sub = document.getElementById('vp-sub');
  if (t) t.textContent = 'KZ gallery'; if (l) l.alt = 'KZ gallery'; if (sub) sub.innerHTML = sub.innerHTML.replace(/Kz gallery/g, 'KZ gallery'); })();

async function boot() {
  const status = $('vp-status');
  if (!gl) { status.textContent = T.nowebgl; return; }
  try {
    initGL();
    requestAnimationFrame(frame);
    const g = await loadExhibition(GALLERY_URL);
    S.g = g; S.by = Object.fromEntries(g.locs.map(l => [l.id, l])); S.route = buildRoute(g);
    S.cur = S.route[0];
    let done = 0;
    status.textContent = `${T.loading} 0 ${T.of} ${S.route.length}`;
    // first room first (it becomes the splash background), the rest in parallel
    const first = S.by[S.route[0]];
    S.tex[first.id] = await loadTexture(first.img); done++;
    status.textContent = `${T.loading} ${done} ${T.of} ${S.route.length}`;
    await Promise.all(S.route.slice(1).map(id => loadTexture(S.by[id].img).then(t => {
      S.tex[id] = t; done++; status.textContent = `${T.loading} ${done} ${T.of} ${S.route.length}`;
    })));
    status.textContent = '';
    $('vp-enter').disabled = false; bPlay.disabled = false;
    if (g.sound) audio.src = g.sound;
  } catch (e) {
    console.error(e);
    status.textContent = T.error;
  }
}
boot();

// test hook
window.__visitor = { S, cam, TIME, setSpeed, start };
})();
