import * as THREE from 'three';
import { OrbitControls } from './OrbitControls.js';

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
scene.fog = new THREE.Fog('#18242f', 90, 300);

const camera = new THREE.PerspectiveCamera(stage0.w / stage0.h < 0.85 ? 58 : 44, stage0.w / stage0.h, 0.1, 900);
camera.position.set(24, 14, 32);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 4, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 3;
controls.maxDistance = 260;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minPolarAngle = 0.12;
controls.panSpeed = 0.7;
controls.rotateSpeed = 0.5;
controls.zoomSpeed = 0.85;
controls.update();

/* ---------------------------- السما ---------------------------- */

/* سما متدرجة: غامقة فوق وبتفتح عند الأفق، والضباب بنفس لون الأفق
   عشان الأرض تذوب في السما من غير خط قاطع. */
const sky = (() => {
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#05070a');
    grad.addColorStop(0.42, '#0b131b');
    grad.addColorStop(0.52, '#18242f');
    grad.addColorStop(1, '#18242f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(600, 32, 24),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }),
    );
    scene.add(mesh);
    return mesh;
})();

/* ---------------------------- lights ---------------------------- */

scene.add(new THREE.HemisphereLight('#93a6ba', '#0a0b0e', 0.95));
scene.add(new THREE.AmbientLight('#ffffff', 0.12));

const sun = new THREE.DirectionalLight('#ffdcb2', 2.0);
sun.position.set(26, 44, 30);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -60;
sun.shadow.camera.right = 60;
sun.shadow.camera.top = 60;
sun.shadow.camera.bottom = -60;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 180;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.025;
sun.shadow.radius = 2.2;
scene.add(sun);

const fill = new THREE.DirectionalLight('#8fb4d6', 0.4);
fill.position.set(-22, 18, -14);
scene.add(fill);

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

const GROUND = { size: 400, reach: 150 };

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
    tex.repeat.set(60, 60);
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
    return THREE.MathUtils.clamp(dist * 0.18, 2.2, 26) * dt;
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

    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
}

function fitStage() {
    const { w, h } = stageSize();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
}

window.addEventListener('resize', fitStage);
if (window.ResizeObserver) new ResizeObserver(fitStage).observe(canvas);

renderer.render(scene, camera);
requestAnimationFrame(animate);

const loader = document.getElementById('loader');
if (loader) {
    requestAnimationFrame(() => {
        loader.classList.add('is-done');
        setTimeout(() => loader.remove(), 600);
    });
}
