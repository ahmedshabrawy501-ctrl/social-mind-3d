import * as THREE from 'three';

/* ==========================================================================
 * الزوار: زحمة ناس بتدخل من البوابة، تمشي على المسارات، تقف عند الأقفاص،
 * تصوّر الحيوانات، وبعدين تخرج. وكل داخل أو خارج بيعمل حركة في شباك التذاكر.
 * ==========================================================================
 * الأداء: كل الزوار بيتـرسموا بـ InstancedMesh — ستة أشكال بس للزحمة كلها،
 * عشان العدد الكبير يفضل خفيف على الجهاز.
 * ========================================================================== */

const MAX = 220;                   /* أقصى عدد ممكن في الحديقة في نفس اللحظة */
const WALK_SPEED = 19;
const NIGHT_SPEED = 14;

const SHIRTS = ['#c8553d', '#3d6ec8', '#e0b13a', '#4f9d5b', '#8e5bb5', '#d97fa6', '#2f4858', '#e6e2d6', '#a8603f', '#5aa3a8', '#b23a48', '#6c8f3f', '#d9d2c5', '#8c3b2f'];
const PANTS = ['#2f3a46', '#4a4038', '#5b6470', '#3a4a3f', '#6b5b45', '#333a40', '#22303c'];
const SKINS = ['#c98d63', '#8d5a3b', '#e0b48a', '#6b4326', '#f0c9a4', '#a9714a'];

const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length) % arr.length];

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

/* يوم مزدحم ويوم هادي: رقم ثابت لكل يوم حديقة، مش عشوائي كل لحظة */
export function crowdFactor(day) {
    const r = mulberry(day * 7919 + 13)();
    return 0.45 + r * 1.35;         /* من 0.45 ليوم هادي لـ 1.8 ليوم زحمة */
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

    /* ------------------------------ الأشكال ------------------------------ */

    const geoTorso = new THREE.BoxGeometry(3.4, 4.4, 1.9);
    const geoHead = new THREE.SphereGeometry(1.28, 10, 8);
    const geoLeg = new THREE.BoxGeometry(1.5, 4.7, 1.5);
    const geoArm = new THREE.BoxGeometry(1.15, 4.1, 1.15);
    const geoCam = new THREE.BoxGeometry(1.9, 1.3, 0.7);

    const matBody = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88, metalness: 0.02 });
    const matHead = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 });
    const matCam = new THREE.MeshStandardMaterial({ color: '#20242a', roughness: 0.6, metalness: 0.3 });

    const instTorso = new THREE.InstancedMesh(geoTorso, matBody, MAX);
    const instHead = new THREE.InstancedMesh(geoHead, matHead, MAX);
    const instLegL = new THREE.InstancedMesh(geoLeg, matBody, MAX);
    const instLegR = new THREE.InstancedMesh(geoLeg, matBody, MAX);
    const instArmL = new THREE.InstancedMesh(geoArm, matBody, MAX);
    const instArmR = new THREE.InstancedMesh(geoArm, matBody, MAX);
    const instCam = new THREE.InstancedMesh(geoCam, matCam, MAX);

    [instTorso, instHead, instLegL, instLegR, instArmL, instArmR, instCam].forEach((m) => {
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        m.frustumCulled = false;
        group.add(m);
    });
    instTorso.castShadow = true;
    instHead.castShadow = true;

    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < MAX; i += 1) {
        [instTorso, instHead, instLegL, instLegR, instArmL, instArmR, instCam].forEach((m) => m.setMatrixAt(i, zero));
    }

    const _c = new THREE.Color();
    function tint(i, shirt, pants, skin) {
        _c.set(shirt); instTorso.setColorAt(i, _c); instArmL.setColorAt(i, _c); instArmR.setColorAt(i, _c);
        _c.set(pants); instLegL.setColorAt(i, _c); instLegR.setColorAt(i, _c);
        _c.set(skin); instHead.setColorAt(i, _c);
        if (instTorso.instanceColor) instTorso.instanceColor.needsUpdate = true;
        if (instLegL.instanceColor) instLegL.instanceColor.needsUpdate = true;
        if (instHead.instanceColor) instHead.instanceColor.needsUpdate = true;
    }

    /* ------------------------------ المسارات ------------------------------ */

    const pens = [];
    routes.cols.forEach((cx) => routes.rows.forEach((rz) => {
        let best = arteries[0];
        arteries.forEach((ax) => { if (Math.abs(ax - cx) < Math.abs(best - cx)) best = ax; });
        pens.push({ x: cx, z: rz, ax: best, vz: rz, dir: Math.sign(cx - best) || 1 });
    }));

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

    /* ------------------------------ الزحمة ------------------------------ */

    const slots = new Array(MAX).fill(null);

    function spawn() {
        let slot = -1;
        for (let i = 0; i < MAX; i += 1) {
            if (!slots[i]) { slot = i; break; }
        }
        if (slot < 0) return null;
        const v = {
            slot,
            x: (rnd() - 0.5) * 16,
            z: gateZ + 130 + rnd() * 70,
            plan: [{ x: (rnd() - 0.5) * 10, z: gateZ + 34 }, { x: 0, z: plazaZ }],
            state: 'walk',
            timer: 0,
            phase: rnd() * Math.PI * 2,
            speedK: 0.82 + rnd() * 0.36,
            entered: false,
            outed: false,
            leaving: false,
            face: null,
            scale: 0.88 + rnd() * 0.24,
            yaw: Math.PI,
            walkW: 0,
            photo: 0,
            lastPen: null,
        };
        slots[slot] = v;
        tint(slot, pick(rnd, SHIRTS), pick(rnd, PANTS), pick(rnd, SKINS));
        return v;
    }

    function remove(v) {
        slots[v.slot] = null;
        [instTorso, instHead, instLegL, instLegR, instArmL, instArmR, instCam].forEach((m) => m.setMatrixAt(v.slot, zero));
    }

    /* ------------------------------ الرسم ------------------------------ */

    const mTmp2 = new THREE.Matrix4();
    const mBody = new THREE.Matrix4();
    const mPart = new THREE.Matrix4();
    const mTmp = new THREE.Matrix4();
    const mRot = new THREE.Matrix4();
    const mOff = new THREE.Matrix4();
    const vPos = new THREE.Vector3();
    const vScale = new THREE.Vector3();
    const qYaw = new THREE.Quaternion();
    const AXIS_Y = new THREE.Vector3(0, 1, 0);
    const AXIS_X = new THREE.Vector3(1, 0, 0);

    function partMatrix(out, px, py, pz, angle, ox, oy, oz) {
        mTmp.makeTranslation(px, py, pz);
        mRot.makeRotationAxis(AXIS_X, angle);
        mOff.makeTranslation(ox, oy, oz);
        out.multiplyMatrices(mTmp, mRot).multiply(mOff);
        return out;
    }

    function draw(v) {
        const bob = v.state === 'walk' ? Math.abs(Math.sin(v.phase)) * 0.22 : 0;
        vPos.set(v.x, bob, v.z);
        vScale.setScalar(v.scale);
        qYaw.setFromAxisAngle(AXIS_Y, v.yaw);
        mBody.compose(vPos, qYaw, vScale);

        const swing = v.walkW * Math.sin(v.phase) * 0.62;

        mPart.multiplyMatrices(mBody, partMatrix(mTmp2, 0, 7.05, 0, 0, 0, 0, 0));
        instTorso.setMatrixAt(v.slot, mPart);

        mPart.multiplyMatrices(mBody, partMatrix(mTmp2, 0, 10.6, 0, 0, 0, 0, 0));
        instHead.setMatrixAt(v.slot, mPart);

        mPart.multiplyMatrices(mBody, partMatrix(mTmp2, 0.95, 4.9, 0, swing, 0, -2.35, 0));
        instLegL.setMatrixAt(v.slot, mPart);

        mPart.multiplyMatrices(mBody, partMatrix(mTmp2, -0.95, 4.9, 0, -swing, 0, -2.35, 0));
        instLegR.setMatrixAt(v.slot, mPart);

        mPart.multiplyMatrices(mBody, partMatrix(mTmp2, -2.15, 8.9, 0, -swing * 0.72, 0, -2.05, 0));
        instArmL.setMatrixAt(v.slot, mPart);

        /* الإيد اليمين: مرفوعة لما بيصوّر */
        const armAngle = v.photo > 0 ? -2.55 : swing * 0.72;
        mPart.multiplyMatrices(mBody, partMatrix(mTmp2, 2.15, 8.9, 0, armAngle, 0, -2.05, 0));
        instArmR.setMatrixAt(v.slot, mPart);

        if (v.photo > 0) {
            mPart.multiplyMatrices(mBody, partMatrix(mTmp2, 0, 10.2, 2.1, 0, 0, 0, 0));
            instCam.setMatrixAt(v.slot, mPart);
        } else {
            instCam.setMatrixAt(v.slot, zero);
        }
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
                v.state = rnd() < 0.55 ? 'photo' : 'view';
                v.timer = 4 + rnd() * 8;
                v.face = wp.view;
            } else if (!v.plan.length) {
                v.state = 'idle';
                v.timer = 0.3 + rnd() * 0.7;
            }
            return true;
        }
        v.x += (dx / d) * stepLen;
        v.z += (dz / d) * stepLen;
        const want = Math.atan2(dx, dz);
        let diff = want - v.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        v.yaw += diff * Math.min(1, dt * 7);
        return true;
    }

    function facePoint(v, x, z, dt) {
        const want = Math.atan2(x - v.x, z - v.z);
        let diff = want - v.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        v.yaw += diff * Math.min(1, dt * 4);
    }

    /* ------------------------------ العدد ------------------------------ */

    let spawnTimer = 0;
    let cullTimer = 0;
    let dayCache = { day: -1, factor: 1 };

    function targetCount() {
        const t = dayClock ? dayClock.time : 0.5;
        const day = dayClock ? dayClock.day : 1;
        if (day !== dayCache.day) dayCache = { day, factor: crowdFactor(day) };
        const f = dayCache.factor;
        const dayTarget = Math.round(95 * f);
        const nightTarget = Math.round(6 * f);
        if (t > 0.80 || t < 0.22) return nightTarget;
        if (t < 0.30) return Math.round(nightTarget + (dayTarget - nightTarget) * ((t - 0.22) / 0.08));
        if (t > 0.72) return Math.round(dayTarget - (dayTarget - nightTarget) * ((t - 0.72) / 0.08));
        return dayTarget;
    }

    function update(dt) {
        const want = Math.min(MAX - 4, targetCount());
        let alive = 0;
        for (let i = 0; i < MAX; i += 1) if (slots[i]) alive += 1;

        spawnTimer += dt;
        cullTimer += dt;

        if (alive < want && spawnTimer > 0.22) {
            spawnTimer = 0;
            spawn();
            if (rnd() > 0.6 && alive + 1 < want) spawn();
        }

        if (alive > want + 4 && cullTimer > 2) {
            cullTimer = 0;
            let far = null;
            let farD = -Infinity;
            for (let i = 0; i < MAX; i += 1) {
                const v = slots[i];
                if (!v || v.leaving) continue;
                const d = Math.hypot(v.x, v.z - gateZ);
                if (d > farD) { farD = d; far = v; }
            }
            if (far) planExit(far);
        }

        const night = dayClock ? (dayClock.time > 0.80 || dayClock.time < 0.22) : false;

        for (let i = 0; i < MAX; i += 1) {
            const v = slots[i];
            if (!v) continue;
            v.speed = (night ? NIGHT_SPEED : WALK_SPEED) * v.speedK;

            if (v.state === 'walk') {
                moveStep(v, dt);
                v.phase += dt * 7.5;
                v.walkW += (1 - v.walkW) * Math.min(1, dt * 6);
            } else {
                v.walkW += (0 - v.walkW) * Math.min(1, dt * 6);
                v.timer -= dt;
                if (v.state === 'photo' || v.state === 'view') {
                    v.photo = v.state === 'photo' ? 1 : 0;
                    if (v.face) facePoint(v, v.face.x, v.face.z, dt);
                }
                if (v.timer <= 0) {
                    v.photo = 0;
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

            draw(v);
        }

        [instTorso, instHead, instLegL, instLegR, instArmL, instArmR, instCam].forEach((m) => {
            m.instanceMatrix.needsUpdate = true;
        });
    }

    return { group, update, count: () => slots.filter(Boolean).length, pens };
}
