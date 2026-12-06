/* =====================================================================
   IDEAL VISITOR — agent that takes a gallery address, analyses it,
   and walks through it in the player (or explains why it can't).
   Page: pages/idealvisitor.html. Settings are right below.
   ===================================================================== */
(() => {
'use strict';

/* ---------------------------------------------------------------------
   SETTINGS
   --------------------------------------------------------------------- */
const Q = new URLSearchParams(location.search);
const KZ_USER   = 'kzgallery';
const PAGES_BASE = Q.get('pagesBase') || 'https://kzgallery.github.io/';           // where VR versions live
const CATALOG_API = Q.get('catalog') || `https://api.github.com/users/${KZ_USER}/repos?per_page=100`;
const FEATURED  = ['Cyberborea', 'Garden of the Academy of Arts', 'Mid-Summer'];   // buttons under the address field (exhibition titles)
const KNOWN_REPOS = ['cyberborea', 'hive', 'lenin-island', 'thekeytoeternity', 'thereshouldbeanamehere', 'algroznykh'];   // used if GitHub does not answer
const SKIP_REPOS = ['kzgallery.github.io', 'portals', 'dukhireki'];   // repos that are not (working) exhibitions

// timings at speed 1x, seconds
const TIME = { arrive: 1.4, look: 28, turn: 3.2, approach: 2.6, leave: 0.9 };
const MARATHON_SPEED = 2;        // speed set when a marathon starts (can be changed with the slider)
const FOV_V = 70 * Math.PI / 180;
const MAX_PORTALS = 4;

/* KZ gallery exhibitions (kzgallery.com/exhibitions/) — used to give VR versions a proper title/artist/year
   and to find the VR version from an exhibition page address. */
const EXH = [
  [2026,'Smoke-scrolling','Ili Pavlov','ili-pavlov/smoke-scrolling'],
  [2024,'The pondest pond','Asya Marakulina','asyamarakulina/the-pondest-pond'],
  [2023,'Hyperbaric oxygenation','Stas Bags','stas_bags/hyperbaric-oxygenation'],
  [2023,'Time Snail','Tsikarishvili','tsikarishvili/time-snail'],
  [2022,'Dukhi reki','','dukhi-reki/dukhi-reki'],
  [2022,'HVAC','Anna Shmykova','anna-shmykova/hvac'],
  [2022,"Kaspar Hauser's Phantom Family",'','kaspar-hausers-phantom-family/kaspar-hausers-phantom-family'],
  [2022,'Velimir in a mousetrap','','velimir-in-a-mousetrap/velimir-in-a-mousetrap'],
  [2022,'Ambush','Dmitry Zhiltsov','dmitry-zhiltsov/ambush'],
  [2021,'2022','','2022/2022'],
  [2021,'You will never identify me','','ywnim/you-will-never-identify-me'],
  [2021,'Balance Cage','Anna Rotaenko','anna-rotaenko/balance-cage-anna-rotaenko'],
  [2021,'Stylus Drawings','Konstantin Salamatin','konstantin-salamatin/stylus-drawings-konstantin-salamatin'],
  [2021,'Sleep paralysis','Lada Uchaeva','lada-uchaeva/sleep-paralysis-lada-uchaeva'],
  [2021,'Illusion','Anton Batishev','anton-batishev/holo_graphic_neurovision-anton-batishev'],
  [2020,'2021','','2021/2021'],
  [2020,'Garden of the Academy of Arts','Nestor Engelke','nestor-engelke/garden-of-the-academy-of-arts-named-after-e-nestor-engelke'],
  [2020,'in the cloud with data','Aleksandr Groznykh','aleksandr-groznykh/in-the-cloud-with-data-aleksandr-groznykh'],
  [2020,'Transgression st.','Fedor Hiroshige','fedor-hiroshige/transgression-st-fedor-hiroshige'],
  [2020,'Lenin Island','Aydar Bekchintayev','aidar-bekchintaev/lenin-island-aydar-bekchintayev'],
  [2020,'Mid-Summer','Anna Andrzhievskaya','anna-andrzhievskaya/mid-summer-anna-andrzhievskaya'],
  [2020,'Reincarnation Zero','Galina Bleikh & Elena Serebryakova','reincarnation-zero/reincarnation-zero'],
  [2020,'Apocalyptic Syndrome','','apocalyptic-syndrome/apocalyptic-syndrome'],
  [2020,'Drift','Sveta Mäkelä','sveta-makela/drifting'],
  [2020,'Landscape tragedy','Dmitry Rotkin','dmitry-rotkin/landscape-tragedy'],
  [2020,'Navigatio','Anna Tagantzeva-Kobzeva','anna-tagantzeva-kobzeva/navigation'],
  [2020,'Cyberborea','Alek Borisov','alek-borisov/cyberborea'],
  [2020,'CAVIAR(t)','Andrey Rudyev','andrey-rudyev/caviart'],
  [2019,'2020 new year','','2020/2020'],
  [2019,'Nonrandom Stories','Alice Yufa','alice-yufa/nonrandom-stories'],
  [2019,'Pits','Pasmur Rachuiko','pasmur-rachuiko/pits'],
  [2019,'Dreams in weightlessness','Nadya Kosinskaya','nadya-kosinskaya/dreams-in-weightlessness'],
  [2019,'Artheism','Aleksandr Cipsone','aleksandr-cipsone/artheism'],
  [2019,'Hive','Alexander Belov','alexander-belov/hive'],
  [2019,'The Key to Eternity','Stas Kazimov','stas-kazimov/the-key-to-eternity'],
  [2019,'Bubbles on lap sports pants','Evgenii Butenko','evgenii-butenko/bubbles-on-lap-sports-pants'],
  [2019,'Landscape','Denis Uranov','denis-uranov/landscape'],
  [2019,'My Palace','Ilya Ovsyannikov','ilya-ovsyannikov/my-palace'],
  [2019,'IN MY LIFETIIIME','Robert Owusu III','robert-owusu/in-my-lifetiiime'],
  [2019,'There should be a name here','Tasha Kapushon','tasha-kapushon/there-should-be-a-name-here'],
  [2018,'happy New Year!','','happy-new-year/happy-new-year'],
  [2018,'Dinosaurs in the city','KaMi 1','kami1/dinosaurs-in-the-city'],
  [2018,'Sports mood','Margarita Baranova','margarita-baranova/sports-mood'],
  [2018,'In the village','Elizaveta Frolova','frolovaelizaveta/in-the-village'],
  [2018,'Point morphology','Igor Sever','igor-sever/point-morphology'],
  [2018,'Psycho','Andrey Pomulev','pomulev/psycho'],
  [2018,'Insomnia','Kristina Malygina','kristina-malygina/insomnia'],
  [2018,'Unconventional','Amy Pieterse','amy-pieterse/unconventional'],
  [2018,'Space','Anna Krasnaya','anna-krasnaya/space'],
  [2018,'Stunning view from the window','Anastasiya Zavjalova','nasty-zavjalova/stunning-view-from-the-window'],
  [2018,'Philosophy of color','Victor Khanyan','victor-khanyan/philosophy-of-color'],
  [2018,'Birds of my soul','Mila Severtseva','milasevertseva/birds-of-my-soul'],
  [2018,'Colors','George and Daria Yetoyevy-Orgish','george-and-daria-yetoyevy-orgish/colors'],
  [2018,'Installation art','Nastya Serge','nastya-serge/installation-art'],
  [2018,'Gadyonish','Vitaly Dobrov','vitalydobrov/gadyonish'],
  [2018,'Animal farm','Katerina Muravuova','katerina-muravuova/animal-farm'],
  [2018,'Building primitives','Nadya Albul','nadya-albul/building-primitives'],
  [2017,'Birdwatching','Andrey Lublinsky','andrey-lublinsky/andrey-lublinsky'],
  [2017,'Want to find the Way out – create','Anastasia Poliakova','want-to-find-the-way-out-create'],
  [2017,'Pigeon mail','','pigeon-mail/pigeon-mail'],
  [2017,'1984','Stas Bags','stas-bags/exhibition-1984'],
].map(([y, t, a, s]) => ({ y, t, a, s, url: `https://kzgallery.com/exhibitions/${s}/` }));

/* Other platforms: recognised by address, politely refused (for now) */
const PLATFORMS = [
  { re: /(^|\.)artsteps\.com$/, name: 'Artsteps', why: 'a 3D engine with its own walking controls; it can only be shown in a frame, and its guided tour has to be started by hand inside it', plan: 'planned: show it in the frame' },
  { re: /(^|\.)kunstmatrix\.com$/, name: 'Kunstmatrix', why: 'a 3D gallery engine with its own guided tour that starts inside its window', plan: 'planned: show it in the frame' },
  { re: /(^|\.)matterport\.com$/, name: 'Matterport', why: 'a 3D scan of a real space; it has a built-in guided tour that can be started by the address', plan: 'planned for the next version' },
  { re: /(^|\.)(voxels\.com|cryptovoxels\.com)$/, name: 'Voxels', why: 'a 3D metaverse world, not a set of panoramas', plan: 'planned: teleport tour by coordinates' },
  { re: /(^|\.)spatial\.io$/, name: 'Spatial', why: 'a 3D multiplayer world with its own controls' },
  { re: /(^|\.)oncyber\.io$/, name: 'Oncyber', why: 'a 3D gallery world with its own controls' },
  { re: /(^|\.)sketchfab\.com$/, name: 'Sketchfab', why: 'a viewer of single 3D models, not a walkable exhibition' },
  { re: /(^|\.)artsandculture\.google\.com$/, name: 'Google Arts & Culture', why: 'museum views run on Google Street View, which needs a paid Google key' },
  { re: /(^|\.)itch\.io$/, name: 'itch.io', why: 'a game page (Unity / Godot / downloadable builds); every game has its own controls' },
  { re: /(^|\.)(metmuseum\.org|artic\.edu|rijksmuseum\.nl|clevelandart\.org)$/, name: 'museum collection site', why: 'a collection website, not a 3D space', plan: 'planned: walk through the collection via its open API' },
  { re: /(^|\.)(artsy\.net|artbasel\.com|ocula\.com|artnet\.com)$/, name: 'art market / fair site', why: 'online viewing rooms are scrolling pages, not spaces to walk through' },
  { re: /(^|\.)(youtube\.com|youtu\.be|vimeo\.com)$/, name: 'video site', why: 'it is a video, there is nothing to walk through' },
  { re: /(^|\.)(instagram\.com|facebook\.com|vk\.com|x\.com|twitter\.com)$/, name: 'social network', why: 'it is a feed, not an exhibition space' },
];

const T = {
  marathon: '▶ MARATHON', enter: '▶ ENTER', pause: '❚❚ Pause', resume: '▶ Resume', enterBar: '▶ Enter',
  idleTitle: 'IDEAL VISITOR', idleSub: 'pick a gallery below, paste an address, or start a random marathon',
};

/* ---------------------------------------------------------------------
   JOURNAL
   --------------------------------------------------------------------- */
const $ = id => document.getElementById(id);
const journal = $('iv-log');
function log(text, cls = '', html = false) {
  const d = document.createElement('div');
  d.className = 'lg ' + cls;
  if (html) d.innerHTML = text; else d.textContent = text;
  journal.appendChild(d);
  while (journal.childNodes.length > 400) journal.removeChild(journal.firstChild);
  journal.scrollTop = journal.scrollHeight;
  return d;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtTime = s => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------------------------------------------------------------------
   CATALOG of KZ gallery VR exhibitions
   --------------------------------------------------------------------- */
const norm = s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function scoreRepoVsExh(repo, e) {
  const r = norm(repo); const [art, ex = ''] = e.s.split('/'); const a = norm(art), x = norm(ex);
  if (!r) return 0;
  if (x === r || a === r) return 100;
  if (x.length > 3 && (x.startsWith(r) || r.startsWith(x))) return 80;
  const ap = art.split(/[-_]/);
  if (ap.length > 1 && norm(ap[0].slice(0, 2) + ap.slice(1).join('')) === r) return 70;   // al+groznykh
  if (r.length > 3 && (x.includes(r) || a.includes(r))) return 60;
  return 0;
}
function exhForRepo(repo) {
  let best = null, bs = 0;
  EXH.forEach(e => { const s = scoreRepoVsExh(repo, e); if (s > bs) { bs = s; best = e; } });
  return bs >= 60 ? best : null;
}
const titleCase = s => s.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
function entryFor(repo) {
  const e = exhForRepo(repo);
  return { repo, url: PAGES_BASE + repo + '/', title: e ? e.t : titleCase(repo), artist: e ? e.a : '', year: e ? e.y : '', page: e ? e.url : '' };
}

// several repos may belong to one exhibition: keep the one whose name matches it best
function dedupe(list) {
  const best = new Map();
  list.forEach(c => {
    const e = exhForRepo(c.repo); if (!e) { best.set('repo:' + c.repo, c); return; }
    const sc = scoreRepoVsExh(c.repo, e), cur = best.get(e.s);
    if (!cur || sc > cur._sc || (sc === cur._sc && c.repo.length > cur.repo.length)) best.set(e.s, Object.assign(c, { _sc: sc }));
  });
  return [...best.values()];
}
const CAT = { list: [], ready: false, source: '' };
async function loadCatalog() {
  try {
    const r = await fetch(CATALOG_API, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const repos = await r.json();
    const names = repos.filter(x => x.has_pages && !x.fork && !SKIP_REPOS.includes(x.name)).map(x => x.name);
    if (!names.length) throw new Error('empty');
    CAT.list = dedupe(names.map(entryFor)); CAT.source = 'GitHub';
  } catch (e) {
    CAT.list = KNOWN_REPOS.map(entryFor); CAT.source = 'built-in list';
  }
  CAT.list.sort((a, b) => (b.year || 0) - (a.year || 0) || a.title.localeCompare(b.title));
  CAT.ready = true;
  return CAT.list;
}
function catalogFind(q) {
  const n = norm(q); if (!n) return null;
  return CAT.list.find(c => norm(c.repo) === n || norm(c.title) === n)
      || CAT.list.find(c => norm(c.title).includes(n) || norm(c.artist).includes(n) || norm(c.repo).includes(n)) || null;
}
function repoForExhibitionPage(slug) {
  const e = EXH.find(x => slug.startsWith(x.s)) || { s: slug };
  let best = null, bs = 0;
  CAT.list.forEach(c => { const s = scoreRepoVsExh(c.repo, e); if (s > bs) { bs = s; best = c; } });
  return { exh: EXH.find(x => slug.startsWith(x.s)) || null, entry: bs >= 60 ? best : null };
}
function suggestions(n = 3, exclude) {
  const pool = CAT.list.filter(c => c.repo !== exclude);
  const out = []; while (pool.length && out.length < n) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}
function suggestHtml(list) {
  return 'try: ' + list.map(c => `<a href="#" class="iv-sugg" data-url="${esc(c.url)}">${esc(c.title)}</a>`).join(' · ');
}

/* ---------------------------------------------------------------------
   PARSER: A-Frame exhibition (loc_N + a-sky + portals)
   --------------------------------------------------------------------- */
function parseExhibition(html, baseUrl) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const assets = {};
  doc.querySelectorAll('a-assets [id]').forEach(e => { const s = e.getAttribute('src'); if (s) assets[e.id] = new URL(s, baseUrl).href; });
  const ref = v => {
    if (!v) return null; v = v.trim();
    const m = v.match(/(?:^|;)\s*src\s*:\s*([^;]+)/); if (m) v = m[1].trim();
    if (v.startsWith('#')) return assets[v.slice(1)] || null;
    if (v.startsWith('url(')) v = v.slice(4, -1);
    return /\.(jpe?g|png|webp|mp3|ogg|wav|m4a)(\?|$)/i.test(v) ? new URL(v, baseUrl).href : null;
  };
  const vec = (s, d) => { const a = (s || d).trim().split(/[\s,]+/).map(Number); return a.length === 3 && a.every(isFinite) ? a : d.split(' ').map(Number); };
  const hasScene = !!doc.querySelector('a-scene');
  const af = [...doc.querySelectorAll('script[src]')].map(s => s.getAttribute('src')).find(s => /aframe/i.test(s)) || '';
  const afVer = (af.match(/(\d+\.\d+\.\d+)/) || [])[1] || '';

  const locs = []; let start = null;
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
      const sc = vec(p.getAttribute('scale'), '1 1 1')[0], rad = parseFloat(p.getAttribute('radius')) || 1;
      portals.push({ to, pos: vec(p.getAttribute('position'), '0 0 -10'), r: legacy ? Math.min(4, rad * sc) : 1.2 });
    });
    if (!start && (el.getAttribute('visible') || 'true') !== 'false') start = el.id;
    locs.push({ id: el.id, img, portals });
  });
  if (!locs.length) {
    const e = new Error(hasScene ? 'aframe-other' : 'no-aframe'); e.code = e.message; throw e;
  }
  const ids = new Set(locs.map(l => l.id));
  locs.forEach(l => l.portals = l.portals.filter(p => ids.has(p.to) && p.to !== l.id));
  const snd = doc.querySelector('a-sound[src]');
  const sound = snd ? ref(snd.getAttribute('src')) : ref((doc.querySelector('[sound]') || { getAttribute() {} }).getAttribute('sound'));
  const title = (doc.querySelector('title') || {}).textContent || '';
  return { base: baseUrl, start: start || locs[0].id, sound, locs, afVer, title: title.trim(), legacy: !!doc.querySelector('[portal_legacy]') };
}
function buildRoute(g) {
  const by = Object.fromEntries(g.locs.map(l => [l.id, l])); const order = [], seen = new Set();
  const dfs = id => { seen.add(id); order.push(id); by[id].portals.forEach(p => { if (!seen.has(p.to)) dfs(p.to); }); };
  dfs(g.start); g.locs.forEach(l => { if (!seen.has(l.id)) dfs(l.id); });
  return order;
}

/* ---------------------------------------------------------------------
   RENDERER (raw WebGL: equirectangular panorama + portal spheres)
   --------------------------------------------------------------------- */
const stage = $('vp-stage'), canvas = $('vp-canvas');
const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
const VS = `attribute vec2 p; varying vec2 v; void main(){ v=p; gl_Position=vec4(p,0.,1.); }`;
const FS = `
precision highp float;
varying vec2 v;
uniform vec3 uF, uR, uU, uCam; uniform vec2 uTan; uniform float uFade, uTime;
uniform sampler2D uPano, uT0, uT1, uT2, uT3; uniform vec4 uP[4];
const float PI = 3.14159265359;
vec3 pano(sampler2D t, vec3 d){ float u = fract(atan(d.z, d.x)/(2.0*PI)); float w = acos(clamp(d.y,-1.0,1.0))/PI; return texture2D(t, vec2(u,w)).rgb; }
float hit(vec3 o, vec3 d, vec4 s){ if (s.w <= 0.0) return -1.0; vec3 oc = o - s.xyz; float b = dot(oc,d); float c = dot(oc,oc) - s.w*s.w; float h = b*b - c; if (h < 0.0) return -1.0; float t = -b - sqrt(h); return t > 0.0 ? t : -1.0; }
vec3 portalCol(sampler2D t, vec3 n, vec3 d){ float a = uTime*0.35; float c = cos(a), s = sin(a); vec3 q = vec3(-(c*n.x + s*n.z), n.y, -s*n.x + c*n.z); float rim = pow(1.0 - abs(dot(n,-d)), 2.5); return pano(t,q)*(0.85 + 0.15*dot(n,-d)) + vec3(0.6,0.9,1.0)*rim*0.9; }
void main(){
  vec3 d = normalize(uF + v.x*uTan.x*uR + v.y*uTan.y*uU);
  vec3 col = pano(uPano, d); float best = 1e9, t;
  t = hit(uCam,d,uP[0]); if (t > 0.0 && t < best){ best = t; col = portalCol(uT0, normalize(uCam + d*t - uP[0].xyz), d); }
  t = hit(uCam,d,uP[1]); if (t > 0.0 && t < best){ best = t; col = portalCol(uT1, normalize(uCam + d*t - uP[1].xyz), d); }
  t = hit(uCam,d,uP[2]); if (t > 0.0 && t < best){ best = t; col = portalCol(uT2, normalize(uCam + d*t - uP[2].xyz), d); }
  t = hit(uCam,d,uP[3]); if (t > 0.0 && t < best){ best = t; col = portalCol(uT3, normalize(uCam + d*t - uP[3].xyz), d); }
  gl_FragColor = vec4(mix(col, vec3(0.0), uFade), 1.0);
}`;
const U = {};
function initGL() {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  ['uF', 'uR', 'uU', 'uCam', 'uTan', 'uFade', 'uTime', 'uPano', 'uT0', 'uT1', 'uT2', 'uT3', 'uP'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
  ['uPano', 'uT0', 'uT1', 'uT2', 'uT3'].forEach((n, i) => gl.uniform1i(U[n], i));
}
let blackTex = null;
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
async function loadTexture(url) { const img = await fetchImage(url); return { t: uploadTexture(img), w: img.width, h: img.height }; }

/* ---------------------------------------------------------------------
   CAMERA + AGENT
   --------------------------------------------------------------------- */
const cam = { yaw: 0, pitch: 0, pos: [0, 0, 0], fade: 1 };
const S = { entry: null, g: null, by: {}, tex: {}, route: [], idx: 0, cur: null, portal: null,
  phase: 'idle', t: 0, from: null, to: null, speed: 1, paused: false, started: false, time: 0,
  ready: false, marathon: null, token: 0 };

const ease = x => x < 0 ? 0 : x > 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * x);
const lerp = (a, b, k) => a + (b - a) * k;
const wrapPi = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const dirAngles = ([x, y, z]) => ({ yaw: Math.atan2(-x, -z), pitch: Math.max(-1.4, Math.min(1.4, Math.atan2(y, Math.hypot(x, z)))) });
const portalTo = (a, b) => (S.by[a].portals || []).find(p => p.to === b) || null;

function setPhase(name) {
  S.phase = name; S.t = 0;
  if (name === 'arrive') S.from = { pitch: cam.pitch, fade: cam.fade };
  if (name === 'look') S.from = { yaw: cam.yaw, pitch: cam.pitch };
  if (name === 'turn') {
    const next = S.route[S.idx + 1]; S.portal = next ? portalTo(S.cur, next) : null;
    if (!S.portal) { setPhase(next ? 'leave' : 'finish'); return; }
    const a = dirAngles(S.portal.pos);
    S.from = { yaw: cam.yaw, pitch: cam.pitch }; S.to = { yaw: cam.yaw + wrapPi(a.yaw - cam.yaw), pitch: a.pitch };
  }
  if (name === 'approach') S.from = { pos: cam.pos.slice() };
  if (name === 'leave' || name === 'finish') S.from = { fade: cam.fade };
  updateHud();
}
function enterLoc(i) {
  S.idx = i; S.cur = S.route[i]; cam.pos = [0, 0, 0]; setPhase('arrive');
  if (S.started) log(`  room ${i + 1}/${S.route.length} · ${S.cur}` + (S.by[S.cur].portals.length ? ` · portals → ${S.by[S.cur].portals.map(p => p.to.replace('loc_', '')).join(', ')}` : ''), 'dim');
}
function step(dt) {
  if (S.phase === 'idle') { cam.yaw -= dt * 0.04; cam.fade = lerp(cam.fade, S.cur ? 0.45 : 1, Math.min(1, dt * 1.5)); return; }
  if (S.paused || S.phase === 'done') return;
  dt *= S.speed; S.t += dt;
  const p = k => Math.min(1, S.t / TIME[k]);
  switch (S.phase) {
    case 'arrive': { const k = p('arrive'), e = ease(k); cam.fade = lerp(S.from.fade, 0, e); cam.pitch = lerp(S.from.pitch, 0, e); cam.yaw -= dt * 0.08; if (k >= 1) setPhase('look'); break; }
    case 'look': { const k = p('look'); cam.yaw = S.from.yaw - 2 * Math.PI * ease(k); cam.pitch = S.from.pitch + Math.sin(k * Math.PI * 2) * 0.12; if (k >= 1) setPhase('turn'); break; }
    case 'turn': { const k = p('turn'), e = ease(k); cam.yaw = lerp(S.from.yaw, S.to.yaw, e); cam.pitch = lerp(S.from.pitch, S.to.pitch, e); if (k >= 1) setPhase('approach'); break; }
    case 'approach': {
      const k = p('approach'), e = k * k, tgt = S.portal.pos.map(c => c * 0.82);
      cam.pos = S.from.pos.map((c, j) => lerp(c, tgt[j], e)); if (k > 0.7) cam.fade = (k - 0.7) / 0.3;
      if (k >= 1) { cam.fade = 1; S.idx + 1 < S.route.length ? enterLoc(S.idx + 1) : setPhase('finish'); }
      break;
    }
    case 'leave': { const k = p('leave'); cam.fade = lerp(S.from.fade, 1, k); if (k >= 1) enterLoc(S.idx + 1); break; }
    case 'finish': {
      const k = p('leave'); cam.fade = lerp(S.from.fade, S.marathon ? 1 : 0.6, k); cam.yaw -= dt * 0.04; audio.volume = Math.max(0, 1 - k);
      if (k >= 1) { S.phase = 'done'; onGalleryDone(); }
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
  const Up = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]];
  const ty = Math.tan(FOV_V / 2);
  gl.uniform3fv(U.uF, F); gl.uniform3fv(U.uR, R); gl.uniform3fv(U.uU, Up); gl.uniform3fv(U.uCam, cam.pos);
  gl.uniform2f(U.uTan, ty * w / h, ty); gl.uniform1f(U.uFade, Math.max(0, Math.min(1, cam.fade))); gl.uniform1f(U.uTime, S.time);
  const cur = S.cur && S.by[S.cur], tx = id => (S.tex[id] && S.tex[id].t) || blackTex;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, cur ? tx(cur.id) : blackTex);
  let ports = cur ? cur.portals.slice() : [];
  if (S.portal) ports.sort((a, b) => (b === S.portal) - (a === S.portal));
  ports = ports.slice(0, MAX_PORTALS);
  const P = new Float32Array(16);
  for (let i = 0; i < MAX_PORTALS; i++) {
    const pr = ports[i]; gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, pr ? tx(pr.to) : blackTex);
    if (pr) P.set([pr.pos[0], pr.pos[1], pr.pos[2], pr.r], i * 4);
  }
  gl.uniform4fv(U.uP, P); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
let last = performance.now();
function frame(now) { const dt = Math.min(0.1, (now - last) / 1000); last = now; S.time += dt; step(dt); render(); requestAnimationFrame(frame); }

/* ---------------------------------------------------------------------
   ANALYSIS: address -> gallery or refusal
   --------------------------------------------------------------------- */
async function analyse(raw) {
  raw = (raw || '').trim(); if (!raw) return null;
  log('> ' + raw, 'cmd');
  let url;
  try { url = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : (/\.[a-z]{2,}(\/|$)/i.test(raw) ? 'https://' + raw : 'x:')); } catch { url = null; }

  if (!url || url.protocol === 'x:') {                        // not an address: search the catalog by name
    const c = catalogFind(raw);
    if (c) { log(`  this is not an address, but I know a KZ gallery exhibition called "${c.title}"`); return { entry: c }; }
    log('  this is not a gallery address. Paste a link starting with https://', 'warn');
    log(suggestHtml(suggestions()), 'dim', true); return null;
  }
  const host = url.hostname.replace(/^www\./, '');
  const pagesHost = new URL(PAGES_BASE).host;

  // 1. KZ gallery VR version
  if (url.host === pagesHost) {
    const repo = url.pathname.split('/').filter(Boolean)[0];
    if (!repo) { log('  this is the root of KZ gallery VR site, not an exhibition', 'warn'); log(suggestHtml(suggestions()), 'dim', true); return null; }
    log('  recognised: KZ gallery VR exhibition');
    return { entry: CAT.list.find(c => c.repo === repo) || entryFor(repo) };
  }
  // 2. KZ gallery website
  if (host === 'kzgallery.com') {
    const m = url.pathname.replace(/^\/ru\//, '/').match(/^\/exhibitions\/(.+?)\/?$/);
    if (!m) {
      log('  this is KZ gallery website, but not an exhibition page.');
      log(`  ${CAT.list.length} VR exhibitions are known — pick one, or press MARATHON to walk through them in random order.`, 'ok');
      log(suggestHtml(suggestions()), 'dim', true); return null;
    }
    log('  recognised: KZ gallery exhibition page');
    log('  looking for its VR version…', 'dim');
    const { exh, entry } = repoForExhibitionPage(m[1]);
    if (entry) { log(`  found ${entry.url}`); return { entry }; }
    log(`  "${exh ? exh.t : m[1]}" has no VR version I could find — the visitor can only walk through VR exhibitions.`, 'warn');
    log(suggestHtml(suggestions()), 'dim', true); return null;
  }
  // 3. known platforms
  const pf = PLATFORMS.find(p => p.re.test(host));
  if (pf) {
    log(`  recognised: ${pf.name} — ${pf.why}.`, 'warn');
    log(`  the visitor can't walk through it yet${pf.plan ? ' (' + pf.plan + ')' : ''}. Try another address.`, 'warn');
    log(suggestHtml(suggestions()), 'dim', true); return null;
  }
  // 4. unknown site: try to read it as an A-Frame panorama exhibition
  log(`  unknown site ${host} — trying to read it…`, 'dim');
  return { entry: { repo: null, url: url.href, title: host, artist: '', year: '', page: '' }, unknown: true };
}

async function prepare(entry, opts = {}) {
  const my = ++S.token;
  stopWalk(); S.ready = false; S.entry = entry;
  showSplash(entry, 'loading…', false);
  let html, finalUrl = entry.url;
  try {
    const r = await fetch(entry.url, { mode: 'cors' });
    if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { code: 'http', status: r.status });
    html = await r.text(); finalUrl = r.url || entry.url;
  } catch (e) {
    if (my !== S.token) return false;
    if (e.code === 'http') log(`  the site answered ${e.status} — the page is not available.`, 'err');
    else log('  the browser is not allowed to read this site (it does not share its content with other sites).', 'err');
    log('  this one does not fit — suggest another address.', 'warn');
    if (!opts.quiet) log(suggestHtml(suggestions(3, entry.repo)), 'dim', true);
    showIdle(); return false;
  }
  if (my !== S.token) return false;
  let g;
  try { g = parseExhibition(html, finalUrl); }
  catch (e) {
    if (e.code === 'aframe-other') log('  it is an A-Frame scene, but not built from panoramas and portals — the visitor does not know how to move there.', 'err');
    else log('  no walkable panorama exhibition found on this page.', 'err');
    log('  this one does not fit — suggest another address.', 'warn');
    if (!opts.quiet) log(suggestHtml(suggestions(3, entry.repo)), 'dim', true);
    showIdle(); return false;
  }
  if (entry.title === new URL(finalUrl).host && g.title) entry.title = g.title;
  const route = buildRoute(g), nPortals = g.locs.reduce((s, l) => s + l.portals.length, 0);
  const meta = [entry.title, entry.artist, entry.year].filter(Boolean).join(' · ');
  if (!opts.quiet) log(`  ${meta}`, 'ok');
  log(`  scene: A-Frame${g.afVer ? ' ' + g.afVer : ''}, ${g.locs.length} panoramic rooms, ${nPortals} portals${g.legacy ? ' (old type)' : ''}` + (g.sound ? `, soundtrack ${decodeURIComponent(g.sound.split('/').pop())}` : ', no sound'));
  const per = TIME.arrive + TIME.look + TIME.turn + TIME.approach;
  log(`  route: ${route.map(id => id.replace('loc_', '')).join(' → ')} · about ${fmtTime(route.length * per / S.speed)} at ${S.speed}×`);

  // load panoramas
  const line = log('  loading panoramas 0/' + route.length, 'dim');
  const by = Object.fromEntries(g.locs.map(l => [l.id, l])), tex = {};
  let done = 0, failed = 0, size = '';
  await Promise.all(route.map(id => loadTexture(by[id].img).then(t => { tex[id] = t; size = size || `${t.w}×${t.h}`; })
    .catch(e => { failed++; if (my === S.token) log(`  ! ${decodeURIComponent(by[id].img.split('/').pop())}: ${e.message}`, 'err'); })
    .finally(() => { done++; line.textContent = `  loading panoramas ${done}/${route.length}`; })));
  if (my !== S.token) { Object.values(tex).forEach(t => gl.deleteTexture(t.t)); return false; }
  if (failed === route.length) {
    log('  the panoramas could not be loaded (the site does not allow it).', 'err'); log('  this one does not fit — suggest another address.', 'warn');
    showIdle(); return false;
  }
  line.textContent = `  panoramas loaded: ${route.length - failed}/${route.length}${size ? ', ' + size + ' px' : ''}`;
  Object.values(S.tex).forEach(t => gl.deleteTexture(t.t));
  S.g = g; S.by = by; S.tex = tex; S.route = route.filter(id => tex[id]); S.cur = S.route[0]; S.portal = null;
  S.ready = true;
  if (g.sound) audio.src = g.sound; else audio.removeAttribute('src');
  showSplash(entry, '', true);
  if (!opts.quiet) log('  ready. Press ENTER to let the visitor in.', 'ok');
  if (entry.repo) input.value = entry.url;
  return true;
}

/* ---------------------------------------------------------------------
   WALK CONTROL, MARATHON
   --------------------------------------------------------------------- */
const splash = $('vp-splash'), endBox = $('vp-end'), hud = $('vp-hud'), input = $('iv-url');
const bPlay = $('b-play'), bNext = $('b-next'), bSkip = $('b-skip'), bMara = $('b-marathon'), bSound = $('b-sound'), rSpeed = $('r-speed');
const audio = new Audio(); audio.loop = true; audio.preload = 'auto';
let soundOn = true, logoFailed = false;
$('vp-logo').addEventListener('error', () => { logoFailed = true; if (S.entry && S.entry.repo) { $('vp-logo').style.display = 'none'; $('vp-logo-text').style.display = 'block'; } });

function showSplash(entry, status, canEnter) {
  const kz = !!(entry && entry.repo);
  $('vp-logo').style.display = kz && !logoFailed ? '' : 'none';
  $('vp-logo-text').style.display = kz && logoFailed ? 'block' : 'none';
  $('vp-title').textContent = entry ? entry.title.toUpperCase() : T.idleTitle;
  $('vp-sub').textContent = entry ? [entry.artist, entry.year, kz ? 'KZ gallery VR' : ''].filter(Boolean).join(' · ') : T.idleSub;
  const btn = $('vp-enter');
  btn.textContent = entry ? T.enter : T.marathon; btn.disabled = entry ? !canEnter : !CAT.ready;
  $('vp-status').textContent = status || '';
  splash.classList.remove('hidden'); endBox.classList.add('hidden');
  bPlay.disabled = !(entry ? canEnter : CAT.ready); bPlay.textContent = T.enterBar;
}
function showIdle() {
  if (S.marathon) return;
  S.entry = null; S.ready = false; S.cur = null; S.phase = 'idle'; showSplash(null, '', false);
}
function stopWalk() {
  S.started = false; S.paused = false; S.phase = 'idle'; S.portal = null; audio.pause();
  bNext.disabled = true; bSkip.disabled = !S.marathon; updateHud();
}
function startWalk() {
  if (!S.ready) return;
  splash.classList.add('hidden'); endBox.classList.add('hidden');
  S.started = true; S.paused = false; S.portal = null; cam.fade = 1;
  bPlay.disabled = false; bNext.disabled = false; bPlay.textContent = T.pause;
  if (S.g.sound) { audio.currentTime = 0; audio.volume = 1; audio.muted = !soundOn; audio.play().catch(() => {}); }
  log(`▶ visitor enters "${S.entry.title}"`, 'ok');
  enterLoc(0); stage.focus({ preventScroll: true });
}
function onGalleryDone() {
  audio.pause();
  log(`■ "${S.entry.title}" visited: ${S.route.length} rooms`, 'ok');
  S.started = false; bNext.disabled = true; bPlay.textContent = T.enterBar; updateHud();
  if (S.marathon) { marathonNext(); return; }
  $('vp-end-text').innerHTML = `The visitor has walked through <b>${esc(S.entry.title)}</b>.<br>Where next?`;
  const more = $('vp-more');
  if (S.entry.page) { more.href = S.entry.page; more.textContent = 'Exhibition page →'; } else { more.href = 'https://kzgallery.com/exhibitions/'; more.textContent = 'KZ gallery exhibitions →'; }
  endBox.classList.remove('hidden');
}
function togglePause() {
  if (!S.started) { if (S.ready) startWalk(); else if (!S.entry && CAT.ready) startMarathon(); return; }
  if (S.phase === 'done') return;
  S.paused = !S.paused;
  if (!S.paused) {
    if (S.phase === 'look') { const k = Math.min(1, S.t / TIME.look); S.from.yaw = cam.yaw + 2 * Math.PI * ease(k); S.from.pitch = cam.pitch - Math.sin(k * Math.PI * 2) * 0.12; }
    else if (S.phase === 'turn' || S.phase === 'arrive') setPhase(S.phase);
    if (S.marathon) S.marathon.paused = false;
  }
  bPlay.textContent = S.paused ? T.resume : T.pause;
  S.paused ? audio.pause() : audio.play().catch(() => {});
  updateHud();
}
function nextRoom() {
  if (!S.started || S.phase === 'done') return;
  if (S.paused) togglePause();
  if (['arrive', 'look'].includes(S.phase)) setPhase('turn'); else if (S.phase === 'turn') setPhase('approach');
}
function updateHud() {
  if (!S.started) { hud.textContent = S.marathon ? `marathon ${S.marathon.i + 1}/${S.marathon.list.length}` : ''; return; }
  hud.textContent = (S.marathon ? `${S.marathon.i + 1}/${S.marathon.list.length} · ` : '') + `${S.entry.title} · room ${S.idx + 1}/${S.route.length}` +
    (S.paused ? ' · paused' : '') + (S.speed !== 1 ? ` · ${S.speed}×` : '');
}

async function startMarathon() {
  if (!CAT.ready) return;
  const list = CAT.list.slice(); for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  S.marathon = { list, i: -1, ok: 0, skipped: 0, prevSpeed: S.speed };
  bMara.classList.add('on'); bSkip.disabled = false;
  setSpeed(Math.max(S.speed, MARATHON_SPEED));
  log(`▶ MARATHON: ${list.length} KZ gallery VR exhibitions in random order, ${S.speed}×`, 'ok');
  marathonNext();
}
async function marathonNext() {
  const M = S.marathon; if (!M) return;
  M.i++;
  if (M.i >= M.list.length) { endMarathon(true); return; }
  const c = M.list[M.i];
  log(`— ${M.i + 1}/${M.list.length} · ${c.title}${c.artist ? ' · ' + c.artist : ''}${c.year ? ' · ' + c.year : ''}`, 'cmd');
  input.value = c.url;
  const ok = await prepare(c, { quiet: true });
  if (S.marathon !== M) return;
  if (!ok) { M.skipped++; log('  skipped', 'dim'); await sleep(400); marathonNext(); return; }
  M.ok++;
  await sleep(1200 / S.speed);                // let the title card be seen
  if (S.marathon === M) startWalk();
}
function endMarathon(finished) {
  const M = S.marathon; if (!M) return;
  S.marathon = null; bMara.classList.remove('on'); bSkip.disabled = true; setSpeed(M.prevSpeed);
  log(finished ? `■ MARATHON finished: ${M.ok} exhibitions visited, ${M.skipped} skipped` : `■ marathon stopped after ${M.ok} exhibitions`, 'ok');
  stopWalk();
  if (finished) {
    $('vp-end-text').innerHTML = `Marathon finished: the visitor has walked through <b>${M.ok}</b> exhibitions.`;
    const more = $('vp-more'); more.href = 'https://kzgallery.com/exhibitions/'; more.textContent = 'KZ gallery exhibitions →';
    endBox.classList.remove('hidden');
  } else if (S.ready) showSplash(S.entry, '', true); else showIdle();
}

async function go(raw) {
  if (S.marathon) endMarathon(false);
  const a = await analyse(raw);
  if (a && a.entry) await prepare(a.entry);
}

/* ---------------------------------------------------------------------
   UI WIRING
   --------------------------------------------------------------------- */
function setSpeed(v) { S.speed = Math.max(0.25, Math.min(4, Math.round(v * 4) / 4)); rSpeed.value = S.speed; $('t-speed').textContent = S.speed + '×'; updateHud(); }
function toggleSound() { soundOn = !soundOn; audio.muted = !soundOn; bSound.classList.toggle('on', soundOn); }
function toggleFull() {
  if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else (stage.requestFullscreen || stage.webkitRequestFullscreen).call(stage);
}
$('vp-enter').onclick = () => (S.entry ? startWalk() : startMarathon());
bPlay.onclick = togglePause;
bNext.onclick = nextRoom;
bSkip.onclick = () => { if (S.marathon) { log('  skipped by you', 'dim'); stopWalk(); marathonNext(); } };
bMara.onclick = () => (S.marathon ? endMarathon(false) : startMarathon());
bSound.onclick = toggleSound;
rSpeed.oninput = () => setSpeed(parseFloat(rSpeed.value));
$('b-full').onclick = toggleFull;
$('b-clean').onclick = () => {
  const u = new URL(location.href); u.searchParams.set('clean', '1'); u.hash = '';
  if (S.entry && S.entry.url) u.searchParams.set('url', S.entry.url);
  window.open(u.href, 'visitor_clean', 'width=1920,height=1080,menubar=no,toolbar=no,location=no,status=no');
};
$('vp-again').onclick = startWalk;
$('vp-next-gal').onclick = () => { const s = suggestions(1, S.entry && S.entry.repo)[0]; if (s) go(s.url); };
$('vp-close').onclick = () => { endBox.classList.add('hidden'); if (S.ready) showSplash(S.entry, '', true); else showIdle(); };

$('iv-form').addEventListener('submit', e => { e.preventDefault(); go(input.value); });
document.addEventListener('click', e => {
  const a = e.target.closest('.iv-sugg, .iv-chip'); if (!a) return;
  e.preventDefault(); input.value = a.dataset.url; go(a.dataset.url);
});
$('iv-all').addEventListener('change', e => { if (e.target.value) { input.value = e.target.value; go(e.target.value); e.target.value = ''; } });

document.addEventListener('keydown', e => {
  if (e.target === input) return;                         // typing an address
  if (e.target.tagName === 'SELECT') return;
  const k = e.key;
  if (k === 'Enter') { e.preventDefault(); if (!S.started) togglePause(); }
  else if (k === ' ' && S.started) { e.preventDefault(); togglePause(); }
  else if ((k === 'ArrowRight' || k === 'n' || k === 'N') && S.started) { e.preventDefault(); e.shiftKey ? bSkip.click() : nextRoom(); }
  else if (k === '+' || k === '=') setSpeed(S.speed + 0.25);
  else if (k === '-' || k === '_') setSpeed(S.speed - 0.25);
  else if (k === 'm' || k === 'M') toggleSound();
  else if (k === 'f' || k === 'F') toggleFull();
  else if (k === 'r' || k === 'R') bMara.click();
  else if (k === 'Escape' && S.marathon) endMarathon(false);
});

let drag = null;
stage.addEventListener('pointerdown', e => {
  if (e.target !== canvas || (S.started && !S.paused)) return;
  drag = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch }; stage.classList.add('dragging'); stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', e => {
  if (document.body.classList.contains('clean')) { stage.classList.add('show-cursor'); clearTimeout(stage._ct); stage._ct = setTimeout(() => stage.classList.remove('show-cursor'), 1500); }
  if (!drag) return;
  const k = FOV_V / stage.clientHeight;
  cam.yaw = drag.yaw + (e.clientX - drag.x) * k; cam.pitch = Math.max(-1.3, Math.min(1.3, drag.pitch + (e.clientY - drag.y) * k));
});
const endDrag = () => { drag = null; stage.classList.remove('dragging'); };
stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);

/* ---------------------------------------------------------------------
   BOOT
   --------------------------------------------------------------------- */
if (Q.has('clean')) document.body.classList.add('clean');

async function boot() {
  if (!gl) { $('vp-status').textContent = 'WebGL is not available in this browser'; log('WebGL is not available in this browser', 'err'); return; }
  const lg = $('vp-logo'); if (lg.complete && !lg.naturalWidth) logoFailed = true;
  initGL();
  blackTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blackTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  requestAnimationFrame(frame);
  [['b-play', 'Start / pause (Enter, Space)'], ['b-next', 'Next room (\u2192)'], ['b-marathon', 'Marathon: all exhibitions in random order (R)'],
   ['b-skip', 'Skip to the next gallery \u2014 during a marathon (Shift+\u2192)'], ['b-sound', 'Sound on/off (M)'], ['b-full', 'Fullscreen (F)'],
   ['b-clean', 'Open a clean window 1920\u00D71080']].forEach(([id, t]) => { const b = $(id); if (b) b.title = t; });
  $('vp-logo-text').textContent = 'KZ gallery'; $('vp-logo').alt = 'KZ gallery';
  showSplash(null, 'reading the KZ gallery catalog…', false);
  log('Ideal Visitor is ready to take an address.', 'ok');
  log('reading the KZ gallery catalog…', 'dim');
  await loadCatalog();
  log(`  ${CAT.list.length} VR exhibitions known (${CAT.source})`, 'dim');

  // chips (featured) + full list
  const chips = $('iv-chips');
  const sel0 = $('iv-all');
  FEATURED.map(t => CAT.list.find(c => c.title === t)).filter(Boolean).forEach(c => {
    const a = document.createElement('a'); a.href = '#'; a.className = 'iv-chip'; a.dataset.url = c.url;
    a.textContent = c.title; a.title = [c.artist, c.year].filter(Boolean).join(', '); chips.insertBefore(a, sel0);
  });
  const sel = $('iv-all');
  sel.options[0].textContent = `All KZ gallery VR (${CAT.list.length}) ▾`;
  CAT.list.forEach(c => { const o = document.createElement('option'); o.value = c.url; o.textContent = `${c.year ? c.year + ' · ' : ''}${c.title}${c.artist ? ' — ' + c.artist : ''}`; sel.appendChild(o); });

  showSplash(null, '', false);
  log('type or paste a gallery address, pick one below, or press MARATHON.', 'dim');
  const start = Q.get('url'); if (start) { input.value = start; go(start); }
}
boot();

window.__visitor = { S, cam, TIME, CAT, setSpeed, go, startMarathon };
})();
