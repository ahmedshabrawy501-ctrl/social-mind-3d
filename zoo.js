import * as THREE from 'three';
import { createFarm } from './animals.js?v=63';

/* ==========================================================================
 * حديقة الحياة البرية — التخطيط والمدخل والأقفاص وشباك التذاكر
 * ==========================================================================
 * كل المقاسات اللي بتتظبط من مكان واحد هنا تحت:
 *   CONFIG  الاسم والسعر والعملة
 *   L       التخطيط: المدخل، الميدان، الأقفاص، المسارات
 * الأقفاص مربعة ومنظمة في جريد، يمين وشمال المسارات، وبترتيب:
 * حيوانات عادية → حيوانات مفترسة → حيوانات بحرية.
 * ========================================================================== */

export const CONFIG = {
    name: 'حديقة الحياة البرية',
    nameEn: 'WILD LIFE PARK',
    price: 25,
    currency: 'ج.م',
};

const L = {
    gateZ: 880,
    park: { x: 900, zBack: -900 },
    plaza: { z: 828, r: 56 },
    pen: 160,
    pitch: 280,
    cols: [-725, -435, -145, 145, 435, 725],
    rows: [
        { z: 660, zone: 'herbivore' },
        { z: 455, zone: 'herbivore' },
        { z: 250, zone: 'herbivore' },
        { z: 45, zone: 'herbivore' },
        { z: -160, zone: 'predator' },
        { z: -365, zone: 'predator' },
        { z: -570, zone: 'marine' },
        { z: -775, zone: 'marine' },
    ],
    arteries: [-857, -580, -290, 0, 290, 580, 857],
    lawn: { w: 1800, d: 1780, cz: -10 },
    walk: 30,
};

const ZONES = {
    herbivore: { ar: 'الحيوانات العادية', en: 'HERBIVORES', floor: '#4c7a44', fence: '#8a6a44' },
    predator: { ar: 'الحيوانات المفترسة', en: 'PREDATORS', floor: '#8a7a56', fence: '#6b6357' },
    marine: { ar: 'الحيوانات البحرية', en: 'MARINE', floor: '#6f7d84', fence: '#5d6a72' },
};

/* 36 نوع مختلف، كل قفص نوع واحد: عادي ثم مفترس ثم بحري.
   المصادر: animundo.app و vinish.dev (الاتنين CC BY 4.0) — مفيش أي نوع مكرر. */
const ZONE_SPECIES = {
    herbivore: [
        { ar: 'الزرافة', en: 'GIRAFFE', file: 'giraffe' },
        { ar: 'الحمار الوحشي', en: 'ZEBRA', file: 'zebra' },
        { ar: 'وحيد القرن', en: 'RHINO', file: 'rhino' },
        { ar: 'النعامة', en: 'OSTRICH', file: 'ostrich' },
        { ar: 'فرس النهر', en: 'HIPPO', file: 'hippo' },
        { ar: 'الخروف', en: 'SHEEP', file: 'sheep' },
        { ar: 'الخنزير البري', en: 'WARTHOG', file: 'warthog' },
        { ar: 'الموظ', en: 'MOOSE', file: 'moose' },
        { ar: 'الغزال', en: 'GAZELLE', file: 'gazelle' },
        { ar: 'البقرة', en: 'COW', file: 'cow' },
        { ar: 'التابير', en: 'TAPIR', file: 'tapir' },
        { ar: 'الحصان', en: 'HORSE', file: 'horse' },
        { ar: 'الأيل', en: 'DEER', file: 'deer' },
        { ar: 'الخنزير', en: 'PIG', file: 'pig' },
        { ar: 'النو الأزرق', en: 'WILDEBEEST', file: 'wildebeest' },
        { ar: 'السنجاب', en: 'SQUIRREL', file: 'squirrel' },
        { ar: 'الكابيبارا', en: 'CAPYBARA', file: 'capybara' },
        { ar: 'الإمبالا', en: 'IMPALA', file: 'impala' },
        { ar: 'الجاموس الأفريقي', en: 'CAPE BUFFALO', file: 'cape_buffalo' },
        { ar: 'الأرنب الجبلي', en: 'MOUNTAIN HARE', file: 'mountain_hare' },
        { ar: 'الإغوانا الخضراء', en: 'GREEN IGUANA', file: 'green_iguana' },
        { ar: 'اليحمور', en: 'ROE DEER', file: 'roe_deer' },
        { ar: 'آكل النمل الكبير', en: 'GIANT ANTEATER', file: 'giant_anteater' },
        { ar: 'سعدان الكبوشي', en: 'TUFTED CAPUCHIN', file: 'tufted_capuchin' },
    ],
    predator: [
        { ar: 'الأسد', en: 'LION', file: 'lion' },
        { ar: 'الأناكوندا', en: 'ANACONDA', file: 'anaconda' },
        { ar: 'النمر المرقط', en: 'LEOPARD', file: 'leopard' },
        { ar: 'العوسق', en: 'KESTREL', file: 'kestrel' },
        { ar: 'الدب', en: 'BEAR', file: 'bear' },
        { ar: 'الثعلب', en: 'FOX', file: 'fox' },
        { ar: 'الضبع', en: 'HYENA', file: 'hyena' },
        { ar: 'اليغور', en: 'JAGUAR', file: 'jaguar' },
        { ar: 'الذئب', en: 'WOLF', file: 'wolf' },
        { ar: 'الورل', en: 'LIZARD', file: 'lizard' },
        { ar: 'الوشق', en: 'LYNX', file: 'lynx' },
        { ar: 'الفهد الصياد', en: 'CHEETAH', file: 'cheetah' },
    ],
    marine: [
        { ar: 'القرش المطرقة', en: 'HAMMERHEAD', file: 'hammerhead' },
        { ar: 'السمكة المهرجة', en: 'CLOWNFISH', file: 'clownfish' },
        { ar: 'الأطوم', en: 'DUGONG', file: 'dugong' },
        { ar: 'سمكة الأسد', en: 'LIONFISH', file: 'lionfish' },
        { ar: 'السمكة الببغاء', en: 'PARROTFISH', file: 'parrotfish' },
        { ar: 'سمكة الفراشة', en: 'BUTTERFLYFISH', file: 'butterflyfish' },
        { ar: 'الدلفين', en: 'BOTTLENOSE DOLPHIN', file: 'bottlenose_dolphin' },
        { ar: 'السمكة الضارية', en: 'PIRANHA', file: 'piranha' },
        { ar: 'السلحفاة البحرية', en: 'GREEN SEA TURTLE', file: 'green_sea_turtle' },
        { ar: 'سمك الكراكي', en: 'PIKE', file: 'pike' },
        { ar: 'قرش الشعاب', en: 'REEF SHARK', file: 'reef_shark' },
        { ar: 'فقمة الحلقات', en: 'RINGED SEAL', file: 'ringed_seal' },
    ],
};

/* ------------------------------ أدوات صغيرة ------------------------------ */

let seed = 20261213;
function rnd() {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
}
const between = (a, b) => a + rnd() * (b - a);

const MATS = new Map();
function mat(color, opts = {}) {
    const key = `${color}|${JSON.stringify(opts)}`;
    if (!MATS.has(key)) MATS.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness: 0.04, ...opts }));
    return MATS.get(key);
}

/* كل المجسمات المتكررة بتتحط في دفعة واحدة (InstancedMesh) عشان عدد الرسم يفضل صغير */
class Batch {
    constructor(geo, opts = {}) {
        this.geo = geo;
        this.mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.04, ...opts });
        this.items = [];
    }
    push(matrix, color) {
        this.items.push([matrix, new THREE.Color(color)]);
    }
    build(parent) {
        if (!this.items.length) return null;
        const mesh = new THREE.InstancedMesh(this.geo, this.mat, this.items.length);
        this.items.forEach(([m, c], i) => {
            mesh.setMatrixAt(i, m);
            mesh.setColorAt(i, c);
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
    }
}

const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

function M(x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
    _e.set(rx, ry, rz, 'YXZ');
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _s.set(sx, sy, sz);
    return new THREE.Matrix4().compose(_p, _q, _s);
}

/* ------------------------------ نسيج ------------------------------ */

function noiseCanvas(size, base, dots, alpha) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < dots; i += 1) {
        const v = 20 + Math.random() * 70 | 0;
        ctx.fillStyle = `rgba(${v},${v},${v},${alpha})`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 7, 2 + Math.random() * 7);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

function grassTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3d6b3a';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2600; i += 1) {
        const g = 70 + Math.random() * 90 | 0;
        ctx.fillStyle = `rgba(${30 + Math.random() * 30 | 0},${g},${35 + Math.random() * 30 | 0},0.5)`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 5, 1 + Math.random() * 4);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

function signTexture(lines, opts = {}) {
    const { w = 512, h = 160, bg = '#101a22', fg = '#f7f2e6', accent = '#d8b45e', border = 3 } = opts;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.direction = 'rtl';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    if (border) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = border * 2;
        ctx.strokeRect(border, border, w - border * 2, h - border * 2);
    }
    const list = Array.isArray(lines) ? lines : [lines];
    list.forEach((line, i) => {
        const big = i === 0;
        const size = Math.round(h * (big ? 0.4 : 0.19));
        ctx.fillStyle = big ? fg : accent;
        ctx.font = `${big ? 700 : 500} ${size}px "Noto Kufi Arabic", "Segoe UI", Tahoma, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const y = list.length === 1 ? h * 0.52 : big ? h * 0.37 : h * 0.76;
        ctx.fillText(line, w / 2, y);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
}

function signMesh(tex, width, height) {
    return new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }),
    );
}

/* لوحة من الوشين: وش قدام ووش ورا مقلوب، عشان النص مايبانش معكوس */
function twoSidedSign(tex, width, height) {
    const g = new THREE.Group();
    const front = signMesh(tex, width, height);
    const back = signMesh(tex, width, height);
    back.rotation.y = Math.PI;
    back.position.z = -0.05;
    g.add(front, back);
    return g;
}

/* ------------------------------ المسارات ------------------------------ */

/* شريط مسار على شكل منحنى، بيرسم كـ mesh واحد */
function ribbon(points, width, color, y = 0.06) {
    const curve = new THREE.CatmullRomCurve3(
        points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
        false,
        'catmullrom',
        0.15,
    );
    const steps = Math.max(10, points.length * 8);
    const pos = [];
    const idx = [];
    const P = new THREE.Vector3();
    const T = new THREE.Vector3();
    const half = width / 2;
    for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        curve.getPoint(t, P);
        curve.getTangent(t, T);
        let nx = -T.z;
        let nz = T.x;
        const len = Math.hypot(nx, nz) || 1;
        nx /= len;
        nz /= len;
        pos.push(P.x + nx * half, y, P.z + nz * half);
        pos.push(P.x - nx * half, y, P.z - nz * half);
        if (i < steps) {
            const a = i * 2;
            idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0.02, side: THREE.DoubleSide }));
    mesh.receiveShadow = true;
    return mesh;
}

/* ============================== البناء ============================== */

export function buildZoo(scene, world) {
    const group = new THREE.Group();
    group.name = 'zoo';
    world.add(group);

    const farm = createFarm();

    const box = new Batch(new THREE.BoxGeometry(1, 1, 1));
    const cyl = new Batch(new THREE.CylinderGeometry(0.5, 0.5, 1, 14));
    const cone = new Batch(new THREE.ConeGeometry(0.5, 1, 9));
    const ball = new Batch(new THREE.SphereGeometry(0.5, 10, 7));
    const glow = new Batch(new THREE.BoxGeometry(1, 1, 1), { roughness: 1, metalness: 0, emissive: new THREE.Color('#ffb968'), emissiveIntensity: 1.1, toneMapped: false });

    const bx = (x, z, w, h, d, color, y0 = 0, ry = 0) => box.push(M(x, y0 + h / 2, z, w, h, d, ry), color);
    const bar = (x1, z1, x2, z2, y, thick, height, color) => {
        const dx = x2 - x1;
        const dz = z2 - z1;
        const len = Math.hypot(dx, dz);
        if (len < 0.01) return;
        box.push(M((x1 + x2) / 2, y + height / 2, (z1 + z2) / 2, thick, height, len, Math.atan2(dx, dz)), color);
    };
    const tube = (x, z, r, h, color, y0 = 0) => cyl.push(M(x, y0 + h / 2, z, r * 2, h, r * 2), color);

    /* ---------------------------- الأرضية ---------------------------- */

    const lawnTex = grassTexture();
    lawnTex.repeat.set(L.lawn.w / 24, L.lawn.d / 24);
    const lawn = new THREE.Mesh(
        new THREE.PlaneGeometry(L.lawn.w, L.lawn.d),
        new THREE.MeshStandardMaterial({ map: lawnTex, color: '#cfe0c4', roughness: 0.95 }),
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(0, 0.03, L.lawn.cz);
    lawn.receiveShadow = true;
    group.add(lawn);

    /* حشيش بره السور: المساحة اللي الحياة الحرة بتلف فيها */
    const wildGround = (w, d, x, z) => {
        const tex = grassTexture();
        tex.repeat.set(w / 24, d / 24);
        const m = new THREE.Mesh(
            new THREE.PlaneGeometry(w, d),
            new THREE.MeshStandardMaterial({ map: tex, color: '#a9c396', roughness: 0.96 }),
        );
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, 0.02, z);
        m.receiveShadow = true;
        group.add(m);
    };
    wildGround(2400, 320, 0, 1050);
    wildGround(2400, 300, 0, -1050);
    wildGround(300, 1790, -1050, -10);
    wildGround(300, 1790, 1050, -10);

    /* ---------------------------- المسارات ---------------------------- */

    const PATH = '#cdc6b6';
    const paths = new THREE.Group();
    group.add(paths);

    /* ساحة المدخل */
    const esplanade = new THREE.Mesh(
        new THREE.PlaneGeometry(200, 72),
        new THREE.MeshStandardMaterial({ color: '#c3bcab', roughness: 0.95 }),
    );
    esplanade.rotation.x = -Math.PI / 2;
    esplanade.position.set(0, 0.05, L.gateZ + 34);
    esplanade.receiveShadow = true;
    paths.add(esplanade);

    /* طريق الوصول من بره */
    paths.add(ribbon([[0, 955], [0, L.gateZ + 20]], 32, PATH));

    /* الميدان */
    const plaza = new THREE.Mesh(
        new THREE.CircleGeometry(L.plaza.r, 56),
        new THREE.MeshStandardMaterial({ color: '#d3ccbb', roughness: 0.9 }),
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, 0.07, L.plaza.z);
    plaza.receiveShadow = true;
    paths.add(plaza);

    /* أربع مسارات بتتفرع من الميدان، وواحد طالع في النص */
    [-580, -290, 290, 580].forEach((x) => {
        const s = Math.sign(x);
        paths.add(ribbon(
            [[0, L.plaza.z - 34], [s * 40, L.plaza.z - 70], [x * 0.66, 745], [x, 734]],
            L.walk,
            PATH,
        ));
    });
    paths.add(ribbon([[0, L.plaza.z - 34], [0, 736]], L.walk, PATH));

    /* ممر عرضي فوق بيوزع على كل الشريانات */
    paths.add(ribbon([[-880, 750], [0, 750], [880, 750]], L.walk, PATH));

    /* الشريانات الشمالية-الجنوبية */
    L.arteries.forEach((x) => {
        paths.add(ribbon([[x, 754], [x, -300], [x, -860]], L.walk, PATH));
    });

    /* ممرات عرضية بين الصفوف */
    [557, 352, 147, -58, -263, -468, -673].forEach((z) => {
        paths.add(ribbon([[-880, z], [0, z], [880, z]], L.walk, PATH));
    });

    /* ---------------------------- السور ---------------------------- */

    const WALL = '#9b9486';
    const wallH = 8;
    [-1, 1].forEach((s) => {
        const x1 = s * 62;
        const x2 = s * L.park.x;
        bar(x1, L.gateZ, x2, L.gateZ, 0, 4, wallH, WALL);
        for (let x = Math.min(x1, x2) + 34; x < Math.max(x1, x2); x += 62) {
            bx(x, L.gateZ, 10, 12, 10, '#b3ab9b');
        }
    });
    /* سورين على الجناب وسور خلفي */
    [-1, 1].forEach((s) => {
        bar(s * L.park.x, L.gateZ, s * L.park.x, L.park.zBack, 0, 4, 7, WALL);
        for (let z = L.gateZ - 40; z > L.park.zBack; z -= 62) {
            bx(s * L.park.x, z, 9, 11, 9, '#b3ab9b');
        }
    });
    bar(-L.park.x, L.park.zBack, L.park.x, L.park.zBack, 0, 4, 7, WALL);

    /* ---------------------------- المدخل ---------------------------- */

    const STONE = '#c9c1af';
    const STONE_D = '#a79e8b';
    const entrance = new THREE.Group();
    group.add(entrance);

    [-1, 1].forEach((s) => {
        const x = s * 52;
        bx(x, L.gateZ, 18, 34, 18, STONE);
        bx(x, L.gateZ, 22, 3, 22, STONE_D, 34);
        bx(x, L.gateZ, 14, 3, 14, STONE_D, 37);
        /* فانوسين دافيين على كل برج */
        glow.push(M(x - 6, 30, L.gateZ + 9.4, 3, 6, 1), '#ffcf8a');
        glow.push(M(x + 6, 30, L.gateZ + 9.4, 3, 6, 1), '#ffcf8a');
        glow.push(M(x - 6, 30, L.gateZ - 9.4, 3, 6, 1), '#ffcf8a');
        glow.push(M(x + 6, 30, L.gateZ - 9.4, 3, 6, 1), '#ffcf8a');
    });

    /* الكمرة اللي فوق */
    bx(0, L.gateZ, 122, 8, 16, STONE_D, 34);
    bx(0, L.gateZ, 128, 2, 20, '#e2dbcb', 42);

    /* لوحة الاسم من ناحية بره ومن ناحية جوه */
    const nameTex = signTexture([CONFIG.name, CONFIG.nameEn], { w: 1024, h: 256, bg: '#12212b', accent: '#d8b45e' });
    const nameFront = signMesh(nameTex, 96, 24);
    nameFront.position.set(0, 24, L.gateZ + 8.6);
    entrance.add(nameFront);
    const nameBack = signMesh(nameTex, 96, 24);
    nameBack.position.set(0, 24, L.gateZ - 8.6);
    nameBack.rotation.y = Math.PI;
    entrance.add(nameBack);

    /* ---------------------------- شباك التذاكر ---------------------------- */

    /* كشك التذاكر على شمال المدخل */
    /* ---------------------------- شباك التذاكر ---------------------------- */
    const boothX = -48;
    const boothZ = L.gateZ + 30;
    bx(boothX, boothZ, 42, 13, 24, '#33424e');            /* المكتب */
    bx(boothX, boothZ, 46, 1.8, 28, '#e2dbcb', 13.9);      /* السقف */
    bx(boothX, boothZ + 12.6, 30, 6.4, 0.8, '#12212b', 8.4); /* الشباك */
    bx(boothX, boothZ + 13.4, 32, 1.3, 3.2, '#cbbfa6', 5.2); /* الطبلية */
    glow.push(M(boothX, 8.4, boothZ + 12.9, 26, 5, 0.6), '#ffe6b8');
    /* حاجز الطابور */
    [-1, 1].forEach((sgn) => {
        [0, 1, 2].forEach((i) => {
            tube(boothX + sgn * 15, boothZ + 20 + i * 12, 0.8, 6, '#9aa4ad');
        });
        bx(boothX + sgn * 15, boothZ + 32, 0.7, 0.7, 26, '#c9cfd6', 5.6);
    });
    const boothSign = signMesh(signTexture(['شباك التذاكر', 'TICKET OFFICE'], { w: 640, h: 160, bg: '#1b2b36' }), 30, 7.5);
    boothSign.position.set(boothX, 17.4, boothZ + 12.4);
    entrance.add(boothSign);

    /* لوحة التحصيل: بتتحدّث مع كل تذكرة */
    const cashCanvas = document.createElement('canvas');
    cashCanvas.width = 512;
    cashCanvas.height = 256;
    const cashTex = new THREE.CanvasTexture(cashCanvas);
    cashTex.colorSpace = THREE.SRGBColorSpace;
    const cashBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(34, 17),
        new THREE.MeshBasicMaterial({ map: cashTex, toneMapped: false }),
    );
    cashBoard.position.set(boothX, 24, boothZ + 11);
    group.add(cashBoard);
    tube(boothX - 17, boothZ + 10.6, 1, 15, '#5c666f');
    tube(boothX + 17, boothZ + 10.6, 1, 15, '#5c666f');


    /* بوابات الدخول: ثلاث بوابات دوّارة */
    const turnstiles = [];
    [-16, 0, 16].forEach((x) => {
        tube(x, L.gateZ - 2, 2.2, 7, '#9aa4ad');
        tube(x, L.gateZ - 2, 3.2, 0.8, '#5f6a73', 7);
        const arms = new THREE.Group();
        arms.position.set(x, 5.2, L.gateZ - 2);
        for (let i = 0; i < 3; i += 1) {
            const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 15), mat('#c9cfd6', { metalness: 0.4, roughness: 0.5 }));
            arm.position.set(0, 0, 7.5);
            arm.rotation.y = (i * Math.PI * 2) / 3;
            arm.castShadow = true;
            arms.add(arm);
        }
        group.add(arms);
        turnstiles.push({ group: arms, target: 0 });
    });

    /* لوحة العدد فوق البوابات */
    const boardCanvas = document.createElement('canvas');
    boardCanvas.width = 512;
    boardCanvas.height = 192;
    const boardTex = new THREE.CanvasTexture(boardCanvas);
    boardTex.colorSpace = THREE.SRGBColorSpace;
    const boardMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(44, 16.5),
        new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false }),
    );
    boardMesh.position.set(0, 26, L.gateZ + 8.4);
    group.add(boardMesh);
    bx(0, L.gateZ + 7.6, 48, 20, 1.2, '#0b131a', 17);

    let lastState = { today: { in: 0, out: 0, revenue: 0 }, inside: 0, price: CONFIG.price, currency: CONFIG.currency, day: 1 };
    function drawBoard() {
        const ctx = boardCanvas.getContext('2d');
        ctx.direction = 'rtl';
        ctx.fillStyle = '#0b131a';
        ctx.fillRect(0, 0, 512, 192);
        ctx.strokeStyle = '#d8b45e';
        ctx.lineWidth = 6;
        ctx.strokeRect(6, 6, 500, 180);
        ctx.fillStyle = '#d8b45e';
        ctx.font = '500 34px "Noto Kufi Arabic", "Segoe UI", Tahoma, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(`يوم ${lastState.day ?? 1}`, 490, 34);
        ctx.textAlign = 'center';
        ctx.font = '500 40px "Noto Kufi Arabic", "Segoe UI", Tahoma, sans-serif';
        ctx.fillText('داخل الحديقة دلوقتي', 256, 48);
        ctx.fillStyle = '#fff6e2';
        ctx.font = '700 86px "Noto Kufi Arabic", "Segoe UI", Tahoma, sans-serif';
        ctx.fillText(String(lastState.inside ?? 0), 256, 130);
        boardTex.needsUpdate = true;
    }
    drawBoard();
    drawCash();

    /* سعر التذكرة على المدخل */
    const priceSign = signMesh(
        signTexture([`تذكرة ${CONFIG.price} ${CONFIG.currency}`, 'TICKET'], { w: 512, h: 160, bg: '#12212b' }),
        20, 6.2,
    );
    priceSign.position.set(-52, 16, L.gateZ + 9.6);
    entrance.add(priceSign);

    /* نافورة في نص الميدان */
    cyl.push(M(0, 1.4, L.plaza.z, 34, 2.8, 34), '#d8d0bd');
    cyl.push(M(0, 3.2, L.plaza.z, 28, 1.2, 28), '#e6dfcc');
    const fWater = new THREE.Mesh(
        new THREE.CircleGeometry(14, 32),
        new THREE.MeshStandardMaterial({ color: '#54b6d6', roughness: 0.1, metalness: 0.4, emissive: new THREE.Color('#1d5f78'), emissiveIntensity: 0.6 }),
    );
    fWater.rotation.x = -Math.PI / 2;
    fWater.position.set(0, 3.9, L.plaza.z);
    group.add(fWater);
    tube(0, L.plaza.z, 3.4, 16, '#d8d0bd', 3.2);
    ball.push(M(0, 20, L.plaza.z, 9, 9, 9), '#e6dfcc');

    /* زرع جناب الساحة عند المدخل */
    [-1, 1].forEach((s) => {
        bx(s * 92, L.gateZ + 78, 46, 3.4, 22, '#9b9486');
        bx(s * 92, L.gateZ + 78, 42, 4, 18, '#3f7a42', 3.2);
    });

    /* ---------------------------- الأقفاص ---------------------------- */

    const fencePostH = 11;
    const signs = [];

    function penSign(x, z, side, name, latin) {
        const sx = x + side * (L.pen / 2 - 2);
        tube(sx, z + 26, 0.8, 9, '#6b5a45');
        tube(sx, z - 26, 0.8, 9, '#6b5a45');
        const tex = signTexture([name, latin], { w: 512, h: 160, bg: '#101a22' });
        const mesh = twoSidedSign(tex, 34, 10.6);
        mesh.position.set(sx, 13, z);
        mesh.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        signs.push(mesh);
        group.add(mesh);
    }

    function fenceSide(x1, z1, x2, z2, color, gap) {
        const len = Math.hypot(x2 - x1, z2 - z1);
        const n = Math.max(2, Math.round(len / 12.5));
        const step = len / n;
        const dx = (x2 - x1) / len;
        const dz = (z2 - z1) / len;
        for (let i = 0; i <= n; i += 1) {
            const t = i * step;
            const px = x1 + dx * t;
            const pz = z1 + dz * t;
            const inGap = gap && Math.abs(t - len / 2) < gap / 2;
            if (!inGap) tube(px, pz, 1.05, fencePostH, color);
            if (i < n) {
                const nx = x1 + dx * (t + step);
                const nz = z1 + dz * (t + step);
                if (gap && Math.abs(t + step / 2 - len / 2) < gap / 2) continue;
                [3, 6.6, 10].forEach((h) => bar(px, pz, nx, nz, h, 0.9, 0.9, color));
            }
        }
        bar(x1, z1, x2, z2, 0, 1.6, 2.2, '#8d8779');
    }

    function buildPen(cx, cz, zone, species, index) {
        const half = L.pen / 2;
        const info = ZONES[zone];

        /* أرضية القفص */
        const floor = new THREE.Mesh(
            new THREE.PlaneGeometry(L.pen - 4, L.pen - 4),
            new THREE.MeshStandardMaterial({ color: info.floor, roughness: 0.96 }),
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(cx, 0.09, cz);
        floor.receiveShadow = true;
        group.add(floor);

        /* السور، والباب ناحية الشريان الأقرب */
        const side = cx > 0 ? -1 : 1;
        const gateSide = side > 0 ? 'east' : 'west';
        const w = half;
        fenceSide(cx - w, cz - w, cx + w, cz - w, info.fence, 0);
        fenceSide(cx - w, cz + w, cx + w, cz + w, info.fence, 0);
        fenceSide(cx - w, cz - w, cx - w, cz + w, info.fence, gateSide === 'west' ? 18 : 0);
        fenceSide(cx + w, cz - w, cx + w, cz + w, info.fence, gateSide === 'east' ? 18 : 0);

        /* المحتوى */
        if (zone === 'herbivore') {
            /* شجرتين وششة خشب وحوض مياه */
            for (let i = 0; i < 2; i += 1) {
                const tx = cx + between(-half + 26, half - 26);
                const tz = cz + between(-half + 26, half - 26);
                const th = between(9, 13);
                tube(tx, tz, 1.5, th, '#6b5236');
                ball.push(M(tx, th + 4, tz, 16, 12, 16), i ? '#3f7a42' : '#356b3a');
                ball.push(M(tx + 5, th + 1, tz - 4, 10, 8, 10), '#4a8a4a');
            }
            const sx = cx - half + 34;
            const sz = cz - half + 30;
            [[-8, -6], [8, -6], [-8, 6], [8, 6]].forEach(([ox, oz]) => tube(sx + ox, sz + oz, 0.9, 8, '#7a5c3c'));
            bx(sx, sz, 22, 1.6, 18, '#8a6a44', 8);
            bx(sx, sz, 20, 1.2, 16, '#6f5436', 9.6);
            const trough = new THREE.Mesh(new THREE.PlaneGeometry(16, 7), mat('#2f7d9c', { roughness: 0.2, metalness: 0.3 }));
            trough.rotation.x = -Math.PI / 2;
            trough.position.set(cx - half + 26, 1.1, cz + half - 26);
            group.add(trough);
        } else if (zone === 'predator') {
            /* صخور */
            for (let i = 0; i < 5; i += 1) {
                const rx = cx + between(-half + 24, half - 24);
                const rz = cz + between(-half + 24, half - 24);
                const r = between(6, 13);
                ball.push(M(rx, r * 0.42, rz, r * 2, r * 1.15, r * 1.7), i % 2 ? '#6f6a63' : '#7d776e');
            }
            cone.push(M(cx + between(-30, 30), 7, cz + between(-30, 30), 14, 14, 14), '#5f5a52');
        } else {
            /* حوض ماء واسع وجزيرة صخرية */
            const water = new THREE.Mesh(
                new THREE.PlaneGeometry(L.pen - 16, L.pen - 16),
                new THREE.MeshStandardMaterial({ color: '#3fa8c8', roughness: 0.1, metalness: 0.35, transparent: true, opacity: 0.94, emissive: new THREE.Color('#124a60'), emissiveIntensity: 0.75 }),
            );
            water.rotation.x = -Math.PI / 2;
            water.position.set(cx, 1.3, cz);
            group.add(water);
            ball.push(M(cx + between(-20, 20), 3, cz + between(-20, 20), 22, 6, 18), '#6f7d84');
        }

        penSign(cx, cz, side, species.ar, species.en);
        farm.family(cx, cz, zone, species);
        return index;
    }

    /* كل قفص بياخد النوع اللي بعده في منطقته: مفيش نوع بيتكرر في الحديقة.
       الترتيب نفسه متظبط عشان كل قفص جنبه يبقى مختلف عنه في الحجم والشكل واللون. */
    let penIndex = 0;
    const zoneCursor = { herbivore: 0, predator: 0, marine: 0 };
    L.rows.forEach((row) => {
        L.cols.forEach((cx) => {
            const list = ZONE_SPECIES[row.zone];
            const species = list[zoneCursor[row.zone] % list.length];
            zoneCursor[row.zone] += 1;
            buildPen(cx, row.z, row.zone, species, penIndex);
            penIndex += 1;
        });
    });

    farm.finish(group);

    /* ---------------------------- أقواس المناطق ---------------------------- */

    const zoneArch = (z, zone) => {
        const info = ZONES[zone];
        const tex = signTexture([info.ar, info.en], { w: 512, h: 160, bg: '#12212b' });
        L.arteries.forEach((x) => {
            [-1, 1].forEach((s) => {
                bx(x + s * 23, z, 6, 26, 6, '#b3ab9b');
                glow.push(M(x + s * 23, 27, z, 2.4, 2.4, 2.4), '#ffcf8a');
            });
            bx(x, z, 52, 3, 7, '#b3ab9b', 26);
            const banner = twoSidedSign(tex, 46, 13);
            banner.position.set(x, 27.5, z);
            group.add(banner);
        });
    };
    zoneArch(750, 'herbivore');
    zoneArch(-58, 'predator');
    zoneArch(-468, 'marine');

    /* ---------------------------- شجر وأعمدة نور ---------------------------- */

    const treeAt = (x, z, scale = 1) => {
        const th = between(10, 16) * scale;
        tube(x, z, 1.6 * scale, th, '#6b5236');
        const r = between(13, 19) * scale;
        ball.push(M(x, th + r * 0.5, z, r * 1.15, r, r * 1.15), rnd() > 0.5 ? '#3d7a41' : '#33683a');
        ball.push(M(x + r * 0.4, th + r * 0.1, z - r * 0.3, r * 0.75, r * 0.7, r * 0.75), '#478a4b');
    };

    /* حزام شجر بره السور، على الأرض الفاضية حوالين الحديقة */
    for (let i = 0; i < 150; i += 1) {
        const side = i % 4;
        let x;
        let z;
        if (side === 0) { x = between(-940, -905); z = between(-950, 870); }
        else if (side === 1) { x = between(905, 940); z = between(-950, 870); }
        else if (side === 2) { x = between(-940, 940); z = between(-950, -905); }
        else { x = between(-300, 300); z = between(890, 945); if (Math.abs(x) < 150) continue; }
        treeAt(x, z, between(0.8, 1.5));
    }
    /* غابة خفيفة أبعد: بتسيب فتحات للحيوانات الحرة */
    const clearings = [[190, 1045], [-250, 1075], [1075, 320], [1015, -430], [-1030, 640]];
    const inClearing = (x, z) => clearings.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 115);
    for (let i = 0; i < 170; i += 1) {
        const side = i % 4;
        let x;
        let z;
        if (side === 0) { x = between(-1190, -950); z = between(-1190, 1180); }
        else if (side === 1) { x = between(950, 1190); z = between(-1190, 1180); }
        else if (side === 2) { x = between(-1190, 1190); z = between(-1190, -950); }
        else { x = between(-1190, 1190); z = between(950, 1180); if (Math.abs(x) < 95) continue; }
        if (inClearing(x, z)) continue;
        treeAt(x, z, between(0.75, 1.6));
    }

    /* شجيرات صغيرة وسط الحشيش بره السور */
    for (let i = 0; i < 90; i += 1) {
        const x = between(-940, 940);
        const z = between(-950, 940);
        if (Math.abs(x) < 902 && z < 884 && z > -902) continue;
        ball.push(M(x, 2.2, z, 9, 5, 9), rnd() > 0.5 ? '#2f5d34' : '#3a6b3c');
    }
    /* شجر جوّه الحديقة على جناب الميدان والمدخل */
    for (let i = 0; i < 20; i += 1) {
        const s = i % 2 ? 1 : -1;
        treeAt(s * between(300, 700), between(760, 860), between(0.8, 1.2));
    }
    /* حوّل الميدان */
    for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        const r = L.plaza.r + 16;
        treeAt(Math.cos(a) * r, L.plaza.z + Math.sin(a) * r, 0.7);
    }

    /* أعمدة نور على الطريق والشريانات */
    const lamp = (x, z) => {
        tube(x, z, 0.9, 14, '#5c666f');
        glow.push(M(x, 14.6, z, 3.2, 2.6, 3.2), '#ffcf8a');
    };
    [L.gateZ - 18, L.gateZ - 52].forEach((z) => {
        lamp(-26, z);
        lamp(26, z);
    });
    L.arteries.forEach((x) => {
        [640, 435, 230, 25, -180, -385, -590, -760].forEach((z) => {
            lamp(x + 14, z);
            lamp(x - 14, z + 100);
        });
    });

    /* ---------------------------- تنفيذ الدفعات ---------------------------- */

    box.build(group);
    cyl.build(group);
    cone.build(group);
    ball.build(group);
    const glowMesh = glow.build(group);
    if (glowMesh) glowMesh.castShadow = false;

    /* إضاءة دافئة عند المدخل */
    const gateLight = new THREE.PointLight('#ffb46a', 60, 260, 2);
    gateLight.position.set(0, 26, L.gateZ + 10);
    group.add(gateLight);

    /* ---------------------------- الحركة ---------------------------- */

    function drawCash() {
        const ctx = cashCanvas.getContext('2d');
        ctx.direction = 'rtl';
        ctx.fillStyle = '#0b131a';
        ctx.fillRect(0, 0, 512, 256);
        ctx.strokeStyle = '#d8b45e';
        ctx.lineWidth = 7;
        ctx.strokeRect(7, 7, 498, 242);
        ctx.fillStyle = '#9fb3c4';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '500 30px "Noto Kufi Arabic", "Segoe UI", Tahoma, sans-serif';
        ctx.fillText('تحصيل النهارده', 256, 44);
        ctx.fillStyle = '#d8b45e';
        ctx.font = '700 76px "Noto Kufi Arabic", "Segoe UI", Tahoma, sans-serif';
        ctx.fillText(`${lastState.today?.revenue ?? 0}`, 300, 120);
        ctx.font = '500 32px "Noto Kufi Arabic", "Segoe UI", Tahoma, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(lastState.currency || CONFIG.currency, 392, 140);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff6e2';
        ctx.font = '500 34px "Noto Kufi Arabic", "Segoe UI", Tahoma, sans-serif';
        ctx.fillText(`تذاكر ${lastState.today?.in ?? 0}   ·   جوّه ${lastState.inside ?? 0}`, 256, 196);
        ctx.fillStyle = '#9fb3c4';
        ctx.font = '500 26px "Noto Kufi Arabic", "Segoe UI", Tahoma, sans-serif';
        ctx.fillText(`يوم ${lastState.day ?? 1}`, 256, 232);
        cashTex.needsUpdate = true;
    }

    function setTicketState(state) {
        lastState = state;
        drawBoard();
        drawCash();
    }

    /* عدد اللي جوّه فعلاً بيتحدّث من الزوار نفسهم */
    function setCrowd(n) {
        if (lastState.inside === n) return;
        lastState = { ...lastState, inside: n };
        drawBoard();
        drawCash();
    }

    function passGate(dir) {
        const t = turnstiles[Math.floor(rnd() * turnstiles.length)];
        t.target += (dir === 'out' ? -1 : 1) * (Math.PI * 2) / 3;
    }

    function update(dt, focus) {
        if (focus) farm.update(dt, focus);
        turnstiles.forEach((t) => {
            const d = t.target - t.group.rotation.y;
            if (Math.abs(d) > 0.001) t.group.rotation.y += d * Math.min(1, dt * 9);
        });
    }

    return {
        group,
        routes: {
            gateZ: L.gateZ,
            arteries: L.arteries.slice(),
            crossZ: [750, 557, 352, 147, -58, -263, -468, -673],
            cols: L.cols.slice(),
            rows: L.rows.map((r) => r.z),
            plazaZ: L.plaza.z,
            walk: L.walk,
        },
        setTicketState,
        setCrowd,
        passGate,
        update,
        opening: {
            pos: new THREE.Vector3(112, 152, 1112),
            target: new THREE.Vector3(0, 12, 556),
        },
        overview: {
            pos: new THREE.Vector3(0, 1250, 720),
            target: new THREE.Vector3(0, 0, -40),
        },
        bounds: { x: L.park.x, z0: L.park.zBack, z1: L.gateZ },
    };
}
