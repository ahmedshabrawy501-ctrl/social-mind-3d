import * as THREE from 'three';

/* ==========================================================================
 * الزوار: بيدخلوا من البوابة، بيمشوا على المسارات، بيقفوا يتفرجوا على الأقفاص،
 * وبيخرجوا من نفس البوابة. عددهم بيزيد بالنهار وبيقلّ بالليل.
 * وكل واحد بيدخل أو بيخرج بيعمل حركة في شباك التذاكر (دخول / خروج / تحصيل).
 * ========================================================================== */

const HEIGHT = 11;                 /* طول الزائر بالوحدات (القفص 180) */
const WALK_SPEED = 19;             /* وحدة / ثانية */
const NIGHT_SPEED = 15;

const SHIRTS = ['#c8553d', '#3d6ec8', '#e0b13a', '#4f9d5b', '#8e5bb5', '#d97fa6', '#2f4858', '#e6e2d6', '#a8603f', '#5aa3a8', '#b23a48', '#6c8f3f'];
const PANTS = ['#2f3a46', '#4a4038', '#5b6470', '#3a4a3f', '#6b5b45', '#333a40'];
const SKINS = ['#c98d63', '#8d5a3b', '#e0b48a', '#6b4326', '#f0c9a4'];

const _matCache = new Map();
function mat(color, opts) {
    const key = color + (opts ? JSON.stringify(opts) : '');
    let m = _matCache.get(key);
    if (!m) {
        m = new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness: 0.02, ...opts });
        _matCache.set(key, m);
    }
    return m;
}

const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length) % arr.length];

/* مولد أرقام ثابت عشان الشكل يفضل زي ما هو مع كل تحميل */
function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
        a += 0x6d2b79f5;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const legGeo = new THREE.BoxGeometry(1.5, 4.7, 1.5);
const armGeo = new THREE.BoxGeometry(1.15, 4.1, 1.15);
const torsoGeo = new THREE.BoxGeometry(3.5, 4.5, 1.9);
const hipGeo = new THREE.BoxGeometry(2.9, 1.2, 1.8);
const headGeo = new THREE.SphereGeometry(1.3, 14, 11);
const hairGeo = new THREE.SphereGeometry(1.36, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);

function makePerson(rnd) {
    const g = new THREE.Group();
    const skin = mat(pick(rnd, SKINS));
    const shirt = mat(pick(rnd, SHIRTS));
    const pants = mat(pick(rnd, PANTS));
    const hair = mat(pick(rnd, ['#2a211b', '#3b2b1d', '#141210', '#5a4630', '#7a6a58']));

    const legL = new THREE.Group();
    const legR = new THREE.Group();
    legL.position.set(-0.95, 4.9, 0);
    legR.position.set(0.95, 4.9, 0);
    const lm1 = new THREE.Mesh(legGeo, pants);
    const lm2 = new THREE.Mesh(legGeo, pants);
    lm1.position.y = -2.35;
    lm2.position.y = -2.35;
    legL.add(lm1);
    legR.add(lm2);

    const armL = new THREE.Group();
    const armR = new THREE.Group();
    armL.position.set(-2.15, 8.9, 0);
    armR.position.set(2.15, 8.9, 0);
    const am1 = new THREE.Mesh(armGeo, shirt);
    const am2 = new THREE.Mesh(armGeo, shirt);
    am1.position.y = -2.05;
    am2.position.y = -2.05;
    armL.add(am1);
    armR.add(am2);

    const torso = new THREE.Mesh(torsoGeo, shirt);
    torso.position.y = 7.1;
    const hip = new THREE.Mesh(hipGeo, pants);
    hip.position.y = 4.7;
    const head = new THREE.Mesh(headGeo, skin);
    head.position.y = 10.6;
    const cap = new THREE.Mesh(hairGeo, hair);
    cap.position.y = 10.62;

    [lm1, lm2, am1, am2, torso, hip, head, cap].forEach((m) => {
        m.castShadow = false;
        m.receiveShadow = false;
    });
    torso.castShadow = true;
    head.castShadow = true;

    g.add(legL, legR, armL, armR, torso, hip, head, cap);
    return { group: g, legL, legR, armL, armR, head, torso };
}

export function createVisitors({ scene, routes, ledger, gate, dayClock }) {
    const group = new THREE.Group();
    group.name = 'visitors';
    scene.add(group);

    const gateZ = routes.gateZ;
    const arteries = routes.arteries;
    const crossZ = routes.crossZ;
    const plazaZ = routes.plazaZ;

    const rnd = mulberry(20261213);
    const people = [];

    /* كل قفص: نقطة وقوف على أقرب شريان */
    const pens = [];
    routes.cols.forEach((cx) => routes.rows.forEach((rz) => {
        let best = arteries[0];
        arteries.forEach((ax) => { if (Math.abs(ax - cx) < Math.abs(best - cx)) best = ax; });
        pens.push({ x: cx, z: rz, ax: best, vz: rz, dir: Math.sign(cx - best) || 1 });
    }));

    /* ------------------------------ المسارات ------------------------------ */

    function planPen(v, pen) {
        const wps = [];
        if (Math.abs(v.x - pen.ax) < 1) {
            wps.push({ x: pen.ax, z: pen.vz, view: pen });
        } else {
            let cz = crossZ[0];
            crossZ.forEach((z) => { if (Math.abs(z - v.z) < Math.abs(cz - v.z)) cz = z; });
            if (Math.abs(v.z - cz) > 1) wps.push({ x: v.x, z: cz });
            wps.push({ x: pen.ax, z: cz });
            wps.push({ x: pen.ax, z: pen.vz, view: pen });
        }
        v.plan = wps;
        v.state = 'walk';
    }

    function planExit(v) {
        const wps = [];
        if (Math.abs(v.z - 750) > 1) wps.push({ x: v.x, z: 750 });
        if (Math.abs(v.x) > 1) wps.push({ x: 0, z: 750 });
        wps.push({ x: 0, z: plazaZ });
        wps.push({ x: 0, z: gateZ + 34 });
        v.plan = wps;
        v.leaving = true;
        v.state = 'walk';
    }

    function nextPen(v) {
        let pen = pens[Math.floor(rnd() * pens.length) % pens.length];
        let guard = 0;
        while (v.lastPen && pen === v.lastPen && guard < 8) {
            pen = pens[Math.floor(rnd() * pens.length) % pens.length];
            guard += 1;
        }
        v.lastPen = pen;
        planPen(v, pen);
    }

    /* ------------------------------ الإنشاء ------------------------------ */

    function spawn() {
        const parts = makePerson(rnd);
        const v = {
            ...parts,
            x: (rnd() - 0.5) * 14,
            z: gateZ + 140 + rnd() * 40,
            plan: [{ x: (rnd() - 0.5) * 8, z: gateZ + 34 }, { x: 0, z: plazaZ }],
            state: 'walk',
            timer: 0,
            phase: rnd() * Math.PI * 2,
            speed: WALK_SPEED * (0.86 + rnd() * 0.3),
            entered: false,
            outed: false,
            leaving: false,
            face: null,
            scale: 0.9 + rnd() * 0.22,
        };
        v.group.scale.setScalar(v.scale);
        v.group.position.set(v.x, 0, v.z);
        group.add(v.group);
        people.push(v);
        return v;
    }

    function remove(v) {
        group.remove(v.group);
        const i = people.indexOf(v);
        if (i > -1) people.splice(i, 1);
    }

    /* ------------------------------ الحركة ------------------------------ */

    function moveStep(v, dt) {
        const wp = v.plan[0];
        if (!wp) return false;
        const dx = wp.x - v.x;
        const dz = wp.z - v.z;
        const d = Math.hypot(dx, dz);
        const stepLen = v.speed * dt;
        if (d <= stepLen || d < 0.6) {
            v.x = wp.x;
            v.z = wp.z;
            v.plan.shift();
            if (wp.view) {
                v.state = 'view';
                v.timer = 4 + rnd() * 7;
                v.face = wp.view;
            } else if (!v.plan.length) {
                v.state = 'idle';
                v.timer = 0.4 + rnd() * 0.8;
            }
            return true;
        }
        v.x += (dx / d) * stepLen;
        v.z += (dz / d) * stepLen;
        const want = Math.atan2(dx, dz);
        let diff = want - v.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        v.group.rotation.y += diff * Math.min(1, dt * 7);
        return true;
    }

    function facePoint(v, x, z, dt) {
        const want = Math.atan2(x - v.x, z - v.z);
        let diff = want - v.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        v.group.rotation.y += diff * Math.min(1, dt * 4);
    }

    /* ------------------------------ العدد ------------------------------ */

    function desired(t) {
        const night = 4;
        const day = 20;
        if (t > 0.80 || t < 0.22) return night;
        if (t < 0.30) return Math.round(night + (day - night) * ((t - 0.22) / 0.08));
        if (t > 0.72) return Math.round(day - (day - night) * ((t - 0.72) / 0.08));
        return day;
    }

    let spawnTimer = 0;
    let cullTimer = 0;

    function update(dt) {
        const t = dayClock ? dayClock.time : 0.5;
        const night = t > 0.80 || t < 0.22;
        const want = desired(t);

        spawnTimer += dt;
        cullTimer += dt;

        if (people.length < want && spawnTimer > 1.6) {
            spawnTimer = 0;
            spawn();
            if (rnd() > 0.55 && people.length < want) spawn();  /* عيلة أو اتنين مع بعض */
        }

        if (people.length > want && cullTimer > 2.5) {
            cullTimer = 0;
            let best = null;
            let bestD = -Infinity;
            people.forEach((v) => {
                if (v.leaving) return;
                const d = Math.hypot(v.x - 0, v.z - gateZ);
                if (d > bestD) { bestD = d; best = v; }
            });
            if (best) planExit(best);
        }

        for (let i = people.length - 1; i >= 0; i -= 1) {
            const v = people[i];
            v.speed = night ? NIGHT_SPEED * v.scale : WALK_SPEED * v.scale;

            if (v.state === 'walk') {
                moveStep(v, dt);
                v.phase += dt * 7.5;
                const swing = Math.sin(v.phase) * 0.62;
                v.legL.rotation.x = swing;
                v.legR.rotation.x = -swing;
                v.armL.rotation.x = -swing * 0.72;
                v.armR.rotation.x = swing * 0.72;
                v.group.position.y = Math.abs(Math.sin(v.phase)) * 0.22;
            } else {
                v.legL.rotation.x *= 0.86;
                v.legR.rotation.x *= 0.86;
                v.armL.rotation.x *= 0.86;
                v.armR.rotation.x *= 0.86;
                v.group.position.y *= 0.86;
                v.timer -= dt;
                if (v.state === 'view' && v.face) {
                    facePoint(v, v.face.x, v.face.z, dt);
                    v.head.rotation.y = Math.sin(v.timer * 1.6) * 0.5;
                }
                if (v.timer <= 0) {
                    v.head.rotation.y = 0;
                    if (v.leaving) {
                        if (!v.plan.length) {
                            if (v.z > gateZ + 30) { remove(v); continue; }
                            v.plan = [{ x: 0, z: gateZ + 60 }];
                            v.state = 'walk';
                        } else {
                            v.state = 'walk';
                        }
                    } else {
                        nextPen(v);
                    }
                }
            }

            v.group.position.x = v.x;
            v.group.position.z = v.z;

            /* شباك التذاكر: بيعدّ الداخل والخارج بنفسه */
            if (!v.entered && v.z < gateZ - 8) {
                v.entered = true;
                ledger.enter(1);
                gate.passGate('in');
            }
            if (v.entered && !v.outed && v.z > gateZ + 8) {
                v.outed = true;
                ledger.leave(1);
                gate.passGate('out');
            }
        }
    }

    return { group, update, count: () => people.length, pens };
}
