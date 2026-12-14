import * as THREE from 'three';
import { OrbitControls } from './OrbitControls.js';
import { buildZoo, CONFIG as ZOO } from './zoo.js?v=63';
import { createLedger } from './tickets.js?v=63';
import { createSky } from './sky.js?v=63';
import { createDayClock } from './dayclock.js?v=63';
import { createVisitors } from './visitors.js?v=63';
import { createKeepers } from './keepers.js?v=63';

/* ------------------------------------------------------------------ *
 * سوشيال مايند · مساحة ثلاثية الأبعاد فاضية (three.js / WebGL)
 * ------------------------------------------------------------------ *
 * المشهد فاضي عن قصد: أرض، سما، إضاءة، وكاميرا بتتحرك.
 * مفيش مبنى ولا غرف ولا مكاتب ولا أثاث ولا أشخاص ولا أي واجهة مهام.
 * دي نقطة البداية اللي تبني عليها من الأول.
 *
 * عايز تضيف حاجة؟ اعملها بأدوات box / cyl / sphere تحت، وضيفها
 * على المشهد بـ scene.add() أو world.add().
 * ------------------------------------------------------------------ */

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

/* المشهد بياخد مساحته من الجريد */
function stageSize() {
    const r = canvas.getBoundingClientRect();
    return { w: Math.max(320, Math.round(r.width)), h: Math.max(240, Math.round(r.height)) };
}
const stage0 = stageSize();
renderer.setSize(stage0.w, stage0.h, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.32;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#080a0d');
scene.fog = new THREE.Fog('#18242f', 900, 3000);

const camera = new THREE.PerspectiveCamera(stage0.w / stage0.h < 0.85 ? 58 : 44, stage0.w / stage0.h, 1, 14000);
camera.position.set(24, 14, 32);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 4, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 3;
controls.maxDistance = 4000;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minPolarAngle = 0.12;
controls.panSpeed = 0.7;
controls.rotateSpeed = 0.5;
controls.zoomSpeed = 0.85;
controls.update();

/* ---------------------------- lights ---------------------------- */

const hemi = new THREE.HemisphereLight('#bcd2e6', '#3d4a35', 1.25);
scene.add(hemi);
const ambient = new THREE.AmbientLight('#ffffff', 0.3);
scene.add(ambient);

const sun = new THREE.DirectionalLight('#ffe2bd', 2.5);
sun.position.set(26, 44, 30);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -320;
sun.shadow.camera.right = 320;
sun.shadow.camera.top = 320;
sun.shadow.camera.bottom = -320;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 900;
sun.shadow.bias = -0.0009;
sun.shadow.normalBias = 0.08;
sun.shadow.radius = 2.2;
scene.add(sun);

const fill = new THREE.DirectionalLight('#8fb4d6', 0.55);
fill.position.set(-22, 18, -14);
scene.add(fill);

/* الشمس بتمشي مع نقطة الكاميرا، فالشادو بيغطي المنطقة اللي بتشتغل فيها
   مش المكان كله (اللي مساحته 1920 × 1920). */
const SUN_OFFSET = new THREE.Vector3(26, 44, 30);
const sunTarget = new THREE.Object3D();
scene.add(sunTarget);
sun.target = sunTarget;

/* السما والإضاءة: ساعة واحدة بتحكم الاتنين */
const sky = createSky({ scene, sun, fill, hemi, ambient, renderer });

/* ساعة الحديقة: هي اللي بتدير الوقت والنهار والليل ورقم اليوم */
const dayClock = createDayClock();

/* ?tod=0.9 — بتفتح الصفحة على وقت معين من اليوم (للتجربة وللعرض) */
const todRaw = new URLSearchParams(location.search).get('tod');
const todParam = todRaw === null ? NaN : Number(todRaw);
if (Number.isFinite(todParam) && todParam >= 0 && todParam < 1) dayClock.setTime(todParam);
let timeOfDay = dayClock.time;
sky.setTime(timeOfDay);

/* ---------------------------- helpers ---------------------------- */

const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.04, ...opts });

function box(w, h, d, color, opts = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'string' ? mat(color, opts) : color);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

function cyl(rt, rb, h, color, seg = 24, opts = {}) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof color === 'string' ? mat(color, opts) : color);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

function sphere(r, color, opts = {}) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 26, 18), typeof color === 'string' ? mat(color, opts) : color);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

/* ---------------------------- الأرض ---------------------------- */

/* أي حاجة بتتبني بتتحط في world. الأرض لوحدها في المشهد. */
const world = new THREE.Group();
scene.add(world);

const GROUND = { size: 3200, reach: 880, tile: 6.667 };

function groundTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2b2b2c';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3200; i += 1) {
        const v = 30 + Math.random() * 62 | 0;
        ctx.fillStyle = `rgba(${v},${v},${v + 2},0.3)`;
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 6, 2 + Math.random() * 6);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const tiles = Math.round(GROUND.size / GROUND.tile);
    tex.repeat.set(tiles, tiles);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(GROUND.size, GROUND.size),
    new THREE.MeshStandardMaterial({ map: groundTexture(), roughness: 0.92, metalness: 0.04, color: '#ffffff' }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
world.add(ground);

/* ---------------------------- الحديقة ---------------------------- */

/* المدخل والمسارات والأقفاص وشباك التذاكر كلهم في zoo.js */
const zoo = buildZoo(scene, world);
let visitors = null;
let keepers = null;

/* ---------------------------- الكاميرا ---------------------------- */

const tween = { active: false, t: 0, dur: 1.15, fromPos: new THREE.Vector3(), toPos: new THREE.Vector3(), fromTarget: new THREE.Vector3(), toTarget: new THREE.Vector3() };

function flyTo(pos, target) {
    tween.active = true;
    tween.t = 0;
    tween.fromPos.copy(camera.position);
    tween.toPos.copy(pos);
    tween.fromTarget.copy(controls.target);
    tween.toTarget.copy(target);
}

/* ---------------------- كادر البداية ---------------------- */
/* بنحسب مسافة الكاميرا اللي تدخّل الأرض كلها في الشاشة، بدل رقم ثابت
   يبان صغير أو بعيد على شاشات مختلفة. */
const probeCam = new THREE.PerspectiveCamera(45, 1, 0.1, 20000);
const probePoint = new THREE.Vector3();

/* half = نص عرض المنطقة اللي عايزين ندخّلها في الكادر (مش لازم الأرض كلها)،
   والباقي بيكمّل بره الكادر ويذوب في الضباب زي أرض مفتوحة. */
function frameGround(half = 380, margin = 0.95) {
    const target = new THREE.Vector3(0, 0, 0);
    const dir = new THREE.Vector3(0.62, 0.52, 0.72).normalize();
    const corners = [];
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => [0, 40].forEach((y) => {
        corners.push([sx * half, y, sz * half]);
    })));
    probeCam.fov = camera.fov;
    probeCam.aspect = camera.aspect;
    probeCam.updateProjectionMatrix();
    let lo = 20;
    let hi = 14000;
    for (let i = 0; i < 30; i += 1) {
        const mid = (lo + hi) / 2;
        probeCam.position.copy(target).addScaledVector(dir, mid);
        probeCam.lookAt(target);
        probeCam.updateMatrixWorld(true);
        let fits = true;
        for (const c of corners) {
            probePoint.set(c[0], c[1], c[2]).project(probeCam);
            if (Math.abs(probePoint.x) > margin || Math.abs(probePoint.y) > margin) { fits = false; break; }
        }
        if (fits) hi = mid;
        else lo = mid;
    }
    return { pos: target.clone().addScaledVector(dir, hi), target };
}

/* ---------------------- تحريك الكاميرا بالأسهم ---------------------- */
/* الأسهم بتحرك الكاميرا بنفس إحساس السحب بالماوس: كل ما تفضل دايس، الحركة تفضل ماشية. */
const PAN_KEYS = new Set();
const PAN_DIRS = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

function inTextEntry(el) {
    if (!el || !el.tagName) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
}

function panSpeed(dt) {
    const dist = camera.position.distanceTo(controls.target);
    return THREE.MathUtils.clamp(dist * 0.18, 2.2, 125) * dt;
}

/* سرعة التحريك في المستوى (يمين/شمال، فوق/تحت) بوحدات في الثانية.
   بنزودها بالتدريج وبنعملها تلاشي ناعم لما تسيب الزرار، فمفيش وقفة فجائية. */
const panVel = new THREE.Vector2();

const panRight = new THREE.Vector3();
const panUp = new THREE.Vector3();
const panMove = new THREE.Vector3();
const panBefore = new THREE.Vector3();

function applyPan(dx, dy) {
    if (!dx && !dy) return;
    panRight.setFromMatrixColumn(camera.matrix, 0);
    panUp.setFromMatrixColumn(camera.matrix, 1);
    panMove.set(0, 0, 0).addScaledVector(panRight, dx).addScaledVector(panUp, dy);

    panBefore.copy(controls.target);
    controls.target.add(panMove);
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, -GROUND.reach, GROUND.reach);
    controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.2, 60);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, -GROUND.reach, GROUND.reach);

    /* بنحرّك الكاميرا بنفس الإزاحة اللي الهدف اتحركها فعلاً، فالزاوية بتفضل زي ما هي */
    camera.position.add(panMove.subVectors(controls.target, panBefore));
}

window.addEventListener('keydown', (event) => {
    const dir = PAN_DIRS[event.key];
    if (!dir) return;
    if (inTextEntry(event.target) || inTextEntry(document.activeElement)) return;
    event.preventDefault();
    if (PAN_KEYS.has(event.key)) return;
    PAN_KEYS.add(event.key);
    tween.active = false;
    /* دفعة ابتدائية صغيرة للسرعة عشان أول لحظة تبان، والباقي بيتبني بالتدريج */
    const kick = panSpeed(1) * 0.4;
    panVel.x += dir[0] * kick;
    panVel.y += dir[1] * kick;
}, { capture: true });

window.addEventListener('keyup', (event) => {
    if (PAN_DIRS[event.key]) PAN_KEYS.delete(event.key);
}, { capture: true });

window.addEventListener('blur', () => PAN_KEYS.clear());
document.addEventListener('visibilitychange', () => {
    if (document.hidden) PAN_KEYS.clear();
});

/* ---------------------------- التفاعل ---------------------------- */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = null;

function setPointer(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

canvas.addEventListener('pointerdown', (event) => { downPos = { x: event.clientX, y: event.clientY }; });

canvas.addEventListener('pointerup', (event) => {
    if (!downPos) return;
    const moved = Math.hypot(event.clientX - downPos.x, event.clientY - downPos.y);
    downPos = null;
    if (moved > 6) return;

    setPointer(event);
    raycaster.setFromCamera(pointer, camera);

    /* اضغط على أي مكان في الأرض، الكاميرا تروح هناك */
    const hit = raycaster.intersectObject(ground, false);
    if (!hit.length) return;
    const point = hit[0].point;
    const target = new THREE.Vector3(
        THREE.MathUtils.clamp(point.x, -GROUND.reach, GROUND.reach),
        0.6,
        THREE.MathUtils.clamp(point.z, -GROUND.reach, GROUND.reach),
    );
    flyTo(camera.position.clone().add(target.clone().sub(controls.target)), target);
});

/* ---------------------------- ساعة القاهرة ---------------------------- */

const clockTime = document.getElementById('clock-time');
const clockDate = document.getElementById('clock-date');

const AR_WEEKDAY = { Sunday: 'الأحد', Monday: 'الاتنين', Tuesday: 'التلات', Wednesday: 'الأربع', Thursday: 'الخميس', Friday: 'الجمعة', Saturday: 'السبت' };
const AR_MONTH = { January: 'يناير', February: 'فبراير', March: 'مارس', April: 'أبريل', May: 'مايو', June: 'يونيو', July: 'يوليو', August: 'أغسطس', September: 'سبتمبر', October: 'أكتوبر', November: 'نوفمبر', December: 'ديسمبر' };

function tickClock() {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: false,
        weekday: 'long', day: '2-digit', month: 'long',
    }).formatToParts(new Date());
    const get = (type) => parts.find((p) => p.type === type)?.value ?? '';
    const h = Number(get('hour')) % 24;
    const m = Number(get('minute'));
    if (clockTime) clockTime.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    if (clockDate) clockDate.textContent = `${AR_WEEKDAY[get('weekday')] ?? get('weekday')} ${get('day')} ${AR_MONTH[get('month')] ?? get('month')}`;
}

/* الساعة بتشتغل بس لو فيه عنصر ساعة في الصفحة */
if (clockTime || clockDate) {
    tickClock();
    setInterval(tickClock, 1000);
}

/* ---------------------------- الحركة ---------------------------- */

const clock = new THREE.Clock();
let crowdClock = 0;
let lastCrowd = -1;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);

function animate() {
    const dt = Math.min(clock.getDelta(), 0.05);

    if (tween.active) {
        tween.t += dt / tween.dur;
        const k = easeInOut(Math.min(tween.t, 1));
        camera.position.lerpVectors(tween.fromPos, tween.toPos, k);
        controls.target.lerpVectors(tween.fromTarget, tween.toTarget, k);
        if (tween.t >= 1) tween.active = false;
    }

    /* تحريك الكاميرا بالأسهم: تسريع ناعم وإسهال، وخطوة مربوطة بالوقت مش بعدد الفريمات */
    let dirX = 0;
    let dirY = 0;
    if (PAN_KEYS.has('ArrowLeft')) dirX -= 1;
    if (PAN_KEYS.has('ArrowRight')) dirX += 1;
    if (PAN_KEYS.has('ArrowUp')) dirY += 1;
    if (PAN_KEYS.has('ArrowDown')) dirY -= 1;
    if (dirX || dirY) {
        const len = Math.hypot(dirX, dirY);
        const speed = panSpeed(1);
        const ease = 1 - Math.exp(-dt * 9);
        panVel.x += ((dirX / len) * speed - panVel.x) * ease;
        panVel.y += ((dirY / len) * speed - panVel.y) * ease;
    } else if (panVel.lengthSq() > 0) {
        panVel.multiplyScalar(Math.exp(-dt * 6.5));
        if (panVel.lengthSq() < 0.0025) panVel.set(0, 0);
    }
    if (panVel.x || panVel.y) applyPan(panVel.x * dt, panVel.y * dt);

    /* الضباب مربوط بمسافة الكاميرا: الأرض البعيدة دايمًا بتذوب في السما */
    const viewDist = camera.position.distanceTo(controls.target);
    scene.fog.near = Math.max(900, viewDist * 1.9);
    scene.fog.far = Math.max(4200, viewDist * 5.2);

    /* الشمس بتتبع النقطة اللي الكاميرا بتبص عليها، وتغطية الشادو بتكبر
       مع بعد الكاميرا عشان الحد بتاعها يفضل بره الكادر. */
    sunTarget.position.set(controls.target.x, 0, controls.target.z);
    sky.applySunPosition(sunTarget.position);
    const coverage = THREE.MathUtils.clamp(viewDist * 0.9, 220, 1100);
    const shadowCam = sun.shadow.camera;
    if (Math.abs(shadowCam.right - coverage) > 1) {
        shadowCam.left = -coverage;
        shadowCam.right = coverage;
        shadowCam.top = coverage;
        shadowCam.bottom = -coverage;
        shadowCam.far = coverage * 2 + 400;
        shadowCam.updateProjectionMatrix();
    }

    /* الوقت بيمشي، والسما والإضاءة بيتبعوه */
    dayClock.update(dt);
    timeOfDay = dayClock.time;
    sky.setTime(timeOfDay);
    tickDayPanel();

    zoo.update(dt, controls.target);

    /* عدد الناس جوّه الحديقة بيتقرأ من الزوار نفسهم مش من عدّاد التذاكر */
    if (visitors) {
        crowdClock += dt;
        if (crowdClock > 0.8) {
            crowdClock = 0;
            const n = visitors.count();
            if (n !== lastCrowd) {
                lastCrowd = n;
                const el = document.getElementById('t-inside');
                if (el) el.textContent = String(n);
                zoo.setCrowd(n);
            }
        }
    }
    if (visitors) {
        try { visitors.update(dt); } catch (err) { window.__zooErr = String(err && err.stack || err); }
    }
    if (keepers) {
        try { keepers.update(dt); } catch (err) { window.__zooErr2 = String(err && err.stack || err); }
    }

    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
}

function fitStage() {
    const { w, h } = stageSize();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    /* نسبة البكسل بتتظبط مع كل تغيير في المقاس، مش مرة واحدة عند التحميل */
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
}

window.addEventListener('resize', fitStage);
if (window.ResizeObserver) new ResizeObserver(fitStage).observe(canvas);

/* كادر البداية: من بره المدخل، داخل على الحديقة */
camera.position.copy(zoo.opening.pos);
controls.target.copy(zoo.opening.target);

/* ?cam=x,y,z&look=x,y,z — بتسهّل تجربة كادر معين بسرعة */
const qs = new URLSearchParams(location.search);
const vec = (key) => {
    const raw = qs.get(key);
    if (!raw) return null;
    const parts = raw.split(',').map(Number);
    return parts.length === 3 && parts.every((n) => Number.isFinite(n)) ? new THREE.Vector3(...parts) : null;
};
const camOverride = vec('cam');
const lookOverride = vec('look');
if (camOverride) camera.position.copy(camOverride);
if (lookOverride) controls.target.copy(lookOverride);
controls.update();

/* أول كادر: بنقيس المقاس بعد ما الصفحة تستقر، وبنرسم مرتين قبل ما نشيل الستارة
   عشان أول حاجة تبان تكون كادر كامل بالحجم الصح مش وميض */
fitStage();
camera.updateProjectionMatrix();
renderer.render(scene, camera);
requestAnimationFrame(animate);

const loader = document.getElementById('loader');
if (loader) {
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            fitStage();
            renderer.render(scene, camera);
            loader.classList.add('is-done');
            setTimeout(() => loader.remove(), 600);
        });
    });
}

/* ---------------------------- شباك التذاكر (الواجهة) ---------------------------- */

/* السعر والعملة في tickets.js (TICKETS) — واللوحة هنا بتقرأ منهم */
const ledger = createLedger({ keyProvider: () => dayClock.dayKey() });

/* الزوار: بيدخلوا ويخرجوا ويحركوا شباك التذاكر بنفسهم */
visitors = createVisitors({ scene: world, routes: zoo.routes, ledger, gate: zoo, dayClock });
keepers = createKeepers({ scene: world, routes: zoo.routes, dayClock });
window.__zoo = { zoo, visitors, keepers, ledger, dayClock, scene };
const $ = (id) => document.getElementById(id);

const hudEls = {
    price: $('t-price'),
    cur: $('t-cur'),
    in: $('t-in'),
    out: $('t-out'),
    rev: $('t-rev'),
    inside: $('t-inside'),
    days: $('t-days'),
    hud: $('hud'),
    body: $('hud-body'),
};

const AR_DAY = { Sunday: 'الأحد', Monday: 'الاتنين', Tuesday: 'التلات', Wednesday: 'الأربع', Thursday: 'الخميس', Friday: 'الجمعة', Saturday: 'السبت' };

function dayLabel(key) {
    /* مفتاح اليوم بقى "day-3" (يوم الحديقة) مش تاريخ */
    if (typeof key === 'string' && key.indexOf('day-') === 0) return `يوم ${key.slice(4)}`;
    const d = new Date(`${key}T12:00:00`);
    if (Number.isNaN(d.getTime())) return String(key);
    const wd = new Intl.DateTimeFormat('en-GB', { weekday: 'long' }).format(d);
    return `${AR_DAY[wd] ?? wd} ${key.slice(8)}/${key.slice(5, 7)}`;
}

let lastClockText = '';
function tickDayPanel() {
    const text = dayClock.clockText();
    if (text === lastClockText) return;
    lastClockText = text;
    const d = document.getElementById('t-day');
    const c = document.getElementById('t-clock');
    const p = document.getElementById('t-phase');
    if (d) d.textContent = dayClock.dayLabel();
    if (c) c.textContent = text;
    if (p) p.textContent = dayClock.phaseAr();
}

ledger.subscribe((state) => {
    if (hudEls.price) hudEls.price.textContent = String(state.price);
    if (hudEls.cur) hudEls.cur.textContent = state.currency;
    if (hudEls.in) hudEls.in.textContent = String(state.today.in);
    if (hudEls.out) hudEls.out.textContent = String(state.today.out);
    if (hudEls.rev) hudEls.rev.textContent = `${state.today.revenue} ${state.currency}`;
    if (hudEls.inside) hudEls.inside.textContent = String(state.inside);
    if (hudEls.days) {
        hudEls.days.innerHTML = state.days
            .slice(0, 30)
            .map((d) => `<div><span>${dayLabel(d.key)}</span><span>${d.in} د · ${d.revenue} ${state.currency}</span></div>`)
            .join('');
    }
    zoo.setTicketState({ ...state, day: dayClock.day });
});

$('btn-ticket')?.addEventListener('click', () => {
    ledger.enter(1);
    zoo.passGate('in');
});
$('btn-exit')?.addEventListener('click', () => {
    ledger.leave(1);
    zoo.passGate('out');
});
$('btn-days')?.addEventListener('click', () => {
    if (!hudEls.days) return;
    hudEls.days.hidden = !hudEls.days.hidden;
});
$('hud-toggle')?.addEventListener('click', () => {
    const closed = hudEls.hud.classList.toggle('is-closed');
    $('hud-toggle')?.setAttribute('aria-expanded', String(!closed));
});
$('btn-overview')?.addEventListener('click', () => {
    flyTo(zoo.overview.pos.clone(), zoo.overview.target.clone());
});
