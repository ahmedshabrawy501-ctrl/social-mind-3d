import * as THREE from 'three';
import { OrbitControls } from './OrbitControls.js';
import { createHuman, createChair } from './person.js';

/* ------------------------------------------------------------------ *
 * سوشيال مايند · مكتب ثلاثي الأبعاد (three.js / WebGL)
 * ------------------------------------------------------------------ */

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

/* المشهد بياخد مساحته من الجريد (مش الشاشة كلها) عشان مفيش بانل يغطي الأرض */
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
scene.fog = new THREE.Fog('#080a0d', 80, 170);

const camera = new THREE.PerspectiveCamera(stage0.w / stage0.h < 0.85 ? 58 : 44, stage0.w / stage0.h, 0.1, 320);
camera.position.set(15.0, 12.6, 17.6);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.9, 0.2);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 3;
controls.maxDistance = 110;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minPolarAngle = 0.12;
controls.panSpeed = 0.7;
controls.rotateSpeed = 0.5;
controls.zoomSpeed = 0.85;
controls.update();

/* ---------------------------- lights ---------------------------- */

scene.add(new THREE.HemisphereLight('#93a6ba', '#0a0b0e', 0.95));
scene.add(new THREE.AmbientLight('#ffffff', 0.12));

const sun = new THREE.DirectionalLight('#ffdcb2', 2.0);
sun.position.set(16, 26, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -34;
sun.shadow.camera.right = 34;
sun.shadow.camera.top = 30;
sun.shadow.camera.bottom = -30;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 95;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.025;
sun.shadow.radius = 2.2;
scene.add(sun);

const fill = new THREE.DirectionalLight('#8fb4d6', 0.4);
fill.position.set(-12, 10, -7);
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

function drawText(ctx, text, { x, y, size, weight = 700, color = '#2a2622', align = 'center', rtl = true }) {
    ctx.save();
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px "Segoe UI", Tahoma, "Noto Kufi Arabic", Arial, sans-serif`;
    ctx.fillText(text, x, y);
    ctx.restore();
}

function pillTexture(arabic, latin) {
    const w = 768;
    const h = latin ? 300 : 220;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const r = 46;
    ctx.fillStyle = 'rgba(13,15,19,0.93)';
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.arcTo(w, 0, w, h, r);
    ctx.arcTo(w, h, 0, h, r);
    ctx.arcTo(0, h, 0, 0, r);
    ctx.arcTo(0, 0, w, 0, r);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    ctx.stroke();
    drawText(ctx, arabic, { x: w / 2, y: latin ? h * 0.42 : h / 2, size: 92, color: '#f6f3ed' });
    if (latin) drawText(ctx, latin, { x: w / 2, y: h * 0.76, size: 44, weight: 600, color: 'rgba(246,243,237,0.62)', rtl: false });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

function pillSprite(arabic, latin, scale = 1) {
    const tex = pillTexture(arabic, latin);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    const aspect = 768 / (latin ? 300 : 220);
    sprite.userData.baseHeight = (latin ? 1.5 : 0.95) * scale;
    sprite.userData.aspect = aspect;
    sprite.scale.set(sprite.userData.baseHeight * aspect, sprite.userData.baseHeight, 1);
    return sprite;
}

// keeps a label the same apparent size however far the camera is
function sizeLabel(sprite, min = 0.24, max = 1.05, k = 0.024) {
    const d = camera.position.distanceTo(sprite.position);
    const factor = THREE.MathUtils.clamp(d * k, min, max);
    const h = sprite.userData.baseHeight * factor;
    sprite.scale.set(h * sprite.userData.aspect, h, 1);
}

/* ---------------------------- the room ---------------------------- */

const ROOM = { minX: -22, maxX: 22, minZ: -14, maxZ: 14, wall: 4.4 };
const world = new THREE.Group();
scene.add(world);

function floorTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#33322f';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i += 1) {
        ctx.fillStyle = `rgba(${40 + Math.random() * 90 | 0},${36 + Math.random() * 82 | 0},${32 + Math.random() * 74 | 0},0.32)`;
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 5, 2 + Math.random() * 5);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, 512, 512);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(15, 10);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

// dark ground the room sits on
const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshStandardMaterial({ color: '#07080b', roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.06;
scene.add(ground);

const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM.maxX - ROOM.minX, ROOM.maxZ - ROOM.minZ),
    new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.82, metalness: 0.06, color: '#ffffff' }),
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
world.add(floor);

const wallMat = mat('#3f4144', { roughness: 0.96 });
const backWall = box(ROOM.maxX - ROOM.minX, ROOM.wall, 0.28, wallMat);
backWall.position.set(0, ROOM.wall / 2, ROOM.minZ);
world.add(backWall);

const sideWall = box(0.28, ROOM.wall, ROOM.maxZ - ROOM.minZ, wallMat);
sideWall.position.set(ROOM.minX, ROOM.wall / 2, 0);
world.add(sideWall);

const skirtBack = box(ROOM.maxX - ROOM.minX, 0.16, 0.34, '#1c1a17');
skirtBack.position.set(0, 0.08, ROOM.minZ + 0.03);
world.add(skirtBack);
const skirtSide = box(0.34, 0.16, ROOM.maxZ - ROOM.minZ, '#1c1a17');
skirtSide.position.set(ROOM.minX + 0.03, 0.08, 0);
world.add(skirtSide);

// window on the back wall
const windowGroup = new THREE.Group();
windowGroup.position.set(4.0, 2.55, ROOM.minZ + 0.17);
const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(10.2, 3.2),
    new THREE.MeshStandardMaterial({ color: '#0f2237', emissive: '#17436b', emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.1 }),
);
windowGroup.add(glass);
for (let i = -2; i <= 2; i += 1) {
    const mullion = box(0.1, 3.2, 0.16, '#1e1c19');
    mullion.position.set(i * 2.55, 0, 0.1);
    windowGroup.add(mullion);
}
const sill = box(10.5, 0.16, 0.36, '#2b2723');
sill.position.set(0, -1.68, 0.06);
windowGroup.add(sill);
world.add(windowGroup);

// brand on the back wall
const brandPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 2.1),
    new THREE.MeshBasicMaterial({ map: (() => {
        const c = document.createElement('canvas');
        c.width = 1024;
        c.height = 320;
        const ctx = c.getContext('2d');
        drawText(ctx, 'سوشيال مايند', { x: 512, y: 128, size: 150, color: '#4c9aff' });
        drawText(ctx, 'SOCIAL MIND', { x: 512, y: 258, size: 52, weight: 600, color: 'rgba(76,154,255,0.7)', rtl: false });
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    })(), transparent: true }),
);
brandPlane.position.set(-15.6, 3.0, ROOM.minZ + 0.17);
world.add(brandPlane);

// wall clock showing the real Cairo time
const clockCanvas = document.createElement('canvas');
clockCanvas.width = clockCanvas.height = 256;
const clockCtx = clockCanvas.getContext('2d');
const clockTex = new THREE.CanvasTexture(clockCanvas);
clockTex.colorSpace = THREE.SRGBColorSpace;
const wallClock = new THREE.Mesh(new THREE.CircleGeometry(0.52, 48), new THREE.MeshBasicMaterial({ map: clockTex, transparent: true }));
wallClock.position.set(-0.8, 2.62, -3.86);
world.add(wallClock);
const wallClockRim = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.58, 48), new THREE.MeshBasicMaterial({ color: '#121110' }));
wallClockRim.position.set(-0.8, 2.62, -3.87);
world.add(wallClockRim);

function drawWallClock(h, m, s) {
    const size = 256;
    const ctx = clockCtx;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#efe9dd';
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,36,32,0.25)';
    ctx.lineWidth = 5;
    ctx.stroke();
    for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        const r1 = size / 2 - 16;
        const r2 = size / 2 - (i % 3 === 0 ? 34 : 26);
        ctx.beginPath();
        ctx.strokeStyle = i % 3 === 0 ? '#2f2a25' : 'rgba(47,42,37,0.5)';
        ctx.lineWidth = i % 3 === 0 ? 7 : 4;
        ctx.moveTo(size / 2 + Math.sin(a) * r1, size / 2 - Math.cos(a) * r1);
        ctx.lineTo(size / 2 + Math.sin(a) * r2, size / 2 - Math.cos(a) * r2);
        ctx.stroke();
    }
    const hand = (angle, length, width, color) => {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.moveTo(size / 2, size / 2);
        ctx.lineTo(size / 2 + Math.sin(angle) * length, size / 2 - Math.cos(angle) * length);
        ctx.stroke();
    };
    const hourAngle = ((h % 12) + m / 60) / 12 * Math.PI * 2;
    const minAngle = (m + s / 60) / 60 * Math.PI * 2;
    const secAngle = s / 60 * Math.PI * 2;
    hand(hourAngle, size * 0.24, 11, '#2b2621');
    hand(minAngle, size * 0.34, 7, '#2b2621');
    hand(secAngle, size * 0.37, 3, '#b3543f');
    ctx.beginPath();
    ctx.fillStyle = '#2b2621';
    ctx.arc(size / 2, size / 2, 7, 0, Math.PI * 2);
    ctx.fill();
    clockTex.needsUpdate = true;
}

// whiteboard on the side wall
const board = box(0.1, 1.7, 3.4, '#d9d6cc', { roughness: 0.35 });
board.position.set(ROOM.minX + 0.22, 2.25, -9.0);
world.add(board);
const boardFrame = box(0.06, 1.82, 3.52, '#2e2b27');
boardFrame.position.set(ROOM.minX + 0.16, 2.25, -9.0);
world.add(boardFrame);

// سور قصير + درابزين زجاج على الجهة اليمنى
const parapet = box(0.24, 0.9, ROOM.maxZ - ROOM.minZ, wallMat);
parapet.position.set(ROOM.maxX, 0.45, 0);
world.add(parapet);
const railGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM.maxZ - ROOM.minZ, 1.0),
    new THREE.MeshStandardMaterial({ color: '#41607a', transparent: true, opacity: 0.14, roughness: 0.1 }),
);
railGlass.rotation.y = Math.PI / 2;
railGlass.position.set(ROOM.maxX, 1.4, 0);
world.add(railGlass);
const railTop = box(0.07, 0.06, ROOM.maxZ - ROOM.minZ, '#26231f', { metalness: 0.5, roughness: 0.4 });
railTop.position.set(ROOM.maxX, 1.9, 0);
world.add(railTop);

// rug
const rug = new THREE.Mesh(new THREE.CircleGeometry(3.1, 64), new THREE.MeshStandardMaterial({ color: '#26332f', roughness: 1 }));
rug.rotation.x = -Math.PI / 2;
rug.scale.set(1, 0.78, 1);
rug.position.set(-12.0, 0.012, 10.6);
rug.receiveShadow = true;
world.add(rug);


/* ---------------------- الجدران الداخلية والغرف ---------------------- */

const PART_H = 3.1;

function wallZ(z, x1, x2, h = PART_H, thick = 0.2) {
    const w = box(Math.abs(x2 - x1), h, thick, wallMat);
    w.position.set((x1 + x2) / 2, h / 2, z);
    w.receiveShadow = true;
    world.add(w);
    return w;
}

function wallX(x, z1, z2, h = PART_H, thick = 0.2) {
    const w = box(thick, h, Math.abs(z2 - z1), wallMat);
    w.position.set(x, h / 2, (z1 + z2) / 2);
    w.receiveShadow = true;
    world.add(w);
    return w;
}

function doorFrame(x, z, along = 'x', w = 2.6) {
    const beam = along === 'x'
        ? box(w + 0.3, 0.18, 0.26, '#4a443b')
        : box(0.26, 0.18, w + 0.3, '#4a443b');
    beam.position.set(x, 2.35, z);
    world.add(beam);
    const post1 = box(0.12, 2.35, 0.24, '#4a443b');
    post1.position.set(along === 'x' ? x - w / 2 : x, 1.17, along === 'x' ? z : z - w / 2);
    world.add(post1);
    const post2 = box(0.12, 2.35, 0.24, '#4a443b');
    post2.position.set(along === 'x' ? x + w / 2 : x, 1.17, along === 'x' ? z : z + w / 2);
    world.add(post2);
}

// غرف الشغل في الضهر: محتوى | تصميم | مونتاج | سوشيال | ذكاء اصطناعي
[-9, 1, 11, 16.5].forEach((x) => wallX(x, ROOM.minZ, -4));
// حيطة الكوريدور بفتحات الأبواب
[[-22, -16.8], [-14.2, -5.3], [-2.7, 4.7], [7.3, 12.45], [15.05, 17.95], [20.55, 22]].forEach(([a, b]) => wallZ(-4, a, b));
[-15.5, -4, 6, 13.75, 19.25].forEach((x) => doorFrame(x, -4, 'x'));

// مكتبك: أوضة كبيرة قدام يمين
wallZ(0, 6, 7.9);
wallZ(0, 10.7, ROOM.maxX);
doorFrame(9.3, 0, 'x');
wallX(6, 0, 5.9);
wallX(6, 8.7, ROOM.maxZ);
doorFrame(6, 7.3, 'z');

// حواجز الاستقبال/الإدارة في الكوريدور
wallZ(-4, -5.3, -2.7);

/* ------------------------- furniture builders ------------------------- */


function desk(x, z, accent) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    // سطح المكتب
    const top = box(3.0, 0.07, 1.35, '#3f3931', { roughness: 0.42 });
    top.position.y = 0.75;
    g.add(top);

    // رجلين معدنية رفيعة — عشان المساحة تحت المكتب تفضل مفتوحة
    [[-1.38, -0.58], [1.38, -0.58], [-1.38, 0.58], [1.38, 0.58]].forEach(([lx, lz]) => {
        const leg = box(0.05, 0.73, 0.05, '#1a1917', { metalness: 0.55, roughness: 0.35 });
        leg.position.set(lx, 0.365, lz);
        g.add(leg);
    });
    const brace = box(2.7, 0.04, 0.04, '#1a1917', { metalness: 0.55, roughness: 0.35 });
    brace.position.set(0, 0.2, -0.56);
    g.add(brace);

    // درج تحت المكتب
    const drawer = box(0.52, 0.6, 0.9, '#2f2b26', { roughness: 0.65 });
    drawer.position.set(1.0, 0.3, -0.1);
    g.add(drawer);
    const handle = box(0.2, 0.02, 0.02, '#8b857a', { metalness: 0.6, roughness: 0.3 });
    handle.position.set(1.0, 0.46, 0.36);
    g.add(handle);

    // لابتوب مفتوح قدام الشخص (الضهر ناحية الكاميرا)
    const laptopBase = box(0.52, 0.02, 0.36, '#333a42', { metalness: 0.5, roughness: 0.35 });
    laptopBase.position.set(-0.15, 0.79, 0.18);
    g.add(laptopBase);
    const laptopLid = box(0.52, 0.34, 0.02, '#333a42', { metalness: 0.5, roughness: 0.35 });
    laptopLid.position.set(-0.15, 0.96, 0.35);
    laptopLid.rotation.x = -0.22;
    g.add(laptopLid);
    const lidLogo = new THREE.Mesh(new THREE.CircleGeometry(0.045, 18), new THREE.MeshStandardMaterial({ color: '#5c6670', roughness: 0.4, metalness: 0.6 }));
    lidLogo.position.set(-0.15, 0.96, 0.365);
    lidLogo.rotation.x = -0.22;
    g.add(lidLogo);

    // شاشة تانية على الجنب
    const stand = cyl(0.045, 0.075, 0.26, '#2f2c28', 16, { metalness: 0.55, roughness: 0.35 });
    stand.position.set(0.95, 0.9, 0.02);
    g.add(stand);
    const panel = box(0.82, 0.48, 0.03, '#221f1c', { roughness: 0.4 });
    panel.position.set(1.05, 1.2, -0.05);
    panel.rotation.y = -0.4;
    g.add(panel);
    const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.75, 0.41),
        new THREE.MeshStandardMaterial({ color: '#0e141b', emissive: accent, emissiveIntensity: 1.0, roughness: 0.22 }),
    );
    screen.position.set(1.04, 1.2, -0.033);
    screen.rotation.y = -0.4;
    g.add(screen);

    // كوباية ودفتر وقلم
    const mug = cyl(0.06, 0.052, 0.1, accent, 18);
    mug.position.set(-1.05, 0.83, 0.28);
    g.add(mug);
    const notebook = box(0.3, 0.02, 0.22, '#cfc8ba', { roughness: 0.8 });
    notebook.position.set(0.35, 0.79, 0.3);
    notebook.rotation.y = -0.18;
    g.add(notebook);
    const pen = cyl(0.006, 0.006, 0.14, '#3b3a38', 8, { metalness: 0.4 });
    pen.position.set(0.4, 0.81, 0.24);
    pen.rotation.set(0, 0, Math.PI / 2);
    g.add(pen);

    // لمبة مكتب صغيرة
    const lampBase = cyl(0.09, 0.1, 0.03, '#26231f', 18, { metalness: 0.5, roughness: 0.4 });
    lampBase.position.set(1.24, 0.8, -0.3);
    g.add(lampBase);
    const lampArm = cyl(0.014, 0.014, 0.52, '#26231f', 10, { metalness: 0.6, roughness: 0.35 });
    lampArm.position.set(1.2, 1.05, -0.3);
    lampArm.rotation.z = -0.28;
    g.add(lampArm);
    const lampHead = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.12, 18, 1, true), mat('#26231f', { metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide }));
    lampHead.position.set(1.07, 1.28, -0.3);
    lampHead.rotation.set(0.5, 0, 0.5);
    g.add(lampHead);
    const lampGlow = sphere(0.045, '#fff6e2', { emissive: '#ffd9a0', emissiveIntensity: 2.2 });
    lampGlow.position.set(1.07, 1.25, -0.29);
    g.add(lampGlow);
    const deskLight = new THREE.PointLight('#ffcf9a', 6.0, 5.0, 2);
    deskLight.position.set(1.02, 1.2, -0.2);
    g.add(deskLight);

    return g;
}

function plant(x, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);
    const pot = cyl(0.3, 0.22, 0.42, '#6d4638', 20, { roughness: 0.9 });
    pot.position.y = 0.21;
    g.add(pot);
    const soil = cyl(0.26, 0.26, 0.03, '#3a2f26', 18);
    soil.position.y = 0.42;
    g.add(soil);
    for (let i = 0; i < 8; i += 1) {
        const leaf = sphere(0.26 + Math.random() * 0.1, i % 2 ? '#2c5b41' : '#376b4c', { roughness: 0.9 });
        leaf.scale.set(0.5, 1.5, 0.5);
        const a = (i / 8) * Math.PI * 2;
        leaf.position.set(Math.cos(a) * 0.2, 0.78 + Math.random() * 0.42, Math.sin(a) * 0.2);
        leaf.rotation.set(Math.cos(a) * 0.35, a, Math.sin(a) * 0.35);
        g.add(leaf);
    }
    return g;
}

function bookshelf(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const shellMat = mat('#463c30', { roughness: 0.85 });
    const sideL = box(0.1, 2.3, 0.42, shellMat);
    sideL.position.set(-1.25, 1.15, 0);
    g.add(sideL);
    const sideR = box(0.1, 2.3, 0.42, shellMat);
    sideR.position.set(1.25, 1.15, 0);
    g.add(sideR);
    const topPanel = box(2.6, 0.1, 0.42, shellMat);
    topPanel.position.set(0, 2.3, 0);
    g.add(topPanel);
    const backPanel = box(2.6, 2.3, 0.06, '#332b22');
    backPanel.position.set(0, 1.15, -0.18);
    g.add(backPanel);
    const colors = ['#7a5c3f', '#42584a', '#7a3c2f', '#374a63', '#8a6c3a', '#544636'];
    for (let row = 0; row < 3; row += 1) {
        const shelf = box(2.5, 0.07, 0.4, shellMat);
        shelf.position.set(0, 0.5 + row * 0.72, 0);
        g.add(shelf);
        for (let i = 0; i < 12; i += 1) {
            const book = box(0.09, 0.4 + Math.random() * 0.16, 0.3, colors[(row + i) % colors.length]);
            book.position.set(-1.1 + i * 0.19, 0.75 + row * 0.72, 0.02);
            book.rotation.z = Math.random() * 0.06;
            g.add(book);
        }
    }
    return g;
}

function meetingRoom() {
    const g = new THREE.Group();
    g.position.set(8.2, 0, 6.4);

    const solidMat = mat('#3a352f', { roughness: 0.95 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#5b7f96', transparent: true, opacity: 0.16, roughness: 0.1, metalness: 0.05 });

    // back solid wall (TV wall) + glass above
    const backSolid = box(5.0, 1.0, 0.12, solidMat);
    backSolid.position.set(0, 0.5, -2.5);
    g.add(backSolid);
    const tvPanel = box(2.5, 1.45, 0.09, '#191715');
    tvPanel.position.set(0, 2.0, -2.47);
    g.add(tvPanel);
    const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.0), glassMat);
    backGlass.position.set(0, 2.4, -2.5);
    g.add(backGlass);

    // side glass
    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 3.4), glassMat);
    sideGlass.rotation.y = Math.PI / 2;
    sideGlass.position.set(-2.5, 1.7, 0);
    g.add(sideGlass);

    const frameMat = mat('#2a2723', { metalness: 0.55, roughness: 0.4 });
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.08, 0.1), frameMat);
    railTop.position.set(0, 3.42, -2.5);
    g.add(railTop);
    const railSideTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 5.1), frameMat);
    railSideTop.position.set(-2.5, 3.42, 0);
    g.add(railSideTop);
    const postFront = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.4, 0.1), frameMat);
    postFront.position.set(-2.5, 1.7, 2.5);
    g.add(postFront);

    // table
    const table = box(3.6, 0.12, 1.5, '#3b352e', { roughness: 0.45 });
    table.position.y = 0.76;
    g.add(table);
    const tableLeg = cyl(0.14, 0.22, 0.72, '#1d1b18', 18, { metalness: 0.4 });
    tableLeg.position.y = 0.36;
    g.add(tableLeg);

    // chairs
    const chairMat = mat('#222a30', { roughness: 0.85 });
    [[-1.2, -1.05], [0, -1.05], [1.2, -1.05], [-1.2, 1.05], [0, 1.05], [1.2, 1.05]].forEach(([cx, cz]) => {
        const chair = new THREE.Group();
        chair.position.set(cx, 0, cz);
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.55), chairMat);
        seat.position.y = 0.45;
        seat.castShadow = true;
        chair.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.08), chairMat);
        back.position.set(0, 0.74, cz > 0 ? 0.24 : -0.24);
        back.castShadow = true;
        chair.add(back);
        for (let i = 0; i < 4; i += 1) {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), frameMat);
            leg.position.set(i < 2 ? -0.22 : 0.22, 0.22, i % 2 ? -0.22 : 0.22);
            chair.add(leg);
        }
        g.add(chair);
    });

    // TV on the solid wall
    const tv = box(2.1, 1.2, 0.08, '#0f0f11');
    tv.position.set(0, 2.0, -2.4);
    g.add(tv);
    const tvScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.96, 1.06),
        new THREE.MeshStandardMaterial({ color: '#0e1622', emissive: '#4f9ad6', emissiveIntensity: 0.9, roughness: 0.28 }),
    );
    tvScreen.position.set(0, 2.0, -2.35);
    g.add(tvScreen);

    return g;
}

function coffeeCorner() {
    const g = new THREE.Group();
    g.position.set(-10.8, 0, 5.2);

    const counter = box(3.4, 1.0, 0.95, '#3a332b', { roughness: 0.7 });
    counter.position.set(0, 0.5, 0);
    g.add(counter);
    const counterTop = box(3.55, 0.1, 1.05, '#211d18', { roughness: 0.4 });
    counterTop.position.set(0, 1.03, 0);
    g.add(counterTop);

    const machine = box(0.62, 0.74, 0.5, '#2e2e33', { metalness: 0.55, roughness: 0.32 });
    machine.position.set(-0.95, 1.45, -0.05);
    g.add(machine);
    const machineFace = box(0.36, 0.26, 0.03, '#8d949c', { metalness: 0.6, roughness: 0.3 });
    machineFace.position.set(-0.95, 1.52, 0.21);
    g.add(machineFace);
    const spout = cyl(0.03, 0.03, 0.16, '#8b8f96', 12, { metalness: 0.8, roughness: 0.2 });
    spout.position.set(-0.95, 1.14, 0.21);
    g.add(spout);

    for (let i = 0; i < 4; i += 1) {
        const cup = cyl(0.055, 0.045, 0.1, '#cfc9bd', 16, { roughness: 0.6 });
        cup.position.set(0.1 + i * 0.18, 1.13, 0.05);
        g.add(cup);
    }

    // espresso cups stack + a bowl of fruit-ish spheres
    for (let i = 0; i < 3; i += 1) {
        const orange = sphere(0.09, '#d98c3c', { roughness: 0.75 });
        orange.position.set(0.85 + i * 0.19, 1.17, 0.02);
        g.add(orange);
    }

    [-0.9, 0.5].forEach((sx) => {
        const stool = new THREE.Group();
        stool.position.set(sx, 0, 1.05);
        const seat = cyl(0.24, 0.24, 0.09, '#4a3d2c', 22, { roughness: 0.8 });
        seat.position.y = 0.62;
        stool.add(seat);
        const post = cyl(0.05, 0.05, 0.6, '#1e1c19', 14, { metalness: 0.5 });
        post.position.y = 0.3;
        stool.add(post);
        const foot = cyl(0.2, 0.2, 0.04, '#1e1c19', 18, { metalness: 0.5 });
        foot.position.y = 0.02;
        stool.add(foot);
        g.add(stool);
    });

    const cable = cyl(0.012, 0.012, 1.2, '#2b2825', 8);
    cable.position.set(0, 3.4, 0);
    g.add(cable);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.44, 26, 1, true), mat('#7a5c33', { roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide }));
    shade.position.set(0, 2.7, 0);
    g.add(shade);
    const bulb = sphere(0.12, '#fff3d6', { emissive: '#ffcf8a', emissiveIntensity: 2.6 });
    bulb.position.set(0, 2.52, 0);
    g.add(bulb);
    const warm = new THREE.PointLight('#ffc98c', 11, 10, 2);
    warm.position.set(0, 2.45, 0);
    g.add(warm);

    return g;
}

function lounge() {
    const g = new THREE.Group();
    g.position.set(-2.2, 0, 4.4);

    const sofaMat = mat('#2c3a3d', { roughness: 0.95 });
    const seat = box(2.6, 0.42, 0.95, sofaMat);
    seat.position.set(0, 0.36, 0);
    g.add(seat);
    const back = box(2.6, 0.62, 0.24, sofaMat);
    back.position.set(0, 0.72, -0.36);
    g.add(back);
    [-1.3, 1.3].forEach((ax) => {
        const arm = box(0.24, 0.5, 0.95, sofaMat);
        arm.position.set(ax, 0.46, 0);
        g.add(arm);
    });
    const cushion1 = box(0.7, 0.16, 0.8, '#4c4335', { roughness: 1 });
    cushion1.position.set(-0.6, 0.64, 0.02);
    g.add(cushion1);
    const cushion2 = box(0.7, 0.16, 0.8, '#33483f', { roughness: 1 });
    cushion2.position.set(0.6, 0.64, 0.02);
    g.add(cushion2);

    // coffee table
    const tableTop = box(1.5, 0.09, 0.8, '#39332c', { roughness: 0.5 });
    tableTop.position.set(0, 0.44, 1.35);
    g.add(tableTop);
    [-0.6, 0.6].forEach((tx) => {
        const leg = cyl(0.04, 0.04, 0.44, '#1e1c19', 10, { metalness: 0.5 });
        leg.position.set(tx, 0.22, 1.35);
        g.add(leg);
    });
    const book = box(0.34, 0.06, 0.26, '#7a3c2f');
    book.position.set(-0.35, 0.52, 1.3);
    g.add(book);
    const vase = cyl(0.09, 0.06, 0.24, '#40564c', 18);
    vase.position.set(0.35, 0.6, 1.32);
    g.add(vase);

    return g;
}

/* ------------------------- إضافات المكتب ------------------------- */

function ceilingLight(x, z, tint = '#ffd9a8') {
    const g = new THREE.Group();
    const cable = cyl(0.012, 0.012, 0.5, '#2f2c28', 8, { metalness: 0.4 });
    cable.position.set(0, ROOM.wall - 0.25, 0);
    g.add(cable);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.34, 24, 1, true), mat('#3b352e', { roughness: 0.6, side: THREE.DoubleSide }));
    shade.position.set(0, ROOM.wall - 0.56, 0);
    g.add(shade);
    const bulb = sphere(0.09, '#fff6e2', { emissive: '#ffdca8', emissiveIntensity: 2.4 });
    bulb.position.set(0, ROOM.wall - 0.66, 0);
    g.add(bulb);
    const light = new THREE.PointLight(tint, 48, 26, 2);
    light.position.set(0, ROOM.wall - 0.45, 0);
    g.add(light);
    g.position.set(x, 0, z);
    world.add(g);
    return g;
}

/* شريط إضاءة دافي على الحيطة — بيوضّح حدود الغرف من غير ما يضوّي بزيادة */
function lightStrip(x1, x2, z, y = 2.78) {
    const strip = new THREE.Mesh(
        new THREE.BoxGeometry(Math.abs(x2 - x1), 0.055, 0.055),
        new THREE.MeshStandardMaterial({ color: '#ffd9a8', emissive: '#ffb877', emissiveIntensity: 1.9, roughness: 0.5 }),
    );
    strip.position.set((x1 + x2) / 2, y, z);
    world.add(strip);
}

function acousticWall(x, z) {
    for (let i = 0; i < 3; i += 1) {
        const panel = box(0.62, 1.35, 0.1, '#2a2f36', { roughness: 0.95 });
        panel.position.set(x - 0.75 + i * 0.75, 1.75, z);
        world.add(panel);
    }
}

ceilingLight(-15.5, -9.0);
ceilingLight(-4.0, -9.0);
ceilingLight(6.0, -9.0);
ceilingLight(13.75, -9.0);
ceilingLight(19.25, -9.0);
ceilingLight(-8.0, -2.0);
ceilingLight(6.0, -2.0);
ceilingLight(14.0, 7.0);
lightStrip(-21.6, -16.8, -3.88);
lightStrip(-14.2, -5.3, -3.88);
lightStrip(-2.7, 4.7, -3.88);
lightStrip(7.3, 12.45, -3.88);
lightStrip(15.05, 17.95, -3.88);
lightStrip(20.55, 21.6, -3.88);
lightStrip(6.15, 21.6, 0.14);
acousticWall(6.0, ROOM.minZ + 0.2);
world.add(plant(-19.6, -2.0, 1.0));
world.add(plant(18.6, -2.0, 0.95));
world.add(plant(-6.0, -2.0, 0.8));


/* ---------------------------- الفريق ---------------------------- */

const TEAM = [
    {
        short: 'ياسمين', key: 'yasmin', stage: 'content', name: 'ياسمين عبد الرحمن', role: 'محررة محتوى',
        deskX: -15.5, deskZ: -10.6, accent: '#8ec0d0',
        look: { skin: '#e2b394', hair: '#2b2019', shirt: '#4f8d80', trouser: '#39414a', hairStyle: 'bun' },
        shift: [13 * 60, 20 * 60], shiftText: 'الشيفت الموحّد · من 1 الضهر لـ 8 بالليل · 7 ساعات',
        tasks: [],
    },
    {
        short: 'كريم', key: 'karim', stage: 'design', name: 'كريم منصور', role: 'مصمم جرافيك',
        deskX: -4.0, deskZ: -10.6, accent: '#d6b478',
        look: { skin: '#c78d63', hair: '#1e1915', shirt: '#33465e', trouser: '#2e3138', hairStyle: 'short' },
        shift: [13 * 60, 20 * 60], shiftText: 'الشيفت الموحّد · من 1 الضهر لـ 8 بالليل · 7 ساعات',
        tasks: [],
    },
    {
        short: 'مروان', key: 'marwan', stage: 'video', name: 'مروان فتحي', role: 'مونتير فيديو',
        deskX: 6.0, deskZ: -10.6, accent: '#b98a9a',
        look: { skin: '#a9714b', hair: '#171310', shirt: '#6b4356', trouser: '#31343a', hairStyle: 'short' },
        shift: [13 * 60, 20 * 60], shiftText: 'الشيفت الموحّد · من 1 الضهر لـ 8 بالليل · 7 ساعات',
        tasks: [],
    },
    {
        short: 'أحمد', key: 'ahmed', stage: 'ai', name: 'أحمد شبراوي', role: 'أخصائي ذكاء اصطناعي',
        deskX: 18.6, deskZ: -10.6, accent: '#7fa8b8',
        look: { skin: '#d3a07a', hair: '#221a14', shirt: '#4b5f4a', trouser: '#33383d', hairStyle: 'short' },
        shift: [13 * 60, 20 * 60], shiftText: 'الشيفت الموحّد · من 1 الضهر لـ 8 بالليل · 7 ساعات',
        flow: 'أحمد مسؤول الذكاء الاصطناعي في المكتب: بيجهّز البرومبتات والأتمتة، وشغله بيعدّي على محمد زي باقي الفريق قبل التسليم.',
        tasks: [],
    },
    {
        short: 'محمد', key: 'mohamed', stage: 'review', name: 'محمد', role: 'مدير حسابات العملاء',
        deskX: -4.0, deskZ: -1.2, accent: '#c9a15f',
        look: { skin: '#c98f63', hair: '#211a14', shirt: '#7d3f4a', trouser: '#3a3d44', hairStyle: 'short' },
        shift: [13 * 60, 20 * 60], shiftText: 'الشيفت الموحّد · من 1 الضهر لـ 8 بالليل · 7 ساعات',
        flow: 'كل شغل الفريق بيعدّي عليه الأول: بيراجعه، وبيكتب الملاحظات، وبعد كده بيسلّمه للمساعد اللي بيدير الموقع.',
        tasks: [],
    },
    {
        short: 'دينا', key: 'dina', stage: 'content', name: 'دينا مصطفى', role: 'باحثة أدوات ومواقع مجانية',
        deskX: -19.2, deskZ: -6.4, accent: '#9db98a',
        look: { skin: '#dda882', hair: '#241a13', shirt: '#5b7a5f', trouser: '#343a3f', hairStyle: 'bun' },
        shift: [13 * 60, 20 * 60], shiftText: 'الشيفت الموحّد · من 1 الضهر لـ 8 بالليل · 7 ساعات',
        tasks: [],
    },
    {
        short: 'مريم', key: 'mariam', stage: 'publish', name: 'مريم', role: 'مسؤولة السوشيال ميديا',
        deskX: 13.75, deskZ: -10.6, accent: '#c98fb0',
        look: { skin: '#dda882', hair: '#241a13', shirt: '#7a4f70', trouser: '#343a3f', hairStyle: 'bun' },
        shift: [13 * 60, 20 * 60], shiftText: 'الشيفت الموحّد · من 1 الضهر لـ 8 بالليل · 7 ساعات',
        flow: 'مريم مسؤولة السوشيال ميديا: بتاخد المحتوى والتصميم الجاهز، بتجهّز البوست، بتظبط جدول النشر، وبعدها بتنشر على صفحات الفيسبوك.',
        tasks: [],
    },
    {
        short: 'ياسر', key: 'yasser', stage: 'review', name: 'مستر ياسر', role: 'مدير المكتب والموارد البشرية',
        deskX: 2.2, deskZ: -1.2, accent: '#8f96a3',
        look: { skin: '#cf9a70', hair: '#2b2b2b', shirt: '#3f4a5c', trouser: '#2b2f35', hairStyle: 'short' },
        shift: [13 * 60, 20 * 60], shiftText: 'الشيفت الموحّد · من 1 الضهر لـ 8 بالليل · 7 ساعات',
        flow: 'مستر ياسر مدير المكتب والموارد البشرية، وبيشتغل تحت إدارة المساعد: بيظبط الحضور والشيفتات وطلبات الفريق، والقرار النهائي في الشغل عند المساعد.',
        tasks: [],
    },
    {
        short: 'بيتر', key: 'peter', stage: null, name: 'بيتر', role: 'منفّذ مهام الشغل',
        deskX: -12.5, deskZ: -1.2, accent: '#8fa3c8',
        look: { skin: '#b5825c', hair: '#241d18', shirt: '#3f4a63', trouser: '#2c3038', hairStyle: 'short' },
        shift: [20 * 60, 13 * 60], shiftText: 'شيفت الليل · من 8 بالليل لـ 1 الضهر · 17 ساعة',
        flow: 'بيتر منفّذ مهام الشغل: بياخد أي مهمة من مهام المكتب وينفّذها، مش متخصص في حاجة واحدة، وبيغطي شغل الفريق كله.',
        tasks: [],
    },
];

/* الأدمن: المساعد هو اللي بيدير المكتب والفريق كله. */
const ADMIN = {
    name: 'المساعد',
    badge: 'أدمن الموقع',
    role: 'مدير المكتب · بيدير الفريق كله',
    line: 'بيوزّع الشغل، بيتبعه، وبيعتمد التسليم النهائي. مستر ياسر بيدير المكتب والموارد البشرية تحت إدارته.',
};

const meetingGroup = meetingRoom();
meetingGroup.position.set(0.0, 0, 9.0);
world.add(meetingGroup);
const coffeeGroup = coffeeCorner();
coffeeGroup.position.set(-16.4, 0, 9.2);
world.add(coffeeGroup);
const loungeGroup = lounge();
loungeGroup.position.set(-11.6, 0, 11.4);
world.add(loungeGroup);
world.add(plant(-21.0, -12.6, 1.15));
world.add(plant(21.0, -12.7, 1.0));
world.add(plant(21.0, 13.0, 0.95));
world.add(plant(-21.2, 13.0, 0.85));
world.add(bookshelf(13.6, ROOM.minZ + 0.42));

TEAM.forEach((p) => {
    p.personZ = p.deskZ - 1.1;
    const d = desk(p.deskX, p.deskZ, p.accent);
    if (p.deskX > 0) d.scale.x = -1;
    world.add(d);

    const chair = createChair();
    chair.position.set(p.deskX, 0, p.personZ - 0.05);
    world.add(chair);

    p.human = createHuman({ ...p.look, pose: 'sit' });
    p.group = p.human.group;
    p.home = new THREE.Vector3(p.deskX, 0, p.personZ);
    p.group.position.set(p.deskX, 0.47, p.personZ);
    world.add(p.group);

    p.label = pillSprite(p.name, p.role, 0.9);
    p.label.position.set(p.deskX, 1.86, p.personZ);
    world.add(p.label);

    // يافطة صغيرة على المكتب
    const plaque = box(0.34, 0.05, 0.16, p.accent, { roughness: 0.5 });
    plaque.position.set(p.deskX + (p.deskX > 0 ? -0.95 : 0.95), 0.8, p.deskZ + 0.5);
    world.add(plaque);
});

/* ------------------------- مكتبك أنت ------------------------- */

const ownerDesk = desk(14.0, 6.2, '#4f8d80');
world.add(ownerDesk);
const ownerChair = createChair();
ownerChair.position.set(14.0, 0, 5.05);
world.add(ownerChair);
const ownerLabel = pillSprite('مكتب الأدمن', 'المساعد بيدير الفريق كله من هنا', 0.86);
ownerLabel.position.set(14.0, 2.2, 4.6);
world.add(ownerLabel);
const ownerLounge = lounge();
ownerLounge.position.set(17.6, 0, 11.2);
ownerLounge.rotation.y = -Math.PI / 2;
world.add(ownerLounge);
world.add(plant(20.6, 3.2, 1.0));
world.add(bookshelf(12.2, 0.42));
world.add(plant(7.4, 1.2, 0.9));

/* ---------------------- حضور الفريق حسب الشيفت ---------------------- */
/* الشيفت بيشتغل زي الحقيقي: الفريق كله بيوصل 1 الضهر، بيشتغل لـ 8 بالليل، وبعدها بيمشي.
   جوّه الشيفت الكل قاعد على مكتبه، وبرّه الشيفت المكتب بيفضى. */
function updatePresence(now) {
    TEAM.forEach((p) => {
        const on = onShift(p, now);
        p.group.visible = on;
        p.label.visible = on;
    });
}

/* ---------------------------- الكاميرا ---------------------------- */

function personView(p) {
    const outward = p.deskX <= 0 ? -1 : 1;
    return {
        pos: new THREE.Vector3(p.deskX + outward * 3.35, 1.68, p.deskZ + 1.45),
        target: new THREE.Vector3(p.deskX + outward * 0.1, 1.02, p.personZ + 0.15),
    };
}

const VIEWS = {
    overview: { pos: new THREE.Vector3(0.188, 1.588, 0.586), target: new THREE.Vector3(0.0, 0.8, 0.0), fit: true },
    myoffice: { pos: new THREE.Vector3(9.0, 8.0, 20.0), target: new THREE.Vector3(14.0, 1.0, 6.0) },
    content: { pos: new THREE.Vector3(-15.5, 8.5, 2.0), target: new THREE.Vector3(-15.5, 0.9, -9.0) },
    design: { pos: new THREE.Vector3(-4.0, 8.5, 2.0), target: new THREE.Vector3(-4.0, 0.9, -9.0) },
    video: { pos: new THREE.Vector3(6.0, 8.5, 2.0), target: new THREE.Vector3(6.0, 0.9, -9.0) },
    social: { pos: new THREE.Vector3(13.75, 8.5, 2.0), target: new THREE.Vector3(13.75, 0.9, -9.0) },
    ai: { pos: new THREE.Vector3(19.25, 8.5, 2.0), target: new THREE.Vector3(19.25, 0.9, -9.0) },
    meeting: { pos: new THREE.Vector3(0.0, 4.5, 19.0), target: new THREE.Vector3(0.0, 1.0, 9.0) },
    coffee: { pos: new THREE.Vector3(-16.4, 4.5, 19.0), target: new THREE.Vector3(-16.4, 1.0, 9.2) },
};
TEAM.forEach((p) => { VIEWS[p.key] = personView(p); });

const NAV_ORDER = ['overview', 'myoffice', 'content', 'design', 'video', 'social', 'ai', ...TEAM.map((p) => p.key), 'meeting', 'coffee'];
const NAV_LABEL = {
    overview: 'المكتب كله', myoffice: 'مكتب الأدمن', content: 'غرفة المحتوى', design: 'غرفة التصميم',
    video: 'غرفة المونتاج', social: 'غرفة السوشيال', ai: 'غرفة الذكاء الاصطناعي',
    meeting: 'غرفة الاجتماعات', coffee: 'ركن القهوة',
};
TEAM.forEach((p) => { NAV_LABEL[p.key] = `مكتب ${p.short}`; });

const navEl = document.querySelector('.nav');
navEl.innerHTML = '';
NAV_ORDER.forEach((key, index) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.go = key;
    b.textContent = NAV_LABEL[key];
    if (index === 0) b.classList.add('is-on');
    b.addEventListener('click', () => goTo(key));
    navEl.appendChild(b);
});

let currentView = 'overview';

/* صندوق المكتب: بنحسب مسافة الكاميرا اللي تخلي الأرض كلها جوّه المشهد
   بأكبر حجم ممكن، بدل أرقام ثابتة تتظبط بالعين. */
const ROOM_BOX = [];
[-22, 22].forEach((x) => [-14, 14].forEach((z) => [0, 4.4].forEach((y) => ROOM_BOX.push([x, y, z]))));
const probeCam = new THREE.PerspectiveCamera(45, 1, 0.1, 320);
const probePoint = new THREE.Vector3();

function fovFor(aspect) {
    return aspect < 0.85 ? 52 : aspect < 1.2 ? 46 : 40;
}

function boxFits(dir, target, dist, margin) {
    probeCam.fov = fovFor(camera.aspect);
    probeCam.aspect = camera.aspect;
    probeCam.position.copy(target).addScaledVector(dir, dist);
    probeCam.lookAt(target);
    probeCam.updateMatrixWorld(true);
    probeCam.updateProjectionMatrix();
    for (const c of ROOM_BOX) {
        probePoint.set(c[0], c[1], c[2]).project(probeCam);
        if (Math.abs(probePoint.x) > margin || Math.abs(probePoint.y) > margin) return false;
    }
    return true;
}

function fitDistance(dir, target, margin = 0.93) {
    let lo = 6;
    let hi = 280;
    for (let i = 0; i < 28; i += 1) {
        const mid = (lo + hi) / 2;
        if (boxFits(dir, target, mid, margin)) hi = mid;
        else lo = mid;
    }
    return hi;
}

/* مركز صندوق المكتب على الشاشة، عشان نزحزح الكاميرا يبقى المكتب في النص */
function boxCentre(dir, target, dist) {
    probeCam.fov = fovFor(camera.aspect);
    probeCam.aspect = camera.aspect;
    probeCam.updateProjectionMatrix();
    probeCam.position.copy(target).addScaledVector(dir, dist);
    probeCam.lookAt(target);
    probeCam.updateMatrixWorld(true);
    let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity;
    for (const c of ROOM_BOX) {
        probePoint.set(c[0], c[1], c[2]).project(probeCam);
        minX = Math.min(minX, probePoint.x); maxX = Math.max(maxX, probePoint.x);
        minY = Math.min(minY, probePoint.y); maxY = Math.max(maxY, probePoint.y);
    }
    return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
}

function fitView(view, margin = 0.93) {
    const target = view.target.clone();
    const dir = view.pos.clone().sub(view.target).normalize();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(worldUp, dir).normalize();
    const up = new THREE.Vector3().crossVectors(dir, right).normalize();
    let dist = fitDistance(dir, target, margin);
    for (let pass = 0; pass < 3; pass += 1) {
        const off = boxCentre(dir, target, dist);
        if (Math.abs(off.x) < 0.004 && Math.abs(off.y) < 0.004) break;
        const halfH = Math.tan((fovFor(camera.aspect) * Math.PI) / 360) * dist;
        const halfW = halfH * camera.aspect;
        target.addScaledVector(right, off.x * halfW).addScaledVector(up, off.y * halfH);
        dist = fitDistance(dir, target, margin);
    }
    return { pos: target.clone().addScaledVector(dir, dist), target };
}

function framingScale() {
    const a = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    if (a < 0.7) return 1.85;
    if (a < 0.95) return 1.5;
    if (a < 1.3) return 1.15;
    return 1;
}

function viewFor(key) {
    const view = VIEWS[key];
    if (!view) return null;
    if (view.fit) return fitView(view, 0.94);
    const s = framingScale();
    return { pos: view.target.clone().add(view.pos.clone().sub(view.target).multiplyScalar(s)), target: view.target.clone() };
}

const tween = { active: false, t: 0, dur: 1.15, fromPos: new THREE.Vector3(), toPos: new THREE.Vector3(), fromTarget: new THREE.Vector3(), toTarget: new THREE.Vector3() };

function flyTo(pos, target) {
    tween.active = true;
    tween.t = 0;
    tween.fromPos.copy(camera.position);
    tween.toPos.copy(pos);
    tween.fromTarget.copy(controls.target);
    tween.toTarget.copy(target);
}

function goTo(key) {
    const view = viewFor(key);
    if (!view) return;
    currentView = key;
    flyTo(view.pos, view.target);
    document.querySelectorAll('.nav button').forEach((b) => b.classList.toggle('is-on', b.dataset.go === key));
    if (TEAM.some((p) => p.key === key)) showCard(key);
    else hideCard();
}

/* ---------------------------- الكارت ---------------------------- */

const STAGES = [
    { key: 'content', label: 'محتوى' },
    { key: 'design', label: 'تصميم' },
    { key: 'publish', label: 'نشر' },
    { key: 'ai', label: 'ذكاء اصطناعي' },
    { key: 'video', label: 'مونتاج' },
    { key: 'review', label: 'مراجعة محمد' },
    { key: 'deliver', label: 'تسليم للمساعد' },
];

const adminName = document.getElementById('admin-name');
const adminBadge = document.getElementById('admin-badge');
const adminRole = document.getElementById('admin-role');
const adminLine = document.getElementById('admin-line');
if (adminName) adminName.textContent = ADMIN.name;
if (adminBadge) adminBadge.textContent = ADMIN.badge;
if (adminRole) adminRole.textContent = ADMIN.role;
if (adminLine) adminLine.textContent = ADMIN.line;

const cardEl = document.getElementById('card');
const cardState = document.getElementById('card-state');
const cardName = document.getElementById('card-name');
const cardRole = document.getElementById('card-role');
const cardFlow = document.getElementById('card-flow');
const cardShift = document.getElementById('card-shift');
const cardTasks = document.getElementById('card-tasks');
const cardStage = document.getElementById('card-stage');
let cardKey = null;

function cairoNow() {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
        weekday: 'long', day: '2-digit', month: 'long',
    }).formatToParts(new Date());
    const get = (type) => parts.find((p) => p.type === type)?.value ?? '';
    return { h: Number(get('hour')) % 24, m: Number(get('minute')), s: Number(get('second')), weekday: get('weekday'), day: get('day'), month: get('month') };
}

const AR_WEEKDAY = { Sunday: 'الأحد', Monday: 'الاتنين', Tuesday: 'التلات', Wednesday: 'الأربع', Thursday: 'الخميس', Friday: 'الجمعة', Saturday: 'السبت' };
const AR_MONTH = { January: 'يناير', February: 'فبراير', March: 'مارس', April: 'أبريل', May: 'مايو', June: 'يونيو', July: 'يوليو', August: 'أغسطس', September: 'سبتمبر', October: 'أكتوبر', November: 'نوفمبر', December: 'ديسمبر' };

function onShift(person, now) {
    const m = now.h * 60 + now.m;
    const [start, end] = person.shift;
    return start <= end ? (m >= start && m < end) : (m >= start || m < end);
}

function shiftEndIn(person, now) {
    const m = now.h * 60 + now.m + now.s / 60;
    const [start, end] = person.shift;
    if (start <= end) return end - m;
    return m < end ? end - m : 24 * 60 - m + end;
}

function showCard(key) {
    const person = TEAM.find((p) => p.key === key);
    if (!person) return;
    cardKey = key;
    const now = cairoNow();
    const on = onShift(person, now);
    cardState.textContent = on ? 'في الشيفت دلوقتي' : 'بعيد عن الشيفت';
    cardState.classList.toggle('is-off', !on);
    cardName.textContent = person.name;
    cardRole.textContent = person.role;
    cardFlow.textContent = person.flow || '';
    cardFlow.hidden = !person.flow;
    cardShift.textContent = person.shiftText;
    const myStage = STAGES.findIndex((st) => st.key === person.stage);
    cardStage.innerHTML = '';
    STAGES.forEach((st, i) => {
        const chip = document.createElement('span');
        chip.textContent = st.label;
        if (i === myStage) chip.className = 'is-now';
        else if (myStage >= 0 && i < myStage) chip.className = 'is-past';
        cardStage.appendChild(chip);
    });

    cardTasks.innerHTML = '';
    if (!person.tasks.length) {
        const empty = document.createElement('li');
        empty.className = 'card-tasks-empty';
        empty.textContent = 'مفيش مهام على حد دلوقتي — ضيف اللي انت عايزه من صندوق المهام.';
        cardTasks.appendChild(empty);
    }
    person.tasks.forEach(([task, state]) => {
        const li = document.createElement('li');
        const span = document.createElement('span');
        span.className = 'task-state';
        span.dataset.state = state;
        span.textContent = state;
        li.textContent = task;
        li.appendChild(span);
        cardTasks.appendChild(li);
    });
    cardEl.hidden = false;
}

function hideCard() { cardEl.hidden = true; cardKey = null; }
document.getElementById('card-close').addEventListener('click', hideCard);

/* ---------------------------- ساعة القاهرة ---------------------------- */

const clockTime = document.getElementById('clock-time');
const clockDate = document.getElementById('clock-date');
const clockShift = document.getElementById('clock-shift');
const clockLeft = document.getElementById('clock-left');

function tickClock() {
    const now = cairoNow();
    clockTime.textContent = `${String(now.h).padStart(2, '0')}:${String(now.m).padStart(2, '0')}`;
    clockDate.textContent = `${AR_WEEKDAY[now.weekday] ?? now.weekday} ${now.day} ${AR_MONTH[now.month] ?? now.month} · الزقازيق`;
    const on = TEAM.filter((p) => onShift(p, now));
    clockShift.innerHTML = on.length
        ? `في الشيفت دلوقتي: <b>${on.map((p) => p.short).join(' · ')}</b>`
        : 'مفيش حد في الشيفت دلوقتي';
    if (on.length) {
        const left = Math.round(Math.min(...on.map((p) => shiftEndIn(p, now))));
        clockLeft.textContent = `فاضل ${Math.floor(left / 60)} ساعة و${left % 60} دقيقة على نهاية الشيفت`;
    } else {
        clockLeft.textContent = 'الفريق كله بره المكتب دلوقتي';
    }
    updatePresence(now);
    drawWallClock(now.h, now.m, now.s);
    if (cardKey) {
        const person = TEAM.find((p) => p.key === cardKey);
        const isOn = person ? onShift(person, now) : false;
        cardState.textContent = isOn ? 'في الشيفت دلوقتي' : 'بعيد عن الشيفت';
        cardState.classList.toggle('is-off', !isOn);
    }
}

tickClock();
setInterval(tickClock, 1000);

/* ---------------------- تحريك الكاميرا بالأسهم ---------------------- */
/* الأسهم بتحرك الكاميرا بنفس إحساس السحب بالماوس: كل ما تفضل دايس، الحركة تفضل ماشية.
   ولو المؤشر جوّه أي صندوق كتابة (زي صندوق الطلب)، الأسهم ترجع لسلوكها العادي:
   تحرك المؤشر جوه النص، ومش بتلمس الكاميرا. */
const PAN_KEYS = new Set();
const PAN_DIRS = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

function inTextEntry(el) {
    if (!el || !el.tagName) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
}

function panSpeed(dt) {
    const dist = camera.position.distanceTo(controls.target);
    return THREE.MathUtils.clamp(dist * 0.18, 2.2, 13) * dt;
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
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, -24, 24);
    controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.3, 6);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, -16, 16);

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

    const hits = raycaster.intersectObjects(TEAM.map((p) => p.group), true);
    if (hits.length) {
        let node = hits[0].object;
        while (node && !TEAM.some((p) => p.group === node)) node = node.parent;
        const person = TEAM.find((p) => p.group === node);
        if (person) { goTo(person.key); return; }
    }

    for (const group of hotspots) {
        if (raycaster.intersectObjects([group.userData.ring, group.userData.glow], false).length) {
            goTo(group.userData.key);
            return;
        }
    }

    const floorHit = raycaster.intersectObject(floor, false);
    if (floorHit.length) {
        const point = floorHit[0].point;
        const target = new THREE.Vector3(
            THREE.MathUtils.clamp(point.x, ROOM.minX + 2.5, ROOM.maxX - 2.5),
            1.0,
            THREE.MathUtils.clamp(point.z, ROOM.minZ + 2.5, ROOM.maxZ - 2.5),
        );
        flyTo(camera.position.clone().add(target.clone().sub(controls.target)), target);
        document.querySelectorAll('.nav button').forEach((b) => b.classList.remove('is-on'));
        hideCard();
    }
});

const hotspots = [];
function hotspot(key, x, z, label) {
    const group = new THREE.Group();
    group.position.set(x, 0.03, z);
    const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.46, 0.6, 44),
        new THREE.MeshBasicMaterial({ color: '#4f8d80', transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);
    const glow = new THREE.Mesh(
        new THREE.CircleGeometry(0.46, 44),
        new THREE.MeshBasicMaterial({ color: '#4f8d80', transparent: true, opacity: 0.14, side: THREE.DoubleSide }),
    );
    glow.rotation.x = -Math.PI / 2;
    group.add(glow);
    const tag = pillSprite(label, '', 0.62);
    tag.position.y = 0.5;
    group.add(tag);
    group.userData = { key, ring, glow, tag };
    world.add(group);
    hotspots.push(group);
    return group;
}

TEAM.forEach((p) => hotspot(p.key, p.deskX, p.deskZ + 1.85, `مكتب ${p.short}`));
hotspot('meeting', 7.6, 7.3, 'غرفة الاجتماعات');
hotspot('coffee', -9.6, 5.6, 'ركن القهوة');

window.addEventListener('keydown', (event) => {
    const index = Number(event.key) - 1;
    if (!Number.isNaN(index) && NAV_ORDER[index]) goTo(NAV_ORDER[index]);
    if (event.key === 'Escape') hideCard();
});

/* ---------------------------- الحركة ---------------------------- */

const clock = new THREE.Clock();
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);
let elapsed = 0;

function animate() {
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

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

    TEAM.forEach((p) => p.human.update(dt, { seated: true, walking: false }));

    TEAM.forEach((p) => {
        p.label.position.set(p.group.position.x, p.group.position.y + 1.39, p.group.position.z);
        sizeLabel(p.label, 0.16, 0.8, 0.019);
    });
    hotspots.forEach((group) => sizeLabel(group.userData.tag, 0.24, 0.8, 0.03));

    hotspots.forEach((group, index) => {
        const phase = 1 + Math.sin(elapsed * 2.1 + index * 0.7) * 0.1;
        group.userData.ring.scale.setScalar(phase);
        group.userData.glow.material.opacity = 0.1 + 0.07 * (0.5 + 0.5 * Math.sin(elapsed * 2.1 + index));
        group.userData.tag.position.y = 0.5 + Math.sin(elapsed * 1.3 + index) * 0.03;
    });

    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
}

function fitStage() {
    const { w, h } = stageSize();
    camera.aspect = w / h;
    camera.fov = fovFor(camera.aspect);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (currentView === 'overview') {
        const view = viewFor('overview');
        camera.position.copy(view.pos);
        controls.target.copy(view.target);
        controls.update();
    }
}

window.addEventListener('resize', fitStage);
if (window.ResizeObserver) new ResizeObserver(fitStage).observe(canvas);

renderer.render(scene, camera);
requestAnimationFrame(animate);

const params = new URLSearchParams(window.location.search);
const instantView = params.get('view');
if (instantView && VIEWS[instantView]) {
    const framed = viewFor(instantView);
    camera.position.copy(framed.pos);
    controls.target.copy(framed.target);
    controls.update();
    currentView = instantView;
    document.querySelectorAll('.nav button').forEach((b) => b.classList.toggle('is-on', b.dataset.go === instantView));
    if (TEAM.some((p) => p.key === instantView)) showCard(instantView);
}
if (!instantView) {
    const framed = viewFor('overview');
    camera.position.copy(framed.pos);
    controls.target.copy(framed.target);
    controls.update();
}
const startView = (window.location.hash || '').replace('#', '');
if (startView && VIEWS[startView]) setTimeout(() => goTo(startView), 300);

const loader = document.getElementById('loader');
requestAnimationFrame(() => {
    loader.classList.add('is-done');
    setTimeout(() => loader.remove(), 600);
});


/* ------------------------ اطلب شغل: بيوصل للمساعد على طول ------------------------ */

/* الصفحة ثابتة على GitHub Pages، فمفيش سيرفر بيستقبل الطلبات.
   الطلب بيتبعت POST على topic خاص على ntfy.sh (خدمة استقبال عامة، من غير حساب)،
   والمساعد بيقرا الـ topic ده وبياخد الطلب. الرد بيرجع برقم الرسالة، فلو الإرسال
   فشل الصفحة بتقول كده وبتسيب الكلام في الصندوق — مفيش طلب بيضيع في السكات. */
const REQ_TOPIC = 'smind3d-tasks-8f3a1c9b7e5d4a2c';
const REQ_ENDPOINT = `https://ntfy.sh/${REQ_TOPIC}`;
const REQ_KEY = 'sm3d-9c41f7';
const REQ_LOG = 'socialmind-requests-v1';
const REQ_DRAFT = 'socialmind-request-draft-v1';

const requestForm = document.getElementById('request-form');
const requestWho = document.getElementById('request-who');
const requestText = document.getElementById('request-text');
const requestSend = document.getElementById('request-send');
const requestState = document.getElementById('request-state');
const requestList = document.getElementById('request-list');

const REQ_WHO = [
    { key: 'me', label: 'أنا (المدير)' },
    ...TEAM.map((p) => ({ key: p.key, label: `${p.short} — ${p.role}` })),
    { key: 'any', label: 'أي حد من الفريق' },
];

REQ_WHO.forEach((o) => {
    const opt = document.createElement('option');
    opt.value = o.key;
    opt.textContent = o.label;
    requestWho.appendChild(opt);
});

function readLog() {
    try {
        const raw = JSON.parse(localStorage.getItem(REQ_LOG) || '[]');
        return Array.isArray(raw) ? raw.slice(-8) : [];
    } catch (error) {
        return [];
    }
}

function saveLog(list) {
    try { localStorage.setItem(REQ_LOG, JSON.stringify(list.slice(-8))); } catch (error) { /* التخزين مقفول */ }
}

function setState(text, kind) {
    requestState.textContent = text;
    requestState.className = 'request-state' + (kind ? ` is-${kind}` : '');
}

function renderLog() {
    const list = readLog();
    requestList.innerHTML = '';
    list.slice().reverse().forEach((item) => {
        const li = document.createElement('li');
        const head = document.createElement('span');
        head.className = 'request-item-head';
        head.textContent = `${item.who} · ${item.time}`;
        const body = document.createElement('span');
        body.className = 'request-item-body';
        body.textContent = item.text;
        li.append(head, body);
        requestList.appendChild(li);
    });
}

function localStamp() {
    const now = cairoNow();
    return `${String(now.h).padStart(2, '0')}:${String(now.m).padStart(2, '0')}`;
}

try {
    const draft = localStorage.getItem(REQ_DRAFT);
    if (draft) requestText.value = draft;
} catch (error) { /* التخزين مقفول */ }

requestText.addEventListener('input', () => {
    try { localStorage.setItem(REQ_DRAFT, requestText.value); } catch (error) { /* التخزين مقفول */ }
});

requestForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = requestText.value.trim();
    if (!text) {
        setState('اكتب الطلب الأول.', 'err');
        requestText.focus();
        return;
    }
    const who = REQ_WHO.find((o) => o.key === requestWho.value) || REQ_WHO[0];
    const stamp = localStamp();
    const payload = [
        'SM3D-TASK',
        `key: ${REQ_KEY}`,
        `الشخص: ${who.label}`,
        `الطلب: ${text}`,
        `الوقت: ${stamp}`,
    ].join('\n');

    requestSend.disabled = true;
    setState('بيبعت…', 'wait');
    try {
        const res = await fetch(REQ_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
            body: payload,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const log = readLog();
        log.push({ who: who.label, text, time: stamp });
        saveLog(log);
        renderLog();
        requestText.value = '';
        try { localStorage.removeItem(REQ_DRAFT); } catch (error) { /* التخزين مقفول */ }
        setState(`وصل الطلب ✓ (${stamp})`, 'ok');
    } catch (error) {
        setState('الطلب مابعتش. اتأكد من النت واضغط "ابعت الطلب" تاني — الكلام زي ما هو في الصندوق.', 'err');
    } finally {
        requestSend.disabled = false;
    }
});

renderLog();

