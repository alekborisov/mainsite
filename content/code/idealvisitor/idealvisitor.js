/* =====================================================================
   IDEAL VISITOR — agent that takes a gallery address, analyses it,
   and walks through it in the player (or explains why it can't).
   Page: pages/idealvisitor.html. Settings are right below.
   The gallery lists live in galleries/ next to this file (one file per section button);
   this file is the player itself and normally does not need to change when lists grow.
   ===================================================================== */
(() => {
'use strict';
const SCRIPT_SRC = (document.currentScript && document.currentScript.src) || '';

/* ---------------------------------------------------------------------
   SETTINGS
   --------------------------------------------------------------------- */
const Q = new URLSearchParams(location.search);
const KZ_USER   = 'kzgallery';
const PAGES_BASE = Q.get('pagesBase') || 'https://kzgallery.github.io/';           // where VR versions live
const CATALOG_API = Q.get('catalog') || `https://api.github.com/users/${KZ_USER}/repos?per_page=100`;
// gallery lists: filled from galleries/*.js when the page starts (see loadData)
let KNOWN_REPOS = [], SKIP_REPOS = [], KZ_PAGES = [], EXH = [], REPO_EXH = {}, SF_LIST = [], SECTIONS = [];
const SECTION_LISTS = {};          // section id -> list of entries (KZ gallery is built from GitHub instead)
const SF_API_VERSION = '1.12.1';
const SF_TIME = { fly: 4, dwell: 9, look: 4.5 };      // Sketchfab walk, seconds at 1x

// timings at speed 1x, seconds
const TIME = { arrive: 1.4, look: 28, turn: 3.2, approach: 2.6, leave: 0.9 };
const MARATHON_SPEED = 2;        // speed set when a marathon starts (can be changed with the slider)
const FOV_V = 70 * Math.PI / 180;
const MAX_PORTALS = 4;


/* Other platforms: recognised by address, politely refused (for now) */
const PLATFORMS = [
  { re: /(^|\.)artsteps\.com$/, name: 'Artsteps', why: 'a 3D engine with its own walking controls; it can only be shown in a frame, and its guided tour has to be started by hand inside it', plan: 'planned: show it in the frame' },
  { re: /(^|\.)kunstmatrix\.com$/, name: 'Kunstmatrix', why: 'a 3D gallery engine with its own guided tour that starts inside its window', plan: 'planned: show it in the frame' },
  { re: /(^|\.)matterport\.com$/, name: 'Matterport', why: 'a 3D scan of a real space; it has a built-in guided tour that can be started by the address', plan: 'planned for the next version' },
  { re: /(^|\.)(voxels\.com|cryptovoxels\.com)$/, name: 'Voxels', why: 'a 3D metaverse world, not a set of panoramas', plan: 'planned: teleport tour by coordinates' },
  { re: /(^|\.)spatial\.io$/, name: 'Spatial', why: 'a 3D multiplayer world with its own controls' },
  { re: /(^|\.)oncyber\.io$/, name: 'Oncyber', why: 'a 3D gallery world with its own controls' },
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
  if (REPO_EXH[repo]) { const e = EXH.find(x => x.s === REPO_EXH[repo]); if (e) return e; }
  let best = null, bs = 0;
  EXH.forEach(e => { const s = scoreRepoVsExh(repo, e); if (s > bs) { bs = s; best = e; } });
  return bs >= 60 ? best : null;
}
const titleCase = s => s.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
const addr = c => (c && (c.page || c.url)) || '';
function pageEntry(e) { return { type: 'ipn', repo: null, url: e.url, title: e.t, artist: e.a, year: e.y, page: e.url }; }
function entryFor(repo) {
  const e = exhForRepo(repo);
  return { repo, url: PAGES_BASE + repo + '/', title: e ? e.t : titleCase(repo), artist: e ? e.a : '', year: e ? e.y : '', page: e ? e.url : '' };
}

// several repos may belong to one exhibition: keep the one whose name matches it best
function dedupe(list) {
  const best = new Map();
  list.forEach(c => {
    const e = exhForRepo(c.repo); if (!e) { best.set('repo:' + c.repo, c); return; }
    const sc = REPO_EXH[c.repo] ? 100 : scoreRepoVsExh(c.repo, e), cur = best.get(e.s);
    if (!cur || sc > cur._sc || (sc === cur._sc && c.repo.length > cur.repo.length)) best.set(e.s, Object.assign(c, { _sc: sc }));
  });
  return [...best.values()];
}
const CAT = { list: [], ready: false, source: '' };

/* ---------------------------------------------------------------------
   GALLERY LISTS (galleries/*.js): plain script files, so they also work when the page is opened from disk
   --------------------------------------------------------------------- */
const DATA_BASE = SCRIPT_SRC ? new URL('galleries/', SCRIPT_SRC).href : 'galleries/';
const loadScript = src => new Promise(res => { const sc = document.createElement('script'); sc.src = src; sc.onload = () => res(true); sc.onerror = () => res(false); document.head.appendChild(sc); });
const commonsUrl = f => 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(f.replace(/ /g, '_')).replace(/%2C/g, ',').replace(/%26/g, '&');
function normEntry(e) {
  const t = e.type || (e.uid ? 'sf' : e.rooms ? 'wm' : 'kz');
  if (t === 'sf') return { ...e, type: 'sf', place: e.place || '', url: 'https://sketchfab.com/3d-models/' + e.uid };
  if (t === 'wm') return { ...e, type: 'wm', place: e.place || '', url: e.url || commonsUrl(e.rooms[0]) };
  return { ...e, type: 'kz', repo: null, artist: e.artist || '', year: e.year || '', page: e.page || '' };
}
async function loadData() {
  if (!window.IV_SECTIONS) await loadScript(DATA_BASE + 'sections.js');
  SECTIONS = window.IV_SECTIONS || [{ id: 'kzgallery', name: 'KZ gallery' }];
  const D = window.IV_DATA = window.IV_DATA || {};
  for (const sec of SECTIONS) if (!D[sec.id]) { if (!await loadScript(DATA_BASE + sec.id + '.js')) log(`  ! could not read galleries/${sec.id}.js`, 'err'); }
  const kz = D.kzgallery || {};
  KNOWN_REPOS = kz.knownRepos || []; SKIP_REPOS = kz.skipRepos || []; KZ_PAGES = kz.pages || []; REPO_EXH = kz.repoExh || {};
  EXH = (kz.exhibitions || []).map(([y, t, a, s]) => ({ y, t, a, s, url: `https://kzgallery.com/exhibitions/${s}/` }));
  SECTIONS.forEach(sec => { if (sec.id !== 'kzgallery') SECTION_LISTS[sec.id] = (Array.isArray(D[sec.id]) ? D[sec.id] : []).map(normEntry); });
  SF_LIST = SECTION_LISTS.sketchfab || [];
}
// everything the visitor can walk through: KZ gallery catalog + all other sections (no duplicates)
function allEntries() {
  const seen = new Set(), out = [];
  CAT.list.concat(...Object.values(SECTION_LISTS)).forEach(c => { const k = addr(c); if (!seen.has(k)) { seen.add(k); out.push(c); } });
  return out;
}
async function loadCatalog() {
  // the list of repos is remembered in the browser for 12 hours: GitHub allows only 60 requests per hour per IP address
  const KEY = 'iv-kz-catalog-v1', MAX_AGE = 12 * 3600 * 1000;
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  const useNames = (names, source) => { CAT.list = dedupe(names.filter(n => !SKIP_REPOS.includes(n)).map(entryFor)); CAT.source = source; };
  if (cached && cached.names && cached.names.length && Date.now() - cached.t < MAX_AGE && !Q.get('catalog')) {
    useNames([...new Set(KNOWN_REPOS.concat(cached.names))], 'built-in list + GitHub, saved copy');
  } else {
    try {
      const r = await fetch(CATALOG_API, { headers: { Accept: 'application/vnd.github+json' } });
      if (!r.ok) throw new Error(r.status === 403 || r.status === 429 ? 'GitHub request limit reached' : 'HTTP ' + r.status);
      const repos = await r.json();
      const names = repos.filter(x => x.has_pages && !x.fork).map(x => x.name);
      if (!names.length) throw new Error('empty answer');
      useNames([...new Set(KNOWN_REPOS.concat(names))], 'built-in list + GitHub');
      try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), names })); } catch (e) {}
    } catch (e) {
      useNames([...new Set(KNOWN_REPOS.concat(cached && cached.names || []))], 'built-in list');
    }
  }
  KZ_PAGES.forEach(sl => { const e = EXH.find(x => x.s === sl); if (e && !CAT.list.some(c => c.page === e.url)) CAT.list.push(pageEntry(e)); });
  // order as on kzgallery.com/exhibitions (EXH order); unknown ones keep their place at the end
  const pos = c => { const i = EXH.findIndex(e => e.url === c.page); return i < 0 ? 1000 : i; };
  CAT.list = CAT.list.map((c, i) => [c, i]).sort((a, b) => pos(a[0]) - pos(b[0]) || a[1] - b[1]).map(x => x[0]);
  CAT.ready = true;
  return CAT.list;
}
function catalogFind(q) {
  const n = norm(q); if (!n) return null;
  const all = allEntries();
  return all.find(c => norm(c.title) === n) || CAT.list.find(c => norm(c.repo) === n || norm(c.title) === n)
      || all.find(c => norm(c.title).includes(n) || norm(c.artist || c.place).includes(n) || norm(c.repo).includes(n)) || null;
}
function repoForExhibitionPage(slug) {
  const e = EXH.find(x => slug.startsWith(x.s)) || { s: slug };
  let best = null, bs = 0;
  CAT.list.forEach(c => { const s = scoreRepoVsExh(c.repo, e); if (s > bs) { bs = s; best = c; } });
  return { exh: EXH.find(x => slug.startsWith(x.s)) || null, entry: bs >= 60 ? best : null };
}
function suggestions(n = 3, excludeUrl) {
  const pool = allEntries().filter(c => c.url !== excludeUrl);
  const out = []; while (pool.length && out.length < n) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}
function suggestHtml(list) {
  return 'try: ' + list.map(c => `<a href="#" class="iv-sugg" data-url="${esc(addr(c))}">${esc(c.title)}</a>`).join(' · ');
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
/* PARSER: iPanorama 360 (WordPress plugin used on kzgallery.com): scenes of 360° panoramas + hotspots */
function parseIPanorama(html, baseUrl) {
  const i0 = html.indexOf('.ipanorama(');
  if (i0 < 0) { const e = new Error('no-ipanorama'); e.code = e.message; throw e; }
  const cfg = html.slice(i0, i0 + 200000);
  const fixUrl = u => { u = u.replace(/^http:\/\//i, 'https://'); u = u.replace(/([^:])\/{2,}/g, '$1/'); return new URL(u, baseUrl).href; };
  const start = (cfg.match(/sceneId\s*:\s*["']([\w-]+)["']\s*,\s*scenes\s*:/) || [])[1];
  const locs = [];
  const sceneRe = /([\w-]+)\s*:\s*\{\s*type\s*:\s*["'](\w+)["']([\s\S]*?)hotSpots\s*:\s*\[([\s\S]*?)\]\s*\}/g;
  let m;
  while ((m = sceneRe.exec(cfg))) {
    const [, id, type, body, hs] = m;
    const img = (body.match(/image\s*:\s*["']([^"']+)["']/) || [])[1];
    if (!img || type !== 'sphere') continue;
    const yaw0 = parseFloat((body.match(/\byaw\s*:\s*([-\d.]+)/) || [])[1]) || 0;
    const portals = [];
    const hRe = /\{[^{}]*?\byaw\s*:\s*([-\d.]+)\s*,\s*pitch\s*:\s*([-\d.]+)[^{}]*?sceneId\s*:\s*["']([\w-]+)["'][^{}]*\}/g;
    let h;
    while ((h = hRe.exec(hs))) {
      const lon = parseFloat(h[1]) * Math.PI / 180, lat = parseFloat(h[2]) * Math.PI / 180;
      // iPanorama / three.js panorama convention: x = cos(lat)cos(lon), y = sin(lat), z = cos(lat)sin(lon)
      portals.push({ to: h[3], pos: [10 * Math.cos(lat) * Math.cos(lon), 10 * Math.sin(lat), 10 * Math.cos(lat) * Math.sin(lon)], r: 1.2 });
    }
    locs.push({ id, img: fixUrl(img), portals, yaw0 });
  }
  if (!locs.length) { const e = new Error('no-ipanorama'); e.code = e.message; throw e; }
  const ids = new Set(locs.map(l => l.id));
  locs.forEach(l => l.portals = l.portals.filter(p => ids.has(p.to) && p.to !== l.id));
  const snd = (html.match(/<audio[^>]*id=["']ipanorama_sound["'][^>]*src=["']([^"']+)["']/i) || html.match(/<audio[^>]*src=["']([^"']+\.(?:mp3|ogg|m4a|wav))["']/i) || [])[1];
  const title = ((html.match(/<title>([^<]*)<\/title>/i) || [])[1] || '').replace(/&quot;|"/g, '').replace(/\s*\|.*$/, '').trim();
  return { base: baseUrl, start: ids.has(start) ? start : locs[0].id, sound: snd ? fixUrl(snd) : null, locs, engine: 'iPanorama 360', title };
}
/* WIKIMEDIA COMMONS: a "tour" = several 360° panoramas shown one after another (no portals: a straight cut) */
async function wmGraph(entry) {
  const titles = entry.rooms.map(r => 'File:' + r);
  const api = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo'
    + '&iiprop=url|size|extmetadata&iiextmetadatafilter=Artist|LicenseShortName&iiurlwidth=4096&titles=' + encodeURIComponent(titles.join('|'));
  let d;
  try { const r = await fetch(api); if (!r.ok) throw new Error('HTTP ' + r.status); d = await r.json(); }
  catch (e) { const er = new Error('wm-api'); er.code = 'wm-api'; throw er; }
  const q = d.query || {}, alias = {}; (q.normalized || []).forEach(n => alias[n.from] = n.to);
  const pages = {}; Object.values(q.pages || {}).forEach(pg => pages[pg.title] = pg);
  const locs = [];
  titles.forEach((t, i) => {
    const pg = pages[alias[t] || t], ii = pg && !pg.missing && pg.imageinfo && pg.imageinfo[0];
    if (!ii) { log(`  ! not found on Commons: ${entry.rooms[i]}`, 'err'); return; }
    const md = ii.extmetadata || {}, who = plain((md.Artist || {}).value || '') || 'unknown author', lic = plain((md.LicenseShortName || {}).value || '');
    locs.push({ id: 'r' + (i + 1), img: ii.thumburl || ii.url, portals: [], w: ii.width, h: ii.height, name: entry.rooms[i], credit: who + (lic ? ', ' + lic : ''), page: ii.descriptionurl });
  });
  if (!locs.length) { const er = new Error('wm-none'); er.code = 'wm-none'; throw er; }
  return { base: 'https://commons.wikimedia.org/', start: locs[0].id, sound: null, locs, engine: 'Wikimedia Commons', title: entry.title };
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
uniform sampler2D uPano, uT0, uT1, uT2, uT3, uNext; uniform vec4 uP[4]; uniform float uMix, uVS;
const float PI = 3.14159265359;
// vs = vertical share of the sphere the picture covers (1 = full 360x180; less = no ceiling/floor, shown unstretched)
vec3 panoV(sampler2D t, vec3 d, float vs){ float u = fract(atan(d.z, d.x)/(2.0*PI)); float w = acos(clamp(d.y,-1.0,1.0))/PI; w = clamp((w - 0.5)/vs + 0.5, 0.001, 0.999); return texture2D(t, vec2(u,w)).rgb; }
vec3 pano(sampler2D t, vec3 d){ return panoV(t, d, 1.0); }
float hit(vec3 o, vec3 d, vec4 s){ if (s.w <= 0.0) return -1.0; vec3 oc = o - s.xyz; float b = dot(oc,d); float c = dot(oc,oc) - s.w*s.w; float h = b*b - c; if (h < 0.0) return -1.0; float t = -b - sqrt(h); return t > 0.0 ? t : -1.0; }
vec3 portalCol(sampler2D t, vec3 n, vec3 d){ float a = uTime*0.35; float c = cos(a), s = sin(a); vec3 q = vec3(-(c*n.x + s*n.z), n.y, -s*n.x + c*n.z); float rim = pow(1.0 - abs(dot(n,-d)), 2.5); return pano(t,q)*(0.85 + 0.15*dot(n,-d)) + vec3(0.6,0.9,1.0)*rim*0.9; }
void main(){
  vec3 d = normalize(uF + v.x*uTan.x*uR + v.y*uTan.y*uU);
  vec3 col = panoV(uPano, d, uVS); float best = 1e9, t;
  t = hit(uCam,d,uP[0]); if (t > 0.0 && t < best){ best = t; col = portalCol(uT0, normalize(uCam + d*t - uP[0].xyz), d); }
  t = hit(uCam,d,uP[1]); if (t > 0.0 && t < best){ best = t; col = portalCol(uT1, normalize(uCam + d*t - uP[1].xyz), d); }
  t = hit(uCam,d,uP[2]); if (t > 0.0 && t < best){ best = t; col = portalCol(uT2, normalize(uCam + d*t - uP[2].xyz), d); }
  t = hit(uCam,d,uP[3]); if (t > 0.0 && t < best){ best = t; col = portalCol(uT3, normalize(uCam + d*t - uP[3].xyz), d); }
  col = mix(col, pano(uNext, d), uMix);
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
  ['uF', 'uR', 'uU', 'uCam', 'uTan', 'uFade', 'uTime', 'uPano', 'uT0', 'uT1', 'uT2', 'uT3', 'uP', 'uNext', 'uMix', 'uVS'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
  ['uPano', 'uT0', 'uT1', 'uT2', 'uT3', 'uNext'].forEach((n, i) => gl.uniform1i(U[n], i));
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
// rough look at a panorama (for the visitor's remarks): brightness, colour, amount of detail
function imgStats(img) {
  try {
    const c = document.createElement('canvas'); c.width = 64; c.height = 32;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, 64, 32);
    const d = x.getImageData(0, 0, 64, 32).data;
    let L = 0, Sa = 0, edge = 0, n = 0, colored = 0, prev = null; const hue = [0, 0, 0, 0, 0];
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const l = (mx + mn) / 2, sat = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1) || 1);
      L += l; Sa += sat; n++;
      if (prev !== null && (i / 4) % 64 !== 0) edge += Math.abs(l - prev); prev = l;
      if (sat > 0.3 && l > 0.15 && l < 0.9) {
        colored++;
        let h = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4;
        h = (h * 60 + 360) % 360;
        hue[h < 45 || h >= 330 ? 0 : h < 70 ? 1 : h < 170 ? 2 : h < 260 ? 3 : 4]++;
      }
    }
    return { lum: L / n, sat: Sa / n, edge: edge / n, colored: colored / n, hue: hue.map(v => colored ? v / colored : 0) };
  } catch (e) { return null; }
}
async function loadTexture(url) { const img = await fetchImage(url); return { t: uploadTexture(img), w: img.width, h: img.height, st: imgStats(img) }; }

/* ---------------------------------------------------------------------
   CAMERA + AGENT
   --------------------------------------------------------------------- */
const cam = { yaw: 0, pitch: 0, pos: [0, 0, 0], fade: 1, mix: 0 };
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
  if (name === 'look') {
    S.from = { yaw: cam.yaw, pitch: cam.pitch };
    if (S.started) {
      const idx = S.idx, tok = S.token, lastRoom = idx === S.route.length - 1;
      const at = (lastRoom ? TIME.look * 700 : Math.min(1200, TIME.look * 250)) / S.speed;   // goodbyes come near the end
      const fire = () => { if (!(S.started && S.idx === idx && S.token === tok && S.mode === 'kz')) return; if (S.paused) return setTimeout(fire, 500); sayRoom(idx, S.route.length, (S.tex[S.cur] || {}).st, 'kz'); };
      setTimeout(fire, at);
    }
  }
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
  S.idx = i; S.cur = S.route[i]; cam.pos = [0, 0, 0]; cam.mix = 0; setPhase('arrive');
  if (S.started) log(`  room ${i + 1}/${S.route.length} · ${S.cur}` + (S.by[S.cur].portals.length ? ` · portals → ${S.by[S.cur].portals.map(p => p.to.replace(/^(loc_|scene|r(?=\d))/, '')).join(', ')}` : ''), 'dim');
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
      // fly into the portal sphere until it fills the screen, then the next room opens at once (as in the original VR versions)
      const k = p('approach'), e = k * k, L = Math.hypot(...S.portal.pos) || 1, f = Math.max(0, 1 - S.portal.r * 1.03 / L);
      const tgt = S.portal.pos.map(c => c * f);
      cam.pos = S.from.pos.map((c, j) => lerp(c, tgt[j], e)); cam.mix = 0;
      if (k >= 1) { S.idx + 1 < S.route.length ? enterLoc(S.idx + 1) : setPhase('finish'); }
      break;
    }
    case 'leave': { enterLoc(S.idx + 1); break; }   // no portal between these rooms: cut straight to the next one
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
  const ct = cur && S.tex[cur.id]; gl.uniform1f(U.uVS, ct && ct.w > 2 * ct.h ? 2 * ct.h / ct.w : 1);
  let ports = cur ? cur.portals.slice() : [];
  if (S.portal) ports.sort((a, b) => (b === S.portal) - (a === S.portal));
  ports = ports.slice(0, MAX_PORTALS);
  const P = new Float32Array(16);
  for (let i = 0; i < MAX_PORTALS; i++) {
    const pr = ports[i]; gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, pr ? tx(pr.to) : blackTex);
    if (pr) P.set([pr.pos[0], pr.pos[1], pr.pos[2], pr.r], i * 4);
  }
  const nextId = (S.phase === 'approach' || S.phase === 'leave') ? S.route[S.idx + 1] : null;
  gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, nextId ? tx(nextId) : blackTex);
  gl.uniform1f(U.uMix, nextId ? Math.max(0, Math.min(1, cam.mix)) : 0);
  gl.uniform4fv(U.uP, P); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
let last = performance.now();
function frame(now) { const dt = Math.min(0.1, (now - last) / 1000); last = now; S.time += dt; step(dt); render(); requestAnimationFrame(frame); }

/* ---------------------------------------------------------------------
   SKETCHFAB DRIVER (official Viewer API: the agent moves the camera)
   --------------------------------------------------------------------- */
const sfFrame = $('sf-frame');
const SF = { api: null, anns: [], home: null, stops: 0, stop: 0, skip: false, frozen: false, run: 0 };
function setMode(m) {
  if (S.mode === m) return;
  S.mode = m;
  canvas.style.display = m === 'kz' ? '' : 'none';
  sfFrame.style.display = m === 'sf' ? '' : 'none';
  if (m !== 'sf') { sfFrame.src = 'about:blank'; SF.api = null; }
  if (m !== 'kz') { S.cur = null; S.phase = 'idle'; audio.pause(); audio.removeAttribute('src'); }
}
const v3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], len: a => Math.hypot(a[0], a[1], a[2]) };
const rotZ = (v, ang) => { const c = Math.cos(ang), s = Math.sin(ang); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; };   // Sketchfab world is Z-up
const plain = x => String(x || '').replace(/<[^>]*>/g, ' ').replace(/[*_#>`\[\]]/g, '').replace(/\(https?:[^)]*\)/g, '').replace(/\s+/g, ' ').trim();
const short = (x, n = 240) => (x.length > n ? x.slice(0, n - 1) + '…' : x);
const sfCam = () => new Promise(res => { try { SF.api.getCameraLookAt((e, c) => res(e ? null : { eye: c.position, target: c.target })); } catch (e) { res(null); } });

async function sfPrepare(entry, opts = {}) {
  const my = ++S.token;
  stopWalk(); S.ready = false; S.entry = entry; setMode('sf'); SF.api = null;
  showSplash(entry, 'loading…', false);
  try {
    const r = await fetch(`https://api.sketchfab.com/v3/models/${entry.uid}`);
    if (r.ok) {
      const d = await r.json();
      if (entry.title === 'Sketchfab model' && d.name) entry.title = d.name;
      if (!entry.place && d.user) entry.place = 'by ' + (d.user.displayName || d.user.username);
      if (!opts.quiet) {
        log(`  ${d.name}${d.user ? ' · by ' + (d.user.displayName || d.user.username) : ''}${d.license ? ' · ' + (d.license.label || '') : ''}`, 'ok');
        if (d.description) log('  ' + short(plain(d.description)), 'dim');
      }
      showSplash(entry, 'loading…', false);
    } else if (r.status === 404) {
      if (my !== S.token) return false;
      log('  this model does not exist or is private.', 'err'); log('  this one does not fit — suggest another address.', 'warn');
      showIdle(); return false;
    }
  } catch (e) { /* the viewer itself may still work */ }
  if (my !== S.token) return false;
  if (typeof window.Sketchfab !== 'function') { log('  the Sketchfab viewer script did not load (network or blocker).', 'err'); showIdle(); return false; }

  return new Promise(resolve => {
    let finished = false;
    const fin = ok => { if (finished) return; finished = true; clearTimeout(timer); resolve(ok); };
    const line = log('  starting the 3D viewer…', 'dim');
    const timer = setTimeout(() => { if (my === S.token) { log('  the viewer did not answer in time.', 'err'); showIdle(); } fin(false); }, 60000);
    const client = new window.Sketchfab(SF_API_VERSION, sfFrame);
    client.init(entry.uid, {
      autostart: 1, preload: 1, camera: 0, dnt: 1,
      ui_controls: 0, ui_infos: 0, ui_inspector: 0, ui_stop: 0, ui_help: 0, ui_settings: 0, ui_vr: 0, ui_ar: 0,
      ui_fullscreen: 0, ui_annotations: 0, ui_hint: 0, ui_loading: 1, ui_watermark_link: 0,
      annotations_visible: 1, scrollwheel: 0,
      success: api => {
        if (my !== S.token) return fin(false);
        api.start();
        api.addEventListener('viewerready', async () => {
          if (finished || my !== S.token) return fin(false);
          SF.api = api; line.textContent = '  3D viewer ready';
          SF.home = await sfCam();
          api.getAnnotationList((err, list) => {
            if (my !== S.token) return fin(false);
            SF.anns = (!err && Array.isArray(list)) ? list : [];
            const n = SF.anns.length;
            if (n) {
              SF.stops = n;
              log(`  ${n} annotated stops by the author` + (opts.quiet ? '' : ':'), 'ok');
              if (!opts.quiet) { SF.anns.slice(0, 12).forEach((a, i) => log(`    ${i + 1}. ${plain(a.name) || 'stop ' + (i + 1)}`, 'dim')); if (n > 12) log(`    … and ${n - 12} more`, 'dim'); }
              log(`  route: stop to stop · about ${fmtTime(n * (SF_TIME.fly + SF_TIME.dwell) / S.speed)} at ${S.speed}×`);
            } else {
              SF.stops = 16;
              log('  no annotations — the visitor will look around from the entrance and then walk around the scene.');
              log(`  about ${fmtTime(16 * SF_TIME.look / S.speed)} at ${S.speed}×`);
            }
            try { api.setUserInteraction(true); } catch (e) {}
            S.ready = true; showSplash(entry, '', true);
            if (!opts.quiet) log('  ready. Press ENTER to let the visitor in.', 'ok');
            input.value = entry.url;
            fin(true);
          });
        });
      },
      error: () => { if (my === S.token) { log('  the 3D viewer could not open this model (it may be private or not embeddable).', 'err'); log('  this one does not fit — suggest another address.', 'warn'); showIdle(); } fin(false); },
    });
  });
}

// one smooth camera move that respects pause / next / speed
async function sfMotion(eye, target, sec, run) {
  let remaining = sec / S.speed * 1000, last = performance.now();
  SF.api.setCameraLookAt(eye, target, remaining / 1000);
  while (remaining > 0) {
    await sleep(50);
    if (run !== SF.run || !SF.api) return false;
    const now = performance.now();
    if (SF.skip) return true;
    if (S.paused) { if (!SF.frozen) { SF.frozen = true; sfCam().then(c => { if (c && S.paused) SF.api.setCameraLookAt(c.eye, c.target, 0); }); } last = now; continue; }
    if (SF.frozen) { SF.frozen = false; SF.api.setCameraLookAt(eye, target, Math.max(0.3, remaining / 1000)); }
    remaining -= now - last; last = now;
  }
  return true;
}
function sfStart() {
  const run = ++SF.run; SF.skip = false; SF.frozen = false; SF.stop = 0;
  try { SF.api.setUserInteraction(false); } catch (e) {}
  if (SF.home) SF.api.setCameraLookAt(SF.home.eye, SF.home.target, 0.8);
  stage.focus({ preventScroll: true });
  setTimeout(() => sfWalk(run), 900);
}
async function sfWalk(run) {
  const api = SF.api; if (!api) return;
  if (SF.anns.length) {
    for (let i = 0; i < SF.anns.length; i++) {
      if (run !== SF.run) return;
      const a = SF.anns[i]; SF.stop = i; SF.skip = false; updateHud();
      log(`  → ${i + 1}/${SF.anns.length} ${plain(a.name)}`, 'ok');
      const txt = plain(typeof a.content === 'string' ? a.content : (a.content && (a.content.raw || a.content.rendered)) || '');
      if (txt) log('    ' + short(txt, 300), 'dim');
      if (a.eye && a.target) {
        if (!await sfMotion(a.eye, a.target, SF_TIME.fly, run)) return;
        if (SF.skip) continue;                              // "next" pressed during the flight
        try { api.gotoAnnotation(i, { preventCameraMove: true }); } catch (e) {}
        if (i === SF.anns.length - 1) { const fire = () => { if (run !== SF.run) return; if (S.paused) return setTimeout(fire, 500); sayRoom(i, SF.anns.length, null, 'sf'); }; setTimeout(fire, SF_TIME.dwell * 600 / S.speed); }
        else sayRoom(i, SF.anns.length, null, 'sf');
        const drift = v3.add(a.target, rotZ(v3.sub(a.eye, a.target), (i % 2 ? -1 : 1) * 0.12));
        if (!await sfMotion(drift, a.target, SF_TIME.dwell, run)) return;
      } else {
        try { api.gotoAnnotation(i); } catch (e) {}
        let t = (SF_TIME.fly + SF_TIME.dwell) / S.speed * 1000;
        while (t > 0) { await sleep(50); if (run !== SF.run) return; if (SF.skip) break; if (!S.paused) t -= 50; }
      }
    }
  } else {
    const h = SF.home || await sfCam(); if (!h) return;
    const dir = v3.sub(h.target, h.eye), back = v3.sub(h.eye, h.target);
    for (let k = 1; k <= 8; k++) {                         // look around from the entrance
      if (run !== SF.run) return; SF.stop = k - 1; SF.skip = false; updateHud();
      if (k === 1) log('  looking around…', 'dim');
      if (!await sfMotion(h.eye, v3.add(h.eye, rotZ(dir, -k * Math.PI / 4)), SF_TIME.look, run)) return;
      if (k === 4) sayRoom(1, 3, null, 'sf');
    }
    for (let k = 1; k <= 8; k++) {                         // walk around the scene
      if (run !== SF.run) return; SF.stop = 7 + k; SF.skip = false; updateHud();
      if (k === 1) log('  walking around…', 'dim');
      if (!await sfMotion(v3.add(h.target, v3.mul(rotZ(back, k * Math.PI / 4), 0.9 + 0.1 * Math.cos(k))), h.target, SF_TIME.look, run)) return;
      if (k === 6) sayRoom(1, 3, null, 'sf');
    }
    if (!await sfMotion(h.eye, h.target, SF_TIME.fly, run)) return;
    sayRoom(2, 3, null, 'sf');
  }
  if (run !== SF.run) return;
  try { api.setUserInteraction(true); } catch (e) {}
  onGalleryDone();
}

/* ---------------------------------------------------------------------
   VISITOR'S REMARKS (comment bot). Lines live in iv-comments.js next to this file.
   --------------------------------------------------------------------- */
const CM = { on: true, used: {} };
function cmFill(t, v) { return String(t).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : '')); }
function cmPick(cat, v) {
  const all = (window.IV_COMMENTS || {})[cat]; if (!all || !all.length) return null;
  const used = CM.used[cat] = CM.used[cat] || new Set();
  let pool = all.map((x, i) => i).filter(i => !used.has(i));
  if (!pool.length) { used.clear(); pool = all.map((x, i) => i); }
  const i = pool[Math.floor(Math.random() * pool.length)]; used.add(i);
  return cmFill(all[i], v);
}
function cmLooks(st) {
  if (!st) return [];
  const c = [];
  if (st.lum < 0.22) c.push('dark'); if (st.lum > 0.62) c.push('bright');
  if (st.sat > 0.38 && st.colored > 0.4) c.push('colorful'); if (st.sat < 0.1) c.push('muted');
  if (st.colored > 0.25) { const k = st.hue.indexOf(Math.max(...st.hue)); if (st.hue[k] > 0.45) c.push(['red', 'yellow', 'green', 'blue', 'purple'][k]); }
  if (st.edge > 0.09) c.push('busy'); if (st.edge < 0.03) c.push('calm');
  return c;
}
function cmStage() { const M = S.marathon; const p = M ? M.i / Math.max(1, M.list.length - 1) : 0; return p < 0.25 ? 'fresh' : p < 0.6 ? 'middle' : p < 0.9 ? 'tired' : 'final'; }
// the visitor's voice: the browser's own speech synthesis (free, no server); music is turned down while it speaks
const VOICE = { v: null, duck: false };
const VOICE_NAMES = ['Samantha', 'Daniel', 'Karen', 'Moira', 'Serena', 'Google UK English Male', 'Google US English', 'Microsoft Aria', 'Microsoft Guy', 'Microsoft Jenny'];
function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const vs = speechSynthesis.getVoices(); if (!vs.length) return null;
  for (const n of VOICE_NAMES) { const v = vs.find(x => x.name.includes(n) && /^en/i.test(x.lang)); if (v) return v; }
  return vs.find(x => /^en[-_]/i.test(x.lang)) || null;
}
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => { VOICE.v = pickVoice(); };
function speak(text) {
  if (!('speechSynthesis' in window) || !/[a-z]/i.test(text)) return;     // "!" or "…" stay silent
  const u = new SpeechSynthesisUtterance(text.replace(/…/g, '...'));
  VOICE.v = VOICE.v || pickVoice(); if (VOICE.v) u.voice = VOICE.v;
  u.lang = (VOICE.v && VOICE.v.lang) || 'en-US'; u.rate = 0.95; u.pitch = 1;
  u.onstart = () => { if (!VOICE.duck) { VOICE.duck = true; audio.volume = audio.volume * 0.35; } };
  u.onend = u.onerror = () => { if (VOICE.duck) { VOICE.duck = false; if (S.phase !== 'finish' && S.phase !== 'done') audio.volume = Math.min(1, audio.volume / 0.35); } };
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
function say(text) {
  if (!text || !CM.on) return;
  log('  \u2726\uFE0E ' + text, 'say');
  speak(text);
}
// i = room/stop number from 0, total = rooms in the exhibition; remarks in every 2nd room and the last one
function sayRoom(i, total, st, kind) {
  if (!CM.on || !window.IV_COMMENTS || !S.entry) return;
  if (!((i + 1) % 2 === 0 || i === total - 1)) return;
  const v = { title: S.entry.title }; let cat;
  if (i === total - 1 && Math.random() < 0.6) cat = 'last';
  else if (S.marathon && Math.random() < 0.25) cat = cmStage();
  else if (kind === 'sf' && Math.random() < 0.4) cat = 'museum';
  else { const looks = cmLooks(st), q = Math.random(); cat = looks.length && q < 0.55 ? looks[Math.floor(Math.random() * looks.length)] : q < 0.75 ? 'wow' : 'generic'; }
  say(cmPick(cat, v) || cmPick('generic', v));
}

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
    if (c) { log(`  this is not an address, but I know a gallery called "${c.title}"`); return { entry: c }; }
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
    const byPage = exh && CAT.list.find(c => c.page === exh.url && c.type !== 'ipn');
    if (byPage || entry) { log('  found its VR version', 'dim'); return { entry: byPage || entry }; }
    const known = CAT.list.find(c => c.page && exh && c.page === exh.url);
    log('  no separate VR version \u2014 reading the 3D panorama on the exhibition page itself\u2026', 'dim');
    return { entry: known || (exh ? pageEntry(exh) : { type: 'ipn', repo: null, url: url.href, title: m[1], artist: '', year: '', page: url.href }) };
  }
  // 3. Sketchfab model
  if (/(^|\.)sketchfab\.com$/.test(host) || host === 'skfb.ly') {
    const m = url.href.match(/([0-9a-f]{32})/i);
    if (!m) { log('  this Sketchfab link has no model id in it \u2014 open the model and copy the address from its page.', 'warn'); log(suggestHtml(suggestions()), 'dim', true); return null; }
    const uid = m[1].toLowerCase();
    log('  recognised: Sketchfab 3D model');
    return { entry: allEntries().find(c => c.type === 'sf' && c.uid === uid) || { type: 'sf', uid, title: 'Sketchfab model', place: '', url: 'https://sketchfab.com/3d-models/' + uid } };
  }
  // 4. Wikimedia Commons panorama (a file page or the image itself)
  if (host === 'commons.wikimedia.org' || host === 'upload.wikimedia.org') {
    let f = '';
    if (host === 'upload.wikimedia.org') { const parts = url.pathname.split('/'), k = parts.indexOf('thumb'); f = k >= 0 ? parts[k + 3] : parts.pop(); }
    else f = (url.pathname.match(/\/wiki\/File:(.+)$/) || [])[1] || (url.searchParams.get('title') || '').replace(/^File:/, '');
    f = decodeURIComponent(f || '').replace(/_/g, ' ').trim();
    if (!f) { log('  this is Wikimedia Commons, but not a file page — open a 360° panorama and copy its address.', 'warn'); log(suggestHtml(suggestions()), 'dim', true); return null; }
    log('  recognised: Wikimedia Commons file');
    const tour = allEntries().find(c => c.type === 'wm' && c.rooms.some(r => r === f));
    if (tour) { log(`  it belongs to "${tour.title}" — the visitor will walk the whole tour`, 'dim'); return { entry: tour }; }
    return { entry: normEntry({ type: 'wm', title: f.replace(/\.(jpe?g|tiff?|png)$/i, ''), place: 'Wikimedia Commons', rooms: [f], url: url.href }) };
  }
  // 5. known platforms
  const pf = PLATFORMS.find(p => p.re.test(host));
  if (pf) {
    log(`  recognised: ${pf.name} — ${pf.why}.`, 'warn');
    log(`  the visitor can't walk through it yet${pf.plan ? ' (' + pf.plan + ')' : ''}. Try another address.`, 'warn');
    log(suggestHtml(suggestions()), 'dim', true); return null;
  }
  // 6. unknown site: try to read it as an A-Frame panorama exhibition
  log(`  unknown site ${host} — trying to read it…`, 'dim');
  return { entry: { repo: null, url: url.href, title: host, artist: '', year: '', page: '' }, unknown: true };
}

async function prepare(entry, opts = {}) {
  if (entry.type === 'sf') return sfPrepare(entry, opts);
  const my = ++S.token;
  stopWalk(); S.ready = false; S.entry = entry; setMode('kz');
  showSplash(entry, 'loading…', false);
  let html, finalUrl = entry.url, g;
  if (entry.type === 'wm') {
    try { g = await wmGraph(entry); }
    catch (e) {
      if (my !== S.token) return false;
      log(e.code === 'wm-api' ? '  Wikimedia Commons did not answer (network?).' : '  none of these panoramas were found on Wikimedia Commons.', 'err');
      log('  this one does not fit — suggest another address.', 'warn');
      showIdle(); return false;
    }
    if (my !== S.token) return false;
  } else {
  try {
    const r = await fetch(entry.url, { mode: 'cors' });
    if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { code: 'http', status: r.status });
    html = await r.text(); finalUrl = r.url || entry.url;
  } catch (e) {
    if (my !== S.token) return false;
    if (e.code === 'http') log(`  the site answered ${e.status} — the page is not available.`, 'err');
    else log('  the browser is not allowed to read this site (it does not share its content with other sites).', 'err');
    log('  this one does not fit — suggest another address.', 'warn');
    if (!opts.quiet) log(suggestHtml(suggestions(3, entry.url)), 'dim', true);
    showIdle(); return false;
  }
  if (my !== S.token) return false;
  try { g = /\.ipanorama\(/.test(html) ? parseIPanorama(html, finalUrl) : parseExhibition(html, finalUrl); }
  catch (e) {
    if (e.code === 'aframe-other') log('  it is an A-Frame scene, but not built from panoramas and portals — the visitor does not know how to move there.', 'err');
    else log('  no walkable panorama exhibition found on this page.', 'err');
    log('  this one does not fit — suggest another address.', 'warn');
    if (!opts.quiet) log(suggestHtml(suggestions(3, entry.url)), 'dim', true);
    showIdle(); return false;
  }
  }
  if (entry.title === new URL(finalUrl).host && g.title) entry.title = g.title;
  const route = buildRoute(g), nPortals = g.locs.reduce((s, l) => s + l.portals.length, 0);
  const meta = [entry.title, entry.artist, entry.year].filter(Boolean).join(' · ');
  if (!opts.quiet) log(`  ${meta}`, 'ok');
  if (entry.type === 'wm') {
    log(`  Wikimedia Commons: ` + (g.locs.length > 1 ? `${g.locs.length} 360° panoramas, shown one after another` : 'one 360° panorama'));
    g.locs.forEach((l, i) => {
      log(`    ${i + 1}. ${l.name.replace(/\.(jpe?g|tiff?|png)$/i, '')} — ${l.credit}`, 'dim');
      if (l.w && l.h && l.w / l.h > 2.1) log(`       covers 360° × ${Math.round(360 * l.h / l.w)}° (no ceiling and floor) — shown without stretching`, 'dim');
      else if (l.w && l.h && l.w / l.h < 1.9) log(`       not a full 360×180 panorama (${l.w}×${l.h}) — it may look stretched`, 'warn');
    });
  } else
  log(`  scene: ${g.engine || 'A-Frame' + (g.afVer ? ' ' + g.afVer : '')}, ${g.locs.length} panoramic rooms, ${nPortals} ${g.engine ? 'hotspots' : 'portals'}${g.legacy ? ' (old type)' : ''}` + (g.sound ? `, soundtrack ${decodeURIComponent(g.sound.split('/').pop())}` : ', no sound'));
  const per = TIME.arrive + TIME.look + TIME.turn + TIME.approach;
  log(`  route: ${route.map(id => id.replace(/^(loc_|scene|r(?=\d))/, '')).join(' → ')} · about ${fmtTime(route.length * per / S.speed)} at ${S.speed}×`);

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
  input.value = addr(entry);
  return true;
}

/* ---------------------------------------------------------------------
   WALK CONTROL, MARATHON
   --------------------------------------------------------------------- */
const splash = $('vp-splash'), endBox = $('vp-end'), hud = $('vp-hud'), input = $('iv-url');
const bPlay = $('b-play'), bNext = $('b-next'), bSkip = $('b-skip'), bMara = $('b-marathon'), bSound = $('b-sound'), rSpeed = $('r-speed');
const audio = new Audio(); audio.loop = true; audio.preload = 'auto';
let soundOn = true, logoFailed = false;
$('vp-logo').addEventListener('error', () => { logoFailed = true; if (S.entry && (S.entry.repo || S.entry.type === 'ipn')) { $('vp-logo').style.display = 'none'; $('vp-logo-text').style.display = 'block'; } });

function showSplash(entry, status, canEnter) {
  const kz = !!(entry && (entry.repo || entry.type === 'ipn'));
  $('vp-logo').style.display = kz && !logoFailed ? '' : 'none';
  $('vp-logo-text').style.display = kz && logoFailed ? 'block' : 'none';
  $('vp-title').textContent = entry ? entry.title.toUpperCase() : T.idleTitle;
  $('vp-sub').textContent = entry ? (entry.type === 'sf' ? [entry.place, 'Sketchfab 3D'] : entry.type === 'wm' ? [entry.place, 'Wikimedia Commons 360\u00B0'] : [entry.artist, entry.year, kz ? 'KZ gallery VR' : '']).filter(Boolean).join(' · ') : T.idleSub;
  const btn = $('vp-enter');
  btn.textContent = entry ? T.enter : T.marathon; btn.disabled = entry ? !canEnter : !CAT.ready;
  $('vp-status').textContent = status || '';
  splash.classList.toggle('idle', !entry);              // start screen: preview picture (idealvisitor.css)
  splash.classList.remove('hidden'); endBox.classList.add('hidden');
  bPlay.disabled = !(entry ? canEnter : CAT.ready); bPlay.textContent = T.enterBar;
}
function showIdle() {
  if (S.marathon) return;
  S.entry = null; S.ready = false; S.cur = null; S.phase = 'idle'; if (S.mode === 'sf') { sfFrame.src = 'about:blank'; SF.api = null; } showSplash(null, '', false);
}
function stopWalk() {
  S.started = false; S.paused = false; S.phase = 'idle'; S.portal = null; audio.pause();
  SF.run++; SF.skip = false; SF.frozen = false; if (SF.api) { try { SF.api.setUserInteraction(true); } catch (e) {} }
  bNext.disabled = true; bSkip.disabled = !S.marathon; updateHud();
}
function startWalk() {
  if (!S.ready) return;
  splash.classList.add('hidden'); endBox.classList.add('hidden');
  S.started = true; S.paused = false; S.portal = null; cam.fade = 1;
  bPlay.disabled = false; bNext.disabled = false; bPlay.textContent = T.pause;
  if (S.mode === 'sf') { log(`▶ visitor enters "${S.entry.title}"`, 'ok'); sfStart(); return; }
  if (S.g.sound) { audio.currentTime = 0; audio.volume = 1; audio.muted = !soundOn; audio.play().catch(() => {}); }
  log(`▶ visitor enters "${S.entry.title}"`, 'ok');
  enterLoc(0); stage.focus({ preventScroll: true });
}
function onGalleryDone() {
  audio.pause();
  log(`■ "${S.entry.title}" visited: ` + (S.mode === 'sf' ? `${SF.stops} ${SF.anns.length ? 'stops' : 'views'}` : `${S.route.length} rooms`), 'ok');
  S.started = false; bNext.disabled = true; bPlay.textContent = T.enterBar; updateHud();
  if (S.marathon) { marathonNext(); return; }
  $('vp-end-text').innerHTML = `The visitor has walked through <b>${esc(S.entry.title)}</b>.<br>Where next?`;
  const more = $('vp-more');
  if (S.entry.type === 'sf') { more.href = S.entry.url; more.textContent = 'Open on Sketchfab →'; }
  else if (S.entry.type === 'wm') { more.href = S.entry.url; more.textContent = 'Open on Wikimedia Commons →'; }
  else if (S.entry.page) { more.href = S.entry.page; more.textContent = 'Exhibition page →'; } else { more.href = 'https://kzgallery.com/exhibitions/'; more.textContent = 'KZ gallery exhibitions →'; }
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
  if ('speechSynthesis' in window) { S.paused ? speechSynthesis.pause() : speechSynthesis.resume(); }
  if (S.mode === 'sf') { try { SF.api.setUserInteraction(S.paused); } catch (e) {} }
  else S.paused ? audio.pause() : audio.play().catch(() => {});
  updateHud();
}
function nextRoom() {
  if (!S.started || S.phase === 'done') return;
  if (S.paused) togglePause();
  if (S.mode === 'sf') { SF.skip = true; return; }
  if (['arrive', 'look'].includes(S.phase)) setPhase('turn'); else if (S.phase === 'turn') setPhase('approach');
}
function updateHud() {
  if (!S.started) { hud.textContent = S.marathon ? `marathon ${S.marathon.i + 1}/${S.marathon.list.length}` : ''; return; }
  hud.textContent = (S.marathon ? `${S.marathon.i + 1}/${S.marathon.list.length} · ` : '') +
    (S.mode === 'sf' ? `${S.entry.title} · ${SF.anns.length ? 'stop' : 'view'} ${SF.stop + 1}/${SF.stops}` : `${S.entry.title} · room ${S.idx + 1}/${S.route.length}`) +
    (S.paused ? ' · paused' : '') + (S.speed !== 1 ? ` · ${S.speed}×` : '');
}

async function startMarathon() {
  if (!CAT.ready) return;
  const list = allEntries(); for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  S.marathon = { list, i: -1, ok: 0, skipped: 0, prevSpeed: S.speed, seen: [] };
  bMara.classList.add('on'); bSkip.disabled = false;
  setSpeed(Math.max(S.speed, MARATHON_SPEED));
  log(`▶ MARATHON: ${list.length} galleries, museums and spaces in random order, ${S.speed}×`, 'ok');
  say(cmPick('start', { n: list.length }));
  marathonNext();
}
async function marathonNext() {
  const M = S.marathon; if (!M) return;
  M.i++;
  if (M.i >= M.list.length) { endMarathon(true); return; }
  const c = M.list[M.i];
  log(`— ${M.i + 1}/${M.list.length} · ${c.title}` + [c.artist || c.place, c.year, { sf: 'Sketchfab', wm: 'Wikimedia', kz: '' }[c.type] ?? 'KZ gallery'].filter(Boolean).map(x => ' · ' + x).join(''), 'cmd');
  input.value = addr(c);
  const ok = await prepare(c, { quiet: true });
  if (S.marathon !== M) return;
  if (!ok) { M.skipped++; log('  skipped', 'dim'); await sleep(400); marathonNext(); return; }
  M.ok++; M.seen.push(c.title);
  await sleep(1200 / S.speed);                // let the title card be seen
  if (S.marathon === M) startWalk();
}
function endMarathon(finished) {
  const M = S.marathon; if (!M) return;
  S.marathon = null; bMara.classList.remove('on'); bSkip.disabled = true; setSpeed(M.prevSpeed);
  log(finished ? `■ MARATHON finished: ${M.ok} exhibitions visited, ${M.skipped} skipped` : `■ marathon stopped after ${M.ok} exhibitions`, 'ok');
  if (finished && M.seen.length) say(cmPick('summary', { n: M.ok, fav: M.seen[Math.floor(Math.random() * M.seen.length)] }));
  stopWalk();
  if (finished) {
    $('vp-end-text').innerHTML = `Marathon finished: the visitor has walked through <b>${M.ok}</b> exhibitions.`;
    const more = $('vp-more'); more.href = 'https://kzgallery.com/exhibitions/'; more.textContent = 'KZ gallery exhibitions →';
    endBox.classList.remove('hidden');
  } else if (S.ready) showSplash(S.entry, '', true); else showIdle();
}

async function go(raw) {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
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
  if (S.entry && S.entry.url) u.searchParams.set('url', addr(S.entry));
  window.open(u.href, 'visitor_clean', 'width=1920,height=1080,menubar=no,toolbar=no,location=no,status=no');
};
$('vp-again').onclick = startWalk;
$('vp-next-gal').onclick = () => { const s = suggestions(1, S.entry && S.entry.url)[0]; if (s) { input.value = addr(s); go(addr(s)); } };
$('vp-close').onclick = () => { endBox.classList.add('hidden'); if (S.ready) showSplash(S.entry, '', true); else showIdle(); };

$('iv-form').addEventListener('submit', e => { e.preventDefault(); go(input.value); });
document.addEventListener('click', e => {
  const a = e.target.closest('.iv-sugg, .iv-chip'); if (!a) return;
  e.preventDefault(); input.value = a.dataset.url; go(a.dataset.url);
});
document.addEventListener('change', e => { if (e.target.classList.contains('iv-src') && e.target.value) { input.value = e.target.value; go(e.target.value); e.target.value = ''; } });

function toggleSay() { CM.on = !CM.on; const b = $('b-say'); if (b) b.classList.toggle('on', CM.on); if (!CM.on && 'speechSynthesis' in window) speechSynthesis.cancel(); }
document.addEventListener('keydown', e => {
  if (e.target === input) return;                         // typing an address
  if (e.target.tagName === 'SELECT' && e.key !== 'Escape') return;
  const k = e.key;
  if (k === 'Enter') { e.preventDefault(); if (!S.started) togglePause(); }
  else if (k === ' ' && S.started) { e.preventDefault(); togglePause(); }
  else if ((k === 'ArrowRight' || k === 'n' || k === 'N') && S.started) { e.preventDefault(); e.shiftKey ? bSkip.click() : nextRoom(); }
  else if (k === '+' || k === '=') setSpeed(S.speed + 0.25);
  else if (k === '-' || k === '_') setSpeed(S.speed - 0.25);
  else if (k === 'm' || k === 'M') toggleSound();
  else if (k === 'f' || k === 'F') toggleFull();
  else if (k === 'r' || k === 'R') bMara.click();
  else if (k === 'c' || k === 'C') toggleSay();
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
  setMode('kz');
  requestAnimationFrame(frame);
  // visitor's remarks: subtitles in the player, on/off button, lines from iv-comments.js
  const bs = document.createElement('button'); bs.id = 'b-say'; bs.className = 'on'; bs.textContent = '\u2726\uFE0E'; bs.title = "Visitor's voice on/off (C)"; bs.onclick = toggleSay;
  bSound.after(bs);
  if (!window.IV_COMMENTS && SCRIPT_SRC) { const sc = document.createElement('script'); sc.src = new URL('iv-comments.js', SCRIPT_SRC).href; document.head.appendChild(sc); }
  [['b-play', 'Start / pause (Enter, Space)'], ['b-next', 'Next room / stop (\u2192)'], ['b-marathon', 'Marathon: all exhibitions in random order (R)'],
   ['b-skip', 'Skip to the next gallery \u2014 during a marathon (Shift+\u2192)'], ['b-sound', 'Sound on/off (M)'], ['b-full', 'Fullscreen (F)'],
   ['b-clean', 'Open a clean window 1920\u00D71080']].forEach(([id, t]) => { const b = $(id); if (b) b.title = t; });
  $('vp-logo-text').textContent = 'KZ gallery'; $('vp-logo').alt = 'KZ gallery';
  showSplash(null, 'reading the KZ gallery catalog…', false);
  log('Ideal Visitor is ready to take an address.', 'ok');
  await loadData();
  log('reading the KZ gallery catalog…', 'dim');
  await loadCatalog();
  log(`  ${CAT.list.length} KZ gallery exhibitions known (${CAT.source})`, 'dim');

  // section buttons: one drop-down list per section (galleries/sections.js)
  const label = c => c.type === 'sf' || c.type === 'wm'
    ? `${c.title}${c.place ? ' \u2014 ' + c.place : ''}${c.type === 'wm' && c.rooms.length > 1 ? ' (' + c.rooms.length + ')' : ''}`
    : `${c.year ? c.year + ' \u00B7 ' : ''}${c.title}${c.artist ? ' \u2014 ' + c.artist : ''}`;
  const row = $('iv-chips'); row.innerHTML = '';
  SECTIONS.forEach(sec => {
    const list = sec.id === 'kzgallery' ? CAT.list : (SECTION_LISTS[sec.id] || []);
    if (!list.length) return;                              // an empty section gets no button
    const sel = document.createElement('select'); sel.className = 'iv-src'; sel.title = sec.name;
    sel.add(new Option(`${sec.name} (${list.length}) \u25BE`, ''));
    list.forEach(c => sel.add(new Option(label(c), addr(c))));
    row.appendChild(sel);
    if (sec.id !== 'kzgallery') log(`  + ${list.length} in ${sec.name}`, 'dim');
  });

  showSplash(null, '', false);
  log('type or paste a gallery address, pick one below, or press MARATHON.', 'dim');
  const start = Q.get('url'); if (start) { input.value = start; go(start); }
}
boot();

window.__visitor = { S, SF, cam, TIME, SF_TIME, CAT, SECTION_LISTS, allEntries, setSpeed, go, startMarathon };
})();
